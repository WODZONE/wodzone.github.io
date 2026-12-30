// Guarda la pagina en el celular: abre al instante y tambien sin internet. Lo nuevo se ve a la siguiente vez.
const CAJA = 'atletas-10'
const COSAS = ['./', 'estilo.css', 'tarjeta.css', 'app.js', 'datos.js', 'piezas.js', 'tarjeta.js', 'camara.js', 'lector.js', 'config.js', 'qr.js', 'manifest.json', 'toro.png', 't-cuerpo.webp', 't-aro.webp', 't-arriba.webp', 't-abajo.webp', 't-ojos.webp', 'icono-180.png', 'icono-192.png', 'anton.woff2', 'bc500.woff2', 'bc700.woff2']
self.addEventListener('install', (e) => e.waitUntil(caches.open(CAJA).then((c) => c.addAll(COSAS.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())))
self.addEventListener('activate', (e) => e.waitUntil(caches.keys()
  .then((l) => Promise.all(l.filter((k) => k.startsWith('atletas-') && k !== CAJA).map((k) => caches.delete(k)))).then(() => self.clients.claim())))
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url)
  if (e.request.method !== 'GET' || !u.href.startsWith(self.registration.scope)) return   // la nube nunca se guarda aqui
  const llave = e.request.mode === 'navigate' ? './' : e.request
  const nuevo = fetch(e.request).then(async (r) => {
    if (r.ok) await (await caches.open(CAJA)).put(llave, r.clone())
    return r
  })
  e.waitUntil(nuevo.catch(() => {}))
  e.respondWith(caches.match(llave, { ignoreSearch: true }).then((r) => r || nuevo))
})
