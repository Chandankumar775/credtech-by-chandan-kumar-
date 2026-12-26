/** The engraving: four petals, one per part of the score. Negative parts pull the line inward. */
export const reach = (v: number) => Math.sign(v) * 0.62 * Math.log2(1 + Math.abs(v))
export const ANGLES = [Math.PI / 2, 0, -Math.PI / 2, Math.PI] // top, right, bottom, left
export function radius(th: number, v: number[], strand = 0, ripple = 1) {
  let r = 1.12
  for (let k = 0; k < 4; k++) { const c = Math.max(0, Math.cos(th - ANGLES[k])); r += c * c * c * reach(v[k]) }
  return Math.max(0.2, r) * (1 + 0.055 * ripple * Math.cos(28 * th + strand * 2.0944))
}
export function drawFlat(el: HTMLCanvasElement, shape: number[][], ink: string) {
  const w = el.clientWidth, h = el.clientHeight, d = Math.min(2, devicePixelRatio || 1), c = el.getContext('2d')
  if (!c || !w) return
  el.width = w * d; el.height = h * d; c.scale(d, d); c.translate(w / 2, h / 2); c.strokeStyle = ink; c.lineWidth = 0.6
  const k = Math.min(w, h) / 2 / 2.75
  shape.forEach((v, q) => {
    const s = k * (0.42 + (0.58 * (q + 1)) / shape.length); c.globalAlpha = 0.3 + (0.7 * (q + 1)) / shape.length
    for (let n = 0; n < 3; n++) { c.beginPath(); for (let i = 0; i <= 300; i++) { const t = (i / 300) * Math.PI * 2, r = radius(t, v, n) * s; c.lineTo(Math.cos(t) * r, -Math.sin(t) * r) } c.stroke() }
  })
}
