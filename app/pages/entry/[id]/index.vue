<script setup lang="ts">
import type { EntryWithRelations } from '#shared/types';

const route = useRoute();
const id = String(route.params.id);
const { get, cached } = useEntries();
const entry = ref<EntryWithRelations | null>(cached.value?.find((x) => x.id === id) ?? null);
const loading = ref(!entry.value);
const { loadError, handleLoadError } = useLoadError();
const active = ref(0);
useSeoMeta({ title: () => `${entry.value?.name ?? 'Entry'} · FeatherweightFan.com` });

async function load() {
  loading.value = !entry.value;
  loadError.value = null;
  try {
    entry.value = await get(id);
  } catch (e) {
    // PGRST116: no such row (or not visible to this user); anything else is a failed read, not a missing entry.
    if ((e as { code?: string }).code !== 'PGRST116') await handleLoadError(e);
  } finally {
    loading.value = false;
  }
}
onMounted(load);

const photos = computed(() => [...(entry.value?.entry_photos ?? [])].sort((a, b) => a.sort_order - b.sort_order));
const facts = computed(() => {
  const e = entry.value;
  if (!e) return [];
  const compat = [...e.compatibility, ...(e.compatibility_other ? [e.compatibility_other] : [])].join(', ');
  return [
    ['Part type', e.part_type],
    ['Categories', e.categories.join(', ')],
    ['Machine compatibility', compat],
    ['Original finish / colour', e.original_finish],
    ['Additional finish / colour', e.additional_finish],
    ['Production country', e.production_country],
    ['With original box', e.with_original_box ? 'Yes' : 'No'],
  ].filter(([, v]) => v) as [string, string][];
});
</script>

<template>
  <p v-if="loading" class="muted">Loading…</p>
  <LoadError v-else-if="loadError" what="entry" :message="loadError" @retry="load" />
  <p v-else-if="!entry" class="muted">This entry could not be found. <NuxtLink to="/collection">Back to your collection</NuxtLink></p>
  <article v-else class="entry stack">
    <div class="row head">
      <div>
        <p class="eyebrow">{{ entry.part_number ? `No. ${entry.part_number}` : 'No part #' }}</p>
        <h1 class="display">{{ entry.name }}</h1>
        <div class="row"><RarityPill :rarity="entry.rarity" /><span v-if="entry.with_original_box" class="boxed">Boxed</span></div>
      </div>
      <NuxtLink :to="`/entry/${id}/edit`" class="btn btn-primary">Edit</NuxtLink>
    </div>
    <DecoDivider />
    <div class="layout">
      <div class="gallery">
        <img v-if="photos[active]" :src="thumbUrl(photoUrl(photos[active]!.r2_key), 1200)" :alt="`${entry.name}, photo ${active + 1}`" class="main">
        <LinkedPartPhoto v-else-if="entry.part_id && entry.part_photo" :part-id="entry.part_id" :url="entry.part_photo" />
        <div v-else class="no-photo panel"><FFMonogram :size="64" /><p class="muted">No photographs yet.</p></div>
        <div v-if="photos.length > 1" class="thumbs">
          <button v-for="(p, i) in photos" :key="p.id" type="button" :aria-label="`Show photo ${i + 1}`" :aria-pressed="i === active" @click="active = i">
            <img :src="thumbUrl(photoUrl(p.r2_key), 160)" alt="">
          </button>
        </div>
      </div>
      <div class="stack">
        <dl class="facts panel">
          <template v-for="[k, v] in facts" :key="k"><dt>{{ k }}</dt><dd>{{ v }}</dd></template>
        </dl>
        <section v-if="entry.description" class="panel"><h2 class="eyebrow">Description</h2><p>{{ entry.description }}</p></section>
        <section v-if="entry.notes" class="panel"><h2 class="eyebrow">Notes</h2><p>{{ entry.notes }}</p></section>
      </div>
    </div>
    <ValuationHistory :key="JSON.stringify(entry.valuations)" :entry-id="id" :initial="entry.valuations" readonly />
    <DocumentUploader :entry-id="id" readonly />
    <LinkedEntriesPicker :entry-id="id" readonly />
  </article>
</template>

<style scoped>
.head { justify-content: space-between; align-items: end; }
h1 { font-size: clamp(2rem, 5vw, 3rem); margin: 4px 0 8px; }
.boxed { padding: 3px 8px; background: var(--ink); color: var(--ivory); font-size: 0.66rem; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; }
.layout { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); gap: 28px; }
@media (max-width: 860px) { .layout { grid-template-columns: 1fr; } }
.main { width: 100%; max-height: 560px; object-fit: contain; background: var(--paper); border: 1px solid var(--rule); }
.no-photo { display: grid; place-items: center; min-height: 280px; }
.thumbs { display: flex; gap: 8px; margin-top: 10px; flex-wrap: wrap; }
.thumbs button { padding: 0; border: 1px solid var(--rule); background: none; cursor: pointer; }
.thumbs button[aria-pressed='true'] { border-color: var(--brass); }
.thumbs img { width: 64px; height: 64px; object-fit: cover; }
.facts { display: grid; grid-template-columns: max-content 1fr; gap: 8px 18px; margin: 0; }
.facts dt { font-size: 0.74rem; letter-spacing: 0.08em; text-transform: uppercase; color: var(--ink-soft); }
.facts dd { margin: 0; }
</style>
