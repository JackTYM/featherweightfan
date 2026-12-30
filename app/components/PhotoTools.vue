<script setup lang="ts">
defineProps<{ index: number; count: number; disabled?: boolean }>();
defineEmits<{ move: [to: number]; crop: []; remove: [] }>();
</script>

<template>
  <div class="tools">
    <template v-if="count > 1">
      <button type="button" class="btn btn-quiet" :disabled="disabled || index === 0" :aria-label="`Move photo ${index + 1} earlier`" @click="$emit('move', index - 1)">←</button>
      <button type="button" class="btn btn-quiet" :disabled="disabled || index === count - 1" :aria-label="`Move photo ${index + 1} later`" @click="$emit('move', index + 1)">→</button>
    </template>
    <button type="button" class="btn btn-quiet" :disabled="disabled" :aria-label="`Adjust crop of photo ${index + 1}`" @click="$emit('crop')">Crop</button>
    <button type="button" class="btn btn-quiet" :disabled="disabled" :aria-label="`Remove photo ${index + 1}`" @click="$emit('remove')">✕</button>
  </div>
</template>

<style scoped>
.tools { display: flex; flex-wrap: wrap; gap: 2px; margin-top: 4px; }
.btn { padding: 7px 7px; font-size: 0.78rem; }
</style>
