<script setup lang="ts">
import { CATEGORIES, MACHINES, RARITIES, type Category, type Machine, type Rarity } from '#shared/constants';
import { diffPart, validateProposed } from '#shared/contributions';
import { isUuid } from '#shared/ids';
import type { Part, PartContribution, ProposedPart } from '#shared/types';

useSeoMeta({ title: 'Suggest a part · FeatherweightFan.com' });
const route = useRoute();
const toast = useToast();
const { submit, listMine } = useContributions();
const { ensureLiveSession } = useSaveGuard();
const current = ref<Part | null>(null);
const mine = ref<PartContribution[]>([]);
const form = reactive({
  name: '', part_number: '', alt_part_numbers: '', categories: [] as Category[], compatibility: [] as Machine[],
  compatibility_other: '', original_finish: '', production_country: '', rarity: '' as Rarity | '', description: '', note: '',
});

const partError = ref<string | null>(null);

// An edit suggestion needs its part: if it cannot be loaded, say so rather than silently becoming "new part" mode.
async function loadPart() {
  partError.value = null;
  if (route.query.part === undefined) return;
  try {
    if (!isUuid(route.query.part)) throw new Error('That part link is not valid.');
    const { part } = await $fetch<{ part: Part }>(`/api/public/parts/${route.query.part}`);
    current.value = part;
    Object.assign(form, {
      name: part.name, part_number: part.part_number ?? '', alt_part_numbers: part.alt_part_numbers.join(', '),
      categories: [...part.categories], compatibility: [...part.compatibility], compatibility_other: part.compatibility_other ?? '',
      original_finish: part.original_finish ?? '', production_country: part.production_country ?? '',
      rarity: part.rarity ?? '', description: part.description ?? '',
    });
  } catch (e) {
    partError.value = errorMessage(e);
  }
}

onMounted(async () => {
  await loadPart();
  try {
    mine.value = await listMine();
  } catch (e) {
    toast.error(errorMessage(e));
  }
});

const blank = (s: string) => (s.trim() === '' ? null : s.trim());

const sending = ref(false);
async function send() {
  if (sending.value) return;
  sending.value = true; // before any await, so a double click cannot submit twice
  try {
    await sendOnce();
  } finally {
    sending.value = false;
  }
}

async function sendOnce() {
  let proposed: ProposedPart = {
    name: form.name,
    part_number: blank(form.part_number),
    alt_part_numbers: form.alt_part_numbers.split(',').map((s) => s.trim()).filter(Boolean),
    categories: form.categories,
    compatibility: form.compatibility,
    compatibility_other: blank(form.compatibility_other),
    original_finish: blank(form.original_finish),
    production_country: blank(form.production_country),
    rarity: form.rarity === '' ? null : form.rarity,
    description: blank(form.description),
  };
  if (current.value) proposed = diffPart(current.value, proposed);
  const v = validateProposed(proposed, !current.value);
  if (!v.ok) return toast.error(v.error === 'Nothing to change.' ? 'You have not changed anything yet.' : v.error);
  if (!(await ensureLiveSession())) return;
  try {
    mine.value.unshift(await submit({ part_id: current.value?.id ?? null, proposed: v.value, note: blank(form.note) }));
    toast.info('Thank you! An admin will review your suggestion.');
    if (current.value) await navigateTo(`/parts/${current.value.id}`);
  } catch (e) {
    toast.error(errorMessage(e));
  }
}
</script>

<template>
  <section class="stack suggest">
    <div>
      <p class="eyebrow">Improve the database</p>
      <h1 class="display">{{ current ? `Suggest an edit to ${current.name}` : 'Suggest a new part' }}</h1>
      <p class="muted">Please use your own words. Do not paste descriptions from shops or other websites.</p>
    </div>
    <DecoDivider />
    <div v-if="partError" class="panel stack" role="alert">
      <p>Couldn't load the part you want to edit. {{ partError }}</p>
      <div class="row">
        <button class="btn btn-primary" type="button" @click="loadPart">Retry</button>
        <NuxtLink to="/parts" class="btn btn-quiet">Back to the parts database</NuxtLink>
      </div>
    </div>
    <form v-else class="panel stack" @submit.prevent="send">
      <div class="form-grid">
        <label class="field"><span>Part name</span><input v-model="form.name" type="text" maxlength="200" required></label>
        <label class="field"><span>Part #</span><input v-model="form.part_number" type="text" maxlength="40"></label>
        <label class="field"><span>Other part numbers (comma separated)</span><input v-model="form.alt_part_numbers" type="text"></label>
        <label class="field"><span>Suggested rarity</span>
          <select v-model="form.rarity"><option value="">Not rated</option><option v-for="r in RARITIES" :key="r" :value="r">{{ r }}</option></select></label>
      </div>
      <fieldset><legend>Categories</legend>
        <label v-for="c in CATEGORIES" :key="c" class="check"><input v-model="form.categories" type="checkbox" :value="c">{{ c }}</label></fieldset>
      <fieldset><legend>Machine compatibility</legend>
        <label v-for="m in MACHINES" :key="m" class="check"><input v-model="form.compatibility" type="checkbox" :value="m">{{ m }}</label>
        <input v-model="form.compatibility_other" type="text" maxlength="200" aria-label="Other compatible machines" placeholder="Other machines, e.g. 301"></fieldset>
      <div class="form-grid">
        <label class="field"><span>Original finish / colour</span><input v-model="form.original_finish" type="text" maxlength="200"></label>
        <label class="field"><span>Production country</span><input v-model="form.production_country" type="text" maxlength="100"></label>
      </div>
      <label class="field"><span>Description (your own words)</span><textarea v-model="form.description" maxlength="4000" /></label>
      <label class="field"><span>Note to the reviewer</span><input v-model="form.note" type="text" maxlength="2000" placeholder="How do you know? e.g. on my boxed set's instruction sheet"></label>
      <div><button class="btn btn-primary" type="submit" :disabled="sending">Send suggestion</button></div>
    </form>
    <section v-if="mine.length" class="panel">
      <h2 class="eyebrow">Your suggestions</h2>
      <ul class="mine">
        <li v-for="c in mine" :key="c.id">
          <span class="serif">{{ (c.proposed.name as string) ?? 'Edit' }}</span>
          <span class="status" :class="c.status">{{ c.status }}</span>
          <span class="muted">{{ formatDate(c.created_at) }}</span>
          <span v-if="c.review_note" class="muted">"{{ c.review_note }}"</span>
        </li>
      </ul>
    </section>
  </section>
</template>

<style scoped>
.suggest { max-width: 900px; }
h1 { font-size: clamp(1.8rem, 4vw, 2.6rem); }
.mine { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.mine li { display: flex; flex-wrap: wrap; gap: 12px; align-items: baseline; }
.status { font-size: 0.7rem; letter-spacing: 0.1em; text-transform: uppercase; padding: 1px 6px; border: 1px solid var(--rule); }
.status.approved { border-color: var(--green); color: var(--green-deep); }
.status.rejected { color: var(--ink-soft); }
</style>