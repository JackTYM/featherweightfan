<script setup lang="ts">
import type { PartSummary } from '#shared/types';

useShareCard({
  title: () => 'FeatherweightFan.com · A home for Singer Featherweight collectors',
  heading: () => 'FeatherweightFan.com · A home for Singer Featherweight collectors',
  description: () => 'Catalogue your Singer Featherweight 221 and 222 attachments, parts and accessories, with photographs, values over time, original boxes and collections, backed by an open parts database.',
});
const { isLoggedIn } = useAuth();
onMounted(() => {
  if (isLoggedIn.value) navigateTo('/collection', { replace: true });
});
const { data } = await useFetch<{ items: PartSummary[]; total: number }>('/api/public/parts', { query: { limit: 6 } });
</script>

<template>
  <div class="landing stack">
    <section class="hero">
      <p class="eyebrow">For collectors of the Singer 221 &amp; 222</p>
      <h1 class="display">Every foot, hemmer and buttonholer, beautifully catalogued.</h1>
      <p class="lead">
        FeatherweightFan.com keeps your Featherweight attachments, parts and accessories in one place:
        photographs, values over time, original boxes, and the little collections you build in The Studio.
      </p>
      <div class="row">
        <NuxtLink to="/register" class="btn btn-primary">Start your catalogue</NuxtLink>
        <NuxtLink to="/parts" class="btn">Browse the parts database</NuxtLink>
      </div>
    </section>
    <DecoDivider />
    <section>
      <h2 class="eyebrow">How it works</h2>
      <ol class="steps">
        <li><span class="num serif">I</span><h3 class="serif">Catalogue</h3>
          <p>Add each piece with its part number, finish, rarity, box and photographs, or start from the parts database.</p></li>
        <li><span class="num serif">II</span><h3 class="serif">Value</h3>
          <p>Record what it is worth and when. A history of valuations shows how your collection has grown.</p></li>
        <li><span class="num serif">III</span><h3 class="serif">Curate &amp; share</h3>
          <p>Group pieces into collections in The Studio, keep a wishlist, and share your catalogue if you choose.</p></li>
      </ol>
    </section>
    <section v-if="data?.items.length" class="stack">
      <h2 class="eyebrow">From the parts database</h2>
      <div class="parts"><PartCard v-for="p in data.items" :key="p.id" :part="p" /></div>
      <p><NuxtLink to="/parts">See all {{ data.total }} parts →</NuxtLink></p>
    </section>
    <section class="cta panel">
      <h2 class="display">Join the collectors</h2>
      <p>Your catalogue stays private unless you decide to share it.</p>
      <NuxtLink to="/register" class="btn btn-primary">Create an account</NuxtLink>
    </section>
  </div>
</template>

<style scoped>
.hero { max-width: 760px; padding: 16px 0 8px; }
.hero h1 { font-size: clamp(2.4rem, 6vw, 4rem); margin: 8px 0 16px; }
.lead { font-size: 1.15rem; color: var(--ink-soft); max-width: 640px; }
.steps { list-style: none; margin: 16px 0 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 20px; }
.steps li { padding: 20px; border: 1px solid var(--rule); background: var(--paper); }
.num { display: inline-grid; place-items: center; width: 40px; height: 40px; border: 1px solid var(--brass); color: var(--brass-deep); font-size: 1.2rem; font-weight: 700; }
.steps h3 { font-size: 1.5rem; font-weight: 600; margin: 10px 0 6px; }
.parts { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 16px; }
.cta { text-align: center; background: var(--blush-wash); border-color: var(--blush); padding: 36px 20px; }
.cta h2 { font-size: 2.2rem; margin-bottom: 8px; }
</style>
