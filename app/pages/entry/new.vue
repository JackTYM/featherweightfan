<script setup lang="ts">
import { draftToRow, emptyEntryDraft, partToDraft, validateDraft } from '#shared/entryDraft';
import { isUuid } from '#shared/ids';
import type { Part } from '#shared/types';
import type { StagedPhoto } from '~/utils/stagedPhoto';

useSeoMeta({ title: 'Add an item · FeatherweightFan.com' });
const route = useRoute();
const toast = useToast();
const { create } = useEntries();
const { add: addValuation } = useValuations();
const { add: addPhoto } = usePhotos();
const { ensureLiveSession } = useSaveGuard();

const state = reactive({
  draft: emptyEntryDraft(),
  valuation: { amount: '' as number | '', valued_on: todayIso(), note: '' },
});
const { restoreDraft, clearDraft, discardDraft, restored } = useFormDraft('entry-new', state);
const photos = shallowRef<StagedPhoto[]>([]); // not part of the draft: files cannot be kept in sessionStorage
const covers = ref<Record<string, string>>({});
const saving = ref(false);
const uploadingPhoto = ref(0); // which one, from 1

onMounted(async () => { covers.value = await fetchPartCovers(); });

onMounted(async () => {
  const partId = route.query.part;
  // Coming from a part: prefill from it and drop any stale draft rather than restoring over it.
  restoreDraft(partId !== undefined);
  if (isUuid(partId)) {
    try {
      const { part } = await $fetch<{ part: Part }>(`/api/public/parts/${partId}`);
      Object.assign(state.draft, partToDraft(part, state.draft));
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }
});

async function save() {
  if (saving.value) return;
  saving.value = true; // before any await, so a double click cannot start a second save
  try {
    const problem = validateDraft(state.draft);
    if (problem) return toast.error(problem);
    const amount = state.valuation.amount === '' ? null : Number(state.valuation.amount);
    if (amount !== null && (!Number.isFinite(amount) || amount < 0 || amount > 10_000_000)) return toast.error('Enter the estimated value as a number between 0 and 10,000,000, e.g. 45 or 45.50.');
    if (!(await ensureLiveSession())) return;
    const entry = await create(draftToRow(state.draft));
    // The entry exists now, so report later failures and move on: staying here would invite a duplicate save.
    clearDraft();
    let complete = true;
    if (amount !== null) {
      try {
        await addValuation(entry.id, { amount, valued_on: state.valuation.valued_on || todayIso(), note: state.valuation.note.trim() || null });
      } catch (e) {
        complete = false;
        toast.error(`Entry saved, but the valuation could not be saved: ${errorMessage(e)}`);
      }
    }
    for (const [i, { file }] of photos.value.entries()) {
      uploadingPhoto.value = i + 1;
      try {
        await addPhoto(entry.id, file, i);
      } catch (e) {
        complete = false;
        toast.error(`Entry saved, but ${file.name} could not be added: ${errorMessage(e)}`);
      }
    }
    if (complete) toast.info('Saved. Add documents and more below.');
    await navigateTo(`/entry/${entry.id}/edit`);
  } catch (e) {
    toast.error(errorMessage(e));
  } finally {
    saving.value = false;
    uploadingPhoto.value = 0;
  }
}
</script>

<template>
  <form class="entry-page stack" @submit.prevent="save">
    <div><p class="eyebrow">New entry</p><h1 class="display">Add an item</h1></div>
    <p v-if="restored" class="muted" role="status">Restored your unsaved changes; any photos need choosing again. <button type="button" class="link-button" @click="discardDraft">Discard draft</button></p>
    <DecoDivider />
    <PhotoPicker v-model="photos" :part-id="state.draft.part_id" :part-photo="covers[state.draft.part_id ?? ''] ?? null" :disabled="saving" />
    <div class="panel"><EntryForm v-model="state.draft" /></div>
    <fieldset class="panel">
      <legend>First valuation</legend>
      <div class="form-grid">
        <label class="field"><span>Estimated value (USD)</span><input v-model="state.valuation.amount" type="number" min="0" max="10000000" step="0.01" inputmode="decimal"></label>
        <label class="field"><span>Date of estimation</span><input v-model="state.valuation.valued_on" type="date"></label>
        <label class="field"><span>Valuation note</span><input v-model="state.valuation.note" type="text" maxlength="500" placeholder="e.g. recent sale, appraisal"></label>
      </div>
    </fieldset>
    <div class="row">
      <button class="btn btn-primary" type="submit" :disabled="saving">{{ uploadingPhoto ? `Uploading photo ${uploadingPhoto} of ${photos.length}…` : saving ? 'Saving…' : 'Save entry' }}</button>
      <NuxtLink to="/collection" class="btn btn-quiet" @click="clearDraft">Cancel</NuxtLink>
    </div>
  </form>
</template>

<style scoped>
.entry-page { max-width: 900px; }
h1 { font-size: 2.4rem; }
</style>
