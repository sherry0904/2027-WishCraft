import tailwindcss from '@tailwindcss/vite'

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },

  modules: ['@vite-pwa/nuxt'],

  css: ['~/assets/css/main.css'],

  vite: {
    plugins: [tailwindcss()]
  },

  runtimeConfig: {
    supabaseServiceKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
    lineChannelSecret: process.env.LINE_CHANNEL_SECRET || '',
    lineChannelAccessToken: process.env.LINE_CHANNEL_ACCESS_TOKEN || '',
    vapidPrivateKey: process.env.VAPID_PRIVATE_KEY || '',
    public: {
      supabaseUrl: process.env.NUXT_PUBLIC_SUPABASE_URL || '',
      supabaseAnonKey: process.env.NUXT_PUBLIC_SUPABASE_ANON_KEY || '',
      vapidPublicKey: process.env.NUXT_PUBLIC_VAPID_PUBLIC_KEY || '',
      appUrl: process.env.NUXT_PUBLIC_APP_URL || 'http://localhost:3027'
    }
  },

  pwa: {
    registerType: 'autoUpdate',
    manifest: {
      name: 'WishCraft 2027 · 雙人旅途地圖',
      short_name: 'WishCraft',
      description: '不委屈自己的雙人階段目標冒險地圖、旅途明信片與即時打氣系統',
      display: 'standalone',
      start_url: '/',
      theme_color: '#f6f1e7',
      background_color: '#f6f1e7'
    },
    workbox: {
      importScripts: ['/push-sw.js'],
      globPatterns: ['**/*.{js,css,html,ico,png,svg,jpg}']
    },
    devOptions: {
      enabled: false
    }
  },

  app: {
    head: {
      title: 'WishCraft 2027 · 雙人旅途冒險地圖',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no' },
        { name: 'description', content: '一起把 2027 的目標走成一張風景地圖：分階段達成、不委屈自己、寄出旅途明信片。' },
        { name: 'theme-color', content: '#f6f1e7' },
        { name: 'apple-mobile-web-app-capable', content: 'yes' },
        { name: 'apple-mobile-web-app-status-bar-style', content: 'default' }
      ],
      link: [
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=Noto+Sans+TC:wght@400;500;700;900&family=Zen+Maru+Gothic:wght@500;700;900&display=swap'
        }
      ]
    }
  }
})
