// Resumed steps have their cast, every ending can be asked for, and patrols keep off the doorstep.
import assert from 'node:assert/strict'
import { Street, freshSave } from '../src/story/street.ts'
import { chapters, endings, finale } from '../src/story/chapters.ts'
import { hides, looking, places, placeAt, frame } from '../src/story/world.ts'
const still = { x: 0, z: 0, sprint: false }
for (const [chapter, c] of chapters.entries())
  c.steps.forEach((s, step) => {
    const g = new Street(() => {}, { ...freshSave(), chapter, step, best: chapter }, () => {}, 9)
    if (g.mode === 'scene' && s.t !== 'scene') g.endScene()
    if ('who' in s && s.who && s.t !== 'tail') assert(g.npcs.some((n) => n.who === s.who), `${chapter + 1}/${step + 1} misses ${s.who}`)
  })
for (const id of Object.keys(endings)) {
  const g = new Street(() => {}, { ...freshSave(), chapter: finale, step: chapters[finale].steps.length - 1, best: finale, done: true, endings: ['cold'], oranges: [...Array(30).keys()] }, () => {}, 3)
  g.seek(id)
  for (let i = 0; i < 60 * 240 && g.mode !== 'finale'; i++) {
    if (g.mode === 'card') g.mode = 'play'
    else if (g.mode === 'talk') g.nextLine()
    else if (g.mode === 'choice') g.choose(0)
    else if (g.mode === 'scene') g.endScene()
    else {
      const q = g.goal
      if (q) Object.assign(g.player, { x: q.x, z: q.z + 0.9, yaw: 0 })
      g.temp = 37
      g.tick(1 / 60, still)
      g.interact()
    }
  }
  assert.equal(g.mode, 'finale', id)
  assert.equal(g.ending, id)
}
// Somebody is chased up to a door, goes in and waits.
let worst = 9
for (const p of Object.values(places)) {
  if (p.yard || p.guarded) continue
  const g = new Street(() => {}, { ...freshSave(), chapter: 3, step: 5, best: 3 }, () => {}, 4)
  if (g.mode === 'card') g.mode = 'play'
  g.env = { ...g.env, guards: 3, posted: null }
  const out = { x: Math.sign(Math.round(p.door.x - p.inside.x)), z: Math.sign(Math.round(p.door.z - p.inside.z)) }
  Object.assign(g.player, p.station)
  const guard = (id, boss) => ({ id, boss, post: null, x: p.door.x + out.x * (id + 0.3), z: p.door.z + out.z * (id + 0.3), yaw: 0, speed: 0, state: 'chase', alarm: 1, lost: 0, age: 0, path: [], goal: { ...p.door }, next: 0, contact: 0, foot: 0 })
  g.guards = [guard(0, true), guard(1, false), guard(2, false)]
  g.step.t === 'evade' && assert.fail()
  for (let i = 0; i < 60 * 40; i++) {
    g.temp = 37
    if (g.mode === 'play') g.tick(1 / 60, still)
    if (i > 60 * 3)
      for (const q of g.guards) {
        assert(!placeAt(q) || placeAt(q).yard, `${p.id}: a guard is inside`)
        const d = Math.hypot(q.x - p.door.x, q.z - p.door.z)
        if (!q.speed && d < worst) worst = d
        assert(q.speed || d > 2.4, `${p.id}: a guard waits on the doorstep, ${d.toFixed(2)} m, ${q.state}`)
      }
  }
}
// Nothing is offered through a wall.
const g = new Street(() => {}, freshSave(), () => {}, 1)
for (const p of Object.values(places)) for (const h of hides) {
  const f = frame(p)
  for (let u = -f.front / 2 + 0.6; u < f.front / 2 - 0.5; u += 0.7) for (let v = 0.8; v < f.depth - 0.5; v += 0.7) {
    const a = f.at(u, v)
    if (Math.hypot(a.x - h.x, a.z - h.z) > 2.2 || p.yard) continue
    Object.assign(g.player, a, { yaw: Math.atan2(a.x - h.x, a.z - h.z) })
    g.indoors = placeAt(a)
    assert.notEqual(g.scan()?.label, 'قایم شدن', p.id)
  }
}
for (const [id, u] of looking) assert(Math.abs(Math.abs(u) - (frame(places[id]).front / 2 - 0.3)) < 0.07, id + ' mirror')
console.log('PASS doorstep', worst.toFixed(2))
