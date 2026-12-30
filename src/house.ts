import { details, frost, bridge } from './dressing'
import * as T from 'three'
import {
  pi,
  rand,
  paint,
  lit,
  brass,
  copper,
  iron,
  ivory,
  china,
  black,
  canvas,
  group,
  mesh,
  box,
  plane,
  ball,
  cyl,
  ring,
  lathe,
  pipe,
  contact,
  glow,
  bake,
  type Mats,
  knit,
  tint,
} from './kit'
import { table, label } from './hearth'
import { walls, doors, rugs, kitchenTile } from './sim'
const shade = lit(0xffbf71, 1.3),
  fleck = lit(0xffdd9b, 1.6)
const plaster = paint(0xdfc5a1, 0.9),
  dark = 0x39211b
function drape(root: T.Group, x: number, side: number, m: Mats) {
  const g = group(root, x, 0, -3.57)
  const geo = new T.PlaneGeometry(1, 1, 44, 20),
    attr = geo.attributes.position
  for (let i = 0; i < attr.count; i++) {
    const u = attr.getX(i) + 0.5,
      t = attr.getY(i) + 0.5,
      a = 1 - 0.6 * Math.exp(-((t - 0.36) ** 2) / 0.024)
    attr.setXYZ(
      i,
      side * (0.04 + (0.46 - u * 0.92) * a + 0.185 * (1 - a)),
      0.15 + t * 2.88 + 0.03 * Math.sin(u * 19) * (1 - t),
      0.07 * Math.cos(u * 32 + t) * a + 0.036 * Math.cos(t * 9),
    )
  }
  geo.computeVertexNormals()
  const fabric = m.rug.clone()
  fabric.side = T.DoubleSide
  fabric.color.set(0xac8983)
  for (const u of [0.035, 0.965]) {
    const trim = []
    for (let i = 0; i <= 22; i++) {
      const t = i / 22,
        a = 1 - 0.6 * Math.exp(-((t - 0.36) ** 2) / 0.024)
      trim.push([
        side * (0.04 + (0.46 - u * 0.92) * a + 0.185 * (1 - a)),
        0.15 + t * 2.88 + 0.03 * Math.sin(u * 19) * (1 - t),
        0.07 * Math.cos(u * 32 + t) * a + 0.036 * Math.cos(t * 9) + 0.007,
      ])
    }
    pipe(g, 0xb79066, 0.011, trim, 26)
  }
  mesh(g, fabric, geo)
  pipe(g, brass, 0.019, [
    [side * 0.28, 1.28, -0.04],
    [side * 0.12, 1.17, 0.085],
    [-side * 0.025, 1.21, 0.06],
  ])
  ball(g, brass, side * 0.02, 1.161, 0.081, 0.04)
  for (let i = 0; i < 11; i++) {
    const dx = Math.cos(i * 0.571),
      dz = Math.sin(i * 0.571)
    cyl(
      g,
      0xce9952,
      side * 0.02 + dx * 0.032,
      1.053,
      0.08 + dz * 0.032,
      0.011,
      0.018,
      0.148 + 0.024 * Math.sin(i),
      5,
    ).rotation.z = 0.15 * dx
  }
}
function windowFrame(root: T.Group, m: Mats) {
  // Recessed sash with a diamond transom and pleated curtain pair.
  const g = group(root, -0.69, 0, -4)
  for (const x of [-1.52, 1.52]) box(g, m.wood, x, 1.875, 0, 0.135, 2.38, 0.29, 0.02)
  for (const y of [0.76, 2.46, 2.98]) box(g, m.wood, 0, y, 0, 3.124, 0.116, 0.27, 0.019)
  for (let j = -1; j < 2; j++) box(g, m.wood, j * 0.75, 1.64, 0.015, 0.062, 1.77, 0.16, 0.01)
  box(g, m.wood, 0, 1.56, 0, 3, 0.04, 0.176)
  for (let j = 0; j < 8; j++) {
    const x = -1.273 + j * 0.364
    for (const s of [-1, 1]) box(g, brass, x, 2.715, 0, 0.023, 0.55, 0.033).rotation.z = s * 0.71
    ball(g, j % 2 ? china : copper, x, 2.712, 0, 0.055, 0.076, 0.031)
  }
  box(g, plaster, 0, 0.692, 0.024, 3.45, 0.14, 0.361, 0.03)
  box(g, ivory, 0, 0.773, 0.025, 3.43, 0.032, 0.361, 0.01)
  cyl(g, brass, 0, 3.061, 0.311, 0.032, 0.032, 3.79).rotation.z = pi / 2
  for (const s of [-1, 1]) {
    ball(g, brass, s * 1.927, 3.061, 0.31, 0.086, 0.057, 0.057)
    drape(root, -0.69 + s * 1.33, s, m)
    for (let i = 0; i < 7; i++)
      ring(g, brass, s * (0.92 + i * 0.14), 3.037, 0.31, 0.051, 0.011, 0, pi / 2, 12)
  }
  plane(g, frost(), 0, 1.86, 0.02, 3.01, 2.16)
}
function plant(root: T.Group, x: number, y: number, z: number, size: number) {
  const g = group(root, x, y, z)
  g.scale.setScalar(size)
  contact(g, 0, 0, 0.85, 0.85)
  lathe(g, china, 0, 0, 0, [
    [0.146, 0.006],
    [0.147, 0.038],
    [0.19, 0.084],
    [0.231, 0.31],
    [0.218, 0.398],
    [0.24, 0.426],
    [0.236, 0.459],
    [0.191, 0.451],
    [0.193, 0.365],
    [0, 0.359],
  ])
  for (const h of [0.097, 0.356, 0.446])
    ring(g, brass, 0, h, 0, h > 0.41 ? 0.24 : h > 0.15 ? 0.224 : 0.196, 0.007, pi / 2)
  cyl(g, dark, 0, 0.418, 0, 0.205, 0.211, 0.024)
  for (let j = 0; j < 26; j++) {
    const angle = j * 2.399,
      y = 0.65 + rand() * 0.78,
      d = 0.22 + rand() * 0.24
    const leaf = group(g, 0, 0, 0, angle)
    pipe(
      leaf,
      0x293d1c,
      0.008,
      [
        [0, 0.39, 0],
        [0.015, y * 0.72, d * 0.19],
        [0, y, d * 0.59],
      ],
      4,
    )
    const geo = new T.PlaneGeometry(1, 1, 5, 7),
      a = geo.attributes.position
    for (let k = 0; k < a.count; k++) {
      const t = a.getY(k) + 0.5,
        u = a.getX(k)
      a.setXYZ(
        k,
        u * 0.189 * Math.sin(t * pi),
        y + 0.12 * Math.sin(t * pi) - t * t * 0.19 - 0.08 * Math.abs(u),
        d * 0.59 + t * 0.353,
      )
    }
    geo.computeVertexNormals()
    tint(mesh(leaf, leaves, geo), [0x50723a, 0x315133, 0x819b3a, 0x294e29][j % 4])
  }
}
const leaves = paint(0xffffff, 0.48, 0, { side: T.DoubleSide, vertexColors: true })
function pendant(root: T.Group, x: number, z: number, y: number) {
  const g = group(root, x, y, z)
  cyl(g, black, 0, (3.36 - y) * 0.5, 0, 0.012, 0.012, 3.36 - y)
  cyl(g, brass, 0, 3.29 - y, 0, 0.136, 0.075, 0.132)
  lathe(g, brass, 0, 0, 0, [
    [0.328, -0.16],
    [0.331, -0.131],
    [0.294, -0.126],
    [0.249, -0.015],
    [0.104, 0.065],
    [0.081, 0.144],
    [0.043, 0.171],
    [0, 0.171],
  ])
  cyl(g, shade, 0, -0.179, 0, 0.314, 0.271, 0.075, 32)
  for (let j = 0; j < 24; j++)
    cyl(
      g,
      copper,
      0.297 * Math.sin((j * pi) / 12),
      -0.182,
      0.297 * Math.cos((j * pi) / 12),
      0.009,
      0.006,
      0.11,
      6,
    )
  ball(g, fleck, 0, -0.204, 0, 0.16, 0.11, 0.16)
}
function stoolLamp(root: T.Group, x: number, y: number, z: number) {
  const g = group(root, x, y, z)
  lathe(g, brass, 0, 0, 0, [
    [0.158, 0.006],
    [0.16, 0.038],
    [0.112, 0.064],
    [0.09, 0.075],
    [0.031, 0.137],
    [0.048, 0.154],
    [0.029, 0.208],
    [0.021, 0.46],
    [0.052, 0.48],
    [0, 0.5],
  ])
  cyl(g, shade, 0, 0.539, 0, 0.177, 0.272, 0.332, 32)
  for (let i = 0; i < 28; i++) {
    const l = group(g, 0, 0, 0, (pi * i) / 14)
    box(l, copper, 0, 0.54, 0.225, 0.005, 0.35, 0.006).rotation.x = -0.283
  }
  for (const s of [-1, 1]) ring(g, brass, 0, 0.539 + s * 0.165, 0, 0.225 - 0.047 * s, 0.012, pi / 2)
}
function closet(root: T.Group, m: Mats, x: number) {
  const g = group(root, x, 0, 3.49, pi)
  contact(g, 0, 0, 2.85, 1.78)
  box(g, m.wood, 0, 1.214, 0, 1.592, 2.39, 0.752, 0.038)
  for (const y of [0.102, 2.39]) box(g, m.wood, 0, y, 0, 1.69, 0.13, 0.856, 0.027)
  box(g, brass, 0, 2.305, 0.387, 1.599, 0.015, 0.012)
  for (const s of [-1, 1]) {
    const panel = group(g, s * 0.385, 0, 0.395)
    box(panel, dark, 0, 1.21, 0, 0.747, 2.119, 0.061, 0.024)
    for (const dx of [-0.322, 0.322]) box(panel, m.wood, dx, 1.239, 0.04, 0.095, 2.074, 0.042, 0.013)
    for (let j = 0; j < 13; j++)
      box(panel, m.wood, 0, 1.35 + 0.069 * j, 0.045, 0.58, 0.057, 0.06, 0.008).rotation.x = 0.34
    box(panel, m.wood, 0, 0.751, 0.049, 0.551, 1.02, 0.054, 0.024)
    box(panel, brass, -s * 0.289, 1.185, 0.08, 0.059, 0.207, 0.026, 0.008)
    ball(panel, brass, -s * 0.289, 1.185, 0.131, 0.043)
  }
}
function sofa(root: T.Group, m: Mats) {
  const g = group(root, -4.43, 0, 0.62, pi / 2)
  const velvet = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r: number,
    c = 0x784132,
  ) => tint(box(g, knit, x, y, z, w, h, d, r), c)
  contact(g, 0, 0, 4.76, 1.97)
  for (const i of [-1, 1])
    for (const j of [-1, 1]) cyl(g, m.wood, 1.51 * i, 0.123, 0.36 * j, 0.076, 0.037, 0.24)
  box(g, m.wood, 0, 0.244, 0, 3.29, 0.19, 0.934, 0.062)
  box(g, brass, 0, 0.259, 0.469, 3.226, 0.016, 0.009)
  velvet(0, 0.79, -0.33, 3.21, 1, 0.294, 0.136)
  for (let i = -1; i <= 1; i++) {
    velvet(i * 0.932, 0.452, 0.082, 0.935, 0.259, 0.853, 0.123, 0x91503e)
    velvet(i * 0.93, 0.925, -0.148, 0.938, 0.839, 0.292, 0.138, 0x8d4936).rotation.x = -0.145
    for (let k = -1; k <= 1; k++)
      for (let j = 0; j < 2; j++)
        ball(g, 0x4e2723, 0.932 * i + k * 0.249, 0.8 + j * 0.241, 0.006 - j * 0.033, 0.035, 0.038, 0.019)
  }
  for (let i = -1; i <= 1; i++) {
    pipe(g, 0xb46a4c, 0.008, [
      [i * 0.932 - 0.446, 0.465, 0.437],
      [i * 0.932 - 0.4, 0.465, 0.482],
      [i * 0.932 - 0.31, 0.465, 0.506],
      [i * 0.932 + 0.31, 0.465, 0.506],
      [i * 0.932 + 0.4, 0.465, 0.482],
      [i * 0.932 + 0.446, 0.465, 0.437],
    ])
  }
  for (const s of [-1, 1]) {
    velvet(s * 1.517, 0.562, 0, 0.286, 0.601, 0.975, 0.131)
    cyl(g, m.wood, s * 1.518, 0.792, 0.009, 0.131, 0.122, 0.989).rotation.x = pi / 2
    ring(g, brass, s * 1.518, 0.792, 0.51, 0.096, 0.008)
    const cushion = group(g, s * 0.995, 0.796, 0.135, s * 0.25)
    cushion.rotation.z = s * 0.23
    box(cushion, m.rug, 0, 0, 0, 0.603, 0.537, 0.212, 0.096)
  }
}
function cabinet(root: T.Group, m: Mats, x: number, z: number, w: number, angle = 0, kitchen = false) {
  const g = group(root, x, 0, z, angle)
  contact(g, 0, 0, w * 1.44, 1.51)
  box(g, m.wood, 0, 0.45, 0, w, 0.828, 0.588, 0.019)
  if (kitchen && angle === 0) {
    // Split the north worktop around the sink. Its right side is a key landing.
    const x0 = 7.207 - x
    for (const side of [-1, 1]) {
      const edge = (side * (w + 0.03)) / 2,
        lip = x0 + side * 0.462
      box(g, ivory, (edge + lip) / 2, 0.897, 0, Math.abs(edge - lip), 0.075, 0.679, 0.012)
    }
    box(g, ivory, x0, 0.897, -0.25, 0.931, 0.075, 0.18)
    box(g, ivory, x0, 0.897, 0.294, 0.931, 0.075, 0.091)
  } else box(g, kitchen ? ivory : m.wood, 0, 0.897, 0, w + 0.03, 0.075, 0.679, 0.02)
  const n = Math.ceil(w / 0.674),
    step = w / n
  for (let j = 0; j < n; j++) {
    const a = -w / 2 + (j + 0.5) * step
    box(g, kitchen ? 0x647e79 : m.wood, a, 0.488, 0.313, step - 0.018, 0.709, 0.047, 0.015)
    box(g, kitchen ? 0x80948a : dark, a, 0.469, 0.339, step - 0.121, 0.509, 0.024, 0.016)
    const edging = kitchen ? 0x4a655e : 0x955734
    for (const s of [-1, 1]) {
      box(g, edging, a + s * (step / 2 - 0.055), 0.47, 0.349, 0.017, 0.552, 0.021)
      box(g, edging, a, 0.47 + s * 0.269, 0.349, step - 0.104, 0.017, 0.021)
    }
    const knob = a + (j % 2 ? -1 : 1) * (step * 0.5 - 0.087)
    cyl(g, brass, knob, 0.739, 0.363, 0.042, 0.042, 0.023, 12).rotation.x = pi / 2
    ball(g, brass, knob, 0.739, 0.391, 0.031)
  }
}
function art(root: T.Group, m: Mats, x: number, y: number, z: number, ry: number) {
  const g = group(root, x, y, z, ry)
  box(g, m.wood, 0, 0, 0, 1.664, 1.142, 0.092, 0.026)
  box(g, brass, 0, 0, 0.051, 1.576, 1.071, 0.035, 0.011)
  box(g, plaster, 0, 0, 0.081, 1.477, 0.993, 0.043)
  const map =
    x < -4
      ? bridge()
      : canvas(640, 384, (c) => {
          const sky = c.createLinearGradient(0, 0, 0, 390)
          sky.addColorStop(0, '#2d6368')
          sky.addColorStop(0.64, '#efaa5e')
          sky.addColorStop(1, '#da573a')
          c.fillStyle = sky
          c.fillRect(0, 0, 640, 384)
          c.fillStyle = '#ffe2a5'
          c.beginPath()
          c.arc(207, 133, 66, 0, pi * 2)
          c.fill()
          for (let j = 0; j < 4; j++) {
            c.fillStyle = ['#a46b55', '#654547', '#34464b', '#172f2f'][j]
            c.beginPath()
            for (let i = 0; i < 650; i += 2)
              c.lineTo(
                i,
                149 + j * 54 + 42 * Math.cos(i * 0.014 + j * 4) + 13 * Math.cos(i * 0.038) + rand() * 8,
              )
            c.lineTo(650, 400)
            c.lineTo(0, 400)
            c.fill()
          }
          for (let i = 0; i < 9; i++) {
            c.fillStyle = i % 2 ? '#1f3331' : '#253731'
            c.beginPath()
            c.ellipse(411 + 21 * i, 248 + rand() * 43, 13 + rand() * 8, 82 + rand() * 80, 0, 0, pi * 2)
            c.fill()
          }
          for (let i = 0; i < 16000; i++) {
            c.fillStyle = 'rgba(232,188,128,.14)'
            c.fillRect(rand() * 640, rand() * 384, 1 + rand() * 3, 1)
          }
        })
  plane(g, paint(0xffedcf, 0.64, 0, { map, emissiveMap: map, emissive: 0x5c5144 }), 0, 0, 0.104, 1.32, 0.81)
}
function kitchen(root: T.Group, m: Mats) {
  cabinet(root, m, 7.95, -3.58, 3.08, 0, true)
  cabinet(root, m, 9.53, -1.521, 3.52, -pi / 2, true)
  // A pair of borders keeps the historic tile, with quieter hand-glazed
  // squares behind the taps, brass utensils and pickups.
  const grout = canvas(512, 512, (c) => {
    c.fillStyle = '#949281'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        const tint = Math.round(182 + 14 * Math.sin(i * 28 + j * 64))
        const x = 128 * i,
          y = 128 * j
        const glaze = c.createLinearGradient(x, y, x + 128, y + 128)
        glaze.addColorStop(0, '#edf3db')
        glaze.addColorStop(0.08, 'rgb(' + tint + ',' + (tint + 22) + ',' + (tint + 16) + ')')
        glaze.addColorStop(0.86, '#bbd2c7')
        glaze.addColorStop(1, '#93b7b4')
        c.fillStyle = glaze
        c.beginPath()
        c.roundRect(x + 1.5, y + 1.5, 125, 125, 5)
        c.fill()
      }
  })
  grout.wrapS = grout.wrapT = T.RepeatWrapping
  const squares = paint(0xceeee6, 0.35, 0.08, { map: grout, bumpMap: grout, bumpScale: 0.0018 })
  squares.userData.uv = 0.792
  for (const [x, z, width, angle] of [
    [7.772, -3.88, 4.294, 0],
    [9.812, -1.89, 3.98, -pi / 2],
  ]) {
    const splash = group(root, x, 0, z, angle)
    box(splash, squares, 0, 1.406, 0, width, 0.796, 0.065)
    for (const side of [-1, 1]) {
      box(splash, m.tile, 0, 1.406 + side * 0.56, 0, width, 0.324, 0.065)
      box(splash, china, 0, 1.406 + side * 0.405, 0.031, width, 0.036, 0.012)
    }
  }
  box(root, china, 9.824, 2.127, -1.89, 0.129, 0.077, 3.994)
  box(root, brass, 9.758, 2.144, -1.89, 0.01, 0.015, 3.994)
  box(root, ivory, 6.081, 1.092, -3.397, 0.913, 2.161, 0.933, 0.045)
  box(root, iron, 6.081, 1.56, -2.93, 0.895, 0.028, 0.029)
  box(root, iron, 6.37, 1.296, -2.856, 0.047, 0.39, 0.069, 0.015)
  for (let j = 0; j < 3; j++) {
    const x = 6.9 + j * 0.925
    box(root, m.wood, x, 2.428, -3.667, 0.904, 0.964, 0.459, 0.021)
    box(root, 0x7f9d99, x, 2.429, -3.393, 0.845, 0.891, 0.088, 0.034)
    ball(root, brass, x, 2.05, -3.327, 0.034)
  }
  const steel = paint(0xb3c6c8, 0.315, 0.61)
  box(root, steel, 7.207, 0.867, -3.536, 0.935, 0.012, 0.421)
  for (const i of [-1, 1]) {
    box(root, steel, 7.207 + i * 0.457, 0.907, -3.536, 0.017, 0.089, 0.425)
    box(root, steel, 7.207, 0.907, -3.536 + i * 0.2, 0.911, 0.089, 0.017)
    box(root, steel, 7.207 + i * 0.48, 0.942, -3.536, 0.062, 0.025, 0.486, 0.009)
    box(root, steel, 7.207, 0.942, -3.536 + i * 0.224, 0.996, 0.025, 0.056, 0.008)
    cyl(root, brass, 7.171 + i * 0.118, 0.959, -3.778, 0.022, 0.035, 0.064, 14)
    box(root, ivory, 7.171 + i * 0.118, 0.991, -3.778, 0.087, 0.018, 0.028, 0.007)
  }
  cyl(root, iron, 7.197, 0.875, -3.54, 0.064, 0.064, 0.006)
  ring(root, steel, 7.197, 0.88, -3.54, 0.056, 0.006, pi / 2)
  for (let i = -1; i <= 1; i++) box(root, steel, 7.197, 0.879, -3.54 + 0.022 * i, 0.086, 0.004, 0.007)
  pipe(root, brass, 0.019, [
    [7.171, 0.952, -3.772],
    [7.171, 1.27, -3.772],
    [7.171, 1.29, -3.514],
    [7.171, 1.21, -3.493],
  ])
  for (let j = 0; j < 8; j++) cyl(root, ivory, 9.452, 0.949 + 0.024 * j, -0.418, 0.149, 0.106, 0.031)
}
function bed(root: T.Group, m: Mats) {
  const g = group(root, 9, 0, 2.2)
  contact(g, 0, 0, 2.78, 4.331)
  box(g, m.wood, 0, 0.287, 0, 1.766, 0.416, 2.937, 0.043)
  box(g, m.wood, 0, 0.672, 1.463, 1.862, 1.263, 0.117, 0.037)
  box(g, ivory, 0, 0.554, 0, 1.742, 0.267, 2.861, 0.119)
  box(g, m.rug, 0, 0.638, -0.315, 1.766, 0.242, 2.363, 0.11)
  for (const s of [-1, 1])
    box(g, plaster, s * 0.42, 0.752, 1.126, 0.815, 0.228, 0.515, 0.105).rotation.z = s * 0.098
  tint(box(g, knit, 0, 0.791, 0.57, 1.749, 0.143, 0.375, 0.071), 0x97392a)
  for (const s of [-1, 1]) {
    const x = 0.436 * s
    box(g, dark, x, 1.024, 1.397, 0.776, 0.407, 0.026, 0.008)
    box(g, m.wood, x, 1.024, 1.379, 0.708, 0.352, 0.026, 0.009)
    box(g, brass, x, 1.173, 1.36, 0.636, 0.009, 0.012)
  }
}
export function doorModel(scene: T.Scene, m: Mats, index: number) {
  const b = doors[index],
    w = Math.max(b.d, b.w),
    g = group(scene, b.x, 0, b.z, index === 2 ? pi / 2 : 0)
  const panel = group(g)
  box(panel, m.wood, 0, 1.217, 0, w, 2.43, 0.126, 0.024)
  for (const s of [-1, 1]) {
    const face = group(panel, 0, 0, 0, s === 1 ? 0 : pi)
    for (const x of [-0.235 * w, 0.235 * w])
      for (const y of [0.618, 1.784]) {
        box(face, dark, x, y, 0.069, w * 0.411, 0.991, 0.03, 0.014)
        box(face, m.wood, x, y, 0.082, w * 0.374, 0.944, 0.04, 0.016)
        for (const j of [-1, 1]) {
          box(face, 0x793f2c, x + j * w * 0.154, y, 0.105, 0.022, 0.831, 0.02)
          box(face, 0x793f2c, x, y + j * 0.409, 0.105, w * 0.322, 0.022, 0.02)
        }
      }
    box(face, brass, w * 0.414, 1.093, 0.109, 0.089, 0.215, 0.034, 0.018)
    box(face, brass, w * 0.394, 1.142, 0.151, 0.208, 0.05, 0.056, 0.024)
    cyl(face, iron, w * 0.414, 1.052, 0.129, 0.014, 0.014, 0.012, 10).rotation.x = pi / 2
    box(face, iron, w * 0.414, 1.035, 0.13, 0.013, 0.028, 0.012)
    if (index === 0 && s === 1) {
      box(face, china, 0, 1.772, 0.125, 0.655, 0.24, 0.046, 0.023)
      plane(face, label('حیاط', '#ffdfab', 121), 0, 1.777, 0.154, 0.503, 0.163)
    }
  }
  bake(panel)
  return (open: number) => {
    panel.position.x = -open * (w - 0.045)
  }
}
export function house(scene: T.Scene, m: Mats) {
  const root = group(scene)
  box(root, m.floor, 2.5, -0.069, 0, 15, 0.138, 8)
  const flooring = m.tile.clone()
  flooring.color.set(0x9ca99e)
  flooring.userData.uv = 1.38
  box(root, flooring, kitchenTile.x, 0.001, kitchenTile.z, kitchenTile.w, 0.008, kitchenTile.d)
  box(root, plaster, 2.5, 3.45, 0, 15, 0.2, 8)
  for (const [i, b] of walls.slice(0, 13).entries()) {
    if (i === 3) continue
    box(root, m.paper, b.x, 1.68, b.z, b.w, 3.36, b.d)
  }
  for (const [x, y, w, h] of [
    [-3.63, 1.68, 2.74, 3.36],
    [1.061, 1.68, 0.478, 3.36],
    [-0.7, 0.35, 3.14, 0.7],
    [-0.7, 3.174, 3.14, 0.388],
  ])
    box(root, m.paper, x, y, -4, w, h, 0.2)
  for (const b of [
    ...doors,
    ...[3, 5.5].map((x) => ({ x, z: -1.75, w: 0.2, d: 1.7 })),
    { x: 3, z: 2.3, w: 0.2, d: 1.6 },
  ]) {
    const g = group(root, b.x, 0, b.z, b.w < b.d ? pi / 2 : 0),
      w = Math.max(b.w, b.d)
    box(g, m.paper, 0, 2.92, 0, w, 0.892, 0.2)
    box(g, plaster, 0, 3.24, 0, w, 0.144, 0.312)
    box(g, ivory, 0, 3.321, 0, w, 0.064, 0.418)
    box(g, m.wood, 0, 2.473, 0, w + 0.207, 0.169, 0.299, 0.019)
    for (const s of [-1, 1]) {
      box(g, m.wood, s * (w / 2 + 0.033), 1.242, 0, 0.134, 2.484, 0.284, 0.017)
      box(g, brass, s * (w / 2 + 0.064), 1.229, 0.147, 0.011, 2.431, 0.011)
    }
  }
  for (const b of walls.slice(0, 13)) {
    box(root, m.wood, b.x, 0.132, b.z, b.w + 0.067, 0.264, b.d + 0.067)
    box(root, brass, b.x, 0.245, b.z, b.w + 0.08, 0.012, b.d + 0.08)
    box(root, plaster, b.x, 3.24, b.z, b.w + 0.112, 0.144, b.d + 0.112)
    box(root, ivory, b.x, 3.321, b.z, b.w + 0.218, 0.064, b.d + 0.218)
  }
  windowFrame(root, m)
  for (const [x, z, w, d] of rugs) {
    plane(root, m.rug, x, 0.013, z, w, d, -pi / 2)
    for (const s of [-1, 1]) {
      box(root, 0xbcaa8d, x, 0.01, z + s * (d / 2 + 0.024), w, 0.008, 0.051)
      for (let i = 0; i < w * 32; i++)
        box(
          root,
          0xe3c598,
          x - w * 0.5 + i / 32,
          0.012,
          z + s * (d / 2 + 0.043),
          0.016,
          0.005,
          0.078 + rand() * 0.036,
        ).rotation.y = rand() * 0.13
    }
  }
  table(root, m)
  sofa(root, m)
  closet(root, m, -3.84)
  closet(root, m, 6.53)
  cabinet(root, m, -0.89, 3.563, 2.5, pi)
  cabinet(root, m, 2.571, 0.3, 2, -pi / 2)
  stoolLamp(root, -1.785, 0.941, 3.492)
  stoolLamp(root, 2.566, 0.941, -0.273)
  plant(root, -0.096, 0, -3.49, 1.091)
  plant(root, 2.528, 0.939, 0.881, 0.653)
  plant(root, -1.167, 0.785, -3.853, 0.442)
  art(root, m, -4.852, 2.049, 0.683, pi / 2)
  art(root, m, -0.85, 2.055, 3.871, pi)
  details(root, m)
  kitchen(root, m)
  bed(root, m)
  for (const [x, z, y] of [
    [-0.5, 0.24, 2.91],
    [4.24, -0.55, 3.032],
    [7.58, -1.69, 2.969],
    [7.736, 2.1, 2.95],
  ])
    pendant(root, x, z, y)
  // Hall enamel direction signs are visible from the living room.
  for (const [z, text] of [
    [-1.75, 'آشپزخانه'],
    [2.3, 'اتاق خواب'],
  ] as const) {
    const g = group(root, 3, 2.84, z, -pi / 2)
    box(g, brass, 0, 0, 0.125, 1.177, 0.363, 0.072, 0.036)
    box(g, china, 0, 0, 0.171, 1.132, 0.317, 0.057, 0.028)
    plane(g, label(text, '#ffdea2', 102), 0, 0, 0.207, 1.042, 0.266)
  }
  bake(root)
  // Opaque plaster occludes distant room detail before the PBR pass.
  root.traverse((obj) => {
    if (obj instanceof T.Mesh && obj.material === m.paper) obj.renderOrder = -1
  })
  for (const [x, y, z] of [
    [-1.785, 1.49, 3.492],
    [2.566, 1.49, -0.273],
    [7.58, 2.69, -1.69],
    [-0.5, 2.65, 0.24],
  ])
    glow(scene, x, y, z, 1.8, 0xff9639, 0.28)
  return doors.map((_, i) => doorModel(scene, m, i))
}
