import assert from 'node:assert/strict'
import { Game, p, distance, doors } from '../src/sim.ts'
import { Navigation, clearance } from '../src/navigation.ts'
import { writeFileSync, mkdirSync } from 'node:fs'

const dt = 1 / 60,
  idle = { x: 0, z: 0, sprint: false }
const report = { routes: 0, unreachable: 0, segments: 0, placements: 0, patrol: [] }
const anchors = [
  p(2.05, -3.04),
  p(-3.25, -2.36),
  p(-3.54, 0.62),
  p(-0.8, 0.94),
  p(-3.42, 2.4),
  p(1.33, 0.29),
  p(-1.04, 2.3),
  p(-0.74, -2.67),
  p(4.23, 1.3),
  p(4.41, -3.11),
  p(7, -1.7),
  p(8.33, -1.81),
  p(8.25, -2.14),
  p(6.42, 2.44),
  p(7.36, 1.18),
  p(7.75, 2.31),
  p(2.05, -5.45),
  p(-3.67, -9),
  p(-3.6, -6.11),
]
const component = (a, mask) =>
  a.z < -4 && !(mask & 1) ? 'yard' : a.x > 5.5 && a.z > 0.3 && !(mask & 6) ? 'bedroom' : 'connected'
function safe(a, blocks) {
  return blocks.every((b) => {
    const dx = Math.abs(b.x - a.x) - b.w / 2
    const dz = Math.abs(b.z - a.z) - b.d / 2
    return dx > clearance - 1e-6 || dz > clearance - 1e-6
  })
}
// Exercise all three doors in both positions, including artificially sealed
// rooms. A route to the wrong side of a shut door must report failure.
for (let mask = 0; mask < 8; mask++) {
  const g = new Game(() => {})
  g.open = doors.map((_, i) => Boolean(mask & (1 << i)))
  g.doorTravel = g.open.map(Number)
  g.rebuild()
  const nav = new Navigation(g.blocks)
  for (const a of anchors) {
    assert(nav.fits(a), 'Blocked anchor ' + JSON.stringify(a))
    for (const b of anchors) {
      if (a === b) continue
      const route = nav.route(a, b)
      if (component(a, mask) !== component(b, mask)) {
        assert.equal(route, null)
        report.unreachable++
        continue
      }
      assert(route, 'No route ' + JSON.stringify({ mask, a, b }))
      report.routes++
      let prev = a,
        length = 0
      for (const node of route.points) {
        const d = distance(prev, node),
          n = Math.ceil(d / 0.04)
        for (let j = 1; j <= n; j++) {
          const point = p(prev.x + ((node.x - prev.x) * j) / n, prev.z + ((node.z - prev.z) * j) / n)
          assert(safe(point, g.blocks), 'Cut corner on ' + mask + ' from ' + JSON.stringify(a))
        }
        length += d
        prev = node
        report.segments++
      }
      assert(
        distance(prev, b) < 1e-7 && Math.abs(length - route.length) < 1e-6,
        JSON.stringify({ mask, a, b, prev, length, route }),
      )
    }
  }
  // Independently sample all reachable floor areas including the narrow gaps
  // at either side of the tea table, the vestibules and the far side of the pool.
  for (let x = -4.53; x <= 9.58; x += 0.21)
    for (let z = -9.56; z <= 3.57; z += 0.21) {
      const goal = p(x, z)
      if ((z < -4 && x >= 3) || !safe(goal, g.blocks)) continue
      const origin = anchors.find((a) => component(a, mask) === component(goal, mask))
      const path = nav.route(origin, goal)
      assert(path, 'Disconnected floor ' + JSON.stringify({ mask, goal }))
      report.placements++
    }
}
function enter() {
  const game = new Game(() => {})
  game.state = 'playing'
  game.interact()
  for (let i = 0; i < 270 && game.mode !== 'INVESTIGATING'; i++) game.tick(dt, idle)
  assert.equal(game.mode, 'INVESTIGATING')
  return game
}
for (const mask of [0, 2, 4, 6, 7]) {
  const g = enter()
  // Keep a player concealed while the inspector visits multiple destinations.
  Object.assign(g.player, { x: -3.54, z: 2.44, yaw: Math.PI })
  g.interact()
  assert.equal(g.hidden, 'closet')
  g.open = doors.map((_, i) => Boolean(mask & (1 << i)))
  g.doorTravel = g.open.map(Number)
  g.rebuild()
  let longest = 0,
    idleTicks = 0,
    travel = 0,
    peak = 0
  const visited = new Set()
  for (let i = 0; i < 60 * 90; i++) {
    // Isolate pathfinding from the independent cold timer.
    g.temp = 35
    const prev = { ...g.enemy }
    g.tick(dt, idle)
    assert.equal(g.state, 'playing')
    assert(safe(g.enemy, g.blocks))
    const d = distance(prev, g.enemy)
    assert(Math.abs(d / dt - g.enemy.speed) < 1e-6, 'Animation speed mismatch')
    if (g.mode !== 'PATROLLING') continue
    peak = Math.max(peak, g.enemy.speed)
    idleTicks = d > 0.0001 ? 0 : idleTicks + 1
    longest = Math.max(longest, idleTicks)
    travel += d
    const a = g.enemy
    visited.add(
      a.z < -4 ? 'yard' : a.x > 5.5 ? (a.z > 0.3 ? 'bedroom' : 'kitchen') : a.x > 3 ? 'hall' : 'lounge',
    )
  }
  assert(longest / 60 < 3 && travel > 35, 'Stuck patrol ' + JSON.stringify({ mask, travel, longest }))
  assert(visited.has('hall') && visited.has('kitchen') && visited.has('lounge'))
  assert.equal(visited.has('bedroom'), !!(mask & 6))
  assert.equal(visited.has('yard'), !!(mask & 1))
  report.patrol.push({ mask, longestPause: longest / 60, travel, peak, visited: [...visited] })
}
// Closing the direct kitchen-to-bedroom shortcut during a chase must
// immediately invalidate that route and send him back through the hall.
{
  const g = enter()
  g.open[1] = true
  g.doorTravel[1] = 1
  g.rebuild()
  Object.assign(g.enemy, { x: 7.65, z: -1.85, yaw: 0 })
  Object.assign(g.player, { x: 7.65, z: 1.55, yaw: 0 })
  for (let i = 0; i < 26; i++) g.tick(dt, idle)
  assert.equal(g.mode, 'CHASING')
  assert.equal(g.near, 'inner')
  g.interact()
  assert.equal(g.open[1], false)
  const trace = []
  let hall = false,
    reacquired = false
  for (let i = 0; i < 360 && g.state === 'playing'; i++) {
    const before = { ...g.enemy }
    g.tick(dt, idle)
    assert(safe(g.enemy, g.blocks))
    assert(distance(before, g.enemy) <= 2.67 * dt + 1e-6)
    if (g.enemy.x < 5.4 && Math.abs(g.enemy.z - 0.3) < 0.32) hall = true
    if (hall && g.mode === 'CHASING' && g.enemy.x > 5.5) reacquired = true
    if (i % 6 === 0) trace.push({ mode: g.mode, x: g.enemy.x, z: g.enemy.z })
  }
  assert(hall && reacquired && g.state === 'caught')
  assert(trace.some((f) => f.mode === 'INVESTIGATING'))
  report.doorDetour = trace
}
console.log(
  report.routes,
  'routes',
  report.unreachable,
  'disconnected pairs',
  report.placements,
  'placements',
  report.patrol.length,
  'patrol runs, door detour passed',
)

mkdirSync('artifacts/pursuit', { recursive: true })
writeFileSync('artifacts/pursuit/navigation.json', JSON.stringify(report, null, 2))
