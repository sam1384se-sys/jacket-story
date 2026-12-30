import { ps4 } from './level'
import { $ } from './ui'

// A PS4, PS5 or Xbox controller, by cable or Bluetooth. The game keeps its one
// set of buttons: this file moves a frame over them and presses them, so every
// menu, puzzle and choice works without a word about controllers of its own.
export type Pads = {
  /** The player walks and looks right now. */
  live(): boolean
  /** A line, card or scene waits for the player. */
  reading(): 'scene' | 'text' | ''
  use(): void
  drink(): void
  chart(): void
  next(): void
  pause(): void
  back(): void
  /** Pushes the big map, in shares of its own size a second. */
  pan(x: number, y: number): void
  /** First sign of a controller, or its loss. */
  seen(on: boolean): void
}
const dead = 0.17
const bend = (v: number, power: number) => (Math.abs(v) < dead ? 0 : Math.sign(v) * Math.min(1, (Math.abs(v) - dead) / (0.96 - dead)) ** power)
const enum B { Cross, Circle, Square, Triangle, L1, R1, L2, R2, Share, Options, L3, R3, Up, Down, Left, Right, Home, Touch }

type Sample = { down: boolean[]; axes: number[] }
/** One layout for all. Some browsers hand over a DualShock in its raw order. */
export function sample(p: Gamepad): Sample {
  const b = p.buttons.map((x) => x.pressed || x.value > 0.4),
    a = [...p.axes]
  if (p.mapping === 'standard' || !/054c|sony|dual(shock|sense)|wireless controller/i.test(p.id) || b.length < 13) return { down: b, axes: [a[0] ?? 0, a[1] ?? 0, a[2] ?? 0, a[3] ?? 0] }
  const down = [b[1], b[2], b[0], b[3], b[4], b[5], b[6], b[7], b[8], b[9], b[10], b[11], b[14], b[15], b[16], b[17], b[12], b[13]]
  // The cross of arrows is one axis here: eight steps clockwise from up, and beyond 1 when let go.
  const hat = a.length > 9 ? a[9] : 9
  if (Math.abs(hat) <= 1.01) {
    const n = Math.round((hat + 1) * 3.5)
    down[B.Up] = n === 0 || n === 1 || n === 7
    down[B.Right] = n > 0 && n < 4
    down[B.Down] = n > 2 && n < 6
    down[B.Left] = n > 4 && n < 8
  } else down[B.Up] = down[B.Down] = down[B.Left] = down[B.Right] = false
  return { down, axes: [a[0] ?? 0, a[1] ?? 0, a[2] ?? 0, a[5] ?? 0] }
}

export function createPad(game: Pads) {
  const out = { x: 0, z: 0, sprint: false, lookX: 0, lookY: 0 }
  let was: boolean[] = [],
    active = false,
    aimed: Element | null = null,
    held: Element | null = null,
    wait = 0,
    lastWay = '',
    index = -1,
    dash = false
  const root = $('ui')
  const rest = () => {
    out.x = out.z = out.lookX = out.lookY = 0
    out.sprint = false
  }
  const wake = (on: boolean) => {
    if (active === on) return
    active = on
    root.classList.toggle('pad', on)
    if (!on) point(null)
    game.seen(on)
  }
  const point = (el: Element | null) => {
    if (aimed === el) return
    aimed?.classList.remove('aimed')
    aimed = el
    el?.classList.add('aimed')
  }
  /** The topmost sheet that has something to press. */
  function sheet(): Element | null {
    if (!$('overlay').hidden) return $('panel')
    if (!$('main').hidden) return $('main')
    return null
  }
  const stops = (host: Element) =>
    [...host.querySelectorAll<HTMLElement | SVGElement>('button:not(:disabled), input, textarea, a[href], svg [data-i]')].filter((el) => {
      const r = el.getBoundingClientRect()
      return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'
    })
  function step(host: Element, dx: number, dy: number) {
    const list = stops(host)
    if (!list.length) return
    if (!aimed || !list.includes(aimed as HTMLElement)) return point(first(host, list))
    if (dx && aimed instanceof HTMLInputElement && aimed.type === 'range') {
      const a = aimed,
        span = +a.max - +a.min
      a.value = String(a.valueAsNumber + (dx * span) / (span > 1 ? 20 : 50))
      a.dispatchEvent(new Event('input', { bubbles: true }))
      return
    }
    const from = aimed.getBoundingClientRect(),
      fx = from.x + from.width / 2,
      fy = from.y + from.height / 2
    let best: Element | null = null,
      least = Infinity
    for (const el of list) {
      if (el === aimed) continue
      const r = el.getBoundingClientRect()
      // Distance from edge to edge along the way, and from line to line across it.
      const along = dx ? (dx > 0 ? r.left - from.right : from.left - r.right) : dy > 0 ? r.top - from.bottom : from.top - r.bottom
      const centre = dx ? (r.x + r.width / 2 - fx) * dx : (r.y + r.height / 2 - fy) * dy
      if (centre < 4 || along < -Math.min(r.height, r.width, from.width, from.height) * 0.6) continue
      const across = dx ? Math.max(0, r.top - from.bottom, from.top - r.bottom) + Math.abs(r.y + r.height / 2 - fy) * 0.3 : Math.max(0, r.left - from.right, from.left - r.right) + Math.abs(r.x + r.width / 2 - fx) * 0.3
      const cost = Math.max(0, along) + across * 2.4
      if (cost < least) {
        least = cost
        best = el
      }
    }
    // Left and right turn a dial, so up and down go on in the written order, even into another column.
    if (dy && aimed instanceof HTMLInputElement) best = list[list.indexOf(aimed) + dy] ?? best
    if (best) {
      point(best)
      best.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    } else if (dy) {
      // Nothing further that way: read on.
      host.scrollBy({ top: dy * 90 })
    }
  }
  /** L1 and R1 go through everything in order, whatever the shape of the panel. */
  function hop(host: Element, by: number) {
    const list = stops(host),
      at = list.indexOf(aimed as HTMLElement)
    if (!list.length) return
    const next = at < 0 ? first(host, list) : list[(at + by + list.length) % list.length]
    point(next)
    next?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
  const first = (host: Element, list = stops(host)) => host.querySelector('nav .primary:not(:disabled)') ?? host.querySelector('.press') ?? list[0] ?? null
  function press(el: Element) {
    held = el
    el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 77, pointerType: 'gamepad' }))
    if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) return void (el.type !== 'range' && el.focus())
    if (el instanceof HTMLElement) el.click()
  }
  function lift() {
    held?.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 77, pointerType: 'gamepad' }))
    held = null
  }
  // A finger, a mouse or a key takes over again. A press of our own does not count.
  const other = (e: Event) => {
    // A console has no mouse. What looks like one is the controller itself.
    if (ps4 && e.type !== 'keydown') return
    if ((e as PointerEvent).pointerId === 77 || !e.isTrusted) return
    if (e.type === 'pointermove' && (e as PointerEvent).pointerType === 'mouse' && Math.hypot((e as PointerEvent).movementX, (e as PointerEvent).movementY) < 3) return
    wake(false)
  }
  for (const n of ['pointerdown', 'pointermove', 'keydown']) window.addEventListener(n, other, { capture: true, passive: true })
  window.addEventListener('gamepaddisconnected', (e) => {
    if (e.gamepad.index !== index) return
    index = -1
    was = []
    rest()
    lift()
    if (active) {
      if (game.live()) game.pause()
      wake(false)
    }
  })
  function find() {
    let pads: (Gamepad | null)[] = []
    try {
      pads = [...(navigator.getGamepads?.() ?? [])]
    } catch {}
    const list = pads.filter((p): p is Gamepad => !!p?.connected && p.buttons.length > 8)
    // The controller that moves is the one that plays.
    const moving = list.find((p) => p.buttons.some((b) => b.pressed) || p.axes.slice(0, 2).some((a) => Math.abs(a) > 0.5 && Math.abs(a) <= 1))
    return list.find((p) => p.index === index) ?? moving ?? list[0]
  }
  return {
    out,
    get active() {
      return active
    },
    rumble(strong: number, weak: number, ms: number) {
      if (!active) return
      const p = find()
      void p?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak }).catch(() => {})
    },
    /** Once a frame, before the game reads its input. */
    poll(dt: number) {
      const p = find()
      if (!p || document.hidden) return rest()
      const { down, axes } = sample(p)
      if (p.index !== index) {
        index = p.index
        root.dataset.pad = /xbox|xinput|045e/i.test(p.id) ? 'xbox' : 'ps'
        was = down.map(() => true)
      }
      const hit = (n: B) => !!down[n] && !was[n]
      const moved = axes.some((a) => Math.abs(a) > 0.35 && Math.abs(a) <= 1.01)
      if (!active && (moved || down.some((d, i) => d && !was[i]))) {
        wake(true)
        // The press that wakes the controller shows where it stands and does no more in a menu.
        const host = sheet()
        if (host) {
          point(first(host))
          was = down
          return rest()
        }
      }
      if (!active) {
        was = down
        return rest()
      }
      const host = sheet()
      rest()
      if (was[B.Cross] && !down[B.Cross]) lift()
      if (host) {
        dash = false
        if (aimed && (!aimed.isConnected || !host.contains(aimed))) {
          // A panel that redraws itself keeps the frame on the same button.
          const key = aimed.getAttribute('data-do')
          point(key ? host.querySelector(`[data-do="${CSS.escape(key)}"]`) : null)
        }
        if (!aimed) point(first(host))
        // A thumb is never quite straight: only the longer way of the stick counts.
        const flat = Math.abs(axes[0]) > Math.abs(axes[1])
        const x = +!!down[B.Right] - +!!down[B.Left] || (flat && Math.abs(axes[0]) > 0.55 ? Math.sign(axes[0]) : 0),
          y = +!!down[B.Down] - +!!down[B.Up] || (!flat && Math.abs(axes[1]) > 0.55 ? Math.sign(axes[1]) : 0)
        const way = y ? 'y' + y : x ? 'x' + x : ''
        wait -= dt
        if (way && (way !== lastWay || wait <= 0)) {
          const slide = !y && aimed instanceof HTMLInputElement && aimed.type === 'range'
          wait = way !== lastWay ? 0.36 : slide ? 0.045 : 0.13
          step(host, y ? 0 : x, y)
        }
        lastWay = way
        if (hit(B.L1) || hit(B.R1)) hop(host, hit(B.R1) ? 1 : -1)
        const roll = bend(axes[3], 1.4)
        if ($('overlay').dataset.panel === 'map' && host === $('panel')) game.pan(bend(axes[2], 1.4) * dt, roll * dt)
        else if (roll) host.scrollBy({ top: roll * 900 * dt })
        if (hit(B.Cross) && aimed) press(aimed)
        else if (hit(B.Circle) || (hit(B.Options) && !host.contains($('title')))) {
          const exit = host.querySelector<HTMLElement>('[data-do="resume"], [data-do="back"], [data-do="den-leave"], [data-do="leave"]')
          if (exit) exit.click()
          else game.back()
        } else if ((hit(B.Touch) || hit(B.Share) || hit(B.Square)) && $('overlay').dataset.panel === 'map') game.back()
      } else {
        point(null)
        lastWay = ''
        const mode = game.reading()
        if (mode) {
          if (hit(B.Cross)) game.next()
          else if (hit(B.Options)) game.pause()
          else if (hit(B.Circle)) {
            if (mode === 'scene' && !$('skip').hidden) $('skip').click()
            else game.next()
          }
        } else if (game.live()) {
          const l = Math.hypot(axes[0], axes[1]),
            f = l < dead ? 0 : Math.min(1, (l - dead) / (0.92 - dead)) / l
          out.x = axes[0] * f
          out.z = axes[1] * f
          if (hit(B.L3)) dash = !dash
          if (l < 0.4) dash = false
          out.sprint = dash || !!down[B.R2] || !!down[B.L2] || !!down[B.L1]
          out.lookX = bend(axes[2], 1.75)
          out.lookY = bend(axes[3], 1.75)
          if (hit(B.Cross) || hit(B.R1)) game.use()
          else if (hit(B.Triangle)) game.drink()
          else if (hit(B.Square) || hit(B.Touch) || hit(B.Share) || hit(B.Up)) game.chart()
          else if (hit(B.Options)) game.pause()
        } else if (hit(B.Options)) game.pause()
      }
      was = down
    },
  }
}
