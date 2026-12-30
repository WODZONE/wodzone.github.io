// Guarda la pagina en el celular: abre al instante y tambien sin internet.
// Cada version va completa en su propia caja; al publicar cambios hay que subir el numero.
const CAJA = 'atletas-12'
// Lo indispensable, poco peso: con esto ya entra la version nueva aunque la senal este mala
const COSAS = ['./', 'estilo.css', 'tarjeta.css', 'app.js', 'datos.js', 'piezas.js', 'tarjeta.js', 'camara.js', 'config.js', 'qr.js', 'manifest.json']
// Lo pesado casi nunca cambia: se pasa de la caja anterior y lo que falte se baja aparte
const GRANDES = ['lector.js', 'toro.png', 't-cuerpo.webp', 't-aro.webp', 't-arriba.webp', 't-abajo.webp', 't-ojos.webp', 'icono-180.png', 'icono-192.png', 'anton.woff2', 'bc500.woff2', 'bc700.woff2']
self.addEventListener('install', (e) => e.waitUntil((async () => {
  const c = await caches.open(CAJA)
  await c.addAll(COSAS.map((u) => new Request(u, { cache: 'reload' })))
  await Promise.all(GRANDES.map(async (u) => { const r = await caches.match(u); if (r) await c.put(u, r) }))
  await self.skipWaiting()
})()))
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  const viejas = (await caches.keys()).filter((k) => k.startsWith('atletas-') && k !== CAJA)
  await Promise.all(viejas.map((k) => caches.delete(k)))
  await self.clients.claim()
  // Las versiones de antes de la 10 no saben recargarse solas: se les cambia la pagina desde aqui
  if (viejas.some((k) => +k.slice(8) < 10)) for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate?.(c.url).catch(() => {})
})()))
self.addEventListener('message', (e) => e.data === 'completa' && e.waitUntil((async () => {
  const c = await caches.open(CAJA)
  for (const u of GRANDES) if (!await c.match(u)) await c.add(u).catch(() => {})
})()))
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url)
  if (e.request.method !== 'GET' || !u.href.startsWith(self.registration.scope)) return   // la nube nunca se guarda aqui
  const llave = e.request.mode === 'navigate' ? './' : e.request
  e.respondWith(caches.open(CAJA).then((c) => c.match(llave, { ignoreSearch: true })).then((r) => r || fetch(e.request)))
})
