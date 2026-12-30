<script setup lang="ts">
import type { PartPhoto } from '#shared/types';
import { PHOTO_ACCEPT } from '#shared/uploads';

const props = defineProps<{ partId: string; partName: string; photos: PartPhoto[]; shopPhotos: { url: string; shop: string; listing: string }[] }>();
const toast = useToast();
const { ask } = useConfirm();
const { isLoggedIn: sessionKnown } = useAuth();
const { profile, isAdmin } = useProfile();
const { ensureLiveSession } = useSaveGuard();
const { upload, removeObject } = useR2Upload();
const authedFetch = useAuthedFetch();
// SSR has no session, so the first client render must be logged-out too; switch after mount.
const mounted = ref(false);
onMounted(() => { mounted.value = true; });
const isLoggedIn = computed(() => mounted.value && sessionKnown.value);

const removed = ref<string[]>([]);
const shown = computed(() => props.photos.filter((p) => !removed.value.includes(p.id)));
const mine = ref(false);
const busy = ref(false);

async function onFile(ev: Event) {
  const input = ev.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file || busy.value) return;
  busy.value = true;
  try {
    if (!(await ensureLiveSession())) return;
    const { key } = await upload('part-photo', props.partId, file);
    try {
      await authedFetch(`/api/parts/${props.partId}/photos`, { method: 'POST', body: { key } });
    } catch (e) {
      await removeObject(key).catch(() => {}); // best effort: nothing refers to the new object
      throw e;
    }
    mine.value = false;
    toast.info('Thank you! Your photo will appear once an admin approves it.');
  } catch (e) {
    toast.error(errorMessage(e));
  } finally {
    busy.value = false;
  }
}

async function takeDown(photo: PartPhoto) {
  if (!(await ask({ title: 'Remove this photograph from the parts database?', action: 'Remove photo' }))) return;
  try {
    await authedFetch(`/api/admin/part-photos/${photo.id}/remove`, { method: 'POST' });
    removed.value.push(photo.id);
  } catch (e) {
    toast.error(errorMessage(e));
  }
}
</script>

<template>
  <section class="panel stack" aria-labelledby="part-photos-heading">
    <h2 id="part-photos-heading" class="eyebrow">Photographs</h2>
    <ul v-if="shown.length || shopPhotos.length" class="photos">
      <li v-for="(p, i) in shown" :key="p.id">
        <a :href="thumbUrl(photoUrl(p.r2_key), 1600)" target="_blank" rel="noopener">
          <img :src="thumbUrl(photoUrl(p.r2_key), 640)" :alt="`${partName}, photo ${i + 1}`" loading="lazy">
        </a>
        <p class="muted credit">
          Photo:
          <a v-if="p.credit && p.credit_url" :href="p.credit_url" target="_blank" rel="noopener">{{ p.credit }}</a>
          <template v-else>{{ p.credit ?? (p.username ? `@${p.username}` : 'a member') }}</template>
        </p>
        <button v-if="mounted && isAdmin" class="btn btn-quiet" type="button" :aria-label="`Remove photo ${i + 1}`" @click="takeDown(p)">Remove</button>
      </li>
      <li v-for="s in shopPhotos" :key="s.url">
        <a :href="s.listing" target="_blank" rel="noopener nofollow"><img :src="thumbUrl(s.url, 640)" :alt="`${partName}, photo from ${s.shop}`" loading="lazy"></a>
        <p class="muted credit">Photo: © <a :href="s.listing" target="_blank" rel="noopener nofollow">{{ s.shop }}</a></p>
      </li>
    </ul>
    <p v-else class="muted">No photographs yet. Do you have one of these?</p>
    <template v-if="isLoggedIn && profile">
      <label class="check"><input v-model="mine" type="checkbox"> I took this photo, and it can be shown here with my username, @{{ profile.username }}</label>
      <label class="field"><span>Add a photo of this part</span>
        <input type="file" :accept="PHOTO_ACCEPT" :disabled="!mine || busy" @change="onFile"></label>
      <p v-if="busy" class="muted" role="status">Uploading…</p>
    </template>
    <p v-else><NuxtLink :to="{ path: '/login', query: { next: `/parts/${partId}` } }">Sign in to add a photo</NuxtLink></p>
  </section>
</template>

<style scoped>
.photos { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 16px; }
.photos img { display: block; width: 100%; aspect-ratio: 4 / 3; object-fit: scale-down; border: 1px solid var(--rule); background: var(--ivory); }
.credit { margin: 6px 0; font-size: 0.82rem; }
</style>
