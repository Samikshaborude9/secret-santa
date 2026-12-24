import { fileURLToPath, URL } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Another app served from localhost:5173 may have left a PWA service worker in the browser.
// SantaCircle has none, so answer the usual worker URLs with a worker that deletes itself and its caches.
const KILL_SW = `self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) await caches.delete(k);
  await self.registration.unregister();
  for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url);
})()));`;
const killStrayServiceWorkers = (): Plugin => ({
  name: 'kill-stray-service-workers',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      const p = (req.url ?? '').split('?')[0];
      if (p === '/sw.js' || p === '/dev-sw.js' || p === '/service-worker.js' || p === '/registerSW.js') {
        res.setHeader('Content-Type', 'text/javascript');
        res.setHeader('Cache-Control', 'no-store');
        res.end(p === '/registerSW.js' ? '' : KILL_SW);
        return;
      }
      next();
    });
  },
});

// In dev, /api is proxied to the NestJS backend so cookies are same-origin.
export default defineConfig({
  plugins: [react(), tailwindcss(), killStrayServiceWorkers()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: {
    port: 5173,
    strictPort: true,
    proxy: { '/api': { target: 'http://localhost:4000', changeOrigin: false } },
  },
});
