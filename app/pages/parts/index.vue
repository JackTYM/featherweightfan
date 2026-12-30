<script setup lang="ts">
import { CATEGORIES, MACHINES, RARITIES } from '#shared/constants';
import type { PartSummary } from '#shared/types';

const PAGE = 48;
const route = useRoute();
const router = useRouter();
const query = computed(() => ({
  q: route.query.q, category: route.query.category, machine: route.query.machine,
  rarity: route.query.rarity, offset: route.query.offset, limit: PAGE,
}));
const { data, pending } = await useFetch<{ items: PartSummary[]; total: number }>('/api/public/parts', { query });
const q = ref(typeof route.query.q === 'string' ? route.query.q : '');
const offset = computed(() => Number(route.query.offset ?? 0) || 0);

function setParam(key: string, value: string | number | undefined) {
  router.push({ query: { ...route.query, [key]: value || undefined, ...(key === 'offset' ? {} : { offset: undefined }) } });
}

useShareCard({
  title: () => 'Parts Database · FeatherweightFan.com',
  heading: () => 'Singer Featherweight Parts Database',
  description: () => 'An open, community-curated database of Singer Featherweight 221 and 222 parts, attachments and accessories, with part numbers and source links.',
});
</script>

<template>
  <section class="stack">
    <div>
      <p class="eyebrow">Open database</p>
      <h1 class="display">Parts Database</h1>
      <p class="muted intro">
        Singer Featherweight 221 &amp; 222 parts, attachments and accessories. Facts are gathered from public sources
        and corrected by collectors, and every record links to where it came from.
      </p>
    </div>
    <DecoDivider />
    <form class="filters" role="search" @submit.prevent="setParam('q', q.trim())">
      <label class="field"><span>Search</span><input v-model="q" type="search" placeholder="Part # or name"></label>
      <label class="field"><span>Category</span>
        <select :value="route.query.category ?? ''" @change="setParam('category', ($event.target as HTMLSelectElement).value)">
          <option value="">All</option><option v-for="c in CATEGORIES" :key="c" :value="c">{{ c }}</option>
        </select></label>
      <label class="field"><span>Machine</span>
        <select :value="route.query.machine ?? ''" @change="setParam('machine', ($event.target as HTMLSelectElement).value)">
          <option value="">All</option><option v-for="m in MACHINES" :key="m" :value="m">{{ m }}</option>
        </select></label>
      <label class="field"><span>Rarity</span>
        <select :value="route.query.rarity ?? ''" @change="setParam('rarity', ($event.target as HTMLSelectElement).value)">
          <option value="">All</option><option v-for="r in RARITIES" :key="r" :value="r">{{ r }}</option>
        </select></label>
      <div class="form-action"><button class="btn btn-primary" type="submit">Search</button></div>
    </form>
    <p class="muted" aria-live="polite">{{ pending ? 'Searching…' : `${data?.total ?? 0} parts` }}</p>
    <div class="grid">
      <PartCard v-for="p in data?.items ?? []" :key="p.id" :part="p" />
    </div>
    <nav v-if="(data?.total ?? 0) > PAGE" class="row pager" aria-label="Pages">
      <button class="btn" type="button" :disabled="offset === 0" @click="setParam('offset', Math.max(0, offset - PAGE))">← Previous</button>
      <span class="muted">{{ offset + 1 }}–{{ Math.min(offset + PAGE, data?.total ?? 0) }} of {{ data?.total }}</span>
      <button class="btn" type="button" :disabled="offset + PAGE >= (data?.total ?? 0)" @click="setParam('offset', offset + PAGE)">Next →</button>
    </nav>
    <p class="muted">Know a part that's missing? <NuxtLink to="/parts/suggest">Suggest a new part</NuxtLink>.</p>
  </section>
</template>

<style scoped>
h1 { font-size: clamp(2.2rem, 5vw, 3.2rem); }
.intro { max-width: 680px; }
.filters { display: grid; grid-template-columns: 2fr repeat(3, 1fr) auto; gap: 12px; align-items: end; }
@media (max-width: 860px) { .filters { grid-template-columns: 1fr 1fr; } }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 16px; }
.pager { justify-content: center; }
</style>