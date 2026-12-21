<script setup lang="ts">
withDefaults(defineProps<{ size?: number }>(), { size: 40 });
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 64 64" role="img" aria-label="FF monogram">
    <path d="M10 4 H54 V8 H60 V56 H54 V60 H10 V56 H4 V8 H10 Z" fill="var(--ivory)" stroke="var(--brass)" stroke-width="2.5" />
    <path d="M13 9 H51 V12 H55 V52 H51 V55 H13 V52 H9 V12 H13 Z" fill="none" stroke="var(--brass)" stroke-width="1" />
    <g fill="var(--brass-deep)">
      <rect x="18" y="17" width="5" height="30" /><rect x="18" y="17" width="14" height="4.5" /><rect x="18" y="29" width="11" height="4" />
      <rect x="35" y="17" width="5" height="30" /><rect x="35" y="17" width="14" height="4.5" /><rect x="35" y="29" width="11" height="4" />
    </g>
    <path d="M32 49 L35 52 L32 55 L29 52 Z" fill="var(--brass)" />
  </svg>
</template>
