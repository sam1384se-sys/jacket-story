// Every puzzle, at every level, must start unsolved and stay solvable.
// node --experimental-transform-types tests/puzzles.mjs
import assert from 'node:assert/strict'
import * as z from '../src/story/puzzles.ts'
let seed = 11
const rand = () => {
  seed = (seed * 1103515245 + 12345) % 2147483648
  return seed / 2147483648
}
for (const level of [1, 2, 3])
  for (let n = 0; n < 200; n++) {
    const p = z.makePipes(level, rand)
    assert(!z.flow(p).done)
    // Depth-first over tile turns that join the source to the sink.
    const seen = new Set()
    const reach = (x, y, side) => {
      const i = y * p.w + x
      if (x < 0 || y < 0 || x >= p.w || y >= p.h || seen.has(i)) return false
      seen.add(i)
      const old = p.cells[i]
      for (let r = 0; r < 4; r++) {
        p.cells[i] = z.turn(p.cells[i])
        if (!(p.cells[i] & side)) continue
        if (i === p.to * p.w + p.w - 1 && p.cells[i] & 2 && z.flow(p).done) return true
        for (const [dx, dy, out, back] of [[0, -1, 1, 4], [1, 0, 2, 8], [0, 1, 4, 1], [-1, 0, 8, 2]])
          if (p.cells[i] & out && out !== side && reach(x + dx, y + dy, back)) return true
      }
      p.cells[i] = old
      seen.delete(i)
      return false
    }
    assert(reach(0, p.from, 8), 'pipes ' + level)
    const f = z.makeFuse(level, rand)
    const sums = Array.from({ length: 1 << f.amps.length }, (_, b) => f.amps.reduce((s, a, i) => s + (b >> i & 1 ? a : 0), 0))
    assert(f.need > 0 && sums.includes(f.need), 'fuse')
    const c = z.makeCode(level, rand)
    assert(!z.guess(c, [...c.secret].reverse()) || c.secret.length < 2)
    assert(c.tries[0].green + c.tries[0].amber === c.secret.length)
    assert(z.guess(c, c.secret))
    const v = z.makeValve(level)
    let t = 0
    while (!z.runValve(v, 1 / 60, v.p + v.v * 0.25 < v.mid) && t < 60) t += 1 / 60
    assert(t < 25, 'valve ' + t)
    const l = z.makeLock(level, rand)
    for (t = 0; l.done < l.pins && t < 60; t += 1 / 60) {
      z.runLock(l, 1 / 60)
      const d = l.angle - l.notch
      if (Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) < l.half * 0.5) z.strike(l, rand)
    }
    assert.equal(l.done, l.pins)
    const r = z.makeTune(level, rand)
    assert(z.clarity(r) < 0.8)
    for (t = 0; t < 5; t += 1 / 60) {
      r.dial = r.aim.map((_, i) => z.drift(r, i))
      if (z.runTune(r, 1 / 60)) break
    }
    assert(t < 2)
    const m = z.makeMemory(level, rand)
    let out = ''
    while (out !== 'done') out = z.press(m, m.order[m.next])
  }
console.log('PASS 7 puzzles × 3 levels × 200 boards')
