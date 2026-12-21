<template>
  <div>
    <DecoBanner />
    <div class="container page stack">
      <div class="row"><FFMonogram :size="64" /><h1 class="display" style="font-size: clamp(1.5rem, 7vw, 2.6rem)">FeatherweightFan.com</h1></div>
      <p class="eyebrow">The Catalogue</p>
      <DecoDivider />
      <div class="row"><span class="chip active">Fashion Aid <span class="count">12</span></span><span class="chip">Set <span class="count">2</span></span>
        <RarityPill rarity="Common" /><RarityPill rarity="Very Scarce" /></div>
      <div class="row"><button class="btn btn-primary">+ Add item</button><button class="btn">Secondary</button></div>
    </div>
    <DecoBanner tall />
  </div>
</template>
