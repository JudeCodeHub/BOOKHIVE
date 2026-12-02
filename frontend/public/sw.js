/*
 * BookHive service worker — offline fallback only (checklist step 388).
 *
 * Deliberately narrow. The obvious temptation is to cache pages and API replies so the app
 * "works offline", but this is a library catalog: a cached page would tell someone a book is on
 * the shelf when it was lent out an hour ago, and a cached balance would show a fine they have
 * already paid. Wrong information is worse than none here, so nothing from the network is ever
 * stored or served from cache.
 *
 * All this does: when a page navigation fails because the device is offline, show our own
 * offline page instead of the browser's dinosaur. Everything else goes straight to the network.
 *
 * Bump CACHE whenever the offline pages change, so old copies are thrown away on the next visit.
 */

const CACHE = "bookhive-offline-v1";

// One per language: we can't know which the member uses until they ask for a page.
const OFFLINE_PAGES = ["/en/offline", "/si/offline", "/ta/offline"];
const LOCALES = ["en", "si", "ta"];
const DEFAULT_LOCALE = "en";

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      // Individually, so one failed page can't leave the worker uninstalled
      await Promise.allSettled(OFFLINE_PAGES.map((page) => cache.add(page)));
      // Take over without waiting for every other tab to close
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.filter((name) => name !== CACHE).map((name) => caches.delete(name)));
      await self.clients.claim();
    })(),
  );
});

/** "/si/account/loans" -> "/si/offline"; anything unrecognised falls back to English. */
function offlinePageFor(url) {
  const first = new URL(url).pathname.split("/")[1];
  const locale = LOCALES.includes(first) ? first : DEFAULT_LOCALE;
  return `/${locale}/offline`;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;

  // Only whole-page loads. Data, images and API calls are left alone: they fail as usual, and
  // the pages already handle that with their own error states.
  if (request.mode !== "navigate") return;

  event.respondWith(
    (async () => {
      try {
        return await fetch(request);
      } catch {
        // Offline (or the server is unreachable): our page, in the language of the URL asked for
        const cache = await caches.open(CACHE);
        const page = await cache.match(offlinePageFor(request.url));
        return page ?? Response.error();
      }
    })(),
  );
});
