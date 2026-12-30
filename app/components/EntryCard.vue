<script setup lang="ts">
import { latestValuation } from '#shared/metrics';
import type { EntryWithRelations } from '#shared/types';

// `to`: undefined = link to the private entry page; null = no link (public profile).
const props = defineProps<{ entry: EntryWithRelations; to?: string | null }>();
const cover = computed(() => entryCover(props.entry));
const borrowed = computed(() => !!cover.value && !props.entry.entry_photos.length);
const value = computed(() => latestValuation(props.entry.valuations));
const link = computed(() => (props.to === undefined ? `/entry/${props.entry.id}` : props.to));
</script>

<template>
  <article class="card">
    <div class="photo">
      <img v-if="cover" :src="thumbUrl(cover, 480)" :alt="entry.name" :class="{ borrowed }" loading="lazy">
      <div v-else class="no-photo" aria-hidden="true"><FFMonogram :size="44" /></div>
      <span v-if="entry.with_original_box" class="boxed">Boxed</span>
      <span v-if="borrowed" class="reference">Reference photo</span>
    </div>
    <div class="body">
      <p class="pn">{{ entry.part_number ? `No. ${entry.part_number}` : 'No part #' }}</p>
      <h3 class="name serif">
        <NuxtLink v-if="link" :to="link">{{ entry.name }}</NuxtLink>
        <template v-else>{{ entry.name }}</template>
      </h3>
      <p v-if="entry.categories.length" class="cats">{{ entry.categories.join(' · ') }}</p>
      <div class="foot">
        <RarityPill :rarity="entry.rarity" />
        <span v-if="value" class="value serif">{{ formatMoney(value.amount, value.currency) }}</span>
      </div>
    </div>
  </article>
</template>

<style scoped>
.card { position: relative; background: var(--paper); border: 1px solid var(--rule); border-radius: var(--radius); box-shadow: var(--shadow-card);
  display: flex; flex-direction: column; transition: box-shadow 0.15s ease; }
.card::after { content: ''; position: absolute; inset: 5px; border: 1px solid transparent; pointer-events: none; transition: border-color 0.15s ease; }
.card:hover::after, .card:focus-within::after { border-color: var(--brass); }
.photo { position: relative; aspect-ratio: 4 / 3; background: var(--blush-wash); border-bottom: 1px solid var(--rule); }
.photo img { width: 100%; height: 100%; object-fit: cover; }
.photo img.borrowed { object-fit: scale-down; }
.reference { position: absolute; right: 8px; bottom: 8px; padding: 2px 7px; background: var(--paper); color: var(--ink-soft); border: 1px solid var(--rule); font-size: 0.7rem; }
.no-photo { height: 100%; display: grid; place-items: center; opacity: 0.6; }
.boxed { position: absolute; top: 10px; left: 10px; padding: 3px 8px; background: var(--ink); color: var(--ivory); font-size: 0.66rem;
  font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; border: 1px solid var(--brass); }
.body { padding: 12px 14px 14px; display: grid; gap: 4px; flex: 1; }
.pn { margin: 0; font-size: 0.74rem; letter-spacing: 0.12em; text-transform: uppercase; color: var(--brass-deep); font-weight: 600; }
.name { font-size: 1.3rem; font-weight: 600; }
.name a { color: var(--ink); text-decoration: none; }
.name a::before { content: ''; position: absolute; inset: 0; } /* whole card clickable */
.cats { margin: 0; font-size: 0.82rem; color: var(--ink-soft); }
.foot { margin-top: auto; display: flex; align-items: center; justify-content: space-between; padding-top: 8px; }
.value { font-size: 1.15rem; font-weight: 600; }
</style>
