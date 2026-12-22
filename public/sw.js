/*
 * BLOOMFIT service worker.
 *
 * It keeps only files that are the same for everyone: the offline page, scripts, fonts
 * and artwork. Pages, data and photos are private and are never stored here.
 */
const VERSION = "v1";
const SHELL = `bloomfit-shell-${VERSION}`;
const ASSETS = `bloomfit-assets-${VERSION}`;
const OFFLINE_URL = "/offline";
const MAX_ASSETS = 160;

const isAsset = (url) =>
  url.origin === self.location.origin && (url.pathname.startsWith("/_next/static/") || /^\/(icons|art|meals)\//.test(url.pathname));

/** The offline page needs its own styles and scripts, so they are stored with it. */
async function storeOfflinePage() {
  const cache = await caches.open(SHELL);
  const response = await fetch(OFFLINE_URL, { cache: "reload", credentials: "omit" });
  if (!response.ok) throw new Error(`Offline page answered ${response.status}`);
  const html = await response.clone().text();
  const files = new Set([...html.matchAll(/\/_next\/static\/[^"'\\\s)>]+/g)].map((match) => match[0].replaceAll("&amp;", "&")));
  await cache.put(OFFLINE_URL, response);
  await Promise.allSettled([...files].map((file) => cache.add(file)));
}

self.addEventListener("install", (event) => {
  event.waitUntil(storeOfflinePage().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.filter((name) => name.startsWith("bloomfit-") && name !== SHELL && name !== ASSETS).map((name) => caches.delete(name)));
      await self.registration.navigationPreload?.enable();
      await self.clients.claim();
    })(),
  );
});

async function openPage(event) {
  try {
    return (await event.preloadResponse) ?? (await fetch(event.request));
  } catch {
    return (await caches.match(OFFLINE_URL)) ?? Response.error();
  }
}

async function loadAsset(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok && response.type === "basic") {
    const cache = await caches.open(ASSETS);
    await cache.put(request, response.clone());
    const keys = await cache.keys();
    // Old files belong to earlier versions of the app. The oldest go first.
    await Promise.all(keys.slice(0, Math.max(0, keys.length - MAX_ASSETS)).map((key) => cache.delete(key)));
  }
  return response;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  if (request.mode === "navigate") event.respondWith(openPage(event));
  else if (isAsset(new URL(request.url))) event.respondWith(loadAsset(request));
});

self.addEventListener("push", (event) => {
  let message = {};
  try {
    message = event.data?.json() ?? {};
  } catch {
    // An unreadable message still has to show something, or browsers withdraw the permission.
  }
  event.waitUntil(
    self.registration.showNotification(message.title || "BLOOMFIT 🌸", {
      body: message.body || "Something is waiting for you.",
      tag: message.tag || "bloomfit",
      icon: "/icons/icon-192.png",
      badge: "/icons/badge-96.png",
      data: { url: message.url || "/home" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/home", self.location.origin);
  const url = target.origin === self.location.origin ? target.href : self.location.origin;
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const open = windows.find((client) => new URL(client.url).origin === self.location.origin);
      if (!open) return self.clients.openWindow(url);
      await open.focus();
      // A workout in progress is never replaced by another page.
      if (!new URL(open.url).pathname.startsWith("/workouts/session/")) await open.navigate(url).catch(() => undefined);
    })(),
  );
});
