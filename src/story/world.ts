import { rect, blocked, type Box, type Point } from '../sim.ts'
import { clear } from '../navigation.ts'
import { comforts, footprints } from './comforts.ts'
import { bulk, fixtures } from './fixtures.ts'

// The neighbourhood behind the courtyard gate. One list of solids feeds the
// renderer, the collision grid, sight lines and path finding.
export type Fit =
  | 'pupil' | 'board' | 'desk' | 'boss' | 'cabinet' | 'shelf' | 'medicine' | 'records' | 'counter' | 'dough' | 'flour' | 'oven' | 'bed' | 'glass'
  | 'daybed' | 'divan' | 'korsi' | 'dresser' | 'teabar' | 'work' | 'tools' | 'chest' | 'stand' | 'console' | 'foam' | 'planter' | 'pool' | 'ledge'
  | 'rack' | 'crate' | 'transformer' | 'panel' | 'tank' | 'seat' | 'drape'
// A solid with a fit is drawn as furniture. r turns its front, seen from above.
export type Solid = Box & { y0: number; y1: number; c: number; k: number; ghost?: boolean; unseen?: boolean; hole?: Box & { y0: number; y1: number }; f?: Fit; r?: number }
export type Side = 'n' | 's' | 'e' | 'w'
export type Spot = { x: number; y: number; z: number }
export type PropKind = 'tree' | 'lamp' | 'barrel' | 'car' | 'bench' | 'bin' | 'heater' | 'mound' | 'boiler' | 'mast'
export type Prop = { kind: PropKind; x: number; z: number; r: number; s: number; c?: number }
export const enum K {
  Plain,
  Brick,
  Snow,
  Ice,
  Wood,
  Tile,
  Glow,
}
export type Place = Box & {
  id: PlaceId
  name: string
  side: Side
  yard: boolean
  guarded: boolean
  door: Point
  inside: Point
  station: Point
  light: number
  spots: Spot[]
}
export type PlaceId =
  | 'school'
  | 'clinic'
  | 'bakery'
  | 'pharmacy'
  | 'power'
  | 'warehouse'
  | 'teahouse'
  | 'workshop'
  | 'nane'
  | 'radio'
  | 'greenhouse'
  | 'bath'
  | 'office'
  | 'gas'
  | DenId
  | 'lab'
/** Rooms where an old gramophone keeps the story by hand. */
export const dens = ['den1', 'den2', 'den3'] as const
export type DenId = (typeof dens)[number]
export const isDen = (id?: string | null): id is DenId => !!id && (dens as readonly string[]).includes(id)

const lots: [PlaceId, string, number, number, number, number, Side, number, string?][] = [
  ['school', 'دبستان امید', -27, -25.5, 18, 11, 'n', 0xffdf9c],
  ['clinic', 'درمانگاه', -9, -25.5, 10, 11, 'n', 0xcdeaff],
  ['bakery', 'نانوایی رحمت', -31, -10.5, 10, 11, 's', 0xffb35c],
  ['pharmacy', 'داروخانهٔ شیرین', -9, -10.5, 10, 11, 's', 0xc9ffe2],
  ['power', 'پست برق', 11, -25.5, 14, 11, 'n', 0x9fd0ff, 'yard'],
  ['warehouse', 'انبار توقیفی‌ها', 28, -25.5, 16, 11, 'n', 0x9db8d8, 'guarded'],
  ['teahouse', 'قهوه‌خانهٔ تقی', 9, -10.5, 10, 11, 's', 0xffa957],
  ['workshop', 'تعمیرگاه اوس‌جواد', 30, -10.5, 12, 11, 's', 0xffc98a],
  ['nane', 'خانهٔ ننه‌گلی', -31, 10.5, 10, 11, 'n', 0xff9f52],
  ['radio', 'رادیو محله', -9, 10.5, 10, 11, 'n', 0xd9b3ff],
  ['greenhouse', 'گلخانه', -11, 25.5, 14, 11, 's', 0xeaffcf],
  ['bath', 'حمام قدیمی', 11, 26.5, 14, 9, 's', 0x8fe0e6],
  ['office', 'ادارهٔ گرمایش', 52.5, 0, 15, 20, 'w', 0xffe2bd, 'guarded'],
  ['gas', 'ایستگاه گاز', -52.5, 0, 15, 16, 'e', 0xffe08a, 'yard'],
]
let seed = 90417
const rnd = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
export const solids: Solid[] = []
export const props: Prop[] = []
export const places = {} as Record<PlaceId, Place>
function solid(x: number, z: number, w: number, d: number, y0: number, y1: number, c: number, k = K.Plain as number, ghost = false) {
  solids.push({ x, z, w, d, y0, y1, c, k, ghost })
}
function prop(kind: PropKind, x: number, z: number, r = 0, s = 1) {
  props.push({ kind, x, z, r, s })
  const size = { tree: 0.5, lamp: 0.24, barrel: 0.66, car: 0, bench: 0, bin: 0, heater: 0, mound: 0, boiler: 0, mast: 0.4 }[kind]
  if (size) invisible.push({ x, z, w: size * s, d: size * s, y1: kind === 'barrel' ? 0.95 : 4 })
}
const invisible: (Box & { y1: number; late?: boolean })[] = []

// Local frame: u runs along the frontage, v runs inwards from the door.
export function frame(a: Box & { side: Side }) {
  const across = a.side === 'n' || a.side === 's'
  const front = across ? a.w : a.d,
    depth = across ? a.d : a.w
  const at = (u: number, v: number): Point => {
    if (a.side === 's') return { x: a.x + u, z: a.z + a.d / 2 - v }
    if (a.side === 'n') return { x: a.x + u, z: a.z - a.d / 2 + v }
    if (a.side === 'e') return { x: a.x + a.w / 2 - v, z: a.z + u }
    return { x: a.x - a.w / 2 + v, z: a.z + u }
  }
  const put = (u: number, v: number, su: number, sv: number, y0: number, y1: number, c: number, k = 0, ghost = false) => {
    const q = at(u, v)
    solid(q.x, q.z, across ? su : sv, across ? sv : su, y0, y1, c, k, ghost)
  }
  return { front, depth, at, put }
}
const roofline = 3.3
function building(id: PlaceId, name: string, x: number, z: number, w: number, d: number, side: Side, light: number, flag?: string) {
  const yard = flag === 'yard'
  const f = frame({ x, z, w, d, side })
  const { front: F, depth: D, at, put } = f
  const gap = yard ? 2.6 : 1.9,
    wing = (F - gap) / 2,
    t = 0.3,
    top = yard ? 2.3 : roofline
  const c = yard ? 0x667583 : [0xb89a78, 0x9c7f6c, 0xa99b86, 0x8a92a0][Math.floor(rnd() * 4)]
  const k = K.Brick
  for (const s of [-1, 1]) {
    put(s * (gap / 2 + wing / 2), t / 2, wing, t, 0, top, c, k)
    // Real openings for the shop windows. A wall still stops whoever leans on it.
    if (!yard) solids[solids.length - 1].hole = { ...at(s * F * 0.33, t / 2), w: F * 0.2, d: F * 0.2, y0: 1, y1: 2.35 }
    put(s * (F / 2 - t / 2), D / 2, t, D, 0, top, c, k)
    if (!yard) put(s * (gap / 2 + 0.09), 0.1, 0.18, 0.5, 0, 2.6, 0x4a2f22, K.Wood)
    // The jambs still stop a shoulder, but the Blender doors cover them.
    if (!yard) solids[solids.length - 1].unseen = true
  }
  put(0, D - t / 2, F, t, 0, top, c, k)
  const spots: Spot[] = []
  // Low furniture doubles as a hiding place for the things people look for.
  const dress = (u: number, v: number, su: number, sv: number, f: Fit) => {
    // Pieces along a side wall face the room. The rest face the door.
    const aside = Math.abs(u) > F / 2 - 1.4 && sv > su
    const a = at(u, v),
      b = aside ? at(u - Math.sign(u), v) : at(u, v - 1)
    Object.assign(solids[solids.length - 1], { f, r: Math.atan2(b.x - a.x, b.z - a.z) })
  }
  const low = (u: number, v: number, su: number, sv: number, h: number, col: number, f: Fit, kind = K.Wood as number) => {
    put(u, v, su, sv, 0, h, col, kind)
    dress(u, v, su, sv, f)
    if (h < 1.3) spots.push({ ...at(u, v), y: h + 0.2 })
  }
  const tall = (u: number, v: number, su: number, sv: number, h: number, col: number, f: Fit | null, kind = K.Wood as number) => {
    put(u, v, su, sv, 0, h, col, kind)
    if (f) dress(u, v, su, sv, f)
  }
  const item = (kind: PropKind, u: number, v: number, s = 1, r = 0) => {
    const q = at(u, v)
    prop(kind, q.x, q.z, r, s)
  }
  if (!yard) {
    // Floor, lintel, ceiling and one closed storey above the shop.
    put(0, D / 2, F, D, -0.05, 0.03, id === 'lab' ? 0xa32d22 : id === 'bath' || id === 'clinic' || id === 'pharmacy' ? 0xa9c4c8 : 0x8a5f43, id === 'bath' || id === 'clinic' || id === 'pharmacy' ? K.Tile : K.Wood, true)
    put(0, 0.15, gap, t, 2.6, roofline, c, k)
    put(0, D / 2, F, D, roofline, roofline + 0.25, 0xcdbfa8)
    const upper = id === 'greenhouse' ? 0.8 : 3 + rnd() * 1.4
    put(0, D / 2, F, D, roofline + 0.25, roofline + upper, c, k)
    put(0, D / 2, F + 0.3, D + 0.3, roofline + upper, roofline + upper + 0.28, 0xdfeaf7, K.Snow)
    if (upper > 2) for (let i = 0; i < 3; i++) put((i - 1) * F * 0.29, -0.02, 1.2, 0.06, 4.3, 5.7, i === 1 ? 0xffbe6b : 0x35506c, i === 1 ? K.Glow : K.Tile, true)
    for (const s of [-1, 1]) put(s * F * 0.33, -0.02, F * 0.2, 0.06, 1, 2.35, light, K.Glow, true)
    put(0, D / 2, 1.4, 0.5, roofline - 0.09, roofline - 0.01, 0xfff0cc, K.Glow, true)
  }
  const L = F / 2 - 0.75
  switch (id) {
    case 'school':
      for (const u of [-6, -3, 3, 6]) for (const v of [4, 6.6]) low(u, v, 1.4, 0.7, 0.75, 0xa77748, 'pupil')
      tall(0, D - 0.4, 6, 0.14, 2.3, 0x1e4a3a, 'board', K.Plain)
      low(-4.6, D - 1.3, 1.9, 0.8, 0.9, 0x7a4a2c, 'desk')
      tall(L, D - 1, 0.9, 1.3, 2.1, 0x6f7f8c, 'cabinet')
      item('heater', 5, D - 1.2)
      break
    case 'clinic':
      low(-L + 0.2, 4, 1.1, 2.2, 0.7, 0xdce9ef, 'bed', K.Plain)
      low(-L + 0.2, 7.5, 1.1, 2.2, 0.7, 0xdce9ef, 'bed', K.Plain)
      low(L - 0.1, 3.4, 1.1, 1.8, 0.95, 0x7fb3c4, 'counter', K.Plain)
      tall(L - 0.1, 7.6, 0.8, 2.6, 2, 0xd8e6ea, 'glass', K.Plain)
      low(0, D - 0.9, 2.6, 0.7, 0.95, 0x8fb9c6, 'desk', K.Plain)
      break
    case 'bakery':
      low(-2.6, 3, 2.6, 0.8, 1, 0xb07b4a, 'counter')
      low(L - 0.1, 5.2, 0.9, 2.8, 0.95, 0xc59a66, 'dough')
      tall(0, D - 1, 4.2, 1.4, 2.1, 0xa1553a, 'oven', K.Brick)
      put(0, D - 1.72, 1.5, 0.06, 0.8, 1.45, 0xff7a22, K.Glow, true)
      low(-L, D - 3, 1, 1.6, 0.6, 0xe9dfca, 'flour', K.Plain)
      break
    case 'pharmacy':
      low(-1.6, 6, 4.4, 0.7, 1.05, 0xd4efe2, 'counter', K.Plain)
      tall(0, D - 0.6, 7, 0.6, 2.4, 0xe2efe9, 'medicine', K.Plain)
      low(-L, 2.6, 0.8, 1.8, 0.5, 0x4f8f77, 'divan', K.Plain)
      tall(L, 6, 0.7, 3, 2.1, 0xc8ded6, 'medicine', K.Plain)
      low(L, 2.4, 0.8, 1.2, 0.9, 0x8dc1ad, 'counter', K.Plain)
      break
    case 'power':
      tall(-3.8, 6.5, 2.2, 2.4, 2.2, 0x5b7a8e, 'transformer', K.Plain)
      tall(3.8, 6.5, 2.2, 2.4, 2.2, 0x5b7a8e, 'transformer', K.Plain)
      tall(0, D - 0.9, 3, 0.9, 2, 0x9aa7ae, 'panel', K.Plain)
      low(-5.9, 3, 0.9, 1.5, 0.8, 0x7d5a3a, 'crate')
      low(5.9, 3, 0.9, 1.5, 0.8, 0x7d5a3a, 'crate')
      item('mast', -6, 9.2)
      break
    case 'warehouse':
      for (const u of [-5, 0, 5]) tall(u, 4.4, 2.6, 0.9, 2.3, 0x68737b, 'rack', K.Plain)
      for (const u of [-3, 3]) tall(u, 7.4, 2.8, 0.9, 2.3, 0x68737b, 'rack', K.Plain)
      low(-L, 7.6, 1, 1.4, 0.9, 0x8a6a44, 'crate')
      low(L, 7.6, 1, 1.4, 0.9, 0x8a6a44, 'crate')
      low(-L, 2.6, 1, 1.4, 0.8, 0x8a6a44, 'crate')
      low(L, 2.2, 1, 1.4, 0.8, 0x8a6a44, 'crate')
      for (const u of [-6, -4.8, 4.8, 6]) item('heater', u, D - 0.9)
      low(0, D - 0.9, 1.8, 0.8, 1, 0x51606b, 'desk', K.Plain)
      break
    case 'teahouse':
      for (const s of [-1, 1]) for (const v of [3.6, 6.4]) low(s * 2.9, v, 1.5, 1.2, 0.55, 0x9b2d35, 'daybed', K.Plain)
      low(0, D - 1, 3.4, 0.8, 1.05, 0x7d4a29, 'teabar')
      item('heater', L, D - 1)
      break
    case 'workshop':
      low(-L, 4, 1, 3, 0.95, 0x7c5a3b, 'work')
      low(L, 4, 1, 3, 0.95, 0x7c5a3b, 'work')
      tall(-3.2, D - 0.6, 3, 0.6, 2.2, 0x59646d, 'tools', K.Plain)
      low(2.6, D - 1, 2.8, 0.9, 0.9, 0x8d3c30, 'chest', K.Plain)
      low(-2.4, 5.2, 1.5, 1.1, 0.7, 0x6b7a86, 'stand', K.Plain)
      item('heater', 0, D - 0.8)
      break
    case 'nane':
      low(-L + 0.2, 4.6, 1.2, 3.6, 0.5, 0xa83a3a, 'divan', K.Plain)
      low(1.7, 5, 1.6, 1.2, 0.45, 0x8a5a34, 'korsi')
      low(L - 0.1, 7.5, 0.9, 2, 1, 0x7b4a2e, 'dresser')
      low(-1.2, D - 0.9, 1.8, 0.7, 0.95, 0x7b4a2e, 'dresser')
      item('heater', 1.6, D - 0.9)
      break
    case 'radio':
      low(0, 6.8, 3.4, 0.9, 0.9, 0x4b3b66, 'console', K.Plain)
      tall(-L, 6.4, 0.8, 3.4, 2, 0x3a3348, 'records', K.Plain)
      low(L, 3.4, 0.9, 1.9, 0.6, 0x7b5fa8, 'divan', K.Plain)
      low(L, 7.6, 0.9, 1.9, 0.9, 0x5c4a7c, 'desk', K.Plain)
      tall(0, D - 0.5, 5, 0.4, 2.2, 0x2c2738, 'foam', K.Plain)
      break
    case 'greenhouse':
      for (const u of [-4.4, 0, 4.4]) for (const v of [4.4, 7.4]) if (u || v > 5) low(u, v, 2.6, 1, 0.8, 0x5f8a45, 'planter', K.Plain)
      low(-L, D - 1, 1, 1, 0.8, 0x9a6d42, 'crate')
      low(L, D - 1, 1, 1, 0.8, 0x9a6d42, 'crate')
      break
    case 'bath':
      low(-4.2, 4.6, 2.3, 2.3, 0.45, 0x4fa7b5, 'pool', K.Tile)
      low(4.4, 3, 2.4, 0.8, 0.5, 0x7ec0c4, 'ledge', K.Tile)
      low(L, 6.4, 0.9, 1.6, 0.9, 0x7a5a3c, 'dresser')
      item('boiler', 0, D - 1.4)
      tall(0, D - 1.4, 2.6, 1.5, 1.9, 0xa1553a, null, K.Brick)
      break
    case 'gas':
      for (const u of [-4.4, 4.4]) tall(u, 7, 2.4, 3, 2, 0xc9a43c, 'tank', K.Plain)
      tall(0, D - 1.6, 3.4, 1.2, 1.7, 0xb8bfc4, 'panel', K.Plain)
      low(-6.6, 3.2, 1, 1.4, 0.8, 0x7d5a3a, 'crate')
      low(6.6, 3.2, 1, 1.4, 0.8, 0x7d5a3a, 'crate')
      low(6.6, D - 2, 1, 1.4, 0.8, 0x7d5a3a, 'crate')
      break
    case 'office': {
      const wall = (u: number, v: number, su: number, sv: number) => tall(u, v, su, sv, roofline, 0xb5a78f, null, K.Brick)
      wall(-8.55, 5, 2.6, 0.2)
      wall(0, 5, 10.7, 0.2)
      wall(8.55, 5, 2.6, 0.2)
      wall(-5.4, 10, 8.9, 0.2)
      wall(5.4, 10, 8.9, 0.2)
      for (const s of [-1, 1]) {
        wall(s * 3, 5.8, 0.2, 1.5)
        wall(s * 3, 9.25, 0.2, 1.4)
        low(s * 7.6, 8.8, 2.4, 0.9, 0.85, 0x7a5232, 'desk')
        low(s * 8.7, 2.4, 1.1, 2, 0.85, 0x7a5232, 'counter')
        low(s * 4.2, 3.9, 1.8, 0.7, 0.8, 0x6e7f8a, 'divan', K.Plain)
        tall(s * 9.2, 6.4, 0.7, 1.6, 2, 0x66727a, 'cabinet', K.Plain)
        for (const v of [11, 12.2, 13.4]) item('heater', s * 9.1, v, 1, 0)
        low(s * 6, 13.6, 1.8, 0.8, 0.9, 0x5a3620, 'dresser')
      }
      low(0, 12.4, 3.4, 1.1, 0.9, 0x4d2c1a, 'boss')
      tall(0, D - 0.6, 1.4, 0.6, 1.6, 0x2c343b, 'seat', K.Plain)
      for (const s of [-1, 1]) tall(s * 2.7, D - 0.42, 2.7, 0.14, roofline, 0x7d1f2b, 'drape', K.Plain)
      break
    }
  }
  const thing = (u: number, v: number, su: number, sv: number, h: number) => {
    put(u, v, su, sv, 0, h, 0xffffff)
    solids[solids.length - 1].unseen = true
  }
  if (isDen(id)) {
    // A short, warm room. Whatever lies behind the wall is nobody's business.
    put(0, 7.1, F, 0.2, 0, roofline, 0x6b4a3a, K.Brick)
    thing(0, 6.35, 1.5, 0.85, 0.9)
    thing(-L + 0.25, 4.6, 1, 1.1, 0.95)
    thing(L + 0.15, 4.6, 0.7, 2.2, 1.9)
  } else if (id === 'lab') {
    thing(0, 5.6, 3.6, 1, 0.95)
    thing(-5.6, 5.4, 1.7, 1.7, 2.5)
    thing(-3.5, D - 1.3, 1.7, 1.7, 2.5)
    thing(5.6, 4.4, 1.1, 3.4, 0.95)
    thing(3.2, D - 0.7, 3, 0.7, 2)
  }
  // Whatever stands on the floor of a room stops a shoulder.
  for (const [name, u, v, y, face = 'out', , scale = 1] of comforts[id] ?? []) {
    const size = footprints[name]
    if (!size || y > 0.1) continue
    const aside = face === 'left' || face === 'right'
    thing(u, v, size[aside ? 1 : 0] * scale, size[aside ? 0 : 1] * scale, size[2] * scale)
  }
  const stationV: Partial<Record<PlaceId, number>> = { office: 13.6, pharmacy: D - 1.7, bath: D - 2.9, bakery: D - 2.6, gas: D - 3, power: D - 2, school: D - 1.5, nane: D - 2, teahouse: D - 2.2, radio: 5.7, den1: 5.2, den2: 5.2, den3: 5.2, lab: 3.4 }
  places[id] = {
    id,
    name,
    x,
    z,
    w,
    d,
    side,
    yard,
    guarded: flag === 'guarded',
    door: at(0, -1.1),
    inside: at(0, id === 'office' ? 2.4 : 2.2),
    station: at(0, stationV[id] ?? D - 2.2),
    light,
    spots,
  }
}
for (const lot of lots) building(...lot)

// Closed houses line the outer edge and fill the lots between the shops.
export const houses: (Box & { h: number })[] = []
const shades = [0xa78a70, 0x8b7768, 0xb3a48f, 0x7e8794, 0x98806f, 0xa9927a]
function block(x: number, z: number, w: number, d: number) {
  const h = 5.6 + rnd() * 4.5,
    c = shades[Math.floor(rnd() * shades.length)]
  houses.push({ x, z, w, d, h })
  rnd()
  solid(x, z, w, d, 0, h, c, K.Brick)
  solid(x, z, w + 0.3, d + 0.3, h, h + 0.3, 0xdce8f6, K.Snow, true)
  for (const y of [1.2, 4.1]) {
    for (const s of [-1, 1]) {
      const n = Math.max(1, Math.floor(w / 3.6)),
        m = Math.max(1, Math.floor(d / 3.6))
      for (let i = 0; i < n; i++) window_(x + ((i + 0.5) / n - 0.5) * w, z + s * (d / 2 + 0.03), 1.1, 0.07, y)
      for (let i = 0; i < m; i++) window_(x + s * (w / 2 + 0.03), z + ((i + 0.5) / m - 0.5) * d, 0.07, 1.1, y)
    }
  }
  if (h > 8.7) attics.push({ x, z, w, d })
}
// Tall houses have a third row of windows. They come last, so that they leave
// every other throw of the dice in its place.
const attics: Box[] = []
function window_(x: number, z: number, w: number, d: number, y: number) {
  if (Math.abs(x) > 45.5 || Math.abs(z) > 40.5) return
  const on = rnd() > 0.72
  solid(x, z, w, d, y, y + 1.35, on ? (rnd() > 0.4 ? 0xffb968 : 0xd99a5e) : 0x2c4158, on ? K.Glow : K.Tile, true)
}
export const half = { x: 44, z: 39 }
block(-22, -10.5, 8, 11)
block(17.5, -10.5, 7, 11)
block(-22, 10.5, 8, 11)
block(-28, 25.5, 16, 11)
block(28.5, 26.5, 15, 9)
for (const s of [-1, 1]) {
  for (let i = 0; i < 9; i++) block(-53.3 + i * 13.33, s * 44.5, 13.33, 11)
  for (const [from, to] of [
    [-39, -25],
    [-25, s < 0 ? -8 : -10],
    [s < 0 ? 8 : 10, 25],
    [25, 39],
  ])
    block(s * 51.8, (from + to) / 2, 15.6, to - from)
}
// The protagonist's own gate opens on the southern street.
export const homeGate = { x: -28, z: 32.4 }
solid(-28, 31.03, 2.2, 0.1, 0, 2.5, 0x2f6b62, K.Plain, true)
solid(-28, 31.02, 2.7, 0.14, 2.5, 2.8, 0xd6a552, K.Plain, true)

// Park, square and street furniture.
for (let i = 0; i < 26; i++) {
  const x = 6 + rnd() * 29,
    z = 6.4 + rnd() * 12.6
  if (Math.hypot(x - 20, z - 12.5) < 4.6 || props.some((q) => Math.hypot(q.x - x, q.z - z) < 2.3)) continue
  prop('tree', x, z, rnd() * 6, 0.85 + rnd() * 0.5)
}
const drawnBefore = solids.length
for (const a of [0, 1, 2, 3, 4, 5]) solid(20 + 2.7 * Math.cos((a * Math.PI) / 3), 12.5 + 2.7 * Math.sin((a * Math.PI) / 3), 0.2, 0.2, 0, 2.7, 0x6d4630, K.Wood)
solid(20, 12.5, 6.4, 6.4, 2.7, 2.95, 0xcfdff0, K.Snow)
solid(20, 12.5, 1.5, 1.5, 0, 0.55, 0x8f9aa6, K.Brick)
for (const [x, z] of [[12, 9], [28, 9], [12, 17], [28, 17], [5.2, 12]]) solid(x, z, 1.9, 0.55, 0, 0.5, 0x7b5236, K.Wood)
solid(39.2, 36.6, 4.6, 0.2, 0, 2.3, 0x4d6b80, K.Plain)
solid(39.2, 35.9, 4.6, 1.8, 2.3, 2.45, 0xdce8f6, K.Snow)
solid(3.1, 4.2, 1.8, 1.8, 0, 2.2, 0x2f6f8a, K.Plain)
solid(3.1, 4.2, 2.3, 2.3, 2.2, 2.42, 0xe4eefb, K.Snow)
// The player walks around these boxes and sees the pieces of tools/street.py.
for (const s of solids.slice(drawnBefore)) s.unseen = true
const carShades = [0xb9c4cc, 0x7c2f2c, 0x33506d, 0xcfc7a8, 0x4d5a4c]
for (const [x, z, along] of [
  [-14, 3.7, 0], [-22, -3.7, 0], [12, -3.7, 0], [26, 3.7, 0], [-37, 16, 1], [-43, -20, 1], [3, -29, 1], [-3, 20, 1],
  [37, -14, 1], [43, 22, 1], [-20, -38, 0], [22, -38, 0], [-12, 38, 0], [16, 32.2, 0], [30, 38, 0], [-36.8, -33, 1],
]) {
  prop('car', x, z, along ? Math.PI / 2 : 0, 1)
  const c = carShades[Math.floor(rnd() * 5)]
  solid(x, z, along ? 1.7 : 4, along ? 4 : 1.7, 0.28, 0.86, c)
  solid(x, z, along ? 1.5 : 2.2, along ? 2.2 : 1.5, 0.86, 1.4, 0x25384a, K.Tile)
  solid(x, z, along ? 1.6 : 2.3, along ? 2.3 : 1.6, 1.4, 1.55, 0xe2ecf8, K.Snow)
  for (const s of solids.slice(-3)) s.unseen = true
  props[props.length - 1].c = c
}
export const benches = [[12, 9], [28, 9], [12, 17], [28, 17], [5.2, 12]] as const
export type Lamp = { x: number; z: number; y: number; r: number; c: number }
export const lamps: Lamp[] = []
const lampAt = (x: number, z: number) => {
  prop('lamp', x, z, 0, 1)
  // Sodium lamps, and here and there one that the council has replaced.
  lamps.push({ x, z, y: 3.7, r: 10.5, c: lamps.length % 4 === 2 ? 0xc4dcff : 0xffb765 })
}
for (const x of [-30, -16, 16, 32]) {
  lampAt(x, 4.4)
  lampAt(x + (x < -20 ? -4 : 3), -31.6)
  lampAt(x - 3, 31.7)
}
for (const z of [-24, -12, 13, 25]) for (const x of [-36.6, -3.4, 36.6]) lampAt(x, z)
lampAt(20, 21)
lampAt(16, -18)
lampAt(-16, 18)
export const barrels: Point[] = [
  { x: -39, z: 34 }, { x: 1.6, z: 32 }, { x: -41, z: 1.5 }, { x: -1.8, z: -4.2 }, { x: 24, z: 14 }, { x: 40, z: -33 },
  { x: -2, z: -36.5 }, { x: -41.5, z: -36 }, { x: 41.5, z: 13 }, { x: 22.5, z: -18 }, { x: -16, z: -18 }, { x: 19, z: 33 },
]
for (const b of barrels) {
  prop('barrel', b.x, b.z)
  lamps.push({ ...b, y: 1.1, r: 6, c: 0xff7a2a })
}
export const hides: Point[] = [
  { x: -24, z: -18.6 }, { x: 9, z: -18.8 }, { x: 34, z: -17.2 }, { x: -25, z: 18.8 }, { x: -8, z: 17.4 }, { x: 25, z: 21 },
  { x: 6.2, z: 21 }, { x: -37, z: 6 }, { x: 37, z: -28 }, { x: -3.2, z: 28 }, { x: 37, z: 28 }, { x: -37, z: -10 },
  { x: 14, z: 4.4 }, { x: 4.4, z: -30 }, { x: -17, z: -30 }, { x: -20, z: 32.2 }, { x: 34, z: 5.6 }, { x: -43, z: 12 },
]
for (const h of hides) {
  prop('bin', h.x, h.z)
  solid(h.x, h.z, 1.5, 1, 0, 1.15, 0x2d5a48)
  solid(h.x, h.z, 1.6, 1.1, 1.15, 1.32, 0xdbe7f5, K.Snow)
  for (const s of solids.slice(-2)) s.unseen = true
}
for (let i = 0; i < 46; i++) {
  const x = -42 + rnd() * 84,
    z = -37 + rnd() * 74
  prop('mound', x, z, rnd() * 6, 0.5 + rnd() * 0.9)
}
// The shops have neighbours upstairs, so their other walls have windows as well.
for (const p of Object.values(places)) {
  if (p.yard) continue
  for (const y of p.id === 'greenhouse' ? [1.2] : [1.2, 4.1])
    for (const [k, side] of (['s', 'e', 'n', 'w'] as const).entries()) {
      if (side === p.side) continue
      const wide = k % 2 ? p.d : p.w,
        n = Math.max(1, Math.floor(wide / 3.6))
      for (let i = 0; i < n; i++) {
        const u = ((i + 0.5) / n - 0.5) * wide
        const s = k === 0 || k === 1 ? 1 : -1
        if (k % 2) window_(p.x + s * (p.w / 2 + 0.03), p.z + u, 0.07, 1.1, y)
        else window_(p.x + u, p.z + s * (p.d / 2 + 0.03), 1.1, 0.07, y)
      }
    }
}

for (const { x, z, w, d } of attics)
  for (const s of [-1, 1]) {
    const n = Math.max(1, Math.floor(w / 3.6)),
      m = Math.max(1, Math.floor(d / 3.6))
    for (let i = 0; i < n; i++) window_(x + ((i + 0.5) / n - 0.5) * w, z + s * (d / 2 + 0.03), 1.1, 0.07, 6.9)
    for (let i = 0; i < m; i++) window_(x + s * (w / 2 + 0.03), z + ((i + 0.5) / m - 0.5) * d, 0.07, 1.1, 6.9)
  }

// Four of the closed houses are open after all. They were laid like the rest,
// so that every other throw of the dice stays in its place.
const openings: typeof lots = [
  ['den1', 'گرامافون‌خانه', 17.5, -10.5, 7, 11, 's', 0xff9a4a],
  ['den2', 'صفحه‌فروشی یار', -22, 10.5, 8, 11, 's', 0xff9a4a],
  ['den3', 'اتاق آخرین صفحه', -22, -10.5, 8, 11, 'n', 0xff9a4a],
  ['lab', '', 28.5, 26.5, 15, 9, 'n', 0xfff3c4],
]
for (const [, , x, z, w, d] of openings) {
  const within = (s: Point) => Math.abs(s.x - x) < w / 2 + 0.08 && Math.abs(s.z - z) < d / 2 + 0.08
  for (const list of [solids, houses] as Box[][]) for (let i = list.length; i--; ) if (within(list[i])) list.splice(i, 1)
}
for (const lot of openings) building(...lot)
/** A beige camper that has seen warmer deserts. */
export const camper = { x: 34.4, z: 19.7 }
invisible.push({ ...camper, w: 6.1, d: 2.3, y1: 2.9 })

/** Room, place along the front, depth, height, and the wall it hangs on. */
export const looking: [id: PlaceId, u: number, v: number, y: number, face: 'left' | 'right' | 'out'][] = [
  ['nane', 4.7, 4.25, 1.62, 'right'],
  ['bath', -6.65, 5.75, 1.62, 'left'],
  ['pharmacy', 4.65, 1.8, 1.62, 'right'],
  ['clinic', 4.65, 5.2, 1.62, 'right'],
  ['teahouse', 4.7, 7.1, 1.62, 'right'],
  ['radio', 4.7, 5.35, 1.62, 'right'],
  ['bakery', -4.7, 6.6, 1.62, 'left'],
  ['school', -8.7, 5.4, 1.62, 'left'],
  ['workshop', 5.7, 7.05, 1.62, 'right'],
  ['office', 9.7, 11.4, 1.62, 'right'],
  ['den1', -3.2, 1.8, 1.62, 'left'],
  ['den2', -3.7, 1.8, 1.62, 'left'],
  ['den3', -3.7, 1.8, 1.62, 'left'],
]
// A looking glass has a frame and a shelf. Whoever steps up to it stops in front
// of them, so neither eyes nor nose ever go through the silver.
for (const [id, u, v, , face] of looking) {
  const f = frame(places[id]),
    d = { out: [0, -1], left: [1, 0], right: [-1, 0] }[face],
    a = f.at(u + d[0] * 0.17, v + d[1] * 0.17),
    b = f.at(u, v)
  const alongZ = Math.abs(a.x - b.x) > 0.01
  invisible.push({ ...a, w: alongZ ? 0.34 : 1.05, d: alongZ ? 1.05 : 0.34, y1: 1.7 })
}

// Phone booths, poles and handcarts came later. The finds keep their old places.
for (const [name, x, z, turn] of fixtures) {
  const [w, d, h] = bulk[name] ?? []
  if (w) invisible.push({ x, z, w: turn % 2 ? d : w, d: turn % 2 ? w : d, y1: h, late: true })
}

// Collision and sight derive from the same solids. Buckets keep them cheap.
type Tall = Box & { y1: number; late?: boolean }
const all: Tall[] = [
  ...solids.filter((s) => !s.ghost && s.y0 < 1.5 && s.y1 > 0.35),
  ...invisible,
]
export const blocks: Box[] = all
export const opaque: Box[] = all.filter((b) => b.y1 > 1.75 && b.w + b.d > 1)
const size = 6,
  cols = 22,
  rows = 18,
  ox = -66,
  oz = -54
function bucket(list: Box[], pad: number) {
  const cells: Box[][] = Array.from({ length: cols * rows }, () => [])
  for (const b of list)
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++)
        if (Math.abs(b.x - (ox + (i + 0.5) * size)) < b.w / 2 + size / 2 + pad && Math.abs(b.z - (oz + (j + 0.5) * size)) < b.d / 2 + size / 2 + pad)
          cells[j * cols + i].push(b)
  return cells
}
const near = bucket(blocks, 1)
const cellAt = (a: Point) =>
  Math.max(0, Math.min(rows - 1, Math.floor((a.z - oz) / size))) * cols + Math.max(0, Math.min(cols - 1, Math.floor((a.x - ox) / size)))
export const nearby = (a: Point) => near[cellAt(a)]
export function sees(a: Point, b: Point) {
  const x0 = Math.min(a.x, b.x),
    x1 = Math.max(a.x, b.x),
    z0 = Math.min(a.z, b.z),
    z1 = Math.max(a.z, b.z)
  const list = opaque.filter((o) => o.x + o.w / 2 > x0 && o.x - o.w / 2 < x1 && o.z + o.d / 2 > z0 && o.z - o.d / 2 < z1)
  return clear(a, b, list)
}
export function placeAt(a: Point): Place | null {
  for (const id in places) {
    const q = places[id as PlaceId]
    if (Math.abs(a.x - q.x) < q.w / 2 - 0.1 && Math.abs(a.z - q.z) < q.d / 2 - 0.1) return q
  }
  return null
}

// Walkability grid for guards, companions and the route shown to the player.
const step = 0.7
export const grid = { step, nx: Math.floor(120 / step), nz: Math.floor(78 / step), x: -60, z: -39 }
const walk = new Uint8Array(grid.nx * grid.nz)
export const cellPoint = (i: number): Point => ({
  x: grid.x + ((i % grid.nx) + 0.5) * step,
  z: grid.z + (Math.floor(i / grid.nx) + 0.5) * step,
})
const radius = 0.36
for (let i = 0; i < walk.length; i++) {
  const q = cellPoint(i)
  walk[i] = blocked(q, radius, nearby(q)) ? 0 : 1
}
// Flood from the home gate so that nothing is ever planned into a sealed gap.
{
  const start = nearestCell(homeGate)
  const queue = [start]
  walk[start] = 2
  for (let h = 0; h < queue.length; h++)
    for (const d of [1, -1, grid.nx, -grid.nx]) {
      const j = queue[h] + d
      if (walk[j] === 1) {
        walk[j] = 2
        queue.push(j)
      }
    }
  for (let i = 0; i < walk.length; i++) walk[i] = walk[i] === 2 ? 1 : 0
}
export function nearestCell(a: Point) {
  const i = Math.max(0, Math.min(grid.nx - 1, Math.floor((a.x - grid.x) / step))),
    j = Math.max(0, Math.min(grid.nz - 1, Math.floor((a.z - grid.z) / step)))
  let best = j * grid.nx + i
  if (walk[best]) return best
  // The way to something by the wall of a room must not end on the other side of that wall.
  const room = placeAt(a)
  let dist = Infinity
  for (let dj = -4; dj <= 4; dj++)
    for (let di = -4; di <= 4; di++) {
      const x = i + di,
        z = j + dj
      if (x < 0 || z < 0 || x >= grid.nx || z >= grid.nz) continue
      const n = z * grid.nx + x
      if (!walk[n]) continue
      const d = di * di + dj * dj + (placeAt(cellPoint(n)) === room ? 0 : 40)
      if (d < dist) {
        dist = d
        best = n
      }
    }
  return best
}
// Doubles, so that an equal cost compares as equal. Rounded costs reopen
// settled cells over and over and can stall a frame for minutes.
const cost = new Float64Array(walk.length),
  from = new Int32Array(walk.length),
  stamp = new Uint32Array(walk.length)
let run = 0
const heap: number[] = [],
  rank: number[] = []
function push(n: number, r: number) {
  let i = heap.length
  heap.push(n)
  rank.push(r)
  while (i) {
    const q = (i - 1) >> 1
    if (rank[q] <= r) break
    heap[i] = heap[q]
    rank[i] = rank[q]
    i = q
  }
  heap[i] = n
  rank[i] = r
}
function pop() {
  const top = heap[0],
    n = heap.pop()!,
    r = rank.pop()!
  if (heap.length) {
    let i = 0
    for (;;) {
      let c = 2 * i + 1
      if (c >= heap.length) break
      if (c + 1 < heap.length && rank[c + 1] < rank[c]) c++
      if (rank[c] >= r) break
      heap[i] = heap[c]
      rank[i] = rank[c]
      i = c
    }
    heap[i] = n
    rank[i] = r
  }
  return top
}
export function route(a: Point, b: Point): Point[] | null {
  const s = nearestCell(a),
    goal = nearestCell(b)
  if (!walk[s] || !walk[goal]) return null
  run++
  heap.length = rank.length = 0
  const gx = goal % grid.nx,
    gz = Math.floor(goal / grid.nx)
  const guess = (n: number) => {
    const dx = Math.abs((n % grid.nx) - gx),
      dz = Math.abs(Math.floor(n / grid.nx) - gz)
    return Math.max(dx, dz) + 0.414 * Math.min(dx, dz)
  }
  cost[s] = 0
  stamp[s] = run
  from[s] = -1
  push(s, guess(s))
  while (heap.length) {
    const n = pop()
    if (n === goal) break
    const x = n % grid.nx
    for (let dz = -1; dz <= 1; dz++)
      for (let dx = -1; dx <= 1; dx++) {
        if ((!dx && !dz) || x + dx < 0 || x + dx >= grid.nx) continue
        const m = n + dx + dz * grid.nx
        if (!walk[m] || (dx && dz && (!walk[n + dx] || !walk[n + dz * grid.nx]))) continue
        const c = cost[n] + (dx && dz ? 1.414 : 1)
        if (stamp[m] === run && cost[m] <= c) continue
        stamp[m] = run
        cost[m] = c
        from[m] = n
        push(m, c + guess(m))
      }
  }
  if (stamp[goal] !== run) return null
  const cells: Point[] = []
  for (let n = goal; n !== -1; n = from[n]) cells.push(cellPoint(n))
  cells.reverse()
  // Keep only the corners. A straight run of the grid needs no waypoints.
  const out: Point[] = []
  let last = cells[0]
  for (let i = 1; i < cells.length - 1; i++) {
    const m = cells[i],
      n = cells[i + 1]
    if (Math.abs((m.x - last.x) * (n.z - m.z) - (m.z - last.z) * (n.x - m.x)) > 1e-6) out.push((last = m))
    else last = m
  }
  out.push(cells[cells.length - 1])
  return out
}
export function pathLength(a: Point, path: Point[]) {
  let d = 0
  for (const q of path) {
    d += Math.hypot(q.x - a.x, q.z - a.z)
    a = q
  }
  return d
}
export const free = (a: Point) => walk[nearestCell(a)] === 1

export type Region = 'park' | 'alleys' | 'north' | 'south' | 'main' | 'east' | 'west' | 'all'
export const regions: Record<Region, { name: string; box: Box }> = {
  park: { name: 'پارک', box: rect(20, 12.5, 32, 16) },
  alleys: { name: 'پس‌کوچه‌ها', box: rect(0, 0, 70, 38) },
  north: { name: 'خیابان شمالی', box: rect(0, -35, 86, 8) },
  south: { name: 'خیابان جنوبی', box: rect(0, 35, 86, 8) },
  main: { name: 'خیابان اصلی', box: rect(0, 0, 86, 10) },
  east: { name: 'شرق محله', box: rect(40, 0, 8, 76) },
  west: { name: 'غرب محله', box: rect(-40, 0, 8, 76) },
  all: { name: 'کل محله', box: rect(0, 0, 86, 76) },
}
// Outdoor finds lie against walls, bins and cars, never in the middle of a road.
export const outdoor: Spot[] = []
for (let i = 0; i < walk.length; i += 3) {
  if (!walk[i]) continue
  const q = cellPoint(i)
  if (placeAt(q) || Math.abs(q.x) > 43) continue
  if (!blocked(q, 0.95, nearby(q).filter((b) => !(b as Tall).late)) || outdoor.some((o) => Math.hypot(o.x - q.x, o.z - q.z) < 3.6)) continue
  outdoor.push({ x: q.x, y: 0.32, z: q.z })
}
export function spotsIn(area: PlaceId | Region): Spot[] {
  if (area in places) return places[area as PlaceId].spots
  const { box: b } = regions[area as Region]
  return outdoor.filter((o) => {
    if (Math.abs(o.x - b.x) > b.w / 2 || Math.abs(o.z - b.z) > b.d / 2) return false
    return area !== 'alleys' || (Math.abs(o.z) > 5.5 && Math.abs(o.x) > 5 && !(o.x > 4 && o.z > 5 && o.z < 20))
  })
}
export const corners: Point[] = []
for (const x of [-40, -16, 0, 19, 40]) for (const z of [-35, -18, 0, 18, 35]) if (free({ x, z }) && !placeAt({ x, z })) corners.push({ x, z })

// Where a lock's code hangs: a bare stretch of wall in the room of the lock.
// `turn` swings the sheet from the back wall to a side wall.
export type Pin = Point & { y: number; size: number; turn: number }
const pin = (id: PlaceId, u: number, v: number, y = 1.72, size = 0.52, turn = 0): Pin => ({ ...frame(places[id]).at(u, v), y, size, turn })
export const notes: Partial<Record<PlaceId, Pin>> = {
  pharmacy: pin('pharmacy', -4.68, 9.12, 1.8, 0.78, Math.PI / 2),
  den3: pin('den3', 1.02, 6.97, 1.66, 0.58),
  warehouse: pin('warehouse', 1.5, 10.67, 1.85, 0.84),
  teahouse: pin('teahouse', 2.2, 10.67, 2.02, 0.66),
  office: pin('office', 0.96, 14.67, 1.8, 0.62),
}
