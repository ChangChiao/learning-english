import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    vue(),
    // 預先快取所有建置檔（情境 JSON 已打包進 JS），離線也能練；進度本來就存在本地
    VitePWA({
      registerType: 'autoUpdate',
      workbox: { importScripts: ['push-sw.js'] }, // 推播事件處理
      manifest: {
        name: '每日英文 5 分鐘',
        short_name: '每日英文',
        lang: 'zh-Hant',
        display: 'standalone',
        theme_color: '#2f6fed',
        background_color: '#f6f5f2',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
