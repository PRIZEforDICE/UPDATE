import { clientsClaim } from 'workbox-core';
import { ExpirationPlugin } from 'workbox-expiration';
import { cleanupOutdatedCaches, precacheAndRoute, type PrecacheEntry } from 'workbox-precaching';
import { registerRoute } from 'workbox-routing';
import { CacheFirst, StaleWhileRevalidate } from 'workbox-strategies';

interface SwGlobalScope {
  __WB_MANIFEST: Array<PrecacheEntry | string>;
  location: Location;
  registration?: ServiceWorkerRegistration & {
    navigationPreload?: { enable: () => Promise<void> };
  };
  skipWaiting: () => Promise<void>;
  addEventListener: (type: string, listener: (event: any) => void) => void;
}

declare const self: SwGlobalScope;

const OFFLINE_FALLBACK_URL = '/offline.html';

// Clean up outdated precaches from previous deployments and activate immediately
cleanupOutdatedCaches();
clientsClaim();

self.addEventListener('install', () => {
  void self.skipWaiting();
});

self.addEventListener('activate', (event: any) => {
  if (self.registration?.navigationPreload) {
    event.waitUntil(self.registration.navigationPreload.enable().catch(() => {}));
  }
});

self.addEventListener('message', (event: any) => {
  if (event?.data?.type === 'SKIP_WAITING') {
    void self.skipWaiting();
  }
});

// Precache ONLY essential static assets (JS, CSS, PWA icons, offline fallback).
// Dynamic CMS routes, index.html, user data, Supabase API, and uploads are excluded.
precacheAndRoute(self.__WB_MANIFEST || []);

function isPrivateOrDynamicHost(url: URL): boolean {
  const host = url.hostname.toLowerCase();
  return (
    host.endsWith('.supabase.co') ||
    host.endsWith('.supabase.in') ||
    host.endsWith('.supabase.net') ||
    host.endsWith('.firebaseapp.com') ||
    host.endsWith('.firebaseio.com') ||
    host === 'identitytoolkit.googleapis.com' ||
    host === 'securetoken.googleapis.com' ||
    host === 'firestore.googleapis.com' ||
    host === 'www.googleapis.com'
  );
}

function isSensitiveOrDynamicPath(pathname: string): boolean {
  return (
    pathname.startsWith('/api/') ||
    pathname === '/api' ||
    pathname.startsWith('/uploads/') ||
    pathname.startsWith('/admin') ||
    pathname === '/manifest.webmanifest' ||
    pathname === '/sw.js' ||
    pathname === '/robots.txt' ||
    pathname === '/sitemap.xml' ||
    pathname === '/llms.txt' ||
    pathname.startsWith('/.well-known/')
  );
}

// Navigation requests: always prefer fresh network with a strict timeout so stalled connections
// or reverse-proxy hiccups never lock browser tabs spinning indefinitely.
const NAV_TIMEOUT_MS = 8_000;
const PRELOAD_TIMED_OUT = Symbol('preload_timed_out');

async function fetchNavigationWithTimeout(
  event: unknown,
  request: Request
): Promise<Response> {
  const preloadPromise = (event as { preloadResponse?: Promise<Response | undefined> })
    ?.preloadResponse;
  if (preloadPromise) {
    let preloadTimer: ReturnType<typeof setTimeout> | undefined;
    try {
      const preloadResult = await Promise.race([
        preloadPromise,
        new Promise<typeof PRELOAD_TIMED_OUT>((resolve) => {
          preloadTimer = setTimeout(() => resolve(PRELOAD_TIMED_OUT), NAV_TIMEOUT_MS);
        }),
      ]);
      if (preloadTimer !== undefined) clearTimeout(preloadTimer);
      if (preloadResult === PRELOAD_TIMED_OUT) {
        throw new Error('Navigation preload timed out');
      }
      if (preloadResult) {
        return preloadResult;
      }
    } catch (err) {
      if (preloadTimer !== undefined) clearTimeout(preloadTimer);
      if (err instanceof Error && err.message === 'Navigation preload timed out') {
        throw err;
      }
      // Preload unavailable/errored immediately; fall back to single bounded fetch below
    }
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), NAV_TIMEOUT_MS);
  try {
    const netReq = new Request(request, { signal: controller.signal });
    return await fetch(netReq);
  } finally {
    clearTimeout(timer);
  }
}

registerRoute(
  ({ request, url }) => {
    if (request.mode !== 'navigate') return false;
    if (url.origin !== self.location.origin) return false;
    if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/uploads/')) return false;
    if (
      url.pathname === '/robots.txt' ||
      url.pathname === '/sitemap.xml' ||
      url.pathname === '/llms.txt' ||
      url.pathname.startsWith('/.well-known/')
    ) {
      return false;
    }
    return true;
  },
  async ({ event, request }) => {
    try {
      return await fetchNavigationWithTimeout(event, request);
    } catch {
      const cachedOffline = await caches.match(OFFLINE_FALLBACK_URL, { ignoreSearch: true });
      if (cachedOffline) {
        return cachedOffline;
      }
      return new Response(
        '<!doctype html><html lang="th"><meta charset="utf-8"><title>PRIZE FOR DICE</title><body style="font-family:sans-serif;text-align:center;padding:48px 20px"><h1>การเชื่อมต่อใช้เวลานานเกินไป</h1><p>กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่อีกครั้ง</p><button onclick="location.reload()">โหลดหน้าใหม่</button></body></html>',
        {
          status: 503,
          headers: { 'Content-Type': 'text/html; charset=utf-8' },
        }
      );
    }
  }
);

// Cache Google Fonts stylesheets and font files only (static typography)
registerRoute(
  ({ request, url }) =>
    request.method === 'GET' && url.origin === 'https://fonts.googleapis.com',
  new StaleWhileRevalidate({
    cacheName: 'pfd-google-fonts-stylesheets',
    plugins: [
      new ExpirationPlugin({
        maxEntries: 12,
        maxAgeSeconds: 30 * 24 * 60 * 60,
      }),
    ],
  })
);

registerRoute(
  ({ request, url }) =>
    request.method === 'GET' && url.origin === 'https://fonts.gstatic.com',
  new CacheFirst({
    cacheName: 'pfd-google-fonts-webfonts',
    plugins: [
      new ExpirationPlugin({
        maxEntries: 24,
        maxAgeSeconds: 365 * 24 * 60 * 60,
      }),
    ],
  })
);

// Cache immutable resized WebP responses from /api/media/opt so all site & gallery images load instantly
registerRoute(
  ({ request, url }) => {
    if (request.method !== 'GET') return false;
    if (request.headers.has('authorization')) return false;
    if (url.origin !== self.location.origin) return false;
    return url.pathname === '/api/media/opt';
  },
  new CacheFirst({
    cacheName: 'pfd-optimized-media-v1',
    plugins: [
      new ExpirationPlugin({
        maxEntries: 280,
        maxAgeSeconds: 30 * 24 * 60 * 60,
        purgeOnQuotaError: true,
      }),
    ],
  })
);

// Cache static aistudio and uploaded image assets (never range-based video/audio streams)
registerRoute(
  ({ request, url }) => {
    if (request.method !== 'GET') return false;
    if (request.headers.has('authorization') || request.headers.has('range')) return false;
    if (url.origin !== self.location.origin) return false;
    if (isPrivateOrDynamicHost(url)) return false;
    const isStaticImagePath =
      url.pathname.startsWith('/assets/aistudio/') || url.pathname.startsWith('/uploads/');
    return isStaticImagePath && /\.(?:png|jpe?g|webp|gif|svg|ico)$/i.test(url.pathname);
  },
  new StaleWhileRevalidate({
    cacheName: 'pfd-public-images-v1',
    plugins: [
      new ExpirationPlugin({
        maxEntries: 140,
        maxAgeSeconds: 30 * 24 * 60 * 60,
        purgeOnQuotaError: true,
      }),
    ],
  })
);

// Cache hashed static build chunks (/assets/*.js, /assets/*.css, /assets/*.woff2)
// Never cache /assets/aistudio/, /uploads/, /api/, /admin*, Supabase, or authorized requests
registerRoute(
  ({ request, url }) => {
    if (request.method !== 'GET') return false;
    if (request.headers.has('authorization')) return false;
    if (url.origin !== self.location.origin) return false;
    if (isPrivateOrDynamicHost(url) || isSensitiveOrDynamicPath(url.pathname)) return false;
    if (url.pathname.startsWith('/assets/aistudio/')) return false;

    return (
      url.pathname.startsWith('/assets/') &&
      /\.(?:js|mjs|css|woff|woff2)$/i.test(url.pathname)
    );
  },
  new CacheFirst({
    cacheName: 'pfd-static-assets-v1',
    plugins: [
      new ExpirationPlugin({
        maxEntries: 80,
        maxAgeSeconds: 30 * 24 * 60 * 60,
      }),
    ],
  })
);
