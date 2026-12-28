/* Verkoton käyttö. Hakee aina ensin uusimman version verkosta ja käyttää välimuistia vain, jos verkko ei vastaa.
   Tätä tiedostoa ei tarvitse muuttaa päivityksissä: uusi index.html riittää. */
var OMA = 'peli|' + self.registration.scope + '|', CACHE = OMA + '1';
self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function (c) { return Promise.all(['./', 'manifest.webmanifest', 'icon-192.png', 'icon-180.png'].map(function (u) { return c.add(new Request(u, { cache: 'no-cache' })).catch(function () {}); })); }));
});
self.addEventListener('activate', function (e) { // poistaa vain TÄMÄN pelin vanhat välimuistit; saman osoitteen muut pelit säilyvät
  e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (n) { return n.indexOf(OMA) === 0 && n !== CACHE; }).map(function (n) { return caches.delete(n); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || r.url.indexOf(self.registration.scope) !== 0 || u.searchParams.has('versio') || r.headers.has('range')) return;
  u.search = ''; u.hash = ''; u.pathname = u.pathname.replace(/index\.html$/, '');
  var key = u.href;
  var net = fetch(r.url, { cache: 'no-cache', credentials: 'same-origin' }).then(function (x) {
    if (!x.ok) return x; var kopio = x.clone(); return caches.open(CACHE).then(function (c) { return c.put(key, kopio); }).catch(function () {}).then(function () { return x; });
  });
  e.waitUntil(net.catch(function () {}));
  e.respondWith(caches.open(CACHE).then(function (c) { return c.match(key); }).then(function (vanha) {
    if (!vanha) return net;
    return Promise.race([net.then(function (x) { return x.ok ? x : vanha; }), new Promise(function (ok) { setTimeout(function () { ok(vanha); }, 4000); })]).catch(function () { return vanha; });
  }));
});
