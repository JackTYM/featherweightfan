<template>
  <div class="deco-divider" aria-hidden="true">
    <span class="step" /><span class="rule" />
    <svg width="44" height="16" viewBox="0 0 44 16">
      <path class="stroke" d="M0 8H13M31 8H44" />
      <path class="stroke" d="M22 1 L29 8 L22 15 L15 8 Z" />
      <path class="solid" d="M22 5 L25 8 L22 11 L19 8 Z" />
    </svg>
    <span class="rule" /><span class="step" />
  </div>
</template>

<style scoped>
.deco-divider { display: flex; align-items: center; gap: 6px; margin: 22px 0; color: var(--brass); }
.rule { flex: 1; height: 4px; border-top: 1px solid currentColor; border-bottom: 1px solid currentColor; }
.step { width: 10px; height: 10px; border-top: 1px solid currentColor; border-bottom: 1px solid currentColor; }
.stroke { fill: none; stroke: currentColor; stroke-width: 1; }
.solid { fill: currentColor; }
</style>
