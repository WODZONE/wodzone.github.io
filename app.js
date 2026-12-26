import { escanear } from './camara.js'
import { aLibras, enUnidad, fecha, GRUPOS, hoy, leerCodigo, mejor, reloj, TIPO, valor, x } from './piezas.js'
import * as D from './datos.js'
import { GARRAS, tarjeta } from './tarjeta.js'

const $ = (i) => document.getElementById(i)
const vista = $('vista'), menu = $('menu'), hoja = $('hoja')
const IPHONE = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const APP = navigator.standalone === true || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches
const MUESTRA = !!window.MUESTRA
let ir = 'tarjeta', volteada = false, error = '', abierto = null, seguirAqui = MUESTRA
let entrada = D.deCorreo() ? 'clave' : 'nueva'

let apagar
function avisar(t) {
  $('aviso').textContent = t
  $('aviso').hidden = false
  clearTimeout(apagar)
  apagar = setTimeout(() => { $('aviso').hidden = true }, 3500)
}
const falla = () => error ? `<p class="mal" role="alert">${x(error)}</p>` : ''

// ---------------------------------------------------------------- entrada
const portada = () => `<div class="portada">${GARRAS}<img src="toro.png" alt="WodZone CrossFit"></div>`
const CORREO = '<label>Correo<input id="correo" type="email" autocomplete="email" autocapitalize="none" required></label>'
const clave = (t, a) => `<label>${t}<input id="clave" type="password" autocomplete="${a}" minlength="8" required></label>`
const NOMBRE = '<label>Nombre<input id="nombre" autocomplete="name" maxlength="40" required></label><button type="button" class="claro" data-h="escanear">Escanear mi QR</button><label>Número de atleta<small>Se llena al escanear, o escríbelo: viene debajo de tu QR</small><input id="codigo" autocomplete="off" autocapitalize="characters" required></label>'
const quienEs = () => D.alta ? `<div class="soy"><div><b>${x(D.alta.nombre)}</b><span>${x(D.alta.codigo)}</span></div><button type="button" class="chico" data-h="noSoyYo">No soy yo</button></div>` : NOMBRE
const ENTRADAS = {
  nueva: () => `<h1>${D.alta ? 'Tu tarjeta está lista' : 'Tu tarjeta y tus marcas'}</h1><form data-f="nueva">${quienEs()}${D.hayNube ? CORREO + clave('Crea una contraseña', 'new-password') : ''}${falla()}<button class="rojo">Crear mi tarjeta</button></form>${D.hayNube ? '<div class="centro"><button class="chico" data-h="entrada" data-k="vieja">Ya tengo cuenta</button></div>' : ''}`,
  vieja: () => `<h1>Entra a tu cuenta</h1><form data-f="vieja">${CORREO}${clave('Contraseña', 'current-password')}${falla()}<button class="rojo">Entrar</button></form><div class="centro"><button class="chico" data-h="entrada" data-k="nueva">Crear cuenta</button><button class="chico" data-h="entrada" data-k="olvido">Olvidé mi contraseña</button></div>`,
  olvido: () => `<h1>Cambia tu contraseña</h1><p class="gris" style="margin-top:6px">Te mandamos una liga a tu correo.</p><form data-f="olvido">${CORREO}${falla()}<button class="rojo">Mandar liga</button></form><div class="centro"><button class="chico" data-h="entrada" data-k="vieja">Volver</button></div>`,
  clave: () => `<h1>Escribe tu contraseña nueva</h1><form data-f="clave">${clave('Contraseña nueva', 'new-password')}${falla()}<button class="rojo">Guardar contraseña</button></form>`,
  completa: () => `<h1>Falta tu número</h1><form data-f="completa">${quienEs()}${falla()}<button class="rojo">Guardar</button></form><div class="centro"><button class="chico" data-h="salir">Usar otra cuenta</button></div>`,
}

// En iPhone la tarjeta del inicio no comparte datos con Safari: por eso se guarda antes de registrarse
const DIBUJO = {
  mas: '<circle cx="5" cy="12" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="19" cy="12" r="1.9"/>',
  compartir: '<path d="M12 15V3M8 6.500 12 2.700l4 3.800M8.500 9.500H6v11.800h12V9.500h-2.500"/>',
  agregar: '<rect x="3.500" y="3.500" width="17" height="17" rx="4.500"/><path d="M12 8v8M8 12h8"/>',
}
function guia() {
  const safari = !/CriOS|FxiOS|EdgiOS|GSA|Instagram|FBAN|FBAV/.test(navigator.userAgent)
  const nuevo = safari && +(navigator.userAgent.match(/Version\/(\d+)/)?.[1] || 0) >= 26
  const fila = (k, t, nota) => `<li><span class="tecla">${k === 'toro' ? '<img src="icono-180.png" alt="">' : `<svg viewBox="0 0 24 24" class="${k}" aria-hidden="true">${DIBUJO[k]}</svg>`}</span><div><b>${t}</b>${nota ? `<p>${nota}</p>` : ''}</div></li>`
  return `<section class="guia"><img class="mini" src="toro.png" alt="WodZone CrossFit"><h1>Guárdala en tu inicio</h1><p>Una sola vez. Después la abres con un toque.</p>
<ol>${nuevo ? fila('mas', 'Toca los tres puntos', 'Están abajo, a la derecha.') : ''}${fila('compartir', 'Toca Compartir', safari ? (nuevo ? '' : 'Está abajo, en medio.') : 'Si no lo ves, abre esta página en Safari.')}${fila('agregar', 'Toca Agregar a Inicio', 'Baja en la lista. Si no está, toca Ver más.')}${fila('toro', 'Toca Agregar y abre el toro', 'Ahí creas tu tarjeta.')}</ol>
<nav><button class="chico" data-h="aqui">Seguir aquí en Safari</button></nav></section>${safari ? `<div class="senal ${nuevo ? 'esquina' : ''}" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 3v17M5 13.500 12 20.500l7-7"/></svg></div>` : ''}`
}

// --------------------------------------------------------------- pantallas
const MENU = {
  tarjeta: ['Tarjeta', '<rect x="5" y="2.500" width="14" height="19" rx="2.500"/><path d="M10 5.500h4M9 11h6v6H9z"/>'],
  marcas: ['Marcas', '<path d="M2 12h20M6 7v10M18 7v10M3.500 9.500v5M20.500 9.500v5"/>'],
  perfil: ['Perfil', '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.500 3.500-7 8-7s8 2.500 8 7"/>'],
}
const PANTALLA = {
  tarjeta: (a) => `${tarjeta(a, volteada)}<div class="centro"><button class="chico" data-h="voltear">${volteada ? 'Ver mi QR' : 'Voltear tarjeta'}</button></div>`,
  marcas(a) {
    const de = Map.groupBy ? Map.groupBy(D.datos().marcas, (m) => m.movimiento) : D.datos().marcas.reduce((g, m) => g.set(m.movimiento, [...(g.get(m.movimiento) || []), m]), new Map())
    return `<div class="cabeza"><h1 class="titulo">Mis marcas</h1><div class="unidad" role="group" aria-label="Unidad">${['lb', 'kg'].map((u) => `<button data-h="unidad" data-u="${u}" aria-pressed="${a.unidad === u}">${u}</button>`).join('')}</div></div>
${GRUPOS.map(([g, , l]) => `<h2 class="grupo">${g}</h2>${[...l].sort((p, q) => de.has(q) - de.has(p)).map((m) => {
    const r = mejor(de.get(m) || [])
    if (!r) return `<button class="marca" data-h="abrir" data-m="${m}"><span>${m}</span><em class="falta" style="font-style:normal">Agregar</em></button>`
    const [v, u] = valor(r, a.unidad)
    return `<button class="marca" data-h="abrir" data-m="${m}"><span>${m}<small>${fecha(r.fecha)}</small></span><b>${v} <i>${u}</i></b></button>`
  }).join('')}`).join('')}`
  },
  perfil(a) {
    const r = (t, v) => `<div class="renglon"><span class="gris">${t}</span><b>${v ? x(v) : '<span class="gris">Sin anotar</span>'}</b></div>`
    return `<h1 class="titulo">${x(a.nombre)}</h1><div style="margin-top:10px">${r('Número', a.codigo)}${r('Día de pago', a.dia_pago && `Día ${a.dia_pago}`)}${r('Clase', a.clase)}${r('Cumpleaños', a.cumple && fecha(a.cumple))}${r('Talla de playera', a.talla)}${r('Contacto de emergencia', [a.contacto_nombre, a.contacto_tel].filter(Boolean).join(', '))}</div>
<button class="rojo" data-h="editar">Editar mis datos</button>
<p class="gris" style="margin-top:18px;font-size:17px">${D.hayNube ? 'Tus datos se guardan en tu cuenta. Solo tú los ves en esta página, y el box puede consultarlos.' : 'Tus datos están guardados solo en este celular.'}</p>
<div class="centro"><button class="chico" data-h="preguntarSalir">${D.hayNube ? 'Cerrar sesión' : 'Borrar de este celular'}</button></div>`
  },
}
function pinta() {
  const { perfil, sesion } = D.datos()
  menu.hidden = !perfil || entrada === 'clave'
  vista.className = menu.hidden ? 'sola' : ''
  const nota = MUESTRA ? '<p class="muestra">Vista de muestra, con una atleta inventada.</p>' : ''
  if (menu.hidden) {
    if (!sesion && IPHONE && !APP && !seguirAqui) { vista.innerHTML = guia(); return }
    vista.innerHTML = `${portada()}<section class="entrar">${ENTRADAS[sesion && entrada !== 'clave' ? 'completa' : entrada]()}</section>`
    return
  }
  vista.innerHTML = ir === 'tarjeta' ? PANTALLA.tarjeta(perfil) + (MUESTRA ? '<p class="gris" style="text-align:center;font-size:16px">Atleta inventada</p>' : '') : nota + PANTALLA[ir](perfil)
  menu.innerHTML = Object.entries(MENU).map(([k, [t, d]]) => `<button data-h="ir" data-k="${k}" ${ir === k ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>${t}</button>`).join('')
}

// ------------------------------------------------------------------ hojas
const cerrar = (t) => `<div class="cabeza"><h2>${t}</h2><button type="button" data-h="cerrar">Cerrar</button></div>`
/** Como ha ido subiendo: una linea con todas sus marcas. */
function linea(l) {
  if (l.length < 2) return ''
  const v = l.map((m) => m.valor), a = Math.min(...v), b = Math.max(...v), n = l.length - 1
  const p = v.map((y, i) => [8 + i / n * 304, 76 - (b > a ? (y - a) / (b - a) : .5) * 62])
  return `<svg class="linea" viewBox="0 0 320 88" role="img" aria-label="Tu avance"><polyline points="${p.map((q) => q.join()).join(' ')}" fill="none" stroke="#E2231A" stroke-width="3.500" stroke-linejoin="round" stroke-linecap="round"/>${p.map(([c, d], i) => `<circle cx="${c}" cy="${d}" r="${i === n ? 6 : 4}" fill="${i === n ? '#fff' : '#E2231A'}"/>`).join('')}</svg>`
}
function hojaMarca(m) {
  abierto = m
  const u = D.datos().perfil.unidad, l = D.datos().marcas.filter((k) => k.movimiento === m).sort((a, b) => a.fecha < b.fecha ? -1 : 1), r = mejor(l), t = TIPO[m]
  const [v, uu] = r ? valor(r, u) : []
  hoja.innerHTML = `${cerrar(m)}${r ? `<p class="record">${v} <i>${uu}</i></p>` : `<p class="gris">${t === 'peso' ? 'Anota lo más que has levantado en 1 repetición.' : t === 'tiempo' ? 'Anota tu mejor tiempo.' : 'Anota lo más que has hecho seguidas.'}</p>`}
${r && t === 'peso' ? `<div class="pct" aria-label="Tus porcentajes">${[50, 55, 60, 65, 70, 75, 80, 85, 90, 95].map((p) => `<div>${p}%<b>${enUnidad(r.valor * p / 100, u)}</b></div>`).join('')}</div>` : ''}${linea(l)}
<form data-f="marca">${t === 'tiempo' ? '<div class="dos"><label>Minutos<input id="min" type="number" inputmode="numeric" min="0" max="599" required></label><label>Segundos<input id="seg" type="number" inputmode="numeric" min="0" max="59" value="0" required></label></div>' : ''}<div class="${t === 'tiempo' ? '' : 'dos'}">${t === 'tiempo' ? '' : `<label>${t === 'peso' ? `Peso en ${u}` : 'Repeticiones'}<input id="valor" type="number" inputmode="${t === 'peso' ? 'decimal' : 'numeric'}" step="${t === 'peso' ? '.5' : '1'}" min="1" max="9999" required></label>`}<label>Fecha<input id="dia" type="date" value="${hoy()}" max="${hoy()}" required></label></div>${falla()}<button class="rojo">Guardar marca</button></form>
${l.length ? `<h3 class="grupo">Historial</h3>${[...l].reverse().map((k) => `<div class="renglon"><span>${fecha(k.fecha)}</span><span><b>${valor(k, u).join(' ')}</b><button class="chico" style="padding-right:0" data-h="quitar" data-id="${k.id}" aria-label="Borrar la marca del ${fecha(k.fecha)}">Borrar</button></span></div>`).join('')}` : ''}`
  if (!hoja.open) hoja.showModal()
}
function hojaPerfil() {
  const a = D.datos().perfil, c = (id, t, extra = '') => `<label>${t}<input id="${id}" value="${x(a[id])}" ${extra}></label>`
  const elige = (id, t, l) => `<label>${t}<select id="${id}"><option value="">Elige</option>${l.map((o) => `<option ${a[id] === o ? 'selected' : ''}>${o}</option>`).join('')}</select></label>`
  hoja.innerHTML = `${cerrar('Mis datos')}<form data-f="perfil">${c('nombre', 'Nombre', 'maxlength="40" required')}<div class="dos">${c('dia_pago', 'Día de pago', 'type="number" inputmode="numeric" min="1" max="31"')}${elige('clase', 'Clase', ['7 am', '8 am', '9 am', '5 pm', '6 pm', '7 pm', '8 pm'])}</div><div class="dos">${c('cumple', 'Cumpleaños', `type="date" max="${hoy()}"`)}${elige('talla', 'Talla de playera', ['XS', 'S', 'M', 'L', 'XL', 'XXL'])}</div>${c('contacto_nombre', 'En una emergencia, llamar a', 'maxlength="40"')}${c('contacto_tel', 'Su teléfono', 'type="tel" maxlength="20"')}<button class="rojo">Guardar mis datos</button></form>`
  hoja.showModal()
}

// --------------------------------------------------------------- acciones
const de = (i) => $(i).value.trim()
const quien = () => D.alta || { nombre: de('nombre'), codigo: de('codigo') }
const FORMA = {
  nueva: async () => { await D.registrar({ ...quien(), correo: D.hayNube ? de('correo') : '', clave: D.hayNube ? $('clave').value : '' }); ir = 'tarjeta' },
  completa: async () => { await D.completar(quien()); ir = 'tarjeta' },
  vieja: async () => { await D.entrar({ correo: de('correo'), clave: $('clave').value }); ir = 'tarjeta' },
  olvido: async () => { await D.olvide(de('correo')); entrada = 'vieja'; avisar('Revisa tu correo y abre la liga.') },
  clave: async () => { await D.cambiarClave($('clave').value); entrada = 'vieja'; avisar('Contraseña cambiada.') },
  marca() {
    const t = TIPO[abierto], n = t === 'tiempo' ? +de('min') * 60 + +de('seg') : t === 'peso' ? aLibras(+de('valor'), D.datos().perfil.unidad) : +de('valor')
    if (!(n > 0)) throw Error('Escribe tu marca.')
    const antes = mejor(D.datos().marcas.filter((m) => m.movimiento === abierto))
    D.agregarMarca(abierto, n, de('dia'))
    hoja.close()
    const record = antes && (t === 'tiempo' ? n < antes.valor : n > antes.valor)
    avisar(record ? `¡Nuevo récord en ${abierto}!` : `Marca guardada en ${abierto}.`)
  },
  perfil() {
    const d = Object.fromEntries(['nombre', 'clase', 'cumple', 'talla', 'contacto_nombre', 'contacto_tel'].map((k) => [k, de(k) || null]))
    D.guardarPerfil({ ...d, dia_pago: +de('dia_pago') || null })
    hoja.close()
    avisar('Datos guardados.')
  },
}
const HACER = {
  ir: ({ k }) => { ir = k; volteada = false; pinta(); scrollTo(0, 0) },
  entrada: ({ k }) => { entrada = k; pinta() },
  async escanear() {
    hoja.innerHTML = `${cerrar('Escanea tu QR')}<p class="gris">Apunta la cámara al QR que usas en el box.</p><div class="mira"><video playsinline muted></video></div><p id="mal" class="mal" role="alert"></p>`
    hoja.showModal()
    let apagar
    hoja.addEventListener('close', () => { apagar?.(); hoja.innerHTML = '' }, { once: true })
    try {
      apagar = await escanear(hoja.querySelector('video'), (t) => {
        try { $('codigo').value = leerCodigo(t) } catch { $('mal').textContent = 'Ese no es el QR del box. Prueba con el tuyo.'; return }
        hoja.close()
        avisar(`Listo, eres ${$('codigo').value}.`)
      })
      if (!hoja.open) apagar()
    } catch (e) { if ($('mal')) { $('mal').textContent = e.message; hoja.querySelector('.mira').remove() } }
  },
  noSoyYo() { D.noSoyYo(); pinta() },
  aqui: () => { seguirAqui = true; pinta() },
  voltear() {
    volteada = !volteada
    const c = vista.querySelector('.tarjeta')
    c.classList.toggle('volteada', volteada)
    c.querySelector('.frente').inert = volteada
    c.querySelector('.reverso').inert = !volteada
    vista.querySelector('.centro button').textContent = volteada ? 'Ver mi QR' : 'Voltear tarjeta'
  },
  unidad: ({ u }) => { D.guardarPerfil({ unidad: u }); pinta() },
  abrir: ({ m }) => hojaMarca(m),
  quitar: ({ id }) => { D.quitarMarca(id); hojaMarca(abierto); pinta() },
  editar: hojaPerfil,
  cerrar: () => hoja.close(),
  preguntarSalir() {
    const pierde = !D.hayNube || D.datos().pendientes.length
    hoja.innerHTML = `${cerrar(D.hayNube ? '¿Cerrar sesión?' : '¿Borrar todo?')}<p style="margin-top:8px">${!D.hayNube ? 'Se borran tu tarjeta y tus marcas de este celular. No se pueden recuperar.' : pierde ? 'Tienes cambios que aún no se suben. Conéctate a internet antes de salir o se pierden.' : 'Tu tarjeta y tus marcas siguen en tu cuenta.'}</p><button class="rojo" data-h="salir">${D.hayNube ? 'Cerrar sesión' : 'Sí, borrar'}</button>`
    hoja.showModal()
  },
  salir() { D.salir(); entrada = 'nueva'; if (hoja.open) hoja.close(); pinta() },
}
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-h]')
  if (b) { error = ''; HACER[b.dataset.h](b.dataset) } else if (ev.target === hoja) hoja.close()
})
document.addEventListener('submit', async (ev) => {
  ev.preventDefault()
  const f = ev.target, b = f.querySelector('.rojo'), escrito = [...f.elements].filter((e) => e.id).map((e) => [e.id, e.value])
  b.disabled = true
  error = ''
  try { await FORMA[f.dataset.f]() } catch (e) { error = e.message }
  b.disabled = false
  if (f.dataset.f === 'marca' && error) hojaMarca(abierto)
  else pinta()
  if (error) for (const [i, v] of escrito) if ($(i)) $(i).value = v
})

// ------------------------------------------------------------------ vida
const poner = async () => {
  if (document.hidden) { volteada = false; return }
  navigator.wakeLock?.request('screen').catch(() => {})
  if (await D.sincronizar() && !hoja.open) pinta()
}
document.addEventListener('visibilitychange', poner)
addEventListener('online', poner)
if (!MUESTRA) navigator.serviceWorker?.register('sw.js').catch(() => {})
pinta()
poner()
