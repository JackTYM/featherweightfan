<script setup lang="ts">
// A submit button that shows its own progress. `saves` counts the successful ones.
const props = defineProps<{ label: string; saving: boolean; saves: number }>();
const done = ref(false);
let timer: ReturnType<typeof setTimeout> | undefined;
watch(() => props.saves, () => {
  done.value = true;
  clearTimeout(timer);
  timer = setTimeout(() => { done.value = false; }, 2500);
});
onBeforeUnmount(() => clearTimeout(timer));
</script>

<template>
  <button class="btn btn-primary" :class="{ done: done && !saving }" type="submit" :disabled="saving">
    <span aria-live="polite">{{ saving ? 'Saving…' : done ? 'Saved ✓' : label }}</span>
  </button>
</template>

<style scoped>
.done, .done:hover { background: var(--green); border-color: var(--green); color: var(--ink); }
</style>
