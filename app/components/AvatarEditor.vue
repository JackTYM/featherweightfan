<script setup lang="ts">
import { ownedAvatarKey } from '#shared/uploads';

const toast = useToast();
const { ask } = useConfirm();
const { profile, update } = useProfile();
const { upload, removeObject } = useR2Upload();
const { ensureLiveSession } = useSaveGuard();
const base = String(useRuntimeConfig().public.r2PublicBaseUrl);
const busy = ref(false);
const cropping = ref(false);
const ownKey = (url: string | null | undefined) => ownedAvatarKey(String(profile.value?.id), url, base);
// Its own URL: the browser may hold a copy fetched without CORS, which a canvas cannot use.
const cropSrc = computed(() => `${profile.value?.avatar_url}?crop=${window.location.host}`);

async function change(file: File | null) {
  cropping.value = false;
  busy.value = true;
  try {
    if (!(await ensureLiveSession())) return;
    const oldKey = ownKey(profile.value?.avatar_url);
    const fresh = file && await upload('avatar', null, file);
    try {
      await update({ avatar_url: fresh?.publicUrl ?? null });
    } catch (e) {
      if (fresh) await removeObject(fresh.key).catch(() => {}); // best effort: nothing refers to the new object
      throw e;
    }
    toast.info(file ? 'Avatar updated' : 'Avatar removed');
    if (oldKey) await removeObject(oldKey).catch(() => {}); // best effort
  } catch (e) {
    toast.error(errorMessage(e));
  } finally {
    busy.value = false;
  }
}
async function drop() {
  if (await ask({ title: 'Remove your avatar?', detail: 'Your initials are shown instead.', action: 'Remove avatar' })) await change(null);
}
</script>

<template>
  <section v-if="profile" class="panel editor" aria-labelledby="avatar-heading">
    <UserAvatar :url="profile.avatar_url" :name="profile.display_name" :size="112" :class="{ busy }" />
    <div class="stack">
      <h2 id="avatar-heading" class="eyebrow">Avatar</h2>
      <p class="muted">Shown on your public page and in the menu. JPEG, PNG, iPhone HEIC and most other photo types, up to 15 MB.</p>
      <p v-if="busy" class="muted" role="status">Saving…</p>
      <ul v-else class="tools">
        <PhotoAdder single compact round :label="profile.avatar_url ? 'Change photo' : 'Choose a photo'" @add="change" />
        <li v-if="ownKey(profile.avatar_url)"><button type="button" class="link-button" @click="cropping = true">Adjust crop</button></li>
        <li v-if="profile.avatar_url"><button type="button" class="link-button" @click="drop">Remove</button></li>
      </ul>
    </div>
    <PhotoCropper v-if="cropping" round :src="cropSrc" filename="avatar.jpg" title="Adjust crop" @close="cropping = false" @crop="change" />
  </section>
</template>

<style scoped>
.editor { display: flex; flex-wrap: wrap; gap: 20px; align-items: center; }
.editor .stack { flex: 1 1 260px; gap: 8px; }
.editor p { margin: 0; font-size: 0.88rem; }
.busy { opacity: 0.5; }
.tools { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 6px 18px; font-size: 0.92rem; }
</style>
