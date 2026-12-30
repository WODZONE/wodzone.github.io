// Los datos del atleta viven en su celular y, si hay nube, tambien en su cuenta.
// Todo se guarda primero aqui: la tarjeta y las marcas abren sin esperar al internet.
import { NUBE } from './config.js'
import { leerCodigo } from './piezas.js'

/** Hay programa de correo: el atleta pide su codigo solo. Si no, se lo da su coach. */
export const hayCorreo = !!NUBE.correo
export const hayNube = !!(NUBE.url && NUBE.auth)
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
  no_coincide: 'El correo o la contraseña no coinciden.', correo_usado: 'Ese correo ya tiene cuenta. Toca «Ya tengo cuenta».', correo_mal: 'Revisa tu correo.',
  numero_usado: 'Ese número ya tiene cuenta. Toca «Ya tengo cuenta» o avísale a tu coach.', clave_corta: 'Usa una contraseña de 8 letras o números, o más.',
  espera: 'Muchos intentos seguidos. Espera 15 minutos.', codigo_mal: 'El código no coincide. Pídele uno nuevo a tu coach.', codigo_gastado: 'Ese código ya no sirve. Pídele otro a tu coach.',
  sesion: 'Tu sesión se cerró. Entra otra vez.', datos: 'Revisa tus datos.',
}
const TARDA = 'El servicio no contesta. Intenta en unos minutos.'
async function ir(url, o) {
  try { return await fetch(url, { credentials: 'omit', signal: AbortSignal.timeout?.(20000), ...o }) } catch { throw new SinRed('No hay internet. Intenta otra vez.') }
}
/** Pase de visitante, dura como una hora. No es la cuenta del atleta: solo deja llamar a las funciones. */
let pase = null, pidiendo
async function visitante(otro) {
  if (!otro && pase && Date.now() < pase.vence) return pase.token
  pidiendo ||= ir(NUBE.auth + '/token/anonymous').then(async (r) => {
    if (!r.ok) throw new SinRed(TARDA)
    const d = await r.json()
    pase = { token: d.token, vence: Math.min(d.expires_at > 1e9 ? d.expires_at * 1000 : Infinity, Date.now() + 36e5) - 60000 }
  }).finally(() => { pidiendo = null })
  await pidiendo
  return pase.token
}
async function pedir(funcion, datos) {
  for (let vez = 0; ; vez++) {
    const r = await ir(`${NUBE.url}/rpc/${funcion}`, { method: 'POST', body: JSON.stringify(datos), headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await visitante(vez)}` } })
    if (r.ok) {
      const d = await r.json()
      if (!d?.error) return d
      throw Object.assign(Error(DICE[d.error] || 'No se pudo. Intenta otra vez.'), { clase: d.error })
    }
    if (r.status >= 500 || vez) throw new SinRed(TARDA)      // 400 o 401: el pase caduco, se pide otro y se repite una vez
  }
}
const mia = (funcion, datos) => pedir(funcion, { llave: D.sesion.llave, ...datos })

// ---------------------------------------------------------------- cuenta
/** El de la liga ya se habia registrado? Sin internet no se sabe: se queda en crear cuenta. */
export const yaTiene = async () => !!(hayNube && alta && !D.sesion && await pedir('tiene_cuenta', { numero: alta.codigo }).catch(() => false))
function abrir(correo, d) {
  D.sesion = { llave: d.llave, correo: correo.trim() }
  poner(d)
}
/** Lo de la cuenta manda, menos lo que este celular aun no sube. */
function poner(d) {
  D.perfil = d.perfil
  const quitadas = new Set(D.pendientes.filter((p) => p.que === 'quitar').map((p) => p.id)), nuevas = D.pendientes.filter((p) => p.que === 'marca').map((p) => p.d)
  D.marcas = [...d.marcas.map((m) => ({ ...m, valor: +m.valor })).filter((m) => !nuevas.some((n) => n.id === m.id)), ...nuevas].filter((m) => !quitadas.has(m.id))
  for (const p of D.pendientes) if (p.que === 'perfil') Object.assign(D.perfil, p.d)
  guardar()
}
export async function registrar({ correo, clave, nombre, codigo }) {
  const p = { nombre: limpio(nombre), codigo: leerCodigo(codigo) }
  if (hayNube) revisarCorreo(correo)
  if (hayNube) abrir(correo, await pedir('crear_cuenta', { correo, clave, ...p }))
  else { D.perfil = { unidad: 'lb', ...p }; guardar() }
  await sincronizar()
}
export async function entrar({ correo, clave }) { abrir(correo, await pedir('entrar', { correo, clave })); await sincronizar() }
/** Google no deja leer la respuesta desde otra pagina: si salio, salio. */
export const pedirCodigo = (correo) => ir(NUBE.correo, { method: 'POST', mode: 'no-cors', body: JSON.stringify({ correo }) })
/** Dedazos comunes: con el correo mal escrito no podria recuperar su cuenta. */
export function revisarCorreo(correo) {
  const [, d] = correo.trim().toLowerCase().split('@')
  const bien = { 'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gmal.com': 'gmail.com', 'gamil.com': 'gmail.com', 'gmail.co': 'gmail.com', 'gmail.con': 'gmail.com', 'gmail.com.mx': 'gmail.com', 'hotmial.com': 'hotmail.com', 'hotmal.com': 'hotmail.com', 'hotmail.co': 'hotmail.com', 'hotmail.con': 'hotmail.com', 'outlok.com': 'outlook.com', 'outlook.con': 'outlook.com', 'iclod.com': 'icloud.com', 'icloud.con': 'icloud.com' }[d]
  if (bien) throw Error(`Revisa tu correo: ¿quisiste poner @${bien}?`)
}
/** El codigo de 6 numeros llega a su correo, o se lo da su coach desde el POS. */
export async function cambiarClave({ correo, numeros, clave }) { abrir(correo, await pedir('cambiar_clave', { correo, numeros, clave })); await sincronizar() }
export function salir() {
  if (hayNube && D.sesion) mia('salir').catch(() => {})
  D = { ...VACIO }
  guardar()
}
function limpio(nombre) {
  nombre = String(nombre).trim().replace(/\s+/g, ' ').slice(0, 40)
  if (!nombre) throw Error('Escribe tu nombre.')
  return nombre
}
// ----------------------------------------------------------------- datos
let subiendo
/** Sube lo que se guardo sin internet, en orden, y baja lo nuevo. Regresa si cambio algo. */
export async function sincronizar() {
  if (!hayNube || !D.sesion || D.sesion.vencida || subiendo) return false
  subiendo = true
  const ver = () => JSON.stringify([D.perfil, D.marcas, D.sesion?.vencida]), antes = ver()
  try {
    while (D.pendientes.length) {
      const [p] = D.pendientes
      try {
        if (p.que === 'perfil') await mia('guardar_perfil', { cambios: p.d })
        else if (p.que === 'marca') await mia('guardar_marca', { marca: p.d })
        else await mia('quitar_marca', { marca: p.id })
      } catch (e) {
        if (e instanceof SinRed || e.clase === 'sesion') throw e
        console.warn('No se acepto', p, e)             // algo invalido no debe atorar lo demas
      }
      D.pendientes.shift()
      guardar()
    }
    poner(await mia('traer'))
  } catch (e) {
    if (e.clase === 'sesion' && D.sesion) { D.sesion.vencida = true; guardar() }
  } finally { subiendo = false }
  return ver() !== antes
}
function pendiente(p) { if (hayNube) D.pendientes.push(p); guardar(); sincronizar() }

export function guardarPerfil(d) { Object.assign(D.perfil, d); pendiente({ que: 'perfil', d }) }
export function agregarMarca(movimiento, valor, fecha) {
  const d = { id: crypto.randomUUID(), movimiento, valor: Math.round(valor * 100) / 100, fecha }
  D.marcas.push(d)
  pendiente({ que: 'marca', d })
}
export function quitarMarca(id) { D.marcas = D.marcas.filter((m) => m.id !== id); pendiente({ que: 'quitar', id }) }
