<script setup lang="ts">
import { matchesSearch } from '#shared/metrics';
import type { EntryWithRelations } from '#shared/types';

// Picture tiles of the entries that can still be added. One click adds one.
const props = defineProps<{ entries: EntryWithRelations[] }>();
const emit = defineEmits<{ add: [entry: EntryWithRelations] }>();
const SEARCH_FROM = 9;
const query = ref('');
const shown = computed(() => props.entries.filter((e) => matchesSearch(e, query.value)));
const listEl = ref<HTMLElement | null>(null);
const added = ref('');

async function choose(entry: EntryWithRelations, i: number) {
  emit('add', entry);
  added.value = `${entry.name} added`;
  await nextTick(); // the tile is gone: keep keyboard users at the same spot
  const tiles = listEl.value?.querySelectorAll('button');
  tiles?.[Math.min(i, tiles.length - 1)]?.focus();
}
</script>

<template>
  <div class="stack">
    <input v-if="entries.length >= SEARCH_FROM || query" v-model="query" type="search" placeholder="Search by name, part number or finish" aria-label="Search your entries">
    <ul v-if="shown.length" ref="listEl" class="tiles">
      <li v-for="(e, i) in shown" :key="e.id">
        <button type="button" :aria-label="`Add ${e.name}${e.part_number ? ` (${e.part_number})` : ''}`" @click="choose(e, i)">
          <span class="pic">
            <img v-if="entryCover(e)" :src="thumbUrl(entryCover(e)!, 320)" alt="" loading="lazy">
            <FFMonogram v-else :size="36" />
            <span class="plus" aria-hidden="true">+</span>
          </span>
          <span class="name serif">{{ e.name }}</span>
          <span class="muted pn">{{ e.part_number ? `No. ${e.part_number}` : 'No part #' }}</span>
        </button>
      </li>
    </ul>
    <p v-else class="muted none">Nothing matches “{{ query }}”.</p>
    <p class="sr-only" role="status">{{ added }}</p>
  </div>
</template>

<style scoped>
.tiles { list-style: none; margin: 0; padding: 4px; display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 14px; max-height: 460px; overflow-y: auto; }
button { display: flex; flex-direction: column; width: 100%; height: 100%; padding: 0 0 10px; border: 1px solid var(--rule); border-radius: var(--radius); background: var(--paper);
  color: var(--ink); font: inherit; text-align: left; cursor: pointer; }
button:hover { border-color: var(--brass); }
.pic { position: relative; display: grid; place-items: center; width: 100%; aspect-ratio: 4 / 3; margin-bottom: 8px; background: var(--blush-wash); border-bottom: 1px solid var(--rule); overflow: hidden; }
.pic img { width: 100%; height: 100%; object-fit: cover; }
.plus { position: absolute; right: 8px; bottom: 8px; display: grid; place-items: center; width: 30px; height: 30px; border: 1px solid var(--brass); border-radius: 50%;
  background: var(--paper); font-size: 1.2rem; line-height: 1; }
button:hover .plus, button:focus-visible .plus { background: var(--ink); color: var(--ivory); }
.name, .pn { padding: 0 10px; }
.name { font-size: 1.08rem; font-weight: 600; line-height: 1.2; }
.pn { font-size: 0.78rem; }
.none { margin: 0; }
@media (max-width: 520px) { .tiles { grid-template-columns: 1fr 1fr; gap: 10px; } }
</style>
