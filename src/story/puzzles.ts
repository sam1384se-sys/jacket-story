// The seven hands-on jobs of the story. Pure rules, so tests can solve them.
export type Rand = () => number
const pick = (rand: Rand, n: number) => Math.floor(rand() * n)
const at = <T>(list: readonly T[], level: number) => list[Math.max(0, Math.min(list.length - 1, level - 1))]

// Pipes. Each cell is a mask of open sides: 1 north, 2 east, 4 south, 8 west.
export type Pipes = { w: number; h: number; cells: number[]; from: number; to: number }
export const turn = (m: number) => ((m << 1) & 15) | (m >> 3)
const ways = [
  [0, -1, 1, 4],
  [1, 0, 2, 8],
  [0, 1, 4, 1],
  [-1, 0, 8, 2],
] as const
export function makePipes(level: number, rand: Rand): Pipes {
  const w = at([4, 5, 6], level),
    h = at([3, 4, 4], level)
  const from = pick(rand, h),
    to = pick(rand, h)
  const cells = Array<number>(w * h).fill(0)
  const seen = new Set<number>([from * w])
  const walk = (x: number, y: number): boolean => {
    if (x === w - 1 && y === to && seen.size >= w + level) return true
    const order = ways.map((d) => ({ d, k: rand() })).sort((a, b) => a.k - b.k)
    for (const { d: [dx, dy, out, back] } of order) {
      const p = x + dx,
        q = y + dy,
        i = q * w + p
      if (p < 0 || q < 0 || p >= w || q >= h || seen.has(i)) continue
      seen.add(i)
      cells[y * w + x] |= out
      cells[i] |= back
      if (walk(p, q)) return true
      cells[y * w + x] &= ~out
      cells[i] = 0
      seen.delete(i)
    }
    return false
  }
  walk(0, from)
  cells[from * w] |= 8
  cells[to * w + w - 1] |= 2
  for (let i = 0; i < cells.length; i++) if (!cells[i]) cells[i] = [5, 3, 3, 7][pick(rand, 4)]
  const p = { w, h, cells, from, to }
  do for (let i = 0; i < cells.length; i++) for (let n = pick(rand, 4); n > 0; n--) cells[i] = turn(cells[i])
  while (flow(p).done)
  return p
}
export function flow(p: Pipes) {
  const wet = new Set<number>()
  const first = p.from * p.w
  if (p.cells[first] & 8) wet.add(first)
  for (const i of wet)
    for (const [dx, dy, out, back] of ways) {
      const x = (i % p.w) + dx,
        y = Math.floor(i / p.w) + dy
      if (x < 0 || y < 0 || x >= p.w || y >= p.h) continue
      const j = y * p.w + x
      if (p.cells[i] & out && p.cells[j] & back) wet.add(j)
    }
  const last = p.to * p.w + p.w - 1
  return { wet, done: wet.has(last) && !!(p.cells[last] & 2) }
}

// Fuses. Switch on breakers until the load meets the demand exactly.
export type Fuse = { amps: number[]; on: boolean[]; need: number }
export function makeFuse(level: number, rand: Rand): Fuse {
  const n = at([5, 6, 8], level)
  const amps: number[] = []
  while (amps.length < n) {
    const a = 3 + pick(rand, 6 + 5 * level)
    if (!amps.includes(a)) amps.push(a)
  }
  const chosen = amps.map((a, i) => ({ a, i, k: rand() })).sort((p, q) => p.k - q.k).slice(0, 2 + level)
  return { amps, on: amps.map(() => false), need: chosen.reduce((s, c) => s + c.a, 0) }
}
export const load = (f: Fuse) => f.amps.reduce((s, a, i) => s + (f.on[i] ? a : 0), 0)

// Valve. Opening it lifts the pressure, letting go drops it.
export type Valve = { p: number; v: number; t: number; held: number; need: number; mid: number; half: number; level: number; burst: boolean }
export const makeValve = (level: number): Valve => ({ p: 0.12, v: 0, t: 0, held: 0, need: at([6, 8, 10], level), mid: 0.55, half: at([0.17, 0.14, 0.115], level), level, burst: false })
export function runValve(a: Valve, dt: number, open: boolean) {
  a.t += dt
  a.mid = 0.56 + (a.level > 1 ? 0.13 * Math.sin(a.t * (0.42 + 0.13 * a.level)) : 0)
  a.v += ((open ? 0.42 : -0.34) - a.v) * (1 - Math.exp(-dt * 3.2))
  a.p = Math.max(0, a.p + a.v * dt)
  if (a.p <= 0) a.v = Math.max(0, a.v)
  a.burst = a.p >= 1
  if (a.burst) {
    a.p = 0.25
    a.v = 0
    a.held = Math.max(0, a.held - 3)
  }
  const good = Math.abs(a.p - a.mid) < a.half
  a.held = Math.max(0, a.held + (good ? dt : -dt * 0.35))
  return a.held >= a.need
}

// Codes. Green: right digit, right place. Amber: right digit, wrong place.
export type Code = { secret: number[]; max: number; tries: { guess: number[]; green: number; amber: number }[] }
export function makeCode(level: number, rand: Rand): Code {
  const max = at([5, 6, 7], level)
  const pool = Array.from({ length: max }, (_, i) => i + 1)
  const secret = Array.from({ length: at([3, 3, 4], level) }, () => pool.splice(pick(rand, pool.length), 1)[0])
  return { secret, max, tries: [] }
}
export function guess(c: Code, list: number[]) {
  const green = list.filter((d, i) => c.secret[i] === d).length
  const amber = list.filter((d, i) => c.secret[i] !== d && c.secret.includes(d) && list.indexOf(d) === i && c.secret[c.secret.indexOf(d)] !== list[c.secret.indexOf(d)]).length
  c.tries.push({ guess: [...list], green, amber })
  return green === c.secret.length
}

// Locks. Stop the needle in the notch, once for every pin.
export type Lock = { angle: number; dir: number; speed: number; notch: number; half: number; pins: number; done: number }
export function makeLock(level: number, rand: Rand): Lock {
  return { angle: 0, dir: 1, speed: at([1.9, 2.4, 2.9], level), notch: 1.5 + rand() * 3, half: at([0.36, 0.31, 0.27], level), pins: at([3, 4, 5], level), done: 0 }
}
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
export const runLock = (l: Lock, dt: number) => void (l.angle += l.dir * l.speed * dt)
export function strike(l: Lock, rand: Rand) {
  const hit = Math.abs(wrap(l.angle - l.notch)) < l.half
  l.done = hit ? l.done + 1 : Math.max(0, l.done - 1)
  if (hit) {
    l.dir *= -1
    l.notch = l.angle + l.dir * (1.4 + rand() * 3)
  }
  return hit
}

// Radio. Lay the station's wave over the target wave.
export type Tune = { aim: number[]; dial: number[]; held: number; t: number; level: number }
export function makeTune(level: number, rand: Rand): Tune {
  const n = at([2, 2, 3], level)
  const aim = Array.from({ length: n }, () => 0.15 + 0.7 * rand())
  return { aim, dial: aim.map((a) => (a > 0.5 ? 0.05 : 0.95)), held: 0, t: 0, level }
}
export const drift = (r: Tune, i: number) => r.aim[i] + (i === 0 && r.level > 1 ? 0.05 * Math.sin(r.t * 0.5) : 0)
// Never flat, so every dial shows whether it is getting warmer.
export const clarity = (r: Tune) => 1 / (1 + 3 * r.dial.reduce((s, d, i) => s + Math.abs(d - drift(r, i)), 0))
export function runTune(r: Tune, dt: number) {
  r.t += dt
  r.held = clarity(r) > 0.8 ? r.held + dt : Math.max(0, r.held - dt * 2)
  return r.held >= 1.4
}
export const wave = (x: number, d: number[]) =>
  (0.35 + 0.6 * d[1]) * Math.sin(x * (5 + 17 * d[0]) + (d[2] ?? 0) * 6)

// Memory. The order grows by one after each clean round.
export type Memory = { order: number[]; round: number; next: number }
export const makeMemory = (level: number, rand: Rand): Memory => {
  const order: number[] = []
  while (order.length < 4 + level) {
    const n = pick(rand, 4)
    if (n !== order.at(-1)) order.push(n)
  }
  return { order, round: 3, next: 0 }
}
export function press(m: Memory, n: number): 'ok' | 'wrong' | 'round' | 'done' {
  if (m.order[m.next] !== n) {
    m.next = 0
    return 'wrong'
  }
  if (++m.next < m.round) return 'ok'
  m.next = 0
  if (m.round === m.order.length) return 'done'
  m.round++
  return 'round'
}
