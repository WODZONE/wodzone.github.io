// Lo que comparten las pantallas: texto seguro, unidades, fechas y la lista de movimientos.
export const x = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

/** tipo: peso (se guarda en libras), tiempo (en segundos, menos es mejor) o reps. */
export const GRUPOS = [
  ['Fuerza', 'peso', ['Back squat', 'Front squat', 'Overhead squat', 'Deadlift', 'Clean', 'Clean & jerk', 'Snatch', 'Strict press', 'Push press', 'Push jerk', 'Bench press', 'Thruster']],
  ['WODs', 'tiempo', ['Fran', 'Grace', 'Isabel', 'Helen', 'Diane', 'Murph', 'Run 5K', 'Row 2K']],
  ['Gimnasia', 'reps', ['Pull-ups', 'Toes-to-bar', 'Bar muscle-ups', 'Ring muscle-ups', 'Handstand push-ups', 'Double unders']],
]
export const TIPO = Object.fromEntries(GRUPOS.flatMap(([, t, l]) => l.map((m) => [m, t])))

const LB = 2.2046226
export const aLibras = (n, unidad) => unidad === 'kg' ? n * LB : n
const redondo = (n) => Math.round(n * 2) / 2
export const enUnidad = (lb, unidad) => redondo(unidad === 'kg' ? lb / LB : lb)
export const reloj = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`
export function valor(m, unidad) {
  const t = TIPO[m.movimiento]
  return t === 'tiempo' ? [reloj(m.valor), 'min'] : t === 'reps' ? [String(m.valor), 'reps'] : [String(enUnidad(m.valor, unidad)), unidad]
}
export const mejor = (l) => l.length ? l.reduce((a, b) => (TIPO[a.movimiento] === 'tiempo' ? b.valor < a.valor : b.valor > a.valor) ? b : a) : null

const MES = 'ene feb mar abr may jun jul ago sep oct nov dic'.split(' ')
export const hoy = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
export const fecha = (t) => { const [a, m, d] = t.split('-').map(Number); return `${d} ${MES[m - 1]} ${a}` }

/** "100" o "wod_zone100" es wod_zone100; los codigos WZ- van tal cual. */
export function leerCodigo(t) {
  t = String(t).trim()
  const n = t.match(/^(?:wod_?zone)?\s*#?(\d{1,4})$/i)
  if (n) return `wod_zone${n[1].padStart(3, '0')}`
  const w = t.toUpperCase().replace(/\s/g, '').match(/^WZ-?([A-Z0-9]{8})$/)
  if (w) return `WZ-${w[1]}`
  throw Error('Ese número no es válido. Es el que viene debajo de tu QR, por ejemplo 100.')
}
