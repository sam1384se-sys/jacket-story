import { fa } from '../ui'
import { ps4 } from '../level'
import { distance, type Point } from '../sim'
import { cast } from './cast'
import { areaName, type Street } from './street'
import { barrels, dens, homeGate, houses, isDen, placeAt, places, props, regions, type PlaceId, type Region } from './world'

// The town on paper, drawn once by an invisible neighbour with a good pen.
// The player walks on it as the same person who walks on the street.
const px = 11,
  half = { x: 61, z: 40 }
const ink = '#4a2f1d'
const inked = new Set<PlaceId>(['lab'])
const tones: Partial<Record<PlaceId, string>> = {
  school: '#d9a441', clinic: '#7fb3c4', bakery: '#d98a4a', pharmacy: '#6fae8d', power: '#9aa7ae', warehouse: '#8b97a8', teahouse: '#b8604a', workshop: '#c98f52', nane: '#c9595f', radio: '#9d7cc4',
  greenhouse: '#86a95c', bath: '#66b0b8', office: '#a8434a', gas: '#d0ab45', den1: '#7d3b2e', den2: '#2f6b52', den3: '#3a4a86',
}
let paper: HTMLCanvasElement | null = null
function sheet() {
  if (paper) return paper
  const c = (paper = document.createElement('canvas'))
  c.width = half.x * 2 * px
  c.height = half.z * 2 * px
  const p = c.getContext('2d')!
  let seed = 9
  const rnd = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const X = (x: number) => (x + half.x) * px,
    Y = (z: number) => (z + half.z) * px
  p.fillStyle = '#ecdcb6'
  p.fillRect(0, 0, c.width, c.height)
  for (let i = 0; i < 2600; i++) {
    p.fillStyle = i % 2 ? '#fff6dc30' : '#a9824a1c'
    const r = 2 + rnd() * 26
    p.beginPath()
    p.ellipse(rnd() * c.width, rnd() * c.height, r, r * (0.3 + rnd() * 0.7), rnd() * 3, 0, 7)
    p.fill()
  }
  // A wobbling line looks drawn by hand.
  const line = (a: number, b: number, x: number, y: number) => {
    const n = Math.max(1, Math.round(Math.hypot(x - a, y - b) / 26))
    for (let i = 1; i <= n; i++) p.lineTo(a + ((x - a) * i) / n + (rnd() - 0.5) * 1.7, b + ((y - b) * i) / n + (rnd() - 0.5) * 1.7)
  }
  const block = (x: number, y: number, w: number, h: number) => {
    p.beginPath()
    p.moveTo(x, y)
    line(x, y, x + w, y)
    line(x + w, y, x + w, y + h)
    line(x + w, y + h, x, y + h)
    line(x, y + h, x, y)
    p.closePath()
  }
  // Streets are packed snow with two wheel tracks.
  p.strokeStyle = '#fffaf0cc'
  p.lineWidth = 6 * px
  p.lineCap = 'round'
  for (const [a, b, x, y] of [[-46, 0, 44, 0], [-42, -35, 42, -35], [-42, 35, 42, 35], [-40, -35, -40, 35], [40, -35, 40, 35], [0, -35, 0, 35]]) {
    p.beginPath()
    p.moveTo(X(a), Y(b))
    p.lineTo(X(x), Y(y))
    p.stroke()
  }
  const park = regions.park.box
  block(X(park.x - park.w / 2), Y(park.z - park.d / 2), park.w * px, park.d * px)
  p.fillStyle = '#c4d3a466'
  p.fill()
  const build = (b: { x: number; z: number; w: number; d: number }, tone: string, bold: boolean) => {
    const x = X(b.x - b.w / 2),
      y = Y(b.z - b.d / 2),
      w = b.w * px,
      h = b.d * px
    p.fillStyle = '#5b3f2433'
    p.fillRect(x + 5, y + 6, w, h)
    block(x, y, w, h)
    p.fillStyle = tone
    p.fill()
    p.save()
    p.clip()
    // Hatching on the shaded half, snow along the ridge.
    p.strokeStyle = bold ? '#00000018' : '#6b4a2c30'
    p.lineWidth = 1.4
    for (let i = -h; i < w; i += 9) {
      p.beginPath()
      p.moveTo(x + i, y + h)
      p.lineTo(x + i + h * 0.55, y + h * 0.45)
      p.stroke()
    }
    p.fillStyle = '#ffffff66'
    if (w > h) p.fillRect(x, y + h * 0.45, w, 5)
    else p.fillRect(x + w * 0.45, y, 5, h)
    p.restore()
    block(x, y, w, h)
    p.strokeStyle = ink
    p.lineWidth = bold ? 3 : 1.8
    p.stroke()
  }
  for (const b of houses) build(b, '#d3b98d', false)
  for (const q of Object.values(places)) build(q, inked.has(q.id) ? '#d3b98d' : (tones[q.id] ?? '#c9a06a'), !inked.has(q.id))
  p.strokeStyle = ink
  for (const t of props)
    if (t.kind === 'tree') {
      p.fillStyle = '#8ea36fcc'
      p.lineWidth = 1.3
      p.beginPath()
      for (let i = 0; i <= 14; i++) {
        const a = (i / 14) * 6.283,
          r = 10 + (i % 2) * 4
        p.lineTo(X(t.x) + r * Math.cos(a), Y(t.z) + r * Math.sin(a))
      }
      p.fill()
      p.stroke()
    }
  // The street doors, as small gaps in the ink.
  for (const q of Object.values(places)) {
    if (inked.has(q.id)) continue
    const wide = q.side === 'n' || q.side === 's'
    const dx = q.door.x - (wide ? 0 : Math.sign(q.door.x - q.x) * 1.1),
      dz = q.door.z - (wide ? Math.sign(q.door.z - q.z) * 1.1 : 0)
    p.fillStyle = '#fff3cf'
    p.fillRect(X(dx) - (wide ? 11 : 4), Y(dz) - (wide ? 4 : 11), wide ? 22 : 8, wide ? 8 : 22)
  }
  // Foxed edges and a compass rose.
  const edge = p.createRadialGradient(c.width / 2, c.height / 2, c.height * 0.45, c.width / 2, c.height / 2, c.width * 0.58)
  edge.addColorStop(0, '#7a4c1800')
  edge.addColorStop(1, '#7a4c1870')
  p.fillStyle = edge
  p.fillRect(0, 0, c.width, c.height)
  p.translate(X(56), Y(-34))
  for (let i = 0; i < 8; i++) {
    p.rotate(Math.PI / 4)
    p.beginPath()
    p.moveTo(0, i % 2 ? -26 : -40)
    p.lineTo(6, 0)
    p.lineTo(-6, 0)
    p.fillStyle = i === 7 ? '#b8392e' : ink
    p.fill()
  }
  return c
}
let print: HTMLCanvasElement | null = null
function small(w: number, h: number) {
  w = Math.round(w)
  h = Math.round(h)
  if (print?.width === w && print.height === h) return print
  print = document.createElement('canvas')
  print.width = w
  print.height = h
  const p = print.getContext('2d')!
  p.imageSmoothingQuality = 'high'
  p.drawImage(sheet(), 0, 0, w, h)
  return print
}
const where = (a: Point) => {
  const q = placeAt(a)
  if (q) return q.name || 'یک خانهٔ بی‌نام'
  if (distance(a, homeGate) < 5) return 'جلوی خانهٔ خودت'
  const near = Object.values(places)
    .filter((p) => p.name)
    .sort((p, q) => distance(p.door, a) - distance(q.door, a))[0]
  return distance(near.door, a) < 12 ? 'نزدیک ' + near.name : (Object.keys(regions) as Region[]).map((r) => regions[r]).find(({ box: b }) => Math.abs(a.x - b.x) < b.w / 2 && Math.abs(a.z - b.z) < b.d / 2)!.name
}
/** One plain sentence about what to do now. */
export function advice(g: Street): string {
  const s = g.step,
    at = g.goal
  const far = at ? ' (' + fa(Math.max(1, Math.round(g.goalDistance || distance(at, g.player)))) + ' متر)' : ''
  const spot = at ? where(at) + far : ''
  switch (s.t) {
    case 'talk':
    case 'choice':
      return s.who && at ? `برو ${spot} و با ${cast[s.who].name} حرف بزن.` : 'تصمیم با توست.'
    case 'go':
      return `خودت را برسان به ${spot}.`
    case 'use':
      return `برو ${spot}. آن‌جا دکمهٔ دست روشن می‌شود: «${s.label}».`
    case 'find': {
      const left = g.finds.filter((f) => !f.got).length
      return `${at ? 'برو به ' + areaName(s.area) + far + ' و ' : 'همین دور و بر، توی ' + areaName(s.area) + '، '}${fa(left)} تا ${s.what} پیدا کن. نوار بالا هر چه گرم‌تر، تو نزدیک‌تر.`
    }
    case 'drop':
      return `${s.what} را ببر ${spot}. بعدش ${fa(Math.max(0, g.drops.filter((d) => !d.done).length - 1))} جای دیگر می‌ماند.`
    case 'light':
      return `بشکهٔ خاموش بعدی ${spot} است. روشنش کن.`
    case 'hold':
      return `${spot || 'همین‌جا'}: ${fa(Math.ceil(g.countdown))} ثانیه همان‌جا بمان.`
    case 'escort': {
      const n = g.npcs.find((n) => n.who === s.who)
      return n?.follow ? `${cast[s.who].name} دنبالت می‌آید. ببرش ${spot}.` : `${cast[s.who].name} منتظر توست: ${spot}.`
    }
    case 'tail':
      return `دنبال ${cast[s.who].name} برو. نه آن‌قدر نزدیک که ببیندت، نه آن‌قدر دور که گمش کنی.`
    case 'evade':
      return `${fa(Math.ceil(g.countdown))} ثانیه بیرون بمان و گیر نیفت. توی خانه‌ها حساب نمی‌شود.`
    case 'scene':
      return ''
  }
}
type View = { x: number; z: number; k: number; w: number; h: number }
function paint(p: CanvasRenderingContext2D, g: Street, v: View, me: HTMLCanvasElement, clock: number, full: boolean) {
  const X = (x: number) => v.w / 2 + (x - v.x) * v.k,
    Y = (z: number) => v.h / 2 + (z - v.z) * v.k
  p.fillStyle = '#c9b182'
  p.fillRect(0, 0, v.w, v.h)
  // Shrinking the whole sheet fifteen times a second is work for nothing, so keep a small print.
  const r = p.getTransform().a
  p.drawImage(full ? sheet() : small(half.x * 2 * v.k * r, half.z * 2 * v.k * r), X(-half.x), Y(-half.z), half.x * 2 * v.k, half.z * 2 * v.k)
  const u = full ? Math.max(0.8, Math.min(1.25, v.k / 6.4)) : 0.72
  const goal = g.goal,
    pulse = 0.5 + 0.5 * Math.sin(clock * 4)
  // The part of town that has to be searched.
  if (g.step.t === 'find') {
    const a = g.step.area,
      b = a in places ? places[a as PlaceId] : regions[a as Region].box
    p.fillStyle = `rgba(255,150,40,${0.16 + 0.1 * pulse})`
    p.strokeStyle = '#c45a12'
    p.lineWidth = 2 * u
    p.setLineDash([7 * u, 5 * u])
    p.beginPath()
    p.rect(X(b.x - b.w / 2), Y(b.z - b.d / 2), b.w * v.k, b.d * v.k)
    p.fill()
    p.stroke()
    p.setLineDash([])
  }
  for (const [i, b] of barrels.entries()) {
    p.fillStyle = g.lit.has(i) ? '#e8641c' : '#6b5442'
    p.beginPath()
    p.arc(X(b.x), Y(b.z), 3.2 * u, 0, 7)
    p.fill()
  }
  if (full) {
    p.textAlign = 'center'
    p.textBaseline = 'middle'
    p.direction = 'rtl'
    const title = (s: string, x: number, y: number, size: number, colour: string) => {
      p.font = `800 ${size}px "Vazirmatn Variable", Tahoma`
      p.lineWidth = size * 0.3
      p.lineJoin = 'round'
      p.strokeStyle = '#f6e9c8'
      p.strokeText(s, x, y)
      p.fillStyle = colour
      p.fillText(s, x, y)
    }
    p.globalAlpha = 0.6
    for (const r of ['main', 'north', 'south'] as const) title(regions[r].name, X(-14), Y(regions[r].box.z), 10 * u, '#7a5b34')
    title('پارک', X(26), Y(12), 11 * u, '#4f6b34')
    p.globalAlpha = 1
for (const q of Object.values(places)) {
      if (!q.name) continue
      // Long names break into lines that stay inside their own walls.
      const size = 10 * u,
        lines: string[] = []
      p.font = `800 ${size}px "Vazirmatn Variable", Tahoma`
      for (const word of q.name.split(' ')) {
        const joined = lines.length ? lines[lines.length - 1] + ' ' + word : word
        if (lines.length && p.measureText(joined).width < (q.w - 0.8) * v.k) lines[lines.length - 1] = joined
        else lines.push(word)
      }
      if (isDen(q.id)) lines.unshift('♫')
      lines.forEach((l, i) => title(l, X(q.x), Y(q.z) + (i - (lines.length - 1) / 2) * size * 1.25, size, isDen(q.id) ? '#7d1f2b' : ink))
    }
    title('خانهٔ تو', X(homeGate.x), Y(homeGate.z + 5.4), 10 * u, '#195563')
  } else {
    p.fillStyle = '#fff3cf'
    p.font = `900 ${13 * u}px "Vazirmatn Variable"`
    p.textAlign = 'center'
    p.textBaseline = 'middle'
    for (const id of dens) p.fillText('♫', X(places[id].x), Y(places[id].z))
  }
  // Jackets show up once you are close, or once you are really cold.
  const cold = g.temp < 34.8
  for (const q of g.jacketsNear(cold ? 45 : 15).slice(0, cold ? 3 : 5)) {
    p.save()
    p.translate(X(q.x), Y(q.z))
    p.scale(0.62 * u, 0.62 * u)
    p.beginPath()
    for (const [x, y] of [[-3, -9], [0, -7], [3, -9], [8, -6], [11, 5], [7, 7], [5, 0], [5, 10], [-5, 10], [-5, 0], [-7, 7], [-11, 5], [-8, -6]]) p.lineTo(x, y)
    p.closePath()
    p.fillStyle = cold ? `rgba(224,60,40,${0.7 + 0.3 * pulse})` : '#c8452f'
    p.fill()
    p.strokeStyle = '#fff3cf'
    p.lineWidth = 2
    p.stroke()
    p.restore()
  }
  // Footsteps towards the goal, on the paper only.
  if (goal && g.goalPath.length) {
    p.strokeStyle = '#b8392e'
    p.lineWidth = 2.6 * u
    p.setLineDash([1, 7 * u])
    p.lineDashOffset = -clock * 9
    p.lineCap = 'round'
    p.beginPath()
    p.moveTo(X(g.player.x), Y(g.player.z))
    for (const q of g.goalPath) p.lineTo(X(q.x), Y(q.z))
    p.stroke()
    p.setLineDash([])
  }
  for (const q of g.guards) {
    const d = distance(q, g.player)
    if (d > (q.state === 'chase' ? 40 : 17)) continue
    p.save()
    p.translate(X(q.x), Y(q.z))
    p.rotate(-q.yaw)
    p.fillStyle = q.state === 'chase' ? '#d9261c66' : '#d9261c2e'
    p.beginPath()
    p.moveTo(0, 0)
    p.arc(0, 0, 6 * v.k, Math.PI / 2 - 0.5, Math.PI / 2 + 0.5)
    p.fill()
    p.fillStyle = '#c4201a'
    p.strokeStyle = '#fff3cf'
    p.lineWidth = 1.5
    p.beginPath()
    p.arc(0, 0, (q.boss ? 5.6 : 4.2) * u, 0, 7)
    p.fill()
    p.stroke()
    p.restore()
  }
  if (goal) {
    // A pin with a flag. On the small map it waits at the edge.
    let x = X(goal.x),
      y = Y(goal.z)
    const dx = x - v.w / 2,
      dy = y - v.h / 2,
      out = Math.hypot(dx, dy) / (Math.min(v.w, v.h) / 2 - 11)
    if (!full && out > 1) {
      x = v.w / 2 + dx / out
      y = v.h / 2 + dy / out
    }
    p.strokeStyle = `rgba(184,57,46,${1 - ((clock * 0.8) % 1)})`
    p.lineWidth = 2
    p.beginPath()
    p.arc(x, y, (3 + 15 * ((clock * 0.8) % 1)) * u, 0, 7)
    p.stroke()
    p.save()
    p.translate(x, y - 2 * pulse * u)
    p.scale(u, u)
    p.beginPath()
    p.moveTo(0, 0)
    p.bezierCurveTo(-3, -8, -9, -10, -9, -17)
    p.arc(0, -17, 9, Math.PI, 0)
    p.bezierCurveTo(9, -10, 3, -8, 0, 0)
    p.fillStyle = '#d43a2c'
    p.fill()
    p.strokeStyle = '#fff3cf'
    p.lineWidth = 1.8
    p.stroke()
    p.fillStyle = '#fff3cf'
    p.beginPath()
    p.arc(0, -17, 3.4, 0, 7)
    p.fill()
    p.restore()
  }
  // The player, in a circle of lamp light, looking where the camera looks.
  const x = X(g.player.x),
    y = Y(g.player.z)
  p.save()
  p.translate(x, y)
  p.rotate(-g.player.yaw)
  const ray = p.createRadialGradient(0, 0, 2, 0, 0, 34 * u)
  ray.addColorStop(0, '#1f7fc4b0')
  ray.addColorStop(1, '#1f7fc400')
  p.fillStyle = ray
  p.beginPath()
  p.moveTo(0, 0)
  p.arc(0, 0, 34 * u, -Math.PI / 2 - 0.55, -Math.PI / 2 + 0.55)
  p.fill()
  p.restore()
  const h = 42 * u,
    w = (h * me.width) / me.height
  p.fillStyle = '#2a1a0c55'
  p.beginPath()
  p.ellipse(x, y, 9 * u, 4 * u, 0, 0, 7)
  p.fill()
  p.drawImage(me, x - w / 2, y - h + 3 * u + (g.moving ? Math.abs(Math.sin(clock * 9)) * -2 * u : 0), w, h)
}
export function createMap(mini: HTMLCanvasElement, me: HTMLCanvasElement) {
  // Asking for a size makes the browser lay out the page there and then.
  const sizes = new Map<HTMLCanvasElement, { w: number; h: number; age: number }>()
  const fit = (c: HTMLCanvasElement) => {
    const r = Math.min(2, devicePixelRatio || 1),
      known = sizes.get(c)
    const { w, h } = known?.w && known.age++ < 20 ? known : { w: c.clientWidth, h: c.clientHeight }
    if (!known || known.w !== w || known.h !== h || known.age > 20) sizes.set(c, { w, h, age: 0 })
    if (c.width !== Math.round(w * r) || c.height !== Math.round(h * r)) {
      c.width = Math.round(w * r)
      c.height = Math.round(h * r)
    }
    const p = c.getContext('2d')!
    p.setTransform(r, 0, 0, r, 0, 0)
    return { p, w, h }
  }
  let clock = 0,
    due = 0,
    pan = { x: 0, z: 0 },
    big: HTMLCanvasElement | null = null
  return {
    /** Ten to fifteen small maps a second are plenty. */
    small(g: Street, dt: number) {
      clock += dt
      if ((due -= dt) > 0) return
      due = ps4 ? 1 / 10 : 1 / 15
      const { p, w, h } = fit(mini)
      // Whole pixels: the paper is then copied instead of scaled.
      const r = mini.width / (w || 1),
        k = w / 46,
        whole = (a: number) => Math.round(a * k * r) / (k * r)
      if (w) paint(p, g, { x: whole(g.player.x), z: whole(g.player.z), k, w, h }, me, clock, false)
    },
    open(c: HTMLCanvasElement, g: Street) {
      big = c
      const goal = g.goal ?? g.player
      pan = { x: (g.player.x + goal.x) / 2, z: (g.player.z + goal.z) / 2 }
      let last: { x: number; y: number } | null = null
      c.onpointerdown = (e) => {
        last = { x: e.clientX, y: e.clientY }
        c.setPointerCapture(e.pointerId)
      }
      c.onpointermove = (e) => {
        if (!last) return
        const k = Math.max(5.4, c.clientWidth / (half.x * 2))
        pan.x -= (e.clientX - last.x) / k
        pan.z -= (e.clientY - last.y) / k
        last = { x: e.clientX, y: e.clientY }
      }
      c.onpointerup = c.onpointercancel = () => (last = null)
    },
    /** A controller pushes the paper, in shares of the visible part. */
    pan(x: number, y: number) {
      if (!big) return
      const k = Math.max(5.4, big.clientWidth / (half.x * 2))
      pan.x += (x * big.clientWidth) / k
      pan.z += (y * big.clientHeight) / k
    },
    full(g: Street, dt: number) {
      if (!big?.isConnected) return
      clock += dt
      // A console draws paper on its slow processor.
      if (ps4 && (due -= dt) > 0) return
      due = 1 / 20
      const { p, w, h } = fit(big)
      const k = Math.max(5.4, w / (half.x * 2), h / (half.z * 2))
      const room = (a: number, span: number, side: number) => (span / k >= 2 * side ? 0 : Math.max(-side + span / k / 2, Math.min(side - span / k / 2, a)))
      pan.x = room(pan.x, w, half.x)
      pan.z = room(pan.z, h, half.z)
      paint(p, g, { x: pan.x, z: pan.z, k, w, h }, me, clock, true)
    },
  }
}
