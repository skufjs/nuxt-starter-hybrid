// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2026-12-01',
  devtools: { enabled: true },

  // Режим Hybrid: у каждого адреса свой способ. Остальные адреса — SSR
  routeRules: {
    '/': { prerender: true }, // создаётся один раз, при сборке
    '/blog/**': { swr: 60 }, // создаётся сервером и хранится 60 секунд
    '/admin/**': { ssr: false }, // рисует браузер
  },

  runtimeConfig: {
    // Только для сервера, в браузер не попадает: NUXT_API_SECRET
    apiSecret: '',
    // Видны в браузере: секреты сюда не кладите
    public: {
      appTitle: '', // NUXT_PUBLIC_APP_TITLE
      apiBase: '', // NUXT_PUBLIC_API_BASE
    },
  },

  vite: {
    server: {
      // Docker на Mac не всегда передаёт событие об изменении файла, поэтому опрос
      watch: { usePolling: true, interval: 500 },
    },
  },
});
