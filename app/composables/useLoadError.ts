/** Tracks a failed read so pages show a retry panel instead of an empty state; auth failures go to sign-in. */
export function useLoadError() {
  const route = useRoute();
  const loadError = ref<string | null>(null);
  async function handleLoadError(e: unknown) {
    if (isAuthError(e)) {
      await navigateTo({ path: '/login', query: { next: route.fullPath } });
      return;
    }
    loadError.value = errorMessage(e);
  }
  return { loadError, handleLoadError };
}
