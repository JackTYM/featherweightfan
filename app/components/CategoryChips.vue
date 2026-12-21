<script setup lang="ts">
import { CATEGORIES, type Category } from '#shared/constants';

defineProps<{ counts: Record<Category, number>; total: number; active?: Category }>();
const route = useRoute();
</script>

<template>
  <nav class="chips" aria-label="Filter by category">
    <NuxtLink :to="{ query: { ...route.query, cat: undefined } }" class="chip" :class="{ active: !active }">
      All <span class="count">{{ total }}</span>
    </NuxtLink>
    <NuxtLink v-for="c in CATEGORIES" :key="c" :to="{ query: { ...route.query, cat: c } }" class="chip" :class="{ active: active === c }">
      {{ c }} <span class="count">{{ counts[c] }}</span>
    </NuxtLink>
  </nav>
</template>

<style scoped>
.chips { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 16px; }
</style>
