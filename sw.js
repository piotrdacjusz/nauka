// Offline: najpierw pamięć podręczna, w tle dociąga nowszą wersję
const WERSJA = "nauka-99";
const PLIKI = ["./", "index.html", "app.js", "ikony.js", "kursy.json", "manifest.webmanifest", "copywriting/nagr-05-wieza-waga-przepis.html", "rolki/plan.html", "rolki/index.html", "copywriting/nagr-04-instrukcja-fotel-minutnik.html", "copywriting/nagr-03-sluchawki-wieza-okno.html", "copywriting/nagr-02-drukarka-projektor-stolik.html", "copywriting/nagr-01-flipchart-biurko-fotel.html", "copywriting/rs-06-koniec-ktory-sie-wysyla.html", "copywriting/rs-05-ziarno-i-payoff.html", "copywriting/rs-04-konkret-i-dowod.html", "copywriting/rs-03-kontrast-i-humor.html", "copywriting/rs-02-przemiana-przed-i-po.html", "copywriting/rs-01-hook-slowny-i-wizualny.html", "copywriting/cw-16-portfolio.html", "copywriting/cw-15-wlasny-glos.html", "copywriting/cw-14-krotki-film.html", "copywriting/cw-13-rolka.html", "copywriting/cw-12-scenariusz-reklamy-wideo.html", "copywriting/cw-11-karuzela-do-zapisania.html", "copywriting/cw-10-pierwszy-slajd.html", "copywriting/cw-09-wpis-do-konca.html", "copywriting/cw-08-tytul-i-lead.html", "copywriting/cw-07-landing.html", "copywriting/cw-06-hook.html", "copywriting/cw-05-reklama-meta.html", "copywriting/cw-04-ciecie.html", "copywriting/cw-03-jedna-obietnica.html", "copywriting/cw-02-jedna-prosba.html", "copywriting/cw-01-pierwsze-zdanie.html", "quizy/copywriting.json", "postep.js",
  "quizy/gw.json", "quizy/chemia.json", "quizy/matematyka.json", "quizy/rysunek.json", "quizy/bhp.json", "quizy/ti.json", "quizy/owi.json", "quizy/animacje.json",
  "fonty/lato-latin-400-normal.woff2", "fonty/lato-latin-ext-400-normal.woff2", "fonty/lato-latin-900-normal.woff2", "fonty/lato-latin-ext-900-normal.woff2",
  "fonty/caveat-latin-700-normal.woff2", "fonty/caveat-latin-ext-700-normal.woff2", "ikony/apple-touch-icon.png", "ikony/ikona-192.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(WERSJA).then(c => Promise.all(PLIKI.map(p => c.add(p).catch(() => {})))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== WERSJA).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener("message", e => { if (e.data === "skipWaiting") self.skipWaiting(); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || !u.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  // strony, skrypty i dane: najpierw sieć (nowa wersja wchodzi od razu, bez czyszczenia pamięci), pamięć tylko offline; reszta jak dotąd
  if (e.request.mode === "navigate" || /\.(html|js|json)$/.test(u.pathname) || u.pathname.endsWith("/")) {
    e.respondWith(caches.open(WERSJA).then(c => fetch(e.request, { cache: "no-cache" }).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; })
      .catch(() => c.match(e.request, { ignoreSearch: true }))));
    return;
  }
  e.respondWith(caches.open(WERSJA).then(async c => {
    const z = await c.match(e.request, { ignoreSearch: true });
    const siec = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => z);
    return z || siec;
  }));
});
