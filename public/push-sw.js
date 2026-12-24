// 由 vite-plugin-pwa 產生的 service worker 透過 importScripts 載入
self.addEventListener('push', (e) => {
  const d = e.data ? e.data.json() : {}
  e.waitUntil(self.registration.showNotification(d.title || '每日英文', {
    body: d.body || '今天還沒練習，花 5 分鐘就好！',
    icon: '/icon-192.png',
  }))
})

self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then((ws) => (ws[0] ? ws[0].focus() : self.clients.openWindow('/'))))
})
