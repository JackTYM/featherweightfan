<script setup lang="ts">
defineProps<{ partId: string; url: string }>();
</script>

<template>
  <figure>
    <img :src="thumbUrl(url, 640)" alt="Photo of the linked part">
    <figcaption class="muted">Reference photo, <NuxtLink :to="`/parts/${partId}`" target="_blank">credited in the parts database</NuxtLink>. Your own replace it.</figcaption>
  </figure>
</template>

<style scoped>
figure { margin: 0; display: grid; gap: 6px; }
img { width: 100%; aspect-ratio: 4 / 3; object-fit: scale-down; border: 1px solid var(--rule); background: var(--ivory); }
figcaption { font-size: 0.82rem; }
</style>
