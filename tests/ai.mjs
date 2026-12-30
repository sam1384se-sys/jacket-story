import assert from 'node:assert/strict'
import { Game, distance, items, keySpots, p } from '../src/sim.ts'

const dt = 1 / 60
const idle = { x: 0, z: 0, sprint: false }
let game, cues

function restart() {
  cues = []
  game = new Game(
    (name) => cues.push(name),
    () => keySpots[0],
  )
  game.state = 'playing'
}

function frames(count, input = idle) {
  for (let i = 0; i < count; i++) {
    const before = p(game.enemy.x, game.enemy.z)
    game.tick(dt, input)
    assert(game.enemy.speed >= 0 && game.enemy.speed <= 3.15 + 1e-8, 'Inspector exceeded speed cap')
    assert(distance(game.enemy, before) <= 3.15 * dt + 1e-8, 'Inspector jumped between ticks')
  }
}

function untilMode(mode, seconds = 3) {
  for (let i = 0; i < seconds * 60 && game.mode !== mode && game.state === 'playing'; i++) frames(1)
  assert.equal(game.state, 'playing')
  assert.equal(game.mode, mode, `Expected ${mode} at ${game.time.toFixed(2)}s, got ${game.mode}`)
}

function enterHouse() {
  assert.equal(game.near, 'heater')
  game.interact()
  frames(180)
  assert.equal(game.mode, 'ENTERING')
  assert(game.entering)
  untilMode('INVESTIGATING')
  assert(!game.entering && game.enemy.z > items.exit.z)
}

function place(enemy, yaw, player) {
  Object.assign(game.enemy, enemy, { yaw })
  Object.assign(game.player, player, { yaw: 0 })
}

function test(label, run) {
  restart()
  run()
  console.log('PASS', label)
}

test('Noise before activation and during grace cannot bypass the inspector entrance', () => {
  const spawn = { ...game.player }
  const parked = { ...game.enemy }
  Object.assign(game.player, { x: items.exit.x, z: -4.55, yaw: 0 })
  frames(12, { x: 0, z: -1, sprint: true })
  frames(240)
  assert(cues.includes('step'))
  assert(distance(game.player, game.enemy) < 0.1)
  assert.equal(game.mode, 'DORMANT')
  assert.equal(game.lastKnown, null)
  Object.assign(game.player, spawn)
  game.interact()
  frames(12, { x: 1, z: 0, sprint: true })
  frames(167)
  assert.equal(game.mode, 'ALERTED')
  assert.deepEqual(game.enemy, parked)
  assert(!cues.some((name) => ['boot', 'chase', 'caught'].includes(name)))
  frames(1)
  assert.equal(game.mode, 'ENTERING')
  untilMode('INVESTIGATING')
  assert(game.enemy.z > items.exit.z && !game.open[0])
  assert(!cues.includes('chase'))
})

test('A quiet player is undetected behind the inspector and seen in front', () => {
  enterHouse()
  place(p(0.35, -1.75), -Math.PI / 2, p(4.05, -1.75))
  frames(24)
  assert.equal(game.mode, 'INVESTIGATING')
  assert(!cues.includes('chase'))
  Object.assign(game.player, p(-3.55, -1.75))
  untilMode('CHASING', 1)
  assert(distance(game.lastKnown, game.player) < 0.05)
})

test('A solid partition blocks sight and capture even at close range', () => {
  enterHouse()
  place(p(3.42, -3.2), -Math.PI / 2 - 0.45, p(2.63, -3.2))
  const target = { ...game.target }
  frames(30)
  assert.equal(game.state, 'playing')
  assert(!cues.includes('chase'))
  assert.deepEqual(game.target, target)
})

test('A closed kitchen door blocks sight until the player opens it', () => {
  enterHouse()
  // Repeat the same sightline after the sliding panel finishes opening.
  const acrossDoor = () => place(p(7.75, -1.05), 0.45, p(7.75, 1.25))
  acrossDoor()
  frames(16)
  assert(!game.open[1] && !cues.includes('chase'))
  assert.equal(game.near, 'inner')
  game.interact()
  assert(game.open[1])
  frames(36)
  acrossDoor()
  untilMode('CHASING', 1)
})

test('Pushing into a wall is silent, but sprint footsteps around its corner draw investigation', () => {
  enterHouse()
  place(p(2.32, -1.25), 0, p(3.36, 0.6))
  const start = { ...game.player }
  const target = { ...game.target }
  frames(15, { x: -1, z: 0, sprint: true })
  assert(distance(start, game.player) < 1e-6)
  assert(!cues.includes('step'))
  assert.deepEqual(game.target, target)
  frames(12, { x: 0, z: -1, sprint: true })
  assert(cues.includes('step') && !cues.includes('chase'))
  assert.equal(game.mode, 'INVESTIGATING')
  assert.equal(game.target.x, game.player.x)
  assert(game.target.z < start.z && game.target.z >= game.player.z)
  const heard = { ...game.target }
  frames(12, { x: 1, z: 0, sprint: false })
  assert.deepEqual(game.target, heard)
})

test('Brief contact can be escaped, continuous contact leads to one capture and a clean restart', () => {
  enterHouse()
  const close = () => place(p(1, -1.7), -Math.PI / 2, p(0.45, -1.7))
  close()
  untilMode('CHASING', 1)
  frames(5)
  assert.equal(game.state, 'playing')
  Object.assign(game.player, p(7.05, 1.3))
  frames(24)
  assert(!cues.includes('caught'))
  close()
  frames(10)
  assert.equal(game.state, 'playing')
  for (let i = 0; i < 90 && game.state === 'playing'; i++) frames(1)
  assert.equal(game.state, 'caught')
  assert.equal(cues.filter((name) => name === 'caught').length, 1)
  restart()
  frames(240)
  assert.equal(game.mode, 'DORMANT')
  assert.equal(game.lastKnown, null)
  assert(!game.heater && !game.entering && !game.hidden && !game.catchTime)
  assert.deepEqual(cues, [])
  enterHouse()
})

test('Lost sight leads to the last observed position, a bounded search, recovery and patrol', () => {
  enterHouse()
  const seen = p(-2.35, -1.8)
  place(p(4.05, -1.8), -Math.PI / 2, seen)
  untilMode('CHASING', 1)
  // Change position without producing footsteps. Two walls separate the new position from the chase.
  Object.assign(game.player, p(7.05, 1.3))
  untilMode('INVESTIGATING')
  assert(distance(game.lastKnown, seen) < 0.05)
  assert(distance(game.target, seen) < 0.05)
  const initialDistance = distance(game.enemy, seen)
  assert(initialDistance > 0.6)
  untilMode('SEARCHING', 6)
  assert(distance(game.enemy, seen) < 0.6)
  untilMode('RECOVERING', 15)
  untilMode('PATROLLING', 8)
  const start = { ...game.enemy }
  frames(120)
  assert(distance(game.enemy, start) > 0.3)
  assert.equal(cues.filter((name) => name === 'chase').length, 1)
})

for (const [id, enemy, player, yaw] of [
  ['closet', p(-1.05, 2.44), p(-3.54, 2.44), -Math.PI / 2 + 0.45],
  ['closet2', p(7.6, 2.44), p(6.42, 2.44), -Math.PI / 2],
]) {
  test(`${id} breaks pursuit and conceals the player until they leave`, () => {
    enterHouse()
    place(enemy, yaw, player)
    untilMode('CHASING', 1)
    game.player.yaw = Math.atan2(player.x - items[id].x, player.z - items[id].z)
    assert.equal(game.near, id)
    game.interact()
    assert.equal(game.hidden, id)
    assert.equal(game.mode, 'SEARCHING')
    frames(60, { x: 0, z: -1, sprint: true })
    assert.equal(distance(game.player, player), 0)
    untilMode('RECOVERING', 15)
    untilMode('PATROLLING', 8)
    assert.equal(cues.filter((name) => name === 'chase').length, 1)
    game.interact()
    assert.equal(game.hidden, null)
  })
}
