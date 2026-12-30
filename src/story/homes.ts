import type * as T from 'three'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { loadSurfaces } from './relief'
import { comforts, trims, type Face, type Piece } from './comforts'
import { fixtures, girth } from './fixtures'
import { roadAt, snowAt } from './snowfield'
import { benches, camper, dens, frame, half, homeGate, houses, isDen, places, props, solids, type PlaceId, looking } from './world'

// The Blender kits from tools/houses.py, doors.py, details.py and hideouts.py.
export type Kit = Map<string, T.Object3D>
export async function loadKit(): Promise<Kit> {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const [kits] = await Promise.all([Promise.all(['houses', 'doors', 'details', 'hideouts', 'street', 'quarter', 'comforts', 'homegate'].map((name) => loader.loadAsync(import.meta.env.BASE_URL + name + '.glb'))), loadSurfaces()])
  return new Map(kits.flatMap(({ scene }) => scene.children.map((o) => [o.name, o] as const)))
}
export type Pane = { x: number; y: number; z: number; yaw: number; w: number; h: number }
export type Placing = { name: string; x: number; y: number; z: number; yaw: number; sx: number; sy: number; tint: number; room: PlaceId | null }

let seed = 60251
const rnd = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
// The finer things came later. They roll dice of their own, so that every
// balcony and bicycle from before stays where it was.
let more = 7741
const also = () => (more = (Math.imul(1664525, more) + 1013904223) >>> 0) / 4294967296
// And the newest things roll a third pair.
let third = 40961
const last = () => (third = (Math.imul(1664525, third) + 1013904223) >>> 0) / 4294967296
const pick = <A>(a: readonly A[]) => a[Math.floor(rnd() * a.length)]
const paints = [0x2f6b62, 0x35557f, 0x7d3b34, 0x4f6b45, 0x8a6a3a, 0x54456f, 0x3f7f8a] as const
// White most of all, then the brown, green and turquoise of old frames.
const joinery = [0xe9e4d6, 0xdfe5e4, 0x8a5a38, 0x5f7f72, 0x3f8f92, 0xe9e4d6, 0x74492f] as const
const wools = [0xb03a3f, 0x2f5f8f, 0x8f3b62, 0xb5662f, 0x2f7a6c] as const

// Which car stands where, and which way its lamps look.
export const parked = props
  .filter((p) => p.kind === 'car')
  .map((p, i) => ({ p, i, name: (['paykan', 'pride', 'paykan', 'pickup', 'pride'] as const)[i % 5], yaw: p.r + (rnd() < 0.5 ? Math.PI : 0) }))
export const manholes = [[-20, 0.9], [18, -0.8], [0.9, 21], [-40.8, -12], [39, 8], [-10, -35.7], [14, 35.4], [-27, 35.6], [-0.7, -22]] as const
const walls = solids.filter((s) => !s.ghost && s.y1 > 1)
const free = (x: number, z: number, r = 0) => Math.abs(x) < half.x + 0.5 && Math.abs(z) < half.z + 0.5 && !walls.some((s) => Math.abs(x - s.x) < s.w / 2 + r && Math.abs(z - s.z) < s.d / 2 + r)

// All shops with a heater look north or south.
const across = (p: { side: string }) => (p.side === 'n' || p.side === 's' ? 1 : 0)

export function dressHouses(panes: Pane[], put: (p: Placing) => void) {
  // Where somebody goes in or out, no snow is piled up.
  const ways: { x: number; z: number }[] = [homeGate, ...Object.values(places).map((p) => p.door)]
  const hang = (name: string, x: number, y: number, z: number, yaw: number, o: Partial<Placing> = {}) => {
    // The gate of your own house stays clear of pipes and boxes.
    if ((name === 'meter' || name === 'fusebox') && Math.hypot(x - homeGate.x, z - homeGate.z) < 2.4) return
    if (name === 'door' || name === 'bike' || name === 'capsule' || name === 'meter') ways.push({ x, z })
    put({ name, x, y, z, yaw, sx: 1, sy: 1, tint: 0xffffff, room: null, ...o })
  }
  // Move along a wall, then out of it.
  const beside = (p: { x: number; z: number; yaw: number }, u: number, v = 0) => ({ x: p.x + u * Math.cos(p.yaw) + v * Math.sin(p.yaw), z: p.z - u * Math.sin(p.yaw) + v * Math.cos(p.yaw) })
  const shops = Object.values(places).filter((p) => !p.yard)
  const cloth: Partial<Record<PlaceId, number>> = { nane: 0xa33a44, teahouse: 0xa8602f, radio: 0x5c4a9a, school: 0x2f6b62, bakery: 0xb5842f, pharmacy: 0x3f8f7a, clinic: 0x7fa9b8, workshop: 0x4a6078, office: 0x7d1f2b, den1: 0x7d1f2b, den2: 0x2f6b52, den3: 0x2f3f7a }

  // Paykans, a Pride and the blue Nissan of every neighbourhood.
  for (const { p, name, yaw, i } of parked) hang(name, p.x, 0, p.z, yaw, { tint: name === 'pickup' ? 0x2a5f9e : name === 'pride' ? [0xdfe3e4, 0x8f979c, 0x6f2430][i % 3] : p.c })
  for (const p of panes) {
    const out = beside(p, 0, 0.7)
    if (!free(out.x, out.z)) continue
    const low = p.y < 3,
      paint = pick(paints)
    if (p.w > 1.3) {
      const bays = Math.round(p.w)
      for (let i = 0; i < bays; i++) {
        const q = beside(p, ((i + 0.5) / bays - 0.5) * p.w, -0.02)
        hang('bay', q.x, p.y, q.z, p.yaw, { sx: p.w / bays, tint: joinery[Math.floor(p.x * 3 + p.z + 999) % joinery.length] })
      }
      const shop = shops.find((q) => Math.abs(p.x - q.x) < q.w / 2 + 0.4 && Math.abs(p.z - q.z) < q.d / 2 + 0.4)!
      const n = Math.max(1, Math.round(p.w / 1.3))
      if (isDen(shop.id)) hang('awning', p.x, 2.68, p.z, p.yaw, { sx: p.w / 2.15, tint: cloth[shop.id] })
      else if (['bakery', 'pharmacy', 'teahouse', 'workshop', 'radio'].includes(shop.id)) hang('awning', p.x, 2.68, p.z, p.yaw, { sx: p.w / 2.15, tint: { bakery: 0xb5662f, pharmacy: 0x2f8f6a, teahouse: 0xa33a36, workshop: 0x35557f, radio: 0x6d4a9a }[shop.id as string] })
      else if (p.y < 3 && ['warehouse', 'office', 'clinic'].includes(shop.id))
        for (let i = 0; i < n; i++) {
          const q = beside(p, ((i + 0.5) / n - 0.5) * p.w)
          hang('grille', q.x, p.y, q.z, p.yaw, { sx: p.w / n / 1.3, sy: p.h / 1.4 })
        }
      else hang('surround', p.x, p.y, p.z, p.yaw, { sx: p.w / 1.22, sy: p.h / 1.4 })
      continue
    }
    hang('sash', p.x, p.y, p.z, p.yaw, { tint: joinery[Math.floor(also() * joinery.length)] })
    hang('surround', p.x, p.y, p.z, p.yaw, { sx: p.w / 1.2, sy: p.h / 1.4 })
    const roll = rnd()
    if (low) {
      if (roll < 0.42) hang('grille', p.x, p.y, p.z, p.yaw, { sx: p.w / 1.2, sy: p.h / 1.4 })
      else if (roll < 0.68) hang('shutters', p.x, p.y, p.z, p.yaw, { sx: p.w / 1.2, sy: p.h / 1.4, tint: paint })
      const q = beside(p, 0, 0.02),
        clear = beside(p, 0, 0.5)
      if (free(clear.x, clear.z, 0.5)) {
        const at = rnd()
        if (at < 0.13) hang('bike', q.x, 0, q.z, p.yaw)
        else if (at < 0.26) hang('pots', q.x, 0, q.z, p.yaw)
        else if (at < 0.36) hang('shovel', q.x, 0, q.z, p.yaw)
      }
    } else {
      // The sign hangs under the middle window of a shop.
      const signed = shops.some((q) => Math.hypot(q.door.x - p.x, q.door.z - p.z) < 1.6)
      if (roll < 0.34 && !signed) {
        hang('balcony', p.x, p.y, p.z, p.yaw)
        if (rnd() < 0.55) hang('balconyrug', p.x, p.y, p.z, p.yaw, { tint: pick(wools) })
        else hang('balconypots', p.x, p.y, p.z, p.yaw)
      } else if (roll < 0.62) hang('shutters', p.x, p.y, p.z, p.yaw, { sx: p.w / 1.2, sy: p.h / 1.4, tint: paint })
      else if (roll < 0.76 && !signed) hang('laundry', p.x, p.y - 1.02, p.z, p.yaw, { tint: pick(wools) })
      else if (!signed && also() < 0.55) hang('shanashir', p.x, p.y + 0.02, p.z, p.yaw)
    }
  }

  const masses = [...houses.map((b) => ({ ...b, shop: null as PlaceId | null })), ...shops.map((p) => ({ x: p.x, z: p.z, w: p.w, d: p.d, h: Math.max(...solids.filter((s) => !s.ghost && s.x === p.x && s.z === p.z && s.y1 > 3.6).map((s) => s.y1)) - 0.28, shop: p.id as PlaceId | null }))]
  for (const b of masses) {
    const sides = [0, 1, 2, 3].map((k) => {
      const yaw = (k * Math.PI) / 2,
        wide = k % 2 ? b.d : b.w,
        deep = k % 2 ? b.w : b.d
      const p = { x: b.x + (Math.sin(yaw) * deep) / 2, z: b.z + (Math.cos(yaw) * deep) / 2, yaw }
      const open = (u: number, r = 0.7) => {
        const q = beside(p, u, r)
        return free(q.x, q.z)
      }
      return { p, wide, open, front: b.shop && places[b.shop].side === ['s', 'e', 'n', 'w'][k] }
    })
    let doors = 0
    const banded = !b.shop && also() < 0.5
    for (const { p, wide, open, front } of sides) {
      const gates: number[] = front ? [0] : []
      const lined = last()
      if (front && b.shop && !isDen(b.shop) && b.shop !== 'lab') {
        const q = beside(p, wide / 2 - 0.3)
        hang('signblade', q.x, 3.25, q.z, p.yaw)
      }
      if (last() < (b.shop === 'office' || b.shop === 'warehouse' ? 1 : 0.22) && open(-wide / 2 + 0.35)) {
        const q = beside(p, -wide / 2 + 0.35)
        hang('camera', q.x, 3.35, q.z, p.yaw)
      }
      // Corbelled brick under the eaves, only where someone can look up at it.
      const n = Math.round(wide / 2)
      for (let i = 0; i < n; i++) {
        const u = ((i + 0.5) / n - 0.5) * wide
        if (!open(u)) continue
        const q = beside(p, u)
        hang('cornice', q.x, b.h, q.z, p.yaw, { sx: wide / n / 2 })
        if (also() < 0.4) {
          const e = beside(p, u, 0.33)
          hang('icicles', e.x, b.h - 0.02, e.z, p.yaw, { sx: wide / n / 2 })
        }
        if (also() < 0.07) hang('pigeons', q.x, b.h + 0.27, q.z, p.yaw)
      }
      const m = Math.max(1, Math.floor(wide / 3.6))
      for (const s of [-1, 1]) {
        const u = s * (wide / 2 - 0.64)
        if (rnd() < 0.5 || !open(u)) continue
        const q = beside(p, u)
        for (let y = 0.02, k = Math.max(1, Math.floor(b.h / 3.2)); k > 0; k--, y += b.h / Math.floor(b.h / 3.2)) hang('pipe', q.x, y, q.z, p.yaw, { sy: b.h / Math.floor(b.h / 3.2) / 3.22 })
      }
      if (front) {
        if (b.shop !== 'warehouse')
          for (const s of [-1, 1]) {
            const q = beside(p, s * 1.98)
            hang('walllamp', q.x, 2.72, q.z, p.yaw)
          }
        if (also() < 0.6) {
          const q = beside(p, 0.4 - 0.8 * also(), 0.12)
          hang('pigeons', q.x, 3.98, q.z, p.yaw)
        }
      }
      // Between two windows there is room for a street door, a gas riser or a cooler.
      const gaps = (front ? [] : Array.from({ length: m - 1 }, (_, i) => ((i + 1) / m - 0.5) * wide)).filter((u) => open(u) && open(u - 1) && open(u + 1))
      for (const u of gaps.sort(() => rnd() - 0.5)) {
        const q = beside(p, u),
          step = beside(p, u, 0.8)
        if (!b.shop && doors < 2 && free(step.x, step.z, 0.7) && Math.hypot(q.x - homeGate.x, q.z - homeGate.z) > 4) {
          doors++
          hang('door', q.x, 0, q.z, p.yaw, { tint: pick(paints) })
          hang('lantern', q.x, 3.3, q.z, p.yaw)
          gates.push(u)
          const bell = beside(p, u + 1.02)
          hang('doorbell', bell.x, 1.02, bell.z, p.yaw)
        } else if (rnd() < 0.6) {
          const a = beside(p, u - 0.35),
            c = beside(p, u + 0.45)
          hang('meter', a.x, 0, a.z, p.yaw)
          hang('fusebox', c.x, 1.65, c.z, p.yaw)
        } else {
          const roll = also()
          if (roll < 0.2) {
            hang('niche', q.x, 0, q.z, p.yaw)
            gates.push(u)
          } else if (roll < 0.34) hang('tilepanel', q.x, 1.72, q.z, p.yaw)
          else if (roll < 0.62) hang('vinewall', q.x, 0, q.z, p.yaw)
          else if (roll < 0.82) hang('posters', q.x, 1.62, q.z, p.yaw)
          else hang('capsule', q.x, 0, q.z, p.yaw, { sx: 0.8 })
        }
        if (b.h > 5.6 && rnd() < 0.42) hang('cooler', q.x, 4.25, q.z, p.yaw)
        else if (b.h > 5.6 && last() < 0.6) hang('splitac', q.x, 4.35, q.z, p.yaw)
      }
      // A foot of rough stone, and on some houses a belt of patterned brick.
      for (let i = 0; i < n; i++) {
        const u = ((i + 0.5) / n - 0.5) * wide
        if (!open(u)) continue
        const q = beside(p, u),
          sx = wide / n / 2
        if (gates.every((g) => Math.abs(g - u) > (front ? 2.1 : 1.85))) hang('plinth', q.x, 0, q.z, p.yaw, { sx })
        // Yellow gas pipes on some walls, three generations of wire on others.
        const line = b.shop ? 0.3 : 0.16
        if (gates.every((g) => Math.abs(g - u) > 1.95)) {
          if (lined > line + 0.36) hang('cables', q.x, 0, q.z, p.yaw, { sx })
          else if (lined > line) hang('gasline', q.x, 0.41, q.z, p.yaw, { sx })
        }
        if (banded && gates.every((g) => Math.abs(g - u) > 1.7)) hang('brickwork', q.x, 3.36, q.z, p.yaw, { sx })
      }
    }
    for (const [sx, sz, yaw] of [[1, 1, 0], [1, -1, Math.PI / 2], [-1, -1, Math.PI], [-1, 1, -Math.PI / 2]] as const) {
      const x = b.x + (sx * b.w) / 2,
        z = b.z + (sz * b.d) / 2
      if (!free(x + sx * 0.5, z - sz * 0.5) || !free(x - sx * 0.5, z + sz * 0.5)) continue
      const n = Math.max(1, Math.round(b.h / 3.3))
      for (let i = 0; i < n; i++) hang('quoin', x, (i * b.h) / n, z, yaw, { sy: b.h / n / 3.3 })
    }
    if (b.shop === 'greenhouse') continue
    // The roof edge that faces a street gets the things that stand on roofs.
    const seen = sides.filter((s) => s.open(0, 1))
    if (!seen.length) continue
    const roof = (name: string, u: number, v: number) => {
      const s = pick(seen),
        q = beside(s.p, u * s.wide, -v)
      hang(name, q.x, b.h + 0.24, q.z, s.p.yaw + (name === 'dish' ? rnd() - 0.5 : 0))
    }
    roof('chimney', -0.32 + 0.12 * rnd(), 0.9)
    if (rnd() < 0.5) roof('tank', 0.05 + 0.1 * rnd(), 1.5)
    if (rnd() < 0.6) roof('dish', 0.28 + 0.12 * rnd(), 0.7)
    // Further back: the stair head, aerials, stove pipes and a wall of open brick.
    const back = (name: string, u: number, v: number, turn = 0) => {
      const s = seen[Math.floor(last() * seen.length)],
        q = beside(s.p, u * s.wide, -v)
      if (Math.abs(q.x - b.x) < b.w / 2 - 0.5 && Math.abs(q.z - b.z) < b.d / 2 - 0.5) hang(name, q.x, b.h + 0.24, q.z, s.p.yaw + turn)
    }
    if (last() < 0.45) back('roofhut', 0.24 * (last() < 0.5 ? -1 : 1), 3.6)
    if (last() < 0.75) back('aerial', 0.4 * (last() < 0.5 ? -1 : 1), 1.7, last() * 3)
    if (last() < 0.6) back('vents', 0.2, 2.1)
    if (last() < 0.4) back('condenser', -0.04, 2.9)
    if (last() < 0.25) back('skylight', -0.2, 2.4)
    if (last() < 0.6)
      for (const s of seen) {
        const n = Math.round((s.wide - 0.1) / 2)
        for (let i = 0; i < n; i++) {
          const q = beside(s.p, ((i + 0.5) / n - 0.5) * (s.wide - 0.1), -0.16)
          hang('parapet', q.x, b.h + 0.22, q.z, s.p.yaw, { sx: (s.wide - 0.1) / n / 2 })
        }
      }
    if (!b.shop && also() < 0.3) {
      const s = seen[0],
        q = beside(s.p, -0.12 * s.wide, -1.3)
      hang('pigeonloft', q.x, b.h + 0.24, q.z, s.p.yaw)
    }
  }
  for (const [x, z, yaw, size] of [[24.6, 8.2, 2.4, 0.85], [25.6, 8.5, 2.8, 0.6], [-20.6, -32.9, 0.4, 0.9], [-13.5, 33.1, 3.4, 0.8]]) if (free(x, z, 0.4)) hang('snowman', x, 0, z, yaw, { sx: size, sy: size })

  // The street itself: lamps, trees, containers, and the snow between them.
  let dice = 90631
  const luck = () => (dice = (Math.imul(1664525, dice) + 1013904223) >>> 0) / 4294967296
  for (const p of props) {
    const inside = Object.values(places).some((q) => !q.yard && Math.abs(p.x - q.x) < q.w / 2 && Math.abs(p.z - q.z) < q.d / 2)
    if (p.kind === 'tree') hang(luck() < 0.5 ? 'tree' : 'treetwo', p.x, snowAt(p.x, p.z) + 0.03, p.z, p.r, { sx: p.s, sy: p.s })
    else if (p.kind === 'lamp') hang('lamppost', p.x, 0, p.z, 0)
    else if (p.kind === 'barrel') hang('barrel', p.x, 0, p.z, luck() * 6)
    else if (p.kind === 'bin') hang('bin', p.x, 0, p.z, 0)
    else if (p.kind === 'mound' && !inside && !fixtures.some(([name, x, z]) => Math.hypot(x - p.x, z - p.z) < girth(name) + p.s * 0.8)) hang('heap', p.x, snowAt(p.x, p.z) + 0.05, p.z, p.r, { sx: p.s, sy: p.s })
  }
  for (const [x, z] of benches) hang('bench', x, 0, z, z > 12.6 ? Math.PI : 0)
  hang('pavilion', 20, 0, 12.5, 0)
  hang('shelter', 39.2, 0, 36.6, 0)
  hang('kiosk', 3.1, 0, 4.2, Math.PI)
  for (const [x, z] of manholes) hang('manhole', x, snowAt(x, z) + 0.012, z, luck() * 6)
  // What the plough threw aside lies along the walls, away from every door.
  const near = (x: number, z: number, r: number, list: readonly { x: number; z: number }[]) => list.some((q) => Math.hypot(q.x - x, q.z - z) < r)
  for (const [axis, line] of [[0, -40], [0, 0], [0, 40], [1, -35], [1, 0], [1, 35]] as const)
    for (const side of [-1, 1])
      for (let s = axis ? -41 : -36; s < (axis ? 42 : 37); s += 2.15 + luck() * 0.7) {
        const at = (v: number) => (axis ? { x: s, z: line + side * v } : { x: line + side * v, z: s })
        let v = 2.6
        while (v < 6.4 && free(at(v).x, at(v).z)) v += 0.1
        if (v < 3.9 || v > 6.3) continue
        const q = at(v - 0.42),
          roll = luck()
        if (near(q.x, q.z, 2.1, ways) || near(q.x, q.z, 1.7, props.filter((p) => p.kind !== 'mound' && p.kind !== 'car')) || near(q.x, q.z, 3.1, props.filter((p) => p.kind === 'car')) || roadAt(q.x, q.z) > 0.6) continue
        if (fixtures.some(([name, x, z]) => Math.hypot(x - q.x, z - q.z) < girth(name) + (roll < 0.62 ? 1.25 : 0.9))) continue
        const out = axis ? (side > 0 ? Math.PI : 0) : side > 0 ? -Math.PI / 2 : Math.PI / 2
        if (roll < 0.62) hang(roll < 0.3 ? 'bank' : 'banklow', q.x, 0, q.z, out, { sx: 0.8 + 0.35 * luck(), sy: 0.75 + 0.4 * luck() })
        else if (roll < 0.76) {
          const w = at(v - 0.1)
          hang(roll < 0.69 ? 'crates' : 'tyres', w.x, 0, w.z, out)
        }
      }

  for (const [name, x, z, turn] of fixtures) hang(name, x, name === 'cat' || name === 'sled' ? snowAt(x, z) + 0.04 : 0, z, (turn * Math.PI) / 2 + (name === 'motorbike' ? Math.PI / 2 : name === 'cat' ? 0.5 : 0))
  // Kerbstones along the roads, broken off at crossings and at parked cars.
  for (const [axis, line] of [[0, -40], [0, 0], [0, 40], [1, -35], [1, 0], [1, 35]] as const)
    for (const side of [-1, 1])
      for (let s = axis ? -43 : -38; s < (axis ? 44 : 39); s += 2) {
        const x = axis ? s : line + side * 2.45,
          z = axis ? line + side * 2.45 : s
        const crossing = axis ? Math.min(Math.abs(Math.abs(x) - 40), Math.abs(x)) : Math.min(Math.abs(Math.abs(z) - 35), Math.abs(z))
        if (crossing < 3.6 || last() < 0.12 || !free(x, z, 0.2) || near(x, z, 1.4, props.filter((p) => p.kind !== 'mound' && p.kind !== 'car')) || near(x, z, 2.7, props.filter((p) => p.kind === 'car')) || near(x, z, 1.1, manholes.map(([x, z]) => ({ x, z })))) continue
        hang('curb', x, snowAt(x, z) + 0.035, z, axis ? (side > 0 ? 0 : Math.PI) : side > 0 ? Math.PI / 2 : -Math.PI / 2)
      }
  // Yalda was a month ago and nobody has the heart to take the lamps down.
  for (const x of [-33.5, -28.5, -11.5, -6.5, 6.5, 11.5, 27, 33]) hang('festoon', x, 4.75, 0, Math.PI / 2, { sx: 10 / 6 })

  // The camper and the pizza on the roof are the only hints that the hidden
  // laboratory gets.
  hang('camper', camper.x, 0, camper.z, 0)
  hang('pizza', places.lab.x - 5.6, masses.find((b) => b.shop === 'lab')!.h + 0.3, places.lab.z - places.lab.d / 2 + 0.7, 0.4)

  // Rooms. u runs along the street front, v from the door inwards.
  const rooms: Partial<Record<PlaceId, Piece[]>> = {
    nane: [
      ['poshti', -4.7, 3.45, 0.5, 'left', 0xb03a3f], ['poshti', -4.7, 4.6, 0.5, 'left', 0x2f5f8f], ['poshti', -4.7, 5.75, 0.5, 'left', 0xb03a3f],
      ['coats', -4.7, 1.55, 1.75, 'left', 0x35557f], ['shoes', -4.7, 1.55, 0.03, 'left'], ['plates', -1.2, 10.7, 1.5, 'out'], ['bedding', 3.7, 10.7, 0.03, 'out', 0x8f3b62],
      ['pendulum', 3.7, 10.7, 1.75, 'out'], ['chandelier', 0, 5.5, 3.26], ['tv', 4.2, 6.95, 1, 'right'], ['sewing', 4.2, 8.1, 1, 'right'], ['plant', 4.25, 1.15, 0.03], ['fruit', 1.35, 5.2, 0.5],
    ],
    teahouse: [
      ['poshti', -4.7, 5, 0.03, 'left', 0xb03a3f], ['poshti', 4.7, 5, 0.03, 'right', 0x2f7a6c], ['hookah', -4.1, 5, 0.03, 'left'], ['hookah', 4.1, 5, 0.03, 'right'], ['chandelier', 0, 5.5, 3.26],
      ['plates', -3.3, 10.7, 1.5, 'out'], ['pendulum', 3, 10.7, 1.8, 'out'], ['coats', 4.7, 1.55, 1.75, 'right', 0x7d3b34], ['plant', -4.25, 10.2, 0.03], ['gramophone', 1.35, 10.05, 1.06, 'out'], ['plant', 4.2, 8.2, 0.03],
    ],
    radio: [
      ['poshti', 4.7, 2.95, 0.6, 'right', 0x54456f], ['poshti', 4.7, 3.85, 0.6, 'right', 0x54456f], ['typewriter', 4.2, 7.1, 0.9, 'right'], ['phone', 4.2, 7.7, 0.9, 'right'], ['lamp', 4.35, 8.25, 0.9],
      ['plant', -4.2, 1.15, 0.03], ['gramophone', -4.2, 8.9, 0.03, 'left'], ['plant', 4.2, 10.2, 0.03], ['coats', -4.7, 3.6, 1.75, 'left', 0x54456f],
    ],
    bakery: [
      ['bread', -3.2, 3, 1.02, 'out'], ['bread', -2.1, 3.05, 1.02, 'in'], ['bread', 4.15, 4.35, 0.97, 'right'], ['coats', -4.7, 4.4, 1.75, 'left', 0xd8d2c4], ['plates', 4.7, 8.6, 1.5, 'right'], ['plant', -4.2, 1.15, 0.03],
    ],
    school: [
      ['globe', -5.2, 9.7, 0.92, 'out'], ['books', -4, 9.75, 0.92, 'out'], ['coats', 8.7, 1.6, 1.6, 'right', 0xb03a3f], ['coats', 8.7, 4.3, 1.6, 'right', 0x2f7a6c], ['shoes', 8.7, 1.6, 0.03, 'right'],
      ['plant', -8.2, 1.15, 0.03], ['plant', -8.2, 9.9, 0.03], ['books', 3.2, 4, 0.76, 'out'], ['books', -5.8, 6.6, 0.76, 'out'], ['fruit', 6.2, 6.6, 0.76],
    ],
    clinic: [
      ['phone', 0.95, 10.05, 0.96, 'out'], ['books', -1, 10.1, 0.96, 'out'], ['plant', 4.2, 10.2, 0.03], ['plant', -4.2, 10.2, 0.03], ['coats', -4.7, 1.6, 1.75, 'left', 0xe6edf0], ['lamp', 4.2, 2.8, 0.97],
    ],
    pharmacy: [['phone', -3.3, 6, 1.07, 'out'], ['books', 0.2, 6, 1.07, 'out'], ['plant', 4.2, 9.4, 0.03], ['plant', -4.2, 9.4, 0.03], ['coats', -4.7, 4.4, 1.75, 'left', 0xe6edf0]],
    workshop: [['bike', 5.7, 8.2, 0.03, 'right'], ['lamp', 5.35, 2.9, 0.97], ['coats', -5.7, 7.6, 1.75, 'left', 0x35557f], ['shoes', -5.7, 7.6, 0.03, 'left'], ['glasses', -5.2, 4.9, 0.97, 'left'], ['shovel', 5.7, 1.2, 0.03, 'right']],
    greenhouse: [['plant', -6.2, 2.6, 0.03, 'in', 0, 1.25], ['plant', 6.2, 2.6, 0.03, 'in', 0, 1.25], ['plant', -6.3, 5.9, 0.03], ['plant', 6.3, 5.9, 0.03], ['pots', 0, 10.7, 0.03, 'out']],
    bath: [['coats', -6.7, 1.7, 1.75, 'left', 0xe6edf0], ['shoes', -6.7, 1.7, 0.03, 'left'], ['samovar', 6.25, 6, 0.92, 'right'], ['glasses', 6.2, 6.7, 0.92, 'right'], ['plant', 6.2, 8.2, 0.03]],
    warehouse: [['phone', -0.6, 10.1, 1.02, 'out'], ['typewriter', 0.4, 10.1, 1.02, 'out']],
    office: [
      ['plant', -3, 0.95, 0.03], ['plant', 3, 0.95, 0.03], ['chandelier', 0, 2.7, 3.26], ['chandelier', 0, 11.6, 3.26], ['phone', -1.25, 12.3, 0.92, 'out'], ['lamp', 1.35, 12.5, 0.92], ['samovar', -6.4, 13.6, 0.92, 'out'], ['glasses', -5.7, 13.6, 0.92, 'out'],
      ['gramophone', 6, 13.6, 0.92, 'out'], ['typewriter', 7.1, 8.8, 0.87, 'out'], ['phone', 8.3, 8.8, 0.87, 'out'], ['typewriter', -7.1, 8.8, 0.87, 'out'], ['lamp', -8.4, 8.8, 0.87], ['pendulum', -4.2, 14.7, 1.85, 'out'], ['pendulum', 4.2, 14.7, 1.85, 'out'], ['plant', -9.1, 13.9, 0.03], ['plant', 9.1, 13.9, 0.03],
    ],
  }
  // The three gramophone rooms share their comforts. Only the wool differs.
  dens.forEach((id, i) => {
    const L = places[id].w / 2 - 0.75,
      dye = [0xb03a3f, 0x2f7a6c, 0x35557f][i]
    rooms[id] = [
      ['gramotable', 0, 6.35, 0.03, 'out'], ['roomrug', 0, 4.1, 0.035, 'out', dye, 1.15], ['armchair', -L + 0.25, 4.6, 0.03, 'left', dye],
      ['recordshelf', L + 0.4, 4.6, 0.03, 'right'], ['discwall', -1.75 - 0.2 * i, 6.99, 1.9, 'out'], ['chandelier', 0, 3.9, 3.26], ['plant', -L + 0.1, 6.35, 0.03],
      ['coats', L + 0.44, 1.7, 1.75, 'right', dye], ['shoes', L + 0.44, 1.7, 0.03, 'right'], ['pendulum', 1.6 + 0.2 * i, 6.99, 1.8, 'out'], ['fruit', -L + 0.3, 3.3, 0.03],
    ]
  })
  rooms.lab = [
    ['labbench', 0, 5.6, 0.03, 'out'], ['vat', -5.6, 5.4, 0.03, 'out'], ['vat', -3.5, 7.7, 0.03, 'out'], ['crystaltable', 5.6, 4.4, 0.03, 'right'], ['labshelf', 3.2, 8.3, 0.03, 'out'],
    ['suits', 7.19, 2.0, 1.75, 'right', 0xe8b818], ['duct', -4.6, 4.3, 2.92, 'out'], ['duct', -2.6, 4.3, 2.92, 'out'], ['duct', -0.6, 4.3, 2.92, 'out'], ['duct', 1.4, 4.3, 2.92, 'out'], ['duct', 3.4, 4.3, 2.92, 'out'],
    ['newsprint', -4.95, 0.32, 1.675, 'in', 0, 1, 1.26], ['newsprint', 4.95, 0.32, 1.675, 'in', 0, 1, 1.26],
  ]
  for (const [id, u, v, y, face] of looking) (rooms[id] ??= []).push(['mirrorframe', u, v, y, face])
  for (const p of shops) {
    const f = frame(p)
    const lay = ([name, u, v, y, face = 'out', tint, scale = 1, wide = scale]: Piece) => {
      const a = f.at(u, v),
        d = { in: [0, 1], out: [0, -1], left: [1, 0], right: [-1, 0] }[face]
      const b = f.at(u + d[0], v + d[1])
      hang(name, a.x, y, a.z, Math.atan2(b.x - a.x, b.z - a.z), { tint: tint || 0xffffff, sx: wide, sy: scale, room: p.id })
    }
    for (const q of rooms[p.id] ?? []) lay(q)
    for (const q of comforts[p.id] ?? []) lay(q)
    if (p.id === 'lab') continue
    // Panels to the hip, moulded plaster or beams above.
    const trim = trims[p.id] ?? {},
      U = f.front / 2 - 0.3,
      V = isDen(p.id) ? 7 : f.depth - 0.3
    const row = (name: string, length: number, y: number, at: (s: number) => [number, number, Face], tint = 0) => {
      const n = Math.max(1, Math.round(length / 2))
      for (let i = 0; i < n; i++) {
        const [u, v, face] = at((i + 0.5) / n)
        lay([name, u, v, y, face, tint, 1, length / n / 2])
      }
    }
    const around = (name: string, y: number, tint = 0) => {
      row(name, V - 0.3, y, (s) => [-U, 0.3 + s * (V - 0.3), 'left'], tint)
      row(name, V - 0.3, y, (s) => [U, 0.3 + s * (V - 0.3), 'right'], tint)
      row(name, 2 * U, y, (s) => [(2 * s - 1) * U, V, 'out'], tint)
    }
    if (trim.wood) {
      around('wainscot', 0.03, trim.wood)
      for (const s of [-1, 1]) row('wainscot', U - 1.15, 0.03, (t) => [s * (1.15 + t * (U - 1.15)), 0.3, 'in'], trim.wood)
    }
    if (trim.frieze) {
      around('frieze', 3.155)
      row('frieze', 2 * U, 3.155, (s) => [(2 * s - 1) * U, 0.3, 'in'])
    }
    if (trim.beams)
      for (let v = f.depth / 2 - 4; v < V - 0.3; v += 1.6) {
        if (v < 0.5) continue
        row('beam', 2 * U, 3.3, (s) => [(2 * s - 1) * U, v, 'out'])
        for (const s of [-1, 1]) lay(['corbel', s * U, v, 3.155, s < 0 ? 'left' : 'right'])
      }
    // The gas heaters breathe through the wall behind them.
    for (const h of props) {
      if (h.kind !== 'heater' || p.id === 'warehouse' || p.id === 'office' || Math.abs(h.x - p.x) > p.w / 2 || Math.abs(h.z - p.z) > p.d / 2) continue
      const u = across(p) * (h.x - p.x)
      lay(['flue', u, V, 0.1, 'out'])
    }
    const drape = cloth[p.id]
    for (const s of [-1, 1]) {
      const u = s * f.front * 0.33,
        w = f.front * 0.2,
        bays = Math.round(w)
      for (let i = 0; i < bays; i++) lay(['bayin', u + ((i + 0.5) / bays - 0.5) * w, 0.3, 1.675, 'in', 0, 1, w / bays])
      if (!drape) continue
      lay(['drapes', u, 0.3, 1.675, 'in', drape, 1, w / 2])
      lay(['radiator', u, 0.3, 0.03, 'in'])
    }
  }
}
