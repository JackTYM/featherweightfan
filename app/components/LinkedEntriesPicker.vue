<script setup lang="ts">
import type { EntryLink, EntryWithRelations } from '#shared/types';

const props = withDefaults(defineProps<{ entryId: string; readonly?: boolean }>(), { readonly: false });
const toast = useToast();
const { list, add, remove } = useEntryLinks();
const { cached, list: listEntries } = useEntries();
const links = ref<EntryLink[]>([]);
const entries = computed(() => cached.value ?? []);
const note = ref('');
const ready = ref(false);

onMounted(async () => {
  try {
    [links.value] = await Promise.all([list(props.entryId), cached.value ?? listEntries()]);
    ready.value = true;
  } catch (e) {
    toast.error(errorMessage(e));
  }
});

const label = (id: string) => {
  const o = entries.value.find((x) => x.id === id);
  return o ? (o.part_number ? `${o.name} (${o.part_number})` : o.name) : 'Unknown entry';
};
const available = computed(() =>
  entries.value.filter((o) => o.id !== props.entryId && !links.value.some((l) => otherEnd(l, props.entryId) === o.id)),
);

const linking = new Set<string>(); // a second click before the first is saved would link twice
async function link(entry: EntryWithRelations) {
  if (linking.has(entry.id)) return;
  linking.add(entry.id);
  const typed = note.value.trim() || null;
  note.value = '';
  try {
    links.value.push(await add(props.entryId, entry.id, typed));
  } catch (e) {
    toast.error(errorMessage(e));
  } finally {
    linking.delete(entry.id);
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
    <template v-if="!readonly && ready">
      <template v-if="available.length">
        <label class="field note"><span>Link note (optional)</span><input v-model="note" type="text" maxlength="500" placeholder="e.g. came in this box"></label>
        <p class="muted hint">Choose an entry to link it:</p>
        <EntryChooser :entries="available" @add="link" />
      </template>
      <p v-else-if="!links.length" class="muted hint">This is your only entry so far. <NuxtLink to="/entry/new">Add another item</NuxtLink> and you can link the two here.</p>
      <p v-else class="muted hint">Every other entry is already linked.</p>
    </template>
  </section>
</template>

<style scoped>
.hint { margin: 0; }
.note { max-width: 420px; }
.links { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
</style>