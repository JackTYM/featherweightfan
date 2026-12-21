<script setup lang="ts">
import type { PartSummary } from '#shared/types';

defineProps<{ part: PartSummary }>();
</script>

<template>
  <NuxtLink :to="`/parts/${part.id}`" class="part-card">
    <p class="pn">
      {{ part.part_number ? `No. ${part.part_number}` : 'No part #' }}
      <span v-if="part.alt_part_numbers.length" class="alt">· also {{ part.alt_part_numbers.join(', ') }}</span>
    </p>
    <h3 class="serif name">{{ part.name }}</h3>
    <p v-if="part.categories.length" class="cats">{{ part.categories.join(' · ') }}</p>
    <div class="foot">
      <span class="muted">{{ part.compatibility.join(', ') }}</span>
      <RarityPill :rarity="part.rarity" />
    </div>
  </NuxtLink>
</template>

<style scoped>
.part-card { display: grid; gap: 4px; padding: 14px 16px; background: var(--paper); border: 1px solid var(--rule); color: var(--ink);
  text-decoration: none; box-shadow: var(--shadow-card); }
.part-card:hover { border-color: var(--brass); }
.pn { margin: 0; font-size: 0.74rem; letter-spacing: 0.12em; text-transform: uppercase; color: var(--brass-deep); font-weight: 600; }
.alt { text-transform: none; letter-spacing: 0; font-weight: 400; }
.name { font-size: 1.3rem; font-weight: 600; }
.cats { margin: 0; font-size: 0.82rem; color: var(--ink-soft); }
.foot { display: flex; justify-content: space-between; align-items: center; margin-top: 6px; font-size: 0.82rem; }
</style>
