<script setup lang="ts">
defineProps<{ tall?: boolean }>();
const id = useId();
</script>

<template>
  <div class="deco-banner" :class="{ tall }" aria-hidden="true">
    <svg width="100%" height="100%">
      <defs>
        <symbol :id="`${id}-fan`" viewBox="0 0 64 32" overflow="visible">
          <path class="fan" d="M2 32 A30 30 0 0 1 62 32 Z" />
          <path class="line" d="M32 32 L57.98 17 M32 32 L47 6.02 M32 32 L32 2 M32 32 L17 6.02 M32 32 L6.02 17" />
          <path class="line" d="M10 32 A22 22 0 0 1 54 32" />
          <path class="hub" d="M20 32 A12 12 0 0 1 44 32 Z" />
        </symbol>
        <pattern :id="`${id}-tile`" width="64" height="32" patternUnits="userSpaceOnUse">
          <rect width="64" height="32" class="ground" />
          <use :href="`#${id}-fan`" x="-32" y="-16" width="64" height="32" />
          <use :href="`#${id}-fan`" x="32" y="-16" width="64" height="32" />
          <use :href="`#${id}-fan`" x="0" y="0" width="64" height="32" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" :fill="`url(#${id}-tile)`" />
    </svg>
    <div class="edge" />
  </div>
</template>

<style scoped>
.deco-banner { position: relative; height: 72px; overflow: hidden; background: var(--ivory); }
.deco-banner.tall { height: 180px; }
svg { display: block; }
.ground { fill: var(--ivory); }
.fan { fill: var(--blush); stroke: var(--brass); stroke-width: 1; }
.line { fill: none; stroke: var(--brass); stroke-width: 0.7; }
.hub { fill: var(--ivory); stroke: var(--brass); stroke-width: 0.8; }
/* Stepped double rule under the fans */
.edge { position: absolute; left: 0; right: 0; bottom: 0; height: 6px; background: var(--ivory);
  border-top: 2px solid var(--brass); box-shadow: inset 0 -1px 0 var(--brass); }
</style>
