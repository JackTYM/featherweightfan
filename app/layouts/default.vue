<script setup lang="ts">
const route = useRoute();
</script>

<template>
  <div class="shell">
    <a class="skip" href="#main">Skip to content</a>
    <DecoBanner :tall="route.path === '/'" />
    <AppHeader />
    <main id="main" class="container page"><slot /></main>
    <footer class="container site-footer">
      <DecoDivider />
      <p class="muted">
        FeatherweightFan.com is an independent collectors' site and is not affiliated with Singer.
        Part names and numbers are listed for identification only.
      </p>
    </footer>
    <ToastStack />
  </div>
</template>

<style scoped>
.skip { position: absolute; left: -999px; top: 8px; background: var(--ink); color: var(--ivory); padding: 8px 12px; z-index: 10; }
.skip:focus { left: 8px; }
.site-footer { padding-bottom: 40px; font-size: 0.85rem; }
</style>
