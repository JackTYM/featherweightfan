/** The sort_order for a new item appended to `items`: one past the highest in use, or 0 when empty (safe after removals leave gaps). */
export function nextSortOrder(items: readonly { sort_order: number }[]): number {
  return items.length ? Math.max(...items.map((i) => i.sort_order)) + 1 : 0;
}
