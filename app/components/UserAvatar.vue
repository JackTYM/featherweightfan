<script setup lang="ts">
const props = defineProps<{ url: string | null | undefined; name: string; size: number }>();
const initials = computed(() => (props.name || '?').split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase());
</script>

<template>
  <span class="avatar" :style="{ width: `${size}px`, height: `${size}px`, fontSize: `${size * 0.32}px` }">
    <img v-if="url" :src="thumbUrl(url, size * 2)" alt="">
    <span v-else aria-hidden="true">{{ initials }}</span>
  </span>
</template>

<style scoped>
.avatar { flex: none; display: grid; place-items: center; overflow: hidden; border: 2px solid var(--brass); border-radius: 50%; background: var(--blush-wash); color: var(--brass-deep); font-weight: 600; }
img { width: 100%; height: 100%; object-fit: cover; }
</style>
