<script setup lang="ts">
import { PHOTO_ACCEPT } from '#shared/uploads';

// The "add" tile of a photo grid. Each chosen photo goes through the cropper in turn.
// compact: a text link instead of a tile.
withDefaults(defineProps<{ disabled?: boolean; label?: string; single?: boolean; compact?: boolean; round?: boolean }>(), { label: 'Add photos' });
const emit = defineEmits<{ add: [file: File, original: File] }>();
const toast = useToast();
const queue = shallowRef<File[]>([]);
const total = ref(0);
const current = computed(() => queue.value[0]);
const readable = shallowRef<File>(); // the current photo, once this browser can show it
const src = ref('');

watch(current, async (file) => {
  if (src.value) URL.revokeObjectURL(src.value);
  src.value = '';
  if (!file) return;
  try {
    const photo = await readablePhoto(file);
    if (current.value !== file) return; // cancelled meanwhile
    readable.value = photo;
    src.value = URL.createObjectURL(photo);
  } catch (e) {
    if (current.value !== file) return;
    toast.error(`${file.name}: ${errorMessage(e)}`);
    next();
  }
});
onBeforeUnmount(() => { if (src.value) URL.revokeObjectURL(src.value); });

function onFiles(ev: Event) {
  const input = ev.target as HTMLInputElement;
  const chosen = [...(input.files ?? [])];
  input.value = '';
  queue.value = chosen;
  total.value = chosen.length;
}

function next(file?: File) {
  queue.value = queue.value.slice(1);
  if (file) emit('add', file, readable.value!);
}
</script>

<template>
  <li>
    <label :class="[compact ? 'link' : 'add', { disabled }]">
      <span v-if="!compact" class="plus" aria-hidden="true">+</span>
      <span>{{ label }}</span>
      <input class="sr-only" type="file" :accept="PHOTO_ACCEPT" :multiple="!single" :disabled="disabled" @change="onFiles">
    </label>
    <PhotoCropper v-if="current" :key="queue.length" :src="src" :filename="current.name" :round="round"
      :title="total > 1 ? `Crop photo ${total - queue.length + 1} of ${total}` : 'Crop photo'"
      @close="next()" @whole="next(readable)" @crop="next" />
  </li>
</template>

<style scoped>
.add { position: relative; display: grid; place-content: center; justify-items: center; gap: 4px; aspect-ratio: 4 / 3; border: 1px dashed var(--brass); background: var(--ivory);
  color: var(--ink-soft); font-size: 0.86rem; font-weight: 600; cursor: pointer; }
.add:hover { background: var(--blush-wash); }
.link { position: relative; color: var(--green-deep); font-size: 0.86rem; text-decoration: underline; cursor: pointer; }
.add:focus-within, .link:focus-within { box-shadow: var(--focus-ring); }
.disabled { opacity: 0.5; cursor: default; }
.plus { font-size: 1.8rem; line-height: 1; color: var(--brass-deep); }
</style>
