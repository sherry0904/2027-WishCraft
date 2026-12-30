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
    vapidPrivateKey: process.env.VAPID_PRIVATE_KEY || '',
    cronSecret: process.env.CRON_SECRET || '',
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
      name: 'WishCraft · 雙人目標冒險地圖',
      short_name: 'WishCraft',
      description: '各自努力，在同一張地圖上並肩前行：分階段達成目標、互寄明信片、記錄雙人日常。',
      display: 'standalone',
      start_url: '/',
      theme_color: '#f6f1e7',
      background_color: '#f6f1e7',
      icons: [
        {
          src: '/pwa-192x192.png',
          sizes: '192x192',
          type: 'image/png'
        },
        {
          src: '/pwa-512x512.png',
          sizes: '512x512',
          type: 'image/png'
        },
        {
          src: '/pwa-512x512.png',
          sizes: '512x512',
          type: 'image/png',
          purpose: 'maskable'
        }
      ]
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
      title: 'WishCraft · 雙人目標冒險地圖',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no' },
        { name: 'description', content: '各自努力，在同一張地圖上並肩前行：分階段達成目標、互寄明信片、記錄雙人日常。' },
        { name: 'theme-color', content: '#f6f1e7' },
        { name: 'apple-mobile-web-app-capable', content: 'yes' },
        { name: 'apple-mobile-web-app-status-bar-style', content: 'default' }
      ],
      link: [
        { rel: 'icon', type: 'image/png', href: '/favicon.png' },
        { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' },
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400;500;700;900&family=Nunito:wght@500;600;700;800&family=Zen+Maru+Gothic:wght@500;700;900&display=swap'
        }
      ]
    }
  }
})
