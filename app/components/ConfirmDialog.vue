<script setup lang="ts">
const { question } = useConfirm();
const dialog = ref<HTMLDialogElement | null>(null);
watch(question, (q) => (q ? dialog.value!.showModal() : dialog.value!.close()), { flush: 'post' });
</script>

<template>
  <dialog ref="dialog" aria-labelledby="confirm-title" @cancel.prevent="question?.answer(false)">
    <div v-if="question" class="stack">
      <h2 id="confirm-title" class="serif">{{ question.title }}</h2>
      <p v-if="question.detail" class="muted">{{ question.detail }}</p>
      <div class="row actions">
        <button type="button" class="btn btn-quiet" autofocus @click="question.answer(false)">Cancel</button>
        <button type="button" class="btn btn-primary" @click="question.answer(true)">{{ question.action }}</button>
      </div>
    </div>
  </dialog>
</template>

<style scoped>
dialog { width: min(440px, calc(100vw - 24px)); padding: 22px; background: var(--paper); color: var(--ink); border: 1px solid var(--brass); border-radius: var(--radius); }
dialog::backdrop { background: rgb(28 28 26 / 0.6); }
h2 { font-size: 1.45rem; font-weight: 600; }
p { margin: 0; }
.actions { justify-content: flex-end; }
</style>
