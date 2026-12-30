<script setup lang="ts">
import { isCategory, type Category } from '#shared/constants';
import { computeMetrics, isTidyFilter, matchesSearch, matchesTidyFilter, type TidyFilter } from '#shared/metrics';
import type { EntryWithRelations } from '#shared/types';

useSeoMeta({ title: 'My Collection · FeatherweightFan.com' });
const route = useRoute();
const router = useRouter();
const { list } = useEntries();
const { loadError, handleLoadError } = useLoadError();

const entries = ref<EntryWithRelations[]>([]);
const loading = ref(true);
const q = ref(typeof route.query.q === 'string' ? route.query.q : '');
watch(() => route.query.q, (v) => { q.value = typeof v === 'string' ? v : ''; });
watch(q, (v) => {
  if ((route.query.q ?? '') !== v) router.replace({ query: { ...route.query, q: v || undefined } });
});

const cat = computed<Category | undefined>(() => (isCategory(route.query.cat) ? route.query.cat : undefined));
const tidy = computed<TidyFilter | undefined>(() => (isTidyFilter(route.query.tidy) ? route.query.tidy : undefined));
const now = new Date();
const metrics = computed(() => computeMetrics(entries.value, now));
const visible = computed(() =>
  entries.value.filter((e) =>
    (!cat.value || e.categories.includes(cat.value))
    && (!tidy.value || matchesTidyFilter(e, tidy.value, now))
    && matchesSearch(e, q.value)),
);
const TIDY_LABELS: Record<TidyFilter, string> = {
  'no-photo': 'with no photograph',
  'no-value': 'with no valuation',
  'stale-value': 'with valuations over two years old',
  'no-collection': 'not in any collection yet',
};

async function load() {
  loading.value = true;
  loadError.value = null;
  try {
    entries.value = await list();
  } catch (e) {
    await handleLoadError(e);
  } finally {
    loading.value = false;
  }
}
onMounted(load);
</script>

<template>
  <div class="with-metrics">
    <section>
      <header class="head">
        <div>
          <p class="eyebrow">The Catalogue</p>
          <h1 class="display">My Collection</h1>
        </div>
        <dl class="stats">
          <div><dt>Entries</dt><dd class="serif" data-testid="metric-entries">{{ metrics.entryCount }}</dd></div>
          <div><dt>Est. value</dt><dd class="serif" data-testid="metric-value">{{ formatMoney(metrics.totalValue) }}</dd></div>
          <div><dt>With original box</dt><dd class="serif">{{ metrics.boxedCount }}</dd></div>
        </dl>
      </header>
      <DecoDivider />
      <CategoryChips :counts="metrics.byCategory" :total="metrics.entryCount" :active="cat" />
      <div class="filters">
        <label class="sr-only" for="collection-search">Search your collection</label>
        <input id="collection-search" v-model="q" type="search" placeholder="Search part #, name, finish">
        <p v-if="tidy" class="muted">
          Showing entries {{ TIDY_LABELS[tidy] }}.
          <NuxtLink :to="{ query: { ...route.query, tidy: undefined } }">Show everything</NuxtLink>
        </p>
      </div>
      <p v-if="loading" class="muted">Loading your collection…</p>
      <LoadError v-else-if="loadError" what="collection" :message="loadError" @retry="load" />
      <div v-else-if="entries.length === 0" class="panel empty stack">
        <h2 class="serif">Your catalogue is empty</h2>
        <p>Add your first attachment, or start from the <NuxtLink to="/parts">parts database</NuxtLink>.</p>
        <div><NuxtLink class="btn btn-primary" to="/entry/new">+ Add item</NuxtLink></div>
      </div>
      <p v-else-if="visible.length === 0" class="muted">Nothing matches those filters.</p>
      <div v-else class="entry-grid">
        <EntryCard v-for="e in visible" :key="e.id" :entry="e" />
      </div>
    </section>
    <MetricsColumn :metrics="metrics" />
  </div>
</template>

<style scoped>
.head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: end; gap: 20px; }
h1 { font-size: clamp(2.2rem, 5vw, 3.2rem); }
.stats { display: flex; gap: 28px; margin: 0; }
.stats dt { font-size: 0.72rem; letter-spacing: 0.12em; text-transform: uppercase; color: var(--ink-soft); }
.stats dd { margin: 0; font-size: 1.8rem; font-weight: 600; }
.filters { margin-bottom: 20px; display: grid; gap: 8px; max-width: 460px; }
.empty h2 { font-size: 1.6rem; }
</style>
