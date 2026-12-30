import { Inspector } from './encounter.ts'
import { clear, clearance } from './navigation.ts'
export type { InspectorState } from './encounter.ts'
export type Point = { x: number; z: number }
export type Box = { x: number; z: number; w: number; d: number }
export const rect = (x: number, z: number, w: number, d: number): Box => ({ x, z, w, d })
export const p = (x: number, z: number): Point => ({ x, z })
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))
export const walls = [
  rect(-5, 0, 0.2, 8),
  rect(10, 0, 0.2, 8),
  rect(2.5, 4, 15.2, 0.2),
  rect(-1.85, -4, 6.3, 0.2),
  rect(6.4, -4, 7.2, 0.2),
  rect(3, -3.3, 0.2, 1.4),
  rect(3, 0.3, 0.2, 2.4),
  rect(3, 3.55, 0.2, 0.9),
  rect(5.5, -3.3, 0.2, 1.4),
  rect(5.5, 0.3, 0.2, 2.4),
  rect(5.5, 3.55, 0.2, 0.9),
  rect(6.35, 0.3, 1.7, 0.2),
  rect(9.35, 0.3, 1.3, 0.2),
  rect(-5, -7, 0.2, 6),
  rect(3, -7, 0.2, 6),
  rect(-1, -10, 8, 0.2),
]
export const furniture = [
  rect(-3.42, -3.55, 1.42, 0.65),
  rect(-4.42, 0.62, 0.97, 3.35),
  rect(-2.3, 0.72, 1.28, 1.96),
  rect(-3.84, 3.47, 1.64, 0.8),
  rect(-0.89, 3.58, 2.5, 0.64),
  rect(2.56, 0.3, 0.65, 2.04),
  rect(7.86, -3.58, 4.35, 0.67),
  rect(9.5, -1.62, 0.82, 3.75),
  rect(6.15, -3.51, 0.94, 0.9),
  rect(9, 2.2, 1.75, 2.94),
  rect(6.53, 3.5, 1.6, 0.8),
  rect(-0.11, -3.53, 0.59, 0.56),
  rect(-1.38, -7.2, 3.2, 1.7),
  rect(-4.25, -5.15, 0.88, 0.92),
  rect(2.37, -9.24, 0.8, 0.88),
]
// Shared footprints keep surface sounds in step with the rendered floor.
export const rugs = [
  [-1.126, 0.084, 4.39, 5.965],
  [4.256, 0, 1.802, 6.91],
  [7.043, 2.261, 1.694, 2.428],
] as const
export const kitchenTile = rect(7.765, -1.833, 4.506, 4.072)
export function floorAt({ x, z }: Point) {
  if (z < -4) return 'snow'
  if (rugs.some(([cx, cz, w, d]) => Math.abs(cx - x) <= w / 2 && Math.abs(cz - z) <= d / 2)) return 'carpet'
  const t = kitchenTile
  return Math.abs(t.x - x) <= t.w / 2 && Math.abs(t.z - z) <= t.d / 2 ? 'tile' : 'wood'
}
export const doors = [rect(2.05, -4, 1.5, 0.15), rect(7.95, 0.3, 1.5, 0.15), rect(5.5, 2.3, 0.16, 1.6)]
export const items = {
  heater: p(-3.42, -3.19),
  tea: p(-2.21, 0.2),
  closet: p(-3.84, 3.04),
  coat: p(0.02, 3.17),
  cup: p(9, -1.12),
  coat2: p(8.1, 2.38),
  closet2: p(6.53, 3.06),
  exit: doors[0],
  inner: doors[1],
  bedroom: doors[2],
  gate: p(-3.67, -9.84),
}
// Coordinates follow the actual upper surfaces in house.ts and hearth.ts.
// The key extends 0.245 m below its centre. Leave room for its small idle bob.
function keySpot(id: string, x: number, surface: number, z: number, yaw = 0) {
  return { id, x, y: surface + 0.33, z, yaw } as const
}
export const keySpots = [
  keySpot('sink', 8.25, 0.9345, -3.4),
  keySpot('jars', 9.42, 0.9345, -1.81, -Math.PI / 2),
  keySpot('bed', 8.47, 0.759, 1.18, -Math.PI / 2),
  keySpot('sofa', -4.19, 0.5815, 0.62, Math.PI / 2),
  keySpot('teaTable', -1.84, 0.5275, 0.94, Math.PI / 2),
  keySpot('sideboard', -1.04, 0.9345, 3.43, Math.PI),
  keySpot('console', 2.4, 0.9345, 0.29, -Math.PI / 2),
  keySpot('window', -0.785, 0.789, -3.825),
] as const
type KeySpot = ReturnType<typeof keySpot>

// Keep only the last choice across rounds. Draw once from the remaining
// locations, skipping that index without rejection sampling or retry limits.
export function createKeyPicker(seed = crypto.getRandomValues(new Uint32Array(1))[0], lastId?: string) {
  let previous = keySpots.findIndex((spot) => spot.id === lastId)
  return () => {
    // Mulberry32 gives repeatable games for a QA seed, separate from art and audio.
    seed = (seed + 0x6d2b79f5) >>> 0
    let n = Math.imul(seed ^ (seed >>> 15), seed | 1)
    n ^= n + Math.imul(n ^ (n >>> 7), n | 61)
    const random = ((n ^ (n >>> 14)) >>> 0) / 4294967296
    const skip = previous >= 0 && keySpots.length > 1
    let index = Math.floor(random * (keySpots.length - Number(skip)))
    if (skip && index >= previous) index++
    previous = index
    return keySpots[index]
  }
}

const sessionKey = createKeyPicker()
export type Item = keyof typeof items | 'key'
const interactionTargets: Item[] = [...(Object.keys(items) as (keyof typeof items)[]), 'key']
export const prompts: Record<Item, string> = {
  heater: 'روشن کردن بخاری',
  tea: 'نوشیدن چای',
  cup: 'نوشیدن چای',
  closet: 'پنهان شدن',
  closet2: 'پنهان شدن',
  coat: 'پوشیدن کاپشن',
  coat2: 'پوشیدن کاپشن',
  key: 'برداشتن کلید حیاط',
  inner: 'باز کردن در',
  bedroom: 'باز کردن در',
  exit: 'باز کردن در حیاط',
  gate: 'فرار از خانه',
}
export type Cue =
  | 'ignite'
  | 'knock'
  | 'objective'
  | 'off'
  | 'door'
  | 'lock'
  | 'tea'
  | 'wear'
  | 'hide'
  | 'key'
  | 'step'
  | 'boot'
  | 'chase'
  | 'caught'
  | 'cold'
  | 'win'
  | 'zip'
export type Input = { x: number; z: number; sprint: boolean }
// Match the curtain folds, sill and projecting trim without changing the house meshes.
const trim = [rect(-2.06, -3.57, 0.92, 0.22), rect(0.68, -3.57, 0.92, 0.22), rect(-0.69, -3.86, 3.2, 0.22)]
for (const side of [-1, 1]) {
  for (const x of [3, 5.5]) {
    trim.push(rect(x, -1.75 + side * 0.883, 0.284, 0.134), rect(x, 2.3 + side * 0.833, 0.284, 0.134))
  }
  for (const door of doors.slice(0, 2)) trim.push(rect(door.x + side * 0.783, door.z, 0.134, 0.284))
}
const base = [...walls, ...furniture, ...trim]
const passable = 0.985
// The trailing edge of an open slider still protrudes slightly from the jamb.
const pockets = doors.map((b, i) =>
  i === 2
    ? rect(b.x, b.z + (b.d - 0.045) * passable, b.w, b.d)
    : rect(b.x - (b.w - 0.045) * passable, b.z, b.w, b.d),
)
export function blocked(a: Point, r: number, blocks: Box[]) {
  for (const b of blocks) {
    const dx = Math.abs(a.x - b.x) - b.w / 2,
      dz = Math.abs(a.z - b.z) - b.d / 2
    if (dx >= r || dz >= r) continue
    if (dx <= 0 || dz <= 0 || dx * dx + dz * dz < r * r) return true
  }
  return false
}
// Clamp each axis at circle/rectangle contact and keep the tangential motion.
// Small substeps prevent tunnelling past thin panels and rounded corners.
function slide(a: Point, delta: number, blocks: Box[], r: number, horizontal: boolean) {
  if (!delta) return
  const key = horizontal ? 'x' : 'z'
  const other = horizontal ? 'z' : 'x'
  const sign = Math.sign(delta)
  let travel = Math.abs(delta)
  for (const b of blocks) {
    const gap = Math.max(0, Math.abs(a[other] - b[other]) - (horizontal ? b.d : b.w) / 2)
    if (gap >= r - 1e-8) continue
    const along = (b[key] - a[key]) * sign
    if (along <= 0) continue
    const max = along - (horizontal ? b.w : b.d) / 2 - Math.sqrt(r * r - gap * gap)
    travel = Math.min(travel, Math.max(0, max))
  }
  a[key] += sign * travel
}
export function move(a: Point, dx: number, dz: number, blocks: Box[], r = 0.26) {
  const count = Math.ceil(Math.hypot(dx, dz) / 0.075)
  for (let i = 0; i < count; i++) {
    slide(a, dx / count, blocks, r, true)
    slide(a, dz / count, blocks, r, false)
  }
}
// The alley has its own collision set. No room trigger, navigation or
// temperature update runs on this side of the gate.
export const vigil = p(1.36, -16.18)
export const lampPost = p(0.37, -17.22)
const alleyBlocks = [
  rect(0, -10, 14, 0.52),
  rect(0, -18.1, 14, 0.48),
  rect(-6.4, -14, 0.74, 8.4),
  rect(6.4, -14, 0.74, 8.4),
  rect(vigil.x, vigil.z + 0.1, 0.77, 0.85),
  rect(lampPost.x, lampPost.z, 0.22, 0.22),
  rect(-2.36, -14.15, 1.46, 0.81),
  rect(-3.23, -13.41, 0.33, 0.21),
  rect(-1.29, -14.03, 0.17, 0.16),
  rect(-5.73, -16.06, 0.68, 1.48),
  rect(5.82, -12.2, 0.78, 1.67),
]
export type State = 'epilogue' | 'menu' | 'playing' | 'paused' | 'caught' | 'lost' | 'cold' | 'win'
/** Seconds that it takes to open the gate and walk out of the yard. */
export const leaving = 2.9
export class Game {
  state: State = 'menu'
  player = { x: -2.93, z: -1.64, yaw: 0.29, pitch: -0.39 }
  private escaped = false
  epilogueTime = 0
  noticed = false
  closing = 0
  gatePose: typeof this.player | null = null
  get outsideStory() {
    return this.escaped
  }
  get inControl() {
    return this.state === 'playing' || this.state === 'epilogue'
  }
  get canEnd() {
    return this.state === 'epilogue' && this.epilogueTime >= 30 && !this.closing
  }
  private startAlley() {
    this.state = 'epilogue'
    this.closing = this.epilogueTime = this.step = this.talkTime = this.hintTime = 0
    this.sprinting = this.noticed = false
    this.dialogue = ''
    Object.assign(this.player, { x: 0, z: -10.94, yaw: 0, pitch: -0.083 })
  }
  revisit() {
    if (this.state !== 'win' || !this.escaped) return
    this.gatePose = null
    this.startAlley()
  }
  private walkAlley(dt: number, input: Input) {
    this.epilogueTime += dt
    if (this.epilogueTime >= 89 && !this.closing) this.closing = dt
    if (this.closing) {
      this.closing = Math.min(1, this.closing + dt)
      if (this.closing >= 1) this.state = 'win'
      return
    }
    if (this.gatePose && this.epilogueTime < leaving) return
    const a = this.player,
      x = a.x,
      z = a.z
    const c = Math.cos(a.yaw),
      s = Math.sin(a.yaw)
    const speed = (1.33 * dt) / Math.max(1, Math.hypot(input.x, input.z))
    move(a, (input.x * c + input.z * s) * speed, (input.z * c - input.x * s) * speed, alleyBlocks, 0.29)
    this.step += Math.hypot(a.x - x, a.z - z)
    if (this.step >= 0.635) {
      this.step -= 0.635
      this.cue('step')
    }
    const dx = a.x - vigil.x,
      dz = a.z - vigil.z
    const d = Math.hypot(dx, dz)
    if (
      !this.noticed &&
      this.epilogueTime > 2 &&
      d < 3.9 &&
      dx * s + dz * c > 0.8 * d &&
      Math.abs(a.pitch + Math.atan2(0.33, d)) < 0.54
    )
      this.noticed = true
  }
  readonly inspector = new Inspector(this)
  get enemy() {
    return this.inspector.body
  }
  get mode() {
    return this.inspector.mode
  }
  get entering() {
    return this.mode === 'ENTERING'
  }
  get graceRemaining() {
    return this.inspector.grace
  }
  get target() {
    return this.inspector.target
  }
  get lastKnown() {
    return this.inspector.lastKnown
  }
  get lastSeen() {
    return this.inspector.lastSeen
  }
  get heated() {
    return this.escaped || this.mode !== 'DORMANT'
  }
  get inspectorPresent() {
    return !this.escaped && this.heated && this.mode !== 'ALERTED'
  }
  time = 0
  temp = 34.4
  stamina = 100
  fatigue = false
  sprinting = false
  taken = new Set<Item>()
  open = [false, false, true]
  heater = false
  lastDoor = { index: 0, opening: false }
  soundDoor(index: number, opening: boolean) {
    this.lastDoor = { index, opening }
    this.cue('door')
  }
  doorTravel = this.open.map(Number)
  private panels = doors.map((b) => ({ ...b }))
  private solids = [...base, ...this.panels]
  private advanceDoors(dt: number) {
    for (const [i, b] of doors.entries()) {
      const target = Number(this.open[i] || (i === 0 && this.entering))
      const wasOpen = this.doorTravel[i] >= passable
      const remaining = target - this.doorTravel[i]
      this.doorTravel[i] =
        Math.abs(remaining) < 0.001 ? target : this.doorTravel[i] + remaining * Math.min(1, dt * 11)
      // Reserve the entire closing doorway immediately. The inspector's
      // entrance animation also leaves the exit locked until the key is used.
      const panel = this.panels[i],
        slide = this.open[i] ? this.doorTravel[i] : 0
      if (i === 2) panel.z = b.z + slide * (b.d - 0.045)
      else panel.x = b.x - slide * (b.w - 0.045)
      if (this.open[i] && !wasOpen && this.doorTravel[i] >= passable) this.rebuild()
    }
  }
  hidden: 'closet' | 'closet2' | null = null
  keySpot: KeySpot | null = null
  hint = ''
  hintTime = 0
  dialogue = ''
  talkTime = 0
  catchTime = 0
  blocks: Box[] = []
  sight: Box[] = []
  private step = 0
  constructor(
    public cue: (sound: Cue) => void,
    private pickKey: () => KeySpot = sessionKey,
  ) {
    this.advanceDoors(0)
    this.rebuild()
  }
  rebuild() {
    // Reserve closing doors immediately. Only plan through an opening
    // once the sliding slab is behind the trim.
    const shut = doors.filter((_, i) => !this.open[i] || this.doorTravel[i] < passable)
    this.blocks = [...base, ...pockets, ...shut]
    this.sight = [...walls, ...pockets, ...shut, furniture[3], furniture[8], furniture[10]]
    this.inspector.doorsChanged()
  }
  get coats() {
    return +this.taken.has('coat') + +this.taken.has('coat2')
  }
  get key() {
    return this.taken.has('key')
  }
  // A selected spot stays fixed for the round, even when the heater goes cold.
  get keyAvailable() {
    return this.heated && this.keySpot !== null && !this.key
  }
  get canOpenExit() {
    return this.heated && this.keySpot !== null && this.key
  }
  get canEscape() {
    return this.canOpenExit && this.open[0]
  }
  get objective() {
    if (this.escaped) return ''
    if (!this.heated) return 'برای گرم شدن بخاری را روشن کن'
    if (this.canEscape) return 'از درِ انتهای حیاط فرار کن'
    if (this.key) return 'درِ حیاط را در پذیرایی باز کن'
    if (this.mode === 'ALERTED') return 'کلید خروج یه جایی توی خونه‌ست. پیداش کن قبل از اینکه بازرس بگیرتت!'
    return 'کلید خروج را در خانه پیدا کن'
  }
  get near() {
    if (this.escaped) return null
    if (this.hidden) return this.hidden
    let best: Item | null = null,
      min = Infinity
    for (const name of interactionTargets) {
      if (name === 'key' && !this.keyAvailable) continue
      if (this.taken.has(name) || (name === 'exit' && this.open[0])) continue
      const a = name === 'key' ? this.keySpot : items[name]
      if (!a) continue
      const d = distance(a, this.player)
      const dot =
        (-(a.x - this.player.x) * Math.sin(this.player.yaw) -
          (a.z - this.player.z) * Math.cos(this.player.yaw)) /
        (d || 1)
      if (
        d > (name === 'gate' ? 1.65 : 1.82) ||
        (dot < 0.665 && d > 0.37) ||
        !clear(this.player, a, this.sight, 0, a)
      )
        continue
      const score = d - 2.1 * dot
      if (score < min) {
        min = score
        best = name
      }
    }
    return best
  }
  get prompt() {
    if (this.escaped) return this.canEnd ? 'پایان روایت' : ''
    const k = this.near
    if (!k) return ''
    if (this.hidden) return 'بیرون آمدن از کمد'
    if (k === 'heater' && this.heater) return 'خاموش کردن بخاری'
    if ((k === 'inner' && this.open[1]) || (k === 'bedroom' && this.open[2])) return 'بستن در'
    return prompts[k]
  }
  message(s: string) {
    this.hint = s
    this.hintTime = 2.2
  }
  say(s: string) {
    this.dialogue = s
    this.talkTime = 2.65
  }
  interact() {
    if (this.canEnd) {
      this.closing = 0.001
      return
    }
    if (this.state !== 'playing') return
    if (this.hidden) {
      this.hidden = null
      this.cue('hide')
      return
    }
    const k = this.near
    if (!k) {
      this.message('به وسیله نزدیک‌تر شو و به آن نگاه کن')
      return
    }
    this.hintTime = 0
    if (k === 'heater') {
      this.heater = !this.heater
      if (this.heater) {
        this.cue('ignite')
        // This is the only transition out of dormancy. Switching the fire off
        // changes warmth only, so subsequent ignitions cannot reset the grace.
        if (this.mode === 'DORMANT') {
          this.keySpot = this.pickKey()
        }
        this.inspector.ignite()
      } else this.cue('off')
    } else if (k === 'closet' || k === 'closet2') {
      this.hidden = k
      this.cue('hide')
      this.inspector.hide()
    } else if (k === 'gate') {
      if (!this.canEscape) {
        this.message(this.objective)
        this.cue('lock')
        return
      }
      this.escaped = true
      this.gatePose = { ...this.player }
      this.inspector.retire()
      this.startAlley()
      this.cue('win')
    } else if (k === 'exit' || k === 'inner' || k === 'bedroom') {
      const i = k === 'exit' ? 0 : k === 'inner' ? 1 : 2
      if (k === 'exit' && !this.canOpenExit) {
        this.message(this.heated ? 'اول کلید خروج را در خانه پیدا کن' : 'اول بخاری را روشن کن')
        this.cue('lock')
        return
      }
      if (
        this.open[i] &&
        (blocked(this.player, 0.32, [doors[i]]) ||
          !clear(this.enemy, this.enemy, [doors[i]], clearance + 0.01))
      ) {
        this.message('از چارچوب فاصله بگیر')
        return
      }
      this.open[i] = !this.open[i]
      this.rebuild()
      this.soundDoor(i, this.open[i])
      // A sliding door is audible from either side. Give away its position
      // on the listener's side, never the player's location behind a panel.
      const door = doors[i]
      const side = i === 2 ? 'x' : 'z'
      const handle = { x: door.x, z: door.z }
      handle[side] += this.enemy[side] < door[side] ? -0.54 : 0.54
      this.inspector.hear(handle, 6)
    } else {
      if (k === 'key' && !this.keyAvailable) return
      this.taken.add(k)
      if (k === 'tea' || k === 'cup') {
        this.temp = Math.min(37, this.temp + 1.5)
        this.cue('tea')
        this.message('چای داغ  +۱٫۵°')
        this.inspector.speak('چایی بخور گرم میشی!')
      } else if (k === 'key') {
        this.cue('key')
        this.message('کلید حیاط را برداشتی')
        this.inspector.hear(this.player, 4.2)
      } else {
        this.cue('wear')
        this.message('کاپشن پوشیدی، دیرتر سرد می‌شی')
        this.temp = Math.min(37, this.temp + 0.55)
      }
    }
  }
  tick(dt: number, input: Input) {
    if (this.state === 'epilogue') return this.walkAlley(dt, input)
    if (this.state === 'caught') {
      const last = this.catchTime
      this.catchTime += dt
      if (last < 1.37 && this.catchTime >= 1.37) this.cue('zip')
      if (this.catchTime >= 2.15) this.state = 'lost'
      return
    }
    if (this.state !== 'playing') return
    this.time += dt
    this.hintTime -= dt
    this.talkTime -= dt
    this.advanceDoors(dt)
    const a = this.player
    const len = Math.hypot(input.x, input.z)
    this.sprinting = !this.hidden && input.sprint && len > 0.15 && !this.fatigue
    this.stamina = clamp(this.stamina + dt * (this.sprinting ? -18 : 16), 0, 100)
    if (!this.stamina) this.fatigue = true
    if (this.stamina >= 28) this.fatigue = false
    const speed = (this.hidden ? 0 : this.sprinting ? 4.65 : 2.33) / Math.max(1, len)
    const c = Math.cos(a.yaw),
      s = Math.sin(a.yaw),
      ox = a.x,
      oz = a.z
    move(a, (input.x * c + input.z * s) * speed * dt, (input.z * c - input.x * s) * speed * dt, this.solids)
    const moved = Math.hypot(a.x - ox, a.z - oz)
    this.step += moved
    const footfall = this.step >= 0.72
    if (footfall) {
      this.step -= 0.72
      this.cue('step')
    }
    const warmth = this.heater ? clamp((3 - distance(a, items.heater)) * 0.37, 0, 0.65) : 0
    this.temp = Math.min(37, this.temp + dt * (warmth - (a.z < -4 ? 0.17 : 0.06) * 0.63 ** this.coats))
    if (this.temp <= 32) {
      this.state = 'cold'
      this.cue('cold')
      return
    }
    this.inspector.update(dt, this.sprinting && footfall)
  }
}
