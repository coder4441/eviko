// Service Worker for EVIKO PWA
const CACHE_NAME = 'eviko-v3';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  // Let the browser handle non-GET requests natively
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  if (!url.protocol.startsWith('http')) return;

  // Never intercept Next.js chunks, webpack, HMR, or API routes
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/_next/')) {
    return;
  }

  // Only handle navigation requests (HTML pages) to provide safe offline fallback
  if (event.request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          return await fetch(event.request);
        } catch (err) {
          const cached = await caches.match(event.request);
          if (cached) return cached;
          return new Response(
            '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>EVIKO</title></head><body style="font-family:sans-serif;background:#050b16;color:#f4f8ff;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;padding:20px;text-align:center;"><div><h1 style="color:#22c8ff;font-size:24px;">EVIKO POS</h1><p style="color:#9aabc2;margin:16px 0;">Internet aloqasi mavjud emas. Iltimos aloqani tekshirib qayta urinib ko‘ring.</p><button onclick="location.reload()" style="background:#087bff;color:#fff;border:none;padding:12px 24px;border-radius:10px;font-weight:700;cursor:pointer;">Qayta yuklash</button></div></body></html>',
            {
              status: 200,
              headers: { 'Content-Type': 'text/html; charset=utf-8' }
            }
          );
        }
      })()
    );
    return;
  }

  // All other assets (images, fonts, scripts) are handled natively by the browser
});


