import type { Ref } from 'vue';

/** What a page last loaded, kept in memory so coming back shows it at once while it refreshes. Per user, and dropped on sign-out. */
export function usePageCache<T>(key: string): Ref<T | null> {
  const { session } = useAuth();
  return useState<T | null>(`page:${session.value?.user.id}:${key}`, () => null);
}

export const clearPageCache = () => clearNuxtState((key) => key.startsWith('page:'));

/** The list with `row` in place of its older copy, or in front when it is new. A list not loaded yet stays that way. */
export function putRow<T extends { id: string }>(list: T[] | null, row: T): T[] | null {
  if (!list) return null;
  return list.some((x) => x.id === row.id) ? list.map((x) => (x.id === row.id ? row : x)) : [row, ...list];
}
