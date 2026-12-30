<script setup lang="ts">
import { nextSortOrder } from '#shared/ordering';
import type { StudioCollection } from '#shared/types';

const props = defineProps<{ entryId: string }>();
const toast = useToast();
const studio = useStudio();
const { cached: cachedEntries, list: listEntries } = useEntries();
const { ensureLiveSession } = useSaveGuard();
const collections = computed(() => studio.cached.value ?? []);
const entries = computed(() => cachedEntries.value ?? []);
const ready = ref(false);
const busy = ref(false);
const name = ref('');

onMounted(async () => {
  try {
    await Promise.all([studio.list(), cachedEntries.value ?? listEntries()]);
    ready.value = true;
  } catch (e) {
    toast.error(errorMessage(e));
  }
});

const isIn = (c: StudioCollection) => c.studio_collection_entries.some((m) => m.entry_id === props.entryId);
const count = (c: StudioCollection) => `${c.studio_collection_entries.length} ${c.studio_collection_entries.length === 1 ? 'entry' : 'entries'}`;

async function toggle(c: StudioCollection) {
  if (busy.value) return;
  busy.value = true;
  try {
    if (isIn(c)) {
      await studio.removeEntry(c.id, props.entryId);
      c.studio_collection_entries = c.studio_collection_entries.filter((m) => m.entry_id !== props.entryId);
    } else {
      const sort_order = nextSortOrder(c.studio_collection_entries);
      await studio.addEntry(c.id, props.entryId, sort_order);
      c.studio_collection_entries = [...c.studio_collection_entries, { entry_id: props.entryId, sort_order }];
    }
  } catch (e) {
    toast.error(errorMessage(e));
  } finally {
    busy.value = false;
  }
}

async function createOne() {
  if (busy.value || !name.value.trim()) return;
  busy.value = true;
  let id: string;
  try {
    if (!(await ensureLiveSession())) return;
    id = (await studio.create(name.value.trim(), null)).id;
    name.value = '';
  } catch (e) {
    toast.error(errorMessage(e));
    return;
  } finally {
    busy.value = false;
  }
  await toggle(collections.value.find((c) => c.id === id)!);
}
</script>

<template>
  <section class="panel stack" aria-labelledby="studio-heading">
    <div>
      <h2 id="studio-heading" class="eyebrow">In The Studio</h2>
      <p class="muted intro">{{ collections.length ? 'Choose the collections this piece belongs to.' : 'Collections group similar pieces together. Start one with this piece.' }}</p>
    </div>
    <ul v-if="collections.length" class="colls">
      <li v-for="c in collections" :key="c.id">
        <button type="button" class="coll" :class="{ in: isIn(c) }" :aria-pressed="isIn(c)" :disabled="!ready" @click="toggle(c)">
          <span class="pic">
            <img v-if="collectionCover(c, entries)" :src="thumbUrl(collectionCover(c, entries)!, 160)" alt="">
            <FFMonogram v-else :size="28" />
          </span>
          <span class="text"><span class="name serif">{{ c.name }}</span><span class="muted count">{{ count(c) }}</span></span>
          <span class="mark" aria-hidden="true">{{ isIn(c) ? '✓' : '+' }}</span>
        </button>
      </li>
    </ul>
    <form class="new" @submit.prevent="createOne">
      <input v-model="name" type="text" maxlength="200" placeholder="New collection, e.g. Hemmers" aria-label="New collection name">
      <button class="btn" type="submit" :disabled="!ready || busy || !name.trim()">Create and add</button>
    </form>
  </section>
</template>

<style scoped>
.intro { margin: 6px 0 0; }
.colls { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 12px; }
.coll { display: flex; align-items: center; gap: 12px; width: 100%; padding: 8px 12px 8px 8px; border: 1px solid var(--rule); border-radius: var(--radius); background: var(--paper); color: var(--ink); font: inherit; text-align: left; cursor: pointer; }
.coll:hover { border-color: var(--brass); }
.coll.in { border-color: var(--brass); background: var(--blush-wash); }
.pic { flex: none; display: grid; place-items: center; width: 56px; height: 56px; background: var(--blush-wash); overflow: hidden; }
.pic img { width: 100%; height: 100%; object-fit: cover; }
.text { flex: 1; min-width: 0; display: grid; }
.name { font-size: 1.15rem; font-weight: 600; line-height: 1.2; overflow-wrap: anywhere; }
.count { font-size: 0.8rem; }
.mark { flex: none; display: grid; place-items: center; width: 28px; height: 28px; border: 1px solid var(--brass); border-radius: 50%; line-height: 1; }
.in .mark { background: var(--ink); color: var(--ivory); border-color: var(--ink); }
.new { display: flex; flex-wrap: wrap; gap: 10px; }
.new input { flex: 1 1 220px; max-width: 360px; }
</style>
