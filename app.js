import { escanear } from './camara.js'
import { aLibras, enUnidad, fecha, GRUPOS, hoy, leerCodigo, mejor, reloj, TIPO, valor, x } from './piezas.js'
import * as D from './datos.js'
import { inclinar, muestra, qr, tarjeta } from './tarjeta.js'

const $ = (i) => document.getElementById(i)
const vista = $('vista'), menu = $('menu'), hoja = $('hoja')
const MUESTRA = !!window.MUESTRA
let ir = 'tarjeta', volteada = false, error = '', abierto = null, conocido = '', mandado = ''
// Con su liga personal crea su cuenta; sin ella, entra a la que ya tiene
let entrada = D.alta || !D.hayNube ? 'nueva' : 'vieja'

let apagar
function avisar(t) {
  $('aviso').textContent = t
  $('aviso').hidden = false
  clearTimeout(apagar)
  apagar = setTimeout(() => { $('aviso').hidden = true }, 3500)
}
const falla = () => error ? `<p class="mal" role="alert">${x(error)}</p>` : ''

// ---------------------------------------------------------------- entrada
const portada = () => `<div class="campo portada">${muestra(entrada === 'nueva' ? D.alta : null)}</div>`
const CORREO = '<label>Correo<input id="correo" type="email" autocomplete="email" autocapitalize="none" required></label>'
const clave = (t, a) => `<label>${t}<input id="clave" type="password" autocomplete="${a}" minlength="8" required></label>`
const NOMBRE = '<label>Nombre<input id="nombre" autocomplete="name" maxlength="40" required></label><button type="button" class="claro" data-h="escanear">Escanear mi QR</button><label>Número de atleta<small>Se llena al escanear, o escríbelo: viene debajo de tu QR</small><input id="codigo" autocomplete="off" autocapitalize="characters" required></label>'
const quienEs = () => D.alta ? `<div class="soy"><span>Pon tu correo y una contraseña para guardarla.</span><button type="button" class="chico" data-h="noSoyYo">No soy yo</button></div>` : NOMBRE
const ENTRADAS = {
  nueva: () => `<h1>${D.alta ? 'Tu tarjeta está lista' : 'Tu tarjeta y tus marcas'}</h1><form data-f="nueva">${quienEs()}${D.hayNube ? CORREO + clave('Crea una contraseña', 'new-password') : ''}${falla()}<button class="rojo">${D.hayNube ? 'Crear mi cuenta' : 'Crear mi tarjeta'}</button></form>${D.hayNube ? '<div class="centro"><button class="chico" data-h="entrada" data-k="vieja">Ya tengo cuenta</button></div>' : ''}`,
  vieja: () => `<h1>${conocido ? `Hola, ${x(conocido)}` : 'Entra a tu cuenta'}</h1>${conocido ? '<p class="gris" style="margin-top:6px">Ya tienes cuenta. Entra y ahí sigue tu tarjeta.</p>' : ''}<form data-f="vieja">${CORREO}${clave('Contraseña', 'current-password')}${falla()}<button class="rojo">Entrar</button></form><div class="centro"><button class="chico" data-h="entrada" data-k="nueva">Crear cuenta</button><button class="chico" data-h="entrada" data-k="olvido">Olvidé mi contraseña</button></div>`,
  olvido: () => `<h1>Olvidé mi contraseña</h1>${D.hayCorreo && !mandado
    ? `<p class="gris" style="margin-top:6px">Te mandamos un código a tu correo para poner una nueva.</p><form data-f="codigo">${CORREO}${falla()}<button class="rojo">Mandarme el código</button></form><div class="centro"><button class="chico" data-h="tengoCodigo">Ya tengo un código</button><button class="chico" data-h="entrada" data-k="vieja">Volver</button></div>`
    : `<p class="gris" style="margin-top:6px">${mandado && mandado !== true ? `Si ${x(mandado)} tiene cuenta, el código llega en un minuto. Revisa también en spam.` : 'Pídele a tu coach tu código de 6 números. Sirve por un día.'}</p><form data-f="olvido">${CORREO}<label>Código<input id="numeros" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required></label>${clave('Contraseña nueva', 'new-password')}${falla()}<button class="rojo">Cambiar contraseña</button></form><div class="centro">${D.hayCorreo ? '<button class="chico" data-h="otroCodigo">Mandar otro código</button>' : ''}<button class="chico" data-h="entrada" data-k="vieja">Volver</button></div>`}`,
}

// --------------------------------------------------------------- pantallas
const MENU = {
  tarjeta: ['Tarjeta', '<rect x="2" y="5" width="20" height="14" rx="2.500"/><path d="M2 9.500h20M6 15h4"/>'],
  marcas: ['Marcas', '<path d="M2 12h20M6 7v10M18 7v10M3.500 9.500v5M20.500 9.500v5"/>'],
  perfil: ['Perfil', '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.500 3.500-7 8-7s8 2.500 8 7"/>'],
}
const PANTALLA = {
  tarjeta: (a) => `<div class="campo mesa">${tarjeta(a, volteada)}</div>
<section class="pase"><button class="qr" data-h="grande" aria-label="Ver mi QR en grande">${qr(a.codigo)}</button><p class="codigo">${x(a.codigo)}</p></section><div class="centro"><button class="chico" data-h="voltear">Voltear tarjeta</button><button class="chico" data-h="grande">QR en grande</button></div>`,
  marcas(a) {
    const de = new Map()
    for (const m of D.datos().marcas) de.set(m.movimiento, [...(de.get(m.movimiento) || []), m])
    const v = (r) => { const [n, u] = valor(r, a.unidad); return `${n}<i>${u}</i>` }
    const ultima = [...de.values()].map(mejor).sort((p, q) => p.fecha < q.fecha ? 1 : -1)[0]
    const lista = GRUPOS.map(([g, , l]) => [g, l.filter((m) => de.has(m)), l.filter((m) => !de.has(m))])
    return `<div class="campo marcas"><div class="cabeza"><h1 class="titulo">Mis marcas</h1><div class="unidad" role="group" aria-label="Unidad">${['lb', 'kg'].map((u) => `<button data-h="unidad" data-u="${u}" aria-pressed="${a.unidad === u}">${u}</button>`).join('')}</div></div>
${ultima ? `<button class="ultima" data-h="abrir" data-m="${ultima.movimiento}"><span>${ultima.movimiento}<small>Tu marca más reciente</small></span><b>${v(ultima)}</b></button>` : '<p style="margin-top:12px;font-size:21px">Anota lo que levantas y aquí te salen tus porcentajes para el WOD.</p>'}</div>
${lista.filter(([, si]) => si.length).map(([g, si]) => `<h2 class="grupo">${g}</h2>${si.map((m) => {
    const l = de.get(m), r = mejor(l)
    return `<button class="marca" data-h="abrir" data-m="${m}"><span>${m}<small>${fecha(r.fecha)}${subio(l, r, a.unidad)}</small></span><b>${v(r)}</b></button>`
  }).join('')}`).join('')}
${ultima && lista.some(([, , no]) => no.length) ? '<h2 class="grupo otra">Agrega otra marca</h2>' : ''}${lista.filter(([, , no]) => no.length).map(([g, , no]) => `${ultima ? `<h3 class="tipo">${g}</h3>` : `<h2 class="grupo">${g}</h2>`}<div class="faltan">${no.map((m) => `<button data-h="abrir" data-m="${m}">${m}</button>`).join('')}</div>`).join('')}`
  },
  perfil(a) {
    const r = (t, v) => `<div class="renglon"><span class="gris">${t}</span>${v ? `<b>${x(v)}</b>` : '<button class="chico" data-h="editar">Agregar</button>'}</div>`
    return `<div class="campo yo"><h1 class="titulo">${x(a.nombre)}</h1><p style="font-size:21px">${x(a.codigo)}</p></div>
<h2 class="grupo">En el box</h2>${r('Día de pago', a.dia_pago && `Día ${a.dia_pago}`)}${r('Clase', a.clase)}${r('Talla de playera', a.talla)}
<h2 class="grupo">Tus datos</h2>${a.correo ? r('Correo', a.correo) : ''}${r('Cumpleaños', a.cumple && fecha(a.cumple))}${r('En una emergencia', [a.contacto_nombre, a.contacto_tel].filter(Boolean).join(', '))}
<button class="rojo" data-h="editar">Editar mis datos</button>
<p class="gris" style="margin-top:18px;font-size:17px">${D.hayNube ? 'Tus datos se guardan en tu cuenta. Solo tú los ves en esta página, y el box puede consultarlos.' : 'Tus datos están guardados solo en este celular.'}</p>
<div class="centro"><button class="chico" data-h="preguntarSalir">${D.hayNube ? 'Cerrar sesión' : 'Borrar de este celular'}</button></div>`
  },
}
/** Cuanto mejoro contra su marca anterior mas alta. */
function subio(l, r, u) {
  const antes = mejor(l.filter((m) => m !== r && m.fecha <= r.fecha))
  if (!antes || antes.valor === r.valor) return ''
  const t = TIPO[r.movimiento], d = Math.abs(r.valor - antes.valor)
  return `, <span class="sube" style="font-size:inherit">${t === 'tiempo' ? `${reloj(d)} menos` : t === 'peso' ? `subiste ${enUnidad(d, u)} ${u}` : `${d} más`}</span>`
}
function pinta() {
  const { perfil } = D.datos()
  menu.hidden = !perfil
  vista.className = menu.hidden ? 'sola' : ''
  if (menu.hidden) {
    vista.innerHTML = `${portada()}<section class="entrar">${ENTRADAS[entrada]()}</section>`
    return
  }
  // La tarjeta sigue abriendo aunque la sesion se haya cerrado; solo pide la contrasena para seguir guardando
  const cerrada = D.datos().sesion?.vencida ? '<button class="muestra" data-h="entrarOtra">Tu sesión se cerró. Toca aquí para seguir guardando.</button>' : ''
  vista.innerHTML = PANTALLA[ir](perfil) + (MUESTRA ? '<p class="gris" style="text-align:center;font-size:16px">Atleta inventada</p>' : '')
  if (cerrada) vista.querySelector('.campo').insertAdjacentHTML('afterbegin', cerrada)
  menu.innerHTML = Object.entries(MENU).map(([k, [t, d]]) => `<button data-h="ir" data-k="${k}" ${ir === k ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>${t}</button>`).join('')
}

// ------------------------------------------------------------------ hojas
const cerrar = (t) => `<div class="cabeza"><h2>${t}</h2><button type="button" data-h="cerrar">Cerrar</button></div>`
/** Como ha ido subiendo: una linea con todas sus marcas. */
function linea(l) {
  if (l.length < 2) return ''
  const v = l.map((m) => m.valor), a = Math.min(...v), b = Math.max(...v), n = l.length - 1
  const p = v.map((y, i) => [8 + i / n * 304, 76 - (b > a ? (y - a) / (b - a) : .5) * 62])
  return `<svg class="linea" viewBox="0 0 320 88" role="img" aria-label="Tu avance"><polyline points="${p.map((q) => q.join()).join(' ')}" fill="none" stroke="#E2231A" stroke-width="3.500" stroke-linejoin="round" stroke-linecap="round"/>${p.map(([c, d], i) => `<circle cx="${c}" cy="${d}" r="${i === n ? 7 : 4}" fill="${i === n ? '#0E0E10' : '#E2231A'}"/>`).join('')}</svg>`
}
function hojaMarca(m) {
  abierto = m
  const u = D.datos().perfil.unidad, l = D.datos().marcas.filter((k) => k.movimiento === m).sort((a, b) => a.fecha < b.fecha ? -1 : 1), r = mejor(l), t = TIPO[m]
  const [v, uu] = r ? valor(r, u) : []
  hoja.innerHTML = `${cerrar(m)}${r ? `<p class="record">${v}<i>${uu}</i></p>` : `<p class="gris">${t === 'peso' ? 'Anota lo más que has levantado en 1 repetición.' : t === 'tiempo' ? 'Anota tu mejor tiempo.' : 'Anota lo más que has hecho seguidas.'}</p>`}
${r && t === 'peso' ? `<div class="pct" aria-label="Tus porcentajes">${[50, 55, 60, 65, 70, 75, 80, 85, 90, 95].map((p) => `<div>${p}%<b>${enUnidad(r.valor * p / 100, u)}</b></div>`).join('')}</div>` : ''}${linea(l)}
<form data-f="marca">${t === 'tiempo' ? '<div class="dos"><label>Minutos<input id="min" type="number" inputmode="numeric" min="0" max="599" required></label><label>Segundos<input id="seg" type="number" inputmode="numeric" min="0" max="59" value="0" required></label></div>' : ''}<div class="${t === 'tiempo' ? '' : 'dos'}">${t === 'tiempo' ? '' : `<label>${t === 'peso' ? `Peso en ${u}` : 'Repeticiones'}<input id="valor" type="number" inputmode="${t === 'peso' ? 'decimal' : 'numeric'}" step="${t === 'peso' ? '.5' : '1'}" min="1" max="9999" required></label>`}<label>Fecha<input id="dia" type="date" value="${hoy()}" max="${hoy()}" required></label></div>${falla()}<button class="rojo">Guardar marca</button></form>
${l.length ? `<h3 class="grupo">Historial</h3>${[...l].reverse().map((k) => `<div class="renglon"><span>${fecha(k.fecha)}</span><span><b>${valor(k, u).join(' ')}</b><button class="chico" style="padding-right:0" data-h="quitar" data-id="${k.id}" aria-label="Borrar la marca del ${fecha(k.fecha)}">Borrar</button></span></div>`).join('')}` : ''}`
  if (!hoja.open) hoja.showModal()
}
function hojaOtra() {
  hoja.innerHTML = `${cerrar('Entra otra vez')}<form data-f="otra"><p class="gris">${x(D.datos().sesion.correo)}</p>${clave('Contraseña', 'current-password')}${falla()}<button class="rojo">Entrar</button></form>`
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
  nueva: async () => { const c = D.hayNube ? de('correo') : ''; await D.registrar({ ...quien(), correo: D.hayNube ? de('correo') : '', clave: D.hayNube ? $('clave').value : '' }); D.noSoyYo(); ir = 'tarjeta'; if (c) avisar(`Cuenta creada con ${c}.`) },
  vieja: async () => { await D.entrar({ correo: de('correo'), clave: $('clave').value }); D.noSoyYo(); ir = 'tarjeta' },
  codigo: async () => { const c = de('correo'); await D.pedirCodigo(c); mandado = c },
  olvido: async () => { await D.cambiarClave({ correo: de('correo'), numeros: de('numeros'), clave: $('clave').value }); D.noSoyYo(); entrada = 'vieja'; ir = 'tarjeta'; avisar('Contraseña cambiada.') },
  otra: async () => { await D.entrar({ correo: D.datos().sesion.correo, clave: $('clave').value }); hoja.close(); avisar('Listo, todo guardado.') },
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
  entrada: ({ k }) => { entrada = k; mandado = ''; pinta() },
  tengoCodigo: () => { mandado = true; pinta() },
  otroCodigo: () => { mandado = ''; pinta() },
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
  voltear() {
    volteada = !volteada
    const c = vista.querySelector('.tarjeta')
    c.classList.toggle('volteada', volteada)
    c.querySelector('.frente').inert = volteada
    c.querySelector('.reverso').inert = !volteada
  },
  grande() {
    hoja.innerHTML = `${cerrar(x(D.datos().perfil.nombre))}<div class="qr">${qr(D.datos().perfil.codigo)}</div><p class="codigo">${x(D.datos().perfil.codigo)}</p>`
    hoja.className = 'grande'
    hoja.addEventListener('close', () => { hoja.className = '' }, { once: true })
    hoja.showModal()
  },
  unidad: ({ u }) => { D.guardarPerfil({ unidad: u }); pinta() },
  abrir: ({ m }) => hojaMarca(m),
  quitar: ({ id }) => { D.quitarMarca(id); hojaMarca(abierto); pinta() },
  editar: hojaPerfil,
  entrarOtra: () => hojaOtra(),
  cerrar: () => hoja.close(),
  preguntarSalir() {
    const pierde = !D.hayNube || D.datos().pendientes.length
    hoja.innerHTML = `${cerrar(D.hayNube ? '¿Cerrar sesión?' : '¿Borrar todo?')}<p style="margin-top:8px">${!D.hayNube ? 'Se borran tu tarjeta y tus marcas de este celular. No se pueden recuperar.' : pierde ? 'Tienes cambios que aún no se suben. Conéctate a internet antes de salir o se pierden.' : 'Tu tarjeta y tus marcas siguen en tu cuenta.'}</p><button class="rojo" data-h="salir">${D.hayNube ? 'Cerrar sesión' : 'Sí, borrar'}</button>`
    hoja.showModal()
  },
  salir() { D.salir(); entrada = D.hayNube ? 'vieja' : 'nueva'; if (hoja.open) hoja.close(); pinta() },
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
  else if (f.dataset.f === 'otra' && error) hojaOtra()
  else pinta()
  if (f.dataset.f === 'codigo' && !error) $('correo').value = mandado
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
// Cuando llega una version nueva se aplica en ese momento, si no esta escribiendo algo
if (!MUESTRA && navigator.serviceWorker) {
  const habia = !!navigator.serviceWorker.controller
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (habia && !hoja.open && ![...document.querySelectorAll('main input')].some((i) => i.value)) location.reload() })
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((r) => r.update()).catch(() => {})
  navigator.serviceWorker.ready.then((r) => r.active.postMessage('completa')).catch(() => {})
}
inclinar(vista)
pinta()
poner()
D.yaTiene().then((si) => { if (si && entrada === 'nueva' && !D.datos().sesion) { conocido = D.alta.nombre.split(' ')[0]; entrada = 'vieja'; pinta() } })
