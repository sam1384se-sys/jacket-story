import * as T from 'three'
import type { Kit, Placing } from './homes'
import { finishOf } from './relief'
import { createGaze, createSwarm, crowd, type Crowd } from './swarm'

// Everything within reach of the player is drawn from one shared copy of its
// model. Each copy keeps the colour and direction of the light that falls on it.
type Copy = { matrix: T.Matrix4; ball: T.Sphere; hue: T.Color; light: T.Color; from: T.Vector3; i: number; j: number; seen: boolean }
type Batch = { copies: Copy[]; close: Copy[]; crowd: Crowd; shown: Copy[]; list: Copy[] }
const extras = ['hue', 'light', 'from'] as const

export const hungVertex = /* glsl */ `
attribute vec4 paint; attribute vec3 hue,light,from;
varying vec3 vWorld; varying vec3 vN; varying vec3 vTone; varying vec4 vLamp; varying vec2 vMap; varying vec4 vFrom;
void main(){
  vec4 w=instanceMatrix*vec4(position,1.);
  vWorld=w.xyz; vN=normalize(mat3(instanceMatrix)*normal);
  float how=floor(paint.a*65535.+.5);
  vTone=paint.rgb*mix(vec3(1.),hue,mod(how,2.)); vFrom=vec4(from,floor(how*.5));
  vLamp=vec4(light*(.22+.78*max(0.,dot(vN,from))),1.); vMap=vec2(0.);
  gl_Position=projectionMatrix*viewMatrix*w;
}`

export const same = <A>(a: readonly A[], b: readonly A[]) => {
  if (a.length !== b.length) return false
  for (let i = a.length; i--; ) if (a[i] !== b[i]) return false
  return true
}
const v = new T.Vector3(),
  n = new T.Vector3(),
  c = new T.Color(),
  nm = new T.Matrix3()
// Join the parts of a model. The alpha of a vertex holds its finish, and in the
// lowest bit whether it takes the dye.
export function join(model: T.Object3D, glow: boolean) {
  const position: number[] = [],
    normal: number[] = [],
    paint: number[] = [],
    index: number[] = []
  model.updateWorldMatrix(true, true)
  model.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    const name = (o.material as T.Material).name
    if ((name === 'glow') !== glow) return
    const how = 2 * finishOf(name.replace('tint-', '')) + (name.startsWith('tint-') ? 1 : 0)
    const { position: p, normal: q, color } = o.geometry.attributes,
      first = position.length / 3
    nm.getNormalMatrix(o.matrixWorld)
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld)
      n.fromBufferAttribute(q, i).applyMatrix3(nm).normalize()
      c.setRGB(color.getX(i), color.getY(i), color.getZ(i))
      position.push(v.x, v.y, v.z)
      normal.push(n.x * 127, n.y * 127, n.z * 127, 0)
      paint.push(c.r, c.g, c.b, how / 65535)
    }
    for (let i = 0; i < o.geometry.index!.count; i++) index.push(first + o.geometry.index!.getX(i))
  })
  if (!index.length) return null
  const geo = new T.BufferGeometry()
  geo.setIndex(index)
  geo.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geo.setAttribute('normal', new T.BufferAttribute(Int8Array.from(normal, Math.round), 4, true))
  geo.setAttribute('paint', new T.BufferAttribute(Uint16Array.from(paint, (x) => Math.round(Math.min(1, x) * 65535)), 4, true))
  geo.computeBoundingSphere()
  return geo
}

export function createHung(scene: T.Scene, kit: Kit, matte: T.Material, shiny: T.Material, lamp: (p: T.Vector3, colour: T.Color, from: T.Vector3) => void) {
  const waiting = new Map<string, Copy[]>()
  const batches: Batch[] = []
  const gaze = createGaze()
  const swarms = [createSwarm(scene, 'hung', matte, extras), createSwarm(scene, 'hung lamps', shiny, extras)]
  let stale = true
  return {
    add(p: Placing, matrix: T.Matrix4, i: number, j: number) {
      const at = new T.Vector3(p.x + 0.5 * Math.sin(p.yaw), p.y + 0.2, p.z + 0.5 * Math.cos(p.yaw))
      const copy: Copy = { matrix: matrix.clone(), ball: new T.Sphere(), hue: new T.Color(p.tint), light: new T.Color(), from: new T.Vector3(), i, j, seen: true }
      lamp(at, copy.light, copy.from)
      waiting.set(p.name, [...(waiting.get(p.name) ?? []), copy])
    },
    build() {
      for (const [name, copies] of waiting) {
        const geos = [false, true].map((glow) => join(kit.get(name)!, glow))
        const whole = geos[0]!.boundingSphere!
        for (const q of copies) q.ball.copy(whole).applyMatrix4(q.matrix)
        const batch: Batch = { copies, close: [], crowd: crowd(copies.length, extras), shown: [], list: [] }
        geos.forEach((geo, k) => geo && swarms[k].add(geo, batch.crowd))
        batches.push(batch)
      }
      waiting.clear()
    },
    /** Lets someone else decide what is hidden behind a house. */
    veil(add: (box: T.Box3, show: (seen: boolean) => void) => void) {
      for (const b of batches) for (const q of b.copies) add(q.ball.getBoundingBox(new T.Box3()), (seen) => {
        if (q.seen !== seen) stale = true
        q.seen = seen
      })
    },
    /** Another part of the town has come within reach. */
    moved: () => void (stale = true),
    draw(camera: T.Camera, near: (i: number, j: number) => boolean) {
      if (!gaze.turned(camera, stale)) return
      for (const b of batches) {
        if (stale) b.close = b.copies.filter((q) => q.seen && near(q.i, q.j))
        const list = b.list
        list.length = 0
        for (const q of b.close) if (gaze.ahead(q.ball)) list.push(q)
        if (same(list, b.shown)) continue
        b.list = b.shown
        b.shown = list
        const { data } = b.crowd
        for (let k = 0; k < list.length; k++) {
          const q = list[k],
            at = k * 25
          q.matrix.toArray(data, at)
          q.hue.toArray(data, at + 16)
          q.light.toArray(data, at + 19)
          q.from.toArray(data, at + 22)
        }
        b.crowd.count = list.length
        b.crowd.stale = true
      }
      stale = false
    },
  }
}
