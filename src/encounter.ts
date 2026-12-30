import type { Game, Point } from './sim.ts'
import { Navigation, clear, type Route } from './navigation.ts'

export type InspectorState =
  | 'DORMANT'
  | 'ALERTED'
  | 'ENTERING'
  | 'PATROLLING'
  | 'INVESTIGATING'
  | 'CHASING'
  | 'SEARCHING'
  | 'RECOVERING'

const pace = { enter: 1.94, patrol: 1.16, check: 1.94, search: 1.45, run: 2.67 }
const sightRange = 9.5,
  acquireTime = 0.23,
  forgetTime = 0.6,
  reach = 0.83,
  contactTime = 0.24
const searchDuration = 12.5,
  breath = 1.35,
  chaseDuration = 6.4
const doorLanding = { x: 2.05, z: -3.04 },
  heaterApproach = { x: -3.25, z: -2.36 }
const stations = [
  { x: 7.24, z: -1.9, room: 'kitchen' },
  { x: 4.19, z: 1.04, room: 'hall' },
  { x: 6.93, z: 1.84, room: 'bedroom' },
  { x: 0.91, z: 2.17, room: 'lounge' },
  { x: -3.42, z: 2.26, room: 'lounge' },
  { x: -1.24, z: -1.78, room: 'lounge' },
  { x: 4.23, z: -1.84, room: 'hall' },
  { x: 1.46, z: -6.07, room: 'yard' },
]
function room(a: Point) {
  return a.z < -4 ? 'yard' : a.x < 3 ? 'lounge' : a.x < 5.5 ? 'hall' : a.z < 0.3 ? 'kitchen' : 'bedroom'
}
const copy = (a: Point) => ({ x: a.x, z: a.z })
const gap = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
const ignition = 'باز بخاری رو روشن کردی؟',
  chase = 'کجا فرار می‌کنی؟',
  caught = 'خودم برات کاپشن آوردم!',
  colder = 'فقط دو درجه کمتر!'

// Each Game owns one encounter. Only ignition can leave DORMANT. Doors, noise
// and player inventory are observations, never independent activation flags.
export class Inspector {
  private game: Game
  private state: InspectorState = 'DORMANT'
  get mode() {
    return this.state
  }
  readonly body = { x: doorLanding.x, z: -5.45, yaw: 0, speed: 0 }
  target: Point = copy(doorLanding)
  lastKnown: Point | null = null
  lastSeen = 0
  grace = 0
  age = 0
  visible = false
  private awareness = 0
  private contact = 0
  private footTravel = 0
  private nextNoise = 0
  private nextSpeech = 0
  private previousLine = ''
  private nextChaseCue = 0
  private path: Route | null = null
  private index = 0
  private nextPlan = 0
  private graph: Navigation | null = null
  private patrolIndex = 0
  private checked = new Set<string>()
  private scanTime = 0
  private scanYaw = 0
  private recoveringFromChase = false

  constructor(game: Game) {
    this.game = game
  }
  get waypoint() {
    return this.path?.points[this.index] ?? null
  }
  private get nav() {
    return (this.graph ??= new Navigation(this.game.blocks))
  }
  doorsChanged() {
    this.graph = null
    this.path = null
    this.nextPlan = 0
  }
  speak(text: string) {
    const g = this.game
    if (
      this.state === 'DORMANT' ||
      (text !== caught && (this.nextSpeech > g.time || text === this.previousLine))
    )
      return
    this.previousLine = text
    this.nextSpeech = g.time + 4.4
    g.say(text)
  }
  retire() {
    this.transition('DORMANT')
    this.visible = false
    this.lastKnown = null
    this.body.speed = this.grace = 0
  }
  ignite() {
    if (this.game.state !== 'playing' || !this.game.heater || !this.game.keySpot) return
    if (this.state !== 'DORMANT') {
      this.hear(heaterApproach, 5.4)
      this.speak('باز مصرف رفت بالا!')
      return
    }
    this.transition('ALERTED')
    this.grace = 3
    this.game.cue('knock')
    this.game.cue('objective')
    this.speak(ignition)
  }

  private aim(goal: Point, path: Route | null = null) {
    this.target = copy(goal)
    this.path = path
    this.index = 0
    this.nextPlan = 0
    this.scanTime = 0
  }
  private transition(next: InspectorState) {
    const g = this.game
    this.recoveringFromChase = next === 'RECOVERING' && this.state === 'CHASING'
    this.state = next
    this.age = 0
    this.contact = 0
    this.awareness = 0
    this.lastSeen = 0
    this.aim(this.body)
    switch (next) {
      case 'ENTERING':
        this.aim(doorLanding)
        if (!g.open[0]) g.soundDoor(0, true)
        break
      case 'INVESTIGATING':
        this.aim(this.lastKnown ?? heaterApproach)
        break
      case 'CHASING':
        if (g.time >= this.nextChaseCue) {
          g.cue('chase')
          this.nextChaseCue = g.time + 2.2
        }
        this.speak(chase)
        break
      case 'SEARCHING':
        this.checked.clear()
        this.aim(this.lastKnown ?? this.body)
        this.checked.add(room(this.target))
        this.speak(colder)
        break
      case 'RECOVERING':
        this.scanYaw = this.body.yaw
        if (!this.recoveringFromChase) this.lastKnown = null
        this.speak(this.recoveringFromChase || this.previousLine === colder ? 'مگه کاپشن نداری؟' : colder)
        break
      case 'PATROLLING':
        this.lastKnown = null
        this.patrol()
        break
    }
  }

  // Sound loses range on its way around corners. A sealed room cannot leak a
  // position, and footsteps only provide snapshots of a moving player.
  hear(source: Point, radius: number) {
    const g = this.game
    if (
      !g.inspectorPresent ||
      g.entering ||
      g.hidden ||
      this.state === 'CHASING' ||
      this.state === 'RECOVERING'
    )
      return
    if (gap(this.body, source) > radius) return
    const route = this.nav.route(this.body, source)
    if (!route || route.length > radius) return
    this.lastKnown = copy(source)
    if (this.state !== 'INVESTIGATING') this.transition('INVESTIGATING')
    this.aim(source, route)
  }
  hide() {
    this.visible = false
    this.awareness = this.contact = 0
    if (this.state === 'CHASING') this.transition('SEARCHING')
  }
  private seesPlayer() {
    const a = this.game.player,
      e = this.body,
      d = gap(e, a)
    if (this.game.hidden || d > sightRange) return false
    const dot = ((a.x - e.x) * Math.sin(e.yaw) + (a.z - e.z) * Math.cos(e.yaw)) / (d || 1)
    // 112 degree normal cone, 136 during pursuit. Very close physical
    // contact can be noticed behind him, never through an obstacle.
    const minDot = this.state === 'CHASING' ? 0.375 : 0.559
    return (dot >= minDot || d < 0.54) && clear(e, a, this.game.sight)
  }
  private patrol() {
    for (let i = 0; i < stations.length; i++) {
      const station = stations[this.patrolIndex++ % stations.length]
      const path = this.nav.route(this.body, station)
      if (path && path.length > 0.55) {
        this.aim(station, path)
        return
      }
    }
    this.aim(this.body)
  }
  private searchNext() {
    if (this.checked.size >= 3) {
      this.transition('RECOVERING')
      return
    }
    let best: Route | null = null
    let choice: (typeof stations)[number] | undefined
    for (const station of stations) {
      if (this.checked.has(station.room)) continue
      const path = this.nav.route(this.body, station)
      if (path && (!best || path.length < best.length)) {
        best = path
        choice = station
      }
    }
    if (!choice) {
      this.transition('RECOVERING')
      return
    }
    this.checked.add(choice.room)
    this.aim(choice, best)
  }
  private turn(angle: number, dt: number, rate = 5.1) {
    const e = this.body,
      delta = angle - e.yaw
    const turn = Math.atan2(Math.sin(delta), Math.cos(delta))
    e.yaw += Math.max(-rate * dt, Math.min(rate * dt, turn))
    return turn
  }
  private scan(dt: number) {
    if (!this.scanTime) this.scanYaw = this.body.yaw
    this.scanTime += dt
    this.turn(this.scanYaw + 1.18 * Math.sin(this.scanTime * 3.1), dt, 2.25)
  }
  private walk(goal: Point, speed: number, dt: number) {
    const e = this.body,
      dx = goal.x - e.x,
      dz = goal.z - e.z,
      d = Math.hypot(dx, dz)
    if (d < 1e-6) return
    const angle = this.turn(Math.atan2(dx, dz), dt, this.state === 'CHASING' ? 7 : 5.1)
    // Turn the hips first at a tight corner. Never spend the remainder of
    // a step cutting across the next obstacle. Feed actual travel to the rig.
    const step = Math.min(d, dt * speed * Math.max(0, Math.min(1, Math.cos(angle) * 1.12)))
    e.x += (dx * step) / d
    e.z += (dz * step) / d
    e.speed = step / dt
    this.footTravel += step / (0.4 + 0.13 * e.speed)
    if (this.footTravel >= 1) {
      this.footTravel -= 1
      this.game.cue('boot')
    }
  }

  private follow(dt: number, speed: number) {
    const e = this.body
    // Static destinations retain their full route. Only a moving target or
    // a changed obstacle can require new links.
    if (!this.path || (this.game.time >= this.nextPlan && this.state === 'CHASING')) {
      this.path = this.nav.route(e, this.target)
      this.index = 0
      this.nextPlan = this.game.time + 0.14
    }
    if (!this.path) return 'blocked'
    const points = this.path.points
    while (this.index < points.length && gap(e, points[this.index]) < 0.00001) this.index++
    const way = points[this.index]
    if (!way) return 'arrived'
    this.walk(way, speed, dt)
    return 'moving'
  }

  private pursue(dt: number) {
    const g = this.game,
      e = this.body
    if (this.visible) {
      this.lastSeen = forgetTime
      this.lastKnown = copy(g.player)
      this.target = this.lastKnown
      const d = gap(e, g.player)
      const close = d <= reach && clear(e, g.player, g.blocks)
      this.contact = close ? this.contact + dt : 0
      if (this.contact >= contactTime) {
        g.state = 'caught'
        this.speak(caught)
        g.cue('caught')
        return
      }
      if (close && d < 0.72) {
        this.turn(Math.atan2(g.player.x - e.x, g.player.z - e.z), dt)
        return
      }
    } else {
      this.contact = 0
      this.lastSeen = Math.max(0, this.lastSeen - dt)
      if (!this.lastSeen) {
        this.transition('INVESTIGATING')
        return
      }
    }
    if (this.age >= chaseDuration) {
      this.transition('RECOVERING')
      return
    }
    this.follow(dt, pace.run)
  }

  update(dt: number, runningFootstep: boolean) {
    const g = this.game,
      e = this.body
    if (this.state === 'DORMANT') return
    this.age += dt
    e.speed = 0
    if (this.state === 'ALERTED') {
      this.grace = Math.max(0, this.grace - dt)
      if (this.grace < 1e-8) {
        this.grace = 0
        this.transition('ENTERING')
      }
      return
    }
    if (this.state === 'ENTERING') {
      // The AI alone has access to this straight, dedicated entry lane.
      // Let the sliding panel clear his shoulders before he crosses it.
      if (e.z < -4.46 || g.doorTravel[0] > 0.8) this.walk(doorLanding, pace.enter, dt)
      if (gap(e, doorLanding) < 0.001) {
        if (!g.open[0]) g.soundDoor(0, false)
        this.transition('INVESTIGATING')
      }
      return
    }
    this.visible = this.seesPlayer()
    if (this.state === 'RECOVERING') {
      this.turn(this.scanYaw + 0.33 * Math.sin(this.age * 2.7), dt, 1.3)
      if (this.age >= breath) this.transition(this.recoveringFromChase ? 'INVESTIGATING' : 'PATROLLING')
      return
    }
    if (this.state !== 'CHASING') {
      this.awareness = this.visible ? this.awareness + dt : 0
      if (this.awareness >= acquireTime) this.transition('CHASING')
      // If the route would turn away from a glimpse, pause long enough to
      // confirm it. A brief silhouette is insufficient to start tracking.
      else if (this.visible) {
        const way = this.waypoint ?? this.target
        const dx = g.player.x - e.x,
          dz = g.player.z - e.z
        if (
          dx * (way.x - e.x) + dz * (way.z - e.z) < 0.6 * gap(e, way) * gap(e, g.player) ||
          this.scanTime > 0 ||
          gap(e, g.player) < 1
        ) {
          this.turn(Math.atan2(dx, dz), dt)
          return
        }
      } else if (runningFootstep && g.time >= this.nextNoise) {
        this.nextNoise = g.time + 0.48
        this.hear(g.player, 5.4)
      }
    }
    switch (this.state) {
      case 'CHASING':
        this.pursue(dt)
        break
      case 'INVESTIGATING': {
        const result = this.follow(dt, pace.check)
        if (result !== 'moving' || this.age > 10) {
          if (result === 'blocked') this.lastKnown = null
          this.transition('SEARCHING')
        }
        break
      }
      case 'SEARCHING':
        if (this.age >= searchDuration) this.transition('RECOVERING')
        else if (this.follow(dt, pace.search) !== 'moving') {
          this.scan(dt)
          if (this.scanTime >= 1.92) this.searchNext()
        }
        break
      case 'PATROLLING':
        if (this.follow(dt, pace.patrol) !== 'moving') {
          this.scan(dt)
          if (this.scanTime >= 1.46) this.patrol()
        }
        break
    }
  }
}
