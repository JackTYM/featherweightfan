// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  modules: ['@vite-pwa/nuxt'],
  nitro: { preset: 'cloudflare_module' },
  runtimeConfig: {
    databaseUrl: '',
    r2AccountId: '',
    r2AccessKeyId: '',
    r2SecretAccessKey: '',
    r2Bucket: '',
    public: {
      neonAuthUrl: '',
      neonDataApiUrl: '',
      r2PublicBaseUrl: '',
    },
  },
  // Private pages never server-render: there is no server-side session (see app/middleware).
  routeRules: {
    '/collection': { ssr: false },
    '/entry/**': { ssr: false },
    '/studio/**': { ssr: false },
    '/wishlist': { ssr: false },
    '/settings': { ssr: false },
    '/admin/**': { ssr: false },
    '/parts/suggest': { ssr: false },
    '/login': { ssr: false },
    '/register': { ssr: false },
  },
  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      title: 'FeatherweightFan.com',
      link: [
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: 'anonymous' },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&family=Hanken+Grotesk:wght@400;500;600;700&family=Poiret+One&display=swap',
        },
        { rel: 'apple-touch-icon', href: '/apple-touch-icon-180x180.png' },
        { rel: 'icon', href: '/favicon.ico' },
      ],
      meta: [
        { name: 'theme-color', content: '#1C1C1A' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        // Link previews. Public pages replace these with their own (useShareCard); every card image is 1200×630.
        { property: 'og:site_name', content: 'FeatherweightFan.com' },
        { property: 'og:type', content: 'website' },
        { property: 'og:title', content: 'FeatherweightFan.com' },
        { property: 'og:description', content: 'A home for Singer Featherweight collectors.' },
        { property: 'og:image', content: 'https://featherweightfan.com/og.jpg' },
        { property: 'og:image:width', content: '1200' },
        { property: 'og:image:height', content: '630' },
        { property: 'og:image:alt', content: 'FeatherweightFan.com: a home for Singer Featherweight collectors' },
        { name: 'twitter:card', content: 'summary_large_image' },
      ],
    },
  },
  css: ['~/assets/css/tokens.css', '~/assets/css/main.css'],
  vite: {
    $client: {
      build: {
        rollupOptions: {
          // A findable name, so the service worker can leave the 3 MB HEIC decoder out of its precache.
          output: { chunkFileNames: (chunk) => (chunk.name === 'heic-to' ? '_nuxt/heic-to.[hash].js' : '_nuxt/[hash].js') },
        },
      },
    },
  },
  pwa: {
    registerType: 'autoUpdate',
    manifest: {
      name: 'FeatherweightFan.com',
      short_name: 'FeatherweightFan',
      theme_color: '#1C1C1A',
      background_color: '#FBF8F1',
      display: 'standalone',
      start_url: '/',
      scope: '/',
      icons: [
        { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
        { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
        { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    },
    workbox: {
      // Must be explicitly null: omitting it makes @vite-pwa/nuxt inject "/" and every
      // navigation would be served from the precache (random-shit-tracker lesson).
      navigateFallback: null,
      globPatterns: ['**/*.{js,css,html}'],
      globIgnores: ['**/heic-to.*.js'],
      runtimeCaching: [
        {
          urlPattern: ({ request }) => request.mode === 'navigate',
          handler: 'NetworkOnly',
          options: { precacheFallback: { fallbackURL: '/offline.html' } },
        },
        { urlPattern: ({ url }) => url.pathname.startsWith('/api/'), handler: 'NetworkOnly' },
        { urlPattern: ({ url }) => url.pathname.startsWith('/auth/'), handler: 'NetworkOnly' },
        { urlPattern: ({ url }) => url.hostname.endsWith('.neon.tech'), handler: 'NetworkOnly' },
      ],
    },
  },
});
