// Lee el QR de papel con la camara, para que nadie se equivoque de numero.
let lector
function cargar() {
  return lector ||= new Promise((ok, mal) => {
    const s = document.createElement('script')
    s.src = 'lector.js'
    s.onload = ok
    s.onerror = () => { lector = null; s.remove(); mal(Error('No hay internet para abrir el lector. Escribe tu número.')) }
    document.head.append(s)
  })
}

/** Muestra la camara en el video y llama a leido(texto) con cada QR. Regresa como apagarla. */
export async function escanear(video, leido) {
  let flujo, vivo = true
  const apagar = () => { vivo = false; flujo?.getTracks().forEach((t) => t.stop()) }
  try {
    [flujo] = await Promise.all([navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false }).catch((e) => {
      throw Error(e.name === 'NotAllowedError' ? 'No diste permiso para usar la cámara. Escribe tu número.' : 'No se pudo abrir la cámara. Escribe tu número.')
    }), cargar()])
  } catch (e) {
    apagar()
    throw e instanceof TypeError ? Error('No se pudo abrir la cámara. Escribe tu número.') : e
  }
  video.srcObject = flujo
  await video.play().catch(() => {})
  const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true })
  const mirar = () => {
    if (!vivo) return
    if (!video.isConnected) return apagar()
    if (video.videoWidth) {
      const f = Math.min(1, 560 / Math.max(video.videoWidth, video.videoHeight))
      c.width = video.videoWidth * f
      c.height = video.videoHeight * f
      g.drawImage(video, 0, 0, c.width, c.height)
      const r = window.jsQR(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height)
      if (r?.data) leido(r.data)
    }
    setTimeout(mirar, 120)
  }
  mirar()
  return apagar
}
