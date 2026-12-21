<script setup lang="ts">
import type { EntryLink } from '#shared/types';
import type { EntryOption } from '~/composables/useEntries';

const props = withDefaults(defineProps<{ entryId: string; readonly?: boolean }>(), { readonly: false });
const toast = useToast();
const { list, add, remove } = useEntryLinks();
const { options: loadOptions } = useEntries();
const links = ref<EntryLink[]>([]);
const options = ref<EntryOption[]>([]);
const selected = ref('');
const note = ref('');

onMounted(async () => {
  try {
    [links.value, options.value] = await Promise.all([list(props.entryId), loadOptions()]);
  } catch (e) {
    toast.error(errorMessage(e));
  }
});

const label = (id: string) => {
  const o = options.value.find((x) => x.id === id);
  return o ? (o.part_number ? `${o.name} (${o.part_number})` : o.name) : 'Unknown entry';
};
const available = computed(() =>
  options.value.filter((o) => o.id !== props.entryId && !links.value.some((l) => otherEnd(l, props.entryId) === o.id)),
);

async function link() {
  if (!selected.value) return;
  try {
    links.value.push(await add(props.entryId, selected.value, note.value.trim() || null));
    selected.value = '';
    note.value = '';
  } catch (e) {
    toast.error(errorMessage(e));
  }
}

async function unlink(l: EntryLink) {
  try {
    await remove(l.id);
    links.value = links.value.filter((x) => x.id !== l.id);
  } catch (e) {
    toast.error(errorMessage(e));
  }
}
</script>

<template>
  <section class="panel stack" aria-labelledby="links-heading">
    <h2 id="links-heading" class="eyebrow">Linked entries</h2>
    <ul v-if="links.length" class="links">
      <li v-for="l in links" :key="l.id">
        <NuxtLink :to="`/entry/${otherEnd(l, entryId)}`">{{ label(otherEnd(l, entryId)) }}</NuxtLink>
        <span v-if="l.note" class="muted">: {{ l.note }}</span>
        <button v-if="!readonly" type="button" class="link-button" @click="unlink(l)">Unlink</button>
      </li>
    </ul>
    <p v-else class="muted">Not linked to any other entry, e.g. a box and the attachment it holds.</p>
    <form v-if="!readonly && available.length" class="form-grid" @submit.prevent="link">
      <label class="field">
        <span>Link another entry</span>
        <select v-model="selected"><option value="">Choose…</option><option v-for="o in available" :key="o.id" :value="o.id">{{ label(o.id) }}</option></select>
      </label>
      <label class="field"><span>Link note</span><input v-model="note" type="text" maxlength="500" placeholder="e.g. came in this box"></label>
      <div class="field"><span>&nbsp;</span><button class="btn" type="submit" :disabled="!selected">Link entry</button></div>
    </form>
  </section>
</template>

<style scoped>
.links { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
</style>
