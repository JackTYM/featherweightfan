<script setup lang="ts">
const { isLoggedIn: sessionKnown } = useAuth();
const { profile, isAdmin } = useProfile();
// SSR has no session, so the first client render must be logged-out too; switch after mount.
const mounted = ref(false);
onMounted(() => { mounted.value = true; });
const isLoggedIn = computed(() => mounted.value && sessionKnown.value);
const route = useRoute();
const q = ref(typeof route.query.q === 'string' ? route.query.q : '');

const initials = computed(() =>
  (profile.value?.display_name ?? '?').split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase(),
);

function search() {
  const query = q.value.trim() ? { q: q.value.trim() } : {};
  navigateTo({ path: sessionKnown.value ? '/collection' : '/parts', query });
}
</script>

<template>
  <header class="site-header">
    <div class="container bar">
      <NuxtLink to="/" class="brand" aria-label="FeatherweightFan.com home">
        <FFMonogram :size="42" />
        <span class="wordmark">FeatherweightFan<span class="tld">.com</span></span>
      </NuxtLink>
      <nav aria-label="Main" class="nav">
        <template v-if="isLoggedIn">
          <NuxtLink to="/collection">My Collection</NuxtLink>
          <NuxtLink to="/studio">The Studio</NuxtLink>
          <NuxtLink to="/parts">Parts Database</NuxtLink>
          <NuxtLink to="/wishlist">Wishlist</NuxtLink>
          <NuxtLink v-if="isAdmin" to="/admin/contributions">Moderation</NuxtLink>
        </template>
        <NuxtLink v-else to="/parts">Parts Database</NuxtLink>
      </nav>
      <form class="search" role="search" @submit.prevent="search">
        <label class="sr-only" for="site-search">Search</label>
        <input id="site-search" v-model="q" type="search" :placeholder="isLoggedIn ? 'Search part #, name, finish' : 'Search the parts database'">
      </form>
      <div class="actions">
        <template v-if="isLoggedIn">
          <NuxtLink to="/entry/new" class="btn btn-primary">+ Add item</NuxtLink>
          <NuxtLink to="/settings" class="account" :aria-label="`Account settings for ${profile?.display_name ?? 'you'}`">
            <img v-if="profile?.avatar_url" :src="thumbUrl(profile.avatar_url, 64)" alt="" width="34" height="34">
            <span v-else aria-hidden="true">{{ initials }}</span>
          </NuxtLink>
        </template>
        <template v-else>
          <NuxtLink to="/login" class="btn btn-quiet">Sign in</NuxtLink>
          <NuxtLink to="/register" class="btn btn-primary">Join</NuxtLink>
        </template>
      </div>
    </div>
  </header>
</template>

<style scoped>
.site-header { background: var(--paper); border-bottom: 1px solid var(--rule); }
.bar { display: flex; align-items: center; gap: 24px; min-height: 72px; flex-wrap: wrap; padding-top: 10px; padding-bottom: 10px; }
.brand { display: flex; align-items: center; gap: 12px; text-decoration: none; color: var(--ink); }
.wordmark { font-family: var(--font-display); font-size: 1.35rem; letter-spacing: 0.08em; }
.tld { color: var(--brass-deep); }
.nav { display: flex; gap: 18px; flex-wrap: wrap; }
.nav a { color: var(--ink); text-decoration: none; font-weight: 500; font-size: 0.92rem; padding: 4px 0; border-bottom: 2px solid transparent; }
.nav a.router-link-active { border-bottom-color: var(--green); }
.search { flex: 1; min-width: 180px; max-width: 320px; }
.actions { display: flex; align-items: center; gap: 10px; margin-left: auto; }
.account { width: 36px; height: 36px; border-radius: 50%; border: 1px solid var(--brass); display: grid; place-items: center; overflow: hidden;
  text-decoration: none; color: var(--brass-deep); font-weight: 600; font-size: 0.8rem; }
.account img { width: 100%; height: 100%; object-fit: cover; }
@media (max-width: 720px) { .search { order: 5; max-width: none; flex-basis: 100%; } }
</style>
