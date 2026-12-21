<script setup lang="ts">
import { nextSortOrder } from '#shared/ordering';
import type { EntryWithRelations, StudioCollection } from '#shared/types';

const route = useRoute();
const id = String(route.params.id);
const toast = useToast();
const studio = useStudio();
const { list: listEntries } = useEntries();
const { ensureLiveSession } = useSaveGuard();
const collection = ref<StudioCollection | null>(null);
const entries = ref<EntryWithRelations[]>([]);
const form = reactive({ name: '', description: '' });
const toAdd = ref('');
const loading = ref(true);
useSeoMeta({ title: () => `${collection.value?.name ?? 'Collection'} · The Studio` });

onMounted(async () => {
  try {
    [collection.value, entries.value] = await Promise.all([studio.get(id), listEntries()]);
    Object.assign(form, { name: collection.value.name, description: collection.value.description ?? '' });
  } catch (e) {
    toast.error(errorMessage(e));
  } finally {
    loading.value = false;
  }
});

const members = computed(() =>
  [...(collection.value?.studio_collection_entries ?? [])]
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((m) => entries.value.find((e) => e.id === m.entry_id))
    .filter((e): e is EntryWithRelations => !!e),
);
const candidates = computed(() => entries.value.filter((e) => !members.value.some((m) => m.id === e.id)));
const optionLabel = (e: EntryWithRelations) => (e.part_number ? `${e.name} (${e.part_number})` : e.name);
const cover = (e: EntryWithRelations) => [...e.entry_photos].sort((a, b) => a.sort_order - b.sort_order)[0];

function setMembers(ids: string[]) {
  if (collection.value) collection.value.studio_collection_entries = ids.map((entry_id, sort_order) => ({ entry_id, sort_order }));
}

async function save() {
  if (!form.name.trim()) return toast.error('Give the collection a name.');
  if (!(await ensureLiveSession())) return;
  try {
    await studio.update(id, { name: form.name.trim(), description: form.description.trim() || null });
    if (collection.value) collection.value.name = form.name.trim();
    toast.info('Collection saved');
  } catch (e) {
    toast.error(errorMessage(e));
  }
}

async function add() {
  if (!toAdd.value) return;
  try {
    await studio.addEntry(id, toAdd.value, nextSortOrder(collection.value?.studio_collection_entries ?? []));
    setMembers([...members.value.map((m) => m.id), toAdd.value]);
    toAdd.value = '';
  } catch (e) {
    toast.error(errorMessage(e));
  }
}

async function move(i: number, dir: -1 | 1) {
  const ids = members.value.map((m) => m.id);
  const j = i + dir;
  if (j < 0 || j >= ids.length) return;
  const previous = [...ids];
  [ids[i], ids[j]] = [ids[j]!, ids[i]!];
  setMembers(ids);
  try {
    await studio.reorder(id, ids);
  } catch (e) {
    setMembers(previous);
    toast.error(errorMessage(e));
  }
}

async function drop(entryId: string) {
  try {
    await studio.removeEntry(id, entryId);
    setMembers(members.value.map((m) => m.id).filter((x) => x !== entryId));
  } catch (e) {
    toast.error(errorMessage(e));
  }
}

async function destroy() {
  if (!confirm(`Delete the collection "${collection.value?.name}"? Your entries stay in your catalogue.`)) return;
  try {
    await studio.remove(id);
    await navigateTo('/studio');
  } catch (e) {
    toast.error(errorMessage(e));
  }
}
</script>

<template>
  <p v-if="loading" class="muted">Loading…</p>
  <p v-else-if="!collection" class="muted">Collection not found. <NuxtLink to="/studio">Back to The Studio</NuxtLink></p>
  <section v-else class="stack">
    <div><p class="eyebrow">The Studio</p><h1 class="display">{{ collection.name }}</h1></div>
    <DecoDivider />
    <form class="panel form-grid" @submit.prevent="save">
      <label class="field"><span>Name</span><input v-model="form.name" type="text" maxlength="200"></label>
      <label class="field"><span>Description</span><input v-model="form.description" type="text" maxlength="2000"></label>
      <div class="field"><span>&nbsp;</span><button class="btn" type="submit">Save</button></div>
    </form>
    <ol v-if="members.length" class="members" aria-label="Entries in this collection">
      <li v-for="(e, i) in members" :key="e.id">
        <img v-if="cover(e)" :src="thumbUrl(photoUrl(cover(e)!.r2_key), 160)" alt="">
        <span v-else class="ph" aria-hidden="true" />
        <NuxtLink :to="`/entry/${e.id}`" class="serif name">{{ e.name }}</NuxtLink>
        <span class="muted">{{ e.part_number ? `No. ${e.part_number}` : '' }}</span>
        <span class="tools">
          <button type="button" class="btn btn-quiet" :disabled="i === 0" :aria-label="`Move ${e.name} earlier`" @click="move(i, -1)">↑</button>
          <button type="button" class="btn btn-quiet" :disabled="i === members.length - 1" :aria-label="`Move ${e.name} later`" @click="move(i, 1)">↓</button>
          <button type="button" class="btn btn-quiet" @click="drop(e.id)">Remove</button>
        </span>
      </li>
    </ol>
    <p v-else class="muted">No entries in this collection yet.</p>
    <form v-if="candidates.length" class="panel form-grid" @submit.prevent="add">
      <label class="field">
        <span>Add an entry</span>
        <select v-model="toAdd"><option value="">Choose…</option><option v-for="e in candidates" :key="e.id" :value="e.id">{{ optionLabel(e) }}</option></select>
      </label>
      <div class="field"><span>&nbsp;</span><button class="btn btn-primary" type="submit" :disabled="!toAdd">Add to collection</button></div>
    </form>
    <div><button class="btn" type="button" @click="destroy">Delete collection</button></div>
  </section>
</template>

<style scoped>
h1 { font-size: clamp(2rem, 5vw, 3rem); }
.members { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.members li { display: grid; grid-template-columns: 56px 1fr auto auto; gap: 14px; align-items: center; padding: 8px; background: var(--paper); border: 1px solid var(--rule); }
.members img, .ph { width: 56px; height: 56px; object-fit: cover; background: var(--blush-wash); display: block; }
.name { font-size: 1.2rem; font-weight: 600; color: var(--ink); text-decoration: none; }
.tools { display: flex; gap: 4px; }
.tools .btn { padding: 6px 8px; font-size: 0.78rem; }
@media (max-width: 600px) { .members li { grid-template-columns: 48px 1fr; } .tools { grid-column: 1 / -1; } }
</style>