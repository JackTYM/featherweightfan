export function useSaveGuard() {
  const toast = useToast();
  const route = useRoute();
  async function ensureLiveSession(): Promise<boolean> {
    if (await getDataApiJwt()) return true;
    toast.error('Your session has expired. Sign in again; what you typed here has been kept.');
    await navigateTo({ path: '/login', query: { next: route.fullPath } });
    return false;
  }
  return { ensureLiveSession };
}
