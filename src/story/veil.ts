import * as T from 'three'
import { solids } from './world'

// In a town of narrow streets most of what lies ahead is behind a house. A phone
// should not draw it. A thing counts as hidden when no line from the eye to any
// of a cloud of points around it gets past the closed houses. Walls count as a
// little thinner than they are, so that a thing is there before you round the corner.
const thin = 0.45
const walls = solids
  .filter((s) => !s.ghost && !s.hole && Math.min(s.w, s.d) > 3 && s.y1 - s.y0 > 2)
  .map((s) => [s.x - s.w / 2 + thin, s.y0 < 0.1 ? -1 : s.y0 + 0.1, s.z - s.d / 2 + thin, s.x + s.w / 2 - thin, s.y1 - 0.15, s.z + s.d / 2 - thin])

let last = 0
function open(ex: number, ey: number, ez: number, x: number, y: number, z: number) {
  const dx = x - ex,
    dy = y - ey,
    dz = z - ez
  const ix = 1 / (dx || 1e-9),
    iy = 1 / (dy || 1e-9),
    iz = 1 / (dz || 1e-9)
  // What hid the last point most likely hides this one too.
  for (let k = -1; k < walls.length; k++) {
    const w = walls[k < 0 ? last : k]
    let a = (w[0] - ex) * ix,
      b = (w[3] - ex) * ix,
      t0 = Math.min(a, b),
      t1 = Math.max(a, b)
    if (t1 < 0 || t0 > 1) continue
    a = (w[2] - ez) * iz
    b = (w[5] - ez) * iz
    t0 = Math.max(t0, Math.min(a, b))
    t1 = Math.min(t1, Math.max(a, b))
    if (t0 > t1) continue
    a = (w[1] - ey) * iy
    b = (w[4] - ey) * iy
    t0 = Math.max(t0, Math.min(a, b), 0)
    t1 = Math.min(t1, Math.max(a, b), 0.999)
    if (t0 > t1) continue
    if (k >= 0) last = k
    return false
  }
  return true
}

type Item = { points: Float32Array; show: (seen: boolean) => void; box: T.Box3 }
export function createVeil() {
  const items: Item[] = []
  const spot = new T.Vector3(1e4, 0, 0),
    from = new T.Vector3()
  let next = 0
  function judge(q: Item, e: T.Vector3) {
    // tests/veil.mjs lifts the veil, and nothing may look different.
    let seen = '__LIFTED__' in globalThis || q.box.distanceToPoint(e) < 4
    for (let i = 0; !seen && i < q.points.length; i += 3) seen = open(e.x, e.y, e.z, q.points[i], q.points[i + 1], q.points[i + 2])
    q.show(seen)
  }
  return {
    again: () => void spot.set(1e4, 0, 0),
    /** Anything that never moves, by the box around it. */
    add(box: T.Box3, show: (seen: boolean) => void) {
      const { min, max } = box
      const nx = Math.min(5, 2 + Math.floor((max.x - min.x) / 3)),
        nz = Math.min(5, 2 + Math.floor((max.z - min.z) / 3)),
        ny = max.y - min.y > 4 ? 4 : 3
      const points: number[] = []
      for (let i = 0; i < nx; i++)
        for (let j = 0; j < nz; j++)
          for (let k = ny; k--; ) points.push(T.MathUtils.lerp(min.x, max.x, i / (nx - 1)), Math.max(0.15, T.MathUtils.lerp(min.y, max.y, k / (ny - 1))), T.MathUtils.lerp(min.z, max.z, j / (nz - 1)))
      items.push({ points: new Float32Array(points), show, box: box.clone() })
    },
    /** A person at x, z. */
    person(eye: T.Vector3, x: number, z: number) {
      for (const [dx, dz, y] of [[0, 0, 1.75], [0.6, 0, 1.2], [-0.6, 0, 1.2], [0, 0.6, 1.2], [0, -0.6, 1.2]]) if (open(eye.x, eye.y, eye.z, x + dx, y, z + dz)) return true
      return false
    },
    /** A few at a time while you walk, all at once after a cut. */
    look(eye: T.Vector3) {
      if (eye.distanceToSquared(spot) > 9) {
        spot.copy(eye)
        next = 0
        for (const q of items) judge(q, eye)
        return
      }
      if (!next && eye.distanceToSquared(spot) < 0.04) return
      if (!next) {
        spot.copy(eye)
        from.copy(eye)
      }
      const end = Math.min(items.length, next + Math.ceil(items.length / 6))
      for (; next < end; next++) judge(items[next], from)
      if (next === items.length) next = 0
    },
  }
}
