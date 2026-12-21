// Cloudflare Image Transformations on the R2 host.
export function thumbUrl(url: string, width: number): string {
  const base = useRuntimeConfig().public.r2PublicBaseUrl as string;
  if (!base || !url.startsWith(`${base}/`) || url.includes('/cdn-cgi/image/')) return url;
  const path = url.slice(base.length + 1);
  return `${base}/cdn-cgi/image/width=${width},fit=scale-down,format=auto,quality=80/${path}`;
}
