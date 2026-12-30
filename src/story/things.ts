import * as T from 'three'
import { label } from '../hearth'
import { bake, ball, box, brass, copper, cyl, group, iron, ivory, knit, lathe, mesh, paint, pi, pipe, plane, ring, tint, type Mats } from '../kit'

// Everything the story asks you to look for, each as exactly the thing it is.
// A model stands on y = 0. Whatever comes in pieces has a different piece every time.
type Make = (g: T.Group, i: number, m: Mats) => void
const chrome = paint(0xc9d2da, 0.22, 0.9)
const glass = new T.MeshStandardMaterial({ color: 0xe9f4ff, roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.34, depthWrite: false })
const page = 0xf3ead2,
  ink = 0x39424f,
  char = 0x17171a
const wool = (_: T.Object3D, color: number, a: T.Mesh) => {
  a.material = knit
  return tint(a, color)
}
const lay = (o: T.Object3D, x = 0, y = 0, z = 0) => {
  o.rotation.set(x, y, z, 'YXZ')
  return o
}
const text = (g: T.Object3D, s: string, x: number, y: number, z: number, w: number, h: number, color = '#2c3440', rx = 0, ry = 0) => plane(g, label(s, color, 84), x, y, z, w, h, rx, ry)
/** A flat outline with some thickness, lying on the ground. */
function slab(g: T.Object3D, m: number | T.Material, points: [number, number][], thick: number, y = 0, round = false) {
  const s = new T.Shape()
  if (round) s.setFromPoints(new T.SplineCurve([...points, points[0]].map(([a, b]) => new T.Vector2(a, b))).getPoints(points.length * 6))
  else s.setFromPoints(points.map(([a, b]) => new T.Vector2(a, b)))
  const geo = new T.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false, curveSegments: 8 })
  geo.rotateX(-pi / 2)
  return mesh(g, m, geo, 0, y, 0)
}
const lines = (g: T.Object3D, n: number, y: number, w = 0.15, z0 = -0.08, step = 0.026, color = ink) => {
  for (let i = 0; i < n; i++) box(g, color, (i % 3 === 2 ? 0.02 : 0), y, z0 + i * step, w * (i % 3 === 2 ? 0.72 : 1), 0.002, 0.005)
}
const sheet = (g: T.Object3D, i: number, w = 0.24, h = 0.32) => {
  const s = group(g, 0, 0.012, 0, i * 0.4)
  const geo = new T.PlaneGeometry(w, h, 8, 8).rotateX(-pi / 2)
  const p = geo.attributes.position
  for (let k = 0; k < p.count; k++) p.setY(k, 0.018 * Math.sin(p.getX(k) * 13 + i) ** 2 + 0.05 * Math.max(0, p.getZ(k) - h * 0.3) * 1.6)
  geo.computeVertexNormals()
  const under = geo.clone().scale(1, 1, 1)
  under.setIndex([...(under.index!.array as Uint16Array)].reverse())
  under.computeVertexNormals()
  mesh(s, page, geo)
  mesh(s, 0xd9cdaf, under, 0, -0.002, 0)
  return s
}
const envelope = (g: T.Object3D, i: number, color = page, x = 0, y = 0.012, turn = 0) => {
  const e = group(g, x, y, 0, turn)
  box(e, color, 0, 0, 0, 0.32, 0.016, 0.21, 0.004)
  for (const s of [-1, 1]) {
    const f = box(e, 0xcdbf9d, s * 0.079, 0.0095, -0.045, 0.185, 0.003, 0.006)
    f.rotation.y = -s * 0.5
  }
  cyl(e, 0xa3231f, 0, 0.011, -0.002, 0.021, 0.023, 0.008, 14)
  box(e, [0x2f7a55, 0xb0442e, 0x35557f][i % 3], 0.125, 0.0095, 0.072, 0.04, 0.003, 0.046)
}
const sack = (g: T.Object3D, color: number, fill: (g: T.Object3D, y: number) => void) => {
  wool(g, color, lathe(g, color, 0, 0, 0, [[0, 0], [0.12, 0.002], [0.155, 0.05], [0.16, 0.15], [0.135, 0.25], [0.125, 0.28], [0.15, 0.31], [0.142, 0.325], [0.112, 0.29]], 18))
  ring(g, 0xc4a468, 0, 0.268, 0, 0.13, 0.008, pi / 2)
  fill(g, 0.285)
}
const wheel = (g: T.Object3D, m: T.Material, y: number, r: number) => {
  ring(g, m, 0, y, 0, r, 0.014, pi / 2)
  for (let k = 0; k < 5; k++) lay(cyl(g, m, Math.sin(k * 1.257) * r * 0.5, y, Math.cos(k * 1.257) * r * 0.5, 0.008, 0.008, r, 8), pi / 2, k * 1.257)
  cyl(g, m, 0, y, 0, 0.026, 0.026, 0.03, 12)
}
const valve = (g: T.Object3D) => {
  lay(cyl(g, brass, 0, 0.085, 0, 0.042, 0.042, 0.24, 18), 0, 0, pi / 2)
  for (const s of [-1, 1]) lay(cyl(g, brass, s * 0.115, 0.085, 0, 0.064, 0.064, 0.036, 6), 0, 0, pi / 2)
  ball(g, brass, 0, 0.085, 0, 0.07)
  cyl(g, brass, 0, 0.165, 0, 0.022, 0.03, 0.09, 14)
  cyl(g, chrome, 0, 0.215, 0, 0.011, 0.011, 0.06, 10)
}
const fur = 0x9a6a3e,
  pale = 0xd8b389
const teddy: ((g: T.Group) => void)[] = [
  (g) => {
    // The head, one button eye hanging on.
    wool(g, fur, ball(g, fur, 0, 0.115, 0, 0.125, 0.112, 0.112, 20))
    for (const s of [-1, 1]) {
      wool(g, fur, ball(g, fur, s * 0.095, 0.205, -0.005, 0.045, 0.045, 0.025, 14))
      wool(g, pale, ball(g, pale, s * 0.095, 0.203, 0.013, 0.028, 0.028, 0.014, 12))
      lay(cyl(g, char, s * 0.045, 0.14, 0.1, 0.016, 0.016, 0.01, 12), pi / 2)
    }
    wool(g, pale, ball(g, pale, 0, 0.09, 0.092, 0.05, 0.038, 0.034, 14))
    ball(g, char, 0, 0.106, 0.125, 0.016, 0.011, 0.01)
  },
  (g) => {
    wool(g, fur, ball(g, fur, 0, 0.13, 0, 0.125, 0.14, 0.105, 20))
    wool(g, pale, ball(g, pale, 0, 0.12, 0.058, 0.082, 0.095, 0.064, 18))
    lay(ring(g, 0xb23a34, 0, 0.258, 0, 0.05, 0.018), pi / 2)
    for (const s of [-1, 1]) box(g, 0xb23a34, s * 0.035, 0.245, 0.06, 0.05, 0.035, 0.02, 0.008).rotation.z = s * 0.5
  },
  (g) => {
    for (const s of [-1, 1]) {
      const a = group(g, s * 0.075, 0.045, 0, s * 0.5)
      lay(wool(g, fur, mesh(a, fur, new T.CapsuleGeometry(0.043, 0.13, 6, 14))), pi / 2)
      wool(g, pale, ball(a, pale, 0, 0.002, 0.108, 0.03, 0.03, 0.012, 12))
      ball(a, 0xf4efe4, 0, 0.01, -0.105, 0.03, 0.022, 0.024, 8)
    }
  },
  (g) => {
    for (const s of [-1, 1]) {
      const a = group(g, s * 0.085, 0.055, 0, -s * 0.3)
      lay(wool(g, fur, mesh(a, fur, new T.CapsuleGeometry(0.052, 0.09, 6, 14))), pi / 2)
      wool(g, fur, ball(a, fur, 0, 0.03, 0.09, 0.05, 0.075, 0.035, 14))
      wool(g, pale, ball(a, pale, 0, 0.035, 0.119, 0.034, 0.05, 0.01, 12))
    }
  },
]
const uniform = 0x2b4272
const key = (g: T.Object3D, metal: T.Material, i: number) => {
  // As large as a hand, or nobody would find it in the snow.
  const k = group(g, 0, 0.02, 0)
  const head = i % 3
  if (head === 0) ring(k, metal, 0, 0, -0.12, 0.045, 0.012, pi / 2)
  else if (head === 1) for (const [x, z] of [[-0.03, -0.12], [0.03, -0.12], [0, -0.155]]) ring(k, metal, x, 0, z, 0.024, 0.009, pi / 2)
  else {
    const q = ring(k, metal, 0, 0, -0.12, 0.045, 0.012, pi / 2, 0, 4)
    q.rotation.z = pi / 4
  }
  lay(cyl(k, metal, 0, 0, 0.02, 0.011, 0.011, 0.2, 12), pi / 2)
  for (const z of [-0.065, -0.05]) lay(cyl(k, metal, 0, 0, z, 0.017, 0.017, 0.008, 12), pi / 2)
  for (const [z, l] of [[0.075, 0.05], [0.098, 0.036], [0.116, 0.052]]) box(k, metal, l / 2, 0, z, l, 0.012, 0.012)
  lay(ring(k, chrome, 0.02, 0.004, -0.18, 0.028, 0.004), pi / 2)
  const tag = group(k, 0.05, 0, -0.215, 0.5)
  box(tag, [0xb23a34, 0x2f7a55, 0x35557f, 0xd6a23c, 0x7a4a8c][i % 5], 0, 0, 0, 0.05, 0.012, 0.075, 0.005)
  box(tag, page, 0, 0.007, 0, 0.034, 0.002, 0.05)
}
const disc = (g: T.Object3D, from: number, to: number) => {
  const outline: [number, number][] = [[0.018 * Math.cos(from), 0.018 * Math.sin(from)]]
  for (let k = 0; k <= 14; k++) {
    const a = from + ((to - from) * k) / 14,
      r = 0.19 * (k === 0 || k === 14 ? 0.96 : 1)
    outline.push([r * Math.cos(a), r * Math.sin(a)])
  }
  outline.push([0.018 * Math.cos(to), 0.018 * Math.sin(to)], [0.07 * Math.cos((from + to) / 2 + 0.25), 0.07 * Math.sin((from + to) / 2 + 0.25)].map((x) => x * 0.2) as [number, number])
  const vinyl = paint(0x121216, 0.2, 0.25)
  slab(g, vinyl, outline, 0.008, 0.004)
  for (let r = 0.085; r < 0.185; r += 0.014) {
    const a = mesh(g, 0x2a2a31, new T.RingGeometry(r, r + 0.0025, 20, 1, from + 0.05, to - from - 0.1).rotateX(-pi / 2), 0, 0.0135, 0)
    a.name = 'groove'
  }
  mesh(g, 0xb23a34, new T.RingGeometry(0.012, 0.066, 20, 1, from + 0.02, to - from - 0.04).rotateX(-pi / 2), 0, 0.0138, 0)
  mesh(g, 0xf0d8a0, new T.RingGeometry(0.05, 0.054, 20, 1, from + 0.02, to - from - 0.04).rotateX(-pi / 2), 0, 0.0142, 0)
}
const clue: Make[] = [
  // Who drank here, wrote here, smoked here, lost a button and left in a hurry?
  (g) => {
    cyl(g, ivory, 0, 0.008, 0, 0.09, 0.07, 0.014, 26)
    lathe(g, glass, 0, 0.016, 0, [[0.026, 0], [0.032, 0.02], [0.027, 0.055], [0.036, 0.1]], 22)
    cyl(g, 0x7a2f12, 0, 0.036, 0, 0.028, 0.025, 0.034, 20)
    box(g, 0xf7f7f2, 0.055, 0.024, 0.02, 0.02, 0.016, 0.02)
  },
  (g, i) => {
    const s = sheet(g, i, 0.2, 0.26)
    lines(s, 6, 0.022, 0.13)
    lay(cyl(g, 0xd6a23c, 0.09, 0.03, 0.02, 0.008, 0.008, 0.17, 6), pi / 2, 0.5)
  },
  (g) => {
    lay(wool(g, 0x7a2f3a, box(g, 0, 0, 0.05, 0, 0.1, 0.028, 0.15, 0.012)), 0, 0.2, 0.1)
    for (let k = 0; k < 4; k++) lay(wool(g, 0x7a2f3a, mesh(g, 0, new T.CapsuleGeometry(0.014, 0.06, 4, 10), -0.036 + k * 0.024, 0.052, 0.1)), pi / 2)
    lay(wool(g, 0x7a2f3a, mesh(g, 0, new T.CapsuleGeometry(0.014, 0.045, 4, 10), 0.062, 0.05, 0.02)), pi / 2, 0.8)
    wool(g, 0x5a2029, box(g, 0, 0, 0.05, -0.09, 0.112, 0.04, 0.05, 0.014))
  },
  (g) => {
    for (const [x, z, a] of [[0, 0, 0.3], [0.055, 0.03, 1.2]]) {
      const b = group(g, x, 0.012, z, a)
      cyl(b, brass, 0, 0, 0, 0.034, 0.034, 0.012, 20)
      ring(b, brass, 0, 0.007, 0, 0.03, 0.004, pi / 2)
      for (const q of [0, 1, 2, 3]) cyl(b, char, 0.01 * Math.cos(q * 1.571), 0.0065, 0.01 * Math.sin(q * 1.571), 0.004, 0.004, 0.004, 8)
    }
    pipe(g, 0x26406e, 0.003, [[0, 0.02, 0], [0.03, 0.035, -0.03], [0.07, 0.012, -0.05], [0.1, 0.008, 0]])
  },
  (g) => {
    box(g, 0x8a2f2a, 0, 0.012, 0, 0.1, 0.022, 0.075, 0.004)
    text(g, 'قهوه‌خانه', 0, 0.0245, 0, 0.09, 0.03, '#ffe2a0', -pi / 2)
    for (let k = 0; k < 4; k++) {
      const a = group(g, 0.09, 0.006, -0.03 + k * 0.022, 0.4 + k * 0.35)
      box(a, 0xd9b98a, 0, 0, 0, 0.075, 0.005, 0.005)
      ball(a, k === 1 ? char : 0xa3231f, 0.039, 0, 0, 0.006, 0.005, 0.005, 8)
    }
  },
]
const kinds: [RegExp, Make][] = [
  [/جوراب/, (g, i) => {
    const c = [0xa8323a, 0x2d6b63, 0xc98a2e][i % 3]
    const leg = wool(g, c, pipe(g, 0, 0.046, [[-0.1, 0.05, -0.1], [-0.1, 0.05, 0.02], [-0.075, 0.05, 0.1], [0, 0.05, 0.13], [0.09, 0.05, 0.135]], 24))
    leg.scale.y = 0.72
    wool(g, 0xf0e4cc, ball(g, 0, 0.1, 0.037, 0.135, 0.05, 0.034, 0.047, 16))
    wool(g, 0xf0e4cc, ball(g, 0, -0.082, 0.037, 0.1, 0.05, 0.034, 0.05, 16))
    lay(wool(g, 0xf0e4cc, cyl(g, 0, -0.1, 0.037, -0.115, 0.054, 0.05, 0.06, 20)), pi / 2).scale.z = 0.74
    for (const z of [-0.06, -0.03, 0]) lay(wool(g, 0xf0e4cc, ring(g, 0, -0.1, 0.036, z, 0.0445, 0.004))).scale.y = 0.74
  }],
  [/هیزم/, (g, _, m) => {
    for (const [x, y] of [[-0.11, 0.055], [0, 0.055], [0.11, 0.055], [-0.055, 0.15], [0.055, 0.15], [0, 0.245]]) {
      const r = 0.05 + 0.006 * Math.sin(x * 40 + y * 9)
      lay(cyl(g, 0x5b3d28, x, y, 0, r, r * 0.94, 0.42, 9), pi / 2, 0.12 * Math.sin(x * 60 + y * 30))
      for (const s of [-1, 1]) {
        lay(cyl(g, 0xd9b27c, x, y, s * 0.2105, r * 0.88, r * 0.88, 0.004, 9), pi / 2)
        lay(ring(g, 0xa97a48, x, y, s * 0.213, r * 0.5, 0.003))
      }
    }
    for (const z of [-0.11, 0.11]) {
      const q: number[][] = [[-0.17, 0.05, z], [-0.115, 0.17, z], [-0.02, 0.297, z], [0.02, 0.297, z], [0.115, 0.17, z], [0.17, 0.05, z], [0.1, -0.002, z], [-0.1, -0.002, z], [-0.17, 0.05, z]]
      pipe(g, 0xcbb07a, 0.008, q, 40)
    }
    box(g, m.wood, 0.03, 0.01, 0.02, 0.26, 0.016, 0.05, 0.004)
  }],
  [/گالن/, (g) => {
    const red = paint(0xb02a22, 0.38, 0.2)
    box(g, red, 0, 0.165, 0, 0.26, 0.31, 0.13, 0.026)
    for (const s of [-1, 1]) for (const a of [-1, 1]) lay(box(g, 0x8a1d18, 0, 0.16, s * 0.066, 0.28, 0.016, 0.008, 0.003), 0, 0, a * 0.84)
    for (const x of [-0.05, 0, 0.05]) box(g, red, x, 0.352, 0, 0.018, 0.02, 0.1, 0.006)
    for (const z of [-0.045, 0.045]) box(g, red, 0, 0.335, z, 0.12, 0.05, 0.014, 0.005)
    lay(cyl(g, char, 0.105, 0.34, 0, 0.028, 0.028, 0.05, 14), 0, 0, -0.5)
    box(g, 0xf0d26a, 0, 0.16, 0.071, 0.13, 0.075, 0.004, 0.002)
    text(g, 'نفت', 0, 0.16, 0.0745, 0.14, 0.07)
  }],
  [/حلب/, (g) => {
    const tin = paint(0x9fb0b4, 0.34, 0.75)
    box(g, tin, 0, 0.16, 0, 0.23, 0.32, 0.23, 0.012)
    for (const y of [0.012, 0.31]) box(g, chrome, 0, y, 0, 0.24, 0.016, 0.24, 0.006)
    box(g, 0x2f5f94, 0, 0.16, 0, 0.234, 0.17, 0.234, 0.008)
    text(g, 'نفت سفید', 0, 0.175, 0.1185, 0.21, 0.07, '#fff0c0')
    for (const s of [-1, 1]) text(g, 'نفت', s * 0.1185, 0.175, 0, 0.17, 0.07, '#fff0c0', 0, s * pi / 2)
    cyl(g, char, 0.065, 0.33, 0.065, 0.024, 0.024, 0.03, 14)
    pipe(g, iron, 0.006, [[-0.08, 0.318, 0], [-0.06, 0.36, 0], [0.02, 0.36, 0], [0.04, 0.318, 0]])
  }],
  [/آچار/, (g, i) => {
    if (i % 3 === 0) {
      // The handle.
      slab(g, chrome, [[-0.19, -0.018], [0.13, -0.022], [0.17, -0.034], [0.2, -0.02], [0.2, 0.02], [0.17, 0.034], [0.13, 0.022], [-0.19, 0.018], [-0.21, 0]], 0.024, 0.008)
      box(g, 0xb02a22, -0.06, 0.02, 0, 0.2, 0.034, 0.05, 0.012)
      ring(g, chrome, -0.2, 0.02, 0, 0.018, 0.007, pi / 2)
    } else if (i % 3 === 1) {
      // The jaws.
      slab(g, chrome, [[-0.12, -0.03], [-0.02, -0.035], [0.02, -0.1], [0.13, -0.095], [0.13, -0.045], [0.055, -0.035], [0.055, 0.035], [0.13, 0.045], [0.12, 0.095], [0.02, 0.1], [-0.02, 0.035], [-0.12, 0.03]], 0.036, 0.004)
      for (let k = 0; k < 6; k++) box(g, iron, 0.066 + k * 0.012, 0.023, -0.043, 0.005, 0.038, 0.008)
    } else {
      // The worm screw without which nothing holds.
      lay(cyl(g, brass, 0, 0.04, 0, 0.03, 0.03, 0.16, 18), 0, 0, pi / 2)
      for (let k = 0; k < 9; k++) lay(ring(g, brass, -0.066 + k * 0.016, 0.04, 0, 0.032, 0.006), 0, pi / 2 + 0.12)
      lay(cyl(g, chrome, 0.1, 0.04, 0, 0.044, 0.044, 0.04, 6), 0, 0, pi / 2)
    }
  }],
  [/کنجد/, (g) => {
    sack(g, 0xb99a68, (g, y) => {
      ball(g, 0xe9d6a6, 0, y - 0.012, 0, 0.112, 0.04, 0.112, 18)
      for (let k = 0; k < 40; k++) lay(ball(g, k % 3 ? 0xf6e8c2 : 0xd9bd84, 0.1 * Math.sqrt(k / 40) * Math.cos(k * 2.4), y + 0.028 - 0.03 * (k / 40), 0.1 * Math.sqrt(k / 40) * Math.sin(k * 2.4), 0.01, 0.005, 0.006, 6), 0, k)
    })
    box(g, page, 0, 0.14, 0.158, 0.13, 0.07, 0.008, 0.003)
    text(g, 'کنجد', 0, 0.14, 0.1635, 0.14, 0.065)
  }],
  [/زغال/, (g) => {
    sack(g, 0x5a4a3a, (g, y) => {
      for (let k = 0; k < 11; k++) {
        const r = 0.085 * Math.sqrt(k / 11)
        const a = mesh(g, 0x1d1d20, new T.DodecahedronGeometry(0.036 + 0.008 * Math.sin(k * 5), 0).toNonIndexed(), r * Math.cos(k * 2.4), y + 0.02 - r * 0.25, r * Math.sin(k * 2.4))
        a.rotation.set(k, k * 2, 0)
      }
    })
    const lump = mesh(g, 0x1d1d20, new T.DodecahedronGeometry(0.036, 0).toNonIndexed(), 0.19, 0.03, 0.08)
    lump.rotation.set(1, 2, 0)
    text(g, 'زغال', 0, 0.14, 0.166, 0.17, 0.08, '#f0dfb4')
  }],
  [/فیوز/, (g) => {
    // A ceramic screw-in fuse, the kind every old Iranian meter box has.
    const y = 0.055
    lay(cyl(g, ivory, 0, y, 0, 0.052, 0.052, 0.13, 24), 0, 0, pi / 2)
    for (const s of [-1, 1]) {
      lay(cyl(g, brass, s * 0.085, y, 0, 0.047, 0.047, 0.05, 24), 0, 0, pi / 2)
      lay(cyl(g, brass, s * 0.122, y, 0, 0.02, 0.02, 0.03, 16), 0, 0, pi / 2)
    }
    lay(cyl(g, 0xb02a22, 0, y, 0, 0.0535, 0.0535, 0.02, 24), 0, 0, pi / 2)
    text(g, '۲۵ آمپر', 0, y + 0.053, 0.012, 0.1, 0.028, '#a3231f', -pi / 2)
  }],
  [/نقشه/, (g, i) => {
    const s = sheet(g, 0, 0.3, 0.26)
    const q = i % 4
    for (const [x, z, w, d] of [[-0.02, 0, 0.27, 0.012], [0.05 - q * 0.03, 0, 0.012, 0.22], [-0.09 + q * 0.02, 0.05, 0.012, 0.11]]) box(s, 0xb98a4a, x, 0.02, z, w, 0.002, d)
    for (let k = 0; k < 5; k++) box(s, [0x6d8fa8, 0xa86d5a, 0x7a9a6a][(k + q) % 3], -0.1 + k * 0.05, 0.021, k % 2 ? -0.06 : 0.055, 0.03, 0.002, 0.036)
    if (q === 1) for (const a of [-1, 1]) lay(box(s, 0xc0211c, 0.09, 0.023, -0.06, 0.06, 0.003, 0.01), 0, a * 0.78)
    for (let k = 0; k < 4; k++) box(s, 0xc0211c, -0.1 + k * 0.045, 0.0225, 0.02 - k * 0.02, 0.024, 0.002, 0.006)
  }],
  [/سیم مسی/, (g) => {
    for (let k = 0; k < 9; k++) ring(g, copper, 0.004 * Math.sin(k * 2), 0.014 + 0.0105 * k, 0.004 * Math.cos(k * 3), 0.115 + 0.006 * Math.sin(k * 1.7), 0.0065, pi / 2, 0, 34)
    for (const a of [0.4, 2.5, 4.6]) ring(g, char, 0.115 * Math.cos(a), 0.056, 0.115 * Math.sin(a), 0.052, 0.006, 0, -a, 14).scale.x = 0.4
    pipe(g, copper, 0.0065, [[0.11, 0.1, 0], [0.16, 0.12, 0.05], [0.19, 0.06, 0.12], [0.2, 0.01, 0.17]])
  }],
  [/دارو/, (g) => {
    box(g, 0xf4f4f0, 0, 0.1, 0, 0.3, 0.2, 0.19, 0.012)
    box(g, 0xb9c4c8, 0, 0.142, 0, 0.304, 0.005, 0.194)
    for (const [w, h] of [[0.11, 0.034], [0.034, 0.11]]) box(g, 0xc4231f, 0, 0.095, 0.0955, w, h, 0.004)
    for (const [w, h] of [[0.1, 0.03], [0.03, 0.1]]) box(g, 0xc4231f, 0, 0.2, 0, w, 0.004, h)
    for (const x of [-0.1, 0.1]) box(g, chrome, x, 0.142, 0.098, 0.03, 0.04, 0.008, 0.002)
    pipe(g, char, 0.009, [[-0.06, 0.2, 0], [-0.045, 0.235, 0], [0.045, 0.235, 0], [0.06, 0.2, 0]])
  }],
  [/پتو/, (g, i) => {
    const [a, b] = [[0xa3373a, 0xe9cf9a], [0x2f5f73, 0xe3e0cf], [0x6b7a3c, 0xe9d9a0], [0x7a4570, 0xf0d9c4], [0xb8702c, 0x3b2f2a]][i % 5]
    for (let k = 0; k < 4; k++) {
      wool(g, a, box(g, 0, 0.004 * (k % 2), 0.032 + k * 0.056, 0, 0.4 - k * 0.008, 0.058, 0.29, 0.026))
      for (const x of [-0.14, -0.1, 0.1, 0.14]) wool(g, b, box(g, 0, x, 0.032 + k * 0.056, 0, 0.018, 0.0595, 0.292, 0.026))
    }
    for (let k = 0; k < 16; k++) box(g, b, -0.18 + k * 0.024, 0.2, 0.158, 0.005, 0.045, 0.004)
  }],
  [/خپل/, (g, i) => teddy[i % 4](g)],
  [/لامپ/, (g) => {
    cyl(g, char, 0, 0.045, 0, 0.055, 0.055, 0.05, 22)
    for (let k = 0; k < 7; k++) cyl(g, chrome, 0.034 * Math.cos(k * 0.785), 0.011, 0.034 * Math.sin(k * 0.785), 0.005, 0.005, 0.024, 6)
    cyl(g, 0x6f747c, 0, 0.125, 0, 0.026, 0.026, 0.085, 14)
    for (const y of [0.085, 0.17]) cyl(g, ivory, 0, y, 0, 0.04, 0.04, 0.005, 18)
    for (let k = 0; k < 4; k++) cyl(g, chrome, 0.034 * Math.cos(k * 1.571), 0.127, 0.034 * Math.sin(k * 1.571), 0.003, 0.003, 0.088, 6)
    mesh(g, new T.MeshBasicMaterial({ color: 0xff8a34, toneMapped: false }), new T.SphereGeometry(0.012, 10, 8), 0, 0.182, 0)
    lathe(g, glass, 0, 0.068, 0, [[0.05, 0], [0.054, 0.02], [0.054, 0.12], [0.044, 0.155], [0.016, 0.172], [0.006, 0.19]], 24)
  }],
  [/آنتن/, (g, i) => {
    const rod = (x: number, y: number, z: number, l: number, r: number, turn = 0) => lay(cyl(g, chrome, x, y, z, r, r, l, 10), 0, turn, pi / 2)
    if (i % 5 === 0) {
      rod(0, 0.022, 0, 0.5, 0.013)
      for (const [x, l] of [[-0.2, 0.34], [-0.06, 0.28], [0.08, 0.22], [0.2, 0.16]]) lay(cyl(g, chrome, x, 0.038, 0, 0.007, 0.007, l, 8), pi / 2)
    } else if (i % 5 === 1) {
      // The folded dipole with its junction box.
      for (const z of [-0.035, 0.035]) rod(0, 0.022, z, 0.38, 0.009)
      for (const s of [-1, 1]) lay(mesh(g, chrome, new T.TorusGeometry(0.035, 0.009, 8, 14, pi), s * 0.19, 0.022, 0), pi / 2, 0, -s * pi / 2)
      box(g, char, 0, 0.03, 0.035, 0.08, 0.05, 0.05, 0.008)
      pipe(g, char, 0.007, [[0, 0.03, 0.06], [0.04, 0.012, 0.12], [-0.03, 0.01, 0.17], [0.03, 0.01, 0.2]])
    } else if (i % 5 === 2) {
      // The mast clamp.
      cyl(g, iron, 0, 0.1, 0, 0.022, 0.022, 0.2, 14)
      box(g, chrome, 0, 0.11, 0.03, 0.11, 0.09, 0.012, 0.004)
      for (const s of [-1, 1]) for (const y of [0.085, 0.135]) lay(cyl(g, iron, s * 0.042, y, 0.045, 0.012, 0.012, 0.016, 6), pi / 2)
      for (const y of [0.085, 0.135]) lay(mesh(g, chrome, new T.TorusGeometry(0.04, 0.006, 6, 14, pi), 0, y, 0.025), pi / 2, 0, pi)
    } else if (i % 5 === 3) {
      // The reflector grid.
      for (let k = 0; k < 6; k++) rod(0, 0.018, -0.13 + k * 0.052, 0.36, 0.006)
      for (const x of [-0.12, 0.12]) lay(cyl(g, chrome, x, 0.03, 0, 0.009, 0.009, 0.32, 8), pi / 2)
    } else {
      rod(0, 0.02, 0, 0.32, 0.012, 0.3)
      rod(0.05, 0.034, 0.03, 0.34, 0.007, 1.4)
      for (let k = 0; k < 3; k++) ring(g, char, -0.02, 0.012 + k * 0.012, -0.08, 0.06, 0.006, pi / 2)
    }
  }],
  [/تکهٔ صفحه/, (g, i) => disc(g, (i % 5) * 1.257 + 0.04, (i % 5) * 1.257 + 1.2)],
  [/جلد صفحه/, (g, i) => {
    const [a, b] = [[0x8a2f3a, 0xf0cf8a], [0x24536b, 0xf2e6c8], [0x3f5a34, 0xf0d890], [0x5a3560, 0xf4d9d0]][i % 4]
    const s = group(g, 0, 0, 0)
    lay(s, -0.24)
    s.position.y = 0.005
    box(s, a, 0, 0.18, 0, 0.36, 0.36, 0.014, 0.003)
    lay(cyl(s, 0x121216, 0.075, 0.18, -0.001, 0.165, 0.165, 0.006, 40), pi / 2)
    lay(cyl(s, b, 0, 0.205, 0.008, 0.105, 0.105, 0.002, 32), pi / 2)
    lay(cyl(s, a, 0, 0.205, 0.0095, 0.075, 0.075, 0.002, 32), pi / 2)
    text(s, 'گرامافون', 0, 0.205, 0.0115, 0.15, 0.045, '#fff0c0')
    box(s, b, 0, 0.065, 0.008, 0.28, 0.006, 0.002)
    text(s, 'صفحهٔ ' + ['اول', 'دوم', 'سوم', 'چهارم'][i % 4], 0, 0.038, 0.0085, 0.2, 0.05, '#fff0c0')
    box(g, a, 0, 0.09, -0.07, 0.03, 0.18, 0.006).rotation.x = 0.4
  }],
  [/یادداشت/, (g, i) => {
    const s = sheet(g, i, 0.2, 0.27)
    lines(s, 7, 0.022, 0.14)
    text(s, String(['۴؟', '۷؟', '۲؟', '۹!', '۰؟'][i % 5]), 0.05, 0.024, -0.1, 0.09, 0.05, '#c0211c', -pi / 2)
    const c = mesh(g, page, new T.IcosahedronGeometry(0.045, 1).toNonIndexed(), 0.16, 0.04, 0.06)
    const p = c.geometry.attributes.position
    for (let k = 0; k < p.count; k++) {
      const f = 0.85 + 0.25 * Math.sin(p.getX(k) * 190 + p.getY(k) * 130)
      p.setXYZ(k, p.getX(k) * f, p.getY(k) * f, p.getZ(k) * f)
    }
    c.geometry.computeVertexNormals()
  }],
  [/رسید/, (g, i) => {
    const s = sheet(g, i, 0.19, 0.34)
    text(s, 'رسید بخاری', 0, 0.026, -0.125, 0.18, 0.05, '#2c3440', -pi / 2)
    lines(s, 5, 0.022, 0.14, -0.07)
    ring(s, 0xc0211c, 0.035, 0.026, 0.085, 0.032, 0.003, pi / 2)
    // A small stove, drawn on every one of them.
    box(s, 0x8a2f2a, -0.045, 0.0245, 0.085, 0.05, 0.002, 0.04)
    for (let k = 0; k < 3; k++) box(s, 0xf0c05a, -0.045, 0.026, 0.076 + k * 0.009, 0.036, 0.002, 0.003)
  }],
  [/سرنخ/, (g, i, m) => clue[i % clue.length](g, i, m)],
  [/پشت قاب/, (g, i, m) => {
    const f = group(g, 0, 0.02, -0.02)
    lay(f, -0.16)
    for (const s of [-1, 1]) {
      box(f, m.wood, s * 0.135, 0.17, 0, 0.034, 0.34, 0.028, 0.004)
      box(f, m.wood, 0, 0.17 + s * 0.155, 0, 0.3, 0.034, 0.028, 0.004)
    }
    box(f, 0xb99a68, 0, 0.17, -0.004, 0.25, 0.29, 0.008)
    const e = group(f, 0.03, 0.16, 0.012)
    lay(e, pi / 2, 0, 0.16)
    envelope(e, i, page, 0, 0)
    e.scale.setScalar(0.8)
  }],
  [/^نامه/, (g, i) => {
    envelope(g, i, page, 0, 0.012, 0.2)
    envelope(g, i + 1, 0xe9dcc0, 0.03, 0.03, -0.25)
  }],
  [/شیر برنجی/, (g) => {
    valve(g)
    wheel(g, brass, 0.245, 0.072)
  }],
  [/دستهٔ شیر/, (g, i) => {
    const red = paint([0xb02a22, 0x2f5f94, 0x3f7a4a, 0xc98a2e, 0x6d4a8a][i % 5], 0.35, 0.35)
    wheel(g, red, 0.02, 0.135)
    cyl(g, brass, 0, 0.03, 0, 0.018, 0.018, 0.045, 6)
  }],
  [/پمپ/, (g, i) => {
    const blue = paint(0x2d5f86, 0.42, 0.45)
    if (i % 4 === 0) {
      // Motor with its cooling fins.
      lay(cyl(g, blue, 0, 0.12, 0, 0.085, 0.085, 0.26, 24), 0, 0, pi / 2)
      for (let k = 0; k < 10; k++) lay(cyl(g, blue, -0.1 + k * 0.022, 0.12, 0, 0.1, 0.1, 0.006, 24), 0, 0, pi / 2)
      lay(cyl(g, chrome, 0.17, 0.12, 0, 0.014, 0.014, 0.1, 12), 0, 0, pi / 2)
      box(g, char, 0, 0.225, 0, 0.09, 0.05, 0.07, 0.008)
      box(g, iron, 0, 0.012, 0, 0.2, 0.024, 0.15, 0.005)
    } else if (i % 4 === 1) {
      // The snail-shaped housing.
      lay(cyl(g, blue, 0, 0.13, 0, 0.13, 0.13, 0.08, 28), pi / 2)
      lay(cyl(g, iron, 0, 0.13, 0.05, 0.05, 0.05, 0.04, 20), pi / 2)
      cyl(g, blue, 0.095, 0.22, 0, 0.034, 0.034, 0.14, 16)
      cyl(g, iron, 0.095, 0.29, 0, 0.056, 0.056, 0.018, 16)
      for (let k = 0; k < 6; k++) lay(cyl(g, chrome, 0.105 * Math.cos(k * 1.047), 0.13 + 0.105 * Math.sin(k * 1.047), 0.044, 0.01, 0.01, 0.014, 6), pi / 2)
    } else if (i % 4 === 2) {
      // The impeller.
      cyl(g, brass, 0, 0.012, 0, 0.13, 0.13, 0.014, 30)
      cyl(g, brass, 0, 0.04, 0, 0.032, 0.036, 0.06, 18)
      for (let k = 0; k < 7; k++) {
        const b = group(g, 0, 0.036, 0, k * 0.898)
        const w = mesh(b, brass, new T.TorusGeometry(0.075, 0.007, 6, 12, 1.5), 0.085, 0, -0.045)
        w.rotation.set(pi / 2, 0, 1.2)
        w.scale.z = 4
      }
    } else {
      // The gauge and its elbow.
      cyl(g, iron, 0, 0.05, 0, 0.03, 0.03, 0.1, 14)
      cyl(g, brass, 0, 0.11, 0, 0.018, 0.018, 0.05, 6)
      lay(cyl(g, chrome, 0, 0.2, 0, 0.08, 0.08, 0.045, 28), pi / 2)
      lay(cyl(g, 0xf7f5ec, 0, 0.2, 0.0235, 0.07, 0.07, 0.002, 28), pi / 2)
      for (let k = 0; k < 9; k++) {
        const a = -0.6 + k * 0.54
        lay(box(g, k > 6 ? 0xc0211c : char, 0.057 * Math.cos(a), 0.2 + 0.057 * Math.sin(a), 0.0255, 0.014, 0.004, 0.002), 0, 0, a)
      }
      lay(box(g, 0xc0211c, 0.018, 0.216, 0.027, 0.055, 0.005, 0.002), 0, 0, 0.72)
    }
  }],
  [/ردپا/, (g, i) => {
    // One boot after the other, pressed into the snow.
    const shade = 0x6f86a6,
      deep = 0x4c607e
    for (const [k, s] of [-1, 1].entries()) {
      const b = group(g, s * 0.1, 0, k ? 0.17 : -0.17, -s * 0.09 + 0.02 * i)
      b.scale.setScalar(1.05)
      slab(b, 0xe6effa, [[-0.066, 0.19], [0.066, 0.19], [0.083, 0.06], [0.064, -0.05], [0.072, -0.17], [0, -0.205], [-0.072, -0.17], [-0.06, -0.05], [-0.075, 0.06]], 0.003, 0, true)
      slab(b, shade, [[-0.036, 0.16], [0.036, 0.16], [0.056, 0.06], [0.036, -0.03], [-0.032, -0.03], [-0.05, 0.06]], 0.002, 0.003, true)
      slab(b, shade, [[-0.042, -0.08], [0.042, -0.08], [0.044, -0.15], [0, -0.172], [-0.044, -0.15]], 0.002, 0.003, true)
      for (let j = 0; j < 6; j++) box(b, deep, 0.002, 0.0055, -0.135 + j * 0.03, 0.062 - 0.01 * Math.abs(j - 2.5), 0.002, 0.009)
      for (let j = 0; j < 3; j++) box(b, deep, 0, 0.0055, 0.1 + j * 0.022, 0.058, 0.002, 0.009)
    }
  }],
  [/بارنامه/, (g, i) => {
    const s = sheet(g, i, 0.25, 0.34)
    text(s, 'بارنامه', 0, 0.026, -0.135, 0.17, 0.055, '#2c3440', -pi / 2)
    for (let k = 0; k < 7; k++) box(s, ink, 0, 0.0225, -0.095 + k * 0.03, 0.21, 0.002, 0.003)
    for (const x of [-0.105, -0.03, 0.04, 0.105]) box(s, ink, x, 0.0225, -0.005, 0.003, 0.002, 0.18)
    box(s, 0x2f5f94, 0.06, 0.028, 0.125, 0.07, 0.002, 0.035)
  }],
  [/دکمه و هویج/, (g, i) => {
    const c = group(g, 0.02, 0.035, 0, 0.6 + i)
    lay(mesh(c, 0xe8761e, new T.ConeGeometry(0.036, 0.27, 16)), pi / 2)
    ball(c, 0xe8761e, 0, 0, -0.135, 0.036, 0.036, 0.02, 14)
    for (const z of [-0.09, -0.04, 0.01, 0.06]) lay(ring(c, 0xb9551a, 0, 0, z, 0.0365 * ((0.135 - z) / 0.27) + 0.0005, 0.0022))
    for (let k = 0; k < 6; k++) lay(mesh(c, 0x4c8a3a, new T.ConeGeometry(0.007, 0.11, 6), 0.018 * Math.cos(k), 0.01 + 0.014 * Math.sin(k), -0.19), -pi / 2 + 0.3 * Math.sin(k), 0, 0.5 * Math.cos(k))
    for (const [x, z, r] of [[-0.11, 0.06, 0.036], [-0.13, -0.04, 0.03]]) {
      cyl(g, char, x, 0.01, z, r, r, 0.014, 20)
      ring(g, 0x33333a, x, 0.018, z, r * 0.86, 0.005, pi / 2)
      for (let k = 0; k < 4; k++) cyl(g, 0x8a8a92, x + 0.011 * Math.cos(k * 1.571 + 0.78), 0.018, z + 0.011 * Math.sin(k * 1.571 + 0.78), 0.0045, 0.0045, 0.002, 8)
    }
  }],
  [/یونیفرم/, (g, i) => {
    if (i % 3 === 0) {
      // The cap.
      cyl(g, uniform, 0, 0.055, -0.01, 0.115, 0.1, 0.075, 28)
      const top = cyl(g, uniform, 0, 0.115, 0, 0.165, 0.118, 0.05, 30)
      top.rotation.x = -0.1
      ball(g, uniform, 0, 0.138, 0.002, 0.16, 0.02, 0.16, 24)
      cyl(g, char, 0, 0.035, -0.01, 0.108, 0.108, 0.026, 28)
      const peak = mesh(g, char, new T.CylinderGeometry(0.155, 0.155, 0.008, 24, 1, false, -0.95, 1.9), 0, 0.032, 0.0)
      peak.rotation.x = 0.1
      lay(cyl(g, brass, 0, 0.085, 0.1, 0.026, 0.026, 0.01, 6), pi / 2)
    } else if (i % 3 === 1) {
      // The jacket, folded, buttons up.
      box(g, uniform, 0, 0.045, 0, 0.34, 0.085, 0.27, 0.03)
      box(g, 0x223559, 0, 0.09, 0, 0.32, 0.03, 0.25, 0.014)
      for (const s of [-1, 1]) lay(box(g, 0x1b2a49, s * 0.045, 0.108, -0.07, 0.045, 0.012, 0.12, 0.005), 0, s * 0.5)
      for (let k = 0; k < 4; k++) cyl(g, brass, 0, 0.11, -0.03 + k * 0.042, 0.011, 0.011, 0.012, 14)
      for (const s of [-1, 1]) {
        box(g, brass, s * 0.115, 0.107, -0.08, 0.05, 0.01, 0.024, 0.004)
        box(g, 0x1b2a49, s * 0.09, 0.107, 0.045, 0.07, 0.008, 0.05, 0.004)
      }
    } else {
      // The belt, rolled up around its buckle.
      for (let k = 0; k < 4; k++) mesh(g, 0x2a1c14, new T.CylinderGeometry(0.05 + k * 0.012, 0.05 + k * 0.012, 0.05, 30, 1, true), 0, 0.03, 0)
      const lid = mesh(g, 0x2a1c14, new T.RingGeometry(0.048, 0.087, 30).rotateX(-pi / 2), 0, 0.055, 0)
      lid.name = 'edge'
      box(g, 0x2a1c14, 0.05, 0.03, 0.087, 0.16, 0.05, 0.008, 0.003)
      for (const s of [-1, 1]) {
        box(g, brass, 0.13 + s * 0.028, 0.03, 0.093, 0.009, 0.066, 0.009, 0.002)
        box(g, brass, 0.13, 0.03 + s * 0.029, 0.093, 0.064, 0.009, 0.009, 0.002)
      }
      box(g, brass, 0.12, 0.03, 0.098, 0.05, 0.006, 0.005)
    }
  }],
  [/کلاف/, (g, i) => {
    const c = [0xb8323c, 0x2f6f7a, 0xd39a2e, 0x6d4a8a][i % 4]
    wool(g, c, ball(g, 0, 0, 0.105, 0, 0.103, 0.103, 0.103, 22))
    for (let k = 0; k < 14; k++) wool(g, new T.Color(c).multiplyScalar(k % 2 ? 1.18 : 0.86).getHex(), ring(g, 0, 0, 0.105, 0, 0.104, 0.0055, k * 0.71, k * 1.33, 30))
    wool(g, c, pipe(g, 0, 0.0055, [[0.08, 0.04, 0.05], [0.14, 0.008, 0.08], [0.2, 0.006, 0.02], [0.24, 0.006, 0.09], [0.29, 0.006, 0.05]], 24))
    for (const s of [-1, 1]) {
      const n = group(g, 0, 0.12, 0, s * 0.5)
      n.rotation.set(-0.7, s * 0.6, 0, 'YXZ')
      cyl(n, 0xe0c08a, 0, 0.02, 0, 0.006, 0.006, 0.36, 8)
      ball(n, 0x7a3a22, 0, 0.2, 0, 0.014)
    }
  }],
  [/پوشه/, (g, i) => {
    const c = [0xc79a4a, 0x8f3b33, 0x3f6a8a, 0x5a7a48, 0xb8863a][i % 5]
    box(g, c, 0, 0.006, 0, 0.27, 0.008, 0.36, 0.002)
    for (let k = 0; k < 4; k++) box(g, page, 0.004 * k, 0.014 + k * 0.004, 0.003 * k, 0.24, 0.003, 0.33).rotation.y = 0.02 * (k - 1.5)
    const lid = box(g, c, 0, 0.034, 0, 0.27, 0.006, 0.36, 0.002)
    lid.rotation.z = 0.035
    box(g, c, 0.09, 0.03, -0.19, 0.08, 0.006, 0.03, 0.002)
    const stamp = group(g, 0, 0.041, -0.03, 0.18)
    for (const s of [-1, 1]) {
      box(stamp, 0xc0211c, 0, 0, s * 0.036, 0.2, 0.002, 0.005)
      box(stamp, 0xc0211c, s * 0.1, 0, 0, 0.005, 0.002, 0.076)
    }
    text(stamp, 'محرمانه', 0, 0.002, 0, 0.19, 0.064, '#c0211c', -pi / 2)
    ring(g, char, 0, 0.037, 0.13, 0.012, 0.003, pi / 2)
  }],
  [/انار/, (g, i) => {
    const skin = paint([0xa8182a, 0xb5272b, 0x98142c][i % 3], 0.34, 0.05)
    lathe(g, skin, 0, 0, 0, [[0, 0], [0.05, 0.006], [0.092, 0.045], [0.1, 0.09], [0.088, 0.135], [0.05, 0.168], [0.026, 0.178], [0.022, 0.192]], 24)
    for (let k = 0; k < 6; k++) {
      const a = k * 1.047
      const p = mesh(g, skin, new T.ConeGeometry(0.013, 0.036, 5), 0.026 * Math.cos(a), 0.205, 0.026 * Math.sin(a))
      p.rotation.set(0.45 * Math.sin(a), 0, -0.45 * Math.cos(a))
    }
    ball(g, 0xe9bd4a, 0, 0.19, 0, 0.016, 0.008, 0.016, 10)
    if (i % 2) {
      // This one has burst open in the frost.
      const o = group(g, 0, 0.09, 0, 0.5)
      ball(o, 0xf0d9a8, 0, 0, 0.055, 0.052, 0.052, 0.05, 16)
      for (let k = 0; k < 19; k++) ball(o, 0xc01230, 0.04 * Math.sqrt(k / 19) * Math.cos(k * 2.4), 0.04 * Math.sqrt(k / 19) * Math.sin(k * 2.4), 0.1 - 0.02 * (k / 19), 0.0095, 0.0095, 0.012, 8)
    }
    ball(g, 0xeef5ff, 0.01, 0.158, -0.012, 0.058, 0.02, 0.055, 14)
  }],
  [/کلید/, (g, i) => key(g, [brass, chrome, copper][i % 3], i)],
  [/آستین/, (g, i) => {
    const c = [0x35557f, 0x8a2f2a, 0x3f6a4a, 0x2b2f3a, 0xb8702c, 0x5a4a74][i % 6],
      cloth = paint(c, 0.62, 0.02)
    // Padded rings, and a cut that Pezeshkian made with his own scissors.
    const spine = (f: number) => [-0.2 + 0.36 * f, 0.075 - 0.01 * f, 0.09 * Math.sin(f * 2.4)] as const
    for (let k = 0; k < 6; k++) {
      const [x, y, z] = spine(k / 5)
      const r = 0.078 - 0.0045 * k
      lay(ball(g, cloth, x, y, z, 0.048, r, r, 18), 0, -0.35 + k * 0.16)
    }
    lay(cyl(g, char, 0.198, 0.062, 0.05, 0.048, 0.05, 0.05, 18), 0, 0.5, pi / 2)
    lay(cyl(g, 0xf0ead8, -0.236, 0.075, -0.016, 0.066, 0.066, 0.014, 18), 0, -0.35, pi / 2)
    for (let k = 0; k < 9; k++) {
      const a = k * 0.698
      lay(mesh(g, 0xf7f2e6, new T.ConeGeometry(0.012, 0.04, 5), -0.252, 0.075 + 0.05 * Math.sin(a), -0.02 + 0.05 * Math.cos(a)), 0, 0, pi / 2)
    }
  }],
]
/** The n-th piece of whatever a step asks for. */
export function thing(what: string, i: number, m: Mats) {
  const g = new T.Group()
  const make = kinds.find(([name]) => name.test(what))?.[1]
  if (make) make(g, i, m)
  else box(g, m.wood, 0, 0.12, 0, 0.34, 0.24, 0.26, 0.02)
  // Flat shapes and plain lumps come without the threads that the merge expects.
  g.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    const geo = o.geometry as T.BufferGeometry
    if (!geo.attributes.uv) geo.setAttribute('uv', new T.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2))
  })
  return bake(g)
}
export const known = (what: string) => kinds.some(([name]) => name.test(what))
