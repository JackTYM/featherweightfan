/** A same-site path from a `next` query value, or `fallback`. Rejects absolute URLs, protocol-relative (//) and backslash tricks. */
export function safeNext(value: unknown, fallback = '/collection'): string {
  return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') && !value.includes('\\') ? value : fallback;
}
