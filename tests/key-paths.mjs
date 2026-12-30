import { Game, keySpots, items } from '../src/sim.ts'
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'

// Complete continuous routes with the normal speed limits, collision solver,
// door travel, fatigue, 3-second countdown, hearing and pursuit running.
const results = []
const lounge = {
  sofa: [
    [-3.46, -0.84],
    [-3.44, 0.62],
    [-3.44, -0.94],
  ],
  console: [
    [0.25, -0.85],
    [1.33, 0.29],
    [1.33, -0.94],
  ],
  window: [
    [-1.28, -2.08],
    [-0.785, -2.67],
    [0.65, -2.34],
  ],
  teaTable: [
    [-1, -0.97],
    [-0.79, 0.94],
    [0.35, -0.84],
  ],
  sideboard: [
    [-1, -0.97],
    [-1.04, 2.32],
    [0.55, 0.47],
  ],
}
for (const spot of keySpots) {
  const g = new Game(
    () => {},
    () => spot,
  )
  g.state = 'playing'
  const p = g.player
  const step = (z = 0, sprint = false) => g.tick(1 / 60, { x: 0, z, sprint })
  function walk(x, z, run = true) {
    for (let i = 0; i < 240; i++) {
      if (Math.hypot(p.x - x, p.z - z) < 0.05) return
      assert.equal(g.state, 'playing', spot.id + ' at ' + g.time + ' heading to ' + x + ',' + z)
      p.yaw = Math.atan2(p.x - x, p.z - z)
      step(-1, run)
    }
    assert.fail('Blocked on ' + spot.id + ' approach to ' + x + ',' + z + ' at ' + p.x + ',' + p.z)
  }
  function use(name) {
    const a = name === 'key' ? spot : items[name]
    p.yaw = Math.atan2(p.x - a.x, p.z - a.z)
    assert.equal(g.near, name, spot.id + ' at ' + g.time + ' expects ' + name + ' sees ' + g.near)
    g.interact()
  }
  use('heater')
  const path = lounge[spot.id]
  let pickup
  if (path) {
    walk(...path[0])
    walk(...path[1])
    use('key')
    pickup = g.time
    walk(...path[2])
  } else {
    // Lure the inspector to the heater, then take the bedroom shortcut.
    for (let i = 0; i < 225; i++) step()
    walk(-1, -0.97)
    walk(-1, 2.27)
    walk(5.96, 2.33)
    walk(7.6, 1.37, false)
    if (spot.id === 'bed') {
      use('key')
      pickup = g.time
    }
    use('inner')
    walk(7.98, -2.14)
    if (!g.key) {
      use('key')
      pickup = g.time
    }
    walk(4.15, -1.82)
  }
  assert(g.key && g.canOpenExit && !g.canEscape)
  walk(2.07, -1.86)
  walk(2.04, -3.11)
  use('exit')
  assert(g.canEscape)
  walk(2.04, -5.27)
  walk(0.9, -8.737, false)
  walk(-3.52, -9)
  use('gate')
  assert.equal(g.state, 'epilogue')
  const time = g.time
  for (let i = 0; i < 1806; i++) g.tick(1 / 60, { x: 0, z: 0, sprint: false })
  g.interact()
  for (let i = 0; i < 64; i++) g.tick(1 / 60, { x: 0, z: 0, sprint: false })
  assert.equal(g.time, time)
  assert.equal(g.state, 'win')
  results.push({
    id: spot.id,
    pickupSeconds: +pickup.toFixed(2),
    escapeSeconds: +g.time.toFixed(2),
    state: g.state,
  })
}
console.table(results)
writeFileSync('artifacts/key-paths.json', JSON.stringify(results, null, 2))
