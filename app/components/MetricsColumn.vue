<script setup lang="ts">
import { RARITIES } from '#shared/constants';
import type { CollectionMetrics, TidyFilter } from '#shared/metrics';

// linkBase null hides "Worth a tidy-up" (used on public profiles).
const props = withDefaults(defineProps<{ metrics: CollectionMetrics; linkBase?: string | null }>(), { linkBase: '/collection' });
const route = useRoute();
const active = computed(() => route.query.tidy);
const max = computed(() => Math.max(1, ...RARITIES.map((r) => props.metrics.byRarity[r])));
const tidy = computed<{ key: TidyFilter; label: string; count: number }[]>(() => [
  { key: 'no-photo', label: 'With no photograph', count: props.metrics.noPhoto },
  { key: 'no-value', label: 'With no valuation', count: props.metrics.noValuation },
  { key: 'stale-value', label: 'Valuations over two years old', count: props.metrics.staleValuation },
  { key: 'no-collection', label: 'Not in any collection yet', count: props.metrics.notInCollection },
].filter((t) => t.count) as { key: TidyFilter; label: string; count: number }[]);
</script>

<template>
  <aside class="metrics stack" aria-label="Collection metrics">
    <section class="panel">
      <h2 class="eyebrow">How scarce it all is</h2>
      <ul class="bars">
        <li v-for="(r, i) in RARITIES" :key="r">
          <span class="label">{{ r }}</span>
          <span class="track"><span class="bar" :class="{ scarce: i >= 3 }" :style="{ width: `${(metrics.byRarity[r] / max) * 100}%` }" /></span>
          <span class="n serif" :data-testid="`rarity-count-${r}`">{{ metrics.byRarity[r] }}</span>
        </li>
      </ul>
      <p v-if="metrics.unrated" class="muted small">{{ metrics.unrated }} not yet rated</p>
    </section>
    <section v-if="linkBase && tidy.length" class="panel">
      <h2 class="eyebrow">Worth a tidy-up</h2>
      <ul class="tidy">
        <li v-for="t in tidy" :key="t.key">
          <NuxtLink :to="{ path: linkBase, query: { tidy: t.key === active ? undefined : t.key } }" :class="{ active: t.key === active }" :aria-current="t.key === active ? 'true' : undefined">
            <span>{{ t.label }}</span><span class="n serif">{{ t.count }}</span>
          </NuxtLink>
        </li>
      </ul>
    </section>
  </aside>
</template>

<style scoped>
h2 { margin-bottom: 14px; }
ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; }
.bars li { display: grid; grid-template-columns: 92px 1fr 28px; align-items: center; gap: 10px; font-size: 0.85rem; }
.track { height: 10px; background: var(--ivory); border: 1px solid var(--rule); }
.bar { display: block; height: 100%; background: var(--green); }
.bar.scarce { background: var(--brass); }
.n { text-align: right; font-size: 1.1rem; font-weight: 600; }
.tidy a { display: flex; justify-content: space-between; gap: 12px; padding: 8px 0; border-bottom: 1px solid var(--rule); color: var(--ink); text-decoration: none; }
.tidy a.active { margin: 0 -10px; padding-inline: 10px; background: var(--blush-wash); border-bottom-color: var(--brass); font-weight: 600; }
.tidy a:hover span:first-child { text-decoration: underline; }
.small { font-size: 0.8rem; margin: 10px 0 0; }
</style>
