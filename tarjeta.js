// La tarjeta del atleta: horizontal, de metal negro con el toro grabado. El QR va aparte, abajo.
import { x } from './piezas.js'
const VAPOR = '<i class="vapor" style="left:45.1%;--t:0s;--x:-24em;--y:9em;--s:1.7"></i><i class="vapor" style="left:45.1%;--t:0.07s;--x:-19em;--y:15em;--s:2.1"></i><i class="vapor" style="left:45.1%;--t:0.15s;--x:-27em;--y:14em;--s:2.3"></i><i class="vapor" style="left:45.1%;--t:0.24s;--x:-15em;--y:18em;--s:2"></i><i class="vapor" style="left:45.1%;--t:0.33s;--x:-22em;--y:21em;--s:2.5"></i><i class="vapor" style="left:45.1%;--t:0.42s;--x:-28em;--y:19em;--s:2"></i><i class="vapor" style="left:54.7%;--t:0s;--x:24em;--y:9em;--s:1.7"></i><i class="vapor" style="left:54.7%;--t:0.07s;--x:19em;--y:15em;--s:2.1"></i><i class="vapor" style="left:54.7%;--t:0.15s;--x:27em;--y:14em;--s:2.3"></i><i class="vapor" style="left:54.7%;--t:0.24s;--x:15em;--y:18em;--s:2"></i><i class="vapor" style="left:54.7%;--t:0.33s;--x:22em;--y:21em;--s:2.5"></i><i class="vapor" style="left:54.7%;--t:0.42s;--x:28em;--y:19em;--s:2"></i>'

/** El QR del atleta: el mismo texto que lee Rachas en el box. */
export function qr(codigo) {
  const q = window.qrcode(0, 'M')
  q.addData(codigo)
  q.make()
  const n = q.getModuleCount()
  let d = ''
  for (let f = 0; f < n; f++) for (let c = 0; c < n; c++) if (q.isDark(f, c)) d += `M${c} ${f}h1v1h-1z`
  return `<svg viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" role="img" aria-label="Tu código QR"><path d="${d}"/></svg>`
}

/** wod_zone101 se graba como No. 101; los codigos WZ- van en dos grupos, como en una tarjeta de banco. */
const numero = (c) => /^wod_zone/.test(c) ? `No. ${c.slice(8)}` : c.replace(/^WZ-(.{4})(.{4})$/, '$1 $2')
const letra = (n) => n.length > 24 ? 'muylargo' : n.length > 13 ? 'largo' : ''
const LOGO = '<img class="logotipo" src="logotipo.webp" alt="WodZone CrossFit">'

/** a = null dibuja la tarjeta en blanco, sin nombre ni numero. */
export function frente(a) {
  return `<div class="grabado"><img src="grabado.webp" alt=""><i class="brasa" style="left:40.1%"></i><i class="brasa" style="left:59.7%"></i>${VAPOR}</div>${LOGO}
${a ? `<p class="numero ${a.codigo.startsWith('WZ') ? 'chica' : ''}">${x(numero(a.codigo))}</p><h1 class="nombre ${letra(a.nombre)}">${x(a.nombre)}</h1>${a.dia_pago ? `<p class="pago">Pago <b>día ${x(a.dia_pago)}</b></p>` : ''}` : ''}<div class="brillo"></div>`
}
export const muestra = (a) => `<div class="tarjeta fija" ${a ? '' : 'aria-hidden="true"'}><div class="plastico"><div class="cara frente">${frente(a).replace('<h1', '<p').replace('</h1>', '</p>')}</div></div></div>`

export function tarjeta(a, volteada) {
  const datos = [['Tu pago', a.dia_pago && `Día ${a.dia_pago}`], ['Tu clase', a.clase], ['En una emergencia', a.contacto_tel]].filter(([, v]) => v)
  return `<section class="tarjeta ${volteada ? 'volteada' : ''}" data-h="voltear"><div class="plastico">
<div class="cara frente" ${volteada ? 'inert' : ''}>${frente(a)}</div>
<div class="cara reverso" ${volteada ? '' : 'inert'}><div class="banda"></div><div class="firma"><b>${x(a.nombre)}</b><span>${x(numero(a.codigo).replace('No. ', ''))}</span></div>
<div class="datos">${datos.length ? datos.map(([t, v]) => `<p>${t}<b>${x(v)}</b></p>`).join('') : '<p>Agrega en Perfil tu día de pago, tu clase y tu contacto de emergencia.</p>'}</div>${LOGO}<div class="brillo"></div></div>
</div></section>`
}

/** Al pasar el dedo la tarjeta se inclina y el brillo corre, como al moverla en la mano. */
export function inclinar(vista) {
  let c = null, x0 = 0, movio = false
  const suelta = () => { if (c) { c.classList.remove('agarrada'); c.style.cssText = ''; c = null } }
  vista.addEventListener('pointerdown', (e) => { c = e.target.closest('.tarjeta:not(.fija)'); x0 = e.clientX; movio = false })
  vista.addEventListener('pointermove', (e) => {
    const t = c || (e.pointerType === 'mouse' && e.target.closest('.tarjeta:not(.fija)'))
    if (!t) return
    if (Math.abs(e.clientX - x0) > 12) movio = !!c
    const r = t.getBoundingClientRect(), h = Math.max(-1, Math.min(1, (e.clientX - r.left) / r.width * 2 - 1)), v = Math.max(-1, Math.min(1, (e.clientY - r.top) / r.height * 2 - 1))
    t.classList.add('agarrada')
    t.style.cssText = `--ry:${h * 13}deg;--rx:${v * -9}deg;--luz:${50 - h * 55}%`
  })
  for (const n of ['pointerup', 'pointercancel']) document.addEventListener(n, suelta)
  vista.addEventListener('pointerout', (e) => { const t = e.target.closest?.('.tarjeta:not(.fija)'); if (!c && t && !t.contains(e.relatedTarget)) { t.classList.remove('agarrada'); t.style.cssText = '' } })
  // Si la estaba moviendo no se voltea al soltarla
  vista.addEventListener('click', (e) => { if (movio) { movio = false; e.stopPropagation() } }, true)
}
