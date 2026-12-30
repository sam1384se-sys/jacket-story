import * as T from 'three'
import {
  pi,
  paint,
  ivory,
  brass,
  china,
  iron,
  copper,
  canvas,
  group,
  mesh,
  plane,
  box,
  cyl,
  ring,
  ball,
  pipe,
  lathe,
  knit,
  lit,
  type Mats,
} from './kit'
let seed = 9282
function grain() {
  return (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}

export function frost() {
  const map = canvas(768, 512, (c) => {
    const a = c.createImageData(768, 512)
    for (let y = 0; y < 512; y++)
      for (let x = 0; x < 768; x++) {
        const u = x % 192,
          v = y < 114 ? y : (y - 114) % 199
        const edge = Math.min(u, 192 - u, v, (y < 114 ? 114 : 199) - v)
        const noise =
          Math.sin(x * 0.17 + Math.sin(y * 0.04)) + Math.sin(x * 0.049 + y * 0.037) * 1.3 + grain() * 2.2
        const k = Math.exp(-Math.max(0, edge) / 14) * (0.86 + noise * 0.22)
        const streak = Math.sin(x * 0.09 - y * 0.07)
        a.data.set(
          [163, 214, 244, 20 + Math.min(187, 121 * k + grain() * k * 102 + 5 * streak)],
          (y * 768 + x) * 4,
        )
      }
    c.putImageData(a, 0, 0)
    for (let i = 0; i < 4700; i++) {
      c.fillStyle = 'rgba(200,239,255,' + grain() * 0.37 + ')'
      c.fillRect(grain() * 768, grain() * 512, 0.6 + grain(), 0.9 + grain() ** 9 * 13)
    }
  })
  return new T.MeshBasicMaterial({
    map,
    transparent: true,
    opacity: 0.81,
    toneMapped: false,
    depthWrite: false,
    side: T.DoubleSide,
  })
}

// Small gouache of an arched bridge above a winter river.
export function bridge() {
  return canvas(640, 384, (c) => {
    const sky = c.createLinearGradient(0, 0, 0, 384)
    for (const [t, col] of [
      [0, '#1d4a65'],
      [0.46, '#ffb461'],
      [0.7, '#d46a49'],
      [1, '#36516b'],
    ] as const)
      sky.addColorStop(t, col)
    c.fillStyle = sky
    c.fillRect(0, 0, 640, 384)
    c.fillStyle = '#ffedbd'
    c.beginPath()
    c.arc(437, 132, 42, 0, 2 * pi)
    c.fill()
    for (let l = 0; l < 3; l++) {
      c.fillStyle = ['#a36b66', '#654456', '#483750'][l]
      for (let i = 0; i < 640; i++) {
        const h =
          93 + l * 23 + Math.sin(i * 0.039 + l) * 11 + Math.cos(i * 0.009 + l * 0.73) * 24 + grain() * 6
        c.fillRect(i, h, 1, 207 - h)
      }
    }
    for (let i = 0; i < 50; i++) {
      const x = grain() * 640,
        h = grain() * 54
      c.fillStyle = '#252a38'
      c.beginPath()
      c.ellipse(x, 190 - h, 3 + grain() * 6, h + 9, 0, 0, pi * 2)
      c.fill()
    }
    for (let i = -1; i < 14; i++) {
      const x = i * 52 + 12
      c.fillStyle = '#45283a'
      c.fillRect(x - 9, 189, 12, 70)
      c.fillRect(x, 182, 53, 21)
      c.strokeStyle = '#e49a5e'
      c.lineWidth = 7
      c.beginPath()
      c.moveTo(x, 249)
      c.quadraticCurveTo(x, 211, x + 24, 199)
      c.quadraticCurveTo(x + 45, 209, x + 45, 249)
      c.stroke()
      c.fillStyle = '#edad6e'
      c.fillRect(x, 177, 52, 5)
      c.fillRect(x - 9, 155, 15, 99)
      c.fillStyle = '#fed484'
      c.fillRect(x - 14, 154, 24, 5)
      c.fillRect(x - 7, 196, 3, 44)
      for (let j = 0; j < 4; j++) c.fillRect(x + 10 + 10 * j, 186, 5, 8)
    }
    for (let y = 0; y < 125; y++) {
      c.globalAlpha = 0.68
      c.drawImage(c.canvas, 0, 254 - y * 0.83, 640, 1, grain() * 24 - 12, 256 + y, 660, 1)
    }
    for (let i = 0; i < 9900; i++) {
      c.fillStyle = i % 2 ? '#ffdab843' : '#46264040'
      c.fillRect(grain() * 640, grain() * 384, grain() * 9, 1)
    }
  })
}
function clock(root: T.Group, m: Mats) {
  const g = group(root, 4.236, 1.975, 3.8, pi)
  box(g, m.wood, 0, -0.213, 0, 0.7, 1.32, 0.16, 0.04)
  box(g, 0x23151b, 0, -0.43, 0.081, 0.535, 0.76, 0.018)
  for (const s of [-1, 1]) {
    cyl(g, m.wood, 0.318 * s, -0.443, 0.105, 0.043, 0.043, 0.721, 10)
    for (const y of [-0.78, -0.141]) cyl(g, brass, 0.318 * s, y, 0.102, 0.056, 0.056, 0.043, 12)
  }
  for (const y of [-0.874, 0.419]) {
    box(g, m.wood, 0, y, 0.031, 0.89, 0.113, 0.269, 0.024)
    box(g, brass, 0, y + 0.021, 0.04, 0.899, 0.018, 0.261)
  }
  box(g, brass, 0, -0.518, 0.117, 0.026, 0.354, 0.024)
  ball(g, brass, 0, -0.622, 0.133, 0.119, 0.119, 0.027)
  cyl(g, m.wood, 0, 0, 0.086, 0.416, 0.416, 0.18, 40).rotation.x = pi / 2
  ring(g, brass, 0, 0, 0.179, 0.365, 0.019, 0, 0, 40)
  const dial = canvas(256, 256, (c) => {
    c.fillStyle = '#efdbac'
    c.fillRect(0, 0, 256, 256)
    c.translate(128, 128)
    c.fillStyle = '#341b10'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = 'bold 30px "Vazirmatn Variable",Tahoma'
    for (let i = 0; i < 60; i++) {
      const theta = (i * pi) / 30
      if (i % 5 === 0)
        c.fillText(
          String(i / 5 || 12).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[+d]),
          92 * Math.sin(theta),
          -92 * Math.cos(theta) + 3,
        )
      c.save()
      c.rotate(theta)
      c.fillRect(-1, -126, 2, i % 5 ? 7 : 13)
      c.restore()
    }
  })
  cyl(g, paint(0xffeed9, 0.64, 0, { map: dial }), 0, 0, 0.178, 0.349, 0.349, 0.014, 48).rotation.x = pi / 2
  for (const [a, r] of [
    [0.14, 0.28],
    [0.62, 0.175],
  ]) {
    const hand = group(g, 0, 0, 0.195)
    hand.rotation.z = a
    box(hand, iron, 0, r * 0.39, 0, 0.021, r, 0.012)
  }
  ball(g, copper, 0, 0, 0.205, 0.035, 0.035, 0.019)
}
function calendar(root: T.Group, m: Mats) {
  const g = group(root, -4.879, 1.775, -2.698, pi / 2)
  const paper = canvas(360, 512, (c) => {
    c.fillStyle = '#e8d9be'
    c.fillRect(0, 0, 360, 512)
    c.fillStyle = '#176569'
    c.fillRect(0, 0, 360, 101)
    c.textAlign = 'center'
    c.fillStyle = '#ffe9c2'
    c.font = 'bold 50px "Vazirmatn Variable",Tahoma'
    c.fillText('زمستان', 180, 66)
    c.fillStyle = '#8c211c'
    c.font = 'bold 211px "Vazirmatn Variable",Tahoma'
    c.fillText('۲۹', 180, 295)
    c.font = 'bold 42px "Vazirmatn Variable",Tahoma'
    c.fillStyle = '#173c40'
    c.fillText('دی ماه', 180, 372)
    c.strokeStyle = '#96764a'
    c.strokeRect(12, 9, 336, 485)
    c.fillRect(26, 398, 308, 3)
    c.font = 'bold 24px "Vazirmatn Variable",Tahoma'
    c.fillText('یادت نره گاز رو ببندی', 180, 461)
  })
  box(g, ivory, 0, 0, 0, 0.431, 0.6, 0.018)
  plane(g, paint(0xffffff, 0.87, 0, { map: paper }), 0, 0, 0.011, 0.425, 0.599)
  box(g, m.wood, 0, 0.316, 0.012, 0.472, 0.034, 0.044)
  for (const s of [-1, 1])
    pipe(
      g,
      iron,
      0.003,
      [
        [0, 0.44, 0],
        [0.197 * s, 0.317, 0.008],
      ],
      3,
    )
  ball(g, brass, 0, 0.44, 0.011, 0.013)
}

// East-facing louvres, backlit by the blue city sky.
function shutters(root: T.Group, m: Mats) {
  const g = group(root, 9.852, 2.053, 2.22, -pi / 2)
  const litGlass = lit(0x71bfff, 1.12)
  box(g, m.wood, 0, 0, 0, 2.07, 1.72, 0.103)
  plane(g, litGlass, 0, 0, 0.067, 1.91, 1.565)
  for (let j = 0; j < 20; j++) {
    const tilt = 0.75 + Math.sin(j * 0.93) * 0.09
    box(g, 0x597c92, 0, 0.758 - j * 0.079, 0.091, 1.937, 0.089, 0.014).rotation.x = tilt
  }
  for (const s of [-1, 1]) {
    box(g, m.wood, s * 0.979, 0, 0.102, 0.107, 1.72, 0.164, 0.012)
    box(g, m.wood, 0, s * 0.83, 0.121, 2.208, 0.128, 0.282, 0.017)
    box(g, brass, 0, s * 0.808, 0.266, 2.126, 0.009, 0.009)
    box(g, 0x28212a, 0.605 * s, 0, 0.137, 0.018, 1.596, 0.011)
    box(g, ivory, 0.855 + s * 0.023, 0, 0.123, 0.007, 1.547, 0.009)
  }
  box(g, m.wood, 0, 0, 0.15, 0.071, 1.589, 0.095)
  ball(g, brass, 0.878, -0.696, 0.162, 0.026, 0.057, 0.024)
  for (const x of [-0.56, 0.634]) {
    const h = x < 0 ? 0.21 : 0.35
    lathe(
      g,
      x < 0 ? china : ivory,
      x,
      -0.767,
      0.177,
      [
        [0.061, 0],
        [0.087, 0.035],
        [0.089, h * 0.45],
        [0.038, h * 0.78],
        [0.037, h],
        [0.041, h + 0.015],
        [0.026, h + 0.015],
        [0.021, h - 0.025],
      ],
      14,
    )
    for (let i = 0; i < 5; i++) {
      const dx = (i - 2) * 0.076,
        y = -0.77 + h + 0.26 + 0.12 * Math.cos(i * 3)
      pipe(
        g,
        0x384128,
        0.005,
        [
          [x, h - 0.79, 0.18],
          [x + dx * 0.33, h - 0.682, 0.18],
          [x + dx, y, 0.146],
        ],
        5,
      )
      for (const a of [-1, 1])
        ball(
          g,
          0x496453,
          x + dx + 0.023 * a,
          y - 0.05 + a * 0.057,
          0.155,
          0.056,
          0.018,
          0.024,
          7,
        ).rotation.z = a * 0.72
    }
  }
}
function crockery(root: T.Group, m: Mats) {
  // Matching plate rail with painted stoneware and glass-lidded tins.
  const g = group(root, 9.724, 2.224, -1.778, -pi / 2)
  box(g, m.wood, 0, 0, 0.061, 3.519, 0.074, 0.298, 0.012)
  box(g, brass, 0, 0.021, 0.214, 3.49, 0.014, 0.014)
  for (const x of [-1.46, 0, 1.46]) box(g, iron, x, -0.089, 0.064, 0.043, 0.225, 0.047).rotation.x = -0.69
  for (const x of [-1.195, -0.742, -0.287]) {
    const p = group(g, x, 0.247, 0.067)
    p.rotation.x = -0.17
    cyl(p, ivory, 0, 0, 0, 0.208, 0.169, 0.054, 28).rotation.x = pi / 2
    for (const rad of [0.125, 0.152, 0.19]) ring(p, china, 0, 0, 0.031, rad, 0.005)
    for (let i = 0; i < 8; i++) {
      const a = (i * pi) / 4
      ball(p, china, Math.sin(a) * 0.07, Math.cos(a) * 0.07, 0.03, 0.021, 0.047, 0.005, 6).rotation.z = -a
    }
    ball(p, brass, 0, 0, 0.029, 0.03, 0.03, 0.009)
  }
  for (let i = 0; i < 4; i++) {
    const x = 0.25 + i * 0.36
    const h = 0.214 + (3 - i) * 0.036
    cyl(g, i % 2 ? ivory : china, x, h / 2 + 0.039, 0.066, 0.123, 0.114, h)
    cyl(g, copper, x, h + 0.048, 0.066, 0.13, 0.13, 0.045)
    ball(g, brass, x, h + 0.081, 0.066, 0.026, 0.027, 0.026)
    ring(g, brass, x, 0.081, 0.066, 0.118, 0.004, pi / 2, 0, 16)
  }
  // Dish towel folded over the sink rail.
  box(root, brass, 7.06, 0.693, -3.134, 0.535, 0.029, 0.029)
  for (const x of [6.82, 7.3]) box(root, brass, x, 0.693, -3.188, 0.02, 0.02, 0.123)
  const towel = new T.PlaneGeometry(0.326, 0.439, 24, 18)
  const pos = towel.attributes.position
  const col = []
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      v = 0.22 - pos.getY(i)
    const z = 0.028 * Math.sin(x * 63 + v * 1.71) + 0.011 * Math.cos(x * 113)
    pos.setXYZ(i, x * (1 + 0.14 * v), 0.703 - v + 0.015 * Math.cos(x * 49) * v, z * (v + 0.39) + 0.016)
    const tint = new T.Color((v > 0.33 && v < 0.35) || (v > 0.376 && v < 0.407) ? 0x96281d : 0xf4d2a4)
    col.push(tint.r, tint.g, tint.b)
  }
  towel.setAttribute('color', new T.Float32BufferAttribute(col, 3))
  towel.computeVertexNormals()
  mesh(root, knit, towel, 7.06, 0, -3.137)
  // A slim task light under the upper cabinets.
  box(root, lit(0xffdf9a), 7.799, 1.936, -3.439, 2.483, 0.027, 0.041)
  for (const x of [7.825, 8.75, 6.9]) {
    for (const s of [-1, 1]) {
      box(root, 0x628681, x + s * 0.339, 2.435, -3.346, 0.026, 0.708, 0.024)
      box(root, 0x628681, x, 2.435 + s * 0.349, -3.346, 0.686, 0.027, 0.025)
    }
  }
}
// A tabletop radio on the sideboard. Leave the key and coat landings free.
function radio(root: T.Group, m: Mats) {
  const g = group(root, -0.527, 0.94, 3.531, pi)
  box(g, m.wood, 0, 0.16, 0, 0.49, 0.32, 0.227, 0.03)
  box(g, 0x261815, 0, 0.159, 0.119, 0.445, 0.255, 0.016)
  for (let i = 0; i < 12; i++) box(g, 0xb18455, -0.19 + 0.019 * i, 0.16, 0.13, 0.008, 0.221, 0.01)
  box(g, brass, 0.121, 0.213, 0.129, 0.15, 0.09, 0.014)
  box(g, china, 0.121, 0.213, 0.138, 0.136, 0.075, 0.014)
  for (let i = 0; i < 10; i++)
    box(g, ivory, 0.063 + 0.0125 * i, 0.216, 0.151, 0.003, i % 3 ? 0.018 : 0.034, 0.005)
  for (const x of [0.083, 0.17]) cyl(g, brass, x, 0.092, 0.146, 0.032, 0.032, 0.05, 12).rotation.x = pi / 2
}
export function details(root: T.Group, m: Mats) {
  calendar(root, m)
  clock(root, m)
  shutters(root, m)
  radio(root, m)
  // A wooden peg and curved hook support the hanging coat after pickup.
  box(root, m.wood, 0.03, 1.944, 3.861, 0.404, 0.119, 0.052, 0.022)
  pipe(root, brass, 0.019, [
    [0.03, 1.945, 3.858],
    [0.03, 1.912, 3.657],
    [0.03, 1.98, 3.627],
  ])
  ball(root, brass, 0.03, 1.983, 3.626, 0.031)
  crockery(root, m)
  // Reeded walnut dado on the two long sides of the hall.
  for (const s of [-1, 1]) {
    const g = group(root, 4.25 + s * 1.143, 0, 0.3, (-s * pi) / 2)
    box(g, m.wood, 0, 0.607, 0.012, 2.332, 0.747, 0.031)
    for (let i = -1; i <= 1; i++) {
      const x = i * 0.745
      for (const j of [-1, 1]) {
        box(g, 0x331a17, x + j * 0.328, 0.603, 0.029, 0.022, 0.579, 0.027)
        box(g, 0x331a17, x, 0.603 + j * 0.281, 0.029, 0.661, 0.02, 0.026)
      }
    }
    box(g, m.wood, 0, 0.985, 0.032, 2.317, 0.081, 0.1)
    box(g, brass, 0, 1.011, 0.086, 2.313, 0.014, 0.008)
    box(g, ivory, s * 0.851, 1.342, 0.015, 0.153, 0.187, 0.055, 0.014)
    box(g, 0x846749, s * 0.851, 1.342, 0.048, 0.095, 0.104, 0.021)
    box(g, ivory, s * 0.851, 1.342, 0.055, 0.074, 0.088, 0.028).rotation.x = 0.18
  }
  // Lay a continuous woven runner over the radiused free edge. A piece of
  // the top lies beneath the coat. Stay clear of the key at the foot.
  const fabric = new T.PlaneGeometry(1, 1, 36, 22)
  const p = fabric.attributes.position,
    colours = []
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i),
      v = p.getY(i) + 0.5
    const fold = 0.021 * Math.sin(u * 23 + v * 1.35) + 0.009 * Math.sin(u * 46 - 0.55 * v)
    const edge = T.MathUtils.smoothstep(v, 0.36, 0.63)
    const x =
      8.059 + fold * (1 - edge) + 0.081 * (1 - Math.cos(pi * 0.5 * edge)) + 1.434 * Math.max(0, v - 0.59)
    const y =
      0.321 +
      1.01 * Math.min(v, 0.36) +
      0.101 * Math.sin(pi * 0.5 * edge) +
      0.036 * Math.cos(u * 11) * (1 - edge) +
      fold * 0.19 * edge
    p.setXYZ(i, x, y, 2.035 + 0.98 * u + 0.015 * Math.cos(v * 6))
    const hem = (Math.abs(u) > 0.411 && Math.abs(u) < 0.45) || Math.abs(v - 0.091) < 0.018
    const shade = new T.Color(hem ? 0xd4a365 : Math.abs(u) > 0.475 || v < 0.038 ? 0x431d22 : 0x85251f)
    colours.push(shade.r, shade.g, shade.b)
  }
  fabric.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  fabric.computeVertexNormals()
  mesh(root, knit, fabric)
}
