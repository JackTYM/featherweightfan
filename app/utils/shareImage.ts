/** One of our stored photos as a 1200×630 JPEG, whole, on white. Null for photos we do not host. */
export function shareImage(url: string | null | undefined, base: string): string | undefined {
  if (!url || !base || !url.startsWith(`${base}/`)) return undefined;
  return `${base}/cdn-cgi/image/width=1200,height=630,fit=pad,background=white,format=jpeg,quality=85/${url.slice(base.length + 1)}`;
}
