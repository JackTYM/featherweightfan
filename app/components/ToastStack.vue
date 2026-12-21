<script setup lang="ts">
const { toasts, dismiss } = useToast();
</script>

<template>
  <div class="toasts">
    <div v-for="t in toasts" :key="t.id" class="toast" :class="t.kind" :role="t.kind === 'error' ? 'alert' : 'status'">
      <span>{{ t.text }}</span>
      <button type="button" aria-label="Dismiss" @click="dismiss(t.id)">×</button>
    </div>
  </div>
</template>

<style scoped>
.toasts { position: fixed; right: 16px; bottom: 16px; display: grid; gap: 8px; z-index: 50; max-width: min(420px, calc(100vw - 32px)); }
.toast { display: flex; gap: 12px; align-items: start; padding: 12px 14px; background: var(--paper); border: 1px solid var(--rule);
  border-left: 4px solid var(--green); box-shadow: var(--shadow-card); }
.toast.error { background: var(--ink); color: var(--ivory); border-color: var(--ink); border-left-color: var(--brass); }
.toast button { margin-left: auto; background: none; border: 0; color: inherit; font-size: 1.2rem; cursor: pointer; line-height: 1; }
</style>