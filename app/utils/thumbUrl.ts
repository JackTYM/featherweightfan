// Cloudflare Image Transformations on the R2 host; shop photos are resized by Shopify's CDN.
export function thumbUrl(url: string, width: number): string {
  if (url.startsWith('https://cdn.shopify.com/')) return `${url}${url.includes('?') ? '&' : '?'}width=${width}`;
  const base = useRuntimeConfig().public.r2PublicBaseUrl as string;
  if (!base || !url.startsWith(`${base}/`) || url.includes('/cdn-cgi/image/')) return url;
  const path = url.slice(base.length + 1);
  return `${base}/cdn-cgi/image/width=${width},fit=scale-down,format=auto,quality=80/${path}`;
}
