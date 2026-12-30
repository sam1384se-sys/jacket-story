import { blocked, clamp, distance, move, type Box, type Point } from '../sim.ts'
import {
  barrels,
  corners,
  frame,
  hides,
  homeGate,
  isDen,
  nearby,
  outdoor,
  pathLength,
  placeAt,
  places,
  regions,
  route,
  sees,
  spotsIn,
  type DenId,
  type Place,
  type PlaceId,
  type Region,
  type Spot,
  notes,
} from './world.ts'
import { makeCode } from './puzzles.ts'
import { chapters, decisions, ending, finale, lastWords, type Chapter, type EndingId, type Env, type Step, type Who } from './chapters.ts'
import { cast } from './cast.ts'
import { scenes, type Shot } from './scenes.ts'

const slip = 'خواندن برگهٔ روی دیوار'
export type StreetCue =
  | 'trophy' | 'platinum'
  | 'step' | 'boot' | 'pick' | 'done' | 'spot' | 'caught' | 'cold' | 'hide' | 'drink' | 'light' | 'chapter' | 'fire' | 'deny' | 'boom' | 'power' | 'coat' | 'open' | 'shut'
const farsi = (n: number) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[+d])
export type Mode = 'play' | 'den' | 'talk' | 'game' | 'choice' | 'card' | 'fallen' | 'finale' | 'scene'
export type GuardState = 'patrol' | 'suspect' | 'chase' | 'search'
export type Walker = { x: number; z: number; yaw: number; speed: number }
export type Guard = Walker & {
  id: number
  boss: boolean
  // On the way to where someone else saw you.
  called?: boolean
  post: Place | null
  state: GuardState
  alarm: number
  lost: number
  age: number
  path: Point[]
  goal: Point
  next: number
  contact: number
  foot: number
}
export type Npc = Walker & { who: Who; path: Point[]; next: number; follow: boolean; line: number; post?: Point }
export type Find = Spot & { got: boolean }
export type Save = {
  chapter: number
  step: number
  seconds: number
  oranges: number[]
  flags: string[]
  caught: number
  best: number
  tea: number
  done: boolean
  endings: string[]
  edition: number
  // A save kept by hand wakes up next to its gramophone.
  at?: DenId
}
export const freshSave = (): Save => ({ chapter: 0, step: 0, seconds: 0, oranges: [], flags: [], caught: 0, best: 0, tea: 2, done: false, endings: [], edition: 3 })
export type StreetInput = { x: number; z: number; sprint: boolean }
type Target = { x: number; z: number; y?: number; label: string; reach: number; act: () => void }

const reach = 2.15
const catchReach = 0.95
/** Two people stand at least this far apart, from middle to middle. */
const bodyGap = 0.62
// Thirty lost jackets. The save still calls them by their first name, oranges.
export const jackets = Array.from({ length: 30 }, (_, i) => outdoor[(i * 47 + 11) % outdoor.length])
const isPlace = (id: string): id is PlaceId => id in places
export const areaName = (id: string) => (isPlace(id) ? places[id].name : regions[id as Region].name)

export class Street {
  player = { x: homeGate.x, z: homeGate.z + 0.9, yaw: Math.PI, pitch: -0.02 }
  mode: Mode = 'play'
  temp = 36.8
  stamina = 100
  fatigue = false
  sprinting = false
  hidden: Point | null = null
  time = 0
  stepTime = 0
  hint = ''
  hintTime = 0
  shout = ''
  shoutTime = 0
  finds: Find[] = []
  drops: { place: PlaceId; done: boolean }[] = []
  held = 0
  timer = 0
  tailGap = 0
  tailWarn = 0
  private tailMet = false
  // Each time he slips away, he looks over his shoulder a little less.
  private slips = 0
  // Nobody should get tired of one step. After a second fall there the patrols
  // tire too: they see and run a little worse. The next step starts afresh.
  private falls = 0
  private get mercy() {
    return clamp((this.falls - 1) / 4, 0, 1)
  }
  env: Env = {}
  guards: Guard[] = []
  npcs: Npc[] = []
  lit = new Set<number>(barrels.map((_, i) => i))
  lines: string[] = []
  lineIndex = 0
  ending: EndingId = 'cold'
  fall: 'caught' | 'cold' | 'lost' | 'late' = 'caught'
  indoors: Place | null = null
  near: Target | null = null
  // Seconds that a picked-up jacket still warms.
  coat = 0
  private worn = new Map<number, number>()
  // The room whose record is playing, and the loudness of the moment.
  record: DenId | null = null
  moving = false
  // Small feats, told to whoever keeps the ledger.
  onDeed: (deed: string, amount?: number) => void = () => {}
  beat = 0
  // Whoever lives behind the red door.
  chemists: Npc[] = [
    { who: 'walter', ...frame(places.lab).at(-0.55, 6.65), yaw: Math.PI, speed: 0, path: [], next: 0, follow: false, line: 0 },
    { who: 'jesse', ...frame(places.lab).at(4.35, 4.5), yaw: Math.PI / 2, speed: 0, path: [], next: 0, follow: false, line: 0 },
  ]
  // Words that are overheard, not addressed to the player.
  murmur: { who: Who | 'guard'; text: string; at: Point } | null = null
  // Whoever is heard right now, and how wide the mouth is.
  tongue: { who: string; open: number } | null = null
  private talkAt = 0
  private talked = 0
  goalPath: Point[] = []
  private checkpoint = { x: homeGate.x, z: homeGate.z + 0.9 }
  private stepId = 0
  private clean = true
  private hunted = false
  private frozen = false
  private stride = 0
  private routeAt = 0
  private solids: Box[] = []
  private seed = 7
  constructor(
    public cue: (name: StreetCue, at?: Point) => void,
    public save: Save = freshSave(),
    public onSave: (s: Save) => void = () => {},
    seed = Math.floor(Math.random() * 1e9),
  ) {
    this.seed = seed >>> 0
    this.openChapter(true)
  }
  random() {
    this.seed = (this.seed + 0x6d2b79f5) >>> 0
    let n = Math.imul(this.seed ^ (this.seed >>> 15), this.seed | 1)
    n ^= n + Math.imul(n ^ (n >>> 7), n | 61)
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296
  }
  get chapter(): Chapter {
    return chapters[this.save.chapter]
  }
  get step(): Step {
    return this.chapter.steps[this.save.step]
  }
  get safe() {
    return !!this.indoors && !this.indoors.guarded && !this.indoors.yard
  }
  get chased() {
    return this.guards.some((g) => g.state === 'chase')
  }
  get suspicion() {
    return this.guards.reduce((m, g) => Math.max(m, g.state === 'chase' ? 1 : g.alarm), 0)
  }
  // Directed scenes borrow the cast, then hand everyone back to their places.
  shot: { list: Shot[]; index: number; t: number; now: Shot } | null = null
  private wings: { npcs: Npc[]; guards: Guard[]; env: Env; lit: Set<number>; then: () => void } | null = null
  rolling = ''
  snap = false
  // An ending asks for the closing credits once.
  encore = false
  private roll(id: string, then: () => void) {
    this.rolling = id
    this.wings = { npcs: this.npcs, guards: this.guards, env: { ...this.env }, lit: new Set(this.lit), then }
    this.npcs = []
    this.guards = []
    this.mode = 'scene'
    this.cut(scenes[id], 0)
  }
  private cut(list: Shot[], index: number) {
    const now = list[index]
    this.shot = { list, index, t: 0, now }
    // Night and morning change on the cut. Power cuts keep their flicker.
    if (now.env && !!now.env.dawn !== !!this.env.dawn) this.snap = true
    if (now.env) Object.assign(this.env, now.env)
    if (now.lit) this.lit = new Set(now.lit)
    this.npcs = Object.entries(now.cast ?? {}).map(([who, at]) => {
      const path = (now.walk?.[who as Who] ?? []).map(([x, z]) => ({ x, z }))
      const aim = path[0] ?? { x: now.cam[0], z: now.cam[2] }
      return { who: who as Who, x: at[0], z: at[1], yaw: Math.atan2(aim.x - at[0], aim.z - at[1]), speed: 0, path, next: 0, follow: false, line: 0 }
    })
    this.guards = (now.squad ?? []).map((marks, i) => {
      const [a, ...rest] = marks.map(([x, z]) => ({ x, z }))
      const aim = rest[0] ?? { x: now.look[0], z: now.look[2] }
      return { id: i, boss: i === 0 && !now.cast?.boss, post: null, x: a.x, z: a.z, yaw: Math.atan2(aim.x - a.x, aim.z - a.z), speed: 0, state: 'patrol', alarm: 0, lost: 0, age: 0, path: rest, goal: a, next: 0, contact: 0, foot: 0 }
    })
    if (now.sound) this.cue(now.sound)
  }
  direct(dt: number) {
    const s = this.shot
    if (!s) return
    s.t += dt
    if (s.t >= (s.now.wait ?? 0)) for (const n of this.npcs) this.follow(n, s.now.pace ?? 1.35, dt)
    for (const g of this.guards) this.follow(g, s.now.pace ?? 1.5, dt)
    // A shot never cuts anybody off.
    if (s.t >= s.now.secs && !(this.tongue && this.rolling !== 'credits' && s.t < s.now.secs + 6)) this.nextShot()
  }
  nextShot() {
    const s = this.shot
    if (!s) return
    if (s.index + 1 < s.list.length) this.cut(s.list, s.index + 1)
    else this.endScene()
  }
  endScene() {
    const w = this.wings
    if (!w) return
    this.npcs = w.npcs
    this.guards = w.guards
    this.env = w.env
    this.lit = w.lit
    this.wings = this.shot = null
    this.rolling = ''
    this.mode = 'play'
    w.then()
  }
  // The credits hand back whatever was on screen. A finished story shows its ending.
  credits() {
    const back = this.save.done ? 'finale' : this.mode
    if (this.mode === 'scene') this.endScene()
    if (this.save.done) this.ending = this.closing
    this.roll('credits', () => (this.mode = back === 'scene' ? this.mode : back))
  }
  // Seconds since the scene opened, across its cuts.
  get reel() {
    const s = this.shot
    return s ? s.list.slice(0, s.index).reduce((n, q) => n + q.secs, s.t) : 0
  }
  // Whoever holds the current line. The camera turns towards them.
  get speaker() {
    const who = this.mode === 'choice' ? 'who' in this.step && this.step.who : this.lines[this.lineIndex]?.split('|')[0]
    const n = this.npcs.find((n) => n.who === who) ?? this.npcs.find((n) => 'who' in this.step && n.who === this.step.who)
    return n && distance(n, this.player) < 9 ? n : null
  }
  has(flag: string) {
    return this.save.flags.includes(flag)
  }

  // Chapter and step flow. The save always names the step that is underway.
  private openChapter(resume = false) {
    this.falls = 0
    const c = this.chapter
    this.clean = this.save.step === 0
    this.env = { ...c.env }
    this.guards = []
    this.npcs = []
    this.lit = new Set(barrels.map((_, i) => i).filter((i) => !c.env.cold || i % 3 === 0))
    for (const [who, at] of Object.entries({ ...homes, ...c.cast }) as [Who, PlaceId | [number, number] | null][]) {
      if (at) this.placeNpc(who, at)
    }
    // Whoever moved during the steps before still stands where they left him.
    for (const s of c.steps.slice(0, this.save.step)) {
      if (s.env) Object.assign(this.env, s.env)
      this.recast(s)
      if (s.t === 'escort') {
        const q = this.point(s.to)
        this.placeNpc(s.who, typeof s.to === 'string' && isPlace(s.to) ? s.to : [q.x, q.z])
      } else if (s.t === 'tail') {
        const q = this.point(s.path.at(-1)!)
        this.placeNpc(s.who, [q.x, q.z])
      }
    }
    const spawn = c.start ? (isPlace(c.start) ? places[c.start].inside : homeGate) : homeGate
    if (resume || c.start) Object.assign(this.player, { x: spawn.x, z: spawn.z + (c.start === 'home' || !c.start ? 0.9 : 0) })
    if (resume && this.save.step > 0) this.resumePoint()
    const den = this.save.at
    delete this.save.at
    if (resume && den) Object.assign(this.player, frame(places[den]).at(0, 4.2))
    this.player.yaw = resume && den ? (places[den].side === 's' ? 0 : Math.PI) : this.facing(this.player)
    this.checkpoint = { x: this.player.x, z: this.player.z }
    this.temp = Math.max(this.temp, 36.4)
    this.mode = 'play'
    const begin = () => {
      this.mode = 'card'
      this.openStep()
    }
    if (c.intro && this.save.step === 0) this.roll(c.intro, begin)
    else begin()
  }
  // A resumed step starts at the last fixed place that the story visited.
  private resumePoint() {
    for (let i = this.save.step - 1; i >= 0; i--) {
      const s = this.chapter.steps[i]
      const at = s.t === 'talk' ? this.npcs.find((n) => n.who === s.who) : 'at' in s && s.at ? this.point(s.at) : null
      if (at) {
        const q = placeAt(at)
        Object.assign(this.player, q ? { x: q.inside.x, z: q.inside.z } : this.beside(at))
        return
      }
    }
  }
  private beside(a: Point): Point {
    for (let r = 1; r < 4; r += 0.5)
      for (let i = 0; i < 12; i++) {
        const q = { x: a.x + r * Math.cos(i * 0.524), z: a.z + r * Math.sin(i * 0.524) }
        if (!blocked(q, 0.4, nearby(q)) && route(homeGate, q)) return q
      }
    return { x: homeGate.x, z: homeGate.z + 0.9 }
  }
  private facing(a: Point) {
    const g = this.goal
    return g ? Math.atan2(a.x - g.x, a.z - g.z) : 0
  }
  placeNpc(who: Who, at: PlaceId | [number, number]) {
    const p = typeof at === 'string' ? this.npcPoint(at, who) : { x: at[0], z: at[1] }
    const old = this.npcs.find((n) => n.who === who)
    const n: Npc = old ?? { who, x: 0, z: 0, yaw: 0, speed: 0, path: [], next: 0, follow: false, line: 0 }
    Object.assign(n, { x: p.x, z: p.z, path: [], follow: false, speed: 0, post: { x: p.x, z: p.z } })
    if (!old) this.npcs.push(n)
    return n
  }
  // People stand near the counter, spread out when several share a room.
  private npcPoint(id: PlaceId, who: Who): Point {
    const q = places[id],
      taken = this.npcs.filter((n) => n.who !== who)
    for (const r of [0, 0.8, 1.2, 1.6, 2, 2.4, 2.8, 3.4])
      for (let i = 0; i < (r ? 12 : 1); i++) {
        const a = { x: q.station.x + r * Math.cos(i * 0.524), z: q.station.z + r * Math.sin(i * 0.524) }
        if (placeAt(a) !== q || blocked(a, 0.3, nearby(a))) continue
        if (distance(a, q.inside) < 1.1 || taken.some((n) => distance(n, a) < 1.05)) continue
        return a
      }
    return q.station
  }
  point(at: string | [number, number]): Point {
    if (typeof at !== 'string') return { x: at[0], z: at[1] }
    if (at === 'home') return homeGate
    if (at.startsWith('barrel')) return barrels[+at.slice(6)]
    return isPlace(at) ? places[at].station : regions[at as Region].box
  }
  private recast(s: Step) {
    for (const [who, at] of Object.entries(s.cast ?? {}) as [Who, PlaceId | [number, number] | null][]) {
      if (at) this.placeNpc(who, at)
      else this.npcs = this.npcs.filter((n) => n.who !== who)
    }
  }
  private openStep() {
    const s = this.step
    this.stepId++
    this.stepTime = 0
    this.finds = []
    this.drops = []
    this.held = 0
    this.tailWarn = 0
    this.tailMet = false
    if (s.env) Object.assign(this.env, s.env)
    this.timer = s.secs && (s.t === 'drop' || s.t === 'go') ? s.secs : 0
    this.recast(s)
    if (s.t === 'find') {
      // Nothing lies on top of a lost jacket.
      const all = spotsIn(s.area),
        clear = all.filter((q) => jackets.every((j) => distance(j, q) > 1.1)),
        pool = clear.length >= s.n ? clear : [...all]
      for (let i = 0; i < s.n && pool.length; i++) {
        // Spread the finds out. Draw a few spots and keep the loneliest.
        let best = 0,
          gap = -1
        for (let j = 0; j < 4; j++) {
          const k = Math.floor(this.random() * pool.length)
          const d = this.finds.reduce((m, f) => Math.min(m, distance(f, pool[k])), 50)
          if (d > gap) {
            gap = d
            best = k
          }
        }
        this.finds.push({ ...pool.splice(best, 1)[0], got: false })
      }
    } else if (s.t === 'drop') this.drops = s.to.map((place) => ({ place, done: false }))
    else if (s.t === 'escort') {
      const n = this.npcs.find((n) => n.who === s.who) ?? this.placeNpc(s.who, s.from ?? 'school')
      if (s.from) this.placeNpc(s.who, s.from)
      n.follow = false
    } else if (s.t === 'tail') {
      const n = this.placeNpc(s.who, s.path[0] as [number, number])
      n.path = []
      let last: Point = n
      for (const at of s.path.slice(1)) {
        const q = this.point(at)
        n.path.push(...(route(last, q) ?? []))
        last = q
      }
      n.next = this.time + 5
    } else if (s.t === 'light') for (const i of s.ids) this.lit.delete(i)
    this.staff()
    this.routeAt = 0
    if (s.say) this.say(s.say)
    if (s.t === 'scene') this.roll(s.id, () => this.advance())
    else if (s.t === 'choice' && !s.who) this.mode = 'choice'
  }
  private staff() {
    // Pezeshkian walks every beat himself. The rest of the patrol only calls him.
    const patrolled = (this.env.guards ?? 0) > 0 || !!this.env.boss
    const lead = patrolled && !this.npcs.some((n) => n.who === 'boss')
    const want = Math.max(0, (this.env.guards ?? 0) - (lead && !this.env.boss ? 1 : 0))
    const posted = this.env.posted
    const has = this.guards.filter((g) => !g.boss && !g.post).length
    for (let i = has; i < want; i++) this.addGuard(false, null)
    if (has > want) {
      let extra = has - want
      this.guards = this.guards.filter((g) => g.boss || g.post || extra-- <= 0)
    }
    const boss = this.guards.some((g) => g.boss)
    if (lead && !boss) this.addGuard(true, null)
    else if (!lead && boss) this.guards = this.guards.filter((g) => !g.boss)
    this.guards = this.guards.filter((g) => !g.post || g.post.id === posted?.[0])
    if (posted) {
      const here = this.guards.filter((g) => g.post).length
      for (let i = here; i < posted[1]; i++) this.addGuard(false, places[posted[0]])
    }
  }
  private guardId = 0
  private addGuard(boss: boolean, post: Place | null) {
    let at: Point | null = null
    if (post) {
      const spots = post.spots.filter((s) => distance(s, post.door) > 5)
      const s = spots[Math.floor(this.random() * spots.length)] ?? post.station
      const path = route(post.inside, s)
      at = path?.at(-1) ?? post.station
    } else {
      const far = corners.filter((c) => distance(c, this.player) > 24 && this.guards.every((g) => distance(g, c) > 9))
      at = far[Math.floor(this.random() * far.length)] ?? corners[0]
    }
    this.guards.push({
      id: this.guardId++, boss, post, x: at.x, z: at.z, yaw: this.random() * 6, speed: 0, state: 'patrol', alarm: 0,
      lost: 0, age: 0, path: [], goal: at, next: 0, contact: 0, foot: 0,
    })
  }
  advance() {
    // What was within reach belongs to the step before.
    this.near = null
    this.slips = this.falls = 0
    const s = this.step
    if (s.flag && !this.has(s.flag)) this.save.flags.push(s.flag)
    this.cue('done')
    this.checkpoint = { x: this.player.x, z: this.player.z }
    if (this.save.step + 1 < this.chapter.steps.length) {
      this.save.step++
      this.onSave(this.save)
      this.openStep()
      return
    }
    this.onDeed('chapter')
    if (this.clean) this.onDeed('clean')
    if (this.save.chapter < finale) {
      this.save.chapter++
      this.save.step = 0
      this.save.best = Math.max(this.save.best, this.save.chapter)
      this.save.tea = 2
      this.onSave(this.save)
      this.openChapter()
      return
    }
    this.save.done = true
    this.onSave(this.save)
    this.guards = []
    this.ending = this.closing
    if (!this.save.endings.includes(this.ending)) this.save.endings.push(this.ending)
    this.onSave(this.save)
    this.roll('end-' + this.ending, () => {
      this.mode = 'finale'
      this.encore = true
    })
  }
  private get closing(): EndingId {
    // The longest night is a gift for all thirty jackets, once. After it every choice counts again.
    return ending(this.save.flags, this.save.endings.includes('yalda') ? 0 : this.save.oranges.length)
  }
  // Return to a chapter, or to one step of it, as if it had not been decided yet.
  replay(chapter: number, step = 0) {
    const undo = new Set(step ? chapters[chapter].steps.slice(step).flatMap((s) => (s.t === 'choice' ? s.options.map((o) => o.flag) : [])) : decisions(chapter))
    this.save.flags = this.save.flags.filter((f) => !undo.has(f) && !f.startsWith('fate:'))
    Object.assign(this.save, { chapter, step, tea: 2, done: false })
    this.onSave(this.save)
    this.openChapter(true)
  }
  lastWord() {
    const { steps } = chapters[finale]
    this.replay(finale, steps.findIndex((s) => s.t === 'scene' && s.id === 'sunrise') - 1)
  }

  /** Straight to the last decision, with one ending already in sight. */
  seek(id: EndingId) {
    this.replay(finale, chapters[finale].steps.findIndex((s) => s.t === 'choice'))
    this.save.flags.push('fate:' + id)
    this.onSave(this.save)
  }
  private get fate() {
    return this.save.flags.find((f) => f.startsWith('fate:'))?.slice(5) as EndingId | undefined
  }

  // Text helpers
  say(s: string) {
    this.hint = s
    this.hintTime = 4.2
  }
  private bark(s: string, who?: Who | 'guard', at?: Point) {
    if (this.shoutTime > 0.8) return
    this.shout = who && who !== 'guard' && who !== 'boss' ? cast[who].name + ': ' + s : s
    if (who && at) this.murmur = { who, text: s, at: { x: at.x, z: at.z } }
    this.shoutTime = 2.8
  }
  get objective() {
    const s = this.step
    if (s.t === 'find') return s.text + ' (' + this.finds.filter((f) => f.got).length + '/' + this.finds.length + ')'
    if (s.t === 'drop') return s.text + ' (' + this.drops.filter((f) => f.done).length + '/' + this.drops.length + ')'
    if (s.t === 'light') return s.text + ' (' + s.ids.filter((i) => this.lit.has(i)).length + '/' + s.ids.length + ')'
    if (s.t === 'talk') return s.text ?? 'با ' + cast[s.who].name + ' حرف بزن'
    if (s.t === 'choice') return s.text ?? 'تصمیم بگیر'
    if (s.t === 'scene') return ''
    return s.text
  }
  // Remaining seconds that the HUD should show for the current step.
  get countdown() {
    const s = this.step
    if (s.t === 'hold' || s.t === 'evade') return Math.max(0, s.secs - this.held)
    return this.timer
  }
  // Cold, lukewarm, hot. Null outside a search.
  get heat() {
    if (this.step.t !== 'find') return null
    let d = Infinity
    for (const f of this.finds) if (!f.got) d = Math.min(d, distance(f, this.player))
    return d === Infinity ? null : d
  }
  get goal(): (Point & { exact: boolean }) | null {
    const s = this.step,
      a = this.player
    switch (s.t) {
      case 'talk':
      case 'choice': {
        const n = s.who && this.npcs.find((n) => n.who === s.who)
        return n ? { x: n.x, z: n.z, exact: true } : null
      }
      case 'go':
      case 'use':
      case 'hold':
        return { ...this.point(s.at), exact: true }
      case 'find': {
        if (isPlace(s.area)) return this.indoors?.id === s.area ? null : { ...places[s.area].inside, exact: true }
        const b = regions[s.area].box
        if (Math.abs(a.x - b.x) < b.w / 2 && Math.abs(a.z - b.z) < b.d / 2) return null
        const q = { x: clamp(a.x, b.x - b.w / 2 + 2, b.x + b.w / 2 - 2), z: clamp(a.z, b.z - b.d / 2 + 2, b.z + b.d / 2 - 2) }
        return { ...q, exact: false }
      }
      case 'drop': {
        const left = this.drops.filter((d) => !d.done).map((d) => places[d.place].station)
        left.sort((p, q) => distance(p, a) - distance(q, a))
        return left[0] ? { ...left[0], exact: true } : null
      }
      case 'light': {
        const left = s.ids.filter((i) => !this.lit.has(i)).map((i) => barrels[i])
        left.sort((p, q) => distance(p, a) - distance(q, a))
        return left[0] ? { ...left[0], exact: true } : null
      }
      case 'escort': {
        const n = this.npcs.find((n) => n.who === s.who)
        if (n && !n.follow) return { x: n.x, z: n.z, exact: true }
        return { ...this.point(s.to), exact: true }
      }
      case 'tail': {
        const n = this.npcs.find((n) => n.who === s.who)
        return n ? { x: n.x, z: n.z, exact: true } : null
      }
      case 'evade':
      case 'scene':
        return null
    }
  }

  private scan(): Target | null {
    if (this.hidden) return { ...this.hidden, label: 'بیرون آمدن', reach: 9, act: () => this.leave() }
    const list: Target[] = []
    const s = this.step
    const add = (a: Point, label: string, act: () => void, r = reach, y?: number) => list.push({ x: a.x, z: a.z, y, label, reach: r, act })
    // Nothing is within reach through a wall.
    const here = (a: Point) => placeAt(a) === this.indoors
    if ((s.t === 'talk' || s.t === 'choice') && s.who) {
      const n = this.npcs.find((n) => n.who === s.who)
      if (n && here(n)) add(n, 'حرف زدن با ' + cast[n.who].name, () => this.talk(n), 2.6)
    }
    if (s.t === 'use') add(this.point(s.at), s.label, () => this.use(), 2.5)
    const note = this.note
    if (note && !note.read && this.indoors?.id === note.place) add(notes[note.place]!, slip, () => this.read(), 4.2, notes[note.place]!.y)
    if (s.t === 'find') for (const f of this.finds) if (!f.got && here(f)) add(f, (/ردپا|سرنخ/.test(s.what) ? 'بررسی ' : 'برداشتن ') + s.what, () => this.pick(f), reach, f.y)
    if (s.t === 'drop')
      for (const d of this.drops) if (!d.done) add(places[d.place].station, 'تحویل ' + s.what, () => this.deliver(d), 2.7)
    if (s.t === 'light') for (const i of s.ids) if (!this.lit.has(i)) add(barrels[i], 'روشن کردن آتش', () => this.ignite(i), 2.2)
    if (s.t === 'escort') {
      const n = this.npcs.find((n) => n.who === s.who)
      if (n && !n.follow) add(n, 'همراه ' + cast[n.who].name + ' شدن', () => {
        n.follow = true
        this.bark('بریم!', n.who, n)
        this.cue('pick')
      }, 2.6)
    }
    if (!list.length || s.t !== 'talk')
      for (const n of this.npcs) if (!n.follow && !(s.t === 'tail' && s.who === n.who) && !('who' in s && s.who === n.who) && here(n)) add(n, 'احوال‌پرسی با ' + cast[n.who].name, () => this.chat(n), 1.9)
    jackets.forEach((o, i) => this.jacketAt(i) && here(o) && add(o, 'پوشیدن کاپشن', () => this.wear(i), 1.8, 0.2))
    if (this.indoors && isDen(this.indoors.id) && !(s.t === 'use' && s.at === this.indoors.id)) add(this.indoors.station, 'ذخیره کنار گرامافون', () => this.keep(), 2.6)
    if (this.indoors?.id === 'lab') for (const n of this.chemists) add(n, 'سلام کردن به ' + cast[n.who].name, () => this.greet(n), 2.4)
    if (!this.indoors) for (const h of hides) add(h, 'قایم شدن', () => this.duck(h), 1.95)
    let best: Target | null = null,
      min = Infinity
    const a = this.player
    for (const t of list) {
      const d = distance(a, t)
      if (d > t.reach) continue
      const dot = (-(t.x - a.x) * Math.sin(a.yaw) - (t.z - a.z) * Math.cos(a.yaw)) / (d || 1)
      if (dot < 0.45 && d > 0.8) continue
      const score = d - 2 * dot + (t.label === 'قایم شدن' ? (this.chased ? -4 : 1.2) : t.label === slip && dot > 0.96 ? -3.5 : 0)
      if (score < min) {
        min = score
        best = t
      }
    }
    return best
  }
  interact() {
    if (this.mode === 'play') {
      this.near = this.scan()
      this.near?.act()
    }
  }
  drink() {
    if (this.mode !== 'play' || this.hidden) return
    if (!this.save.tea) return this.say('فلاسک خالیه. توی یه جای گرم پر می‌شه')
    if (this.temp > 36.7) return this.say('هنوز گرمی! چای رو نگه دار')
    this.save.tea--
    this.onDeed('tea')
    this.temp = Math.min(37, this.temp + 1.5)
    this.cue('drink')
    this.say('یه قلپ چای داغ')
  }
  private talk(n: Npc) {
    n.yaw = Math.atan2(this.player.x - n.x, this.player.z - n.z)
    const s = this.step
    if (s.t === 'choice') {
      this.mode = 'choice'
      return
    }
    if (s.t !== 'talk') return
    this.open(s.lines)
  }
  private open(lines: string[]) {
    this.lines = lines
    this.lineIndex = 0
    this.mode = 'talk'
  }
  // Called by the dialogue panel. Speech freezes the street around it.
  nextLine() {
    if (this.mode !== 'talk') return
    if (++this.lineIndex < this.lines.length) return
    this.mode = 'play'
    this.advance()
  }
  get options() {
    const s = this.step
    if (s.t !== 'choice') return []
    const last = this.save.chapter === finale
    const wish = last && this.fate && (lastWords[this.fate] ?? 'k:boss')
    if (wish) return s.options.filter((o) => o.flag === wish)
    // Whoever has seen one ending may look for all the others.
    return s.options.filter((o) => !o.need || this.has(o.need) || (last && this.save.endings.length > 0))
  }
  /** Decisions that something earlier in the story would have opened. */
  get closed() {
    const s = this.step
    return s.t === 'choice' && !(this.save.chapter === finale && this.fate) ? s.options.filter((o) => !this.options.includes(o)) : []
  }
  choose(i: number) {
    const s = this.step
    if (this.mode !== 'choice' || s.t !== 'choice') return
    const o = this.options[i]
    if (!o) return
    if (!this.has(o.flag)) this.save.flags.push(o.flag)
    this.open(o.lines)
  }
  private chat(n: Npc) {
    const idle = cast[n.who].idle
    n.yaw = Math.atan2(this.player.x - n.x, this.player.z - n.z)
    this.onDeed('met:' + n.who)
    this.shoutTime = 0
    this.bark(idle[n.line++ % idle.length], n.who, n)
  }
  // Every jacket is counted once. A little later somebody drops another one there.
  jacketAt(i: number) {
    const at = this.worn.get(i)
    return at === undefined || this.time - at > 170
  }
  jacketsNear(r: number) {
    const a = this.player
    return jackets.filter((q, i) => this.jacketAt(i) && distance(q, a) < r).sort((p, q) => distance(p, a) - distance(q, a))
  }
  private wear(i: number) {
    const fresh = !this.save.oranges.includes(i)
    this.worn.set(i, this.time)
    this.coat = 35
    this.temp = Math.min(37, this.temp + 1.4)
    this.cue('coat')
    if (fresh) this.save.oranges.push(i)
    this.say(fresh ? 'یه کاپشن گرم! (' + farsi(this.save.oranges.length) + ' از ' + farsi(jackets.length) + ')' : 'آخیش! دوباره گرم شدی')
    this.onSave(this.save)
  }
  private keep() {
    if (this.chased) return this.say('اول دست‌به‌سرشون کن، بعد')
    this.mode = 'den'
  }
  private greet(n: Npc) {
    n.yaw = Math.atan2(this.player.x - n.x, this.player.z - n.z)
    const idle = cast[n.who].idle
    this.utter(n, idle[n.line++ % idle.length])
    this.talkAt = this.time + 6
  }
  private utter(n: Npc, text: string) {
    this.murmur = { who: n.who, text, at: { x: n.x, z: n.z } }
    this.shout = cast[n.who].name + ': ' + text
    this.shoutTime = Math.max(3.4, text.length * 0.085)
  }
  // Nothing here is a task. They argue whether anybody listens or not.
  private overhear() {
    if (this.indoors?.id !== 'lab') {
      this.talkAt = 0
      return
    }
    if (!this.has('x:lab')) {
      this.save.flags.push('x:lab')
      this.onSave(this.save)
    }
    if (!this.talkAt) this.talkAt = this.time + 1.6
    if (this.time < this.talkAt) return
    const [who, text] = kitchen[this.talked++ % kitchen.length].split('|')
    const n = this.chemists.find((n) => n.who === who)!
    this.utter(n, text)
    if (this.talked === kitchen.length && !this.has('x:kitchen')) this.save.flags.push('x:kitchen')
    this.talkAt = this.time + this.shoutTime + 1.5
    // Each turns to the other while he talks, then back to his work.
    const other = this.chemists.find((q) => q !== n)!
    n.yaw = Math.atan2(other.x - n.x, other.z - n.z)
    other.yaw = other.who === 'walter' ? Math.PI : Math.PI / 2
  }
  // The code of the lock in hand. It stays the same until the lock is open.
  private code = { key: '', digits: [] as number[], read: false }
  get note() {
    const s = this.step
    if (s.t !== 'use' || s.game !== 'code' || typeof s.at !== 'string' || !isPlace(s.at) || !notes[s.at]) return null
    const key = this.save.chapter + ':' + this.save.step
    if (this.code.key !== key) this.code = { key, digits: makeCode(s.level ?? 1, Math.random).secret, read: false }
    return { place: s.at, title: s.note ?? 'رمز', digits: this.code.digits, read: this.code.read }
  }
  private read() {
    this.code.read = true
    this.cue('pick')
    this.say('روی برگه نوشته: ' + this.code.digits.map((d) => '۰۱۲۳۴۵۶۷۸۹'[d]).join(''))
  }
  private use() {
    const s = this.step
    if (s.t !== 'use') return
    if (s.game) this.mode = 'game'
    else this.advance()
  }
  solved(ok: boolean) {
    if (this.mode !== 'game') return
    this.mode = 'play'
    if (ok) this.onDeed('board')
    if (ok) this.advance()
  }
  private pick(f: Find) {
    f.got = true
    this.cue('pick')
    if (this.finds.every((f) => f.got)) this.advance()
    else this.onSave(this.save)
  }
  private deliver(d: { place: PlaceId; done: boolean }) {
    const s = this.step
    if (s.t !== 'drop') return
    d.done = true
    this.cue('pick')
    const thanks = s.thanks?.[this.drops.indexOf(d)] ?? s.thanks?.[0]
    const who = (Object.keys(homes) as Who[]).find((w) => homes[w] === d.place)
    if (thanks) this.bark(thanks, who ?? 'guard', places[d.place].station)
    if (this.drops.every((d) => d.done)) this.advance()
  }
  private ignite(i: number) {
    this.lit.add(i)
    this.cue('fire')
    const s = this.step
    if (s.t === 'light' && s.ids.every((i) => this.lit.has(i))) this.advance()
  }
  private duck(h: Point) {
    if (this.guards.some((g) => g.state === 'chase' && distance(g, this.player) < 9 && sees(g, this.player))) {
      this.cue('deny')
      return this.say('داره می‌بینتت! اول از دیدش خارج شو')
    }
    this.hidden = h
    this.onDeed('hide')
    this.cue('hide')
  }
  private leave() {
    this.hidden = null
    this.cue('hide')
  }
  private lose(kind: Street['fall']) {
    if (this.mode !== 'play') return
    this.fall = kind
    this.mode = 'fallen'
    this.falls++
    if (kind === 'caught') this.save.caught++
    this.clean = this.hunted = false
    this.onDeed(kind)
    this.cue(kind === 'cold' ? 'cold' : 'caught')
  }
  // A failure costs the current step, never the chapter.
  recover() {
    if (this.mode !== 'fallen') return
    const held = this.held
    const got = this.finds.map((f) => f.got),
      spots = this.finds,
      done = this.drops
    const lit = new Set(this.lit)
    Object.assign(this.player, this.checkpoint)
    this.hidden = null
    this.temp = 36.6
    this.stamina = 100
    this.save.tea = Math.max(1, this.save.tea)
    this.guards = []
    this.openStep()
    // Found things stay found. Only races and pursuits start over.
    if (spots.length) this.finds = spots.map((f, i) => ({ ...f, got: got[i] }))
    if (done.length && !this.timer) this.drops = done
    if (this.step.t === 'light') this.lit = lit
    // Time already bought in a pursuit mostly counts.
    if (this.step.t === 'evade') this.held = Math.max(0, held - 8)
    this.mode = 'play'
  }

  tick(dt: number, input: StreetInput) {
    if (this.mode === 'scene') return this.direct(dt)
    if (this.mode !== 'play') return
    this.time += dt
    this.stepTime += dt
    this.save.seconds += dt
    this.hintTime -= dt
    this.shoutTime -= dt
    this.walk(dt, input)
    this.warmth(dt)
    if (this.mode !== 'play') return
    this.overhear()
    for (const n of this.npcs) this.moveNpc(n, dt)
    for (const g of this.guards) {
      this.think(g, dt)
      if (this.mode !== 'play') return
    }
    this.apart(dt)
    const hunted = this.guards.some((g) => g.boss && g.state === 'chase')
    if (this.hunted && !hunted) this.onDeed('slip')
    this.hunted = hunted
    if (this.temp < 33) this.frozen = true
    else if (this.frozen && this.temp > 35.5) {
      this.frozen = false
      this.onDeed('thaw')
    }
    this.progress(dt)
    if (this.mode !== 'play') return
    this.near = this.scan()
    if (this.time >= this.routeAt) {
      this.routeAt = this.time + 0.9
      const g = this.goal
      this.goalPath = g ? (route(this.player, g) ?? []) : []
    }
  }
  private walk(dt: number, input: StreetInput) {
    const a = this.player,
      len = Math.hypot(input.x, input.z)
    const heavy = !!this.env.heavy
    this.sprinting = !this.hidden && input.sprint && len > 0.15 && !this.fatigue && !heavy
    this.stamina = clamp(this.stamina + dt * (this.sprinting ? -11 : 14), 0, 100)
    if (!this.stamina) this.fatigue = true
    if (this.stamina >= 25) this.fatigue = false
    const speed = (this.hidden ? 0 : this.sprinting ? 5.1 : heavy ? 2.1 : 2.95) / Math.max(1, len)
    const c = Math.cos(a.yaw),
      s = Math.sin(a.yaw),
      ox = a.x,
      oz = a.z
    this.solids = nearby(a)
    move(a, (input.x * c + input.z * s) * speed * dt, (input.z * c - input.x * s) * speed * dt, this.solids, 0.27)
    const went = Math.hypot(a.x - ox, a.z - oz)
    this.moving = went > 1e-4
    this.stride += went
    this.onDeed('metres', went)
    this.indoors = placeAt(a)
    const den = this.indoors?.id
    this.record = isDen(den) && !this.chased ? den : null
    if (isDen(den) && !this.has('x:' + den)) this.save.flags.push('x:' + den)
    if (this.stride >= (this.sprinting ? 1.05 : 0.78)) {
      this.stride = 0
      this.cue('step')
      if (this.sprinting) for (const g of this.guards) this.hear(g, a, 7.5)
    }
  }
  private warmth(dt: number) {
    const a = this.player
    // Whoever shadows somebody cannot run indoors to warm up.
    let rate = -(this.env.storm ? 0.125 : 0.105) * (this.save.flags.includes('coat') ? 0.85 : 1) * (this.coat > 0 ? 0.4 : 1) * (this.step.t === 'tail' ? 0.5 : 1) * (1 - 0.4 * this.mercy)
    if (this.indoors && !this.indoors.yard) {
      rate = this.env.frozen ? 0.02 : 0.22
      if (this.save.tea < 2 && !this.env.frozen && !this.indoors.guarded) {
        this.save.tea = 2
        this.say('فلاسک چای پر شد')
      }
    }
    for (const i of this.lit) if (distance(barrels[i], a) < 3.1) rate = Math.max(rate, 0.3)
    this.temp = Math.min(37, this.temp + rate * dt)
    const was = this.coat
    this.coat = Math.max(0, was - dt)
    if (was && !this.coat && this.temp < 36.4 && !this.indoors) this.say('کاپشنت خیس شد. یکی دیگه پیدا کن')
    if (this.temp < 34.6 && this.temp - rate * dt >= 34.6) this.say('داری یخ می‌زنی! روی نقشه نزدیک‌ترین کاپشن رو ببین')
    if (this.temp <= 32) this.lose('cold')
  }
  private progress(dt: number) {
    const s = this.step,
      a = this.player
    if (this.timer) {
      this.timer -= dt
      if (this.timer <= 0) return this.lose('late')
    }
    if (s.t === 'go' && distance(a, this.point(s.at)) < (s.r ?? 2.8)) this.advance()
    else if (s.t === 'hold') {
      const q = this.point(s.at)
      const here = isPlace(s.at as string) ? this.indoors?.id === s.at : distance(a, q) < 4.5
      this.held = here ? this.held + dt : Math.max(0, this.held - dt * 0.5)
      if (this.held >= s.secs) this.advance()
    } else if (s.t === 'evade') {
      if (!this.safe) this.held += dt
      else if (this.hintTime < 0) this.say('این‌جا نمون! باید حواسشون رو بیرون پرت کنی')
      if (this.held >= s.secs) this.advance()
    } else if (s.t === 'escort') {
      const n = this.npcs.find((n) => n.who === s.who)
      const q = this.point(s.to)
      if (n?.follow && distance(n, q) < 4 && distance(a, q) < 5) {
        n.follow = false
        // He stays here now, and does not drift back to where he came from.
        n.post = { x: n.x, z: n.z }
        this.advance()
      }
    } else if (s.t === 'tail') {
      const n = this.npcs.find((n) => n.who === s.who)
      if (!n) return
      const d = distance(n, a)
      this.tailGap = d
      const facing = ((a.x - n.x) * Math.sin(n.yaw) + (a.z - n.z) * Math.cos(n.yaw)) / (d || 1)
      const seen = (d < 2.6 || (d < 6.5 / (1 + this.slips * 0.15) && facing > 0.4)) && this.time > n.next + 4 && !this.hidden && !this.safe && sees(n, a)
      // He sets off, and can be lost, only once you have caught sight of him.
      if (d < 22) this.tailMet = true
      if (!this.tailMet) {
        n.next = this.time + 1.5
        return
      }
      const gone = d > 27
      this.tailWarn = clamp(this.tailWarn + dt * (seen ? 0.55 / (1 + this.slips * 0.4) : gone ? 0.16 : -0.35), 0, 1)
      if (this.tailWarn >= 1) {
        this.slips++
        return this.lose('lost')
      }
      if (!n.path.length && d < 24) {
        n.post = { x: n.x, z: n.z }
        this.advance()
      }
    }
  }

  private follow(w: Walker & { path: Point[] }, speed: number, dt: number) {
    w.speed = 0
    let left = speed * dt
    while (left > 1e-6 && w.path.length) {
      const q = w.path[0],
        dx = q.x - w.x,
        dz = q.z - w.z,
        d = Math.hypot(dx, dz)
      if (d < 0.02) {
        w.path.shift()
        continue
      }
      const want = Math.atan2(dx, dz) - w.yaw
      const turn = Math.atan2(Math.sin(want), Math.cos(want))
      w.yaw += clamp(turn, -8 * dt, 8 * dt)
      const go = Math.min(left, d)
      w.x += (dx / d) * go
      w.z += (dz / d) * go
      left -= go
      w.speed = speed
    }
  }
  private moveNpc(n: Npc, dt: number) {
    const s = this.step
    if (s.t === 'tail' && s.who === n.who) {
      if (this.time >= n.next) this.follow(n, 2.15, dt)
      return
    }
    n.speed = 0
    if (!n.follow) {
      // Pushed aside, and back again when there is room.
      const q = n.post ? distance(n, n.post) : 0
      if (q > 0.04 && distance(n.post!, this.player) > 1.05) {
        n.path = [n.post!]
        this.follow(n, Math.min(1.1, q * 4), dt)
      }
      return
    }
    const d = distance(n, this.player)
    if (d < 1.9) {
      n.path = []
      return
    }
    if (this.time >= n.next || !n.path.length) {
      n.next = this.time + 0.45
      n.path = route(n, this.player) ?? []
    }
    if (d > 30) {
      const q = this.beside(this.player)
      Object.assign(n, q)
    }
    this.follow(n, d > 6 ? 5 : 3.1, dt)
  }

  /** Nobody is a ghost: whoever comes too close is pushed aside, a little to one side, so two can pass each other. */
  private apart(dt: number) {
    const a = this.player,
      all: (Npc | Guard)[] = [...this.npcs, ...this.guards, ...(this.indoors?.id === 'lab' ? this.chemists : [])]
    // The one you shadow has an errand, and nobody stands in his way.
    const errand = this.step.t === 'tail' ? this.step.who : null
    const push = (b: Point, from: Point, gap: number, share: number, r: number) => {
      const dx = b.x - from.x,
        dz = b.z - from.z,
        d = Math.hypot(dx, dz)
      if (d >= gap) return
      const [ux, uz] = d > 0.01 ? [dx / d, dz / d] : [1, 0],
        go = Math.min(gap - d, 6 * dt) * share
      move(b, (ux - uz * 0.45) * go, (uz + ux * 0.45) * go, nearby(b), r)
    }
    all.forEach((b, i) => {
      if (Math.abs(b.x - a.x) + Math.abs(b.z - a.z) > 40) return
      if ('who' in b && b.who === errand) return
      // Those who stand still keep their place. Those on the move give way.
      const free = 'state' in b || b.follow || b.speed > 0
      for (let j = i + 1; j < all.length; j++) {
        const c = all[j],
          loose = 'state' in c || c.follow || c.speed > 0
        if ((!free && !loose) || ('who' in c && c.who === errand)) continue
        const spot = { x: b.x, z: b.z }
        if (free) push(b, c, bodyGap, loose ? 0.5 : 1, 0.24)
        if (loose) push(c, spot, bodyGap, free ? 0.5 : 1, 0.24)
      }
      if (this.hidden) return
      const spot = { x: b.x, z: b.z }
      push(b, a, bodyGap + 0.1, free ? 0.7 : 0.5, 0.24)
      push(a, spot, bodyGap + 0.1, free ? 0.3 : 0.5, 0.27)
      // With a wall behind them they cannot give way, so you do.
      push(a, b, bodyGap, 1, 0.27)
    })
  }

  hear(g: Guard, a: Point, r: number) {
    if (g.state === 'chase' || this.safe || distance(g, a) > r) return
    if (g.state === 'patrol') this.cryOut(g, cry.hear)
    this.setGuard(g, 'suspect', a)
  }
  private cryOut(g: Guard, lines: string[]) {
    const line = lines[Math.floor(this.random() * lines.length)]
    this.bark(line, g.boss ? 'boss' : 'guard', g)
  }
  // One whistle, and he comes running from wherever he was.
  private summon(a: Point) {
    const g = this.guards.find((g) => g.boss)
    if (!g) return
    if (g.state !== 'chase') {
      this.setGuard(g, 'chase', a)
      this.cue('spot', g)
    }
    g.goal = this.curb(g, a)
    // He gives up when nobody has seen you for a while.
    g.called = true
    g.lost = -3
  }
  /** The street belongs to the patrol, the house does not. Where they wait for whoever went inside. */
  private curb(g: Guard, goal: Point): Point {
    if (g.post) return goal
    const p = placeAt(goal) ?? (this.indoors && distance(goal, this.indoors.door) < 3.6 ? this.indoors : null)
    if (!p || p.yard) return goal
    const dx = Math.sign(Math.round(p.door.x - p.inside.x)),
      dz = Math.sign(Math.round(p.door.z - p.inside.z))
    for (const out of [4.4, 3.6, 5.4])
      for (const side of [(g.id % 3) - 1, 0, 1, -1]) {
        const q = { x: p.door.x + dx * out + dz * side * 1.7, z: p.door.z + dz * out + dx * side * 1.7 }
        if (!placeAt(q) && !blocked(q, 0.4, nearby(q))) return q
      }
    return { x: p.door.x + dx * 3, z: p.door.z + dz * 3 }
  }
  private setGuard(g: Guard, state: GuardState, to: Point) {
    const goal = this.curb(g, to)
    g.state = state
    g.age = 0
    g.contact = 0
    g.goal = { x: goal.x, z: goal.z }
    g.path = route(g, goal) ?? []
    g.next = this.time + 0.5
    if (state === 'chase') g.lost = 0
  }
  private visible(g: Guard) {
    const a = this.player
    if (this.hidden || this.safe) return false
    // Guards of a building stay in it. Street patrols do not look into rooms.
    if ((g.post?.id ?? null) !== (this.indoors?.guarded ? this.indoors.id : null) && !(g.post && distance(g, a) < 6)) return false
    const range = (g.boss ? (this.env.boss ? 15 : 12) : g.post ? 8.5 : 12) * (this.env.dark ? 0.72 : 1) * (this.env.storm ? 0.62 : 1) * (1 - 0.3 * this.mercy)
    const d = distance(g, a)
    if (d > range) return false
    const dot = ((a.x - g.x) * Math.sin(g.yaw) + (a.z - g.z) * Math.cos(g.yaw)) / (d || 1)
    return (dot > (g.state === 'chase' ? 0.1 : 0.5) || d < 1.1) && sees(g, a)
  }
  private think(g: Guard, dt: number) {
    const a = this.player
    g.age += dt
    const seen = this.visible(g),
      d = distance(g, a)
    if (g.state !== 'chase') {
      const speed = (d < 4 ? 2.1 : d < 8 ? 0.95 : 0.55) * (this.sprinting ? 1.25 : 1)
      g.alarm = clamp(g.alarm + dt * (seen ? speed : -0.35), 0, 1)
      if (seen && g.alarm > 0.35 && g.state === 'patrol') this.setGuard(g, 'suspect', a)
      if (g.alarm >= 1 && this.guards.some((q) => q.boss) && !g.boss && !g.post) {
        // A patrolman keeps his eyes on you, and his whistle in his mouth.
        if (g.state !== 'suspect') this.setGuard(g, 'suspect', a)
        g.goal = { x: a.x, z: a.z }
        if (this.time >= g.next) {
          g.next = this.time + 0.8
          g.age = 0
          g.path = route(g, a) ?? []
          if (!this.chased) this.cryOut(g, cry.call)
          this.summon(a)
        }
      } else if (g.alarm >= 1) {
        this.setGuard(g, 'chase', a)
        this.cue('spot', g)
        this.cryOut(g, g.boss ? cry.boss : cry.chase)
      }
    }
    // Nobody lurks on the doorstep of the house you went into.
    const den = this.indoors
    if (den && !den.yard && !g.post && g.state !== 'patrol' && distance(g, den.door) < 3.2 && distance(g.path.at(-1) ?? g, den.door) < 3.2) this.setGuard(g, 'search', den.door)
    switch (g.state) {
      case 'chase': {
        if (seen) g.called = false
        g.lost = seen ? 0 : g.lost + dt
        if (g.lost > (g.boss && this.env.boss ? 5 : 3.6) || (this.safe && g.lost > 0.6)) {
          this.setGuard(g, 'search', g.goal)
          g.alarm = 0.3
          break
        }
        // Whoever was seen ducking behind a corner is followed a little further.
        if (!g.called && g.lost < 1.2 && !this.safe) g.goal = { x: a.x, z: a.z }
        if (this.time >= g.next) {
          g.goal = this.curb(g, g.goal)
          g.next = this.time + 0.35 + 0.1 * (g.id % 3)
          g.path = route(g, g.goal) ?? []
        }
        this.follow(g, (g.boss ? (this.env.boss ? 4.35 : 3.95) : 3.95) * (1 - 0.1 * this.mercy), dt)
        g.contact = d < catchReach && seen ? g.contact + dt : 0
        if (g.contact > 0.16) this.lose('caught')
        break
      }
      case 'suspect':
        this.follow(g, 2.1, dt)
        g.contact = seen && g.alarm >= 1 && d < catchReach ? g.contact + dt : 0
        if (g.contact > 0.45) return this.lose('caught')
        if (seen && g.alarm < 1) {
          g.speed = 0
          g.yaw = Math.atan2(a.x - g.x, a.z - g.z)
        }
        if (!g.path.length || g.age > 9) this.setGuard(g, 'search', g)
        break
      case 'search':
        this.follow(g, 2, dt)
        if (!g.path.length) g.yaw += Math.sin(g.age * 1.7) * dt * 1.6
        if (g.age > 6.5) {
          g.alarm = 0
          this.patrol(g)
        }
        break
      case 'patrol':
        this.follow(g, 1.35, dt)
        if (!g.path.length) {
          g.yaw += Math.sin(g.age * 1.3) * dt
          if (g.age > 2.4) this.patrol(g)
        } else g.age = 0
    }
    if (g.speed) {
      g.foot += g.speed * dt
      if (g.foot > 0.95) {
        g.foot = 0
        if (d < 16) this.cue('boot', g)
      }
    }
  }
  private patrol(g: Guard) {
    let pool: Point[]
    if (g.post) pool = [...g.post.spots, g.post.station]
    else {
      // Beats drift towards the story, but leave its doorstep clear.
      const mid = this.goal ?? this.player
      pool = corners.filter((c) => {
        const d = distance(c, mid)
        return d > 5 && d < 46 && distance(c, g) > 6 && (!this.indoors || distance(c, this.indoors.door) > 8) && (d > 11 || this.random() > 0.6)
      })
    }
    this.setGuard(g, 'patrol', pool[Math.floor(this.random() * pool.length)] ?? g)
  }
  // Length of the way to the current goal, for the HUD and for pacing tests.
  get goalDistance() {
    return this.goalPath.length ? pathLength(this.player, this.goalPath) : 0
  }
}
export const cry = {
  hear: ['کی اون‌جاست؟', 'صدای پا اومد!', 'یکی داره می‌دوئه…'],
  chase: ['وایسا! کاپشنت کو؟', 'بگیرینش! خیلی گرمه!', 'ایست! دمای بدنت غیرمجازه!', 'بیا این کاپشن رو بپوش!'],
  call: ['آقای پزشکیان! این‌جاست!', 'دکتر! این یکی کاپشن نداره!', 'سوت! بدو بیا این‌طرف!'],
  boss: ['وایسا عزیز من! فقط دو درجه!', 'بیا این کاپشن رو بپوش، من خودم هم پوشیدم!', 'پیدات کردم! زیپت رو ببند!', 'این‌بار از دستم در نمی‌ری!', 'کاپشنت آماده‌ست!'],
}
// Overheard behind the red door. It is rock candy, and it is blue with cold.
export const kitchen = [
  'walter|جسی. به شیمی احترام بذار.',
  'jesse|رئیس، این‌جا منفی ده درجه‌ست! نمی‌شه بخاری رو روشن کنیم؟',
  'walter|نه. دو درجه کمتر. داره نگاهمون می‌کنه.',
  'jesse|آره! علم!',
  'walter|این نبات آبیه، جسی. نود و نه ممیز یک درصد خالص.',
  'jesse|آبیه چون یخ زده، داداش!',
  'walter|ما توی کار بخاری نیستیم. ما توی کار گرماییم.',
  'jesse|آقای وایت! رئیس‌جمهور بیرونه، داره کاپشن پخش می‌کنه!',
  'walter|یه مگس این‌جاست. تا پیداش نکنم هیچ‌کس بیرون نمی‌ره.',
  'jesse|بازم مگس؟ وسط دی‌ماه؟',
  'walter|من سردم نیست، جسی. من خودِ سرمام.',
  'jesse|باشه بابا. حداقل بذار چایی بذارم.',
  'walter|اسمم رو بگو.',
  'jesse|…آقای کاپشن‌برگ؟',
]
export const homes: Partial<Record<Who, PlaceId>> = {
  golly: 'nane',
  rahmat: 'bakery',
  shirin: 'pharmacy',
  kami: 'radio',
  javad: 'workshop',
  mina: 'school',
  taghi: 'teahouse',
  doc: 'clinic',
  baghban: 'greenhouse',
  hamami: 'bath',
}
