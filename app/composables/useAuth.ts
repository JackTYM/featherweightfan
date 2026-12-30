import { clearAllDrafts } from '#shared/drafts';

type SessionData = { user: Record<string, any>; session: Record<string, any> } | null;

export function useAuth() {
  const client = useNeonClient();
  const session = useState<SessionData>('neon-auth-session', () => null);
  const pending = useState('neon-auth-pending', () => true);
  const inflight = useState<Promise<void> | null>('neon-auth-inflight', () => null);

  async function refresh() {
    if (inflight.value) return inflight.value;
    inflight.value = (async () => {
      try {
        const { data } = await client.auth.getSession();
        session.value = (data as SessionData) ?? null;
      } catch {
        session.value = null;
      } finally {
        pending.value = false;
      }
    })();
    try {
      await inflight.value;
    } finally {
      inflight.value = null;
    }
  }

  async function signInEmail(email: string, password: string) {
    // Use the session in this response: on an iOS home-screen PWA a follow-up getSession()
    // can race the cookie being stored and come back empty.
    const result = await client.auth.signIn.email({ email, password });
    if (result.data) session.value = result.data as SessionData;
    pending.value = false;
    return result;
  }

  async function signUpEmail(email: string, password: string, name: string) {
    const result = await client.auth.signUp.email({ email, password, name });
    if (result.data) session.value = result.data as SessionData;
    pending.value = false;
    return result;
  }

  /** Leaves for Google. The visitor comes back to `next`, where the global middleware picks up the session. */
  function signInGoogle(next: string) {
    const { origin } = window.location;
    return client.auth.signIn.social({ provider: 'google', callbackURL: origin + next, errorCallbackURL: `${origin}/login` });
  }

  async function signOut() {
    await client.auth.signOut();
    session.value = null;
    clearPageCache();
    if (import.meta.client) clearAllDrafts(sessionStorage);
  }

  return { session, pending, isLoggedIn: computed(() => !!session.value?.user), refresh, signInEmail, signUpEmail, signInGoogle, signOut };
}