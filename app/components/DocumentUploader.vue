<script setup lang="ts">
import type { EntryDocument } from '#shared/types';
import { PHOTO_ACCEPT } from '#shared/uploads';

const props = withDefaults(defineProps<{ entryId: string; readonly?: boolean }>(), { readonly: false });
const toast = useToast();
const { ask } = useConfirm();
const { list, add, remove } = useDocuments();
const { ensureLiveSession } = useSaveGuard();
const docs = ref<EntryDocument[]>([]);
const busy = ref(false);

onMounted(async () => {
  try {
    docs.value = await list(props.entryId);
  } catch (e) {
    toast.error(errorMessage(e));
  }
});

const size = (bytes: number) => (bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.ceil(bytes / 1024)} KB`);

async function onFiles(ev: Event) {
  const input = ev.target as HTMLInputElement;
  const files = [...(input.files ?? [])];
  input.value = '';
  if (!files.length || !(await ensureLiveSession())) return;
  busy.value = true;
  for (const file of files) {
    try {
      docs.value.push(await add(props.entryId, file));
    } catch (e) {
      toast.error(`${file.name}: ${errorMessage(e)}`);
    }
  }
  busy.value = false;
}

async function drop(doc: EntryDocument) {
  if (!(await ask({ title: `Remove “${doc.filename}”?`, detail: 'The file is deleted for good.', action: 'Remove document' }))) return;
  try {
    await remove(doc);
    docs.value = docs.value.filter((d) => d.id !== doc.id);
  } catch (e) {
    toast.error(errorMessage(e));
  }
}
</script>

<template>
  <section class="panel stack" aria-labelledby="docs-heading">
    <h2 id="docs-heading" class="eyebrow">Documents</h2>
    <ul v-if="docs.length" class="docs">
      <li v-for="d in docs" :key="d.id">
        <a :href="photoUrl(d.r2_key)" target="_blank" rel="noopener">{{ d.filename }}</a>
        <span class="muted">{{ size(d.size_bytes) }}</span>
        <button v-if="!readonly" type="button" class="link-button" @click="drop(d)">Remove</button>
      </li>
    </ul>
    <p v-else class="muted">No documents yet, e.g. instruction sheets, receipts or provenance letters.</p>
    <label v-if="!readonly" class="field">
      <span>Add documents</span>
      <input type="file" :accept="`application/pdf,${PHOTO_ACCEPT}`" multiple :disabled="busy" @change="onFiles">
    </label>
  </section>
</template>

<style scoped>
.docs { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.docs li { display: flex; gap: 12px; align-items: baseline; }
</style>
