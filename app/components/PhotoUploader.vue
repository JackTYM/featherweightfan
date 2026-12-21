<script setup lang="ts">
import { nextSortOrder } from '#shared/ordering';
import type { EntryPhoto } from '#shared/types';

const props = defineProps<{ entryId: string; initial: EntryPhoto[] }>();
const toast = useToast();
const { add, remove, reorder } = usePhotos();
const { ensureLiveSession } = useSaveGuard();
const photos = ref<EntryPhoto[]>([...props.initial].sort((a, b) => a.sort_order - b.sort_order));
const busy = ref(false);

async function onFiles(ev: Event) {
  const input = ev.target as HTMLInputElement;
  const files = [...(input.files ?? [])];
  input.value = '';
  if (!files.length || !(await ensureLiveSession())) return;
  busy.value = true;
  for (const file of files) {
    try {
      photos.value.push(await add(props.entryId, file, nextSortOrder(photos.value)));
    } catch (e) {
      toast.error(`${file.name}: ${errorMessage(e)}`);
    }
  }
  busy.value = false;
}

async function move(i: number, dir: -1 | 1) {
  const j = i + dir;
  if (j < 0 || j >= photos.value.length) return;
  const previous = photos.value;
  const next = [...previous];
  [next[i], next[j]] = [next[j]!, next[i]!];
  photos.value = next;
  try {
    await reorder(next);
  } catch (e) {
    photos.value = previous; // the saved order is unknown after a partial failure; show what we last knew
    toast.error(errorMessage(e));
  }
}

async function drop(photo: EntryPhoto) {
  if (!confirm('Remove this photograph?')) return;
  try {
    await remove(photo);
    photos.value = photos.value.filter((p) => p.id !== photo.id);
  } catch (e) {
    toast.error(errorMessage(e));
  }
}
</script>

<template>
  <section class="panel stack" aria-labelledby="photos-heading">
    <h2 id="photos-heading" class="eyebrow">Photographs</h2>
    <ul v-if="photos.length" class="photos">
      <li v-for="(p, i) in photos" :key="p.id">
        <img :src="thumbUrl(photoUrl(p.r2_key), 320)" :alt="`Photo ${i + 1}`">
        <div class="tools">
          <button type="button" class="btn btn-quiet" :disabled="i === 0" :aria-label="`Move photo ${i + 1} earlier`" @click="move(i, -1)">←</button>
          <button type="button" class="btn btn-quiet" :disabled="i === photos.length - 1" :aria-label="`Move photo ${i + 1} later`" @click="move(i, 1)">→</button>
          <button type="button" class="btn btn-quiet" :aria-label="`Remove photo ${i + 1}`" @click="drop(p)">Remove</button>
        </div>
      </li>
    </ul>
    <p v-else class="muted">No photographs yet. The first one becomes the card image.</p>
    <label class="field">
      <span>Add photos</span>
      <input type="file" accept="image/jpeg,image/png,image/webp" multiple :disabled="busy" @change="onFiles">
    </label>
    <p class="muted hint">JPEG, PNG or WebP up to 15 MB each. iPhone HEIC photos need converting to JPEG first.</p>
  </section>
</template>

<style scoped>
.photos { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 14px; }
.photos img { width: 100%; aspect-ratio: 1; object-fit: cover; border: 1px solid var(--rule); background: var(--blush-wash); }
.tools { display: flex; gap: 4px; margin-top: 6px; }
.tools .btn { padding: 6px 8px; font-size: 0.78rem; }
.hint { font-size: 0.82rem; }
</style>