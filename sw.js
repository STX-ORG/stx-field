// Saved copies are fetched fresh ({ cache: "reload" }); otherwise GitHub Pages' 10-minute browser cache
// can lock an old file into the offline copy until the next version.
// STX Field service worker: keeps the home screen (and the Visa and Separation apps, which have no
// service worker of their own) working with no signal.
// Bump VERSION (and APP_VERSION in index.html) whenever anything changes, so phones
// show the "new version is ready" banner.
const VERSION = "stx-field-v2.7";
const PREFIX = "stx-field-v";
const FILES = ["./", "index.html", "manifest.webmanifest", "assets/stx-logo.png",
  "assets/icon-180.png", "assets/icon-192.png", "assets/icon-512.png",
  "assets/icon-maskable-512.png", "assets/favicon-32.png",
  "bob/", "bob/index.html", "bob/calc.js", "bob/booklet.js", "bob/specs.js", "bob/bob.svg",
  "bob/specs/specs-index.js",
  "turnout/", "turnout/index.html", "turnout/data.js?v=1", "turnout/report.js?v=1", "turnout/turnout.js?v=1",
  "daily/stx-logo-pdf-v2.jpg",
  "turnout/img/n10r_s01.png", "turnout/img/n10r_s03.png", "turnout/img/n10r_s04.png", "turnout/img/n10r_s05.png",
  "turnout/img/n10r_s06.png", "turnout/img/n10r_s07.png", "turnout/img/n10r_s08.png", "turnout/img/n10r_s10.png",
  "turnout/img/n10l_s01.png", "turnout/img/n10l_s03.png", "turnout/img/n10l_s04.png", "turnout/img/n10l_s05.png",
  "turnout/img/n10l_s06.png", "turnout/img/n10l_s07.png", "turnout/img/n10l_s08.png", "turnout/img/n10l_s10.png",
  "turnout/img/n8r_s01.png", "turnout/img/n8r_s03.png", "turnout/img/n8r_s04.png", "turnout/img/n8r_s05.png",
  "turnout/img/n8r_s06.png", "turnout/img/n8r_s07.png", "turnout/img/n8r_s08.png", "turnout/img/n8r_s10.png",
  "turnout/img/n8l_s01.png", "turnout/img/n8l_s03.png", "turnout/img/n8l_s04.png", "turnout/img/n8l_s05.png",
  "turnout/img/n8l_s06.png", "turnout/img/n8l_s07.png", "turnout/img/n8l_s08.png", "turnout/img/n8l_s10.png",
  "separation/", "separation/index.html", "separation/jspdf.umd.min.js", "separation/home-button.js"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" })))));
});
// The new version waits until the supervisor taps Update on the home screen.
self.addEventListener("message", (e) => {
  if (e.data === "update") self.skipWaiting();
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Network first, so changes show up right away; fall back to the saved copy offline.
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  // no-cache: ask GitHub whether the file changed (a quick check), instead of trusting the browser's copy.
  e.respondWith(fetch(new Request(e.request.url, { cache: "no-cache" })).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(e.request, copy)); }
    return res;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
