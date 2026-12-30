<script setup lang="ts">
import { validateUpload } from '#shared/uploads';

// The "add" tile of a photo grid. Each chosen photo goes through the cropper in turn.
defineProps<{ disabled?: boolean }>();
const emit = defineEmits<{ add: [file: File, original: File] }>();
const toast = useToast();
const queue = ref<File[]>([]);
const total = ref(0);
const current = computed(() => queue.value[0]);
const src = ref('');

watch(current, (file) => {
  if (src.value) URL.revokeObjectURL(src.value);
  src.value = file ? URL.createObjectURL(file) : '';
});
onBeforeUnmount(() => { if (src.value) URL.revokeObjectURL(src.value); });

function onFiles(ev: Event) {
  const input = ev.target as HTMLInputElement;
  const chosen = [...(input.files ?? [])];
  input.value = '';
  queue.value = chosen.filter((file) => {
    const problem = validateUpload('photo', file.type, file.size, file.name);
    if (problem) toast.error(`${file.name}: ${problem}`);
    return !problem;
  });
  total.value = queue.value.length;
}

function next(file?: File) {
  const original = queue.value[0]!;
  queue.value = queue.value.slice(1);
  if (file) emit('add', file, original);
}
</script>

<template>
  <li>
    <label class="add" :class="{ disabled }">
      <span class="plus" aria-hidden="true">+</span>
      <span>Add photos</span>
      <input class="sr-only" type="file" accept="image/jpeg,image/png,image/webp" multiple :disabled="disabled" @change="onFiles">
    </label>
    <PhotoCropper v-if="current && src" :key="src" :src="src" :filename="current.name"
      :title="total > 1 ? `Crop photo ${total - queue.length + 1} of ${total}` : 'Crop photo'"
      @close="next()" @whole="next(current)" @crop="next" />
  </li>
</template>

<style scoped>
.add { position: relative; display: grid; place-content: center; justify-items: center; gap: 4px; aspect-ratio: 4 / 3; border: 1px dashed var(--brass); background: var(--ivory);
  color: var(--ink-soft); font-size: 0.86rem; font-weight: 600; cursor: pointer; }
.add:hover { background: var(--blush-wash); }
.add:focus-within { box-shadow: var(--focus-ring); }
.add.disabled { opacity: 0.5; cursor: default; }
.plus { font-size: 1.8rem; line-height: 1; color: var(--brass-deep); }
</style>
