import * as T from 'three'
import { bake, box, brass, cyl, glow, group, iron, ivory, pi } from '../kit'
import { join } from './hung'
import type { Act, Shot } from './scenes'
import type { Kit } from './homes'

// Everything that only exists while a scene is running: a camera with weight,
// a lorry full of heaters, gestures, and lamps that die one after another.
type Lamp = (p: T.Vector3, sum: T.Color, from: T.Vector3) => void
const v = (a: readonly [number, number, number]) => new T.Vector3(...a)
export function createDirector(scene: T.Scene, kit: Kit, cloth: T.Material, lampOn: Lamp, plates: () => T.Object3D) {
  const paths = new WeakMap<Shot, { eye: T.Curve<T.Vector3>; aim: T.Curve<T.Vector3> }>()
  const path = (s: Shot) => {
    let p = paths.get(s)
    if (!p) {
      const line = (a: T.Vector3, mid: T.Vector3[], b: T.Vector3) => (mid.length ? new T.CatmullRomCurve3([a, ...mid, b], false, 'centripetal') : new T.LineCurve3(a, b))
      p = { eye: line(v(s.cam), (s.via ?? []).map(v), v(s.to ?? s.cam)), aim: line(v(s.look), (s.lookVia ?? []).map(v), v(s.lookTo ?? s.look)) }
      paths.set(s, p)
    }
    return p
  }
  const still = new T.Vector3()
  /** Places the camera for one moment of a shot. */
  function frame(camera: T.PerspectiveCamera, look: T.Vector3, s: Shot, t: number, clock: number, whom: (who: string) => { x: number; z: number; h: number } | null) {
    const k = T.MathUtils.clamp(t / s.secs, 0, 1)
    const eased = s.ease === 'linear' ? k : s.ease === 'out' ? 1 - (1 - k) ** 3 : s.ease === 'in' ? k ** 2.4 : T.MathUtils.smootherstep(k, 0, 1)
    // Rounding can carry the curve a hair past its end, where it has no points.
    const f = eased > 1 - 1e-6 ? 1 : Math.max(0, eased)
    const p = path(s)
    p.eye.getPointAt(f, camera.position)
    p.aim.getPointAt(f, look)
    const who = s.follow ? (s.follow === 'truck' ? { x: truck.position.x, z: truck.position.z, h: 0.9 } : whom(s.follow)) : null
    if (who) look.set(who.x, who.h, who.z)
    // A hand is never perfectly still. A crane nearly is.
    const a = s.shake ?? 0.014
    still.set(Math.sin(clock * 0.9) + 0.6 * Math.sin(clock * 2.3 + 1), Math.sin(clock * 1.3) + 0.5 * Math.sin(clock * 3.1), 0.7 * Math.sin(clock * 1.1 + 2)).multiplyScalar(a)
    camera.position.add(still)
    look.addScaledVector(still, s.shake ? -0.8 : 0)
    camera.lookAt(look)
    const roll = s.roll ? T.MathUtils.lerp(s.roll[0], s.roll[1], f) : 0
    camera.rotateZ((roll * pi) / 180 + (s.shake ? 0.25 * s.shake * Math.sin(clock * 1.7) : 0))
    camera.fov = T.MathUtils.lerp(s.fov ?? 48, s.zoom ?? s.fov ?? 48, f)
  }

  // The lorry that takes the heaters away.
  const truck = group(scene)
  const geo = join(kit.get('pickup')!, false)!
  const slot = () => new T.InstancedBufferAttribute(new Float32Array(3), 3)
  const hue = slot(),
    light = slot(),
    from = slot()
  geo.setAttribute('hue', hue)
  geo.setAttribute('light', light)
  geo.setAttribute('from', from)
  const body = new T.InstancedMesh(geo, cloth, 1)
  body.frustumCulled = false
  new T.Color(0x2a5f9e).toArray(hue.array, 0)
  // This cloth reads the instance alone, so the body follows the lorry by hand.
  body.visible = false
  scene.add(body)
  const heater = (parent: T.Object3D, x: number, y: number, z: number, r: number, s = 1) => {
    const g = group(parent, x, y, z, r)
    g.scale.setScalar(s)
    box(g, 0x7a2018, 0, 0.42, 0, 0.92, 0.66, 0.4, 0.03)
    box(g, ivory, 0, 0.8, 0, 1.02, 0.07, 0.46, 0.02)
    box(g, 0x150c0a, 0, 0.42, 0.2, 0.78, 0.47, 0.02)
    for (let i = 0; i < 6; i++) box(g, iron, 0, 0.21 + i * 0.076, 0.23, 0.8, 0.012, 0.02)
    for (const e of [-1, 1]) box(g, brass, e * 0.44, 0.42, 0.21, 0.02, 0.6, 0.02)
    return g
  }
  const cargo = group(truck)
  const pile: [number, number, number, number][] = [[-0.65, 0.78, 0.42, 0.1], [-0.65, 0.78, -0.42, 3.2], [-1.45, 0.78, 0, 1.6], [-0.95, 1.36, 0.1, 0.5], [-0.35, 1.34, -0.2, -0.3]]
  for (const [x, y, z, r] of pile) heater(cargo, x, y, z, r, 0.74)
  cyl(cargo, 0x5a4a34, -0.9, 1.74, 0, 0.012, 0.012, 1.9, 6).rotation.set(pi / 2, 0, 0.1)
  bake(cargo)
  const lights = [-0.62, 0.62].map((z) => glow(truck, 2.12, 0.72, z, 1.5, 0xfff0c4, 0.8))
  const tails = [-0.72, 0.72].map((z) => glow(truck, -2.12, 0.78, z, 0.8, 0xff3a20, 0.7))
  truck.add(plates())
  // The man of snow who stops it.
  const manGeo = join(kit.get('snowman')!, false)!
  const manHue = slot(),
    manLight = slot(),
    manFrom = slot()
  new T.Color(0xffffff).toArray(manHue.array, 0)
  manGeo.setAttribute('hue', manHue)
  manGeo.setAttribute('light', manLight)
  manGeo.setAttribute('from', manFrom)
  const man = new T.InstancedMesh(manGeo, cloth, 1)
  man.frustumCulled = man.visible = false
  scene.add(man)
  truck.visible = false
  const sum = new T.Color(),
    dir = new T.Vector3(),
    at = new T.Vector3()
  function lorry(s: Shot | null, t: number, clock: number) {
    const m = s?.truck
    man.visible = !!s?.snowman
    if (s?.snowman) {
      at.set(s.snowman[0], 0, s.snowman[1])
      man.setMatrixAt(0, new T.Matrix4().makeRotationY(pi * 0.17).setPosition(at))
      man.instanceMatrix.needsUpdate = true
      sum.setRGB(0, 0, 0)
      dir.setScalar(0)
      lampOn(at.setY(1), sum, dir)
      sum.toArray(manLight.array, 0)
      dir.toArray(manFrom.array, 0)
      manLight.needsUpdate = manFrom.needsUpdate = true
    }
    truck.visible = body.visible = !!m
    if (!m || !s) return null
    const k = T.MathUtils.clamp(t / s.secs, 0, 1),
      f = m.ease === 'stop' ? 1 - (1 - k) ** 2.2 : m.ease === 'go' ? k ** 2 : k
    const [ax, az] = m.from,
      [bx, bz] = m.to
    const parked = ax === bx && az === bz
    truck.position.set(T.MathUtils.lerp(ax, bx, f), parked ? 0 : 0.012 * Math.sin(clock * 23), T.MathUtils.lerp(az, bz, f))
    truck.rotation.set(0, m.yaw ?? Math.atan2(-(bz - az), bx - ax), parked ? 0 : 0.008 * Math.sin(clock * 9))
    cargo.visible = !m.empty
    truck.updateMatrix()
    body.setMatrixAt(0, truck.matrix)
    body.instanceMatrix.needsUpdate = true
    for (const l of lights) l.material.opacity = 0.75 + 0.05 * Math.sin(clock * 31)
    for (const l of tails) l.material.opacity = m.ease === 'stop' && k > 0.45 ? 0.95 : 0.5
    at.set(truck.position.x, 1, truck.position.z)
    sum.setRGB(0, 0, 0)
    dir.setScalar(0)
    lampOn(at, sum, dir)
    sum.toArray(light.array, 0)
    dir.toArray(from.array, 0)
    light.needsUpdate = from.needsUpdate = true
    return truck
  }

  // Gestures ride on top of the walk and the breathing.
  const rigs = new WeakMap<T.Object3D, { arms: T.Bone[]; fores: T.Bone[]; head: T.Bone; chest: T.Bone; box: T.Group | null }>()
  function act(root: T.Object3D, kind: Act | undefined, clock: number, phase: number) {
    let r = rigs.get(root)
    if (r?.box) r.box.visible = kind === 'haul'
    if (!kind) return
    if (!r) {
      const b: Record<string, T.Bone> = {}
      root.traverse((o) => o instanceof T.Bone && (b[o.name] = o))
      if (!b.armL || !b.armR) return
      r = { arms: [b.armL, b.armR], fores: [b.foreL, b.foreR], head: b.head, chest: b.chest, box: null }
      rigs.set(root, r)
    }
    const [l, q] = r.arms,
      [lf, qf] = r.fores,
      s = Math.sin(clock * 5 + phase),
      slow = Math.sin(clock * 1.7 + phase)
    if (kind === 'haul') {
      if (!r.box) {
        r.box = heater(group(root), 0, 0.62, 0.5, 0, 0.72).parent as T.Group
        bake(r.box)
      }
      r.chest.rotation.x -= 0.12
      for (const a of r.arms) a.rotation.x = -0.72
      for (const a of r.fores) a.rotation.x = -0.75
    } else if (kind === 'point') {
      q.rotation.set(-1.48 + 0.03 * slow, 0.1, 0.05)
      qf.rotation.x = -0.08
    } else if (kind === 'raise' || kind === 'cheer') {
      const up = kind === 'cheer' ? 0.16 * s : 0.04 * slow
      l.rotation.set(-2.55 + up, 0, 0.28)
      q.rotation.set(-2.55 - up, 0, -0.28)
      lf.rotation.x = qf.rotation.x = -0.35
      r.head.rotation.x -= 0.12
    } else if (kind === 'warm') {
      for (const [i, a] of r.arms.entries()) a.rotation.set(-0.72 + 0.04 * s * (i ? 1 : -1), 0, i ? 0.12 : -0.12)
      for (const a of r.fores) a.rotation.x = -0.75
      r.chest.rotation.x += 0.1
      r.head.rotation.x += 0.12
    } else if (kind === 'shiver') {
      const cold = 0.02 * Math.sin(clock * 31 + phase)
      l.rotation.set(-0.62, 0, 0.42 + cold)
      q.rotation.set(-0.62, 0, -0.42 + cold)
      lf.rotation.x = qf.rotation.x = -1.7
      r.chest.rotation.x += 0.16 + cold
      r.head.rotation.x += 0.16
      r.head.rotation.y += cold * 2
    } else if (kind === 'wave') {
      q.rotation.set(-2.5, 0, -0.35)
      qf.rotation.set(-0.35, 0, 0.45 * s)
    } else if (kind === 'bow') {
      r.head.rotation.x += 0.44
      r.chest.rotation.x += 0.1
    } else if (kind === 'hips') {
      l.rotation.set(0.35, 0, -0.62)
      q.rotation.set(0.35, 0, 0.62)
      lf.rotation.set(-1.3, 0, 0.5)
      qf.rotation.set(-1.3, 0, -0.5)
    }
  }
  /** Lamps that die, or wake up, in a circle that keeps growing. */
  function wave(s: Shot | null, t: number, out: T.Vector4) {
    const w = s?.wave
    if (!w || !s) return void out.set(0, 0, 0, 0)
    out.set(w.at[0], w.at[1], T.MathUtils.lerp(w.from, w.to, T.MathUtils.clamp(t / s.secs, 0, 1)), w.on ? 2 : 1)
  }
  return { frame, lorry, act, wave }
}
