// The watchman of the frame rate, against five make-believe devices.
// Run: node --experimental-transform-types tests/pace.mjs
import assert from 'node:assert/strict'
const kept = new Map()
globalThis.localStorage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => void kept.set(k, v) }
Object.defineProperty(globalThis, 'navigator', { value: { userAgent: 'test' }, configurable: true })
const { createPace, level } = await import('../src/level.ts')
function run(cost, seconds, refresh = 60) {
  kept.clear()
  level.scale = 1
  let changes = 0
  const pace = createPace(() => changes++)
  let t = 0,
    smooth = 0,
    frames = 0
  while (t < seconds) {
    // A screen waits for its next beat.
    const dt = Math.ceil(cost(level.scale ** 2, pace.strained, t) * refresh - 1e-6) / refresh
    pace.frame(dt)
    t += dt
    if (t > seconds / 3) {
      frames++
      if (dt < 1 / 55) smooth++
    }
  }
  return { scale: level.scale, changes, smooth: smooth / frames, weak: kept.get('jacket.weak.v2') === '1' }
}
const fast = run(() => 0.007, 120)
assert.deepEqual([fast.scale, fast.changes], [1, 0], 'a fast phone is left alone')
const middling = run((p) => 0.004 + 0.017 * p, 240)
assert.ok(middling.scale < 1 && middling.smooth > 0.95 && middling.changes < 12, 'a slower one trades sharpness for smoothness and settles: ' + JSON.stringify(middling))
const old = run((p) => 0.008 + 0.034 * p, 120)
assert.ok(old.weak, 'an old one is remembered: ' + JSON.stringify(old))
const saver = run(() => 1 / 30 - 1e-4, 200)
assert.ok(saver.scale === 1 && !saver.weak && saver.changes < 14, 'a battery saver keeps its sharp picture: ' + JSON.stringify(saver))
const hot = run((p, _, t) => (t < 60 ? 0.02 * p : 0.012 * p), 300)
assert.equal(hot.scale, 1, 'after a busy minute the sharpness comes back: ' + JSON.stringify(hot))
console.log('pace: five devices pass', { middling, old, saver, hot })
