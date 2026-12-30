<script setup lang="ts">
import type { Part, PartPhoto, PartSource, ShopPhoto } from '#shared/types';

const route = useRoute();
const { data, error } = await useFetch<{ part: Part; sources: PartSource[]; photos: PartPhoto[]; shopPhotos: ShopPhoto[] }>(() => `/api/public/parts/${route.params.id}`, { key: `part-${route.params.id}` });
if (error.value || !data.value) throw createError({ statusCode: 404, statusMessage: 'Part not found', fatal: true });
const part = computed(() => data.value!.part);
const sources = computed(() => data.value!.sources);

const SOURCE_LABELS: Record<string, string> = {
  'featherweight-shop-chart': 'The Featherweight Shop: identification chart',
  'featherweight-shop': 'The Featherweight Shop',
  'vintage-singer-parts': 'Vintage Singer Parts',
  'sewing-machines-plus': 'Sewing Machines Plus',
};
const shopPhotos = computed(() => data.value!.shopPhotos.map((s) => ({ url: s.image_url, shop: SOURCE_LABELS[s.source] ?? s.source, listing: s.url })));
const stock = (available: boolean | null) => (available === null ? '' : available ? 'In stock' : 'Sold out');
const facts = computed(() => {
  const p = part.value;
  const compat = [...p.compatibility, ...(p.compatibility_other ? [p.compatibility_other] : [])].join(', ');
  return [
    ['Categories', p.categories.join(', ')],
    ['Machine compatibility', compat],
    ['Original finish / colour', p.original_finish],
    ['Production country', p.production_country],
  ].filter(([, v]) => v) as [string, string][];
});

const heading = () => `${part.value.name}${part.value.part_number ? ` (No. ${part.value.part_number})` : ''}`;
useShareCard({
  title: () => `${heading()} · Parts Database`,
  heading,
  description: () => `${part.value.name}: Singer Featherweight part${part.value.part_number ? ` No. ${part.value.part_number}` : ''}, with sources and collector notes.`,
  photo: data.value.photos[0] ? photoUrl(data.value.photos[0].r2_key) : shopPhotos.value[0]?.url,
});
</script>

<template>
  <article class="stack part">
    <NuxtLink to="/parts" class="muted">← Parts Database</NuxtLink>
    <div>
      <p class="eyebrow">
        {{ part.part_number ? `No. ${part.part_number}` : 'No part #' }}
        <template v-if="part.alt_part_numbers.length"> · also {{ part.alt_part_numbers.join(', ') }}</template>
      </p>
      <h1 class="display">{{ part.name }}</h1>
      <p v-if="part.rarity" class="row">Suggested rarity <RarityPill :rarity="part.rarity" /></p>
    </div>
    <div class="row">
      <NuxtLink :to="`/entry/new?part=${part.id}`" class="btn btn-primary">Add to my collection</NuxtLink>
      <NuxtLink :to="`/wishlist?part=${part.id}`" class="btn">Add to wishlist</NuxtLink>
      <NuxtLink :to="`/parts/suggest?part=${part.id}`" class="btn btn-quiet">Suggest an edit</NuxtLink>
    </div>
    <DecoDivider />
    <PartPhotos :part-id="part.id" :part-name="part.name" :photos="data!.photos" :shop-photos="shopPhotos" />
    <dl v-if="facts.length" class="facts panel">
      <template v-for="[k, v] in facts" :key="k"><dt>{{ k }}</dt><dd>{{ v }}</dd></template>
    </dl>
    <section v-if="part.description" class="panel"><h2 class="eyebrow">About this part</h2><p>{{ part.description }}</p></section>
    <section class="panel">
      <h2 class="eyebrow">Sources</h2>
      <ul v-if="sources.length" class="sources">
        <li v-for="s in sources" :key="s.id">
          <span>{{ SOURCE_LABELS[s.source] ?? s.source }}<template v-if="s.title">: {{ s.title }}</template></span>
          <span v-if="s.retail_price" class="muted">retail asking price {{ formatMoney(s.retail_price, s.currency) }}</span>
          <span v-if="s.variants?.length === 1 && s.variants[0]!.available !== null" class="muted">{{ stock(s.variants[0]!.available) }}</span>
          <span class="muted">last seen {{ formatDate(s.last_seen_at) }}</span>
          <a :href="s.url" target="_blank" rel="noopener nofollow">View at source ↗</a>
          <table v-if="s.variants && s.variants.length > 1" class="options">
            <thead><tr><th>Option</th><th>Shop #</th><th>Price</th><th>Stock</th></tr></thead>
            <tbody>
              <tr v-for="(o, i) in s.variants" :key="i" :class="{ matched: o.matched }">
                <td>{{ o.title ?? 'Standard' }}</td>
                <td>{{ o.sku ?? '–' }}</td>
                <td>{{ formatMoney(o.price, s.currency) || '–' }}</td>
                <td>{{ stock(o.available) || '–' }}</td>
              </tr>
            </tbody>
          </table>
        </li>
      </ul>
      <p v-else class="muted">Added by collectors.</p>
    </section>
  </article>
</template>

<style scoped>
.part { max-width: 860px; }
h1 { font-size: clamp(2rem, 5vw, 3rem); margin: 4px 0 8px; }
.facts { display: grid; grid-template-columns: max-content 1fr; gap: 8px 18px; margin: 0; }
.facts dt { font-size: 0.74rem; letter-spacing: 0.08em; text-transform: uppercase; color: var(--ink-soft); }
.facts dd { margin: 0; }
.sources { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; }
.sources li { display: flex; flex-wrap: wrap; gap: 6px 16px; padding-bottom: 10px; border-bottom: 1px solid var(--rule); }
.options { flex-basis: 100%; border-collapse: collapse; font-size: 0.9rem; color: var(--ink-soft); }
.options th { text-align: left; font-size: 0.74rem; font-weight: 500; letter-spacing: 0.08em; text-transform: uppercase; }
.options th, .options td { padding: 4px 12px 4px 0; }
.options .matched { color: var(--ink); font-weight: 600; }
</style>