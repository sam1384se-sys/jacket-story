import * as T from 'three'
import {
  box,
  cyl,
  group,
  plane,
  pipe,
  bake,
  lit,
  paint,
  glow,
  contact,
  fade,
  pi,
  iron,
  mesh,
  type Mats,
} from './kit'
import { lampPost, vigil } from './sim'
import { maps } from './winter'
import { createFlakes, lights, type Eye } from './flakes'
import { remnants } from './remnants'
import { testimony } from './testimony'

const { sin, cos } = Math

function gusts(scene: T.Scene, random: () => number) {
  // The flakes of before rolled this many dice, and the bricks come after them.
  for (let j = 0; j < 5250 * 3; j++) random()
  const clock = { value: 0 },
    lamps = lights(),
    mid = new T.Vector3(0, 4, -14)
  lamps.at.value[0].set(lampPost.x + 0.357, 3.3, lampPost.z + 0.65, 7.5)
  const flakes = createFlakes(scene, { count: 6500, span: new T.Vector3(15, 8, 10), lamps, clock, air: new T.Color(0.4, 0.5, 0.66) })
  return (t: number, high: boolean, view: Eye, lamp: T.Color) => {
    const dt = Math.min(0.1, Math.max(0, t - clock.value))
    clock.value = t
    lamps.hue.value[0].copy(lamp).multiplyScalar(2)
    flakes.draw(high ? 1 : 0.38, { ...view, mid, storm: 0.15, calm: 0.7, dt })
  }
}

// The environment renders in its own pass after the gate fade. Static meshes
// share materials with the existing winter scene. No house or AI draw calls.
export function makeAlley(m: Mats, mother: T.Group, environment: T.Texture | null) {
  const scene = new T.Scene()
  scene.environment = environment
  scene.environmentIntensity = 0.086
  scene.background = new T.Color(0x182d48)
  scene.fog = new T.FogExp2(0x354b69, 0.074)
  const g = group(scene)
  let seed = 49187
  const rnd = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const ice = paint(0xabc8e4, 0.19, 0.27, { emissive: 0x315376 })
  const snow = paint(0xa0b2ce, 0.87, 0, { emissive: 0x13223a })
  const bricks = paint(0x7e8ea5, 0.91, 0, { map: maps.masonry, bumpMap: maps.masonry, bumpScale: 0.012 })
  bricks.userData.uv = 2.3
  const frost = paint(0x52708a, 0.53, 0.19, {
    map: maps.ice,
    bumpMap: maps.ice,
    emissive: 0x293b4b,
    emissiveMap: maps.ice,
    bumpScale: 0.007,
  })
  const amber = lit(0xffc790, 1.23),
    pale = lit(0x7f94a6, 0.92),
    lastLight = lit(0xfdad67)
  const blue = 0x233d53,
    seal = 0x111e31
  const sky = new T.MeshBasicMaterial({
    map: maps.sky,
    side: T.BackSide,
    fog: false,
    toneMapped: false,
    depthWrite: false,
  })
  const sphere = new T.SphereGeometry(36, 48, 28),
    uv = sphere.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setY(i, (uv.getY(i) - 0.5) * 2 + 0.222)
  mesh(scene, sky, sphere, 0, 1, -14)
  const dim = lit(0xb18f79, 0.58)
  // Window panes sit behind wood frames, frost and thin external iron rails.
  function windowFrame(b: T.Group, x: number, y: number, z: number, w: number, h: number, on: number) {
    const window = group(b, x, y, z)
    box(window, seal, 0, 0, 0, w + 0.19, h + 0.22, 0.137)
    box(window, 0x4d5863, 0, 0, 0.075, w + 0.09, h + 0.12, 0.064)
    for (let k = -1; k <= 1; k++) {
      const px = (k * w) / 3
      const glass = on === 2 ? lastLight : on === 1 ? (k ? dim : amber) : on === 3 ? pale : frost
      box(window, glass, px, 0, 0.103, w / 3 - 0.042, h, 0.026)
      box(window, frost, px, -h * 0.39, 0.122, w / 3 - 0.041, h * 0.21, 0.018)
      for (const sy of [-0.31, 0.27]) box(window, blue, px, h * sy, 0.142, w * 0.34, 0.028, 0.038)
    }
    for (const side of [-1, 1]) {
      box(window, seal, (side * w) / 6, 0, 0.151, 0.038, h + 0.03, 0.038)
      box(window, seal, 0, side * h * 0.53, 0.121, w + 0.12, 0.044, 0.194)
    }
    box(window, snow, 0, -h * 0.51, 0.198, w + 0.18, 0.076, 0.217, 0.028)
    for (let i = 0; i < 6; i++) {
      const size = 0.025 + rnd() ** 2 * 0.24
      cyl(window, ice, (rnd() - 0.5) * w, -h * 0.51 - size * 0.5, 0.277, 0.012 + size * 0.04, 0.001, size, 6)
    }
  }
  // Brick garden walls, house numbers in tile colours and frost in the joints.
  for (const z of [-18.06, -9.96]) {
    box(g, bricks, 0, 1.48, z, 12.8, 2.96, 0.4)
    box(g, seal, 0, 2.966, z, 12.8, 0.083, 0.54)
    box(g, snow, 0, 3.027, z, 12.9, 0.103, 0.579, 0.033)
    for (const x of [-5.5, 0.78, 5.63]) {
      box(g, bricks, x, 1.58, z, 0.34, 3.16, 0.53)
      box(g, snow, x, 3.16, z, 0.486, 0.12, 0.649, 0.04)
    }
  }
  box(g, 0x212e3a, -2.34, 1.565, -17.847, 5.974, 2.63, 0.038)
  testimony(g, rnd, ice)
  for (const s of [-1, 1]) {
    const side = group(g, s * 6.32, 0, -14, (-s * pi) / 2)
    box(side, bricks, 0, 3.12, 0, 8.3, 6.24, 0.41)
    for (let j = 0; j < 2; j++) {
      const x = j ? -1.98 : 1.98
      windowFrame(side, x, 4.406, 0.207, 1.76, 1.86, s === 1 && j ? 2 : j)
      if ((j ? 1 : -1) === s) windowFrame(side, x, 1.751, 0.195, 1.68, 1.26, 0)
      else {
        const shutter = group(side, x, 1.37, 0.231)
        box(shutter, 0x233b48, 0, 0, 0, 2.46, 2.74, 0.079)
        for (let p = 0; p < 33; p++) box(shutter, 0x435364, 0, p * 0.077 - 1.25, 0.039, 2.31, 0.023, 0.039)
        box(shutter, seal, 0, 1.395, 0.087, 2.67, 0.184, 0.24)
        box(shutter, snow, 0, 1.503, 0.128, 2.71, 0.112, 0.283, 0.028)
      }
    }
    for (const h of [3.19, 6.19]) {
      box(side, seal, 0, h, 0.26, 8.4, 0.183, 0.223)
      box(side, snow, 0, h + 0.107, 0.295, 8.4, 0.08, 0.281)
    }
    pipe(side, iron, 0.051, [
      [0, 6.22, 0.417],
      [0, 4, 0.361],
      [0, 0.73, 0.361],
      [0.23, 0.23, 0.393],
      [0.48, 0.2, 0.422],
    ])
    for (let j = 0; j < 5; j++) box(side, seal, 0, 0.32 + j * 1.29, 0.37, 0.154, 0.076, 0.13)
    for (let j = 0; j < 3; j++) box(side, 0x69727c, 0.57 + j * 0.31, 1.47, 0.294, 0.27, 0.432, 0.116, 0.026)
    const bench = group(side, -2.06 * s, 0.07, 0.6)
    for (let j = 0; j < 4; j++) box(bench, m.wood, 0, 0.351, j * 0.124 - 0.186, 1.47, 0.069, 0.11, 0.014)
    box(bench, snow, 0, 0.414, 0, 1.512, 0.097, 0.558, 0.042)
    for (const a of [-1, 1]) {
      box(bench, iron, a * 0.528, 0.161, 0, 0.066, 0.376, 0.351)
      box(bench, iron, a * 0.528, 0.56, -0.207, 0.063, 0.771, 0.054)
    }
    for (let k = 0; k < 2; k++) box(bench, m.wood, 0, 0.686 + k * 0.139, -0.224, 1.46, 0.122, 0.051)
    box(bench, snow, 0, 0.912, -0.219, 1.48, 0.063, 0.1, 0.021)
    contact(side, -2.06 * s, 0.67, 1.76, 1.13, 0.083)
  }
  // The back of the same teal gate seen from the street.
  const home = group(g, 0, 0, -10.23, pi)
  box(home, iron, 0, 1.28, 0, 2.05, 2.55, 0.17)
  for (const s of [-1, 1]) {
    box(home, 0x195563, s * 0.475, 1.24, 0.101, 0.904, 2.35, 0.106)
    for (let i = 0; i < 5; i++) box(home, iron, s * (0.085 + 0.185 * i), 1.29, 0.168, 0.022, 2.26, 0.039)
    for (const y of [0.36, 1.45, 2.24]) box(home, iron, 0.497 * s, y, 0.183, 0.948, 0.05, 0.038)
    box(home, bricks, 1.14 * s, 1.386, 0, 0.29, 2.76, 0.353)
    box(home, snow, 1.14 * s, 2.827, 0, 0.37, 0.145, 0.457, 0.038)
  }
  box(home, seal, 0, 1.147, 0.183, 0.42, 0.091, 0.067)
  pipe(home, iron, 0.016, [
    [-0.16, 1.16, 0.228],
    [-0.19, 1.058, 0.262],
    [-0.16, 0.942, 0.22],
  ])
  windowFrame(home, -3.64, 1.81, -0.068, 1.83, 1.11, 2)
  windowFrame(home, 3.33, 1.72, -0.068, 1.96, 1.32, 0)
  for (const [i, x] of [-8.14, -2.63, 2.48, 8.25].entries()) {
    const h = [7.8, 6.05, 8.87, 6.77][i]
    const b = group(g, x, 0, -20.09 - rnd() * 0.61)
    box(b, i % 2 ? bricks : 0x465062, 0, h / 2, 0, 5.16, h, 2.21)
    for (const y of [4.56, 7.25]) {
      if (h < y + 0.5) continue
      for (const side of [-1, 1])
        windowFrame(
          b,
          side * 1.16,
          y,
          1.12,
          1.47,
          1.32,
          x < 0 && side > 0 && y < 5 ? 2 : rnd() < 0.17 ? 1 : 0,
        )
      box(b, seal, 0, y - 0.925, 1.106, 5.17, 0.116, 0.29)
      box(b, snow, 0, y - 0.865, 1.135, 5.2, 0.085, 0.324)
    }
    box(b, snow, 0, h, 0, 5.3, 0.133, 2.43)
    box(b, 0x3a4856, 1, h + 0.419, 0, 1.34, 0.89, 1.012)
    for (let k = 0; k < 7; k++) box(b, seal, 1, h + 0.183 + 0.077 * k, 0.52, 1.1, 0.034, 0.031)
    box(b, snow, 1, h + 0.876, 0, 1.437, 0.092, 1.157)
    cyl(b, iron, -0.78, h + 0.94, 0, 0.018, 0.034, 2.17)
    for (let j = 0; j < 3; j++) box(b, iron, -0.81, h + 1.58 + 0.15 * j, 0, 0.997 - j * 0.169, 0.023, 0.029)
  }
  for (let j = 0; j < 6; j++) {
    const y = 4.8 + j * 0.413,
      z = -17.6 + j * 1.3
    pipe(
      g,
      seal,
      0.011 + rnd() * 0.009,
      [
        [-6.13, y, z],
        [0.15, y - 0.76 - rnd() * 0.8, z + 0.13],
        [6.16, y - 0.34, z - 0.4],
      ],
      28,
    )
  }

  // Barren fruit trees rise above the garden wall. Snow sits on the
  // upper arcs of the branches, with darker, finer twigs in silhouette.
  for (const [x, z, height] of [
    [-0.24, -18.62, 5.64],
    [5.45, -18.61, 5.75],
    [-4.21, -18.64, 5.06],
    [-1.59, -9.24, 6.43],
    [4.38, -9.22, 6.08],
  ]) {
    const trunk = group(g, x, 0, z)
    const bark = 0x1a202c
    pipe(trunk, bark, 0.1, [
      [0, 0, 0],
      [0.05, 2.4, 0.01],
      [-0.06, 3.31, 0],
      [0.23, 4, 0.066],
      [0.15, height, 0.026],
    ])
    for (let i = 0; i < 12; i++) {
      const y = 3.13 + 0.18 * i,
        dir = i % 2 ? 1 : -1
      const span = dir * (0.74 + rnd() * 0.74) * (1.14 - i * 0.045)
      const high = 0.58 + rnd() * 0.78
      const stem = (f: number) => [
        0.12 + span * f,
        y + high * f * f + 0.063 * sin(8 * f + i),
        0.09 + 0.196 * cos(i) * f,
      ]
      const nodes = [0, 0.28, 0.49, 0.76, 1].map(stem)
      pipe(trunk, bark, 0.031, nodes, 8)
      pipe(
        trunk,
        snow,
        0.017,
        nodes.slice(0, 4).map(([x, y, z]) => [x, y + 0.03, z]),
        6,
      )
      for (let j = 0; j < 5; j++) {
        const [a, b, c] = stem(0.27 + 0.14 * j)
        const h = rnd() * 0.54 + 0.18,
          r = (rnd() - 0.5) * 0.68
        pipe(
          trunk,
          bark,
          0.011,
          [
            [a, b, c],
            [a + 0.04, b + h * 0.46, c],
            [a + r, b + h, c + 0.062],
          ],
          4,
        )
        pipe(
          trunk,
          bark,
          0.006,
          [
            [a + 0.04, b + h * 0.46, c],
            [a - 0.132, b + 0.5 * h + 0.16, c - 0.049],
          ],
          2,
        )
      }
    }
  }
  const pole = group(g, lampPost.x, 0, lampPost.z)
  cyl(pole, iron, 0, 1.79, 0, 0.04, 0.075, 3.591, 12)
  cyl(pole, iron, 0, 0.25, 0, 0.104, 0.15, 0.55, 12)
  pipe(pole, iron, 0.042, [
    [0, 3.42, 0],
    [0.026, 3.69, 0.17],
    [0.22, 3.71, 0.54],
    [0.356, 3.51, 0.65],
  ])
  cyl(pole, seal, 0.357, 3.487, 0.65, 0.07, 0.29, 0.197, 12)
  cyl(pole, snow, 0.357, 3.529, 0.65, 0.074, 0.286, 0.162, 12)
  cyl(pole, amber, 0.357, 3.356, 0.65, 0.199, 0.131, 0.132, 12)
  glow(scene, 0.727, 3.349, -16.57, 1.47, 0xffb270, 0.41)
  glow(scene, 0.727, 3.349, -16.57, 3.24, 0xffcfa3, 0.141)
  contact(g, lampPost.x, lampPost.z, 0.85, 0.78, 0.023)
  const halo = new T.MeshBasicMaterial({
    map: fade,
    color: 0xffc495,
    transparent: true,
    depthWrite: false,
    opacity: 0.184,
    blending: T.AdditiveBlending,
  })
  plane(g, halo, 1.16, 0.012, -16.05, 4.6, 4.26, -pi / 2)
  remnants(group(g, -2.36, 0, -14.15))
  contact(g, vigil.x, vigil.z, 1.74, 1.15, 0.011)
  contact(g, vigil.x, vigil.z, 0.9, 0.71, 0.015)
  const moon = new T.DirectionalLight(0x83baff, 1.13)
  moon.position.set(-4.9, 8.61, -12.9)
  moon.target.position.set(1, 0, -16)
  // The street is static. Render its shadow map only on first use.
  moon.castShadow = true
  Object.assign(moon.shadow.camera, { left: -7, right: 7, top: 6, bottom: -6, near: 0.32, far: 21 })
  moon.shadow.mapSize.set(1024, 1024)
  moon.shadow.bias = -0.0003
  moon.shadow.normalBias = 0.014
  moon.shadow.autoUpdate = false
  moon.shadow.needsUpdate = true
  const light = new T.PointLight(0xffc684, 7.92, 6.94, 1.94)
  light.position.set(0.74, 3.24, -16.56)
  const fill = new T.PointLight(0xb9d2ff, 1.84, 4.6, 2)
  fill.position.set(1.12, 2.18, -14.73)
  scene.add(light, fill, moon, moon.target, new T.HemisphereLight(0x8fb7eb, 0x7c87a1, 0.856))
  mother.position.set(vigil.x, 0, vigil.z)
  mother.rotation.y = -0.244
  mother.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    o.castShadow = true
    o.receiveShadow = true
    const mat = o.material as T.MeshStandardMaterial
    if (mat.name === 'Wool') {
      mat.onBeforeCompile = (shader) => {
        shader.vertexShader =
          'varying vec3 thread;\n' +
          shader.vertexShader.replace(
            '#include <begin_vertex>',
            '#include <begin_vertex>\n thread=position;',
          )
        shader.fragmentShader =
          'varying vec3 thread;\n' +
          shader.fragmentShader.replace(
            '#include <color_fragment>',
            `
          #include <color_fragment>
          vec2 coord=vec2(thread.x+thread.z*.62,thread.y+thread.z*.19);
          float weave=sin(coord.x*1321.)*sin(coord.y*1317.);
          diffuseColor.rgb*=1.+.13*weave*(1.-smoothstep(.001,.004,length(fwidth(coord))));
        `,
          )
      }
    }
  })
  scene.add(mother)
  bake(g)
  const flakes = gusts(scene, rnd)
  const breaths = Array.from({ length: 4 }, () => glow(scene, 0, 0, 0, 0.24, 0xd0e3ff, 0))
  return {
    scene,
    draw(t: number, high: boolean, view: Eye) {
      flakes(t, high, view, lastLight.color)
      const phase = t % 12.75
      lastLight.color
        .setHex(0xd1966c)
        .multiplyScalar(
          phase > 8.6
            ? 0.055
            : phase < 0.43 || Math.abs(phase - 8.46) < 0.051
              ? 0.18
              : 0.82 + 0.044 * sin(t * 7),
        )
      for (const [i, s] of breaths.entries()) {
        const a = ((t - i * 0.081 + 3.52) % 3.52) / 1.76
        s.visible = a < 1
        s.position.set(
          vigil.x - 0.138 - 0.33 * a - 0.021 * i,
          1.414 + 0.22 * a + 0.013 * i,
          vigil.z + 0.254 + 0.37 * a,
        )
        s.scale.set(0.095 + 0.39 * a, 0.056 + 0.255 * a, 1)
        s.material.opacity = 0.084 * sin(pi * a)
      }
    },
  }
}
