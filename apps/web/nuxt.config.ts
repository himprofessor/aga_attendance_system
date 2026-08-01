export default defineNuxtConfig({
  // Authenticated internal dashboard: SPA mode avoids SSR cookie-forwarding
  // complexity for zero SEO cost (see Phase 5a decision).
  ssr: false,

  compatibilityDate: '2026-08-01',

  modules: ['@pinia/nuxt', '@nuxtjs/tailwindcss', '@vueuse/nuxt'],

  css: ['~/assets/css/main.css'],

  runtimeConfig: {
    public: {
      // Overridable via NUXT_PUBLIC_API_BASE at runtime (Docker/prod).
      apiBase: 'http://localhost:3001/api/v1',
    },
  },

  // Same-origin API proxy: lets the SPA use a relative apiBase (/api/v1) so a
  // single public URL (tunnel/reverse-proxy) serves both app and API — keeps
  // the refresh cookie first-party (it is SameSite=strict) and avoids CORS.
  // Target overridable via NUXT_API_PROXY_TARGET.
  routeRules: {
    '/api/v1/**': { proxy: `${process.env.NUXT_API_PROXY_TARGET ?? 'http://localhost:3001'}/api/v1/**` },
  },

  app: {
    head: {
      title: 'Attendance System',
      meta: [{ name: 'viewport', content: 'width=device-width, initial-scale=1' }],
    },
  },

  typescript: {
    strict: true,
  },
})
