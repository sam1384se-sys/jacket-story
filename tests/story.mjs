// Plays the whole story through its public controls and reports the pacing.
// node --experimental-transform-types tests/story.mjs [chapter numbers…]
import assert from 'node:assert/strict'
import { Street, freshSave } from '../src/story/street.ts'
import { chapters, ending, endings, finale } from '../src/story/chapters.ts'
import { scenes } from '../src/story/scenes.ts'
import { corners, places, route, spotsIn } from '../src/story/world.ts'

const picked = process.argv.slice(2).map(Number).filter(Boolean)
const list = picked.length ? picked.map((n) => n - 1) : chapters.map((_, i) => i)
const dt = 1 / 30
// Hands-on puzzle seconds by level, for a player who meets each kind afresh.
const puzzle = { pipes: 40, fuse: 40, valve: 24, code: 65, lock: 18, tune: 28, memory: 45 }
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const report = []

for (const index of list) {
  const chapter = chapters[index]
  const save = { ...freshSave(), chapter: index, best: index }
  const g = new Street(() => {}, save, () => {}, 5000 + index + 100 * +(process.env.SEED ?? 0))
  const row = { chapter: index + 1, steps: chapter.steps.length, walk: 0, read: 0, puzzles: 0, falls: 0 }
  let last = -1,
    since = 0,
    path = [],
    plan = 0,
    dodge = null,
    chilled = false
  const steps = new Set()
  while (g.save.chapter === index && g.mode !== 'finale') {
    const s = g.step
    if (g.save.step !== last) {
      last = g.save.step
      since = g.time
      steps.add(last)
      path = []
      plan = 0
    }
    if (g.time - since > 900) assert.fail(`Chapter ${index + 1} step ${last + 1} (${s.t}: ${s.text}) never finished`)
    if (g.mode === 'scene') {
      row.scenes = (row.scenes ?? 0) + g.shot.now.secs
      g.tick(g.shot.now.secs, { x: 0, z: 0, sprint: false })
      continue
    }
    if (g.mode === 'card') {
      row.read += 5
      g.mode = 'play'
    } else if (g.mode === 'talk') {
      row.read += 1 + g.lines[g.lineIndex].split('|')[1].length / 14
      g.nextLine()
    } else if (g.mode === 'choice') {
      row.read += 9
      g.choose(index % 2)
    } else if (g.mode === 'game') {
      row.puzzles += puzzle[s.game] * (0.75 + 0.4 * (s.level ?? 1))
      g.solved(true)
    } else if (g.mode === 'fallen') {
      row.falls++
      row.why = { ...row.why, [g.fall]: (row.why?.[g.fall] ?? 0) + 1 }
      assert(row.falls < 60, `Chapter ${index + 1} step ${last + 1} is a dead end: ${g.fall}`)
      row.read += 5
      g.recover()
      path = []
      plan = 0
    }
    if (g.mode !== 'play' || g.save.chapter !== index || g.step !== s) continue
    const a = g.player
    const threat = g.guards.filter((e) => e.state === 'chase').sort((p, q) => gap(p, a) - gap(q, a))[0]
    let goal = g.goal,
      halt = false
    if (s.t === 'find') goal = g.finds.filter((f) => !f.got).sort((p, q) => gap(p, a) - gap(q, a))[0]
    if (s.t === 'tail') {
      halt = g.tailGap < 10
      if (g.tailGap < 7.5) {
        // Step back when the quarry doubles round.
        halt = false
        goal = corners.filter((c) => gap(c, a) > 3).sort((p, q) => gap(p, a) - gap(p, goal) - (gap(q, a) - gap(q, goal)))[0]
      }
    }
    if (s.t === 'hold') halt = gap(a, goal) < 2
    if (s.t === 'escort') {
      const n = g.npcs.find((n) => n.who === s.who)
      halt = n.follow && gap(n, a) > 7
    }
    // After a few minutes of detours, a player simply makes a dash for it.
    const wary = g.time - since < 240 ? 11 : 4.5
    if (s.t === 'evade' || (threat && gap(threat, a) < wary && !g.safe)) {
      // Run for the corner that opens the widest gap.
      if (!dodge || gap(dodge, a) < 2 || g.time > plan) {
        const near = threat ?? g.guards.slice().sort((p, q) => gap(p, a) - gap(q, a))[0]
        const options = s.t === 'evade' ? corners : [...corners, ...Object.values(places).filter((p) => !p.yard && !p.guarded).map((p) => p.inside)]
        dodge = options
          .filter((c) => gap(c, a) > 4 && gap(c, a) < 34)
          .sort((p, q) => gap(p, a) * 0.6 - (near ? gap(p, near) : 0) - (gap(q, a) * 0.6 - (near ? gap(q, near) : 0)))[0]
        path = []
      }
      goal = dodge
      halt = s.t === 'evade' && !threat && !g.safe
    } else dodge = null
    // Once cold, stay by the stove until it has done some good.
    chilled = g.temp < 33.6 || (chilled && g.temp < 35.6)
    if (chilled && !threat && s.t !== 'tail') {
      if (g.save.tea) g.drink()
      else goal = Object.values(places).filter((p) => !p.yard && !p.guarded).map((p) => p.inside).sort((p, q) => gap(p, a) - gap(q, a))[0]
    }
    assert(goal, `No goal in chapter ${index + 1} step ${last + 1}`)
    if (g.time >= plan || !path.length) {
      path = route(a, goal) ?? []
      plan = g.time + 0.5
    }
    while (path.length > 1 && gap(path[0], a) < 0.3) path.shift()
    let at = path[0] ?? goal
    const direct = gap(goal, a) < 1.4
    if (direct) at = goal
    a.yaw = Math.atan2(a.x - at.x, a.z - at.z)
    const label = g.near?.label ?? ''
    if (label && !/احوال|قایم|پوشیدن|گرامافون|سلام|بیرون/.test(label)) {
      g.interact()
      continue
    }
    g.tick(dt, { x: 0, z: halt || (direct && gap(goal, a) < 0.3) ? 0 : -1, sprint: !!threat && !g.sprintHeld })
  }
  assert.equal(steps.size, chapter.steps.length)
  // People do not know where a hidden thing lies. Add the ground they cover.
  const finds = chapter.steps.reduce((n, s) => n + (s.t === 'find' ? s.n * (s.area in places ? 6 : s.area === 'all' ? 30 : 17) : 0), 0)
  row.walk = Math.round(g.time)
  row.search = finds
  row.read = Math.round(row.read)
  row.puzzles = Math.round(row.puzzles)
  row.minutes = +((row.walk + row.read + row.puzzles + row.search + (row.scenes ?? 0)) / 60).toFixed(1)
  report.push(row)
  console.log('PASS', JSON.stringify(row))
}
for (const c of chapters) for (const s of c.steps) if (s.t === 'find') assert(spotsIn(s.area).length >= s.n, c.title)
// Every ending can be reached, has its own scene and follows from real choices.
const all = chapters.flatMap((c) => c.steps.flatMap((s) => (s.t === 'choice' ? s.options : [])))
const flags = new Set(all.map((o) => o.flag))
for (const o of all) if (o.need) assert(flags.has(o.need), o.need)
const routes = {
  warm: ['k:coat', 'k:farrokh', 'k:school', 'k:rahmat', 'k:boss'],
  cloudy: ['k:coat', 'k:farrokh', 'k:boss'],
  cold: ['key', 'k:boss'],
  vote: ['vote'],
  korsi: ['k:guest', 'korsi'],
  throne: ['key', 'throne'],
  parade: ['shovel', 'parade'],
}
for (const [id, list] of Object.entries(routes)) {
  for (const f of list) assert(flags.has(f), f)
  assert.equal(ending(list), id)
}
assert.equal(ending(['vote'], 30), 'yalda')
for (const id in endings) assert.equal(ending(['throne', 'fate:' + id], 30), id)
for (const id in endings) assert(scenes['end-' + id]?.length, id)
for (const c of chapters) for (const s of [...(c.intro ? [c.intro] : []), ...c.steps.filter((s) => s.t === 'scene').map((s) => s.id)]) assert(scenes[s]?.length, s)
// Play the last word itself for both closed and open doors.
for (const [before, pick, id] of [[['key'], 'throne', 'throne'], [['k:guest'], 'korsi', 'korsi'], [[], 'vote', 'vote'], [['shovel'], 'parade', 'parade']]) {
  const g = new Street(() => {}, { ...freshSave(), flags: [...before] }, () => {}, 9)
  g.lastWord()
  const until = (test) => {
    for (let i = 0; i < 4000 && !test(); i++) {
      if (g.mode === 'scene') g.endScene()
      else if (g.mode === 'card') g.mode = 'play'
      else if (g.mode === 'talk') g.nextLine()
      else if (g.step.t === 'scene' || g.mode === 'finale') break
      else if (g.step.t === 'choice' && g.mode === 'choice') g.choose(g.options.findIndex((o) => o.flag === pick))
      else {
        const at = g.goal
        if (at) Object.assign(g.player, { x: at.x - 1, z: at.z, yaw: Math.PI * 1.5 })
        g.tick(1 / 30, { x: 0, z: 0, sprint: false })
        if (g.mode === 'play' && g.near) g.interact()
      }
    }
    assert(test(), `${id} stopped at ${g.mode} ${g.step.t}`)
  }
  until(() => g.mode === 'finale')
  assert.equal(g.ending, id)
}
// The last word is spoken in the last chapter.
assert(chapters[finale].steps.some((s) => s.t === 'scene' && s.id === 'sunrise'))
// Credits, and back to the ending, whichever it was.
for (const [chapter, id] of [[finale, 'warm']]) {
  const g = new Street(() => {}, { ...freshSave(), chapter, done: true, flags: routes.warm }, () => {}, 9)
  if (g.mode === 'scene') g.endScene()
  g.credits()
  assert.equal(g.rolling, 'credits')
  g.endScene()
  assert(g.mode === 'finale' && g.ending === id && !g.rolling, id)
}
console.log('PASS', Object.keys(endings).length, 'endings')
