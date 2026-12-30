import * as T from 'three'
import {
  pi,
  paint,
  lit,
  group,
  box,
  plane,
  ball,
  cyl,
  bake,
  type Mats,
  fade,
  mesh,
  iron,
  china,
  glow,
  brass,
} from './kit'
import { label } from './hearth'
import { createFlakes, lights, type Eye } from './flakes'

// Load the bakes alongside the house and the rig. All artwork comes from
// tools/snow_maps.py. Use a private seed so changes here never move pickups.
const loader = new T.TextureLoader()
function surface(name: string) {
  const t = loader.load(import.meta.env.BASE_URL + 'surfaces/snow-' + name + '.webp')
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}
export const maps = {
  spray: surface('spray'),
  path: surface('path'),
  masonry: surface('masonry'),
  ice: surface('ice'),
  sky: surface('sky'),
}

function cover(g: T.Group, snow: T.Material) {
  const packed = paint(0xdfebff, 0.91, 0, {
    map: maps.path,
    emissiveMap: maps.path,
    emissive: 0x364b66,
    bumpMap: maps.path,
    bumpScale: 0.0048,
  })
  const bed = new T.PlaneGeometry(8, 6, 88, 66)
  const p = bed.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) - 1,
      z = -7 - p.getY(i)
    const edge = Math.min(x + 4.96, 2.96 - x, z + 9.91)
    const wall = Math.exp(-(Math.max(0, edge) ** 2) / 0.104)
    const doorway = Math.exp(-((x + 3.67) ** 2) / 0.67 - (z + 10) ** 2 / 0.41)
    const drift =
      0.16 +
      0.063 * Math.sin(x * 5 + z * 2) +
      0.04 * Math.cos(x * 3 + z * 9) +
      0.014 * Math.cos(x * 18 + z * 15)
    const threshold = Math.exp(-((z + 4.05) ** 2) / 0.077) * (1 - T.MathUtils.smoothstep(x, 1, 1.42))
    const mound =
      0.12 *
      (Math.exp(-((x + 4.25) ** 2 + (z + 5.15) ** 2) / 0.27) +
        Math.exp(-((x - 2.37) ** 2 + (z + 9.24) ** 2) / 0.28))
    const ripple = 0.005 * Math.cos(x * 4.8 - z * 3.2) + 0.002 * Math.sin(x * 18 + z * 8)
    p.setZ(i, ripple - 0.004 + wall * drift * (1 - 0.98 * doorway) + mound + threshold * 0.07)
  }
  bed.computeVertexNormals()
  mesh(g, packed, bed, -1, 0, -7).rotation.x = -pi / 2
  // Snow-covered coping. Wavy outer lip softens the regular parapet.
  for (const [x, z, y, w, a] of [
    [-1, -10, 2.395, 8.23, 0],
    [-5, -7, 2.525, 6, pi / 2],
    [3, -7, 2.525, 6, pi / 2],
  ]) {
    const lip = new T.PlaneGeometry(w, 0.369, Math.floor(w * 10), 6)
    const v = lip.attributes.position
    for (let i = 0; i < v.count; i++) {
      const u = v.getX(i),
        r = v.getY(i)
      v.setZ(
        i,
        Math.sqrt(Math.max(0, 1 - (r / 0.185) ** 2)) *
          (0.082 + 0.014 * Math.sin(6 * u) + 0.009 * Math.cos(23 * u + x)) -
          0.032,
      )
    }
    lip.computeVertexNormals()
    const l = mesh(g, snow, lip, x, y, z)
    l.rotation.set(-pi / 2, a, 0, 'YXZ')
    box(g, snow, x, y - 0.038, z, w, 0.071, 0.355, 0.029).rotation.y = a
  }
}

// Build the tree from fixed, intersecting sprays. Each drooping branch is
// curved along its spine and cupped across the width, never camera-facing.
function conifers(g: T.Group, rnd: () => number) {
  const fir = paint(0xbcd8ed, 0.92, 0, {
    map: maps.spray,
    alphaTest: 0.39,
    side: T.DoubleSide,
    emissiveMap: maps.spray,
    emissive: 0x39485d,
    vertexColors: true,
  })
  const xyz: number[] = [],
    uv: number[] = [],
    indices: number[] = [],
    colors: number[] = []
  function spray(
    x: number,
    y: number,
    z: number,
    a: number,
    len: number,
    dy: number,
    w: number,
    roll: number,
  ) {
    const vx = Math.sin(a),
      vz = Math.cos(a),
      start = xyz.length / 3,
      bend = rnd() * 0.15 - 0.075
    const light = 0.63 + rnd() * 0.46
    for (let k = 0; k < 5; k++) {
      const t = k * 0.25
      for (let j = 0; j < 3; j++) {
        const side = j - 1,
          lateral = side * w * 0.5 * Math.cos(roll) + bend * t * t
        const height =
          y +
          dy * t +
          0.046 * t ** 6 +
          len * 0.075 * Math.sin(pi * t) +
          w * 0.5 * (Math.sin(roll) * side - 0.19 * Math.abs(side))
        xyz.push(x + vx * len * t + vz * lateral, height, z + vz * len * t - vx * lateral)
        const l = (0.29 + 0.74 * Math.min(t * 1.35, 1)) * light
        colors.push(l, l, l)
        uv.push(j / 2, t)
        if (k < 4 && j < 2) {
          const n = start + k * 3 + j
          indices.push(n, n + 3, n + 1, n + 1, n + 3, n + 4)
        }
      }
    }
  }
  for (const [x, z, h] of [
    [-4.25, -5.15, 3.98],
    [2.37, -9.24, 4.37],
  ]) {
    cyl(g, 0x382f2a, x, h * 0.49, z, 0.017, 0.127, h * 0.972, 10)
    for (let k = 0; k < 96; k++) {
      const t = (k + rnd() * 0.9) / 96,
        a = k * 2.399963 + rnd() * 0.67
      const length = (0.75 + 0.39 * rnd()) * (1 - 0.84 * t)
      const y = 0.86 + t * (h - 0.89),
        sag = length * (-0.2 - rnd() * 0.35) + 0.14 * t
      const u = x + Math.sin(3 * t) * 0.042,
        v = z + Math.sin(4 * t) * 0.039
      spray(u, y, v, a, length, sag, length * 0.69, 0.51 * (rnd() - 0.5))
      for (const s of [-1, 1]) {
        const b = 0.17 + 0.23 * rnd()
        spray(
          u + length * b * Math.sin(a),
          y + sag * b,
          v + length * b * Math.cos(a),
          a + s * (0.32 + 0.41 * rnd()),
          length * (0.41 + 0.24 * rnd()),
          sag * (0.64 + rnd() * 0.43) - 0.05,
          length * 0.44,
          s * (0.42 + 0.75 * rnd()),
        )
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  mesh(g, fir, geo)
}

function neighborhood(g: T.Group, snow: T.Material, warm: T.Material, rnd: () => number) {
  const dusk = new T.MeshBasicMaterial({
    map: maps.sky,
    side: T.BackSide,
    toneMapped: false,
    fog: false,
    depthWrite: false,
  })
  const dome = new T.SphereGeometry(47, 64, 32),
    uv = dome.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setY(i, (uv.getY(i) - 0.5) * 2 + 20 / 90)
  mesh(g, dusk, dome, -1, 1.35, -7)
  const p = new T.Vector3(),
    v = new T.Vector3(),
    up = new T.Vector3(0, 1, 0)
  function branch(a: T.Vector3, b: T.Vector3, w: number, t: number, c: number) {
    v.subVectors(b, a)
    p.lerpVectors(a, b, 0.5)
    const obj = cyl(g, c, p.x, p.y, p.z, t, w, v.length(), 4)
    obj.quaternion.setFromUnitVectors(up, v.normalize())
  }
  // Old fruit trees, with tapering scaffold limbs and forked winter twigs.
  for (const [x, z, h] of [
    [0.33, -11.2, 4.57],
    [-2.35, -11.9, 3.92],
    [-6.84, -5.7, 4.31],
  ]) {
    const stem = new T.Vector3(x, 0, z)
    const crown = new T.Vector3(x + 0.18, h, z - 0.14)
    branch(stem, crown, 0.125, 0.014, 0x2d2530)
    for (let j = 0; j < 12; j++) {
      const t = j / 12,
        a = j * 2.4 + rnd(),
        l = (0.58 + 0.97 * rnd()) * (1 - 0.63 * t)
      const root = stem.clone().lerp(crown, 0.45 + t * 0.5)
      const tip = root.clone().add(new T.Vector3(l * Math.sin(a), 0.31 + 0.47 * rnd(), l * Math.cos(a)))
      const mid = root
        .clone()
        .lerp(tip, 0.42)
        .add(new T.Vector3(0.08, -0.13, 0))
      branch(root, mid, 0.037, 0.026, 0x352932)
      branch(mid, tip, 0.027, 0.009, 0x352932)
      branch(
        root.clone().add(new T.Vector3(0, 0.033, 0)),
        mid.clone().add(new T.Vector3(0, 0.022, 0)),
        0.019,
        0.011,
        0x95b2cc,
      )
      for (let k = 0; k < 6; k++) {
        const b = a + (k % 2 ? 1 : -1) * rnd() * 1.39
        const base = mid.clone().lerp(tip, k / 5),
          end = base.clone().add(new T.Vector3(0.31 * Math.sin(b), 0.12 + rnd() * 0.48, 0.31 * Math.cos(b)))
        branch(base, end, 0.012, 0.002, 0x322834)
        if (k % 2 === 0)
          branch(
            base.clone().lerp(end, 0.58),
            end.clone().add(new T.Vector3(0.16, 0.047, -0.18)),
            0.007,
            0.001,
            0x322834,
          )
      }
    }
  }
  // Detached roof access rooms, aerials and corrugated rooftop coolers.
  for (const [x, z, h, w] of [
    [-9, -14, 3.06, 5],
    [-3.2, -17, 3.76, 4.32],
    [2, -16, 4.64, 4.3],
    [6.8, -13.6, 3.81, 4.5],
    [8.65, -7, 4.4, 4.3],
    [-9, -5, 3.68, 3.56],
  ]) {
    const b = group(g, x, 0, z, z > -10 ? (x < 0 ? pi / 2 : -pi / 2) : 0)
    box(b, 0x3c4656, 0, h / 2, 0, w, h, 2.08)
    box(b, 0x233145, 0, h - 0.158, 0, w + 0.12, 0.11, 2.18)
    box(b, snow, 0, h - 0.025, 0, w + 0.15, 0.082, 2.23)
    for (const s of [-1, 1]) {
      box(b, 0x212933, s * 0.26 * w, h - 0.9, 1.045, 1.1, 1.12, 0.09)
      for (let i = -1; i <= 1; i++)
        box(
          b,
          rnd() < 0.48 ? warm : 0x344c64,
          s * 0.26 * w + 0.306 * i,
          h - 0.88,
          1.099,
          0.267,
          0.873,
          0.067,
        )
      box(b, snow, s * 0.26 * w, h - 1.42, 1.136, 1.19, 0.058, 0.24)
    }
    box(b, 0x414d5e, -0.62, h + 0.346, -0.27, 0.87, 0.728, 0.846)
    box(b, snow, -0.62, h + 0.73, -0.27, 0.966, 0.061, 0.929)
    for (let k = 0; k < 7; k++) box(b, 0x263345, -0.62, h + 0.1 + k * 0.078, 0.165, 0.748, 0.031, 0.047)
    cyl(b, 0x283444, 1.06, h + 0.772, 0, 0.013, 0.024, 1.58, 5)
    for (let k = 0; k < 3; k++)
      box(b, 0x283444, 1.05, h + 1.169 + k * 0.198, 0, 0.835 - k * 0.132, 0.022, 0.038)
  }
  return dusk
}

function flurry(scene: T.Scene) {
  // The same snow as in the streets, kept inside the walls of the yard.
  const clock = { value: 0 },
    lamps = lights()
  for (const [i, [x, y, z, r, c, power]] of [
    [-3.45, 2.6, -13.2, 6.5, 0xffa552, 1.7],
    [-2.61, 1.92, -9.4, 4, 0xff9837, 1.1],
    [-4.73, 1.92, -9.4, 4, 0xff9837, 1.1],
  ].entries()) {
    lamps.at.value[i].set(x, y, z, r)
    lamps.hue.value[i].setHex(c).multiplyScalar(power)
  }
  const mid = new T.Vector3(-1, 4, -8.22)
  const flakes = createFlakes(scene, { count: 3400, span: new T.Vector3(8.74, 8, 7.8), lamps, clock, air: new T.Color(0.42, 0.52, 0.68) })
  return (time: number, high: boolean, view: Eye) => {
    const dt = Math.min(0.1, Math.max(0, time - clock.value))
    clock.value = time
    flakes.draw(high ? 1 : 0.36, { ...view, mid, storm: 0, calm: 0.4, dt })
  }
}

export function winter(scene: T.Scene, m: Mats) {
  let seed = 396
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const g = group(scene)
  const snow = paint(0xd4e7fc, 0.88, 0, { emissive: 0x192f4c })
  const light = lit(0xffc767, 1.42)
  maps.masonry.wrapS = maps.masonry.wrapT = T.RepeatWrapping
  const masonry = paint(0xffffff, 0.84, 0, { map: maps.masonry, bumpMap: maps.masonry, bumpScale: 0.006 })
  masonry.userData.uv = 2.1
  cover(g, snow)
  for (const x of [-5, 3]) {
    box(g, masonry, x, 1.25, -7, 0.2, 2.5, 6)
    for (const z of [-5.64, -8.25]) {
      box(g, masonry, x, 1.3, z, 0.33, 2.6, 0.366)
      box(g, snow, x, 2.605, z, 0.426, 0.129, 0.428, 0.05)
    }
  }
  // Leave a reveal behind the working gate. The simulation's perimeter
  // remains solid. Only the ending camera ever crosses the threshold.
  box(g, masonry, -4.87, 1.18, -10, 0.46, 2.36, 0.235)
  box(g, masonry, 0.18, 1.18, -10, 5.84, 2.36, 0.235)
  box(g, snow, -2, -0.05, -15.05, 22, 0.16, 10.4)
  box(g, masonry, -2, 0.68, -14.15, 18, 1.38, 0.21)
  box(g, snow, -2, 1.382, -14.15, 18, 0.098, 0.34, 0.04)
  for (let i = -4; i < 5; i++) {
    const x = -3.7 + i * 1.64
    box(g, masonry, x, 0.774, -14.09, 0.31, 1.55, 0.32)
    box(g, snow, x, 1.59, -14.09, 0.431, 0.133, 0.418, 0.052)
    ball(g, snow, x, -0.034, -13.83, 0.54).scale.set(2.37, 0.48, 1.4)
  }
  const pole = group(g, -3.45, 0, -13.45)
  cyl(pole, iron, 0, 1.22, 0, 0.04, 0.077, 2.44, 9)
  cyl(pole, iron, 0, 0.218, 0, 0.114, 0.164, 0.436, 9)
  cyl(pole, iron, 0, 2.347, 0, 0.178, 0.071, 0.165, 8)
  cyl(pole, light, 0, 2.59, 0, 0.189, 0.126, 0.344, 8)
  for (const s of [-1, 1]) cyl(pole, iron, s * 0.14, 2.59, 0.086, 0.015, 0.015, 0.361, 6)
  cyl(pole, iron, 0, 2.813, 0, 0.087, 0.271, 0.137, 8)
  cyl(pole, snow, 0, 2.85, 0, 0.069, 0.261, 0.115, 8)
  glow(scene, -3.45, 2.6, -13.22, 2.73, 0xffa552, 0.57)
  glow(scene, -3.45, 2.6, -13.21, 0.93, 0xffd092, 0.74)
  const spill = new T.MeshBasicMaterial({
    map: fade,
    color: 0xffae65,
    opacity: 0.45,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  })
  plane(g, spill, -3.45, 0.036, -13.31, 4.72, 4.95, -pi / 2)
  plane(g, spill, -3.45, 0.93, -14.033, 4.26, 1.81)

  box(g, m.tile, -1.38, 0.198, -7.2, 3.2, 0.397, 1.7, 0.1)
  const ice = paint(0x9bc7e4, 0.24, 0.25, {
    map: maps.ice,
    emissiveMap: maps.ice,
    emissive: 0x354663,
    bumpMap: maps.ice,
    bumpScale: 0.007,
  })
  plane(g, ice, -1.38, 0.425, -7.2, 3, 1.49, -pi / 2)
  for (const s of [-1, 1]) {
    box(g, snow, -1.38 + s * 1.53, 0.439, -7.2, 0.177, 0.104, 1.694, 0.041)
    box(g, snow, -1.38, 0.439, -7.2 + s * 0.798, 3.118, 0.104, 0.159, 0.05)
  }
  const trim = group(g, -3.67, 0, -9.804)
  const hinge = group(scene, -4.58, 0, -9.804)
  const gate = group(hinge, 0.91, 0, 0)
  box(gate, iron, 0, 1.204, 0, 1.974, 2.413, 0.152, 0.023)
  for (const s of [-1, 1]) {
    box(gate, china, s * 0.451, 1.151, 0.089, 0.873, 2.253, 0.085, 0.043)
    for (let i = 0; i < 5; i++) box(gate, iron, s * (0.092 + 0.18 * i), 1.242, 0.161, 0.014, 2.197, 0.02)
    ball(gate, brass, s * 0.187, 1.122, 0.194, 0.079)
    box(trim, masonry, s * 1.061, 1.361, 0, 0.295, 2.722, 0.448)
    box(trim, snow, s * 1.061, 2.733, 0, 0.374, 0.121, 0.515, 0.05)
  }
  box(gate, iron, 0, 1.888, 0.154, 1, 0.386, 0.088)
  plane(gate, label('خروج', '#ffdc78', 120), 0, 1.895, 0.212, 0.891, 0.272)
  box(gate, light, 0, 2.375, 0.154, 0.724, 0.129, 0.114, 0.032)

  for (const s of [-1, 1]) {
    for (const h of [0.35, 1.55, 2.16]) box(gate, iron, 0.45 * s, h, 0.17, 0.9, 0.049, 0.024)
    for (let i = 0; i < 5; i++) {
      const motif = box(gate, brass, s * (0.092 + 0.18 * i), 0.59, 0.18, 0.079, 0.079, 0.024)
      motif.rotation.z = pi / 4
    }
    const l = group(trim, 1.058 * s, 1.922, 0.304)
    cyl(l, light, 0, 0, 0, 0.069, 0.056, 0.235, 6)
    cyl(l, iron, 0, 0.144, 0, 0.04, 0.119, 0.074, 6)
    cyl(l, iron, 0, -0.139, 0, 0.087, 0.036, 0.061, 6)
    box(l, iron, 0, 0.14, -0.095, 0.033, 0.036, 0.226)
    glow(scene, -3.67 + s * 1.058, 1.922, -9.41, 1.16, 0xff9837, 0.44)
  }
  bake(hinge)
  glow(hinge, 0.91, 2.375, 0.324, 1.87, 0xffa45d, 0.22)
  conifers(g, rnd)
  g.renderOrder = 2
  const dusk = neighborhood(g, snow, light, rnd)
  bake(g)
  g.traverse((o) => {
    if (o instanceof T.Mesh && o.material === dusk) {
      o.castShadow = false
      o.renderOrder = 5
    }
  })
  const fall = flurry(scene)
  return (time: number, high: boolean, exit: number, view: Eye) => {
    hinge.rotation.y = exit * 1.61
    fall(time, high, view)
  }
}
