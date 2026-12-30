import { Game, createKeyPicker, items, keySpots } from '../src/sim.ts'
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'

const results = []
const warning = 'کلید خروج یه جایی توی خونه‌ست. پیداش کن قبل از اینکه بازرس بگیرتت!'
const firstIgnition = ['ignite', 'knock', 'objective']
const approaches = {
  sink: [8.25, -2.3],
  jars: [8.3, -1.81],
  bed: [7.36, 1.18],
  sofa: [-3.44, 0.62],
  teaTable: [-0.79, 0.94],
  sideboard: [-1.04, 2.32],
  console: [1.33, 0.29],
  window: [-0.74, -2.67],
}
let g, cues
function setup(pickKey = () => keySpots[0]) {
  cues = []
  g = new Game((name) => cues.push(name), pickKey)
  g.state = 'playing'
}
function frames(count, x = 0, z = 0, sprint = false) {
  for (let i = 0; i < count; i++) g.tick(1 / 60, { x, z, sprint })
}
function until(condition, seconds = 5) {
  for (let i = 0; i < seconds * 60 && !condition(); i++) frames(1)
  assert(condition(), `Timed out at ${g.time.toFixed(2)}s in ${g.state} / ${g.mode}`)
}
function aimAt(target, x = g.player.x, z = g.player.z) {
  Object.assign(g.player, { x, z, yaw: Math.atan2(x - target.x, z - target.z) })
}
function face(k, x, z) {
  aimAt(k === 'key' ? g.keySpot : items[k], x, z)
  assert.equal(g.near, k)
}
function blockedGate() {
  face('gate', -3.5, -8.93)
  assert.equal(g.canEscape, false)
  g.interact()
  assert.equal(g.state, 'playing')
  assert.equal(cues.at(-1), 'lock')
  assert(!cues.includes('win'))
}
function test(label, fn) {
  setup()
  fn()
  results.push(label)
  console.log('PASS', label)
}
function dormant() {
  assert.equal(g.mode, 'DORMANT')
  assert(!g.heater && !g.heated && !g.entering && !g.inspectorPresent)
  assert.equal(g.graceRemaining, 0)
  assert.equal(g.lastSeen, 0)
  assert.equal(g.enemy.speed, 0)
  assert.equal(g.keySpot, null)
  assert.equal(g.keyAvailable, false)
  assert.equal(g.canEscape, false)
  assert(
    !cues.some((name) => [...firstIgnition, 'key', 'boot', 'chase', 'caught', 'zip', 'win'].includes(name)),
  )
}
function startChase() {
  g.interact()
  until(() => g.mode === 'CHASING', 8)
  assert(!g.entering && g.enemy.z > -4)
}

test('Camera-relative movement, normalized diagonals and analog speed', () => {
  const walk = 2.33 / 4
  for (const [x, z, yaw, dx, dz] of [
    [0, -1, 0, 0, -1],
    [0, 1, 0, 0, 1],
    [-1, 0, 0, -1, 0],
    [1, 0, 0, 1, 0],
    [0, -1, -Math.PI / 2, 1, 0],
    [1, 0, 2.5 * Math.PI, 0, -1],
    [1, -1, 0, Math.SQRT1_2, -Math.SQRT1_2],
    [-1, 1, Math.PI / 4, 0, 1],
    [0, -0.5, 0, 0, -0.5],
  ]) {
    Object.assign(g.player, { x: 0, z: 0, yaw, pitch: 1 })
    frames(15, x, z)
    assert(Math.hypot(g.player.x - walk * dx, g.player.z - walk * dz) < 1e-8)
  }
  dormant()
})
test('Diagonal sprint drains stamina, stopping prevents drift and restores stamina', () => {
  Object.assign(g.player, { x: 0, z: 0, yaw: 0 })
  frames(15, 1, -1, true)
  assert(Math.abs(Math.hypot(g.player.x, g.player.z) - 4.65 / 4) < 1e-8)
  const stopped = { ...g.player }
  assert(g.sprinting && g.stamina < 100)
  frames(60)
  assert(!g.sprinting && g.stamina === 100)
  assert.deepEqual(g.player, stopped)
  dormant()
})
test('Sprinting slides along a wall, stops at the corner and allows backing out', () => {
  Object.assign(g.player, { x: -4.44, z: -1.7, yaw: 0 })
  frames(18, -1, -1, true)
  assert(g.player.x >= -4.641 && g.player.x < -4.56 && g.player.z < -2.6)
  frames(60, -1, -1, true)
  assert(g.player.x >= -4.641 && g.player.z >= -3.641 && g.player.z < -3.56)
  frames(24, 0, 1)
  assert(g.player.z > -2.8)
})
test('A sprint into the heater stops at the surface and still allows strafing along it', () => {
  Object.assign(g.player, { x: -3.85, z: -1.9, yaw: 0 })
  frames(20, 0, -1, true)
  assert(g.player.z >= -2.966 && g.player.z < -2.88)
  const z = g.player.z
  frames(3, 1, 0, true)
  assert(g.player.x > -3.63)
  assert.equal(g.player.z, z)
  dormant()
})
test('Locked exit blocks movement and needs a key', () => {
  face('exit', 2, -3)
  g.interact()
  frames(60, 0, -1, true)
  assert(!g.open[0])
  assert(g.player.z > -3.69)
  assert(cues.includes('lock'))
  dormant()
})
test('No interaction through a wall or while facing away from the heater', () => {
  g.player.yaw += Math.PI
  assert.equal(g.near, null)
  g.interact()
  Object.assign(g.player, { x: 3.45, z: -3.48, yaw: Math.atan2(1.4, 0.52) })
  assert.equal(g.near, null)
  g.interact()
  assert.deepEqual(cues, [])
  dormant()
})
test('Inspector remains dormant for 30 simulated minutes with cold loss isolated', () => {
  const initial = { ...g.enemy }
  for (let i = 0; i < 1800; i++) {
    g.temp = 37
    frames(60)
    dormant()
  }
  assert(g.time > 1799 && g.state === 'playing')
  assert.deepEqual(g.enemy, initial)
})
for (const [id, x, z] of [
  ['tea', -2.37, -0.7],
  ['cup', 8.4, -1.23],
  ['coat', 0, 2.38],
  ['coat2', 7.46, 2.44],
]) {
  test(id + ' is consumable once and warms the player', () => {
    face(id, x, z)
    const before = g.temp
    g.interact()
    assert(g.taken.has(id) && g.temp > before)
    assert.notEqual(g.near, id)
    if (id.startsWith('coat')) {
      const t = g.temp
      frames(60)
      assert(g.temp > t - 0.051)
    }
    dormant()
  })
}
test('Cold loss while hiding', () => {
  face('closet', -3.84, 2.59)
  g.interact()
  frames(42 * 60)
  assert.equal(g.state, 'cold')
  dormant()
})
test('Connecting door stays open while the player stands in the doorway', () => {
  face('inner', 7.8, 1.3)
  g.interact()
  assert(g.open[1])
  frames(24, 0, -1)
  assert(Math.abs(g.player.z - items.inner.z) < 0.1)
  g.interact()
  assert(g.open[1])
  frames(24, 0, 1)
  g.interact()
  assert(!g.open[1])
  dormant()
})
test('Sprinting at a closing door cannot leave the player inside the panel', () => {
  face('inner', 8.33, -0.11)
  g.interact()
  frames(40)
  g.interact()
  g.player.yaw = Math.PI
  frames(5, 0, -1, true)
  frames(40)
  assert(!g.open[1] && g.player.z <= -0.034)
  dormant()
})
test('Before heating, none of the eight key locations can reveal a key or enable the gate', () => {
  assert(!('key' in items))
  assert.equal(keySpots.length, 8)
  assert.deepEqual(new Set(keySpots.map((spot) => spot.id)), new Set(Object.keys(approaches)))
  assert.equal(new Set(keySpots.map((spot) => [spot.x, spot.z].join(','))).size, keySpots.length)
  aimAt(keySpots[0], ...approaches.sink)
  frames(15 * 60)
  assert.match(g.objective, /بخاری/)
  for (const spot of keySpots) {
    aimAt(spot, ...approaches[spot.id])
    assert.notEqual(g.near, 'key', spot.id)
  }
  aimAt(keySpots[0], ...approaches.sink)
  g.interact()
  assert(!g.key && !g.taken.has('key'))
  blockedGate()
  dormant()
})
test('A preloaded key and open courtyard door cannot bypass first ignition', () => {
  g.taken.add('key')
  face('exit', 2.05, -3)
  g.interact()
  assert(!g.open[0])
  g.open[0] = true
  g.rebuild()
  blockedGate()
  dormant()
})
test('The gate requires both the key and the unlocked courtyard door after ignition', () => {
  g.interact()
  face('exit', 2.05, -3)
  g.interact()
  assert(!g.open[0])
  blockedGate()
  g.open[0] = true
  g.rebuild()
  blockedGate()
  g.open[0] = false
  g.rebuild()
  face('key', ...approaches.sink)
  g.interact()
  assert(g.key)
  blockedGate()
})
test('Sprinting at the dormant inspector in an isolated courtyard fixture cannot trigger detection', () => {
  const initial = { ...g.enemy }
  Object.assign(g.player, { x: 2.05, z: -4.55, yaw: 0 })
  frames(12, 0, -1, true)
  assert(Math.hypot(g.player.x - initial.x, g.player.z - initial.z) < 0.1)
  assert(g.sprinting && g.state === 'playing')
  dormant()
  frames(240)
  assert.equal(g.state, 'playing')
  dormant()
  frames(26, 0, -1, true)
  assert(g.player.z < -7)
  assert.deepEqual(g.enemy, initial)
  dormant()
  blockedGate()
})

test('First ignition starts exactly 180 active ticks of grace despite pausing and heater toggles', () => {
  frames(600)
  dormant()
  const t = g.temp
  const parked = { ...g.enemy }
  g.interact()
  assert(g.heater && g.heated && g.keyAvailable && !g.key)
  assert.equal(g.mode, 'ALERTED')
  assert.deepEqual(cues, firstIgnition)
  assert.equal(g.objective, warning)
  frames(60)
  assert(g.temp > t)
  g.state = 'paused'
  g.interact()
  frames(300, 1, -1, true)
  assert(g.heater && g.mode === 'ALERTED')
  g.state = 'playing'
  g.interact()
  const previous = g.temp
  frames(30)
  assert(g.temp < previous && !g.heater && g.heated && g.keyAvailable)
  g.interact()
  g.interact()
  frames(89)
  assert.equal(g.mode, 'ALERTED')
  assert(!g.inspectorPresent)
  assert.deepEqual(g.enemy, parked)
  assert.deepEqual(cues, [...firstIgnition, 'off', 'ignite', 'off'])
  assert.equal(g.objective, warning)
  frames(1)
  assert.equal(g.mode, 'ENTERING')
  assert.equal(g.objective, 'کلید خروج را در خانه پیدا کن')
  assert(g.keyAvailable && !g.key)
  assert(g.entering && g.inspectorPresent && !g.heater)
  until(() => g.enemy.z > -4)
  assert(Math.abs(g.enemy.x - items.exit.x) < 0.5)
  until(() => g.mode === 'CHASING')
  assert(!g.entering && cues.includes('boot'))
  assert(!g.open[0] && !g.key)
  g.interact()
  g.interact()
  assert(!g.heater && g.heated && g.mode === 'CHASING')
  assert.equal(cues.filter((name) => name === 'knock').length, 1)
  assert.equal(cues.filter((name) => name === 'objective').length, 1)
})
test('Leaving a wardrobe cannot also collect a key, and reheating cannot duplicate it', () => {
  const spawn = { ...g.player }
  g.interact()
  g.interact()
  assert(!g.heater && g.keyAvailable)
  face('closet2', 6.42, 2.44)
  g.interact()
  assert.equal(g.hidden, 'closet2')
  // Even with a pickup directly in reach, the next interaction only leaves hiding.
  aimAt(keySpots[0], ...approaches.sink)
  g.interact()
  assert.equal(g.hidden, null)
  assert(!g.key && g.keyAvailable && !cues.includes('key'))
  assert.equal(g.near, 'key')
  g.interact()
  assert(g.key && !g.keyAvailable)
  Object.assign(g.player, spawn)
  g.interact()
  assert(g.heater && g.key && !g.keyAvailable)
  aimAt(keySpots[0], ...approaches.sink)
  assert.notEqual(g.near, 'key')
  g.interact()
  assert.equal(cues.filter((name) => name === 'key').length, 1)
  assert.equal(cues.filter((name) => name === 'objective').length, 1)
})
test('A restored picker skips the last location even when restarting with the same seed', () => {
  const first = createKeyPicker(20261215)()
  const restored = createKeyPicker(20261215, first.id)
  assert.notEqual(restored().id, first.id)
})
test('80 seeded games cover all locations without consecutive repeats, rerolls or stale inventory', () => {
  const draw = createKeyPicker(20261215)
  const reference = createKeyPicker(20261215)
  const visited = new Set()
  let draws = 0
  let previous
  const pick = () => {
    draws++
    return draw()
  }
  for (let round = 0; round < 80; round++) {
    setup(pick)
    dormant()
    assert.equal(draws, round)
    assert.equal(g.time, 0)
    assert.equal(g.taken.size, 0)
    assert(!g.key && !g.canOpenExit)
    assert.deepEqual(g.open, [false, false, true])
    assert.deepEqual(cues, [])
    const spawn = { ...g.player }
    face('heater')
    g.interact()
    assert.deepEqual(cues, firstIgnition)
    assert.equal(draws, round + 1)
    const spot = g.keySpot
    assert.deepEqual(spot, reference())
    assert.deepEqual(
      spot,
      keySpots.find((candidate) => candidate.id === spot.id),
    )
    assert.notEqual(spot.id, previous, `Repeated ${spot.id} in game ${round + 1}`)
    previous = spot.id
    visited.add(spot.id)
    g.interact()
    g.interact()
    frames(180)
    assert(g.entering && g.keyAvailable && !g.key)
    assert.deepEqual(g.keySpot, spot)
    face('exit', 2.05, -3)
    g.interact()
    assert(!g.open[0] && !g.canEscape)
    face('key', ...approaches[spot.id])
    g.interact()
    assert(g.key && g.canOpenExit && !g.keyAvailable && !g.canEscape)
    assert.notEqual(g.near, 'key')
    Object.assign(g.player, spawn)
    g.interact()
    g.interact()
    assert.equal(draws, round + 1)
    assert.deepEqual(g.keySpot, spot)
    assert.deepEqual([...g.taken], ['key'])
    assert(!g.keyAvailable)
    face('exit', 2.05, -3)
    g.interact()
    assert(g.open[0] && g.canEscape)
    face('gate', -3.5, -8.93)
    g.interact()
    assert.equal(g.state, 'epilogue')
    const clock = g.time
    for (let j = 0; j < 5405; j++) g.tick(1 / 60, { x: 0, z: 0, sprint: false })
    assert.equal(g.time, clock)
    assert.equal(g.state, 'win')
    assert.deepEqual(
      cues.filter((cue) => ['knock', 'objective', 'key', 'win'].includes(cue)),
      ['knock', 'objective', 'key', 'win'],
    )
  }
  assert.deepEqual(visited, new Set(keySpots.map((spot) => spot.id)))
})
test('Sprinting during grace cannot skip entry, and the inspector leaves an unlocked exit usable', () => {
  const spawn = { ...g.player }
  g.interact()
  face('key', ...approaches.sink)
  g.interact()
  assert.equal(g.objective, 'درِ حیاط را در پذیرایی باز کن')
  face('exit', 2.05, -3)
  g.interact()
  assert(g.open[0] && g.canEscape)
  frames(32, 0, -1, true)
  frames(147)
  assert.equal(g.mode, 'ALERTED')
  assert.equal(g.objective, 'از درِ انتهای حیاط فرار کن')
  assert.equal(g.state, 'playing')
  assert(!cues.some((name) => ['boot', 'chase', 'caught'].includes(name)))
  Object.assign(g.player, spawn)
  frames(1)
  assert.equal(g.mode, 'ENTERING')
  until(() => g.mode === 'CHASING')
  assert(g.open[0] && !g.entering && g.enemy.z > -4)
})
test('Ignite the heater, evade the inspector through the bedroom, collect the key and escape', () => {
  function moveTo(x, z, sprint = true) {
    const dx = g.player.x - x
    const dz = g.player.z - z
    g.player.yaw = Math.atan2(dx, dz)
    frames(Math.round((60 * Math.hypot(dx, dz)) / (sprint ? 4.65 : 2.33)), 0, -1, sprint)
    assert.equal(g.state, 'playing')
    assert(Math.hypot(g.player.x - x, g.player.z - z) < 0.05, `Blocked en route to ${x}, ${z}`)
  }
  face('heater')
  g.interact()
  frames(225)
  moveTo(-1, -0.97)
  moveTo(-0.99, 2.27)
  moveTo(5.96, 2.33)
  moveTo(7.8, 1.44, false)
  face('inner')
  g.interact()
  moveTo(7.98, -2.14)
  face('key')
  assert(g.keyAvailable && !g.key && !g.canEscape)
  g.interact()
  assert(g.key && !g.keyAvailable && !g.canEscape)
  moveTo(4.15, -1.82)
  moveTo(2.07, -1.86)
  moveTo(2.04, -3.11)
  face('exit')
  g.interact()
  assert(g.canEscape)
  moveTo(2.04, -5.27)
  moveTo(0.9, -8.737, false)
  moveTo(-3.52, -9)
  assert(cues.includes('chase'))
  face('gate')
  g.interact()
  assert.equal(g.state, 'epilogue')
  assert(!g.inspectorPresent && !g.canEnd && g.outsideStory)
  const before = { ...g.enemy }
  const t = g.time,
    temp = g.temp
  const stride = { x: 1, z: -1, sprint: true }
  g.interact()
  for (let i = 0; i < 1805; i++) g.tick(1 / 60, stride)
  assert(g.canEnd && g.player.x < 6 && g.player.z > -18)
  assert.equal(g.state, 'epilogue')
  assert.equal(g.temp, temp)
  assert.deepEqual(g.enemy, before)
  g.interact()
  for (let i = 0; i < 64; i++) g.tick(1 / 60, stride)
  assert.equal(g.time, t)
  assert.equal(g.state, 'win')
  g.revisit()
  assert(g.state === 'epilogue' && g.time === t && !g.epilogueTime && !g.canEnd)
  setup()
  dormant()
  assert(!g.key && !g.open[0] && !g.taken.has('key'))
  assert.match(g.objective, /بخاری/)
})
test('Direct pursuit ends with one coat fitting and a fresh game resets the encounter', () => {
  const initial = { ...g.enemy }
  startChase()
  until(() => g.state === 'caught')
  until(() => g.state === 'lost')
  assert.deepEqual(
    cues.filter((name) => ['chase', 'caught', 'zip'].includes(name)),
    ['chase', 'caught', 'zip'],
  )
  setup()
  dormant()
  assert.deepEqual(g.enemy, initial)
  assert.equal(g.time, 0)
  assert.equal(g.catchTime, 0)
  assert.equal(g.hidden, null)
  assert(!g.key && !g.open[0])
  frames(300)
  assert.deepEqual(cues, [])
  dormant()
  g.interact()
  assert.deepEqual(cues, firstIgnition)
  assert(g.keyAvailable && !g.key)
  frames(179)
  assert.equal(g.mode, 'ALERTED')
})
for (const [key, x] of [
  ['closet', -3.54],
  ['closet2', 6.42],
]) {
  test(key + ' breaks pursuit, holds through the search and allows exit', () => {
    startChase()
    face(key, x, 2.44)
    g.interact()
    const hiddenAt = { ...g.player }
    frames(48, 1, -1, true)
    assert.equal(g.mode, 'SEARCHING')
    assert.equal(g.hidden, key)
    assert.deepEqual(g.player, hiddenAt)
    frames(396)
    assert.equal(g.mode, 'SEARCHING')
    assert.equal(g.state, 'playing')
    g.interact()
    assert.equal(g.hidden, null)
  })
}
test('Once active, the inspector hears sprinting behind a wall during a search', () => {
  startChase()
  face('closet', -3.54, 2.44)
  g.interact()
  until(() => g.mode === 'SEARCHING')
  g.interact()
  Object.assign(g.player, { x: 3.8, z: -3.2, yaw: 0 })
  frames(5)
  assert.equal(g.mode, 'SEARCHING')
  frames(5, 1, 0, true)
  assert.equal(g.mode, 'SEARCHING', 'no audible footfall yet')
  frames(5, 1, 0, true)
  assert.equal(cues.at(-1), 'step')
  assert.equal(g.mode, 'INVESTIGATING')
})
writeFileSync('artifacts/simulation.json', JSON.stringify(results, null, 2))
