<script setup lang="ts">
import { nextSortOrder } from '#shared/ordering';
import type { EntryWithRelations, StudioCollection } from '#shared/types';

const route = useRoute();
const id = String(route.params.id);
const toast = useToast();
const studio = useStudio();
const { list: listEntries, cached: cachedEntries } = useEntries();
const { ask } = useConfirm();
const { ensureLiveSession } = useSaveGuard();
const collection = ref<StudioCollection | null>(studio.cached.value?.find((c) => c.id === id) ?? null);
const entries = computed(() => cachedEntries.value ?? []);
const details = () => ({ name: collection.value?.name ?? '', description: collection.value?.description ?? '' });
const form = reactive(details());
const loading = ref(!collection.value || !cachedEntries.value);
let changed = false; // since opening: a refresh that started earlier must not undo it
useSeoMeta({ title: () => `${collection.value?.name ?? 'Collection'} · The Studio` });

onMounted(async () => {
  try {
    const [fresh] = await Promise.all([studio.get(id), listEntries()]);
    if (changed) return;
    const before = details();
    const typing = form.name !== before.name || form.description !== before.description;
    collection.value = fresh;
    if (!typing) Object.assign(form, details());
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

function setMembers(ids: string[]) {
  changed = true;
  if (collection.value) collection.value.studio_collection_entries = ids.map((entry_id, sort_order) => ({ entry_id, sort_order }));
}

const saving = ref(false);
const saves = ref(0);
async function save() {
  if (saving.value) return;
  if (!form.name.trim()) return toast.error('Give the collection a name.');
  saving.value = true;
  try {
    if (!(await ensureLiveSession())) return;
    await studio.update(id, { name: form.name.trim(), description: form.description.trim() || null });
    changed = true;
    if (collection.value) Object.assign(collection.value, { name: form.name.trim(), description: form.description.trim() || null });
    saves.value++;
  } catch (e) {
    toast.error(errorMessage(e));
  } finally {
    saving.value = false;
  }
}

function forget(entryId: string) {
  changed = true;
  const c = collection.value;
  if (c) c.studio_collection_entries = c.studio_collection_entries.filter((m) => m.entry_id !== entryId);
}

/** Shown at once, and taken back out if saving fails. */
async function add(entry: EntryWithRelations) {
  changed = true;
  const c = collection.value!;
  const sort_order = nextSortOrder(c.studio_collection_entries);
  c.studio_collection_entries = [...c.studio_collection_entries, { entry_id: entry.id, sort_order }];
  try {
    await studio.addEntry(id, entry.id, sort_order);
  } catch (e) {
    forget(entry.id);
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
    forget(entryId);
  } catch (e) {
    toast.error(errorMessage(e));
  }
}

async function destroy() {
  if (!(await ask({ title: `Delete the collection “${collection.value?.name}”?`, detail: 'Your entries stay in your catalogue.', action: 'Delete collection' }))) return;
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
      <div class="form-action"><SaveButton label="Save" :saving="saving" :saves="saves" /></div>
    </form>
    <ol v-if="members.length" class="members" aria-label="Entries in this collection">
      <li v-for="(e, i) in members" :key="e.id">
        <img v-if="entryCover(e)" :src="thumbUrl(entryCover(e)!, 160)" alt="">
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
    <section class="panel stack" aria-labelledby="add-heading">
      <h2 id="add-heading" class="eyebrow">Add from your catalogue</h2>
      <EntryChooser v-if="candidates.length" :entries="candidates" @add="add" />
      <p v-else class="muted none">{{ entries.length ? 'Everything in your catalogue is in this collection.' : 'Your catalogue is empty.' }} <NuxtLink to="/entry/new">Add an item</NuxtLink></p>
    </section>
    <div><button class="btn" type="button" @click="destroy">Delete collection</button></div>
  </section>
</template>

<style scoped>
h1 { font-size: clamp(2rem, 5vw, 3rem); }
.members { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.members li { display: grid; grid-template-columns: 56px 1fr auto auto; gap: 14px; align-items: center; padding: 8px; background: var(--paper); border: 1px solid var(--rule); }
.members img, .ph { width: 56px; height: 56px; object-fit: cover; background: var(--blush-wash); display: block; }
.name { font-size: 1.2rem; font-weight: 600; color: var(--ink); text-decoration: none; }
.none { margin: 0; }
.tools { display: flex; gap: 4px; }
.tools .btn { padding: 6px 8px; font-size: 0.78rem; }
@media (max-width: 600px) { .members li { grid-template-columns: 48px 1fr; } .tools { grid-column: 1 / -1; } }
</style>