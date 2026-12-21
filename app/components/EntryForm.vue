<script setup lang="ts">
import { CATEGORIES, MACHINES, RARITIES } from '#shared/constants';
import { partToDraft, type EntryDraft } from '#shared/entryDraft';
import type { Part, PartSummary } from '#shared/types';

const draft = defineModel<EntryDraft>({ required: true });
const toast = useToast();
const showOther = ref(!!draft.value.compatibility_other);
watch(() => draft.value.compatibility_other, (v) => { if (v) showOther.value = true; });
watch(showOther, (on) => { if (!on) draft.value.compatibility_other = ''; });

async function pickPart(summary: PartSummary) {
  try {
    const { part } = await $fetch<{ part: Part }>(`/api/public/parts/${summary.id}`);
    Object.assign(draft.value, partToDraft(part, draft.value));
    toast.info(`Filled in from "${part.name}". Adjust anything that differs on yours.`);
  } catch (e) {
    toast.error(errorMessage(e));
  }
}
</script>

<template>
  <div class="stack">
    <PartPicker @pick="pickPart" />
    <p v-if="draft.part_id" class="muted">
      Linked to a parts-database record.
      <button type="button" class="link-button" @click="draft.part_id = null">Unlink</button>
    </p>
    <div class="form-grid">
      <label class="field"><span>Part name</span><input v-model="draft.name" type="text" maxlength="200" required></label>
      <label class="field"><span>Part #</span><input v-model="draft.part_number" type="text" maxlength="40"></label>
      <label class="field"><span>Part type</span><input v-model="draft.part_type" type="text" maxlength="200" placeholder="e.g. Presser foot, Hemmer, Oil can"></label>
      <label class="field">
        <span>Rarity</span>
        <select v-model="draft.rarity">
          <option value="">Not rated</option>
          <option v-for="r in RARITIES" :key="r" :value="r">{{ r }}</option>
        </select>
      </label>
    </div>
    <fieldset>
      <legend>Categories</legend>
      <label v-for="c in CATEGORIES" :key="c" class="check"><input v-model="draft.categories" type="checkbox" :value="c">{{ c }}</label>
    </fieldset>
    <fieldset>
      <legend>Machine compatibility</legend>
      <label v-for="m in MACHINES" :key="m" class="check"><input v-model="draft.compatibility" type="checkbox" :value="m">{{ m }}</label>
      <label class="check"><input v-model="showOther" type="checkbox">Other</label>
      <input v-if="showOther" v-model="draft.compatibility_other" type="text" maxlength="200" aria-label="Other compatible machines" placeholder="e.g. 301, 99K">
    </fieldset>
    <label class="field"><span>Description</span><textarea v-model="draft.description" maxlength="4000" /></label>
    <div class="form-grid">
      <label class="field"><span>Original finish / colour</span><input v-model="draft.original_finish" type="text" maxlength="200"></label>
      <label class="field"><span>Additional finish / colour</span><input v-model="draft.additional_finish" type="text" maxlength="200"></label>
      <label class="field"><span>Production country</span><input v-model="draft.production_country" type="text" maxlength="100" placeholder="e.g. USA, Scotland, Canada"></label>
    </div>
    <label class="check"><input v-model="draft.with_original_box" type="checkbox">With original box</label>
    <label class="field"><span>Notes</span><textarea v-model="draft.notes" maxlength="4000" /></label>
  </div>
</template>
