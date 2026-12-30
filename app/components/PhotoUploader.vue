<script setup lang="ts">
import { nextSortOrder } from '#shared/ordering';
import type { EntryPhoto } from '#shared/types';

const props = defineProps<{ entryId: string; initial: EntryPhoto[]; partId: string | null; partPhoto: string | null }>();
const toast = useToast();
const { ask } = useConfirm();
const { add, remove, replace, reorder } = usePhotos();
const { ensureLiveSession } = useSaveGuard();
const photos = ref<EntryPhoto[]>([...props.initial].sort((a, b) => a.sort_order - b.sort_order));
const uploading = ref<string[]>([]); // previews of photos on their way up
const cropping = ref<EntryPhoto | null>(null);
const replacing = ref<string | null>(null);

let last = Promise.resolve(); // one at a time, so each photo takes the next place in the order
function onAdd(file: File) {
  const preview = URL.createObjectURL(file);
  uploading.value.push(preview);
  last = last.then(async () => {
    try {
      if (await ensureLiveSession()) photos.value.push(await add(props.entryId, file, nextSortOrder(photos.value)));
    } catch (e) {
      toast.error(`${file.name}: ${errorMessage(e)}`);
    } finally {
      uploading.value = uploading.value.filter((u) => u !== preview);
      URL.revokeObjectURL(preview);
    }
  });
}

async function onCrop(file: File) {
  const old = cropping.value!;
  cropping.value = null;
  replacing.value = old.id;
  try {
    if (!(await ensureLiveSession())) return;
    const fresh = await replace(props.entryId, old, file);
    photos.value = photos.value.map((p) => (p.id === old.id ? fresh : p));
  } catch (e) {
    toast.error(errorMessage(e));
  } finally {
    replacing.value = null;
  }
}

async function move(i: number, j: number) {
  const previous = photos.value;
  const next = [...previous];
  [next[i], next[j]] = [next[j]!, next[i]!];
  photos.value = next.map((p, sort_order) => ({ ...p, sort_order }));
  try {
    await reorder(photos.value);
  } catch (e) {
    photos.value = previous; // the saved order is unknown after a partial failure; show what we last knew
    toast.error(errorMessage(e));
  }
}

async function drop(photo: EntryPhoto) {
  if (!(await ask({ title: 'Remove this photograph?', detail: 'The file is deleted for good.', action: 'Remove photo' }))) return;
  try {
    await remove(photo);
    photos.value = photos.value.filter((p) => p.id !== photo.id);
  } catch (e) {
    toast.error(errorMessage(e));
  }
}

// Its own URL: the browser may hold a copy of the plain one that was fetched without CORS, which a canvas cannot use.
const cropSrc = computed(() => (cropping.value ? `${photoUrl(cropping.value.r2_key)}?crop=${window.location.host}` : ''));
</script>

<template>
  <section class="panel stack" aria-labelledby="photos-heading">
    <h2 id="photos-heading" class="eyebrow">Photographs</h2>
    <ul class="photo-grid">
      <li v-for="(p, i) in photos" :key="p.id">
        <div class="shot" :class="{ busy: replacing === p.id }">
          <img :src="thumbUrl(photoUrl(p.r2_key), 480)" :alt="`Photo ${i + 1}`">
          <span v-if="i === 0" class="tag">Cover</span>
          <span v-if="replacing === p.id" class="status" role="status">Saving…</span>
        </div>
        <PhotoTools :index="i" :count="photos.length" :disabled="!!replacing || !!uploading.length" @move="(j) => move(i, j)" @crop="cropping = p" @remove="drop(p)" />
      </li>
      <li v-for="url in uploading" :key="url">
        <div class="shot busy"><img :src="url" alt=""><span class="status" role="status">Uploading…</span></div>
      </li>
      <li v-if="!photos.length && !uploading.length && partId && partPhoto"><LinkedPartPhoto :part-id="partId" :url="partPhoto" /></li>
      <PhotoAdder :disabled="!!replacing" @add="onAdd" />
    </ul>
    <p class="muted hint">The first photo becomes the card image. JPEG, PNG, iPhone HEIC and most other photo types, up to 15 MB each.</p>
    <PhotoCropper v-if="cropping" :src="cropSrc" filename="photo.jpg" title="Adjust crop" @close="cropping = null" @whole="cropping = null" @crop="onCrop" />
  </section>
</template>

<style scoped>
.hint { margin: 0; font-size: 0.82rem; }
</style>
