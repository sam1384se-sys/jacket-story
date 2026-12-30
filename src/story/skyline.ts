import * as T from 'three'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { join, same } from './hung'
import { createGaze, createSwarm, crowd, type Crowd } from './swarm'
import type { Box } from '../sim'
import { half, houses } from './world'

// The town goes on behind its last street. Six buildings from tools/skyline.py
// stand there in three rows, each in the detail that its distance deserves.
export type Skyline = Map<string, T.Object3D>
export async function loadSkyline(): Promise<Skyline> {
  const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(import.meta.env.BASE_URL + 'skyline.glb')
  return new Map([...scene.children].map((o) => [o.name, o]))
}

export const farVertex = /* glsl */ `
attribute vec4 paint; attribute vec3 hue;
varying vec3 vWorld; varying vec3 vN; varying vec3 vTone; varying vec4 vLamp; varying vec2 vMap; varying vec4 vFrom;
void main(){
  vec4 w=instanceMatrix*vec4(position,1.);
  vWorld=w.xyz; vN=normalize(mat3(instanceMatrix)*normal); vMap=vec2(0.);
  #ifdef PANE
    // Each window keeps its own hours, whichever copy of the house it is in.
    float dice=fract(paint.r*37.7+instanceMatrix[3].x*.731+instanceMatrix[3].z*.373);
    vTone=dice>.66?mix(vec3(1.,.55,.2),vec3(1.,.82,.52),paint.g)*(.5+.5*fract(dice*13.)):vec3(.035,.07,.125);
    vLamp=vec4(0.); vFrom=vec4(0.);
  #else
    float how=floor(paint.a*65535.+.5);
    vTone=paint.rgb*mix(vec3(1.),hue,mod(how,2.)); vFrom=vec4(0.,0.,0.,floor(how*.5));
    // Street lamps that nobody sees still warm the lower floors.
    vLamp=vec4(vec3(1.,.55,.24)*.62*exp(-max(0.,w.y)*.24),1.);
  #endif
  gl_Position=projectionMatrix*viewMatrix*w;
}`

type Copy = { matrix: T.Matrix4; ball: T.Sphere; hue: T.Color; x: number; z: number; top: number; level: number }
type Batch = { copies: Copy[]; levels: { crowd: Crowd | null; shown: Copy[]; list: Copy[] }[] }

let seed = 7741
const rnd = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
const pick = <A>(a: readonly A[]) => a[Math.floor(rnd() * a.length)]
const clays = [0xa86a4c, 0x9c6a50, 0xb58a63, 0xc9b492, 0xd4c39d, 0x8f7462, 0xb9a88c] as const
const plains = [0xb9b2a4, 0xc9b99a, 0xaeb6bb, 0xd1cabb, 0xa79d92] as const
const wide = { house: 9.6, cottage: 11.8, four: 12.6, six: 15.4, shops: 14, tower: 17 }
type Name = keyof typeof wide

export function createSkyline(scene: T.Scene, models: Skyline, matte: T.Material, panes: T.Material, haze: T.Texture, shops: (Box & { h: number })[]) {
  const batches = new Map<string, Batch>()
  const at = new T.Object3D()
  function put(name: string, x: number, y: number, z: number, yaw: number, hue: number, scale = 1) {
    at.position.set(x, y, z)
    at.rotation.set(0, yaw, 0)
    at.scale.setScalar(scale)
    at.updateMatrix()
    const b = batches.get(name) ?? { copies: [], levels: [] }
    batches.set(name, b)
    b.copies.push({ matrix: at.matrix.clone(), ball: new T.Sphere(), hue: new T.Color(hue), x, z, top: 99, level: 9 })
  }
  // Rows of houses look at the town over a road of their own.
  const lamps: number[] = []
  const rows: [away: number, names: readonly Name[], rough: number][] = [
    [0, ['house', 'cottage', 'shops', 'house', 'four'], 1.6],
    [17, ['six', 'four', 'tower', 'six', 'four', 'shops'], 3],
    [37, ['tower', 'six', 'tower', 'tower', 'six'], 6],
  ]
  for (const [away, names, rough] of rows) {
    const X = 71.5 + away,
      Z = 61.5 + away
    for (let side = 0; side < 4; side++) {
      const across = side < 2,
        reach = across ? X - 6 : Z - 6
      for (let u = -reach; u < reach; ) {
        const name = pick(names),
          w = wide[name] + rnd() * 2.4
        const v = (rnd() - 0.5) * rough,
          c = u + w / 2
        const x = across ? c : (side === 2 ? -1 : 1) * (X + v),
          z = across ? (side === 0 ? -1 : 1) * (Z + v) : c
        const yaw = [0, Math.PI, Math.PI / 2, -Math.PI / 2][side]
        put(name, x, -0.3, z, yaw, name === 'six' || name === 'tower' ? pick(plains) : pick(clays), (away > 30 ? 1.1 : 0.96) + rnd() * (away > 30 ? 0.3 : 0.12))
        if (rnd() < 0.7) lamps.push(x - Math.sin(-yaw) * 8.4 + (across ? w / 2 : 0), 3.6, z + Math.cos(yaw) * 8.4 + (across ? 0 : w / 2))
        u += w
      }
    }
  }
  // The roofs of the neighbourhood itself are lived on as well.
  for (const b of [...houses, ...shops]) {
    // The crane shots of the story start low over the southern roofs.
    if (!b.h || Math.min(b.w, b.d) < 6.8 || (b.z > 38 && b.x > -36 && b.x < 16)) continue
    const long = b.d > b.w ? Math.PI / 2 : 0
    put(rnd() < 0.5 ? 'roof' : 'roofs', b.x + (rnd() - 0.5) * (b.w - 6.8), b.h + 0.3, b.z + (rnd() - 0.5) * (b.d - 6.8), long + (rnd() < 0.5 ? Math.PI : 0), pick(clays))
  }
  const swarms = [createSwarm(scene, 'beyond', matte, ['hue']), createSwarm(scene, 'beyond windows', panes, ['hue'])]
  for (const [name, b] of batches) {
    for (let level = 0; level < 3; level++) {
      const model = models.get(level ? name + '-' + level : name)
      if (!model) {
        b.levels.push({ crowd: null, shown: [], list: [] })
        continue
      }
      const herd = crowd(b.copies.length, ['hue'])
      const geos = [false, true].flatMap((glow) => {
        const geo = join(model, glow)
        if (geo) swarms[Number(glow)].add(geo, herd)
        return geo ? [geo] : []
      })
      b.levels.push({ crowd: herd, shown: [], list: [] })
      for (const q of b.copies) if (!q.ball.radius || q.ball.radius < 0) {
        const geo = geos[0]
        geo.computeBoundingBox()
        q.ball.copy(geo.boundingSphere!).applyMatrix4(q.matrix)
        q.top = q.matrix.elements[13] + geo.boundingBox!.max.y * q.matrix.elements[5]
      }
    }
  }
  // Fields of snow between and behind them.
  {
    const geo = new T.PlaneGeometry(420, 420, 12, 12).rotateX(-Math.PI / 2)
    const n = geo.attributes.position.count
    geo.setAttribute('paint', new T.Float32BufferAttribute(Array.from({ length: n }, () => [0.62, 0.7, 0.84, 10 / 65535]).flat(), 4))
    geo.setAttribute('hue', new T.InstancedBufferAttribute(new Float32Array([1, 1, 1]), 3))
    const field = new T.InstancedMesh(geo, matte, 1)
    // No corner of the grid may lie right under a camera in the main street.
    at.position.set(17.3, -0.42, 15.9)
    at.rotation.set(0, 0, 0)
    at.scale.setScalar(1)
    at.updateMatrix()
    field.setMatrixAt(0, at.matrix)
    field.frustumCulled = false
    scene.add(field)
  }
  const glow = new T.PointsMaterial({ map: haze, color: 0xffb765, size: 3.6, transparent: true, opacity: 0.5, blending: T.AdditiveBlending, depthWrite: false, fog: false })
  const lights = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(lamps, 3)), glow)
  lights.frustumCulled = false
  scene.add(lights)

  const gaze = createGaze()
  let murky = false,
    was = -1
  return {
    /** clear: 0 in a storm, 1 on a clear night. power dims the street lamps. */
    draw(camera: T.PerspectiveCamera, now: number, clear: number, power: number) {
      lights.visible = clear > 0.2 && power > 0.05
      glow.opacity = 0.5 * power * clear
      const changed = murky !== clear < 0.2 || was !== now
      murky = clear < 0.2
      was = now
      if (!gaze.turned(camera, changed)) return
      const eye = camera.position,
        inTown = eye.y < 3 && Math.abs(eye.x) < half.x && Math.abs(eye.z) < half.z
      // Seen from a street, the closed houses at the edge hide what is lower.
      const hidden = (q: Copy) => {
        const dx = q.x - eye.x,
          dz = q.z - eye.z,
          d = Math.hypot(dx, dz)
        const t = Math.min(dx ? (Math.sign(dx) * (half.x + 1) - eye.x) / dx : 9, dz ? (Math.sign(dz) * (half.z + 1) - eye.z) / dz : 9)
        if (t >= 1) return false
        const gap = eye.x + dx * t < -half.x && Math.abs(eye.z + dz * t) < 14
        return !gap && (q.top - eye.y) / Math.max(1, d - 9) < 3.6 / (t * d)
      }
      // A narrow lens brings things closer.
      const lens = camera.fov / 66
      for (const b of batches.values()) {
        for (const l of b.levels) l.list.length = 0
        for (const q of b.copies) {
          const d = Math.hypot(q.x - camera.position.x, q.ball.center.y - camera.position.y, q.z - camera.position.z) * lens
          if ((clear < 0.2 && d > 60) || !gaze.ahead(q.ball) || (inTown && hidden(q))) continue
          // A little slack keeps a house from flickering between two models.
          const near = [6, 10, 19][now],
            mid = [15, 26, 42][now]
          let level = d < near ? 0 : d < mid ? 1 : 2
          if (level > q.level && q.level < 2 && d < (q.level ? mid : near) + 3) level = q.level
          q.level = level
          while (!b.levels[level].crowd) level++
          b.levels[level].list.push(q)
        }
        b.levels.forEach((l) => {
          const { crowd } = l
          if (!crowd) return
          const list = l.list
          if (same(list, l.shown)) return
          l.list = l.shown
          l.shown = list
          list.forEach((q, i) => {
            q.matrix.toArray(crowd.data, i * 19)
            q.hue.toArray(crowd.data, i * 19 + 16)
          })
          crowd.count = list.length
          crowd.stale = true
        })
      }
    },
  }
}
