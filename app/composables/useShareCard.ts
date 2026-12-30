import { shareImage } from '~/utils/shareImage';

/** Title, description and link-preview card of a public page. Without a photo the site's own card is shown (nuxt.config). */
export function useShareCard(card: { title: () => string; heading: () => string; description: () => string; photo?: string | null }) {
  const url = `https://featherweightfan.com${useRoute().path}`;
  const image = shareImage(card.photo, String(useRuntimeConfig().public.r2PublicBaseUrl ?? ''));
  useSeoMeta({
    title: card.title,
    description: card.description,
    ogTitle: card.heading,
    ogDescription: card.description,
    ogUrl: url,
    ogImage: image,
    ogImageAlt: () => (image ? card.heading() : undefined),
  });
}
