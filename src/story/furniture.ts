import * as T from 'three'
import { ball, box, brass, cyl, group, iron, ivory, knit, china, copper, lathe, lit, pi, pipe, plane, ring, type Mats, type Paint } from '../kit'
import { comforts, hooks, spans } from './comforts'
import { frame, looking, type Fit, type Place, type Solid } from './world'

// Furniture built from the same toolkit as the house. Every piece fills the
// box that the player already collides with, and its front looks along +z.
let seed = 7331
const rnd = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
const pick = <A>(a: readonly A[]) => a[Math.floor(rnd() * a.length)]
const dim = (c: number, k: number) => new T.Color(c).multiplyScalar(k).getHex()
const white = 0xf1ede2,
  paper = 0xe9dcc0,
  steel = 0x8d989f,
  dark = 0x20262c
const spines = [0x9b3a34, 0x2f6b62, 0xc99a3f, 0x35557f, 0x6d4a7a, 0xd9cdb0] as const

export function furnish(g: T.Group, f: Fit, m: Mats, W: number, H: number, D: number, c: number) {
  const wood = m.wood as Paint
  const legs = (h: number, t = 0.07, mat: Paint = wood, inset = 0.06) => {
    for (const a of [-1, 1]) for (const b of [-1, 1]) box(g, mat, a * (W / 2 - inset), h / 2, b * (D / 2 - inset), t, h, t)
  }
  const top = (mat: Paint = wood, t = 0.055) => box(g, mat, 0, H - t / 2, 0, W, t, D)
  const books = (x: number, y: number, z: number, n: number, up = 0.2) => {
    for (let i = 0; i < n; i++) {
      const h = up * (0.8 + 0.3 * rnd())
      box(g, pick(spines), x + i * 0.048, y + h / 2, z, 0.042, h, 0.15).rotation.z = i === n - 1 ? -0.16 : 0
    }
  }
  const jar = (x: number, y: number, z: number, k = 1, tone: number = pick([0x8a4b2a, 0x3d7a68, 0xdedbd0, 0x4b7fa0, 0xb9552f])) => {
    cyl(g, tone, x, y + 0.075 * k, z, 0.045 * k, 0.05 * k, 0.15 * k, 9)
    cyl(g, white, x, y + 0.095 * k, z, 0.0515 * k, 0.0515 * k, 0.05 * k, 9)
    cyl(g, dark, x, y + 0.165 * k, z, 0.036 * k, 0.036 * k, 0.035 * k, 9)
  }
  const cup = (x: number, y: number, z: number) => {
    cyl(g, ivory, x, y + 0.008, z, 0.06, 0.045, 0.014, 12)
    lathe(g, 0xb5521f, x, y + 0.014, z, [[0, 0], [0.024, 0], [0.019, 0.034], [0.03, 0.075], [0, 0.075]], 10)
  }
  const drawers = (x: number, y0: number, y1: number, w: number, z: number, n: number, mat: Paint = wood) => {
    const h = (y1 - y0) / n
    for (let i = 0; i < n; i++) {
      box(g, mat, x, y0 + h * (i + 0.5), z, w - 0.04, h - 0.035, 0.03)
      cyl(g, brass, x, y0 + h * (i + 0.5), z + 0.03, 0.018, 0.018, 0.035, 8).rotation.x = pi / 2
    }
  }
  const cushion = (x: number, y: number, z: number, w: number, h: number, d: number, col: number) => {
    const a = box(g, col, x, y, z, w, h, d, Math.min(w, h, d) * 0.32)
    a.material = knit
    return a
  }
  const sheet = (x: number, y: number, z: number, r = 0) => (box(g, paper, x, y + 0.004, z, 0.2, 0.006, 0.28).rotation.y = r)

  switch (f) {
    case 'pupil': {
      // A bench desk for two, with a sloped lid, an inkwell and a seat behind it.
      const lid = box(g, wood, 0, H - 0.05, -0.04, W, 0.045, D * 0.72)
      lid.rotation.x = -0.09
      box(g, wood, 0, H - 0.2, D * 0.27, W - 0.08, 0.26, 0.03)
      for (const s of [-1, 1]) {
        box(g, iron, s * (W / 2 - 0.09), H / 2, 0.02, 0.05, H - 0.08, 0.05)
        box(g, iron, s * (W / 2 - 0.09), 0.03, -0.04, 0.05, 0.05, D * 0.95)
        box(g, iron, s * (W / 2 - 0.09), 0.23, -D * 0.42, 0.045, 0.42, 0.045)
      }
      box(g, wood, 0, 0.44, -D * 0.42, W - 0.02, 0.05, 0.27)
      sheet(-0.34, H - 0.04, -0.03, 0.15)
      box(g, pick(spines), 0.36, H - 0.02, -0.03, 0.18, 0.028, 0.24).rotation.y = -0.2
      break
    }
    case 'board': {
      box(g, wood, 0, H * 0.62, 0, W, H * 0.68, 0.06)
      box(g, 0x173f34, 0, H * 0.62, 0.036, W - 0.16, H * 0.68 - 0.16, 0.02)
      box(g, wood, 0, H * 0.27, 0.09, W * 0.6, 0.03, 0.12)
      // Chalk: a stove, a sun and three rows of writing.
      const chalk = 0xdfe9df
      for (let r = 0; r < 3; r++) for (let i = 0, x = W * 0.38; x > 0.4; i++) {
        const w = 0.12 + 0.28 * rnd()
        box(g, chalk, x - w / 2, H * 0.8 - r * 0.32, 0.05, w, 0.022, 0.006).rotation.z = (rnd() - 0.5) * 0.12
        x -= w + 0.1
      }
      ring(g, chalk, -W * 0.3, H * 0.76, 0.05, 0.17, 0.011)
      for (let i = 0; i < 8; i++) box(g, chalk, -W * 0.3 + 0.27 * Math.cos(i * 0.785), H * 0.76 + 0.27 * Math.sin(i * 0.785), 0.05, 0.1, 0.014, 0.006).rotation.z = i * 0.785
      for (const [x, y, w, h] of [[0, 0.16, 0.7, 0.016], [0, -0.2, 0.7, 0.016], [-0.35, 0, 0.016, 0.36], [0.35, 0, 0.016, 0.36], [-0.14, 0, 0.014, 0.2], [0, 0, 0.014, 0.2], [0.14, 0, 0.014, 0.2]]) box(g, chalk, -W * 0.09 + x, H * 0.55 + y, 0.05, w, h, 0.006)
      break
    }
    case 'desk':
    case 'boss': {
      const rich = f === 'boss'
      top(wood, rich ? 0.08 : 0.055)
      box(g, wood, 0, H * 0.5, D / 2 - 0.08, W - 0.12, H - 0.16, 0.04)
      for (const s of [-1, 1]) {
        box(g, wood, s * (W / 2 - 0.24), (H - 0.06) / 2, -0.02, 0.42, H - 0.08, D - 0.12)
        drawers(s * (W / 2 - 0.24), 0.08, H - 0.1, 0.42, -D / 2 + 0.05, 3)
        if (rich) for (const y of [0.09, H - 0.13]) box(g, brass, s * (W / 2 - 0.24), y, D / 2 - 0.05, 0.42, 0.02, 0.015)
      }
      if (rich) {
        box(g, 0x24493f, 0, H + 0.003, -0.05, W * 0.42, 0.008, D * 0.6)
        // The heater lever nobody else may touch.
        box(g, iron, W * 0.33, H + 0.05, 0.05, 0.2, 0.1, 0.2)
        cyl(g, brass, W * 0.33, H + 0.2, 0.05, 0.014, 0.014, 0.24, 8).rotation.z = -0.4
        ball(g, 0xb52a24, W * 0.33 + 0.05, H + 0.32, 0.05, 0.035)
        for (let i = 0; i < 7; i++) box(g, i % 2 ? paper : white, -W * 0.34, H + 0.012 + i * 0.016, 0, 0.24, 0.014, 0.32).rotation.y = (rnd() - 0.5) * 0.2
      } else {
        books(-W * 0.38, H, -D * 0.2, 5)
        sheet(W * 0.06, H, 0.02, 0.2)
        cup(W * 0.32, H, 0.05)
      }
      cyl(g, brass, -W * 0.2, H + 0.012, D * 0.18, 0.07, 0.08, 0.022, 14)
      pipe(g, brass, 0.009, [[-W * 0.2, H, D * 0.18], [-W * 0.2, H + 0.26, D * 0.2], [-W * 0.2 + 0.08, H + 0.33, D * 0.1]], 7)
      lathe(g, 0x2f6b4c, -W * 0.2 + 0.1, H + 0.27, D * 0.07, [[0.09, 0], [0.06, 0.06], [0.02, 0.08]], 12)
      break
    }
    case 'cabinet': {
      box(g, c, 0, H / 2, 0, W, H, D)
      box(g, dim(c, 0.55), 0, 0.05, D / 2 + 0.002, W - 0.02, 0.1, 0.01)
      const n = W > 1.1 ? 3 : 2
      for (let i = 0; i < n; i++) {
        const w = W / n,
          x = -W / 2 + w * (i + 0.5)
        box(g, dim(c, 1.14), x, H / 2 + 0.04, D / 2 + 0.012, w - 0.035, H - 0.2, 0.022)
        for (let k = 0; k < 4; k++) box(g, dim(c, 0.45), x, H - 0.24 - k * 0.045, D / 2 + 0.025, w * 0.5, 0.014, 0.006)
        cyl(g, brass, x + w * 0.32, H * 0.52, D / 2 + 0.045, 0.012, 0.012, 0.15, 7)
        box(g, paper, x, H * 0.72, D / 2 + 0.026, w * 0.3, 0.07, 0.006)
      }
      box(g, 0x9a7146, -W * 0.18, H + 0.11, 0, W * 0.4, 0.22, D * 0.6)
      break
    }
    case 'shelf':
    case 'medicine':
    case 'records': {
      const body: Paint = f === 'medicine' ? c : wood
      for (const s of [-1, 1]) box(g, body, s * (W / 2 - 0.025), H / 2, 0, 0.05, H, D)
      box(g, body, 0, H / 2, -D / 2 + 0.012, W - 0.06, H, 0.024)
      const rows = Math.round(H / 0.46)
      for (let r = 0; r <= rows; r++) box(g, body, 0, 0.05 + (r * (H - 0.08)) / rows, 0, W - 0.06, 0.036, D - 0.02)
      for (let x = -W / 2 + 1.3; x < W / 2 - 0.7; x += 1.3) box(g, body, x, H / 2, 0, 0.036, H, D - 0.03)
      for (let r = 0; r < rows; r++) {
        const y = 0.07 + (r * (H - 0.08)) / rows
        for (let x = -W / 2 + 0.13; x < W / 2 - 0.12; ) {
          if (f === 'records') {
            box(g, pick([...spines, dark, dark]), x, y + 0.15, 0.01, 0.034, 0.29 + 0.03 * rnd(), D * 0.62)
            x += rnd() < 0.08 ? 0.24 : 0.045
          } else if (rnd() < 0.24) {
            const w = 0.16 + 0.14 * rnd()
            box(g, pick([white, 0xb9d8cf, 0x9fc3d8, 0xe4c98f, 0xd07f63]), x + w / 2 - 0.05, y + 0.08, D * 0.08, w, 0.15 + 0.05 * rnd(), D * 0.5)
            x += w + 0.05
          } else {
            jar(x, y, D * 0.12, 0.95 + 0.4 * rnd())
            x += 0.16 + (rnd() < 0.2 ? 0.16 : 0)
          }
        }
      }
      if (f === 'medicine') box(g, dim(c, 1.1), 0, H + 0.05, 0, W + 0.06, 0.1, D + 0.04)
      break
    }
    case 'counter': {
      box(g, c === 0xb07b4a ? wood : c, 0, (H - 0.06) / 2, -0.02, W - 0.06, H - 0.06, D - 0.1)
      box(g, wood, 0, H - 0.03, 0, W, 0.06, D)
      const n = Math.max(1, Math.round(W / 0.75))
      for (let i = 0; i < n; i++) {
        const w = (W - 0.1) / n
        box(g, dim(c, 1.16), -W / 2 + 0.05 + w * (i + 0.5), H * 0.5, D / 2 - 0.055, w - 0.12, H * 0.62, 0.03)
      }
      box(g, dim(c, 0.4), 0, 0.05, D / 2 - 0.06, W - 0.05, 0.1, 0.03)
      if (W > 1.5) {
        // A balance, a bell and the open ledger.
        const x = W * 0.3
        cyl(g, brass, x, H + 0.01, 0, 0.07, 0.09, 0.024, 12)
        cyl(g, brass, x, H + 0.16, 0, 0.01, 0.014, 0.3, 7)
        cyl(g, brass, x, H + 0.3, 0, 0.008, 0.008, 0.44, 6).rotation.z = pi / 2 - 0.1
        for (const s of [-1, 1]) lathe(g, brass, x + s * 0.21, H + 0.12 - s * 0.02, 0, [[0.01, 0], [0.06, 0.012], [0.085, 0.035]], 12)
        for (const s of [-1, 1]) (box(g, paper, -W * 0.22 + s * 0.12, H + 0.018, 0, 0.23, 0.026, 0.3).rotation.z = -s * 0.07)
        ball(g, brass, -W * 0.4, H + 0.02, 0.06, 0.05, 0.045, 0.05, 10)
      } else for (let i = 0; i < 4; i++) jar(-W * 0.3 + i * W * 0.2, H, (i % 2) * 0.1 - 0.05, 1.1)
      break
    }
    case 'dough': {
      top()
      legs(H - 0.05, 0.09)
      box(g, wood, 0, H * 0.3, 0, W - 0.12, 0.04, D - 0.12)
      // Barbari loaves, a rolling pin and a dusting of flour.
      for (let i = 0; i < 5; i++) {
        const x = -W * 0.38 + i * 0.27
        ball(g, 0xd29a52, x, H + 0.03, -0.05, 0.11, 0.035, 0.31, 12)
        for (const k of [-0.05, 0, 0.05]) box(g, 0xa9662c, x + k, H + 0.061, -0.05, 0.012, 0.008, 0.42)
      }
      cyl(g, white, W * 0.32, H + 0.004, 0, 0.21, 0.21, 0.006, 18)
      ball(g, 0xf0e2c4, W * 0.32, H + 0.05, 0.02, 0.12, 0.07, 0.12, 12)
      cyl(g, wood, W * 0.18, H + 0.035, 0.08, 0.032, 0.032, 0.42, 10).rotation.set(pi / 2, 0, 0.5)
      break
    }
    case 'flour':
      for (const [x, y, z, s] of [[-0.24, 0, -0.42, 1], [0.24, 0, -0.38, 1.06], [-0.2, 0, 0.2, 1.05], [0.24, 0, 0.32, 0.95], [0, 0.42, -0.18, 0.9]]) {
        const u = (W / 1.6) * s
        lathe(g, 0xe2d3b1, x * W, y, z * D * 0.6, [[0, 0], [0.24 * u, 0.02], [0.3 * u, 0.17], [0.28 * u, 0.36], [0.13 * u, 0.44], [0.1 * u, 0.47], [0.16 * u, 0.53]], 14)
        cyl(g, 0x9b3a34, x * W, y + 0.455, z * D * 0.6, 0.115 * u, 0.115 * u, 0.022, 12)
      }
      break
    case 'oven': {
      // Dressing for the brick oven: arch, hood, peel, ash door and bread to go.
      ring(g, 0xb06a45, 0, 1.12, D / 2 + 0.03, 0.88, 0.07, 0, 0, 30)
      box(g, iron, 0, 0.78, D / 2 + 0.12, 1.9, 0.05, 0.3)
      box(g, iron, 0, 0.36, D / 2 + 0.02, 0.62, 0.36, 0.05)
      ring(g, brass, 0.2, 0.36, D / 2 + 0.06, 0.05, 0.012)
      box(g, 0x7d4330, 0, H + 0.05, 0.02, W + 0.14, 0.1, D + 0.1)
      box(g, copper, 0, H + 0.62, -0.2, 0.8, 1.1, 0.6)
      box(g, wood, -W * 0.42, 1, D / 2 + 0.12, 0.05, 2, 0.04).rotation.z = 0.06
      cyl(g, wood, -W * 0.44, 1.95, D / 2 + 0.12, 0.17, 0.17, 0.025, 14).rotation.x = pi / 2
      for (const s of [-0.3, 0, 0.3]) ball(g, 0xe0a254, s, 0.83, D / 2 + 0.16, 0.12, 0.03, 0.1, 10)
      break
    }
    case 'bed': {
      const head = -D / 2
      for (const z of [head + 0.03, D / 2 - 0.03]) {
        const h = z < 0 ? H + 0.42 : H + 0.14
        for (const s of [-1, 1]) cyl(g, ivory, s * (W / 2 - 0.03), h / 2, z, 0.022, 0.022, h, 8)
        for (const y of [h, h - 0.2]) cyl(g, ivory, 0, y, z, 0.018, 0.018, W - 0.06, 8).rotation.z = pi / 2
        for (let i = -2; i < 3; i++) cyl(g, ivory, i * W * 0.15, h - 0.1, z, 0.009, 0.009, 0.2, 6)
      }
      box(g, steel, 0, H - 0.3, 0, W - 0.06, 0.06, D - 0.06)
      cushion(0, H - 0.17, 0, W - 0.08, 0.2, D - 0.1, white)
      cushion(0, H + 0.0, head + 0.32, W * 0.66, 0.13, 0.36, white)
      cushion(0, H - 0.09, D * 0.14, W, 0.18, D * 0.62, 0x3f8a92)
      box(g, 0xe6d6b2, 0, H + 0.005, -D * 0.14, W + 0.01, 0.02, 0.2)
      break
    }
    case 'glass': {
      box(g, c, 0, H / 2, -0.03, W, H, D - 0.06)
      for (let i = 0; i < 3; i++) {
        const w = W / 3,
          x = -W / 2 + w * (i + 0.5)
        box(g, 0x4d6f7b, x, H * 0.66, D / 2 - 0.05, w - 0.09, H * 0.52, 0.02)
        for (let k = 0; k < 3; k++) {
          box(g, white, x, H * 0.44 + k * 0.33, D / 2 - 0.03, w - 0.1, 0.018, 0.04)
          for (let q = -1; q < 2; q++) jar(x + q * w * 0.24, H * 0.44 + k * 0.33, D / 2 - 0.02, 0.9)
        }
        drawers(x, 0.1, H * 0.36, w, D / 2 - 0.045, 2, dim(c, 1.1))
      }
      box(g, 0xc2413a, 0, H + 0.13, 0, 0.26, 0.08, 0.05)
      box(g, 0xc2413a, 0, H + 0.13, 0, 0.08, 0.26, 0.05)
      break
    }
    case 'daybed':
    case 'divan': {
      const rugged = f === 'daybed'
      box(g, wood, 0, H * 0.5, 0, W, 0.1, D)
      legs(H * 0.5, 0.1)
      cushion(0, H - 0.09, 0, W - 0.06, 0.2, D - 0.06, dim(c, 0.9))
      if (rugged) {
        plane(g, m.rug, 0, H + 0.016, 0.03, D - 0.12, W - 0.12, -pi / 2, pi / 2)
        for (const s of [-1, 1]) for (let i = 0; i < 7; i++) cyl(g, wood, s * (W / 2 - 0.04), H + 0.12, -D / 2 + 0.1 + (i * (D - 0.2)) / 6, 0.016, 0.016, 0.26, 6)
        for (const s of [-1, 1]) box(g, wood, s * (W / 2 - 0.04), H + 0.26, 0, 0.06, 0.045, D)
        cyl(g, brass, 0, H + 0.03, 0.05, 0.17, 0.17, 0.014, 18)
        for (const s of [-1, 1]) cup(s * 0.08, H + 0.035, 0.05)
        for (const s of [-1, 1]) cushion(s * W * 0.27, H + 0.14, -D / 2 + 0.16, W * 0.4, 0.24, 0.17, 0x7d2630)
      } else {
        const n = Math.max(2, Math.round(W / 0.8))
        for (let i = 0; i < n; i++) {
          const w = (W - 0.1) / n
          const a = cushion(-W / 2 + 0.05 + w * (i + 0.5), H + 0.19, -D / 2 + 0.16, w - 0.04, 0.4, 0.18, i % 2 ? dim(c, 1.15) : c)
          a.rotation.x = -0.14
          box(g, 0xe2b45f, -W / 2 + 0.05 + w * (i + 0.5), H + 0.19, -D / 2 + 0.262, w * 0.5, 0.018, 0.012).rotation.x = -0.14
        }
        for (const s of [-1, 1]) cushion(s * (W / 2 - 0.09), H + 0.06, 0.05, 0.16, 0.2, D - 0.2, dim(c, 0.75))
      }
      break
    }
    case 'korsi': {
      // The quilt falls to the carpet, warm light leaks out below it.
      box(g, 0x7f2a34, 0, H * 0.48, 0, W + 0.16, H * 0.92, D + 0.16, 0.12)
      for (let i = 0; i < 9; i++) for (const s of [-1, 1]) cushion(-W / 2 + (i * W) / 8, 0.16, s * (D / 2 + 0.09), 0.17, 0.3, 0.09, i % 2 ? 0xc98a3a : 0x2f6b62)
      for (let i = 0; i < 7; i++) for (const s of [-1, 1]) cushion(s * (W / 2 + 0.09), 0.16, -D / 2 + (i * D) / 6, 0.09, 0.3, 0.17, i % 2 ? 0x2f6b62 : 0xc98a3a)
      plane(g, m.rug, 0, H + 0.002, 0, D - 0.06, W - 0.06, -pi / 2, pi / 2)
      cyl(g, brass, -0.3, H + 0.02, 0.1, 0.2, 0.2, 0.016, 20)
      for (const [x, z] of [[-0.38, 0.06], [-0.22, 0.06], [-0.3, 0.2]]) cup(x, H + 0.026, z)
      lathe(g, china, 0.36, H + 0.005, -0.06, [[0.05, 0], [0.13, 0.03], [0.2, 0.09], [0.18, 0.09], [0.1, 0.04], [0, 0.03]], 18)
      for (const [x, y, z] of [[0.3, 0.09, -0.1], [0.42, 0.09, -0.08], [0.36, 0.1, 0.02], [0.36, 0.16, -0.06]]) ball(g, 0xf08a24, x, H + y, z, 0.06, 0.053, 0.06, 10)
      break
    }
    case 'dresser': {
      box(g, wood, 0, (H - 0.05) / 2 + 0.03, -0.01, W - 0.04, H - 0.1, D - 0.04)
      top()
      const n = Math.max(1, Math.round(W / 0.8))
      for (let i = 0; i < n; i++) drawers(-W / 2 + (W / n) * (i + 0.5), 0.1, H - 0.08, W / n, D / 2 - 0.02, 3)
      box(g, 0xefe3d0, 0, H + 0.004, 0, W * 0.6, 0.008, D * 0.8)
      box(g, brass, W * 0.24, H + 0.17, -0.06, 0.24, 0.32, 0.025).rotation.x = -0.14
      box(g, 0x9db3b8, W * 0.24, H + 0.17, -0.045, 0.19, 0.26, 0.02).rotation.x = -0.14
      lathe(g, china, -W * 0.24, H + 0.008, 0, [[0.05, 0], [0.09, 0.08], [0.04, 0.2], [0.06, 0.24]], 14)
      for (let i = 0; i < 5; i++) {
        const a = i * 1.26
        pipe(g, 0x3f7a45, 0.007, [[-W * 0.24, H + 0.2, 0], [-W * 0.24 + 0.05 * Math.cos(a), H + 0.36, 0.05 * Math.sin(a)]], 3)
        ball(g, i % 2 ? 0xd8503f : 0xf0b04a, -W * 0.24 + 0.06 * Math.cos(a), H + 0.38, 0.06 * Math.sin(a), 0.035, 0.03, 0.035, 8)
      }
      break
    }
    case 'teabar': {
      box(g, wood, 0, (H - 0.05) / 2, -0.02, W - 0.05, H - 0.05, D - 0.08)
      top(wood, 0.07)
      for (let i = 0; i < 5; i++) {
        const x = -W / 2 + (W / 5) * (i + 0.5)
        box(g, 0x2b6d72, x, H * 0.52, D / 2 - 0.05, W / 5 - 0.12, H * 0.55, 0.025)
        ring(g, brass, x, H * 0.52, D / 2 - 0.03, 0.12, 0.012, 0, 0, 16)
      }
      // The samovar keeps the house open.
      for (const [x, k] of [[-0.95, 1], [-0.4, 0.8]]) {
        lathe(g, brass, x, H, -0.06, [[0.13, 0], [0.09, 0.06], [0.16, 0.14], [0.19, 0.3], [0.15, 0.46], [0.07, 0.5], [0.08, 0.54], [0, 0.56]].map(([r, y]) => [r * k, y * k]), 20)
        lathe(g, china, x, H + 0.55 * k, -0.06, [[0.05, 0], [0.09, 0.05], [0.05, 0.12], [0, 0.15]].map(([r, y]) => [r * k, y * k]), 14)
        cyl(g, brass, x, H + 0.15 * k, 0.16 * k, 0.012, 0.012, 0.12, 8).rotation.x = pi / 2
        for (const s of [-1, 1]) ring(g, brass, x + s * 0.2 * k, H + 0.3 * k, -0.06, 0.045, 0.01, 0, 0, 12)
      }
      for (let i = 0; i < 8; i++) cup(0.15 + (i % 4) * 0.16, H, -0.12 + Math.floor(i / 4) * 0.2)
      for (let i = 0; i < 3; i++) jar(1.05 + i * 0.17, H, -0.1, 1.3)
      break
    }
    case 'work': {
      top(wood, 0.09)
      legs(H - 0.09, 0.1)
      box(g, wood, 0, 0.26, -0.03, W - 0.14, 0.05, D - 0.16)
      box(g, 0xa8342b, -W * 0.3, 0.4, 0, 0.6, 0.24, 0.36)
      box(g, steel, W * 0.24, 0.38, 0, 0.5, 0.2, 0.4)
      // Vice, spanners, a stove burner halfway through repair.
      box(g, 0x35506c, -W * 0.36, H + 0.06, D * 0.25, 0.16, 0.12, 0.2)
      box(g, 0x35506c, -W * 0.36, H + 0.14, D * 0.35, 0.18, 0.09, 0.06)
      cyl(g, steel, -W * 0.36, H + 0.08, D * 0.48, 0.012, 0.012, 0.24, 7).rotation.x = pi / 2
      for (let i = 0; i < 4; i++) {
        const x = -W * 0.12 + i * 0.13
        box(g, steel, x, H + 0.01, 0.05, 0.025, 0.014, 0.22 + 0.03 * i).rotation.y = 0.2
        ring(g, steel, x + 0.022, H + 0.01, 0.17 + 0.015 * i, 0.03, 0.009, pi / 2, 0, 10)
      }
      ring(g, copper, W * 0.28, H + 0.05, -0.04, 0.16, 0.03, pi / 2, 0, 20)
      cyl(g, iron, W * 0.28, H + 0.05, -0.04, 0.06, 0.08, 0.1, 12)
      break
    }
    case 'tools': {
      box(g, wood, 0, H / 2, -D / 2 + 0.05, W, H, 0.08)
      box(g, 0x4d5a63, 0, H * 0.68, -D / 2 + 0.1, W - 0.12, H * 0.56, 0.02)
      box(g, wood, 0, 0.82, 0, W, 0.06, D)
      box(g, 0x59646d, 0, 0.4, 0, W - 0.06, 0.78, D - 0.06)
      for (let i = 0; i < 4; i++) drawers(-W / 2 + (W / 4) * (i + 0.5), 0.08, 0.76, W / 4, D / 2 - 0.02, 3, 0x6e7b85)
      for (let i = 0; i < 9; i++) {
        const x = -W / 2 + 0.24 + (i * (W - 0.48)) / 8,
          y = H * 0.76,
          z = -D / 2 + 0.13
        if (i % 3 === 0) {
          box(g, 0xb5793f, x, y - 0.12, z, 0.035, 0.36, 0.03)
          box(g, iron, x, y + 0.08, z, 0.18, 0.07, 0.05)
        } else if (i % 3 === 1) {
          box(g, steel, x, y - 0.06, z, 0.03, 0.34, 0.014)
          ring(g, steel, x, y + 0.13, z, 0.04, 0.012, 0, 0, 10)
        } else {
          box(g, 0xc2413a, x, y + 0.08, z, 0.045, 0.14, 0.045)
          cyl(g, steel, x, y - 0.1, z, 0.009, 0.009, 0.24, 6)
        }
      }
      for (let i = 0; i < 5; i++) jar(-W * 0.38 + i * 0.2, 0.85, 0.08, 1.1)
      break
    }
    case 'chest': {
      box(g, 0xa3352b, 0, H * 0.48, 0, W, H * 0.84, D)
      for (let i = 0; i < 3; i++) drawers(-W / 2 + (W / 3) * (i + 0.5), 0.12, H * 0.88, W / 3, D / 2 + 0.01, 4, 0xbf4437)
      box(g, iron, 0, H - 0.05, 0, W + 0.04, 0.06, D + 0.04)
      for (const s of [-1, 1]) for (const z of [-1, 1]) cyl(g, dark, s * (W / 2 - 0.14), 0.06, z * (D / 2 - 0.12), 0.06, 0.06, 0.05, 12).rotation.x = pi / 2
      box(g, 0x35506c, -W * 0.28, H + 0.13, 0, 0.55, 0.26, 0.28)
      cyl(g, steel, -W * 0.28, H + 0.3, 0, 0.012, 0.012, 0.4, 6).rotation.z = pi / 2
      cyl(g, 0xcaa13c, W * 0.2, H + 0.13, 0, 0.09, 0.1, 0.26, 14)
      ring(g, dark, W * 0.38, H + 0.05, 0, 0.17, 0.05, pi / 2, 0, 18)
      break
    }
    case 'stand': {
      // A heater on the operating table, cover off.
      top(wood, 0.06)
      legs(H - 0.06, 0.08)
      box(g, 0x8f2f33, 0, H + 0.24, -0.05, W * 0.6, 0.44, D * 0.42)
      box(g, ivory, 0, H + 0.48, -0.05, W * 0.64, 0.05, D * 0.48)
      for (let i = 0; i < 4; i++) cyl(g, copper, 0, H + 0.12 + i * 0.08, D * 0.18, 0.016, 0.016, W * 0.5, 8).rotation.z = pi / 2
      box(g, ivory, W * 0.36, H + 0.02, D * 0.25, 0.4, 0.025, 0.3).rotation.y = 0.4
      for (let i = 0; i < 5; i++) cyl(g, brass, -W * 0.38 + i * 0.06, H + 0.012, D * 0.35 - (i % 2) * 0.05, 0.014, 0.014, 0.02, 7)
      break
    }
    case 'console': {
      box(g, wood, 0, H * 0.45, -0.04, W, H * 0.88, D - 0.12)
      const desk = group(g, 0, H, 0.02)
      desk.rotation.x = 0.16
      box(desk, 0x2b2f38, 0, 0, 0, W - 0.06, 0.08, D - 0.08)
      for (let i = 0; i < 14; i++) {
        const x = -W * 0.42 + i * W * 0.052
        box(desk, 0x11151b, x, 0.043, 0.13, 0.02, 0.006, 0.26)
        box(desk, i % 5 === 0 ? 0xd8503f : ivory, x, 0.055, 0.05 + 0.16 * rnd(), 0.036, 0.022, 0.05)
        for (const z of [-0.08, -0.15]) cyl(desk, pick([brass, steel, 0xd8a13c]), x, 0.055, z, 0.014, 0.017, 0.026, 8)
      }
      for (const x of [W * 0.32, W * 0.43]) {
        box(desk, 0xe9d9a8, x, 0.045, -0.06, 0.16, 0.012, 0.12)
        box(desk, 0xa3352b, x + 0.02, 0.054, -0.05, 0.006, 0.006, 0.09).rotation.y = 0.5
      }
      for (let i = 0; i < 6; i++) box(desk, lit(i < 4 ? 0x5fe08a : 0xffb648, 0.9), W * 0.3 + i * 0.05, 0.046, 0.12, 0.028, 0.012, 0.028)
      // Microphone on its arm.
      pipe(g, steel, 0.012, [[-W * 0.12, H, -D * 0.3], [-W * 0.12, H + 0.34, -D * 0.26], [0.02, H + 0.4, -0.02]], 9)
      cyl(g, dark, 0.05, H + 0.36, 0, 0.045, 0.045, 0.13, 12)
      cyl(g, steel, 0.05, H + 0.44, 0, 0.05, 0.047, 0.07, 12)
      for (let i = 0; i < 4; i++) box(g, 0x5a4584, -W * 0.36 + i * W * 0.24, H * 0.45, D / 2 - 0.09, W * 0.2, H * 0.6, 0.02)
      break
    }
    case 'foam': {
      box(g, 0x241f31, 0, H / 2, -0.06, W, H, 0.06)
      const s = 0.42
      for (let y = 0; y < Math.floor(H / s); y++) for (let x = 0; x < Math.floor(W / s); x++) {
        const px = -W / 2 + s * (x + 0.5) + (W % s) / 2
        for (let k = -1; k < 2; k++) {
          const upright = (x + y) % 2
          box(g, (x + y) % 3 ? 0x54407a : 0x7a4b86, px + (upright ? k * 0.13 : 0), s * (y + 0.5) + (upright ? 0 : k * 0.13), 0.02, upright ? 0.07 : s - 0.05, upright ? s - 0.05 : 0.07, 0.09)
        }
      }
      box(g, lit(0xff4438, 1.1), 0, H + 0.13, 0.02, 0.66, 0.2, 0.05)
      break
    }
    case 'planter': {
      box(g, wood, 0, H * 0.72, D / 2 - 0.03, W, H * 0.4, 0.05)
      box(g, wood, 0, H * 0.72, -D / 2 + 0.03, W, H * 0.4, 0.05)
      for (const s of [-1, 1]) box(g, wood, s * (W / 2 - 0.03), H * 0.72, 0, 0.05, H * 0.4, D - 0.04)
      legs(H * 0.9, 0.09)
      box(g, 0x3a2519, 0, H * 0.84, 0, W - 0.1, 0.1, D - 0.1)
      box(g, wood, 0, 0.18, 0, W - 0.2, 0.035, D - 0.2)
      for (let i = 0; i < 3; i++) lathe(g, 0xb5633c, -W * 0.3 + i * W * 0.3, 0.2, 0, [[0.07, 0], [0.11, 0.17], [0.13, 0.17], [0.13, 0.21], [0, 0.2]], 12)
      const leaf = (x: number, y: number, z: number, a: number, up: number, len: number, tone: number) => {
        const p = ball(g, tone, x + Math.cos(a) * len * 0.5, y + up, z + Math.sin(a) * len * 0.5, len * 0.62, 0.012, len * 0.24, 7)
        p.rotation.set(0, -a, 0.55)
      }
      const crop = Math.floor(rnd() * 3)
      for (let i = 0; i < 8; i++) {
        const x = -W * 0.42 + (i * W * 0.84) / 7,
          z = (i % 2 ? 0.2 : -0.18) * D,
          y = H * 0.9
        const tone = pick([0x3f8a45, 0x5aa04a, 0x2f7350])
        if (crop === 0) for (let k = 0; k < 7; k++) leaf(x, y, z, k * 0.9 + i, 0.05 + 0.012 * k, 0.17, tone)
        else {
          const h = 0.34 + 0.16 * rnd()
          pipe(g, 0x4d7a3f, 0.009, [[x, y, z], [x + 0.02, y + h * 0.6, z], [x, y + h, z + 0.02]], 4)
          for (let k = 0; k < 5; k++) leaf(x, y + h * (0.3 + 0.16 * k), z, k * 2.4, 0.02, 0.15, tone)
          if (crop === 1) for (let k = 0; k < 2; k++) ball(g, 0xd63f2c, x + 0.06 * Math.cos(k * 3 + i), y + h * (0.45 + 0.25 * k), z + 0.06 * Math.sin(k * 3 + i), 0.036, 0.034, 0.036, 8)
          else ball(g, pick([0xe05a7a, 0xf0c04a, 0xd96fc0]), x, y + h + 0.02, z + 0.02, 0.05, 0.035, 0.05, 8)
        }
      }
      break
    }
    case 'pool': {
      for (const s of [-1, 1]) {
        box(g, m.tile, s * (W / 2 - 0.13), H / 2, 0, 0.26, H, D)
        box(g, m.tile, 0, H / 2, s * (D / 2 - 0.13), W - 0.5, H, 0.26)
      }
      for (const s of [-1, 1]) {
        box(g, ivory, s * (W / 2 - 0.13), H + 0.02, 0, 0.32, 0.05, D + 0.06)
        box(g, ivory, 0, H + 0.02, s * (D / 2 - 0.13), W + 0.06, 0.05, 0.32)
      }
      box(g, 0x2fa0ad, 0, H * 0.4, 0, W - 0.5, H * 0.6, D - 0.5)
      for (const r of [0.2, 0.42, 0.66]) ring(g, 0x9fe6ea, 0, H * 0.705, 0, r, 0.007, pi / 2, 0, 30)
      lathe(g, ivory, 0, H * 0.4, 0, [[0.12, 0], [0.07, 0.2], [0.2, 0.36], [0.24, 0.42], [0.05, 0.4]], 18)
      lathe(g, copper, W / 2 - 0.14, H + 0.045, D * 0.25, [[0.06, 0], [0.13, 0.05], [0.15, 0.1], [0.12, 0.09], [0.04, 0.02]], 16)
      break
    }
    case 'ledge': {
      box(g, m.tile, 0, H / 2 - 0.02, 0, W, H - 0.04, D)
      box(g, ivory, 0, H - 0.01, 0, W + 0.05, 0.06, D + 0.05)
      for (let i = 0; i < 3; i++) cushion(-W * 0.36, H + 0.05 + i * 0.07, 0, 0.42, 0.065, 0.32, [0xc8553d, 0xf0e3cc, 0x2f7f86][i])
      lathe(g, copper, W * 0.25, H + 0.02, 0, [[0.09, 0], [0.17, 0.07], [0.19, 0.16], [0.17, 0.16], [0.08, 0.03]], 18)
      break
    }
    case 'rack': {
      for (const a of [-1, 1]) for (const b of [-1, 1]) box(g, 0x365e86, a * (W / 2 - 0.03), H / 2, b * (D / 2 - 0.03), 0.055, H, 0.055)
      for (let r = 0; r < 4; r++) {
        const y = 0.1 + r * 0.68
        box(g, steel, 0, y, 0, W - 0.04, 0.035, D - 0.03)
        for (const b of [-1, 1]) box(g, 0xd8862f, 0, y, b * (D / 2 - 0.02), W, 0.075, 0.03)
        if (r === 3) break
        for (let x = -W / 2 + 0.3; x < W / 2 - 0.2; ) {
          if (rnd() < 0.55) {
            // A confiscated heater with its evidence tag.
            const w = 0.46
            box(g, pick([0x8f2f33, 0x2f5f63, 0xcdbb92, 0x7a4a2c]), x, y + 0.27, 0, w, 0.42, D * 0.5)
            box(g, ivory, x, y + 0.5, 0, w + 0.04, 0.04, D * 0.55)
            for (const f of [-1, 1]) {
              for (let k = 0; k < 4; k++) box(g, dark, x, y + 0.17 + k * 0.065, f * (D * 0.25 + 0.008), w * 0.76, 0.02, 0.012)
              box(g, 0xf0d060, x + w * 0.26, y + 0.42, f * (D * 0.25 + 0.012), 0.11, 0.075, 0.008).rotation.z = 0.2
            }
            x += 0.6
          } else {
            const w = 0.34 + 0.2 * rnd(),
              h = 0.26 + 0.2 * rnd()
            box(g, 0xa87c4c, x, y + h / 2 + 0.02, 0, w, h, D * 0.62)
            for (const f of [-1, 1]) box(g, 0xd9c08a, x, y + h / 2 + 0.02, f * (D * 0.31 + 0.004), 0.05, h, 0.008)
            x += w + 0.1
          }
        }
      }
      break
    }
    case 'crate': {
      box(g, 0x4a3220, 0, H / 2, 0, W - 0.08, H - 0.05, D - 0.08)
      const n = Math.round(H / 0.2)
      for (let i = 0; i < n; i++) {
        const y = (H / n) * (i + 0.5),
          h = H / n - 0.03
        for (const s of [-1, 1]) {
          box(g, wood, 0, y, s * (D / 2 - 0.03), W, h, 0.03)
          box(g, wood, s * (W / 2 - 0.03), y, 0, 0.03, h, D)
        }
      }
      for (const a of [-1, 1]) for (const b of [-1, 1]) box(g, wood, a * (W / 2 - 0.02), H / 2, b * (D / 2 - 0.01), 0.09, H, 0.035)
      for (let i = 0; i < 5; i++) box(g, wood, -W / 2 + (W / 5) * (i + 0.5), H - 0.01, 0, W / 5 - 0.025, 0.035, D)
      break
    }
    case 'transformer': {
      const body = 0x5f7d76
      box(g, 0x3c444a, 0, 0.08, 0, W, 0.16, D)
      box(g, body, 0, H * 0.45, 0, W * 0.72, H * 0.74, D * 0.72, 0.05)
      for (const s of [-1, 1]) {
        for (let i = 0; i < 9; i++) {
          box(g, dim(body, 0.85), s * W * 0.43, H * 0.44, -D * 0.32 + (i * D * 0.64) / 8, W * 0.13, H * 0.62, 0.035)
          box(g, dim(body, 0.85), -W * 0.32 + (i * W * 0.64) / 8, H * 0.44, s * D * 0.43, 0.035, H * 0.62, D * 0.13)
        }
      }
      box(g, dim(body, 1.1), 0, H * 0.84, 0, W * 0.78, 0.07, D * 0.78)
      for (let i = -1; i < 2; i++) {
        lathe(g, 0x8a4a2f, i * W * 0.23, H * 0.86, 0, [[0.09, 0], [0.05, 0.06], [0.1, 0.09], [0.05, 0.14], [0.09, 0.17], [0.045, 0.22], [0.07, 0.25], [0.02, 0.32]], 12)
        pipe(g, dark, 0.018, [[i * W * 0.23, H + 0.02, 0], [i * W * 0.25, H + 0.5, -0.1], [i * W * 0.1, H + 0.65, -D * 0.6]], 8)
      }
      box(g, 0xf2c230, 0, H * 0.52, D * 0.505, 0.36, 0.32, 0.015)
      const bolt = [[0.03, 0.08, -0.5], [-0.02, 0, 0.5], [0.0, -0.07, -0.5]]
      for (const [x, y, r] of bolt) box(g, dark, x, H * 0.52 + y, D * 0.515, 0.035, 0.12, 0.01).rotation.z = r
      break
    }
    case 'panel': {
      box(g, c, 0, H / 2, 0, W, H, D)
      const n = Math.round(W / 0.95)
      for (let i = 0; i < n; i++) {
        const w = W / n,
          x = -W / 2 + w * (i + 0.5),
          z = D / 2 + 0.014
        box(g, dim(c, 1.12), x, H / 2, z, w - 0.05, H - 0.14, 0.025)
        for (const s of [-1, 1]) {
          cyl(g, dark, x + s * w * 0.2, H * 0.82, z + 0.02, 0.095, 0.095, 0.03, 16).rotation.x = pi / 2
          cyl(g, paper, x + s * w * 0.2, H * 0.82, z + 0.036, 0.078, 0.078, 0.012, 16).rotation.x = pi / 2
          box(g, 0xb52a24, x + s * w * 0.2 + 0.02, H * 0.82 + 0.02, z + 0.046, 0.008, 0.07, 0.004).rotation.z = -0.7
        }
        for (let k = 0; k < 5; k++) box(g, lit(pick([0x5fe08a, 0xffb648, 0xff5a40]), 0.9), x - w * 0.28 + k * w * 0.14, H * 0.67, z + 0.02, 0.035, 0.035, 0.015)
        for (let k = 0; k < 4; k++) {
          box(g, dark, x - w * 0.27 + k * w * 0.18, H * 0.46, z + 0.02, 0.09, 0.24, 0.03)
          box(g, k === 2 ? 0xb52a24 : ivory, x - w * 0.27 + k * w * 0.18, H * 0.46 + (k === 2 ? -0.05 : 0.05), z + 0.05, 0.04, 0.09, 0.05)
        }
        for (let k = 0; k < 6; k++) box(g, dim(c, 0.45), x, H * 0.14 + k * 0.045, z + 0.015, w * 0.6, 0.016, 0.006)
      }
      break
    }
    case 'tank': {
      const r = Math.min(W / 2, H * 0.42)
      for (const s of [-1, 1]) {
        box(g, 0x59636b, 0, H * 0.18, s * D * 0.3, W * 0.72, H * 0.36, 0.2)
        ring(g, iron, 0, H * 0.56, s * D * 0.3, r + 0.01, 0.028, 0, 0, 26)
      }
      cyl(g, 0xd3a83c, 0, H * 0.56, 0, r, r, D * 0.72, 26).rotation.x = pi / 2
      for (const s of [-1, 1]) ball(g, 0xd3a83c, 0, H * 0.56, s * D * 0.36, r, r, D * 0.14, 20)
      cyl(g, 0xb3392c, 0, H * 0.56, 0, r + 0.006, r + 0.006, 0.34, 26).rotation.x = pi / 2
      cyl(g, brass, 0, H * 0.56 + r + 0.08, 0.3, 0.09, 0.12, 0.2, 14)
      ring(g, 0xb3392c, 0, H * 0.56 + r + 0.24, 0.3, 0.16, 0.022, pi / 2, 0, 18)
      pipe(g, 0xc7a040, 0.045, [[0, H * 0.56 + r + 0.05, -0.4], [0, H * 0.56 + r + 0.3, -0.6], [0, H * 0.56 + r + 0.2, -D * 0.5], [0, 0.1, -D * 0.52]], 14)
      break
    }
    case 'seat': {
      // The chair behind the great desk.
      box(g, 0x5a1720, 0, H * 0.58, -0.12, W * 0.72, H * 0.82, 0.2, 0.08)
      for (const s of [-1, 1]) {
        box(g, wood, s * W * 0.38, H * 0.5, -0.12, 0.08, H, 0.14)
        ball(g, brass, s * W * 0.38, H + 0.04, -0.12, 0.06)
        box(g, wood, s * W * 0.38, 0.68, 0.12, 0.09, 0.06, 0.42)
      }
      box(g, wood, 0, H - 0.02, -0.12, W * 0.78, 0.1, 0.13)
      cushion(0, 0.44, 0.1, W * 0.7, 0.18, 0.46, 0x7a202b)
      for (let y = 0; y < 3; y++) for (let x = -1; x < 2; x++) ball(g, brass, x * 0.24, H * 0.5 + y * 0.24, -0.015, 0.016, 0.016, 0.01, 6)
      box(g, wood, 0, 0.18, 0.05, W * 0.7, 0.34, 0.4)
      break
    }
    case 'drape': {
      const n = Math.round(W / 0.17)
      for (let i = 0; i < n; i++) cyl(g, dim(0x8a1f2b, i % 2 ? 0.72 : 1.08), -W / 2 + (W / n) * (i + 0.5), H / 2, 0.02, W / n * 0.62, W / n * 0.72, H - 0.12, 8)
      cyl(g, brass, 0, H - 0.09, 0.08, 0.035, 0.035, W + 0.14, 10).rotation.z = pi / 2
      box(g, 0xd6a552, 0, 0.2, 0.13, W, 0.05, 0.03)
      break
    }
  }
}

// Skirting, a picture and a clock stop the walls from ending in bare paint.
export function trim(p: Place, solids: Solid[], m: Mats, host: () => T.Group) {
  const along = p.side === 'n' || p.side === 's'
  const F = along ? p.w : p.d,
    D = along ? p.d : p.w
  const turn = { n: 0, s: pi, e: -pi / 2, w: pi / 2 }[p.side]
  const g = host()
  g.position.set(p.x, 0, p.z)
  g.rotation.y = turn
  // Here -z is the street side and +z the far wall.
  const inner = 0.3
  const skirt: Paint = ['clinic', 'pharmacy', 'bath'].includes(p.id) ? ivory : m.wood
  for (const s of [-1, 1]) box(g, skirt, s * (F / 2 - inner - 0.015), 0.09, 0, 0.03, 0.15, D - 0.6)
  box(g, skirt, 0, 0.09, D / 2 - inner - 0.015, F - 0.6, 0.15, 0.03)
  for (const s of [-1, 1]) box(g, skirt, s * (F / 2 - inner - 0.02), 3.2, 0, 0.04, 0.09, D - 0.6)
  box(g, skirt, 0, 3.2, D / 2 - inner - 0.02, F - 0.6, 0.09, 0.04)
  // The lamp hangs in a proper brass frame.
  for (const s of [-1, 1]) box(g, brass, s * 0.72, 3.235, 0, 0.035, 0.09, 0.58)
  for (const s of [-1, 1]) box(g, brass, 0, 3.235, s * 0.27, 1.44, 0.09, 0.035)
  // Glazed tiles to the elbow in the wet rooms, glazing bars in the greenhouse.
  if (skirt === ivory) {
    for (const s of [-1, 1]) {
      box(g, m.tile, s * (F / 2 - inner - 0.008), 0.72, 0, 0.02, 1.12, D - 0.6)
      box(g, ivory, s * (F / 2 - inner - 0.02), 1.3, 0, 0.05, 0.05, D - 0.6)
    }
    box(g, m.tile, 0, 0.72, D / 2 - inner - 0.008, F - 0.6, 1.12, 0.02)
    box(g, ivory, 0, 1.3, D / 2 - inner - 0.02, F - 0.6, 0.05, 0.05)
  }
  if (p.id === 'greenhouse') {
    const bars = (host: T.Group, L: number) => {
      box(host, 0x24435a, 0, 1.95, 0, L, 2.3, 0.02)
      for (let x = -L / 2; x <= L / 2 + 0.01; x += L / Math.round(L / 0.85)) box(host, ivory, x, 1.95, 0.02, 0.05, 2.34, 0.05)
      for (const y of [0.8, 1.95, 3.1]) box(host, ivory, 0, y, 0.02, L, 0.05, 0.05)
      for (let i = 0; i < L * 3; i++) {
        const x = (rnd() - 0.5) * L,
          y = 3.05 - 1.3 * rnd() * rnd()
        const a = ball(host, pick([0x3f8a45, 0x5aa04a, 0x2f7350]), x, y, 0.07, 0.11, 0.06, 0.02, 7)
        a.rotation.z = rnd() * 3
      }
    }
    for (const s of [-1, 1]) bars(group(g, s * (F / 2 - inner - 0.02), 0, 0, (-s * pi) / 2), D - 0.7)
    bars(group(g, 0, 0, D / 2 - inner - 0.02, pi), F - 0.7)
    return
  }
  // Something from Blender already hangs here.
  const f = frame(p)
  const taken = [...(comforts[p.id] ?? []), ...looking.filter((q) => q[0] === p.id).map(([, u, v, y, face]) => ['mirrorframe', u, v, y, face] as const), ...hooks.filter((q) => q[0] === p.id).map(([, name, u, v]) => [name, u, v, 0, 'left'] as const)].flatMap(([name, u, v, , face]) => (spans[name] && (face === 'left' || face === 'right') ? [{ ...f.at(u, v), r: spans[name] + 0.44 }] : []))
  const free = (x: number, z: number) => {
    const c = Math.cos(turn),
      n = Math.sin(turn)
    const q = { x: p.x + x * c + z * n, z: p.z - x * n + z * c }
    if (taken.some((t) => Math.hypot(t.x - q.x, t.z - q.z) < Math.max(t.r, 0.55))) return false
    return !solids.some((s) => !s.ghost && s.y1 > 1.4 && s.y1 < 3.2 && Math.abs(q.x - s.x) < s.w / 2 + 0.7 && Math.abs(q.z - s.z) < s.d / 2 + 0.7)
  }
  let k = p.id.length
  for (const s of [-1, 1])
    for (const z of [-D * 0.24, D * 0.02, D * 0.26]) {
      if (!free(s * (F / 2 - 0.5), z)) continue
      const a = group(g, s * (F / 2 - inner - 0.02), 1.86, z, (-s * pi) / 2)
      if (++k % 5 === 1) {
        cyl(a, m.wood, 0, 0.1, 0, 0.21, 0.21, 0.05, 24).rotation.x = pi / 2
        cyl(a, paper, 0, 0.1, 0.03, 0.175, 0.175, 0.01, 24).rotation.x = pi / 2
        box(a, dark, 0, 0.15, 0.04, 0.014, 0.12, 0.006)
        box(a, dark, 0.05, 0.1, 0.04, 0.1, 0.012, 0.006)
      } else {
        // Damavand in a gilt frame, or a pressed poppy field.
        const w = 0.78,
          h = 0.54
        box(a, brass, 0, 0, 0, w, h, 0.035)
        const sky = k % 2 ? 0xe59a62 : 0x5d8fb4
        box(a, sky, 0, 0, 0.012, w - 0.09, h - 0.09, 0.03)
        for (const [x, r, c] of [[-0.16, 0.2, 0x3f5573], [0.17, 0.16, 0x52698a], [0, 0.24, 0x32455f]]) {
          const peak = cyl(a, c, x, -h / 2 + 0.05 + r * 0.55, 0.03, 0, r, r * 1.15, 3)
          peak.scale.z = 0.03
          const cap = cyl(a, white, x, -h / 2 + 0.05 + r * 0.955, 0.034, 0, r * 0.3, r * 0.35, 3)
          cap.scale.z = 0.05
        }
        box(a, k % 2 ? 0x9b3a34 : 0x3c6a4c, 0, -h / 2 + 0.075, 0.036, w - 0.09, 0.06, 0.012)
      }
    }
}
