// The people sky, drawn with Three.js. Loaded only when Асман opens (its own chunk).
// Cheap by design for mid-range phones: sprites and lines only, pixel ratio capped at 1.5,
// and frames are drawn only while something moves (then the loop stops).
import * as THREE from 'three'

export type SkyNode = { id: string; kind: 'you' | 'friend' | 'suggestion'; label: string; links: string[] }
export type ScreenPos = { id: string; x: number; y: number; z: number; visible: boolean }

function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64
  const g = c.getContext('2d')!
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.18, 'rgba(255,255,255,.9)')
  r.addColorStop(0.45, 'rgba(255,255,255,.25)'); r.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = r; g.fillRect(0, 0, 64, 64)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace
  return t
}

/** Spread n points evenly on a sphere (Fibonacci), flattened a little so the sky reads as a disc. */
function shell(n: number, radius: number, seed: number) {
  return Array.from({ length: n }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996 + seed
    return new THREE.Vector3(Math.cos(a) * r * radius, y * radius * 0.55, Math.sin(a) * r * radius)
  })
}

export function mountSky(canvas: HTMLCanvasElement, nodes: SkyNode[], opts: {
  reducedMotion: boolean
  onPick: (id: string | null) => void
  onFrame: (pos: ScreenPos[]) => void
}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200)
  camera.position.set(0, 2.5, 22)
  const world = new THREE.Group(); scene.add(world)
  const glow = glowTexture()

  // far background stars
  const bg = new THREE.BufferGeometry()
  const pts = new Float32Array(900 * 3)
  for (let i = 0; i < pts.length; i++) pts[i] = (Math.random() - 0.5) * 140
  bg.setAttribute('position', new THREE.BufferAttribute(pts, 3))
  scene.add(new THREE.Points(bg, new THREE.PointsMaterial({ size: 0.18, color: 0x9fb0ff, transparent: true, opacity: 0.55, sizeAttenuation: true })))

  // people
  const friends = nodes.filter((n) => n.kind === 'friend'), sugg = nodes.filter((n) => n.kind === 'suggestion')
  const pos = new Map<string, THREE.Vector3>()
  nodes.filter((n) => n.kind === 'you').forEach((n) => pos.set(n.id, new THREE.Vector3(0, 0, 0)))
  shell(friends.length, 6.5, 0.3).forEach((p, i) => pos.set(friends[i].id, p))
  shell(sugg.length, 12, 1.7).forEach((p, i) => pos.set(sugg[i].id, p))

  const style = {
    you: { color: 0xf0a04b, size: 3.4 }, // Ember: you, the warm star
    friend: { color: 0xdfe7ff, size: 1.9 },
    suggestion: { color: 0x7f8bbd, size: 1.25 },
  } as const
  const sprites: THREE.Sprite[] = []
  for (const n of nodes) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: style[n.kind].color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
    s.position.copy(pos.get(n.id)!); s.scale.setScalar(style[n.kind].size); s.userData.id = n.id
    world.add(s); sprites.push(s)
  }

  // threads: you ↔ friends (bright), suggestion ↔ the friends you share (faint)
  const line = (a: THREE.Vector3, b: THREE.Vector3, color: number, opacity: number) => {
    const g = new THREE.BufferGeometry().setFromPoints([a, b])
    world.add(new THREE.Line(g, new THREE.LineBasicMaterial({ color, transparent: true, opacity })))
  }
  for (const n of nodes) for (const to of n.links) if (pos.has(to)) {
    line(pos.get(n.id)!, pos.get(to)!, n.kind === 'suggestion' ? 0x5a68a8 : 0x7290ff, n.kind === 'suggestion' ? 0.28 : 0.55)
  }

  // interaction: drag to turn the sky, tap a star to see who it is
  let rotY = 0, rotX = -0.12, velY = opts.reducedMotion ? 0 : 0.0016, velX = 0, idleSpin = !opts.reducedMotion
  let drag: { x: number; y: number; moved: number } | null = null
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2()
  const down = (e: PointerEvent) => { drag = { x: e.clientX, y: e.clientY, moved: 0 }; canvas.setPointerCapture(e.pointerId); idleSpin = false; wake() }
  const move = (e: PointerEvent) => {
    if (!drag) return
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y
    drag.moved += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY
    velY = dx * 0.005; velX = dy * 0.003; rotY += velY; rotX = Math.max(-0.9, Math.min(0.9, rotX + velX)); wake()
  }
  const up = (e: PointerEvent) => {
    const tap = drag && drag.moved < 8
    drag = null
    if (!tap) return
    const r = canvas.getBoundingClientRect()
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
    ray.setFromCamera(ndc, camera)
    const hit = ray.intersectObjects(sprites)[0]
    opts.onPick(hit ? hit.object.userData.id : null)
  }
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move)
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', () => { drag = null })

  // render only while something moves
  let raf = 0
  const v = new THREE.Vector3()
  function frame() {
    raf = 0
    if (!drag) { rotY += velY; rotX += velX; velX *= 0.92; if (!idleSpin) velY *= 0.94 }
    world.rotation.set(rotX, rotY, 0)
    renderer.render(scene, camera)
    const w = canvas.clientWidth, h = canvas.clientHeight
    opts.onFrame(nodes.map((n) => {
      v.copy(pos.get(n.id)!).applyMatrix4(world.matrixWorld).project(camera)
      return { id: n.id, x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h, z: v.z, visible: v.z < 1 }
    }))
    const moving = drag || idleSpin || Math.abs(velY) > 1e-4 || Math.abs(velX) > 1e-4
    if (moving && !document.hidden) raf = requestAnimationFrame(frame)
  }
  function wake() { if (!raf) raf = requestAnimationFrame(frame) }
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight
    renderer.setSize(w, h, false); camera.aspect = w / h
    camera.position.z = w < h ? 23 + 16 * (h / w - 1) : 22 // narrow phones stand further back so the outer ring fits
    camera.updateProjectionMatrix(); wake()
  }
  const ro = new ResizeObserver(resize); ro.observe(canvas)
  const onVis = () => { if (!document.hidden) wake() }
  document.addEventListener('visibilitychange', onVis)
  resize()

  return () => {
    cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('visibilitychange', onVis)
    renderer.dispose(); glow.dispose()
    scene.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); (m.material as THREE.Material | undefined)?.dispose?.() })
  }
}

export function webglAvailable() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')) } catch { return false }
}
