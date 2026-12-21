import type { Profile } from '#shared/types';

type ProfilePatch = Partial<Pick<Profile, 'username' | 'display_name' | 'bio' | 'avatar_url' | 'is_public'>>;

function friendly(err: unknown): Error {
  const code = (err as { code?: string }).code;
  if (code === '23505') return new Error('That username is already taken.');
  if (code === '23514') return new Error('Usernames are 3 to 30 lowercase letters, numbers or dashes.');
  if (code === '42501') return new Error('We could not save your profile just now. Please try again.');
  return err instanceof Error ? err : new Error(String(err));
}

export function useProfile() {
  const profile = useState<Profile | null>('profile', () => null);
  const loaded = useState('profile-loaded', () => false);
  const client = useNeonClient();

  async function load() {
    profile.value = unwrap<Profile | null>(await client.from('profiles').select('*').maybeSingle());
    loaded.value = true;
  }

  async function create(username: string, displayName: string) {
    try {
      profile.value = await retryOnColdStart(async () =>
        unwrap<Profile>(
          await client.from('profiles').insert({ username: username.trim().toLowerCase(), display_name: displayName.trim() }).select().single(),
        ),
      );
      loaded.value = true;
    } catch (err) {
      throw friendly(err);
    }
  }

  async function update(patch: ProfilePatch) {
    if (!profile.value) throw new Error('No profile yet.');
    try {
      profile.value = unwrap<Profile>(await client.from('profiles').update(patch).eq('id', profile.value.id).select().single());
    } catch (err) {
      throw friendly(err);
    }
  }

  function reset() {
    profile.value = null;
    loaded.value = false;
  }

  return { profile, loaded, load, create, update, reset, isAdmin: computed(() => profile.value?.role === 'admin') };
}
