<script setup lang="ts">
import { draftToRow, emptyEntryDraft, entryToDraft, validateDraft } from '#shared/entryDraft';
import type { EntryWithRelations } from '#shared/types';

const route = useRoute();
const toast = useToast();
const id = String(route.params.id);
const { get, update, remove } = useEntries();
const { ensureLiveSession } = useSaveGuard();

const entry = ref<EntryWithRelations | null>(null);
const draft = reactive(emptyEntryDraft());
const { restoreDraft, clearDraft, discardDraft, restored } = useFormDraft(`entry-edit-${id}`, draft);
const loading = ref(true);
const { loadError, handleLoadError } = useLoadError();
const saving = ref(false);
useSeoMeta({ title: () => `Edit ${entry.value?.name ?? 'entry'} · FeatherweightFan.com` });

async function load() {
  loading.value = true;
  loadError.value = null;
  try {
    entry.value = await get(id);
    Object.assign(draft, entryToDraft(entry.value));
    restoreDraft();
  } catch (e) {
    // PGRST116: no such row (or not visible to this user); anything else is a failed read, not a missing entry.
    if ((e as { code?: string }).code !== 'PGRST116') await handleLoadError(e);
  } finally {
    loading.value = false;
  }
}
onMounted(load);

async function save() {
  const problem = validateDraft(draft);
  if (problem) return toast.error(problem);
  if (!(await ensureLiveSession())) return;
  saving.value = true;
  try {
    await update(id, draftToRow(draft));
    clearDraft();
    toast.info('Saved');
    await navigateTo(`/entry/${id}`);
  } catch (e) {
    toast.error(errorMessage(e));
  } finally {
    saving.value = false;
  }
}

async function destroy() {
  if (!entry.value || !confirm(`Delete "${entry.value.name}" with its photographs and documents? This cannot be undone.`)) return;
  if (!(await ensureLiveSession())) return;
  try {
    await remove(entry.value);
    clearDraft();
    toast.info('Entry deleted');
    await navigateTo('/collection');
  } catch (e) {
    toast.error(errorMessage(e));
  }
}
</script>

<template>
  <p v-if="loading" class="muted">Loading…</p>
  <LoadError v-else-if="loadError" what="entry" :message="loadError" @retry="load" />
  <p v-else-if="!entry" class="muted">This entry could not be found. <NuxtLink to="/collection">Back to your collection</NuxtLink></p>
  <div v-else class="entry-page stack">
    <div class="row head">
      <div><p class="eyebrow">Editing</p><h1 class="display">{{ entry.name }}</h1></div>
      <NuxtLink :to="`/entry/${id}`" class="btn btn-quiet" @click="clearDraft">View entry</NuxtLink>
    </div>
    <p v-if="restored" class="muted" role="status">Restored your unsaved changes. <button type="button" class="link-button" @click="discardDraft">Discard draft</button></p>
    <DecoDivider />
    <PhotoUploader :entry-id="id" :initial="entry.entry_photos" />
    <form class="panel stack" @submit.prevent="save">
      <EntryForm v-model="draft" />
      <div class="row"><button class="btn btn-primary" type="submit" :disabled="saving">{{ saving ? 'Saving…' : 'Save changes' }}</button></div>
    </form>
    <ValuationHistory :entry-id="id" :initial="entry.valuations" />
    <DocumentUploader :entry-id="id" />
    <LinkedEntriesPicker :entry-id="id" />
    <StudioMembership :entry-id="id" :initial="entry.studio_collection_entries.map((s) => s.collection_id)" />
    <div class="panel"><button class="btn" type="button" @click="destroy">Delete this entry</button></div>
  </div>
</template>

<style scoped>
.entry-page { max-width: 900px; }
.head { justify-content: space-between; }
h1 { font-size: 2.4rem; }
</style>
