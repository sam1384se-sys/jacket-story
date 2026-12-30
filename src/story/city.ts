import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { china, copper, dormant, fade, glow, group, bake, ball, box, brass, cyl, iron, ivory, knit, lit, pi, pipe, plane, ring, type Mats, mesh } from '../kit'
import { maps } from '../winter'
import type { createInspector } from '../inspector'
import { cast } from './cast'
import { chapters } from './chapters'
import { patrolLooks, person, type Person, type Portraits } from './people'
import { barrels, frame, homeGate, isDen, K, lamps, placeAt, places, props, solids, type Place, type PlaceId, type Solid } from './world'
import { jackets, type Street } from './street'
import type { Who } from './chapters'
import { furnish, trim } from './furniture'
import { dressHouses, manholes, type Kit, type Pane } from './homes'
import { createFlakes, lights, nearby } from '../flakes'
import { createPrints } from '../prints'
import { createGleam, type Beacon, type Beam } from './gleam'
import { grid, roadAt, snowAt, swell } from './snowfield'
import { createSkyline, farVertex, type Skyline } from './skyline'
import { createHung, hungVertex, join } from './hung'
import { finishOf, reliefOf, reliefStack, surfaces, townFragment } from './relief'
import { createPanes, inset, type Glass } from './panes'
import { createDirector } from './director'
import { createParlour } from './parlour'
import { createNote } from './note'
import { createCalendars } from './calendars'
import { createSoon } from './soon'
import { createVeil } from './veil'
import { createSparks, together, type Piece } from './batch'
import { level, ps4, release } from '../level'
import { createMirrors, type Wing } from './mirrors'
import { createBeam } from './beam'
import { createSelf } from '../self'
import { createPlates, type Car, type Parked } from './plates'
import { createHomeGate } from './homegate'
import { thing } from './things'
import { createPortals, facing, gateOf } from './portals'

// Static lamp light is baked into the vertices once. The blackout, the dawn,
// the fires and the pocket torch remain live in one small shader, which keeps
// a whole neighbourhood lighter to draw than a single room with point lights.
type Bucket = 'plain' | 'brick' | 'snow' | 'wood' | 'floor' | 'tile' | 'paper' | 'rug' | 'ice' | 'glow'
const scaleOf: Record<Bucket, number> = { plain: 1, brick: 2.4, snow: 3.4, wood: 1.05, floor: 2.2, tile: 0.64, paper: 1.2, rug: 1, ice: 2.4, glow: 1 }
const vertex = /* glsl */ `
attribute vec4 lamp;
attribute vec3 tone;
attribute vec4 from;
varying vec3 vWorld; varying vec3 vN; varying vec3 vTone; varying vec4 vLamp; varying vec2 vMap; varying vec4 vFrom;
void main(){
  vec4 w=modelMatrix*vec4(position,1.);
  vWorld=w.xyz; vN=normalize(mat3(modelMatrix)*normal); vTone=tone; vLamp=lamp; vMap=uv; vFrom=vec4(from.xyz,from.w*127.);
  gl_Position=projectionMatrix*viewMatrix*w;
}`
// Everything that throws baked light on the street.
const posts = [
  ...lamps.filter((l) => l.r > 7).map((l) => ({ ...l, k: 1.05 })),
]
class Store {
  position: number[] = []
  normal: number[] = []
  uv: number[] = []
  tone: number[] = []
  lamp: number[] = []
  from: number[] = []
  index: number[] = []
}
const cell = 22,
  plot = 11
const color = new T.Color()
const soft = new T.Color(0xfff2e2)
function litAt(x: number, y: number, z: number, nx: number, ny: number, nz: number, room: Place | null, out: number[], from: number[], finish = 0) {
  let r = 0,
    g = 0,
    b = 0,
    fx = 0,
    fy = 0,
    fz = 0
  // Where the light comes from, and how much of it agrees on that.
  const note = (f: number, dx: number, dy: number, dz: number, d: number) => {
    fx += (f * dx) / d
    fy += (f * dy) / d
    fz += (f * dz) / d
    all += f
  }
  let all = 0
  const aim = () => from.push(all ? fx / all : 0, all ? fy / all : 0, all ? fz / all : 0, finish)
  if (room && !room.yard) {
    // One warm ceiling lamp per room, with soft bounce from the walls.
    color.setHex(room.light).lerp(soft, 0.42)
    const big = Math.max(room.w, room.d) > 13
    const along = room.w > room.d ? 'x' : 'z'
    for (const s of big ? [-0.26, 0.26] : [0]) {
      const dx = room.x + (along === 'x' ? s * room.w : 0) - x,
        dy = 2.85 - y,
        dz = room.z + (along === 'z' ? s * room.d : 0) - z
      const d = Math.hypot(dx, dy, dz) || 1
      const f = (0.3 + 0.7 * Math.max(0, (nx * dx + ny * dy + nz * dz) / d)) / (0.42 + 0.05 * d * d)
      r += color.r * f * 1.35
      g += color.g * f * 1.35
      b += color.b * f * 1.35
      note(1 / (0.42 + 0.05 * d * d), dx, dy, dz, d)
    }
    out.push(r, g, b, 0)
    aim()
    return
  }
  for (const l of posts) {
    const dx = l.x - x,
      dy = l.y - y,
      dz = l.z - z
    const d = Math.hypot(dx, dy, dz)
    if (d > l.r) continue
    const f = (1 - d / l.r) ** 2 * (0.22 + 0.78 * Math.max(0, (nx * dx + ny * dy + nz * dz) / (d || 1))) * l.k
    color.setHex(l.c)
    r += color.r * f
    g += color.g * f
    b += color.b * f
    note((1 - d / l.r) ** 2 * l.k, dx, dy, dz, d || 1)
  }
  // Light spills from the open shop doors onto the pavement.
  for (const id in places) {
    const p = places[id as PlaceId]
    if (p.yard) continue
    const dx = p.door.x - x,
      dz = p.door.z - z,
      d = Math.hypot(dx, dz, y - 1)
    if (d > 7.5) continue
    const f = (1 - d / 7.5) ** 2 * 1.05
    color.setHex(p.light)
    r += color.r * f
    g += color.g * f
    b += color.b * f
    note(f, dx, 1 - y, dz, d || 1)
  }
  out.push(r, g, b, 1)
  aim()
}

// The same street light for a whole model: its sum, and where most comes from.
// From this night on, two frames in the office stay empty.
const framed = chapters.findIndex((c) => c.steps.some((s) => s.t === 'scene' && s.id === 'frames'))
function lampOn(p: T.Vector3, sum: T.Color, from: T.Vector3) {
  sum.setRGB(0, 0, 0)
  const add = (x: number, y: number, z: number, reach: number, power: number, hex: number) => {
    const d = Math.hypot(x - p.x, y - p.y, z - p.z)
    if (d > reach) return
    const f = (1 - d / reach) ** 2 * power
    sum.add(color.setHex(hex).multiplyScalar(f))
    from.x += (f * (x - p.x)) / (d || 1)
    from.y += (f * (y - p.y)) / (d || 1)
    from.z += (f * (z - p.z)) / (d || 1)
  }
  for (const l of posts) add(l.x, l.y, l.z, l.r, l.k, l.c)
  for (const id in places) if (!places[id as PlaceId].yard) add(places[id as PlaceId].door.x, 1, places[id as PlaceId].door.z, 7.5, 1.05, places[id as PlaceId].light)
  if (from.lengthSq()) from.normalize()
}

export function createCity(
  renderer: T.WebGLRenderer,
  camera: T.PerspectiveCamera,
  m: Mats,
  actor: Awaited<ReturnType<typeof createInspector>>,
  environment: T.Texture | null,
  portraits: Portraits,
  kit: Kit,
  beyond: Skyline,
  onDoor: (id: PlaceId | 'home', opening: boolean) => void = () => {},
) {
  const scene = new T.Scene()
  scene.environment = environment
  scene.environmentIntensity = 0.16
  const white = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1)
  white.colorSpace = T.SRGBColorSpace
  white.needsUpdate = true
  const wrap = (t: T.Texture | null) => {
    if (!t) return white
    const c = t.clone()
    c.wrapS = c.wrapT = T.RepeatWrapping
    c.needsUpdate = true
    return c
  }
  // A clean patch of the courtyard's own snow, without its house and lamps.
  const packed = () => {
    const c = document.createElement('canvas')
    c.width = c.height = 512
    c.getContext('2d')!.drawImage(maps.path.image as CanvasImageSource, 470, 770, 330, 330, 0, 0, 512, 512)
    const t = new T.CanvasTexture(c)
    t.colorSpace = T.SRGBColorSpace
    t.wrapS = t.wrapT = T.MirroredRepeatWrapping
    t.anisotropy = 4
    return t
  }
  const textures: Record<Bucket, T.Texture> = {
    plain: white,
    glow: white,
    brick: surfaces.brick,
    snow: packed(),
    ice: wrap(maps.ice),
    wood: m.wood.map!,
    floor: m.floor.map!,
    tile: m.tile.map!,
    paper: m.paper.map!,
    rug: m.rug.map!,
  }
  const shared = {
    uSky: { value: new T.Color(0x3a5f96) },
    uGround: { value: new T.Color(0x182437) },
    uMoon: { value: new T.Color(0x5b86c6) },
    uMoonDir: { value: new T.Vector3(-0.42, 0.72, -0.55).normalize() },
    uFog: { value: new T.Color(0x26405f) },
    uLook: { value: new T.Vector3() },
    uFire: { value: [0, 1, 2, 3].map(() => new T.Vector4()) },
    uDense: { value: 0.021 },
    uPower: { value: 1 },
    uTorch: { value: 0 },
    uWave: { value: new T.Vector4() },
    uTime: { value: 0 },
    uBlow: { value: new T.Vector3() },
    uWind: { value: new T.Vector2(1, 0.4) },
    uGust: { value: 0.4 },
  }
  // Depth, change of roughness and shine, on the relief of the first house.
  const stack = reliefStack(m)
  const crust = reliefOf(textures.snow.image as CanvasImageSource, 2.6, 0.74, true)
  const plain = { ...(level.plain && { PLAIN: 1 }), ...(level.lean && { LEAN: 1 }) }
  // Plain surfaces have no relief. The shader does not ask for it either.
  const carved = (a: T.MeshStandardMaterial) => a.normalMap ?? surfaces.relief
  const cut: Partial<Record<Bucket, [T.Texture, number, number, number]>> = {
    brick: [surfaces.relief, 1, 0, 0.035],
    snow: [crust, 1, 0, 0.05],
    ice: [reliefOf(maps.ice.image as CanvasImageSource, 1.6, 0.3), 0.8, 0, 0.07],
    wood: [carved(m.wood), 0.95, 0, 0.04],
    floor: [carved(m.floor), 1.1, 0, 0.04],
    tile: [carved(m.tile), 1.1, -0.06, 0.05],
    paper: [carved(m.paper), 1.2, 0, 0.035],
    rug: [carved(m.rug), 1, 0, 0.02],
  }
  const surface = (k: Bucket) =>
    new T.ShaderMaterial({
      uniforms: { ...shared, map: { value: textures[k] }, uGlow: { value: k === 'glow' ? 1 : 0 }, relief: { value: cut[k]?.[0] ?? stack }, uFinish: { value: new T.Vector3(...(cut[k]?.slice(1) ?? [0, 0, 0]) as number[]) }, ...(k === 'snow' && { uField: { value: surfaces.field }, uRuts: { value: surfaces.ruts } }) },
      defines: { ...(cut[k] ? {} : { BOX: 1 }), ...plain, ...(k === 'snow' && { FIELD: 1 }) },
      vertexShader: vertex,
      fragmentShader: townFragment,
    })
  const materials = Object.fromEntries((Object.keys(textures) as Bucket[]).map((k) => [k, surface(k)])) as Record<Bucket, T.ShaderMaterial>
  const snowy = new T.MeshStandardMaterial({ color: 0xdce9f8 })
  const chunks = new Map<string, Store>()
  // Furniture is batched per room, so a far room costs nothing.
  let zone: string | null = null
  // Details on the street have a light copy for afar, in plots of their own.
  let layer: string | null = null
  function store(bucket: Bucket, x: number, z: number) {
    const key = zone ? bucket + ':in:' + zone : layer ? bucket + ':far:' + layer : bucket + ':' + Math.floor((x + 66) / cell) + ':' + Math.floor((z + 55) / cell)
    let s = chunks.get(key)
    if (!s) chunks.set(key, (s = new Store()))
    return s
  }
  const c = new T.Color()
  const bucketOf = ['plain', 'brick', 'snow', 'ice', 'wood', 'tile', 'glow'] as const
  // One quad, cut finely enough for a pool of lamp light to land on it.
  function face(bucket: Bucket, tone: T.Color, o: number[], u: number[], w: number[], n: number[], room: Place | null, cut: number) {
    const lu = Math.hypot(u[0], u[1], u[2]),
      lw = Math.hypot(w[0], w[1], w[2])
    const nu = Math.max(1, Math.min(14, Math.ceil(lu / cut))),
      nw = Math.max(1, Math.min(14, Math.ceil(lw / cut)))
    const k = scaleOf[bucket]
    const s = store(bucket, o[0] + (u[0] + w[0]) / 2, o[2] + (u[2] + w[2]) / 2)
    const first = s.position.length / 3
    const at = (i: number, j: number) => {
      const a = i / nu,
        b = j / nw
      const x = o[0] + u[0] * a + w[0] * b,
        y = o[1] + u[1] * a + w[1] * b,
        z = o[2] + u[2] * a + w[2] * b
      s.position.push(x, y, z)
      s.normal.push(n[0], n[1], n[2])
      const p = Math.abs(n[1]) > 0.6 ? [x, z] : Math.abs(n[0]) > 0.6 ? [z, y] : [x, y]
      s.uv.push(p[0] / k, p[1] / k)
      // Contact shade where a wall meets the ground.
      const ao = n[1] > 0.5 ? 1 : 0.66 + 0.34 * Math.min(1, y / 0.9)
      s.tone.push(tone.r * ao, tone.g * ao, tone.b * ao)
      litAt(x, y, z, n[0], n[1], n[2], room, s.lamp, s.from, bucket === 'plain' ? finishOf(room && cut > 1 ? 'plaster' : 'paint') : 0)
    }
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nw; j++) at(i, j)
    for (let i = 0; i < nu; i++)
      for (let j = 0; j < nw; j++) {
        const q = first + i * (nw + 1) + j,
          r = q + nw + 1
        s.index.push(q, r, r + 1, q, r + 1, q + 1)
      }
  }
  const papers: Partial<Record<PlaceId, number>> = { nane: 0xf3b9a2, teahouse: 0xe0a474, radio: 0xb6a0e0, school: 0xe7d7a4, office: 0xffffff, bakery: 0xf0cfa0 }
  const cabin = K.Tile
  const kilns = [[2.9, 3, 3], [3.9, 6.2, 5.8], [2.5, 3.3, 3.6], [3.6, 6.4, 7]] as const
  // A pane has a module of its own.
  const isPane = (s: Solid) => !!s.ghost && s.y1 - s.y0 > 1.2 && s.y1 - s.y0 < 1.5 && Math.min(s.w, s.d) < 0.08 && Math.max(s.w, s.d) > 1
  // A wall with an opening is laid in four parts that still count as one.
  function solidMesh(s: Solid, whole_ = s) {
    if (isPane(s)) return
    if (s.hole) {
      const o = s.hole,
        wide = s.w > s.d
      const part = (from: number, to: number, y0: number, y1: number) => solidMesh({ ...s, hole: undefined, y0, y1, ...(wide ? { x: (from + to) / 2, w: to - from } : { z: (from + to) / 2, d: to - from }) }, s)
      const [mid, half_, at, span] = wide ? [s.x, s.w / 2, o.x, o.w / 2] : [s.z, s.d / 2, o.z, o.d / 2]
      part(mid - half_, at - span, s.y0, s.y1)
      part(at + span, mid + half_, s.y0, s.y1)
      part(at - span, at + span, s.y0, o.y0)
      part(at - span, at + span, o.y1, s.y1)
      return
    }
    const pierced = whole_ !== s
    const { x, z, w, d, y0, y1 } = s
    const hw = w / 2,
      hd = d / 2,
      h = y1 - y0
    const cut = pierced ? 1.2 : Math.max(w, d, h) > 3 ? 1.9 : 9
    const kind = bucketOf[s.k]
    const sides: [number[], number[], number[], number[]][] = [
      [[x - hw, y0, z + hd], [w, 0, 0], [0, h, 0], [0, 0, 1]],
      [[x + hw, y0, z - hd], [-w, 0, 0], [0, h, 0], [0, 0, -1]],
      [[x + hw, y0, z + hd], [0, 0, -d], [0, h, 0], [1, 0, 0]],
      [[x - hw, y0, z - hd], [0, 0, d], [0, h, 0], [-1, 0, 0]],
      [[x - hw, y1, z + hd], [w, 0, 0], [0, 0, -d], [0, 1, 0]],
    ]
    if (y0 > 0.1) sides.push([[x - hw, y0, z - hd], [w, 0, 0], [0, 0, d], [0, -1, 0]])
    for (const [o, u, v, n] of sides) {
      // The edge of a floor lies flush with the outer wall.
      if (y1 < 0.05 && n[1] < 1) continue
      const mid = { x: o[0] + (u[0] + v[0]) / 2 + n[0] * 0.22, z: o[2] + (u[2] + v[2]) / 2 + n[2] * 0.22 }
      // Walls may run past the end of a room. Judge by the middle of the face.
      const low = y0 < 3.2 && !(n[1] > 0 && y1 > 3.2)
      const room = low || (n[1] < 0 && y0 < 3.5) ? placeAt(mid) : null
      const inside = room && !room.yard
      let bucket: Bucket = kind
      c.setHex(s.c)
      if (kind === 'brick' && ((inside && Math.hypot(u[0], u[2]) < 0.35) || (pierced && Math.abs(n[1]) > 0.5))) {
        // The reveal of a doorway is painted like its door frame, the one of a window like its board.
        bucket = 'plain'
        c.setHex(pierced && Math.abs(u[1] + v[1]) !== whole_.y1 - whole_.y0 ? 0xd9cdb8 : 0x6b5442)
      } else if (inside && kind === 'brick' && whole_.y1 > 3 && whole_.y1 < 5) {
        bucket = papers[room.id] ? 'paper' : 'plain'
        c.setHex(papers[room.id] ?? (room.id === 'warehouse' || room.id === 'workshop' ? 0x6c7680 : 0xbfd4d2))
      } else if (inside && s.y1 < 0.05) bucket = kind === 'tile' ? 'tile' : 'floor'
      if (bucket === 'floor') c.setHex(0xffffff)
      else if (bucket === 'paper') c.multiplyScalar(1.9)
      else if (bucket === 'tile') c.lerp(new T.Color(0xffffff), 0.6)
      else if (bucket === 'brick') {
        // Red brick for some houses, the pale yellow brick of Tehran for others.
        const kiln = kilns[Math.abs(Math.round(whole_.x * 7 + whole_.z * 13)) % kilns.length]
        c.setHex(0x8b97aa).lerp(new T.Color(s.c), 0.35)
        c.r *= kiln[0]
        c.g *= kiln[1]
        c.b *= kiln[2]
      }
      else if (bucket === 'wood') c.lerp(new T.Color(0xe5b893), 0.6)
      if (kind !== 'snow' && h > 0.3 && h < 0.8 && y0 > 0.6 && y0 < 1.2 && !room && s.k === cabin) {
        bucket = 'plain'
        c.setHex(0x1b2a3b)
      }
      face(bucket, c, o, u, v, n, room, cut)
    }
  }
  // Models assembled from the original toolkit keep their proportions and
  // paint. Their colours move into the same baked batches.
  const dye = new T.Color()
  const metals = [brass, copper, iron] as T.Material[],
    glazes = [ivory, china] as T.Material[]
  function harvest(g: T.Object3D, room: Place | null = null, tint = 0xffffff) {
    g.updateWorldMatrix(true, true)
    const p = new T.Vector3(),
      n = new T.Vector3(),
      nm = new T.Matrix3()
    g.traverse((o) => {
      if (!(o instanceof T.Mesh)) return
      const mat = o.material as T.MeshStandardMaterial
      const geo = o.geometry as T.BufferGeometry
      const { position, normal, uv, color: paint } = geo.attributes
      // Blender's materials carry the name of the paint they want.
      const [dyed, name] = mat.name.startsWith('tint-') ? [true, mat.name.slice(5)] : [false, mat.name]
      const made: Bucket | null = !name ? null : name === 'wood' || name === 'glow' ? name : 'plain'
      const finish = made ? finishOf(name) : mat === knit ? 1 : metals.includes(mat) ? 2 : glazes.includes(mat) ? 4 : mat === snowy ? 5 : 0
      const shiny = made ? made === 'glow' : mat instanceof T.MeshBasicMaterial
      dye.setHex(dyed ? tint : 0xffffff)
      const bucket: Bucket = made ? made : shiny ? 'glow' : mat.map === m.wood.map ? 'wood' : mat.map === m.tile.map ? 'tile' : mat.map === m.rug.map ? 'rug' : mat.map === maps.ice ? 'ice' : mat.map === maps.path ? 'snow' : 'plain'
      nm.getNormalMatrix(o.matrixWorld)
      p.setFromMatrixPosition(o.matrixWorld)
      const s = store(bucket, p.x, p.z)
      const first = s.position.length / 3
      if (geo.index) for (let i = 0; i < geo.index.count; i++) s.index.push(first + geo.index.getX(i))
      else for (let i = 0; i < position.count; i++) s.index.push(first + i)
      for (let i = 0; i < position.count; i++) {
        p.fromBufferAttribute(position, i).applyMatrix4(o.matrixWorld)
        n.fromBufferAttribute(normal, i).applyMatrix3(nm).normalize()
        s.position.push(p.x, p.y, p.z)
        s.normal.push(n.x, n.y, n.z)
        if (uv) s.uv.push(uv.getX(i), uv.getY(i))
        else if (made === 'wood') s.uv.push((p.x + p.z) / 1.1, p.y / 1.1)
        else s.uv.push(p.x / 3.4, p.z / 3.4)
        c.copy(mat.color).multiply(dye)
        if (mat.vertexColors && paint) c.multiply(color.setRGB(paint.getX(i), paint.getY(i), paint.getZ(i)))
        if (made === 'wood') c.multiplyScalar(2.1)
        s.tone.push(c.r, c.g, c.b)
        if (shiny) {
          s.lamp.push(0, 0, 0, 0)
          s.from.push(0, 0, 0, 0)
        } else litAt(p.x, p.y, p.z, n.x, n.y, n.z, room, s.lamp, s.from, finish)
      }
    })
  }
  // Snow with trodden roads. The colour carries the tracks, the banks rise at the walls.
  function ground() {
    const step = grid,
      road = roadAt,
      height = swell
    for (let x = -63; x < 63; x += step)
      for (let z = -51; z < 51; z += step) {
        if (Math.abs(x) > 46 && Math.abs(z) > 11) continue
        const s = store('snow', x, z)
        for (const [a, b] of [[0, 1], [1, 1], [1, 0], [0, 1], [1, 0], [0, 0]]) {
          const px = x + a * step,
            pz = z + b * step
          // Bare dark earth below the floors, seen through a far doorway.
          const under = placeAt({ x: px, z: pz })
          const bare = under && !under.yard
          const y = height(px, pz) - (bare ? 0.09 : 0)
          const e = 0.3
          const nx = (height(px - e, pz) - height(px + e, pz)) / (2 * e),
            nz = (height(px, pz - e) - height(px, pz + e)) / (2 * e)
          const l = Math.hypot(nx, 1, nz)
          const r = road(px, pz)
          s.index.push(s.position.length / 3)
          s.position.push(px, y, pz)
          s.normal.push(nx / l, 1 / l, nz / l)
          s.uv.push(px / 3.4, pz / 3.4)
          if (bare) s.tone.push(0.2, 0.15, 0.13)
          else s.tone.push(0.98 - 0.34 * r, 1.05 - 0.33 * r, 1.16 - 0.32 * r)
          litAt(px, y, pz, nx / l, 1 / l, nz / l, null, s.lamp, s.from)
        }
      }
  }
  ground()
  for (const s of solids) {
    zone = null
    if (s.unseen) continue
    if (!s.f || s.f === 'oven') solidMesh(s)
    if (!s.f) continue
    const room = placeAt(s)
    zone = room?.id ?? null
    const g = group(new T.Group(), s.x, 0, s.z, s.r)
    const turned = Math.abs(Math.sin(s.r!)) > 0.5
    furnish(g, s.f, m, turned ? s.d : s.w, s.y1, turned ? s.w : s.d, s.c)
    harvest(g, room)
  }
  for (const p of Object.values(places)) {
    if (p.yard || p.id === 'office') continue
    zone = p.id
    const g = new T.Group()
    trim(p, solids, m, () => g)
    harvest(g, p)
  }
  zone = null
  // Soft contact shadows, in one draw for the whole town.
  {
    const quad: number[] = [],
      uv: number[] = []
    for (const s of solids) {
      if (!s.f || s.f === 'drape' || s.f === 'board') continue
      const y = placeAt(s)?.yard ? 0.012 : 0.037,
        a = s.w / 2 + 0.34,
        b = s.d / 2 + 0.34
      for (const [i, j] of [[-1, 1], [1, 1], [1, -1], [-1, 1], [1, -1], [-1, -1]]) {
        quad.push(s.x + i * a, y, s.z + j * b)
        uv.push(i / 2 + 0.5, j / 2 + 0.5)
      }
    }
    for (const c of props) {
      if (c.kind !== 'car') continue
      // Twice over: a wide soft one, and a dark one between the wheels.
      for (const [w, l] of [[2.75, 1.4], [2.35, 1]])
        for (const [i, j] of [[-1, 1], [1, 1], [1, -1], [-1, 1], [1, -1], [-1, -1]]) {
          const u = i * w, v = j * l
          quad.push(c.x + u * Math.cos(c.r) + v * Math.sin(c.r), 0.014, c.z - u * Math.sin(c.r) + v * Math.cos(c.r))
          uv.push(i / 2 + 0.5, j / 2 + 0.5)
        }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(quad, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    const under = new T.Mesh(geo, new T.MeshBasicMaterial({ map: fade, color: 0x07050b, transparent: true, opacity: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }))
    under.matrixAutoUpdate = false
    scene.add(under)
  }

  const panes: Pane[] = []
  const frost = lit(0x9fc6e8, 0.4)
  let seed = 3391
  const rnd = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  for (const p of props) {
    const g = group(new T.Group(), p.x, 0, p.z, p.r)
    const room = placeAt(p)
    switch (p.kind) {
      case 'tree':
        // tools/street.py grows them now. The dice still fall as often as before.
        for (let i = 0; i < 90; i++) rnd()
        break
      case 'heater': {
        // The house heater in miniature: enamel case, brass rails and a clay grate.
        box(g, 0x7a2018, 0, 0.42, 0, 0.92, 0.66, 0.4, 0.03)
        box(g, ivory, 0, 0.8, 0, 1.02, 0.07, 0.46, 0.02)
        box(g, 0x150c0a, 0, 0.42, 0.2, 0.78, 0.47, 0.02)
        const hot = room?.id === 'office' || room?.id === 'teahouse'
        for (let i = 0; i < 4; i++) box(g, hot ? lit([0xff7a22, 0xff9a35][i % 2], 1.25) : 0x4a2c22, 0, 0.25 + i * 0.1, 0.206, 0.68, 0.055, 0.02)
        for (let i = 0; i < 7; i++) box(g, iron, 0, 0.21 + i * 0.066, 0.23, 0.8, 0.012, 0.02)
        for (const s of [-1, 1]) box(g, brass, s * 0.44, 0.42, 0.21, 0.02, 0.6, 0.02)
        ball(g, brass, 0.3, 0.72, 0.21, 0.035, 0.035, 0.02, 12)
        break
      }
      case 'boiler':
        // «خانم‌بزرگ»
        ball(g, 0xb8653f, 0, 1.85, -0.02, 1.12, 0.92, 0.62, 28)
        for (const s of [-0.55, 0, 0.55]) ring(g, brass, s, 1.85, -0.02, s ? 0.62 : 0.93, 0.024, 0, pi / 2, 30).scale.set(0.66, 0.98, 1)
        // A fire door and a pressure gauge on both faces of the firebox.
        for (const f of [-1, 1]) {
          box(g, iron, 0, 0.72, f * 0.77, 0.98, 0.74, 0.05)
          box(g, lit(0xff7a26, 1.2), 0, 0.78, f * 0.8, 0.74, 0.38, 0.02)
          for (let i = -3; i < 4; i++) box(g, iron, i * 0.11, 0.78, f * 0.815, 0.025, 0.4, 0.02)
          for (const s of [-1, 1]) ball(g, brass, s * 0.44, 0.42, f * 0.8, 0.03, 0.03, 0.03, 8)
          ring(g, brass, 0.72, 1.5, f * 0.79, 0.2, 0.03, 0, 0)
          cyl(g, lit(0xffe9c0, 0.9), 0.72, 1.5, f * 0.78, 0.18, 0.18, 0.02, 20).rotation.x = pi / 2
          box(g, iron, 0.7, 1.54, f * 0.8, 0.02, 0.14, 0.01).rotation.z = 0.7
          pipe(g, brass, 0.045, [[-1.12, 0.1, f * 0.8], [-1.12, 1.35, f * 0.8], [-0.7, 1.75, f * 0.7]], 10)
        }
        for (const s of [-1, 1]) pipe(g, brass, 0.05, [[s * 0.7, 2.4, 0], [s * 1.6, 2.9, 0], [s * 3.4, 3, 0], [s * 5.6, 3, 0]], 14)
        break
      case 'mast':
        for (const [x, z] of [[-0.3, -0.3], [0.3, -0.3], [0, 0.35]]) pipe(g, iron, 0.03, [[x, 0, z], [x * 0.3, 5, z * 0.3], [0, 9.4, 0]], 5)
        for (let i = 0; i < 9; i++) ring(g, iron, 0, 0.8 + i, 0, 0.3 * (1 - i / 11), 0.013, pi / 2, 0, 3)
        ball(g, lit(0xff4a3a, 1.6), 0, 9.45, 0, 0.09, 0.09, 0.09, 10)
        break
    }
    harvest(g, room)
  }
  void frost
  // Every window of the town: its frame comes from Blender, its glass from panes.ts.
  const glass: Glass[] = []
  const shops = Object.values(places).filter((p) => !p.yard)
  for (const s of solids) {
    if (!isPane(s)) continue
    const wide = s.w > s.d
    const home = shops.find((q) => Math.abs(s.x - q.x) < q.w / 2 + 0.2 && Math.abs(s.z - q.z) < q.d / 2 + 0.2)
    const out = (() => {
      if (home) return Math.sign(wide ? s.z - home.z : s.x - home.x)
      const e = 0.4
      for (const o of solids) if (!o.ghost && o.y1 > 5 && o.y0 < 1) {
        const q = wide ? { x: s.x, z: s.z + e } : { x: s.x + e, z: s.z }
        if (Math.abs(q.x - o.x) < o.w / 2 && Math.abs(q.z - o.z) < o.d / 2) return -1
      }
      return 1
    })()
    const yaw = wide ? (out > 0 ? 0 : pi) : out > 0 ? pi / 2 : -pi / 2
    const w = Math.max(s.w, s.d),
      h = s.y1 - s.y0,
      y = (s.y0 + s.y1) / 2
    panes.push({ x: s.x, y, z: s.z, yaw, w, h })
    const shop = w > 1.3 ? home : undefined
    const back = shop ? inset + 0.02 : 0
    glass.push({ x: s.x - back * Math.sin(yaw), y, z: s.z - back * Math.cos(yaw), yaw, w, h, shop, lit: s.k === K.Glow ? 0.8 + 0.4 * rnd() : 0 })
  }
  const hang = (glow: number) => new T.ShaderMaterial({ uniforms: { ...shared, map: { value: white }, uGlow: { value: glow }, relief: { value: stack } }, defines: { BOX: 1, ...plain }, vertexShader: hungVertex, fragmentShader: townFragment })
  const hung = createHung(scene, kit, hang(0), hang(1), lampOn)
  const cars: Parked[] = [],
    wings: Wing[] = []
  const wicks: Beacon[] = []
  dressHouses(panes, (p) => {
    if (!p.room && (p.name === 'lantern' || p.name === 'walllamp')) {
      const [out, up, hue] = p.name === 'lantern' ? [0.36, -0.08, 0xffc070] : [0.56, 0.015, 0xffd08a]
      wicks.push({ x: p.x + out * Math.sin(p.yaw), y: p.y + up, z: p.z + out * Math.cos(p.yaw), hue, power: 0.24, flare: 0 })
    }
    const g = group(new T.Group(), p.x, p.y, p.z, p.yaw)
    g.scale.set(p.sx, p.sy, 1)
    zone = p.room
    const i = Math.floor((p.x + 66) / plot),
      j = Math.floor((p.z + 55) / plot)
    if (!p.room) {
      g.updateMatrixWorld()
      hung.add(p, g.matrixWorld, i, j)
      const mirror = ({ paykan: [0.706, 1.03, 0.895, 0.126, 0.08], pride: [0.766, 0.995, 0.905, 0.126, 0.08], pickup: [0.956, 1.25, 0.98, 0.145, 0.25] } as Record<string, number[]>)[p.name]
      if (mirror) {
        const light = new T.Color(),
          from = new T.Vector3()
        lampOn(new T.Vector3(p.x, 0.5, p.z), light, from)
        cars.push({ name: p.name as Car, matrix: g.matrixWorld.clone(), taxi: p.name === 'paykan' && cars.filter((c) => c.name === 'paykan').length % 3 === 1, light, from })
        for (const s of [-1, 1]) wings.push({ matrix: g.matrixWorld.clone(), x: mirror[0], y: mirror[1], z: s * mirror[2], w: mirror[3], h: mirror[4] })
      }
      layer = i + ':' + j
    }
    // An old phone gets the light copies, except of what stands right before you.
    const plain = level.light && kit.get(p.name + (level.plain && (p.room || /^(paykan|pride|pickup)$/.test(p.name)) ? '-far' : '-dim'))
    const model = plain || (level.light && kit.get(p.name + '-dim')) || kit.get(p.room ? p.name : p.name + '-far')
    if (!model) return
    g.add(model)
    harvest(g, p.room ? places[p.room] : null, p.tint)
    g.remove(model)
  })
  zone = layer = null
  hung.build()
  const plates = createPlates(scene, cars, (map, relief) => new T.ShaderMaterial({ uniforms: { ...shared, map: { value: map }, uGlow: { value: 0 }, relief: { value: relief }, uFinish: { value: new T.Vector3(0, 0, 0.06) } }, vertexShader: vertex, fragmentShader: townFragment }))
  // What moves has a material of its own, or the renderer would change programs twice a frame.
  const [matte, shiny] = [surface('plain'), surface('glow')]
  const portals = createPortals(scene, kit, matte, shiny, litAt)
  const gate = createHomeGate(scene, kit, matte, shiny, litAt, shared.uPower, shared.uFog)
  const parlour = createParlour(scene, kit, matte, shiny, litAt)
  const pinNote = createNote(scene, places)
  const pages = createCalendars(scene, (q, id) => {
    const lamp: number[] = []
    litAt(q.x, q.y, q.z, 0, 0, 0, places[id], lamp, [])
    // The paper takes the colour of its lamp, but stays readable.
    const top = Math.max(...lamp.slice(0, 3)) || 1
    return new T.Color(lamp[0] / top, lamp[1] / top, lamp[2] / top).lerp(new T.Color(1, 1, 1), 0.45).multiplyScalar(T.MathUtils.clamp(0.45 + 0.5 * top, 0.5, 0.95))
  })
  const outskirts = (name: string) => new T.ShaderMaterial({ uniforms: { ...shared, map: { value: white }, uGlow: { value: name ? 2 : 0 }, relief: { value: stack } }, defines: name ? { BOX: 1, FAR: 1, [name]: 1 } : { BOX: 1, FAR: 1 }, vertexShader: farVertex, fragmentShader: townFragment })
  const flatRoofs = Object.values(places)
    .filter((p) => !p.yard && p.id !== 'greenhouse')
    .map((p) => ({ x: p.x, z: p.z, w: p.w, d: p.d, h: Math.max(...solids.filter((s) => !s.ghost && s.x === p.x && s.z === p.z && s.y1 > 3.6).map((s) => s.y1)) - 0.28 }))
  const skyline = createSkyline(scene, beyond, outskirts(''), outskirts('PANE'), fade, flatRoofs)
  // Shop signs in the style of the house plaques, with lamps that die in a blackout.
  const atlas = document.createElement('canvas')
  atlas.width = 1024
  atlas.height = 1280
  const pen = atlas.getContext('2d')!
  // One door in town has no name on it.
  const ids = (Object.keys(places) as PlaceId[]).filter((id) => places[id].name)
  ids.forEach((id, i) => {
    const x = (i % 2) * 512,
      y = Math.floor(i / 2) * 128
    pen.fillStyle = '#0f2b39'
    pen.fillRect(x, y, 512, 128)
    pen.strokeStyle = '#d6a14f'
    pen.lineWidth = 6
    pen.strokeRect(x + 9, y + 9, 494, 110)
    pen.lineWidth = 1.5
    pen.strokeRect(x + 18, y + 18, 476, 92)
    pen.font = '900 60px "Vazirmatn Variable", Tahoma'
    pen.direction = 'rtl'
    pen.textAlign = 'center'
    pen.textBaseline = 'middle'
    pen.fillStyle = '#ffe3ad'
    pen.fillText(places[id].name, x + 256, y + 68, 450)
  })
  const signMap = new T.CanvasTexture(atlas)
  signMap.colorSpace = T.SRGBColorSpace
  signMap.anisotropy = 4
  const signMat = new T.MeshBasicMaterial({ map: signMap })
  const signY = 3.44,
    boards: T.BufferGeometry[] = []
  ids.forEach((id, i) => {
    const p = places[id]
    const geo = new T.PlaneGeometry(3.3, 0.82)
    const uv = geo.attributes.uv
    for (let j = 0; j < 4; j++) uv.setXY(j, ((i % 2) + uv.getX(j)) / 2, 1 - (Math.floor(i / 2) + 1 - uv.getY(j)) / 10)
    const a = new T.Object3D()
    const n = { x: Math.sin(facing[p.side]), z: Math.cos(facing[p.side]) }
    const f = gateOf(p)
    a.position.set(f.x + n.x * 0.13, p.yard ? 3.62 : signY, f.z + n.z * 0.13)
    a.rotation.y = f.yaw
    a.updateMatrix()
    boards.push(geo.applyMatrix4(a.matrix))
    const g = group(new T.Group(), f.x + n.x * 0.05, a.position.y, f.z + n.z * 0.05, f.yaw)
    box(g, m.wood, 0, 0, 0, 3.44, 0.94, 0.13, 0.02)
    box(g, snowy, 0, 0.5, 0.03, 3.5, 0.09, 0.24, 0.03)
    if (p.yard) for (const s of [-1, 1]) box(g, iron, s * 1.1, -0.7, 0, 0.09, 0.6, 0.09)
    harvest(g)
  })
  scene.add(new T.Mesh(mergeGeometries(boards), signMat))
  createSoon(scene, portals.list.find((p) => p.place.id === 'lab'), signY)
  // The newsstand at the crossing: shutters, a counter, racks and an awning.
  {
    const g = group(new T.Group(), 3.1, 0, 4.2)
    const teal = 0x24586f,
      trim = 0xd9c08a
    for (const a of [0, pi / 2, pi, -pi / 2]) {
      const f = group(g, 0, 0, 0, a)
      box(f, 0x173c4d, 0, 0.12, 0.92, 1.92, 0.24, 0.09, 0.02)
      box(f, trim, 0, 2.06, 0.92, 1.9, 0.09, 0.07, 0.01)
      for (const s of [-1, 1]) box(f, trim, s * 0.9, 1.1, 0.9, 0.08, 1.94, 0.08, 0.015)
      if (a === pi || a === -pi / 2) {
        // An open counter with a lamp behind the glass.
        box(f, iron, 0, 1.44, 0.905, 1.5, 0.98, 0.03)
        const pane = plane(f, 0xffffff, 0, 1.46, 0.925, 1.4, 0.86)
        pane.material = lit(0xe59a55)
        for (const x of [-0.36, 0, 0.36]) box(f, iron, x, 1.46, 0.935, 0.022, 0.88, 0.02)
        box(f, m.wood, 0, 0.94, 1.02, 1.62, 0.055, 0.3, 0.015)
        for (let i = 0; i < 5; i++) for (let k = 0; k < 2; k++) box(f, [0xf5ead0, 0xb8392e, 0xe9d6ae, 0x2f6b62, 0xf1ede2][(i + k * 2) % 5], -0.6 + i * 0.3, 0.98 + 0.012 * k, 1.04, 0.22, 0.012, 0.18).rotation.y = 0.12 * ((i * 7 + k) % 3) - 0.1
        for (let i = 0; i < 6; i++) box(f, [0xf5ead0, 0xc9b27a, 0xe8e2d2][i % 3], -0.62 + i * 0.25, 0.56, 0.955, 0.2, 0.3, 0.02).rotation.x = -0.12
        for (const y of [0.42, 0.62]) cyl(f, brass, 0, y, 0.985, 0.01, 0.01, 1.5, 6).rotation.z = pi / 2
        for (let i = 0; i < 9; i++) box(f, i % 2 ? 0xe9e2cf : 0xb23a33, -0.8 + i * 0.2, 2.03, 1.16, 0.2, 0.025, 0.56).rotation.x = 0.32
        for (let i = 0; i < 9; i++) box(f, i % 2 ? 0xe9e2cf : 0xb23a33, -0.8 + i * 0.2, 1.87, 1.425, 0.2, 0.16, 0.02, 0.01)
      } else {
        for (let i = 0; i < 9; i++) box(f, teal, 0, 0.36 + i * 0.185, 0.905, 1.7, 0.15, 0.04, 0.015)
        box(f, 0xf1e6c8, 0.3, 1.3, 0.932, 0.46, 0.62, 0.008)
        box(f, 0xb8392e, 0.3, 1.52, 0.938, 0.4, 0.1, 0.006)
      }
    }
    cyl(g, iron, -0.6, 2.72, -0.6, 0.055, 0.055, 0.66, 10)
    cyl(g, iron, -0.6, 3.08, -0.6, 0.1, 0.06, 0.07, 10)
    harvest(g)
  }
  // Carpets from the house warm the rooms where people live.
  for (const [id, u, w, d] of [['nane', 0, 4.4, 5.6], ['teahouse', 0, 3.4, 6], ['radio', 0, 3.6, 3], ['office', 0, 3.4, 5]] as const) {
    const p = places[id]
    const g = group(new T.Group(), p.x + (id === 'office' ? 5 : u), 0.045, id === 'radio' ? p.z - 1.6 : p.z)
    plane(g, m.rug, 0, 0, 0, w, d, -pi / 2)
    harvest(g, p)
  }
  // Overhead wires tie the streets together the way they do above the alley.
  for (let i = 0; i < 26; i++) {
    const g = group(new T.Group())
    const along = i % 2,
      s = -40 + (i * 13.7) % 80,
      y = 5 + rnd() * 1.4
    const line = [0, 40, -40][i % 3] * (along ? 1 : 0.88)
    const a = 4.4
    const at = (f: number) => (along ? [line - a + 2 * a * f, y - 3.4 * f * (1 - f), s * 0.85] : [s, y - 3.4 * f * (1 - f), line - a + 2 * a * f])
    pipe(g, 0x101826, 0.014, [0, 0.25, 0.5, 0.75, 1].map(at), 10)
    harvest(g)
  }
  // Rooms can only be seen through a doorway. Skip the ones far away.
  const indoorsOnly: { mesh: Piece; ball: T.Sphere }[] = []
  const rooms: { mesh: Piece; p: Place }[] = []
  const batches: ReturnType<typeof together>[] = []
  const pieces: Piece[] = [],
    shapes = new Map<Bucket, [string, T.BufferGeometry][]>()
  const shape = (key: string, geo: T.BufferGeometry) => {
    const bucket = key.split(':')[0] as Bucket
    shapes.set(bucket, [...(shapes.get(bucket) ?? []), [key, geo]])
  }
  const plots: { mesh: Piece; i: number; j: number; seen: boolean }[] = []
  const veil = createVeil(),
    boxes = new Map<Piece, T.Box3 | null>()
  hung.veil(veil.add)
  portals.veil(veil.add)
  for (const [key, s] of chunks) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(s.position, 3))
    // Shading data fits in bytes and half floats, which spares a phone's memory.
    const total = s.position.length / 3
    const turn = new Int8Array(total * 4),
      tone = new Uint16Array(total * 4),
      lamp = new Uint16Array(total * 4),
      from = new Int8Array(total * 4)
    for (let i = 0; i < total; i++) {
      for (let j = 0; j < 3; j++) {
        turn[i * 4 + j] = Math.round(127 * s.normal[i * 3 + j])
        tone[i * 4 + j] = T.DataUtils.toHalfFloat(s.tone[i * 3 + j])
      }
      for (let j = 0; j < 4; j++) {
        lamp[i * 4 + j] = T.DataUtils.toHalfFloat(s.lamp[i * 4 + j])
        from[i * 4 + j] = Math.round(s.from[i * 4 + j] * (j < 3 ? 127 : 1))
      }
    }
    geo.setIndex(total > 65535 ? new T.Uint32BufferAttribute(s.index, 1) : new T.Uint16BufferAttribute(s.index, 1))
    geo.setAttribute('normal', new T.BufferAttribute(turn, 4, true))
    geo.setAttribute('uv', new T.Float32BufferAttribute(s.uv, 2))
    geo.setAttribute('tone', new T.Float16BufferAttribute(tone, 4))
    geo.setAttribute('lamp', new T.Float16BufferAttribute(lamp, 4))
    geo.setAttribute('from', new T.BufferAttribute(from, 4, true))
    geo.computeBoundingBox()
    geo.computeBoundingSphere()
    shape(key, geo)
  }
  chunks.clear()
  for (const [key, geo] of portals.closed(matte)) shape(key, geo)
  for (const [bucket, list] of shapes) {
    const all = together(scene, 'town:' + bucket, materials[bucket], list)
    release(all.mesh.geometry)
    pieces.push(...all.pieces)
    batches.push(all)
    list.forEach(([, geo], k) => boxes.set(all.pieces[k], geo.boundingBox))
  }
  shapes.clear()
  for (const a of pieces) {
    const [, kind, i, j] = a.name.split(':')
    if (kind === 'shut') portals.list.find((p) => p.place.id === i)!.shut.push(a)
    else if (kind === 'in') rooms.push({ mesh: a, p: places[i as PlaceId] })
    else if (kind === 'far') {
      const q = { mesh: a, i: +i, j: +j, seen: true }
      plots.push(q)
      veil.add(boxes.get(a)!, (seen) => (q.seen = seen))
    } else if (/^(paper|floor|rug|tile)/.test(a.name)) indoorsOnly.push({ mesh: a, ball: a.ball })
  }
  boxes.clear()

  // Sky dome from the alley, with a separate wash for the last morning.
  const dawnTint = { value: 0 }
  const skyMat = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: { map: { value: maps.sky }, uDawn: dawnTint, uFog: shared.uFog },
    vertexShader: 'varying vec2 vMap;varying vec3 vDir;void main(){vMap=uv;vDir=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D map;uniform float uDawn;uniform vec3 uFog;varying vec2 vMap;varying vec3 vDir;
    void main(){
      // The painted roofs of the picture make way for built ones. Its mountains
      // stand on the haze behind them, and the moon keeps its place.
      float rise=asin(clamp(vDir.y,-1.,1.))*57.2958;
      float row=rise<26.?mix(.33,.38,clamp((rise-10.)/16.,0.,1.)):mix(.38,.4944,clamp((rise-26.)/14.,0.,1.));
      if(rise>40.) row=rise/90.+.05;
      vec3 night=texture2D(map,vec2(vMap.x,row)).rgb;
      float h=clamp(vDir.y,0.,1.);
      vec3 day=mix(vec3(1.,.52,.27),mix(vec3(.62,.6,.72),vec3(.2,.36,.62),smoothstep(.15,.7,h)),smoothstep(0.,.24,h));
      day+=vec3(1.,.55,.2)*pow(max(0.,dot(vDir,normalize(vec3(1.,.09,.05)))),18.);
      vec3 c=mix(night,day,uDawn);
      gl_FragColor=vec4(mix(uFog,c,smoothstep(mix(.19,.015,uDawn),mix(.31,.2,uDawn),vDir.y)),1.);
      #include <colorspace_fragment>
    }`,
  })
  const skyGeo = new T.SphereGeometry(158, 48, 32)
  for (let i = 0; i < skyGeo.attributes.uv.count; i++) skyGeo.attributes.uv.setY(i, (skyGeo.attributes.uv.getY(i) - 0.5) * 2 + 0.05)
  const sky = mesh(scene, skyMat, skyGeo)
  sky.frustumCulled = false
  sky.renderOrder = -1

  // Falling snow, the powder a gust tears loose, and the prints of everyone who walks.
  const seenLamps = lights(),
    airy = new T.Color(),
    pale = new T.Color(0.3, 0.33, 0.38)
  // What the first engine threw for its flakes, so that the rest of the town stays.
  for (let i = 0; i < 2600 * 3; i++) rnd()
  const fall = createFlakes(scene, { count: level.plain ? 1000 : level.light ? 6000 : 13000, span: new T.Vector3(24, 9, 24), lamps: seenLamps, clock: shared.uTime, air: airy, puffs: level.plain ? 0 : 26 })
  const px = { value: 1 }
  const spotLight = new T.Color(),
    spotFrom = new T.Vector3(),
    spotAt = new T.Vector3()
  const prints = createPrints(scene, level.plain ? 500 : 2600, snowAt, (x, z, out) => {
    lampOn(spotAt.set(x, 0, z), spotLight, spotFrom.setScalar(0))
    out.set(spotFrom.x, spotFrom.y, spotFrom.z, 0.3 * spotLight.r + 0.59 * spotLight.g + 0.11 * spotLight.b)
  }, shared.uMoonDir)
  const trodden = (x: number, z: number) => {
    const p = placeAt({ x, z })
    return !p || p.yard
  }
  // Somebody was here before you.
  {
    const old = (n: number, x: number, z: number, yaw: number) => {
      for (let i = 0; i < n; i++) {
        yaw += 0.16 * (rnd() - 0.5)
        x += 0.66 * Math.sin(yaw)
        z += 0.66 * Math.cos(yaw)
        if (solids.some((s) => !s.ghost && s.y1 > 0.3 && Math.abs(x - s.x) < s.w / 2 + 0.2 && Math.abs(z - s.z) < s.d / 2 + 0.2)) return
        const s = i % 2 ? 0.1 : -0.1
        prints.press(x + s * Math.cos(yaw), z - s * Math.sin(yaw), yaw, !!(i % 2), 0.46 + 0.05 * (n % 2))
      }
    }
    if (!level.plain)
      for (const [n, x, z, yaw] of [
        [44, -28, 32.9, 1.35], [39, -14, 36.6, 4.8], [52, -34, -2.6, 1.55], [51, 34, 2.4, 4.75], [40, 2.4, 30, 3.2], [41, -2.3, -30, 0.05], [38, 37.8, 24, 3.1], [37, -37.8, -26, 0.03],
        [30, 10, 6.5, 0.7], [29, 26, 20, 3.9], [34, -30, -33, 1.6], [35, 28, -36.6, 4.7],
      ]) old(n, x, z, yaw)
  }
  // Fireworks for the last night. Seven shells share one draw call.
  const burst = 210,
    sparks = 7 * burst
  const sparkGeo = new T.BufferGeometry()
  {
    const dir: number[] = [],
      shell: number[] = []
    for (let i = 0; i < sparks; i++) {
      const y = 1 - (2 * ((i % burst) + 0.5)) / burst,
        a = i * 2.39996,
        r = Math.sqrt(1 - y * y)
      dir.push(r * Math.cos(a), y, r * Math.sin(a))
      shell.push(Math.floor(i / burst), rnd())
    }
    sparkGeo.setAttribute('position', new T.Float32BufferAttribute(dir, 3))
    sparkGeo.setAttribute('shell', new T.Float32BufferAttribute(shell, 2))
  }
  const sparkMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { clock: shared.uTime, spark: { value: fade }, at: { value: new T.Vector3() }, side: { value: new T.Vector3(1, 0, 0) }, px },
    vertexShader: `uniform float clock,px;uniform vec3 at,side;attribute vec2 shell;varying vec4 c;
    float h(float n){return fract(sin(n)*43758.55);}
    void main(){
      float beat=clock*.42+shell.x*.143*3.,n=floor(beat)*7.+shell.x,t=fract(beat);
      vec3 o=at+side*(h(n)-.5)*46.+vec3(0.,13.+8.*h(n+3.1),0.);
      // A shell climbs for a moment, then opens and falls.
      float up=smoothstep(0.,.2,t),open=max(0.,t-.2)/.8;
      float r=(5.4+3.6*h(n+7.7))*(1.-exp(-4.6*open))*(shell.y<.3?.55+.5*shell.y:.84+.2*shell.y);
      vec3 p=mix(vec3(o.x,3.,o.z),o,up)+position*r-vec3(0.,5.5*open*open,0.);
      vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;
      float glow=t<.2?.12:pow(1.-open,1.5)*(.72+.28*sin(clock*31.+shell.y*60.));
      gl_PointSize=clamp(px*(t<.2?200.:430.)/max(1.,-v.z)*(.6+.8*shell.y),2.,34.);
      float q=fract(h(floor(beat))+shell.x*.27);
      vec3 tone=q<.25?vec3(1.,.36,.03):q<.5?vec3(1.,.05,.07):q<.75?vec3(.04,.8,.2):vec3(.12,.24,1.);
      c=vec4(mix(vec3(1.,.9,.7),tone,smoothstep(0.,.06,open))*1.7,min(1.,glow*1.35)*(t<.2?1.:mix(.16,1.,smoothstep(0.,.14,open))));
    }`,
    fragmentShader: 'uniform sampler2D spark;varying vec4 c;void main(){gl_FragColor=vec4(c.rgb,c.a*texture2D(spark,gl_PointCoord).a);\n#include <colorspace_fragment>\n}',
  })
  const fireworks = new T.Points(sparkGeo, sparkMat)
  fireworks.frustumCulled = false
  fireworks.visible = false
  scene.add(fireworks)

  // Two great frames in the corridor of the office. Their sitters step out
  // on the night of the frames, and leave only a pale patch behind.
  const sitters = group(scene)
  {
    const wall = group(scene)
    for (const z of [-1.3, 1.3]) {
      const f = group(wall, 50.13, 1.84, z, pi / 2)
      box(f, brass, 0, 0, 0, 1.24, 1.66, 0.05)
      box(f, m.wood, 0, 0, 0.012, 1.1, 1.52, 0.05)
      box(f, 0x5d6a5a, 0, 0, 0.022, 0.96, 1.38, 0.05)
      box(f, 0x77836e, 0, -0.1, 0.026, 0.6, 1, 0.05)
      box(f, brass, 0, -0.98, 0, 0.5, 0.12, 0.03)
      const s = group(sitters, 50.17, 1.84, z, pi / 2)
      const flat = (o: T.Object3D) => (o.scale.z *= 0.12)
      // Two former office holders: one with a white turban, one in a suit.
      const suit = z > 0
      flat(ball(s, suit ? 0x39424f : 0x6a5238, 0, -0.5, 0.03, 0.42, 0.36, 0.3, 18))
      if (suit) flat(ball(s, 0xe9e6dd, 0, -0.27, 0.075, 0.09, 0.15, 0.2, 14))
      if (suit) flat(ball(s, 0x8f8a83, 0, 0.12, 0.04, 0.185, 0.19, 0.2, 16))
      flat(ball(s, 0xcfa582, 0, 0.04, 0.06, 0.165, 0.2, 0.2, 16))
      flat(ball(s, 0xbdb7ad, 0, -0.11, 0.075, suit ? 0.105 : 0.14, suit ? 0.075 : 0.11, 0.2, 16))
      if (!suit) flat(ball(s, 0xece8de, 0, 0.22, 0.07, 0.24, 0.12, 0.2, 18))
    }
    bake(wall)
    bake(sitters)
  }
  // A snow shovel, on the shoulder or at work.
  type Wield = { hold: T.Group; arms: T.Bone[]; fores: T.Bone[]; head: T.Bone; chest: T.Bone }
  const shovels = new Map<T.Object3D, Wield>()
  const dug = new T.Vector3()
  function wield(root: T.Object3D, kind: 'dig' | 'carry' | undefined, phase: number) {
    let w = shovels.get(root)
    if (w) w.hold.visible = !!kind
    if (!kind) return
    if (!w) {
      const bones: Record<string, T.Bone> = {}
      root.traverse((o) => o instanceof T.Bone && (bones[o.name] = o))
      const hold = group(root)
      cyl(hold, 0x9a6b3d, 0, 0, 0, 0.017, 0.017, 1.36, 9)
      cyl(hold, 0x9a6b3d, 0, 0.69, 0, 0.016, 0.016, 0.16, 8).rotation.z = pi / 2
      box(hold, 0xc2413a, 0, -0.84, 0.02, 0.42, 0.36, 0.022)
      box(hold, 0xd9dfe2, 0, -1.02, 0.02, 0.42, 0.03, 0.03)
      for (const s of [-1, 1]) box(hold, 0xc2413a, s * 0.2, -0.84, 0.05, 0.022, 0.34, 0.07)
      bake(hold)
      w = { hold, arms: [bones.armL, bones.armR], fores: [bones.foreL, bones.foreR], head: bones.head, chest: bones.chest }
      shovels.set(root, w)
    }
    if (kind === 'carry') {
      // Blade up behind the right shoulder.
      w.hold.position.set(0.27, 1.42, 0.02)
      w.hold.rotation.set(pi - 0.62, 0, 0)
      w.arms[1].rotation.x = -0.32
      w.fores[1].rotation.x = -1.62
      return
    }
    const swing = Math.sin(clock * 2.5 + phase),
      lift = Math.max(0, swing)
    w.chest.rotation.x += 0.24 - 0.14 * lift
    w.head.rotation.x += 0.12
    w.hold.position.set(0.03, 0.86 + 0.16 * lift, 0.56 + 0.06 * swing)
    w.hold.rotation.set(-0.72 - 0.42 * lift, 0, 0.12)
    for (const [i, s] of [-1, 1].entries()) {
      w.arms[i].rotation.set(-0.5 - 0.2 * lift - (i ? 0.1 : 0.3), 0, s * 0.02, 'YXZ')
      w.fores[i].rotation.set(-0.62 - 0.25 * lift, 0, -s * 0.5)
    }
  }
  const director = createDirector(scene, kit, hang(0), lampOn, plates.office)
  // Light in air that is full of snow.
  const streetLamps = lamps.filter((l) => l.r > 7)
  const beams: Beam[] = []
  const pose = (at: T.Vector3, down: T.Vector3, wide: number, long: number, tall = wide) =>
    new T.Matrix4().compose(at, new T.Quaternion().setFromUnitVectors(new T.Vector3(0, -1, 0), down.normalize()), new T.Vector3(wide, long, tall))
  for (const l of streetLamps) {
    wicks.push({ x: l.x + 0.44, y: 3.85, z: l.z, hue: l.c, power: 0.42, flare: 0.16 })
    beams.push({ matrix: pose(new T.Vector3(l.x + 0.44, 3.86, l.z), new T.Vector3(0, -1, 0), 2.35, 3.95), hue: l.c, power: 0.36 })
  }
  const gleam = createGleam(scene, shared, wicks, beams),
    eaves = new T.Vector4()
  // The lamps that light the air around the eye, nearest first.
  const air = [
    ...streetLamps.map((l) => ({ x: l.x + 0.44, y: 3.7, z: l.z, r: 9.5, c: new T.Color(l.c), fire: -1, d: 0 })),
    ...barrels.map((b, i) => ({ x: b.x, y: 1.2, z: b.z, r: 6, c: new T.Color(0xff7a2a), fire: i, d: 0 })),
  ]
  // Characters use the original physically based cloth, lit by the nearest lamp.
  scene.fog = new T.FogExp2(0x26405f, 0.021)
  const hemi = new T.HemisphereLight(0x7fa4dd, 0x3d3f52, 0.75),
    moon = new T.DirectionalLight(0x86b4ff, 1.15)
  moon.position.copy(shared.uMoonDir.value).multiplyScalar(10)
  const key = new T.PointLight(0xffb060, 0, 14, 1.5),
    fill = new T.PointLight(0xffe0b0, 0, 9, 1.6)
  scene.add(hemi, moon, moon.target, key, fill)
  const contactMat = new T.MeshBasicMaterial({ map: fade, transparent: true, color: 0x060a14, opacity: 0.66, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
  const people = new Map<string, Person & { blob: T.Mesh }>()
  function someone(id: string, make: () => Person) {
    let p = people.get(id)
    if (!p) {
      const blob = plane(scene, contactMat, 0, 0.05, 0, 1.15, 0.95, -pi / 2)
      p = Object.assign(make(), { blob })
      scene.add(dormant(p.root))
      people.set(id, p)
    }
    return p
  }
  /** Puts the light in front of the torch, wherever the walking hand holds it. */
  function shine(p: Person, at: { x: number; z: number; yaw: number }, on: boolean, hue: number, power: number) {
    p.torch!.material.color.setHex(on ? hue : 0x1c1c1c)
    if (!on || !p.root.visible) {
      if (p.beam) p.beam.mesh.visible = false
      return
    }
    p.beam ??= createBeam(scene)
    p.root.updateWorldMatrix(true, true)
    p.beam.aim(at, p.torch!.getWorldPosition(dug), at.yaw, hue, power)
  }
  const self = createSelf(scene, actor.copy, cast.me.look)
  const bossBlob = plane(scene, contactMat, 0, 0.05, 0, 1.3, 1, -pi / 2)

  // Fire sprites, objective light and pickups
  const fires = barrels.map((b) => {
    const f = { at: new T.Vector3(b.x, 0.9, b.z), clear: true }
    veil.add(new T.Box3().setFromCenterAndSize(f.at, new T.Vector3(3.1, 3.1, 3.1)), (seen) => (f.clear = seen))
    return f
  })
  const embers = createSparks(scene, fade, barrels.length * 6 + jackets.length + manholes.length * 4),
    ember = new T.Color(0xff6a1e),
    flame = [new T.Color(0xff7424), new T.Color(0xffc05a)],
    cosy = new T.Color(0xffc878),
    vapour = new T.Color(0x9fb0c6)
  // Warm jackets that somebody dropped in the snow, all from one mould.
  const wool = [0xe0452f, 0x2f7fc4, 0xc9741c, 0x3a9a5f, 0x8a4fc0, 0xd8dde2]
  const coats = [false, true].map((far) => {
    const geo = join((level.plain && kit.get(far ? 'jacket-dim' : 'jacket-far')) || kit.get(far ? 'jacket-far' : 'jacket')!, false)!
    // The colour and lamp of each jacket, and a row of them for those in sight.
    const all = { hue: new Float32Array(jackets.length * 3), light: new Float32Array(jackets.length * 3), from: new Float32Array(jackets.length * 3) }
    for (const key of ['hue', 'light', 'from'] as const) geo.setAttribute(key, new T.InstancedBufferAttribute(new Float32Array(jackets.length * 3), 3).setUsage(T.DynamicDrawUsage))
    const o = new T.InstancedMesh(geo, hang(0), jackets.length)
    const sum = new T.Color(),
      dir = new T.Vector3()
    jackets.forEach((q, i) => {
      color.setHex(wool[i % wool.length]).toArray(all.hue, i * 3)
      dir.setScalar(0)
      lampOn(new T.Vector3(q.x, 0.3, q.z), sum, dir)
      sum.toArray(all.light, i * 3)
      dir.toArray(all.from, i * 3)
    })
    o.frustumCulled = false
    o.count = 0
    scene.add(o)
    return { o, all, shown: '', list: [] as number[] }
  })
  const finds = Array.from({ length: 6 }, () => {
    const g = group(scene)
    return { g, held: '', halo: glow(g, 0, 0.12, 0, 0.8, 0xffcf7a, 0.4) }
  })
  const pieces_ = new Map<string, T.Group>()
  const load = group(camera, 0.02, -0.62, -0.92)
  box(load, 0x7a2018, 0, 0, 0, 0.72, 0.5, 0.34, 0.03)
  box(load, ivory, 0, 0.27, 0, 0.8, 0.06, 0.4, 0.02)
  for (let i = 0; i < 6; i++) box(load, iron, 0, -0.15 + i * 0.06, 0.18, 0.6, 0.012, 0.02)
  for (const s of [-1, 1]) box(load, brass, s * 0.33, 0, 0.18, 0.02, 0.46, 0.02)
  bake(load)
  load.visible = false

  const night = { sky: new T.Color(0x44689e), ground: new T.Color(0x1b2940), moon: new T.Color(0x5f8bd0), fog: new T.Color(0x27415f) }
  const storm = { sky: new T.Color(0x5a7397), ground: new T.Color(0x28374b), moon: new T.Color(0x43618c), fog: new T.Color(0x5d7694) }
  const dark = { sky: new T.Color(0x294569), ground: new T.Color(0x0f1828), moon: new T.Color(0x4a72b3), fog: new T.Color(0x14253d) }
  const dawn = { sky: new T.Color(0xa7a5c4), ground: new T.Color(0x6e5a62), moon: new T.Color(0xffb27a), fog: new T.Color(0xc99a88) }
  const windows = createPanes(scene, glass, shared, textures.ice, dawnTint)
  const mirrors = createMirrors(scene, shared, windows.around, windows.probe, wings)
  const mood = { sky: night.sky.clone(), ground: night.ground.clone(), moon: night.moon.clone(), fog: night.fog.clone(), density: 0.021, power: 1, dawn: 0 }
  let clock = 0,
    tock = 0,
    bob = 0,
    pace = 0,
    reflected = 0,
    lastX = 0,
    course = 0,
    lastZ = 0,
    focus = 0,
    fresh = true
  const look = new T.Vector3(),
    want = new T.Euler(0, 0, 0, 'YXZ'),
    quat = new T.Quaternion(),
    toQuat = new T.Quaternion(),
    helper = new T.Object3D()
  const nightDir = shared.uMoonDir.value.clone(),
    dawnDir = new T.Vector3(0.93, 0.3, 0.1).normalize()
  let lastGleam = -1
  const glazed = (p: Place, reach: number) => glass.some((g) => g.shop === p && Math.hypot(g.x - camera.position.x, g.z - camera.position.z) < reach + g.w / 2)
  // What a window pane mirrors: the houses, the snow, the sky and the lamps.
  const mirrored = new Set<T.Object3D | Piece>([sky])
  for (const o of scene.children) if (/^(beyond|town:)/.test(o.name)) mirrored.add(o)
  for (const q of pieces) if (/^(plain|brick|snow|ice|wood|glow):(-?\d|far)/.test(q.name)) mirrored.add(q)
  function bare() {
    const was = [...scene.children, ...pieces].map((o) => [o, o.visible] as const)
    for (const [o] of was) o.visible = mirrored.has(o)
    return () => was.forEach(([o, v]) => (o.visible = v))
  }
  function alone(p: Place) {
    const was = [...scene.children, ...pieces].map((o) => [o, o.visible] as const)
    const own = new Set<T.Object3D | Piece>(rooms.filter((r) => r.p === p).map((r) => r.mesh))
    for (const [o] of was) o.visible = own.has(o) || (o.name.includes(':') && !/:(in|far|shut):|^moving/.test(o.name))
    return () => was.forEach(([o, v]) => (o.visible = v))
  }
  const view = new T.Vector2()
  // Which plots are close enough for their full detail
  const by = new Uint8Array(143),
    near = (i: number, j: number) => !!by[i * 11 + j]
  function draw(g: Street, dt: number, x: number, z: number) {
    clock += dt
    shared.uTime.value = clock
    const e = g.env
    if (g.snap) {
      fresh = true
      g.snap = false
    }
    const target = e.dawn ? dawn : e.storm ? storm : e.dark ? dark : night
    const k = fresh ? 1 : 1 - Math.exp(-dt * 1.1)
    for (const name of ['sky', 'ground', 'moon', 'fog'] as const) mood[name].lerp(target[name], k)
    mood.density += ((e.storm ? 0.062 : e.dawn ? 0.012 : e.dark ? 0.031 : 0.028) - mood.density) * k
    mood.dawn += (Number(!!e.dawn) - mood.dawn) * k
    // Failing mains flicker before they give up.
    const power = e.dark ? 0 : 1
    mood.power += (power - mood.power) * (fresh ? 1 : 1 - Math.exp(-dt * 5))
    const flick = Math.abs(mood.power - power) > 0.04 ? 0.55 + 0.45 * Math.sin(clock * 47) * Math.sin(clock * 31) : 1
    shared.uPower.value = mood.power * flick
    shared.uSky.value.copy(mood.sky)
    shared.uGround.value.copy(mood.ground)
    shared.uMoon.value.copy(mood.moon)
    shared.uMoonDir.value.copy(nightDir).lerp(dawnDir, mood.dawn).normalize()
    shared.uFog.value.copy(mood.fog)
    shared.uDense.value = mood.density
    dawnTint.value = mood.dawn
    const fog = scene.fog as T.FogExp2
    fog.color.copy(mood.fog)
    fog.density = mood.density
    signMat.color.setScalar(0.16 + 0.84 * shared.uPower.value)
    const w = shared.uWave.value
    director.wave(g.shot?.now ?? null, g.shot?.t ?? 0, w)

    // Camera: first person, dialogue close-up or a directed shot.
    const a = g.player
    const shot = g.shot
    const went = Math.hypot(x - lastX, z - lastZ)
    if (went > 1e-4) course = Math.atan2(x - lastX, z - lastZ)
    bob += went
    lastX = x
    lastZ = z
    if (shot) {
      director.lorry(shot.now, shot.t, clock)
      director.frame(camera, look, shot.now, shot.t, clock, (who) => {
        const n = g.npcs.find((n) => n.who === who) ?? (who === 'boss' ? g.guards.find((q) => q.boss) : undefined)
        return n ? { x: n.x, z: n.z, h: 1.5 * (cast[who as Who].look.size ?? 1) } : null
      })
      focus = 0
    } else {
      director.lorry(e.truck ? { cam: [0, 0, 0], look: [0, 0, 0], secs: 1, truck: { from: e.truck, to: e.truck, yaw: 3.1416 } } : null, 0, clock)
      camera.position.set(x, 1.585 + (g.sprinting ? 0.035 : 0.018) * Math.sin(bob * 6.1), z)
      want.set(a.pitch, a.yaw, 0)
      quat.setFromEuler(want)
      const talker = g.mode === 'talk' || g.mode === 'choice' ? g.speaker : null
      if (talker) {
        helper.position.copy(camera.position)
        helper.lookAt(talker.x, 1.52 * (cast[talker.who].look.size ?? 1), talker.z)
        // Object3D looks down +Z, a camera down -Z.
        toQuat.setFromAxisAngle(helper.up, pi)
        toQuat.premultiply(helper.quaternion)
      }
      focus += (Number(!!talker) - focus) * (1 - Math.exp(-dt * 5))
      if (talker) quat.slerp(toQuat, focus)
      camera.quaternion.copy(quat)
      camera.fov = 66 - 23 * focus
      if (g.hidden) {
        camera.position.set(g.hidden.x, 1.28, g.hidden.z)
        camera.fov = 58
      }
    }
    camera.far = 170
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld(true)
    camera.getWorldDirection(shared.uLook.value)
    shared.uTorch.value = e.dark && !shot && !g.hidden ? 1 : 0
    const cam = camera.position
    sky.position.set(cam.x, 0, cam.z)
    if (fresh) veil.again()
    veil.look(cam)
    const room = placeAt(cam)
    const under = room && !room.yard && cam.y < 3.3 ? room : null
    for (const l of air) l.d = Math.hypot(l.x - cam.x, l.z - cam.z) + (l.fire >= 0 && !g.lit.has(l.fire) ? 1e3 : 0)
    air.sort((p, q) => p.d - q.d)
    for (let i = 0; i < nearby; i++) {
      const l = air[i]
      seenLamps.at.value[i].set(l.x, l.y, l.z, l.r)
      seenLamps.hue.value[i].copy(l.c).multiplyScalar(l.d > 40 ? 0 : l.fire >= 0 ? 1.5 + 0.2 * Math.sin(clock * 11 + i) : 0.95 * shared.uPower.value)
    }
    airy.copy(mood.sky).lerp(pale, 0.35).multiplyScalar(1.15)
    px.value = renderer.getPixelRatio()
    const size = renderer.getDrawingBufferSize(view)
    fall.draw(e.dawn ? 0 : level.plain ? 1 : [0.18, 0.42, 1][level.now] * (e.storm ? 1 : 0.8), {
      eye: cam, height: size.y, ratio: size.x / size.y, storm: e.storm ? 1 : 0, dt, roof: under, look: shared.uLook.value, torch: shared.uTorch.value,
    })
    shared.uBlow.value.copy(fall.blow)
    shared.uWind.value.set(fall.wind.x, fall.wind.z)
    shared.uGust.value = T.MathUtils.clamp(Math.hypot(fall.wind.x, fall.wind.z) / 5.5, 0.16, 1) * (1 - mood.dawn)
    gleam.draw(e.storm ? 1.35 : 1, mood.dawn, level.now > 0, under && eaves.set(under.x, under.z, under.w / 2, under.d / 2))
    prints.uniforms.power.value = shared.uPower.value
    prints.uniforms.moon.value = 0.34 + 0.6 * mood.dawn
    prints.uniforms.reach.value = [12, 18, 28][level.now]
    prints.mesh.visible = !under
    const stepped = { x: x + Math.sin(a.yaw) * 0.17, z: z + Math.cos(a.yaw) * 0.17 }
    if (!shot && !g.hidden) prints.walk('me', stepped.x, stepped.z, () => trodden(stepped.x, stepped.z), g.sprinting)
    pace += ((dt > 0 && !fresh ? Math.min(6, went / dt) : 0) - pace) * (1 - Math.exp(-dt * 14))
    self.draw(!shot && !g.hidden && !e.heavy && focus < 0.05, x, z, a.yaw, a.pitch, pace < 0.15 ? 0 : pace, dt, course)

    // The four nearest fires light the walls and the snow around them.
    const order = barrels.map((b, i) => ({ i, d: Math.hypot(b.x - cam.x, b.z - cam.z) })).filter((o) => g.lit.has(o.i)).sort((p, q) => p.d - q.d)
    for (let j = 0; j < 4; j++) {
      const v = shared.uFire.value[j],
        o = order[j]
      if (o) v.set(barrels[o.i].x, 1.35, barrels[o.i].z, 0.85 + 0.16 * Math.sin(clock * 11 + j * 2) + 0.08 * Math.sin(clock * 23 + j))
      else v.w = 0
    }
    // A gramophone room keeps its candles, whatever happens to the mains.
    if (room && (isDen(room.id) || room.id === 'lab')) {
      const at = frame(room).at(0, room.id === 'lab' ? 4.6 : 5.6)
      shared.uFire.value[3].set(at.x, room.id === 'lab' ? 2.2 : 1.5, at.z, 0.95 + 0.05 * Math.sin(clock * 9) + 0.04 * Math.sin(clock * 21))
    }
    embers.clear()
    fires.forEach((f, i) => {
      if (!f.clear || !g.lit.has(i)) return
      const { x, y, z } = f.at
      embers.put(x, y + 0.35, z, 3.1, 3.1, ember, 0.34 + 0.06 * Math.sin(clock * 9 + i))
      for (let j = 0; j < 5; j++) {
        const q = (clock * (1.25 + j * 0.13) + j * 0.29 + i) % 1
        embers.put(x + 0.09 * Math.cos(j * 2.2), y + 0.06 + q * 0.62, z + 0.09 * Math.sin(j * 2.2), 0.46 * (1 - q * 0.72), 0.62 * (1 - q * 0.5), flame[j % 2], 0.9 * (1 - q) * Math.min(1, q * 6))
      }
    })

    // The sewers breathe.
    for (const [i, [mx, mz]] of manholes.entries()) {
      const d = Math.hypot(mx - cam.x, mz - cam.z)
      if (d > 24) continue
      for (let j = 0; j < 4; j++) {
        const q = (clock * (0.17 + j * 0.02) + j * 0.25 + i * 0.37) % 1
        embers.put(mx + q * 0.5 * fall.wind.x * 0.4 + 0.1 * Math.sin(clock + j * 2), 0.05 + q * 1.7, mz + q * 0.5 * fall.wind.z * 0.4, 0.5 + 1.5 * q, 0.6 + 1.6 * q, vapour, 0.17 * Math.sin(q * pi) * T.MathUtils.smoothstep(24 - d, 0, 8))
      }
    }

    // Move two real lights to the lamps that matter to the visible cast.
    let best = 99
    key.intensity = fill.intensity = 0
    const anchor = shot ? look : cam
    for (const l of lamps) {
      const d = Math.hypot(l.x - anchor.x, l.z - anchor.z)
      if (d < best && (l.r > 7 ? shared.uPower.value > 0.3 : order.some((o) => barrels[o.i].x === l.x && barrels[o.i].z === l.z))) {
        best = d
        key.position.set(l.x, l.y, l.z)
        key.color.setHex(l.c)
        key.intensity = l.r > 7 ? 15 * shared.uPower.value : 9
      }
    }
    const lit_ = shot ? placeAt({ x: look.x, z: look.z }) : room
    if (lit_ && !lit_.yard) {
      fill.position.set(lit_.x, 2.7, lit_.z)
      fill.color.setHex(lit_.light)
      fill.intensity = 13 * Math.max(isDen(lit_.id) || lit_.id === 'lab' ? 0.62 : 0.12, shared.uPower.value)
    } else if (shared.uTorch.value) {
      fill.position.copy(cam).addScaledVector(shared.uLook.value, 0.4)
      fill.color.setHex(0xffe0b0)
      fill.intensity = shot && e.dawn ? 11 : 5
    }
    // Faces in a scene get a little more bounce than faces in play.
    const bounce = shot && lit_ && !lit_.yard ? 3.4 : shot ? 2.3 : 1.6
    hemi.color.copy(mood.sky).multiplyScalar(bounce)
    hemi.groundColor.copy(mood.ground).multiplyScalar(bounce)
    moon.color.copy(mood.moon)
    moon.intensity = lit_ && !lit_.yard ? 0.15 : 1.5
    moon.position.copy(shared.uMoonDir.value).multiplyScalar(10)

    for (const { mesh, ball } of indoorsOnly) mesh.visible = ball.center.distanceTo(cam) < ball.radius + 15
    // A room shows its furniture to whoever is in it, or in front of its open door.
    const creak = portals.draw(camera, dt, [9, 11, 17][level.now], fresh, shot ? [...g.npcs, ...g.guards] : [...g.npcs.filter((n) => n.speed > 0), ...g.guards.filter((q) => q.post)], shot ? look : null)
    if (creak) onDoor(creak.id, creak.opening)
    const [from, till] = shot?.now.gate ?? [9e9, 0]
    const swung = gate.draw(shot && shot.t >= from && shot.t < till ? 1 : 0, fresh ? 9 : dt, Math.hypot(cam.x - homeGate.x, cam.z - homeGate.z) < 60, mood.dawn, clock)
    if (swung) onDoor('home', swung === 'open')
    for (const { mesh, p } of rooms) {
      const out = { x: p.door.x - p.inside.x, z: p.door.z - p.inside.z }
      const within = Math.abs(cam.x - p.x) < p.w / 2 + 0.3 && Math.abs(cam.z - p.z) < p.d / 2 + 0.3
      const ahead = (cam.x - p.door.x) * out.x + (cam.z - p.door.z) * out.z
      mesh.visible = within || p.yard || (ahead > -1.2 && ahead < windows.near() * 2 && glazed(p, windows.near())) || (portals.opened(p.id) > 0 && ahead > -2 && Math.hypot(cam.x - p.door.x, cam.z - p.door.z) < 17)
    }
    // A looking glass is seen where the furniture around it is.
    for (const m of mirrors.list) m.mesh.visible = rooms.some((r) => r.p === m.place && r.mesh.visible)
    parlour.draw(clock, dt, cam, g.record, g.beat, (id) => rooms.some((r) => r.p.id === id && r.mesh.visible))
    pages(!!e.dark, rooms.some((r) => r.mesh.visible))
    pinNote(room && g.note?.place === room.id ? g.note : null, !!e.dark)
    const reach = [9, 14, 25][level.now]
    for (let i = 0; i < 13; i++) for (let j = 0; j < 11; j++) {
        const is = Number(Math.hypot(cam.x - (i + 0.5) * plot + 66, cam.z - (j + 0.5) * plot + 55) < reach)
        if (by[i * 11 + j] === is) continue
        by[i * 11 + j] = is
        hung.moved()
      }
    for (const q of plots) q.mesh.visible = q.seen && !near(q.i, q.j)
    camera.updateMatrixWorld()
    hung.draw(camera, near)
    skyline.draw(camera, level.now, T.MathUtils.clamp((0.062 - mood.density) / 0.036, 0, 1), shared.uPower.value * (1 - mood.dawn))
    // Only the nearest few figures wear their full sculpt.
    const sharp = [1, 3, 6][level.now]
    const gaps = [...g.npcs, ...g.guards].map((b) => Math.hypot(b.x - cam.x, b.z - cam.z)).sort((p, q) => p - q)
    const detail = Math.min([2.6, 3.6, 5.2][level.now] / (camera.fov / 60), (gaps[sharp - 1] ?? 99) + 0.01)
    const seen = new Set<string>()
    // Nobody can tell the patrolmen apart, so the nearest one owns the shout.
    const crier = g.tongue?.who === 'guard' ? [...g.guards].filter((q) => !q.boss).sort((p, q) => Math.hypot(p.x - cam.x, p.z - cam.z) - Math.hypot(q.x - cam.x, q.z - cam.z))[0] : null
    tock++
    const animate = (p: Person & { blob: T.Mesh; owed?: number }, b: { x: number; z: number; yaw: number; speed: number }, mode: string) => {
      const d = Math.hypot(b.x - cam.x, b.z - cam.z)
      const show = d < (e.storm ? 26 : level.now ? 46 : 32) && (d > 0.62 || !!shot) && (d < 5 || veil.person(cam, b.x, b.z))
      p.root.visible = p.blob.visible = show
      if (!show) return
      p.root.position.set(b.x, 0.03, b.z)
      prints.walk(p.root.uuid, b.x, b.z, () => trodden(b.x, b.z), b.speed > 3.4)
      p.root.rotation.y = b.yaw
      p.blob.position.set(b.x, 0.055, b.z)
      // Sculpted detail up close, a light copy across the street.
      const close = d < detail || !p.far.length
      for (const o of p.near) o.visible = close
      for (const o of p.far) o.visible = !close
      const told = 'who' in b ? b.who : b === crier ? 'guard' : ''
      p.speak(g.tongue && g.tongue.who === told ? g.tongue.open : 0)
      // On a console, whoever is across the street takes a step in every other picture.
      p.owed = (p.owed ?? 0) + dt
      if (!ps4 || shot || d < 9 || !!(tock & 1) === (p.root.id % 4 > 1)) {
        p.animate(p.owed, b.speed, mode, 0)
        p.owed = 0
      }
      if ('who' in b) wield(p.root, shot?.now.tools?.[b.who as Who], b.x * 1.7)
      director.act(p.root, 'who' in b && b.who ? shot?.now.act?.[b.who as Who] : shot?.now.squadAct, clock, b.x * 1.7)
    }
    // Two men in yellow overalls never leave their laboratory.
    if (!shot && Math.hypot(places.lab.x - cam.x, places.lab.z - cam.z) < 15)
      for (const n of g.chemists) {
        const id = 'npc-' + n.who
        seen.add(id)
        animate(someone(id, () => person(actor.copy, portraits, n.who, cast[n.who].look)), n, 'patrol')
      }
    for (const n of g.npcs) {
      if (n.who === 'boss') continue
      const id = 'npc-' + n.who
      seen.add(id)
      animate(someone(id, () => person(actor.copy, portraits, n.who, cast[n.who].look, n.who === 'farrokh' && !g.has('k:farrokh'))), n, 'patrol')
      const p = people.get(id)!
      if (p.torch) shine(p, n, g.step.t === 'tail', 0xffe2a4, 0.9)
    }
    let boss: { x: number; z: number; yaw: number; speed: number; mode: string } | null = null
    const cap = g.npcs.find((n) => n.who === 'boss')
    if (cap) boss = { ...cap, mode: 'patrol' }
    for (const q of g.guards) {
      if (q.boss) {
        boss = { ...q, mode: q.state === 'chase' ? 'CHASING' : q.state === 'patrol' ? 'patrol' : 'SEARCHING' }
        continue
      }
      const id = 'guard-' + (q.id % 7)
      if (seen.has(id)) continue
      seen.add(id)
      const p = someone(id, () => person(actor.copy, portraits, 'patrol' + (q.id % 3), patrolLooks[q.id % 3], true))
      animate(p, q, q.state === 'chase' ? 'CHASING' : q.state === 'patrol' ? 'patrol' : 'SEARCHING')
      shine(p, q, !shot, q.state === 'chase' ? 0xff5a38 : q.state === 'patrol' ? 0xffe2a4 : 0xffa53a, q.state === 'patrol' ? 0.9 : 1.2)
    }
    actor.root.visible = bossBlob.visible = !!boss
    if (boss) {
      if (actor.root.parent !== scene) scene.add(actor.root)
      actor.root.position.set(boss.x, 0.03, boss.z)
      actor.root.rotation.y = boss.yaw
      bossBlob.position.set(boss.x, 0.055, boss.z)
      actor.speak(g.tongue?.who === 'boss' ? g.tongue.open : 0)
      actor.animate(dt, boss.speed, boss.mode, 0)
      director.act(actor.root, shot?.now.act?.boss, clock, 0)
    }
    for (const [id, p] of people) if (!seen.has(id)) {
        p.root.visible = p.blob.visible = false
        if (p.beam) p.beam.mesh.visible = false
      }

    sitters.visible = g.save.chapter < framed && !g.save.done && !shot?.now.cast?.hassan && !shot?.now.cast?.zarif
    fireworks.visible = !!e.party
    if (e.party && shot) {
      const s = shot.now
      dug.set(s.look[0] - s.cam[0], 0, s.look[2] - s.cam[2]).normalize()
      sparkMat.uniforms.at.value.set(s.cam[0] + dug.x * 36, 0, s.cam[2] + dug.z * 36)
      sparkMat.uniforms.side.value.set(-dug.z, 0, dug.x)
    }
    for (const c of coats) c.list.length = 0
    jackets.forEach((q, i) => {
      const d = Math.hypot(q.x - cam.x, q.z - cam.z),
        here = g.jacketAt(i) && d < 30
      const seen = here && (d < 5 || veil.person(cam, q.x, q.z))
      if (seen) coats[Number(d > (level.now ? 7 : 4))].list.push(i)
      if (seen && !shot) embers.put(q.x, 0.2, q.z, 1.5, 1.5, cosy, 0.3 * T.MathUtils.smoothstep(20 - d, 0, 12) * (0.8 + 0.2 * Math.sin(clock * 2.2 + i)))
    })
    embers.done()
    for (const c of coats) {
      const key = c.list.join()
      c.o.visible = !!key
      if (key === c.shown) continue
      c.shown = key
      c.o.count = c.list.length
      helper.scale.setScalar(1.15)
      c.list.forEach((i, k) => {
        helper.position.set(jackets[i].x, 0.05, jackets[i].z)
        helper.rotation.set(0, i * 2.1, 0)
        helper.updateMatrix()
        c.o.setMatrixAt(k, helper.matrix)
        for (const key of ['hue', 'light', 'from'] as const) (c.o.geometry.attributes[key].array as Float32Array).set(c.all[key].subarray(i * 3, i * 3 + 3), k * 3)
      })
      helper.scale.setScalar(1)
      c.o.instanceMatrix.needsUpdate = true
      for (const key of ['hue', 'light', 'from'] as const) c.o.geometry.attributes[key].needsUpdate = true
    }
    const what = g.step.t === 'find' ? g.step.what : ''
    finds.forEach((f, i) => {
      const q = g.finds[i]
      const d = q ? Math.hypot(q.x - cam.x, q.z - cam.z) : 99
      f.g.visible = !!q && !q.got && !shot && d < 34 && (d < 5 || veil.person(cam, q.x, q.z))
      if (!f.g.visible) return
      const name = what + i
      if (f.held !== name) {
        for (const o of [...f.g.children]) if (o !== f.halo) o.removeFromParent()
        let model = pieces_.get(name)
        if (!model) pieces_.set(name, (model = thing(what, i, m)))
        f.g.add(model)
        f.held = name
      }
      // Every spot is a hand above the shelf, the floor or the snow that carries it.
      f.g.position.set(q.x, q.y - 0.2, q.z)
      f.g.rotation.y = i * 1.7 + 0.4
      f.halo.material.opacity = 0.5 * T.MathUtils.smoothstep(9 - d, 0, 5) * (0.7 + 0.3 * Math.sin(clock * 4 + i))
    })
    load.visible = !!e.heavy && !shot && !g.hidden
    load.position.y = -0.62 + 0.012 * Math.sin(bob * 6.1)
    // A failed street lamp must not live on in the glass.
    const mood_ = Math.round(shared.uPower.value * 2) + 4 * Math.round(mood.dawn * 2) + (e.storm ? 32 : 0)
    if (mood_ !== lastGleam) windows.stale()
    lastGleam = mood_
    windows.draw(renderer, cam, level.now, fresh, bare)
    mirrors.draw(renderer, camera, room, level.now, (twin, glass_) => {
      const kept = fill.position.clone(),
        keptPower = fill.intensity
      const was = scene.children.map((o) => [o, o.visible] as const)
      hung.draw(twin, near)
      fall.hide()
      load.visible = self.root.visible = false
      // The one face you never see in a first-person game.
      let twinself: (Person & { blob: T.Mesh }) | null = null
      if (!shot && !g.hidden && !people.get('npc-me')?.root.visible) {
        const p = someone('npc-me', () => person(actor.copy, portraits, 'me', cast.me.look))
        p.root.visible = true
        p.root.position.set(x, 0.03, z)
        p.root.rotation.y = a.yaw + pi
        for (const o of p.near) o.visible = true
        for (const o of p.far) o.visible = false
        p.animate(clock - reflected > 0.2 ? dt : clock - reflected, pace < 0.15 ? 0 : pace, 'patrol', 0, course)
        reflected = clock
        p.blob.visible = true
        p.blob.position.set(x, 0.055, z)
        // Light from the glass side, or your own face would be a dark hole in it.
        fill.position.set(x - glass_.x * 0.9, 2.05, z - glass_.z * 0.9)
        fill.intensity = 3.4 * Math.max(0.25, shared.uPower.value)
        twinself = p
      }
      settle()
      return () => {
        scene.matrixWorldAutoUpdate = true
        for (const [o, v] of was) o.visible = v
        if (twinself) twinself.root.visible = twinself.blob.visible = false
        fill.position.copy(kept)
        fill.intensity = keptPower
        hung.draw(camera, near)
        load.visible = !!e.heavy && !shot && !g.hidden
      }
    })
    fresh = false
    settle()
    for (const b of batches) b.aim(camera)
    renderer.render(scene, camera)
    for (const b of batches) b.rest()
    scene.matrixWorldAutoUpdate = true
    prints.settled()
    load.visible = false
  }
  // Most of the town never moves, and most of its people are out of sight. The
  // renderer would work out the place of every bone of theirs for every picture.
  function settle() {
    scene.matrixWorldAutoUpdate = false
    for (const o of scene.children) if (o.visible) o.updateMatrixWorld()
  }
  /** Draws everything there is once, very small. A card builds the last part of a program, and takes
   *  a picture or a shape into its memory, only when it draws them: better now than at a street corner. */
  function rehearse() {
    const above = new T.OrthographicCamera(-75, 75, 55, -55, 0.1, 300),
      hidden: { visible: boolean }[] = [],
      free: T.Object3D[] = [],
      port = renderer.getViewport(new T.Vector4())
    above.position.set(0, 120, 0)
    above.up.set(0, 0, -1)
    above.lookAt(0, 0, 0)
    for (const p of pieces)
      if (!p.visible) {
        hidden.push(p)
        p.visible = true
      }
    scene.traverse((o) => {
      // Another lamp would mean other programs.
      if (!o.visible && !(o as T.Light).isLight) {
        hidden.push(o)
        o.visible = true
      }
      if (o.frustumCulled) {
        free.push(o)
        o.frustumCulled = false
      }
    })
    renderer.setViewport(0, 0, 4, 4)
    renderer.render(scene, above)
    renderer.setViewport(port)
    for (const o of hidden) o.visible = false
    for (const o of free) o.frustumCulled = true
  }
  return {
    scene,
    draw,
    reset() {
      fresh = true
    },
    // The house needs a shorter view, and its own sky.
    leave() {
      camera.far = 69
      camera.updateProjectionMatrix()
    },
    /** A small cut-out of one person, for the map. */
    sketch(who: Who, w = 144, h = 264) {
      const p = person(actor.copy, portraits, who, cast[who].look)
      for (const o of p.far) o.visible = false
      p.animate(0.016, 0, 'patrol', 0)
      p.root.rotation.y = 0.42
      const set = new T.Scene()
      const sun = new T.DirectionalLight(0xfff0d8, 3.4)
      sun.position.set(1.4, 2.6, 3)
      set.add(p.root, sun, new T.HemisphereLight(0xdfeaff, 0x8a6a4a, 2.6))
      const tall = 1.02 * (cast[who].look.size ?? 1),
        wide = (tall * w) / h
      const cam = new T.OrthographicCamera(-wide, wide, tall, -tall, 0.1, 9)
      cam.position.set(0, tall - 0.06, 4)
      const target = new T.WebGLRenderTarget(w, h, { samples: 4 })
      const was = renderer.getRenderTarget(),
        tone = renderer.toneMapping,
        back = renderer.getClearColor(new T.Color()),
        alpha = renderer.getClearAlpha()
      renderer.toneMapping = T.NoToneMapping
      renderer.setClearColor(0, 0)
      renderer.setRenderTarget(target)
      renderer.clear()
      renderer.render(set, cam)
      const raw = new Uint8Array(w * h * 4)
      renderer.readRenderTargetPixels(target, 0, 0, w, h, raw)
      renderer.setRenderTarget(was)
      renderer.setClearColor(back, alpha)
      renderer.toneMapping = tone
      target.dispose()
      const c = document.createElement('canvas')
      c.width = w
      c.height = h
      const pen = c.getContext('2d')!,
        img = pen.createImageData(w, h)
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4,
            j = ((h - 1 - y) * w + x) * 4
          for (let k = 0; k < 3; k++) img.data[i + k] = 255 * (raw[j + k] / 255) ** (1 / 2.2)
          img.data[i + 3] = raw[j + 3]
        }
      pen.putImageData(img, 0, 0)
      // A pale outline keeps the figure readable on every colour of paper.
      const out = document.createElement('canvas')
      out.width = w + 16
      out.height = h + 16
      const q = out.getContext('2d')!
      q.filter = 'brightness(0) invert(1)'
      for (let i = 0; i < 12; i++) q.drawImage(c, 8 + 6 * Math.cos(i * 0.524), 8 + 6 * Math.sin(i * 0.524))
      q.filter = 'none'
      q.drawImage(c, 8, 8)
      return out
    },
    async warm() {
      // Build the first patrol and both light states while the title card is up.
      for (let i = 0; i < 2; i++) someone('guard-' + i, () => person(actor.copy, portraits, 'patrol' + (i % 3), patrolLooks[i % 3], true))
      await renderer.compileAsync(scene, camera)
      if (level.now === 2) rehearse()
      const dense = shared.uDense.value
      shared.uDense.value = 0
      windows.portray(renderer, alone)
      shared.uDense.value = dense
    },
  }
}
