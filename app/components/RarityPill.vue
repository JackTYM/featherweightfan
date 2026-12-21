<script setup lang="ts">
import { RARITIES, type Rarity } from '#shared/constants';

const props = defineProps<{ rarity: Rarity | null }>();
const scarce = computed(() => props.rarity !== null && RARITIES.indexOf(props.rarity) >= RARITIES.indexOf('Scarce'));
</script>

<template>
  <span v-if="rarity" class="pill" :class="{ scarce }">{{ rarity }}</span>
</template>

<style scoped>
.pill { display: inline-block; padding: 2px 10px; border-radius: 999px; font-size: 0.7rem; font-weight: 600; letter-spacing: 0.07em;
  text-transform: uppercase; background: var(--green-wash); color: var(--green-deep); }
.pill.scarce { background: #f3ead8; color: var(--brass-deep); }
</style>
