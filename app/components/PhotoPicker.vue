<script setup lang="ts">
import type { StagedPhoto } from '~/utils/stagedPhoto';

// Photos chosen before the entry exists; the page uploads them once it has been saved.
const photos = defineModel<StagedPhoto[]>({ required: true });
defineProps<{ partId: string | null; partPhoto: string | null; disabled: boolean }>();
const cropping = shallowRef<StagedPhoto | null>(null);

function add(file: File, original: File) {
  photos.value = [...photos.value, stagePhoto(file, original)];
}
function recrop(file: File) {
  const old = cropping.value!;
  photos.value = photos.value.map((p) => (p === old ? stagePhoto(file, old.original) : p));
  cropping.value = null;
  unstagePhoto(old);
}
function drop(photo: StagedPhoto) {
  photos.value = photos.value.filter((p) => p !== photo);
  unstagePhoto(photo);
}
function move(i: number, j: number) {
  const next = [...photos.value];
  [next[i], next[j]] = [next[j]!, next[i]!];
  photos.value = next;
}
onBeforeUnmount(() => photos.value.forEach(unstagePhoto));
</script>

<template>
  <section class="panel stack" aria-labelledby="photos-heading">
    <h2 id="photos-heading" class="eyebrow">Photographs</h2>
    <ul class="photo-grid">
      <li v-for="(p, i) in photos" :key="p.url">
        <div class="shot"><img :src="p.url" :alt="`Photo ${i + 1}`"><span v-if="i === 0" class="tag">Cover</span></div>
        <PhotoTools :index="i" :count="photos.length" :disabled="disabled" @move="(j) => move(i, j)" @crop="cropping = p" @remove="drop(p)" />
      </li>
      <li v-if="!photos.length && partId && partPhoto"><LinkedPartPhoto :part-id="partId" :url="partPhoto" /></li>
      <PhotoAdder :disabled="disabled" @add="add" />
    </ul>
    <p class="muted hint">Choose one or several. They upload when you save the entry. JPEG, PNG, iPhone HEIC and most other photo types, up to 15 MB each.</p>
    <PhotoCropper v-if="cropping" :src="cropping.originalUrl" :filename="cropping.original.name" title="Adjust crop"
      @close="cropping = null" @whole="recrop(cropping.original)" @crop="recrop" />
  </section>
</template>

<style scoped>
.hint { margin: 0; font-size: 0.82rem; }
</style>
