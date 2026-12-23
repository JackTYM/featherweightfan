const PUBLIC_ROUTES = [/^\/$/, /^\/login$/, /^\/register$/, /^\/parts$/, /^\/parts\/[^/]+$/, /^\/u\/[^/]+$/];

export default defineNuxtRouteMiddleware(async (to) => {
  // No server-side session: SSR always renders the logged-out view, and private routes are
  // ssr:false (nuxt.config routeRules). Data is protected by RLS regardless of this check.
  if (import.meta.server) return;

  const { session, pending, refresh } = useAuth();
  if (pending.value) await refresh();

  // Back from Google: refresh() has just spent this one-time code, so keep it out of the URL and of `next`.
  if ('neon_auth_session_verifier' in to.query) {
    const { neon_auth_session_verifier: _, ...query } = to.query;
    return navigateTo({ path: to.path, query, hash: to.hash }, { replace: true });
  }

  const isPublic = to.path !== '/parts/suggest' && PUBLIC_ROUTES.some((re) => re.test(to.path));

  if (!session.value?.user) {
    return isPublic ? undefined : navigateTo({ path: '/login', query: { next: to.fullPath } });
  }

  // Signed-in visitors are sent on from pages/index.vue after hydration, so the landing page hydrates like SSR.
  if (to.path === '/') return;

  const { profile, loaded, load } = useProfile();
  if (!loaded.value) {
    try {
      await load();
    } catch {
      // Expired JWT: treat as signed out.
      return isPublic ? undefined : navigateTo({ path: '/login', query: { next: to.fullPath } });
    }
  }
  if (!profile.value && to.path !== '/settings') return navigateTo('/settings?setup=1');
  if (to.path === '/login' || to.path === '/register') return navigateTo('/collection');
  if (to.path.startsWith('/admin') && profile.value?.role !== 'admin') return navigateTo('/collection');
});
