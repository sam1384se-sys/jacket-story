import * as T from 'three'
import { dormant } from '../kit'
import type { Kit } from './homes'
import type { Piece } from './batch'
import { join } from './hung'
import { places, type Place, type PlaceId } from './world'

// Every place on the street has a door like no other. The leaves swing inwards
// for whoever comes near and close behind them. They never block the way.
export type Light = (x: number, y: number, z: number, nx: number, ny: number, nz: number, room: Place | null, out: number[], from: number[], finish: number) => void
type Leaf = { pivot: T.Group; way: number }
export type Portal = { place: Place; open: number; near: T.Group; far: T.Group; leaves: Leaf[]; ball: T.Sphere; clear: boolean; shut: Piece[]; want: number; held: number }
export const facing = { s: 0, n: Math.PI, e: Math.PI / 2, w: -Math.PI / 2 } as const
/** The middle of a doorway on the outer face of its wall. */
export function gateOf(p: Place) {
  const yaw = facing[p.side],
    deep = (p.side === 'n' || p.side === 's' ? p.d : p.w) / 2
  return { x: p.x + Math.sin(yaw) * deep, z: p.z + Math.cos(yaw) * deep, yaw }
}
const hinge: Partial<Record<PlaceId, number>> = { gas: 1.27, power: 1.13 }
const depth = -0.17

const v = new T.Vector3(),
  n = new T.Vector3(),
  turn = new T.Matrix3()
/** Build a model that will move. Its place at rest decides which light falls on it. */
export function carve(model: T.Object3D | undefined, place: Place, indoors: boolean, closed: T.Matrix4, into: T.Object3D, matte: T.Material, shiny: T.Material, light: Light) {
  if (!model) return
  turn.getNormalMatrix(closed)
  for (const glow of [false, true]) {
    const geo = join(model, glow)
    if (!geo) continue
    const { position, normal, paint } = geo.attributes
    const lamp: number[] = [],
      from: number[] = [],
      tone = new Uint16Array(position.count * 4)
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i)
      n.fromBufferAttribute(normal, i)
      const inner = indoors || (!place.yard && n.z < -0.2 && !model.name.includes('-f'))
      v.applyMatrix4(closed)
      n.applyMatrix3(turn).normalize()
      const how = Math.floor(paint.getW(i) * 65535 + 0.5)
      if (glow) {
        lamp.push(0, 0, 0, 0)
        from.push(0, 0, 0, 0)
      } else light(v.x, v.y, v.z, n.x, n.y, n.z, inner ? place : null, lamp, from, Math.floor(how / 2))
      tone.set([paint.getX(i), paint.getY(i), paint.getZ(i)].map(T.DataUtils.toHalfFloat), i * 4)
    }
    geo.deleteAttribute('paint')
    geo.setAttribute('uv', new T.BufferAttribute(new Uint8Array(position.count * 2), 2))
    geo.setAttribute('tone', new T.Float16BufferAttribute(tone, 4))
    geo.setAttribute('lamp', new T.Float16BufferAttribute(Uint16Array.from(lamp, T.DataUtils.toHalfFloat), 4))
    geo.setAttribute('from', new T.BufferAttribute(Int8Array.from(from, (x, i) => Math.round(x * (i % 4 < 3 ? 127 : 1))), 4, true))
    const mesh = new T.Mesh(geo, glow ? shiny : matte)
    mesh.name = 'moving:' + model.name
    into.add(mesh)
  }
}

export function createPortals(scene: T.Scene, kit: Kit, matte: T.Material, shiny: T.Material, light: Light) {
  const build = (name: string, place: Place, closed: T.Matrix4, into: T.Object3D) => carve(kit.get(name), place, false, closed, into, matte, shiny, light)
  const list: Portal[] = []
  for (const place of Object.values(places)) {
    if (!kit.has(place.id + '-f')) continue
    const { x, z, yaw } = gateOf(place)
    const make = (tail: string) => {
      const g = new T.Group()
      g.position.set(x, 0, z)
      g.rotation.y = yaw
      scene.add(dormant(g))
      g.updateMatrixWorld(true)
      build(place.id + '-f' + tail, place, g.matrixWorld, g)
      const leaves = [-1, 1].map((way) => {
        const pivot = new T.Group()
        pivot.position.set(way * (hinge[place.id] ?? 0.95), 0, depth)
        g.add(pivot)
        pivot.updateMatrixWorld(true)
        build(place.id + (way < 0 ? '-l' : '-r') + tail, place, pivot.matrixWorld, pivot)
        return { pivot, way }
      })
      return { g, leaves }
    }
    const near = make(''),
      far = make('-far')
    list.push({ place, open: 0, near: near.g, far: far.g, leaves: [...near.leaves, ...far.leaves], ball: new T.Sphere(new T.Vector3(x, 1.5, z), 2.6), clear: true, shut: [], want: 0, held: 0 })
  }
  // Does the line from the eye to what it looks at run through the doorway?
  function crossed(p: Portal, a: T.Vector3, b: { x: number; z: number }) {
    const s = Math.sin(p.near.rotation.y),
      c = Math.cos(p.near.rotation.y),
      { x, z } = p.near.position
    const da = (a.x - x) * s + (a.z - z) * c,
      db = (b.x - x) * s + (b.z - z) * c
    if (da * db > 0 || Math.max(Math.abs(da), Math.abs(db)) > 16) return false
    const f = da / (da - db || 1)
    return Math.abs((a.x + (b.x - a.x) * f - x) * c - (a.z + (b.z - a.z) * f - z) * s) < 1.6
  }
  const ahead = new T.Vector3()
  const frustum = new T.Frustum(),
    view = new T.Matrix4()
  return {
    list,
    /** Returns the door that has just begun to move, for its creak. */
    draw(camera: T.Camera, dt: number, reach: number, snap: boolean, crowd: { x: number; z: number }[], look: T.Vector3 | null): { id: PlaceId; opening: boolean } | null {
      frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
      const cam = camera.position
      let moved: { id: PlaceId; opening: boolean } | null = null
      camera.getWorldDirection(ahead)
      const level = Math.hypot(ahead.x, ahead.z) || 1
      for (const p of list) {
        const { x, z } = p.near.position
        const by = Math.hypot(cam.x - x, cam.z - z)
        // A door opens for whoever walks up to it, not for whoever turns their back on
        // it, say to look into a mirror. It never shuts on somebody in the doorway.
        const slack = p.want ? 1 : 0
        const s = Math.sin(p.near.rotation.y),
          c = Math.cos(p.near.rotation.y)
        const through = Math.abs((cam.x - x) * s + (cam.z - z) * c) < 0.75 && Math.abs((cam.x - x) * c - (cam.z - z) * s) < 1
        const towards = ((x - cam.x) * ahead.x + (z - cam.z) * ahead.z) / (level * (by || 1))
        const called = (look ? by < 2.9 + slack : through || (by < 2.7 + 0.5 * slack && towards > 0.55)) || crowd.some((q) => Math.hypot(q.x - x, q.z - z) < 1.9 + slack * 0.9) || (!!look && crossed(p, cam, look))
        p.held = called ? (look ? 1.6 : 0.3) : Math.max(0, p.held - dt)
        const want = (p.want = called || (p.held > 0 && !snap) ? 1 : 0)
        const was = p.open
        // A door that has arrived stays where it is, or it would creak at every frame.
        p.open = snap || want === was ? want : want > was ? Math.min(1, was + dt * 3.4) : Math.max(0, was - dt * 2.4)
        if (!snap && by < 6 && ((was === 0 && p.open > 0) || (was === 1 && p.open < 1))) moved = { id: p.place.id, opening: p.open > was }
        const swing = (1 - (1 - p.open) ** 2) * 1.72
        for (const l of p.leaves) l.pivot.rotation.y = -l.way * swing
        const seen = p.clear && by < 70 && frustum.intersectsSphere(p.ball)
        p.near.visible = seen && by < reach
        // A closed door across the street is part of the house.
        p.far.visible = seen && by >= reach && p.open > 0
        for (const q of p.shut) q.visible = seen && by >= reach && !p.open
      }
      return moved
    },
    /** Every door as it stands closed, seen from afar. */
    closed(matte: T.Material) {
      const out: [name: string, geo: T.BufferGeometry][] = []
      for (const p of list) {
        p.far.updateMatrixWorld(true)
        p.far.traverse((o) => {
          if (!(o instanceof T.Mesh)) return
          const from = o.geometry as T.BufferGeometry,
            { position, normal } = from.attributes,
            n_ = position.count
          const geo = new T.BufferGeometry(),
            at = new Float32Array(n_ * 3),
            up = new Int8Array(n_ * 4)
          turn.getNormalMatrix(o.matrixWorld)
          for (let i = 0; i < n_; i++) {
            v.fromBufferAttribute(position, i).applyMatrix4(o.matrixWorld).toArray(at, i * 3)
            n.fromBufferAttribute(normal, i).applyMatrix3(turn).normalize()
            up.set([Math.round(n.x * 127), Math.round(n.y * 127), Math.round(n.z * 127)], i * 4)
          }
          geo.setIndex(from.index)
          geo.setAttribute('position', new T.BufferAttribute(at, 3))
          geo.setAttribute('normal', new T.BufferAttribute(up, 4, true))
          geo.setAttribute('uv', new T.BufferAttribute(new Float32Array(n_ * 2), 2))
          for (const key of ['tone', 'lamp', 'from']) geo.setAttribute(key, from.attributes[key])
          out.push([(o.material === matte ? 'plain' : 'glow') + ':shut:' + p.place.id, geo])
        })
      }
      return out
    },
    /** Lets someone else decide what is hidden behind a house. */
    veil(add: (box: T.Box3, show: (seen: boolean) => void) => void) {
      for (const p of list) add(new T.Box3().setFromCenterAndSize(p.ball.center, new T.Vector3(3.6, 3.6, 3.6)), (seen) => (p.clear = seen))
    },
    opened: (id: PlaceId) => list.find((p) => p.place.id === id)?.open ?? 1,
  }
}
