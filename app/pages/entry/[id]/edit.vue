<script setup lang="ts">
import { draftToRow, emptyEntryDraft, entryToDraft, validateDraft } from '#shared/entryDraft';
import type { EntryWithRelations } from '#shared/types';

const route = useRoute();
const toast = useToast();
const id = String(route.params.id);
const { get, update, remove } = useEntries();
const { ask } = useConfirm();
const valuations = ref<{ addTyped: () => Promise<boolean> } | null>(null);
const { ensureLiveSession } = useSaveGuard();

const entry = ref<EntryWithRelations | null>(null);
const draft = reactive(emptyEntryDraft());
const { restoreDraft, clearDraft, discardDraft, restored } = useFormDraft(`entry-edit-${id}`, draft);
const covers = ref<Record<string, string>>({});
const loading = ref(true);
const { loadError, handleLoadError } = useLoadError();
const saving = ref(false);
const deleting = ref(false);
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
onMounted(async () => { covers.value = await fetchPartCovers(); });

async function save() {
  if (saving.value) return;
  saving.value = true; // before any await, so a double click cannot start a second save
  try {
    const problem = validateDraft(draft);
    if (problem) return toast.error(problem);
    if (!(await ensureLiveSession())) return;
    if (!(await valuations.value!.addTyped())) return;
    await update(id, draftToRow(draft));
    clearDraft();
    await get(id).catch(() => {}); // so the next page shows the new details straight away
    toast.info('Saved');
    await navigateTo(`/entry/${id}`);
  } catch (e) {
    toast.error(errorMessage(e));
  } finally {
    saving.value = false;
  }
}

async function destroy() {
  if (deleting.value || !entry.value) return;
  if (!(await ask({ title: `Delete “${entry.value.name}”?`, detail: 'Its photographs, valuations and documents are deleted too. This cannot be undone.', action: 'Delete entry' }))) return;
  deleting.value = true;
  try {
    if (!(await ensureLiveSession())) return;
    await remove(entry.value);
    clearDraft();
    toast.info('Entry deleted');
    await navigateTo('/collection');
  } catch (e) {
    toast.error(errorMessage(e));
  } finally {
    deleting.value = false;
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
    <PhotoUploader :entry-id="id" :initial="entry.entry_photos" :part-id="draft.part_id" :part-photo="covers[draft.part_id ?? ''] ?? null" />
    <form id="entry-form" class="panel" @submit.prevent="save"><EntryForm v-model="draft" /></form>
    <ValuationHistory ref="valuations" :entry-id="id" :initial="entry.valuations" />
    <DocumentUploader :entry-id="id" />
    <LinkedEntriesPicker :entry-id="id" />
    <StudioMembership :entry-id="id" />
    <div class="save-bar row">
      <button class="btn btn-primary" type="submit" form="entry-form" :disabled="saving || deleting">{{ saving ? 'Saving…' : 'Save changes' }}</button>
      <button class="btn btn-quiet" type="button" :disabled="saving || deleting" @click="destroy">{{ deleting ? 'Deleting…' : 'Delete this entry' }}</button>
    </div>
  </div>
</template>

<style scoped>
.entry-page { max-width: 900px; }
.head, .save-bar { justify-content: space-between; }
.save-bar { position: sticky; bottom: 0; z-index: 5; padding: 14px 20px; background: var(--paper); border: 1px solid var(--rule); border-top-color: var(--brass); box-shadow: var(--shadow-card); }
h1 { font-size: 2.4rem; }
</style>