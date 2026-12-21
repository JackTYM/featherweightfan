<script setup lang="ts">
defineProps<{ what: string; message?: string | null }>();
defineEmits<{ retry: [] }>();
</script>

<template>
  <div class="panel stack" role="alert">
    <p>Couldn't load your {{ what }}.<template v-if="message"> {{ message }}</template></p>
    <div><button class="btn btn-primary" type="button" @click="$emit('retry')">Retry</button></div>
  </div>
</template>
