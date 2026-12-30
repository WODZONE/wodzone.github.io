// Los datos del atleta viven en su celular y, si hay nube, tambien en su cuenta.
// Todo se guarda primero aqui: la tarjeta y las marcas abren sin esperar al internet.
import { NUBE } from './config.js'
import { leerCodigo } from './piezas.js'

export const hayNube = !!(NUBE.url && NUBE.llave)
const VACIO = { sesion: null, perfil: null, marcas: [], pendientes: [] }
let D = { ...VACIO }
try { D = { ...VACIO, ...JSON.parse(localStorage.getItem('wz-atleta') || '{}') } } catch { /* celular sin memoria */ }
export const datos = () => D
// Pide al celular que no borre estos datos para hacer espacio
if (D.perfil) navigator.storage?.persist?.().catch(() => {})
function guardar() { try { localStorage.setItem('wz-atleta', JSON.stringify(D)) } catch { /* se queda en pantalla */ } }

/** Nombre y numero de la liga personal: #alta=wod_zone101~Daniela%20R%C3%ADos */
export let alta = null
const liga = location.hash.match(/^#alta=([^~]+)~(.+)$/)
if (liga && !D.perfil) try { alta = { codigo: leerCodigo(decodeURIComponent(liga[1])), nombre: limpio(decodeURIComponent(liga[2])) } } catch { /* liga incompleta: se registra a mano */ }
// Se registro cuando aun no habia cuentas: su tarjeta y sus marcas pasan a la cuenta que cree
if (hayNube && D.perfil && !D.sesion) {
  alta = { codigo: D.perfil.codigo, nombre: D.perfil.nombre }
  D.perfil = null
  D.pendientes = D.marcas.map((d) => ({ que: 'marca', d }))
}
export const noSoyYo = () => { if (hayNube && !D.sesion) D = { ...VACIO }; alta = null; history.replaceState(null, '', location.pathname) }

// ------------------------------------------------------------------ nube
class SinRed extends Error {}
const DICE = {
  invalid_credentials: 'El correo o la contraseña no coinciden.', user_already_exists: 'Ese correo ya tiene cuenta. Toca «Ya tengo cuenta».',
  email_exists: 'Ese correo ya tiene cuenta. Toca «Ya tengo cuenta».', weak_password: 'Usa una contraseña de 8 letras o números, o más.',
  email_address_invalid: 'Revisa tu correo.', validation_failed: 'Revisa tu correo.', over_email_send_rate_limit: 'Se mandaron muchos correos. Intenta en una hora.',
  over_request_rate_limit: 'Muchos intentos seguidos. Espera unos minutos.', same_password: 'Esa es la contraseña que ya tenías.',
  23505: 'Ese número ya lo registró otra persona. Avísale a tu coach.',
}
async function pedir(ruta, { metodo = 'GET', cuerpo, llave, prefiere } = {}) {
  let r
  try {
    r = await fetch(NUBE.url + ruta, {
      method: metodo, body: cuerpo && JSON.stringify(cuerpo),
      headers: { apikey: NUBE.llave, 'Content-Type': 'application/json', ...(llave && { Authorization: `Bearer ${llave}` }), ...(prefiere && { Prefer: prefiere }) },
    })
  } catch { throw new SinRed('No hay internet. Intenta otra vez.') }
  const t = await r.text(), d = t ? JSON.parse(t) : null
  if (r.ok) return d
  if (r.status >= 500) throw new SinRed('El servicio no contesta. Intenta en unos minutos.')
  const e = Error(DICE[d?.error_code || d?.code] || 'No se pudo. Intenta otra vez.')
  e.estado = r.status
  throw e
}
const abrir = (s) => { D.sesion = { llave: s.access_token, renueva: s.refresh_token, vence: Date.now() + s.expires_in * 1000 - 60000, id: s.user.id, correo: s.user.email }; guardar() }
let renovando
async function llave() {
  if (Date.now() < D.sesion.vence) return D.sesion.llave
  renovando ||= pedir('/auth/v1/token?grant_type=refresh_token', { metodo: 'POST', cuerpo: { refresh_token: D.sesion.renueva } })
    .then(abrir).finally(() => { renovando = null })
  await renovando
  return D.sesion.llave
}
const tabla = async (ruta, o = {}) => pedir('/rest/v1/' + ruta, { ...o, llave: await llave() })

// ---------------------------------------------------------------- cuenta
/** El de la liga ya se habia registrado? Sin internet no se sabe: se queda en crear cuenta. */
export const yaTiene = async () => !!(hayNube && alta && !D.sesion && await pedir('/rest/v1/rpc/tiene_cuenta', { metodo: 'POST', cuerpo: { numero: alta.codigo } }).catch(() => false))
export async function registrar({ correo, clave, nombre, codigo }) {
  const p = { nombre: limpio(nombre), codigo: leerCodigo(codigo) }
  if (hayNube && !D.sesion) {
    const s = await pedir('/auth/v1/signup', { metodo: 'POST', cuerpo: { email: correo.trim(), password: clave } })
    if (!s.access_token) throw Error('Revisa tu correo y confirma tu cuenta. Luego toca «Ya tengo cuenta».')
    abrir(s)
  }
  await completar(p)
}
/** Nombre y numero. Aparte de la cuenta, por si el numero ya estaba tomado. */
export async function completar({ nombre, codigo }) {
  const p = { nombre: limpio(nombre), codigo: leerCodigo(codigo) }
  if (hayNube) [D.perfil] = await tabla('atletas', { metodo: 'POST', cuerpo: { id: D.sesion.id, ...p }, prefiere: 'return=representation' })
  else D.perfil = { unidad: 'lb', ...p }
  guardar()
  await sincronizar()
}
function limpio(nombre) {
  nombre = String(nombre).trim().replace(/\s+/g, ' ').slice(0, 40)
  if (!nombre) throw Error('Escribe tu nombre.')
  return nombre
}
export async function entrar({ correo, clave }) {
  abrir(await pedir('/auth/v1/token?grant_type=password', { metodo: 'POST', cuerpo: { email: correo.trim(), password: clave } }))
  if (D.pendientes.length) await sincronizar()
  await traer()
}
export const olvide = (correo) => pedir(`/auth/v1/recover?redirect_to=${encodeURIComponent(location.href.split(/[?#]/)[0])}`, { metodo: 'POST', cuerpo: { email: correo.trim() } })
/** La liga del correo para cambiar la contrasena regresa con la sesion despues del #. */
export function deCorreo() {
  const p = new URLSearchParams(location.hash.slice(1))
  if (!hayNube || p.get('type') !== 'recovery' || !p.get('access_token')) return false
  history.replaceState(null, '', location.pathname)
  const llaveNueva = p.get('access_token')
  D = { ...VACIO, sesion: { llave: llaveNueva, renueva: p.get('refresh_token'), vence: Date.now() + 3e6, id: JSON.parse(atob(llaveNueva.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub } }
  guardar()
  return true
}
export async function cambiarClave(clave) {
  await pedir('/auth/v1/user', { metodo: 'PUT', cuerpo: { password: clave }, llave: await llave() })
  await traer()
}
export function salir() { D = { ...VACIO }; guardar() }

// ----------------------------------------------------------------- datos
async function traer() {
  const [[perfil], marcas] = await Promise.all([tabla('atletas?select=*'), tabla('marcas?select=id,movimiento,valor,fecha&order=fecha')])
  if (D.pendientes.length) return                      // algo cambio mientras tanto: gana lo del celular
  D.perfil = perfil || null
  D.marcas = marcas.map((m) => ({ ...m, valor: +m.valor }))
  guardar()
}
let subiendo
/** Sube lo que se guardo sin internet, en orden, y baja lo nuevo. Regresa si cambio algo. */
export async function sincronizar() {
  if (!hayNube || !D.sesion || subiendo) return false
  subiendo = true
  const antes = JSON.stringify([D.perfil, D.marcas])
  try {
    while (D.pendientes.length) {
      const [p] = D.pendientes
      try {
        if (p.que === 'perfil') await tabla(`atletas?id=eq.${D.sesion.id}`, { metodo: 'PATCH', cuerpo: p.d })
        else if (p.que === 'marca') await tabla('marcas', { metodo: 'POST', cuerpo: p.d, prefiere: 'resolution=merge-duplicates' })
        else await tabla(`marcas?id=eq.${p.id}`, { metodo: 'DELETE' })
      } catch (e) {
        if (e instanceof SinRed || e.estado === 401) throw e
        console.warn('No se acepto', p, e)             // algo invalido no debe atorar lo demas
      }
      D.pendientes.shift()
      guardar()
    }
    await traer()
  } catch (e) {
    if (e.estado === 400 || e.estado === 401) { D.sesion.vencida = true; guardar() }
  } finally { subiendo = false }
  return JSON.stringify([D.perfil, D.marcas]) !== antes
}
function pendiente(p) { if (hayNube) D.pendientes.push(p); guardar(); sincronizar() }

export function guardarPerfil(d) { Object.assign(D.perfil, d); pendiente({ que: 'perfil', d }) }
export function agregarMarca(movimiento, valor, fecha) {
  const d = { id: crypto.randomUUID(), movimiento, valor: Math.round(valor * 100) / 100, fecha }
  D.marcas.push(d)
  pendiente({ que: 'marca', d })
}
export function quitarMarca(id) { D.marcas = D.marcas.filter((m) => m.id !== id); pendiente({ que: 'quitar', id }) }
