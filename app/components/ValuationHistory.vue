<script setup lang="ts">
import type { Valuation } from '#shared/types';

const props = withDefaults(defineProps<{ entryId: string; initial: Valuation[]; readonly?: boolean }>(), { readonly: false });
const toast = useToast();
const { ask } = useConfirm();
const { add, remove } = useValuations();
const { ensureLiveSession } = useSaveGuard();

const byNewest = (list: Valuation[]) =>
  [...list].sort((a, b) => b.valued_on.localeCompare(a.valued_on) || b.created_at.localeCompare(a.created_at));
const items = ref<Valuation[]>(byNewest(props.initial));
const form = reactive({ amount: '' as number | '', valued_on: todayIso(), note: '' });

const adding = ref(false);
/** True when the valuation was added. */
async function addOne(): Promise<boolean> {
  if (adding.value) return false;
  adding.value = true; // before any await, so a double click cannot add twice
  try {
    const amount = Number(form.amount);
    if (form.amount === '' || !Number.isFinite(amount) || amount < 0 || amount > 10_000_000) {
      toast.error('Enter a value between 0 and 10,000,000, e.g. 45 or 45.50.');
      return false;
    }
    if (!(await ensureLiveSession())) return false;
    const v = await add(props.entryId, { amount, valued_on: form.valued_on || todayIso(), note: form.note.trim() || null });
    items.value = byNewest([...items.value, v]);
    Object.assign(form, { amount: '', valued_on: todayIso(), note: '' });
    return true;
  } catch (e) {
    toast.error(errorMessage(e));
    return false;
  } finally {
    adding.value = false;
  }
}

// The page's Save button also adds a value that was typed but not added yet.
defineExpose({ addTyped: async () => form.amount === '' || addOne() });

async function removeOne(v: Valuation) {
  if (!(await ask({ title: 'Remove this valuation?', detail: `${formatMoney(v.amount, v.currency)}, ${formatDate(v.valued_on)}`, action: 'Remove valuation' }))) return;
  try {
    await remove(v.id);
    items.value = items.value.filter((x) => x.id !== v.id);
  } catch (e) {
    toast.error(errorMessage(e));
  }
}
</script>

<template>
  <section class="panel stack" aria-labelledby="valuations-heading">
    <h2 id="valuations-heading" class="eyebrow">Valuation history</h2>
    <table v-if="items.length">
      <thead><tr><th scope="col">Date</th><th scope="col">Value</th><th scope="col">Note</th><th v-if="!readonly" scope="col"><span class="sr-only">Actions</span></th></tr></thead>
      <tbody>
        <tr v-for="(v, i) in items" :key="v.id">
          <td>{{ formatDate(v.valued_on) }} <span v-if="i === 0" class="latest">Latest</span></td>
          <td class="serif amount">{{ formatMoney(v.amount, v.currency) }}</td>
          <td>{{ v.note }}</td>
          <td v-if="!readonly"><button type="button" class="link-button" @click="removeOne(v)">Remove</button></td>
        </tr>
      </tbody>
    </table>
    <p v-else class="muted">No valuations yet.</p>
    <form v-if="!readonly" class="form-grid" @submit.prevent="addOne">
      <label class="field"><span>New value (USD)</span><input v-model="form.amount" type="number" min="0" max="10000000" step="0.01" inputmode="decimal"></label>
      <label class="field"><span>Valued on</span><input v-model="form.valued_on" type="date"></label>
      <label class="field"><span>Note</span><input v-model="form.note" type="text" maxlength="500"></label>
      <div class="form-action"><button class="btn" type="submit" :disabled="adding">Add valuation</button></div>
    </form>
  </section>
</template>

<style scoped>
table { width: 100%; border-collapse: collapse; }
th { text-align: left; font-size: 0.72rem; letter-spacing: 0.1em; text-transform: uppercase; color: var(--ink-soft); padding: 6px 8px; border-bottom: 1px solid var(--rule); }
td { padding: 8px; border-bottom: 1px solid var(--rule); vertical-align: top; }
.amount { font-size: 1.15rem; font-weight: 600; }
.latest { margin-left: 6px; font-size: 0.66rem; letter-spacing: 0.1em; text-transform: uppercase; color: var(--brass-deep); border: 1px solid var(--brass); padding: 1px 5px; }
</style>