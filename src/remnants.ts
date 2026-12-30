import * as T from 'three'
import {
  ball,
  box,
  brass,
  canvas,
  contact,
  cyl,
  group,
  ivory,
  lathe,
  mesh,
  paint,
  pi,
  pipe,
  ring,
  v,
} from './kit'

const { sin, cos, exp } = Math

/** Faded kilim. The flower guards and stepped medallions are woven under a
 * discontinuous crust of snow, so the crust follows the same folds. */
function kilim(random: () => number) {
  return canvas(768, 512, (c) => {
    const ink = '#302437',
      indigo = '#19394c',
      rust = '#a34a37',
      madder = '#70292a',
      wool = '#e3c49a',
      ochre = '#c18c4f',
      teal = '#4c8280'
    const rect = (i: number, color: string) => {
      c.fillStyle = color
      c.fillRect(i, i, 768 - i * 2, 512 - i * 2)
    }
    const polygon = (x: number, y: number, r: number, n: number, inner: number, color: string) => {
      c.fillStyle = color
      c.beginPath()
      for (let i = 0; i < 2 * n; i++) {
        const angle = (i * pi) / n,
          d = i % 2 ? r * inner : r
        c.lineTo(x + cos(angle) * d, y + sin(angle) * d)
      }
      c.closePath()
      c.fill()
    }
    function rosette(x: number, y: number, r: number, petals: string) {
      polygon(x, y, r, 8, 0.56, ink)
      polygon(x, y, r * 0.9, 8, 0.48, petals)
      polygon(x, y, r * 0.39, 8, 0.81, madder)
      polygon(x, y, r * 0.21, 6, 0.74, wool)
    }
    function medallion(x: number, y: number, r: number, ground: string) {
      c.save()
      c.translate(x, y)
      c.scale(r / 100, r / 100)
      for (const [size, col] of [
        [104, ink],
        [101, wool],
        [95, ochre],
        [92, madder],
        [87, teal],
        [84, ground],
      ] as const) {
        c.fillStyle = col
        c.beginPath()
        for (let q = 0; q < 4; q++) {
          c.rotate(-pi / 2)
          for (let k = 0; k < 8; k++) {
            c.lineTo((k * size) / 8, (size * (8 - k)) / 8)
            c.lineTo(((k + 1) * size) / 8, (size * (8 - k)) / 8)
          }
        }
        c.closePath()
        c.fill()
      }
      for (let i = 0; i < 4; i++) {
        c.rotate(pi / 2)
        rosette(0, 66, 13, wool)
        rosette(30, 30, 9, ochre)
        c.strokeStyle = ochre
        c.lineWidth = 2
        c.beginPath()
        c.moveTo(-17, 60)
        c.lineTo(-17, 49)
        c.lineTo(-26, 49)
        c.lineTo(-26, 39)
        c.lineTo(0, 39)
        c.lineTo(0, 56)
        c.stroke()
      }
      polygon(0, 0, 47, 8, 0.67, wool)
      polygon(0, 0, 42, 8, 0.63, madder)
      rosette(0, 0, 32, ochre)
      rosette(0, 0, 14, teal)
      c.restore()
    }
    rect(0, ink)
    rect(5, ochre)
    rect(8, madder)
    rect(22, wool)
    rect(25, indigo)
    rect(61, ochre)
    rect(65, ink)
    rect(69, teal)
    rect(73, wool)
    rect(76, rust)
    for (const m of [14, 43]) {
      for (const horizontal of [true, false])
        for (const opposite of [true, false]) {
          const length = (horizontal ? 768 : 512) - 2 * m
          const count = Math.round(length / (m === 14 ? 14 : 33))
          for (let j = 0; j <= count; j++) {
            const edge = (j * length) / count + m
            const x = horizontal ? edge : opposite ? 768 - m : m
            const y = horizontal ? (opposite ? 512 - m : m) : edge
            if (m === 14) polygon(x, y, 5, 4, 0.55, j % 2 ? ochre : wool)
            else {
              polygon(x, y, 17, 4, 0.65, j % 2 ? teal : madder)
              rosette(x, y, 14, j % 2 ? wool : ochre)
            }
          }
        }
    }
    for (let y = 96; y < 432; y += 32)
      for (let x = 102; x < 678; x += 47) {
        const off = y % 64 ? 12 : -12
        polygon(x + off, y, 12, 4, 0.7, madder)
        rosette(x + off, y, 9, x % 2 ? ochre : wool)
        polygon(x + off + 18, y, 3, 4, 0.65, ink)
      }
    for (const x of [217, 551]) for (const y of [141, 371]) medallion(x, y, 53, indigo)
    for (const x of [179, 589]) medallion(x, 256, 89, indigo)
    medallion(384, 256, 156, indigo)
    const im = c.getImageData(0, 0, 768, 512),
      p = im.data
    for (let y = 0; y < 512; y++) {
      const row = sin(y * 2.02) * 7 + sin(y * 0.133) * 3 + (random() - 0.5) * 11
      for (let x = 0; x < 768; x++) {
        const edge = Math.min(x, 767 - x, y, 511 - y)
        const flakes = random()
        const worn = sin(0.047 * x + 0.017 * y) * sin(0.032 * y - 0.021 * x)
        const thread = (random() - 0.5) * 26 + row + sin(2.7 * x) * 7.5 + worn * 7
        const drift = Math.max(
          0,
          1 - edge / 48,
          1 - Math.hypot(x - 630, y - 94) / 87,
          1 - Math.hypot(x - 221, y - 454) / 68,
        )
        const frost = T.MathUtils.clamp((drift - 0.49 + 0.27 * worn + 0.57 * (flakes - 0.5)) * 2.35, 0, 0.94)
        const i = 4 * (x + 768 * y)
        for (let ch = 0; ch < 3; ch++)
          p[i + ch] = (p[i + ch] * 0.9 + 11 + thread) * (1 - frost) + (208 + ch * 12 + thread * 0.54) * frost
      }
    }
    c.putImageData(im, 0, 0)
  })
}

function wool(root: T.Group, random: () => number) {
  const g = group(root, 0, 0, 0, -0.095)
  const textile = kilim(random)
  const fabric = paint(0xfff9ef, 0.93, 0, {
    map: textile,
    side: T.DoubleSide,
    bumpMap: textile,
    bumpScale: 0.00135,
    vertexColors: true,
  })
  function drape(u: number, t: number) {
    let x = (u - 0.5) * 1.46 + 0.046 * sin(5 * t + 3 * u) + 0.019 * cos(19 * t + 6 * u)
    let z = (0.5 - t) * 0.865 + 0.028 * sin(11 * u + 4 * t) + 0.014 * sin(21 * u + 2 * t)
    // Fold the far corner back on itself along a diagonal, around a rolled hem.
    const d = Math.max(0, 0.88 * x - 0.475 * z - 0.451 + 0.012 * sin(z * 10))
    const a = Math.min(pi, d / 0.042)
    const back = 0.042 * sin(a) - Math.max(0, d - 0.042 * pi) - d
    x += 0.88 * back
    z -= 0.475 * back
    const crease = x + 0.33 - 0.142 * sin(4 * z)
    const ridge = z - 0.065 - 0.18 * x + 0.046 * cos(7 * x)
    const y =
      0.023 +
      0.021 * (1 + cos(23 * x + 6 * z + sin(z * 17))) * (0.71 + 0.27 * sin(7 * z)) +
      0.059 * exp((-crease * crease) / 0.005) +
      0.066 * exp((-ridge * ridge) / 0.006) +
      0.009 * sin(12 * x - 21 * z) +
      0.042 * (1 - cos(a))
    return v(x, y, z)
  }
  const sheet = new T.PlaneGeometry(1, 1, 52, 32)
  const { position, uv } = sheet.attributes
  const color = new T.BufferAttribute(new Float32Array(position.count * 3), 3)
  for (let i = 0; i < position.count; i++) {
    const q = drape(uv.getX(i), uv.getY(i))
    position.setXYZ(i, q.x, q.y, q.z)
    const ao = Math.min(1, 0.58 + 4.5 * q.y)
    color.setXYZ(i, ao, ao, ao)
  }
  sheet.setAttribute('color', color)
  sheet.computeVertexNormals()
  mesh(g, fabric, sheet)
  // A dark piping edge casts the thin shadow under the raised corner.
  for (const edge of [0, 1]) {
    const pts = []
    for (let j = 0; j <= 34; j++) pts.push(drape(j / 34, edge).toArray())
    pipe(g, 0x572e2a, 0.006, pts, 38)
    for (let j = 0; j < 22; j++) {
      const t = (j + 0.5) / 22,
        base = drape(edge, t),
        inner = drape(edge === 0 ? 0.009 : 0.991, t)
      const tip = base.clone().sub(inner).normalize()
      const len = 0.038 + 0.033 * random()
      tip.y = -0.54
      const end = base.clone().addScaledVector(tip, len)
      end.y = Math.max(0.004, base.y - len * 0.65)
      end.z += 0.019 * (random() - 0.5)
      const center = base.clone().lerp(end, 0.43)
      center.y += 0.006
      pipe(g, j % 4 ? 0xe3cba3 : 0xb18760, 0.0049, [base.toArray(), center.toArray(), end.toArray()], 2)
    }
  }
  for (const [u, t] of [
    [0.22, 0.04],
    [0.33, 0.14],
    [0.83, 0.83],
    [0.78, 0.89],
    [0.12, 0.92],
    [0.01, 0.51],
    [0.67, 0.03],
  ]) {
    for (let j = 0; j < 3; j++) {
      const q = drape(u + 0.084 * (random() - 0.5), t + 0.06 * (random() - 0.5))
      const r = 0.018 + random() * 0.033
      ball(g, 0xe7f2ff, q.x, q.y - 0.003, q.z, r, 0.012, r * 0.67, 6)
    }
  }
  contact(g, 0, 0, 2.03, 1.24, 0.004)
  contact(g, 0.38, -0.2, 0.88, 0.64, 0.005)
}

/** Old enamel and a hand-painted saddle over the cut-out wooden profile. */
function redPaint(random: () => number) {
  return canvas(480, 384, (c) => {
    c.setTransform(960, 0, 0, -960, 240, 384)
    c.fillStyle = '#b93825'
    c.fillRect(-0.25, 0, 0.5, 0.4)
    const line = (path: string, color: string, width: number) => {
      c.strokeStyle = color
      c.lineWidth = width
      c.stroke(new Path2D(path))
    }
    const circle = (x: number, y: number, r: number, color: string) => {
      c.fillStyle = color
      c.beginPath()
      c.arc(x, y, r, 0, 2 * pi)
      c.fill()
    }
    c.fillStyle = '#452620'
    c.fillRect(-0.24, 0.1, 0.092, 0.18)
    line('M -.16 .22 Q -.15 .24 -.12 .23', '#452620', 0.027)
    for (let k = 0; k < 4; k++)
      line('M -.134 .235 Q -.189 .24 -.193 .123', k % 2 ? '#3c2620' : '#b9743f', 0.0023 + k * 0.0011)
    c.fillStyle = '#704229'
    c.fillRect(-0.2, 0.083, 0.4, 0.03)
    c.fillStyle = '#214948'
    c.fillRect(-0.076, 0.191, 0.123, 0.105)
    line('M -.076 .254 L -.076 .193 L .047 .193 L .047 .259', '#e4ae56', 0.007)
    line('M -.056 .255 Q -.055 .17 .026 .235 L .034 .25', '#903528', 0.014)
    for (let i = 0; i < 9; i++) circle(-0.068 + 0.013 * i, 0.201, 0.0036, '#d89d58')
    for (let i = 0; i < 7; i++)
      circle(-0.012 + 0.012 * cos((2 * pi * i) / 7), 0.22 + 0.012 * sin((2 * pi * i) / 7), 0.0045, '#ddae73')
    circle(-0.012, 0.22, 0.006, '#d7784d')
    line('M .026 .235 Q .060 .335 .12 .357', '#4e2819', 0.025)
    line(
      'M .059 .267 L .03 .28 M .066 .28 L .041 .293 M .078 .294 L .05 .308 M .095 .31 L .066 .321',
      '#d69950',
      0.003,
    )
    line('M .071 .295 Q .116 .263 .161 .245 M .14 .349 L .124 .27 M .178 .252 L .21 .303', '#e3a959', 0.007)
    line('M .187 .265 Q .091 .193 .044 .224', '#5d241a', 0.005)
    circle(0.151, 0.313, 0.011, '#d69f66')
    circle(0.151, 0.313, 0.0079, '#251b17')
    circle(0.153, 0.316, 0.0018, '#ffefce')
    circle(0.209, 0.275, 0.004, '#341f1a')
    line('M .218 .259 Q .202 .256 .19 .264', '#341f1a', 0.0024)
    // Abraded varnish gives way to bare maple along the muzzle and hooves.
    const frame = c.getImageData(0, 0, 480, 384),
      data = frame.data
    for (let x = 0; x < 480; x++)
      for (let y = 0; y < 384; y++) {
        const i = (x + 480 * y) * 4
        const grain = sin(0.55 * y + 3 * cos(0.023 * x) + sin(0.17 * y)) * 8 + sin(0.12 * y + 0.045 * x) * 5
        const chipped = sin(0.063 * x + 0.144 * y) * sin(0.151 * x - 0.031 * y) + random() * 0.29
        const wear = chipped > (y > 252 || x > 417 ? 1.0 : 1.161)
        for (let j = 0; j < 3; j++)
          data[i + j] = (wear ? 201 - j * 52 : data[i + j]) + grain + (random() - 0.5) * 21
      }
    c.putImageData(frame, 0, 0)
  })
}

function horse(root: T.Group, random: () => number) {
  const g = group(root, -0.87, 0.058, 0.74, 0.19)
  const toy = group(g)
  toy.rotation.set(-0.98, 0, 0.062)
  // Saw-cut body. The tail and the two ears are part of the same silhouette.
  const s = new T.Shape()
  s.moveTo(-0.144, 0.091)
  s.lineTo(-0.125, 0.157)
  s.quadraticCurveTo(-0.155, 0.18, -0.139, 0.216)
  s.bezierCurveTo(-0.187, 0.239, -0.154, 0.145, -0.22, 0.128)
  s.bezierCurveTo(-0.189, 0.179, -0.207, 0.269, -0.128, 0.242)
  s.bezierCurveTo(-0.077, 0.274, -0.047, 0.222, 0.026, 0.245)
  s.bezierCurveTo(0.048, 0.273, 0.062, 0.327, 0.108, 0.342)
  s.lineTo(0.103, 0.382)
  s.lineTo(0.13, 0.349)
  s.lineTo(0.148, 0.374)
  s.lineTo(0.149, 0.343)
  s.quadraticCurveTo(0.177, 0.335, 0.184, 0.306)
  s.lineTo(0.225, 0.277)
  s.quadraticCurveTo(0.227, 0.249, 0.204, 0.247)
  s.lineTo(0.163, 0.269)
  s.quadraticCurveTo(0.123, 0.266, 0.117, 0.233)
  s.lineTo(0.113, 0.179)
  s.lineTo(0.141, 0.09)
  s.lineTo(0.099, 0.09)
  s.lineTo(0.066, 0.167)
  s.quadraticCurveTo(-0.013, 0.148, -0.081, 0.168)
  s.lineTo(-0.104, 0.09)
  s.closePath()
  const shape = new T.ExtrudeGeometry(s, {
    depth: 0.043,
    bevelThickness: 0.0035,
    bevelSize: 0.0035,
    bevelSegments: 1,
    curveSegments: 5,
  })
  const { position, uv } = shape.attributes
  for (let j = 0; j < position.count; j++) uv.setXY(j, 0.5 + position.getX(j) * 2, position.getY(j) * 2.5)
  mesh(toy, paint(0xffffff, 0.61, 0, { map: redPaint(random) }), shape, 0, 0, -0.0215)
  for (const i of [-1, 1]) {
    box(toy, 0x85291e, 0.076 * i, 0.132, -0.031, 0.031, 0.089, 0.028).rotation.z = i * 0.1
    box(toy, 0x532f21, 0.072 * i, 0.1, -0.031, 0.034, 0.021, 0.031)
  }
  box(toy, 0x814525, 0, 0.078, 0, 0.363, 0.025, 0.108, 0.005)
  box(toy, 0xc49957, 0, 0.08, 0.054, 0.354, 0.006, 0.003)
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      const axle = group(toy, i * 0.126, 0.045, j * 0.064)
      axle.rotation.x = (j * pi) / 2
      cyl(axle, 0x452b24, 0, 0, 0, 0.046, 0.046, 0.021, 16)
      cyl(axle, 0x9d3628, 0, 0.011, 0, 0.039, 0.039, 0.004, 16)
      cyl(axle, 0xceb17b, 0, 0.015, 0, 0.027, 0.027, 0.005, 14)
      cyl(axle, 0x244c4c, 0, 0.018, 0, 0.021, 0.021, 0.004, 14)
      cyl(axle, brass, 0, 0.022, 0, 0.009, 0.009, 0.007, 10)
    }
  ring(toy, brass, 0.183, 0.27, 0.026, 0.011, 0.0021, 0, 0, 10)
  ring(toy, brass, 0.19, 0.075, 0, 0.014, 0.0025, 0, 0, 10)
  ball(toy, 0xe5edf9, -0.105, 0.23, 0.024, 0.024, 0.009, 0.008, 6)
  ball(toy, 0xe5edf9, -0.081, 0.228, 0.025, 0.014, 0.007, 0.006, 6)
  ball(toy, 0xe5edf9, 0.061, 0.082, 0.054, 0.032, 0.009, 0.007, 6)
  // The draw cord curls through the powder and ends in a single lacquered bead.
  pipe(
    g,
    0xbc9765,
    0.0036,
    [
      [0.198, 0.046, -0.065],
      [0.262, -0.029, -0.041],
      [0.32, -0.054, 0.037],
      [0.435, -0.05, 0.048],
      [0.511, -0.054, -0.042],
      [0.455, -0.053, -0.086],
      [0.39, -0.053, -0.044],
    ],
    20,
  )
  ball(g, 0xa53320, 0.387, -0.047, -0.041, 0.016, 0.014, 0.015, 8)
  contact(root, -0.86, 0.634, 0.72, 0.49, 0.004)
}

function tea(root: T.Group) {
  const g = group(root, 1.07, 0.007, 0.12, -0.08)
  g.rotation.z = 0.046
  contact(root, 1.07, 0.12, 0.48, 0.4, 0.004)
  lathe(
    g,
    ivory,
    0,
    0,
    0,
    [
      [0, 0.001],
      [0.053, 0.001],
      [0.068, 0.009],
      [0.125, 0.025],
      [0.13, 0.031],
      [0.128, 0.035],
      [0.119, 0.036],
      [0.071, 0.019],
      [0.055, 0.015],
      [0, 0.015],
    ],
    24,
  )
  for (const [r, y] of [
    [0.122, 0.036],
    [0.09, 0.026],
  ])
    ring(g, brass, 0, y, 0, r, 0.0017, pi / 2, 0, 18)
  lathe(
    g,
    0x206b75,
    0,
    0,
    0,
    [
      [0.114, 0.035],
      [0.099, 0.03],
    ],
    24,
  )
  // Kamar-barik tea glass, with the amber tea frozen below a broken ice cap.
  const glass = paint(0xbddeeb, 0.16, 0.12, {
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
    side: T.DoubleSide,
  })
  lathe(
    g,
    glass,
    0,
    0.015,
    0,
    [
      [0, 0],
      [0.044, 0],
      [0.049, 0.009],
      [0.038, 0.022],
      [0.046, 0.049],
      [0.036, 0.093],
      [0.037, 0.124],
      [0.052, 0.174],
      [0.049, 0.178],
      [0.046, 0.172],
      [0.034, 0.126],
    ],
    22,
  )
  lathe(
    g,
    0x8d3920,
    0,
    0.015,
    0,
    [
      [0.031, 0.017],
      [0.04, 0.048],
      [0.032, 0.093],
      [0.033, 0.124],
      [0.039, 0.146],
      [0, 0.146],
    ],
    22,
  )
  for (const [r, y] of [
    [0.047, 0.021],
    [0.047, 0.175],
    [0.05, 0.19],
  ])
    ring(g, brass, 0, y, 0, r, 0.0019, pi / 2, 0, 16)
  const ice = paint(0xa4c9da, 0.27, 0.17)
  cyl(g, ice, 0, 0.165, 0, 0.042, 0.039, 0.01, 19)
  for (let j = 0; j < 3; j++) {
    const shard = box(
      g,
      j === 2 ? ivory : ice,
      0.019 * cos(2.1 * j),
      0.172,
      0.017 * sin(2.1 * j),
      0.024,
      0.012,
      0.029,
    )
    shard.rotation.set(0.13 * j + 0.06, 0.75 * j, -0.21)
  }
  pipe(
    g,
    0xe1ebed,
    0.0018,
    [
      [-0.033, 0.17, -0.012],
      [-0.013, 0.178, -0.018],
      [0.007, 0.181, 0.013],
      [0.034, 0.17, 0.018],
    ],
    6,
  )
}

export function remnants(root: T.Group): void {
  let seed = 53057
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  wool(root, random)
  tea(root)
  horse(root, random)
}
