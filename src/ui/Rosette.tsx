'use client'
import { useEffect, useRef, useState } from 'react'
import { ANGLES, drawFlat, radius } from './shape'

const MAX = 32, STRANDS = 3, STEPS = 336, DEPTH = 4.2
const VERT = `
attribute vec4 a; // angle 0..1, side, strand, quarter
uniform vec4 parts[${MAX}]; uniform float count, sel, fit, px; uniform vec2 res;
varying float vPhase, vAlpha, vAngle;
float reach(float v){ return sign(v)*.62*log2(1.+abs(v)); }
vec3 at(float th, vec4 v, float strand, float t){
  vec4 c = max(vec4(0.), vec4(sin(th), cos(th), -sin(th), -cos(th))); c = c*c*c;
  float r = max(.2, 1.12 + dot(c, vec4(reach(v.x),reach(v.y),reach(v.z),reach(v.w)))) * (1.+.055*cos(28.*th+strand*2.0944+t*5.));
  return vec3(cos(th)*r*fit, sin(th)*r*fit, (t-.5)*${DEPTH.toFixed(1)}*fit);
}
void main(){
  int q = int(a.w+.5); float t = a.w/max(1.,count-1.), th = a.x*6.2831853;
  vec4 v = parts[q]; vec3 p = at(th,v,a.z,t), n = at(th+.012,v,a.z,t);
  vec4 mp = modelViewMatrix*vec4(p,1.), mn = modelViewMatrix*vec4(n,1.), cp = projectionMatrix*mp, cn = projectionMatrix*mn;
  vec2 d = normalize((cn.xy/cn.w-cp.xy/cp.w)*res + 1e-6);
  float near = exp(-pow((a.w-sel)*1.5,2.)), past = smoothstep(sel+1.2, sel-.2, a.w);
  cp.xy += vec2(-d.y,d.x)*a.y*px*(1.+near*2.1)/res*cp.w;
  cp.z -= near*.004*cp.w;
  gl_Position = cp;
  vec3 tan3 = normalize(mn.xyz-mp.xyz), view = normalize(-mp.xyz);
  vPhase = dot(tan3, normalize(cross(view, vec3(.35,1.,.2))))*.75 + t*.9 + a.z*.09;
  vAlpha = mix(.12, .34+.36*t, past) + near*.7; vAngle = a.x*.9 + a.z*.03 + (1.-t)*.07;
}`
const FRAG = `
precision highp float; varying float vPhase, vAlpha, vAngle; uniform float grow;
vec3 foil(float x){ x = fract(x)*3.; vec3 g=vec3(.16,.86,.62), y=vec3(1.,.80,.34), r=vec3(1.,.36,.56);
  return x<1. ? mix(g,y,smoothstep(0.,1.,x)) : x<2. ? mix(y,r,smoothstep(0.,1.,x-1.)) : mix(r,g,smoothstep(0.,1.,x-2.)); }
void main(){ if (vAngle>grow) discard; vec3 c = foil(vPhase*.62+.05); gl_FragColor = vec4(mix(c, vec3(1.), max(0.,vAlpha-.8)*.55), min(1.,vAlpha)); }`

export interface RosetteProps { shape: number[][]; sel: number; label: string; tags?: { name: string; value: string }[] }
/** 3D engraving. Each set of loops is one quarter; the nearest is the latest. All shaping happens on the GPU. */
export function Rosette({ shape, sel, label, tags }: RosetteProps) {
  const host = useRef<HTMLDivElement>(null), flat = useRef<HTMLCanvasElement>(null), api = useRef<((s: number[][], sel: number) => void) | null>(null), tagRefs = useRef<(HTMLSpanElement | null)[]>([])
  const [mode, setMode] = useState<'wait' | 'gl' | 'flat'>('wait'), last = useRef({ shape, sel })
  last.current = { shape, sel }
  useEffect(() => {
    let dead = false, stop = () => {}
    ;(async () => {
      try {
        const T = await import('three')
        if (dead || !host.current) return
        const box = host.current, gl = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
        gl.outputColorSpace = T.LinearSRGBColorSpace
        box.prepend(gl.domElement); gl.domElement.setAttribute('aria-hidden', 'true')
        const n = MAX * STRANDS, a = new Float32Array(n * (STEPS + 1) * 8), idx = new Uint32Array(n * STEPS * 6)
        let o = 0, e = 0
        for (let q = 0; q < MAX; q++) for (let s = 0; s < STRANDS; s++) for (let i = 0; i <= STEPS; i++) {
          const b = o / 4
          for (const side of [-1, 1]) { a[o++] = i / STEPS; a[o++] = side; a[o++] = s; a[o++] = q }
          if (i < STEPS) { idx[e++] = b; idx[e++] = b + 1; idx[e++] = b + 2; idx[e++] = b + 1; idx[e++] = b + 3; idx[e++] = b + 2 }
        }
        const geo = new T.BufferGeometry(); geo.setAttribute('a', new T.BufferAttribute(a, 4)); geo.setIndex(new T.BufferAttribute(idx, 1))
        const u = { parts: { value: Array.from({ length: MAX }, () => new T.Vector4()) }, count: { value: 1 }, sel: { value: 0 }, fit: { value: 1 }, px: { value: 1 }, res: { value: new T.Vector2(1, 1) }, grow: { value: 0 } }
        const mat = new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: u, transparent: true, depthWrite: false, side: T.DoubleSide })
        const mesh = new T.Mesh(geo, mat); mesh.frustumCulled = false
        const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, 0.1, 60); cam.position.z = 11.5; scene.add(mesh)
        const mq = matchMedia('(prefers-reduced-motion: reduce)'), goal = { parts: [] as number[][], sel: 0, fit: 1 }, turn = { x: 0, y: 0, on: false, px: 0, py: 0 }
        let raf = 0, seen = true, before = 0, first = true, W = 1, H = 1
        const v3 = new T.Vector3()
        const tags3d = () => {
          const q = Math.round(goal.sel), v = goal.parts[q]; if (!v) return
          const t = q / Math.max(1, goal.parts.length - 1)
          ANGLES.forEach((th, k) => { const el = tagRefs.current[k]; if (!el) return; const r = (radius(th, v, 0, 0) + 0.32) * u.fit.value
            v3.set(Math.cos(th) * r, Math.sin(th) * r, (t - 0.5) * DEPTH * u.fit.value).applyMatrix4(mesh.matrixWorld).project(cam)
            const w = el.offsetWidth / 2, h = el.offsetHeight / 2, x = Math.min(W - w, Math.max(w, (v3.x * 0.5 + 0.5) * W + (k === 1 ? w : k === 3 ? -w : 0))), y = Math.min(H - h, Math.max(h, (0.5 - v3.y * 0.5) * H + (k === 0 ? -h : k === 2 ? h : 0)))
            el.style.transform = `translate(${x - w}px,${y - h}px)`; el.style.opacity = String(Math.min(1, Math.max(0, u.grow.value * 3 - 2))) })
        }
        const frame = (now: number) => {
          raf = 0; const still = mq.matches, dt = Math.min(0.05, (now - before) / 1000); before = now
          const k = still || first ? 1 : 1 - Math.exp(-dt * 8); first = false
          goal.parts.forEach((p, i) => { const t = u.parts.value[i]; t.set(t.x + (p[0] - t.x) * k, t.y + (p[1] - t.y) * k, t.z + (p[2] - t.z) * k, t.w + (p[3] - t.w) * k) })
          u.sel.value += (goal.sel - u.sel.value) * k; u.fit.value += (goal.fit - u.fit.value) * k; u.grow.value = still ? 1.2 : Math.min(1.2, u.grow.value + dt * 0.62)
          if (!turn.on && !still) { turn.x *= 1 - dt; turn.y *= 1 - dt }
          const s = still ? 0 : now / 1000
          mesh.rotation.set(-0.42 + turn.x + Math.sin(s * 0.31) * 0.07, 0.5 + turn.y + Math.sin(s * 0.23) * 0.2, 0); mesh.updateMatrixWorld()
          gl.render(scene, cam); tags3d()
          if (seen && !still) raf = requestAnimationFrame(frame)
        }
        const kick = () => { if (!raf) { before = performance.now(); raf = requestAnimationFrame(frame) } }
        const size = () => { W = box.clientWidth; H = box.clientHeight; const d = Math.min(2, devicePixelRatio || 1); gl.setPixelRatio(d); gl.setSize(W, H); u.res.value.set(W * d, H * d); u.px.value = 0.85 * d; cam.aspect = W / H; cam.position.z = 11.5 * Math.max(1, 1.1 / cam.aspect); cam.updateProjectionMatrix(); kick() }
        api.current = (s, i) => {
          const ps = s.slice(-MAX), max = Math.max(...ps.flatMap(v => ANGLES.map(t => radius(t, v, 0, 0))))
          if (ps.length !== goal.parts.length) first = true
          goal.parts = ps; goal.sel = i; goal.fit = 2.15 / max; u.count.value = ps.length; geo.setDrawRange(0, ps.length * STRANDS * STEPS * 6); kick()
        }
        api.current(last.current.shape, last.current.sel)
        const down = (ev: PointerEvent) => { turn.on = true; turn.px = ev.clientX; turn.py = ev.clientY; gl.domElement.setPointerCapture(ev.pointerId) }
        const move = (ev: PointerEvent) => { if (!turn.on) return; turn.y += (ev.clientX - turn.px) * 0.007; turn.x += (ev.clientY - turn.py) * 0.006; turn.px = ev.clientX; turn.py = ev.clientY; kick() }
        const up = () => { turn.on = false }
        const c = gl.domElement; c.addEventListener('pointerdown', down); c.addEventListener('pointermove', move); c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up)
        const ro = new ResizeObserver(size), io = new IntersectionObserver(x => { seen = x[x.length - 1].isIntersecting; if (seen) kick() })
        ro.observe(box); io.observe(box); mq.addEventListener('change', kick); size(); setMode('gl')
        stop = () => { cancelAnimationFrame(raf); raf = -1; api.current = null; ro.disconnect(); io.disconnect(); mq.removeEventListener('change', kick); geo.dispose(); mat.dispose(); gl.dispose(); c.remove() }
      } catch { if (!dead) setMode('flat') }
    })()
    return () => { dead = true; stop() }
  }, [])
  useEffect(() => { api.current?.(shape, sel) }, [shape, sel])
  useEffect(() => { if (mode === 'flat' && flat.current) drawFlat(flat.current, shape.slice(Math.max(0, sel - 4), sel + 1), '#7fe6c4') }, [mode, shape, sel])
  return (
    <div className="rosette" ref={host} role="img" aria-label={label}>
      {mode === 'flat' && <canvas ref={flat} className="fill" />}
      {tags?.map((t, k) => <span key={k} ref={el => { tagRefs.current[k] = el }} className="petal" data-flat={mode === 'flat' ? k : undefined} aria-hidden="true">{t.name}<b>{t.value}</b></span>)}
    </div>
  )
}
