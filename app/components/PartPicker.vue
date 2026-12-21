<script setup lang="ts">
import type { PartSummary } from '#shared/types';

const emit = defineEmits<{ pick: [part: PartSummary] }>();
const props = withDefaults(defineProps<{ label?: string }>(), { label: 'Start from the parts database' });
const q = ref('');
const results = ref<PartSummary[]>([]);
let timer: ReturnType<typeof setTimeout> | undefined;
let requestId = 0; // responses from older searches (or from before a pick) are ignored

watch(q, (value) => {
  clearTimeout(timer);
  const id = ++requestId;
  if (value.trim().length < 2) {
    results.value = [];
    return;
  }
  timer = setTimeout(async () => {
    try {
      const res = await $fetch<{ items: PartSummary[] }>('/api/public/parts', { query: { q: value.trim(), limit: 8 } });
      if (id === requestId) results.value = res.items;
    } catch {
      if (id === requestId) results.value = [];
    }
  }, 250);
});

function choose(part: PartSummary) {
  clearTimeout(timer);
  requestId++;
  emit('pick', part);
  q.value = '';
  results.value = [];
}
</script>

<template>
  <div class="picker">
    <label class="field">
      <span>{{ props.label }}</span>
      <input v-model="q" type="search" autocomplete="off" placeholder="Type a part # or name, e.g. 45321 or ruffler">
    </label>
    <ul v-if="results.length" class="results" aria-label="Matching parts">
      <li v-for="p in results" :key="p.id">
        <button type="button" @click="choose(p)">
          <span class="serif">{{ p.name }}</span>
          <span class="muted">{{ p.part_number ? `No. ${p.part_number}` : '' }}</span>
        </button>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.picker { position: relative; }
.results { position: absolute; z-index: 5; left: 0; right: 0; margin: 4px 0 0; padding: 4px 0; list-style: none; background: var(--paper);
  border: 1px solid var(--brass); box-shadow: var(--shadow-card); max-height: 320px; overflow: auto; }
.results button { width: 100%; display: flex; justify-content: space-between; gap: 12px; padding: 8px 12px; background: none; border: 0; text-align: left; font: inherit; cursor: pointer; }
.results button:hover, .results button:focus-visible { background: var(--blush-wash); }
.serif { font-size: 1.1rem; font-weight: 600; }
</style>