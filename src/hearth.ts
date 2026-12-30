import * as T from 'three'
import {
  pi,
  rand,
  paint,
  brass,
  copper,
  iron,
  ivory,
  china,
  black,
  canvas,
  group,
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
const enamel = paint(0x482325, 0.31, 0.52),
  cream = paint(0xc9ae87, 0.37, 0.45)
const glass = paint(0xb5e7ee, 0.19, 0.3, {
  transparent: true,
  opacity: 0.32,
  depthWrite: false,
  side: T.DoubleSide,
})
const tea = paint(0x9e2b05, 0.23, 0.17, { emissive: 0x5d0f01 })
export function label(text: string, color = '#fff0c0', size = 80, w = 512, h = 128) {
  const map = canvas(w, h, (c) => {
    c.font = '900 ' + size + 'px "Vazirmatn Variable", Tahoma'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = color
    c.fillText(text, w / 2, h * 0.54, w * 0.96)
  })
  return new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })
}
export function hearth(scene: T.Scene) {
  const g = group(scene, -3.42, 0, -3.55)
  contact(g, 0, 0, 2.6, 1.42)
  for (const i of [-1, 1]) {
    box(g, iron, 0.54 * i, 0.096, 0, 0.142, 0.186, 0.48, 0.035)
    box(g, cream, 0.631 * i, 0.59, 0, 0.126, 0.91, 0.574, 0.04)
    box(g, brass, 0.602 * i, 0.601, 0.292, 0.018, 0.83, 0.019, 0.005)
    for (let k = 0; k < 8; k++) box(g, black, 0.695 * i, 0.76 + k * 0.029, 0, 0.012, 0.014, 0.355)
  }
  box(g, enamel, 0, 0.562, 0, 1.262, 0.87, 0.54, 0.04)
  box(g, cream, 0, 0.17, 0, 1.398, 0.09, 0.6, 0.028)
  box(g, enamel, 0, 1.048, 0, 1.445, 0.1, 0.633, 0.032)
  box(g, brass, 0, 0.994, 0, 1.425, 0.018, 0.623, 0.008)
  for (let i = 0; i < 32; i++) box(g, iron, (i - 15.5) * 0.041, 1.104, 0.04, 0.019, 0.006, 0.35)
  box(g, brass, 0, 0.62, 0.274, 1.159, 0.563, 0.065, 0.028)
  box(g, iron, 0, 0.62, 0.3, 1.119, 0.533, 0.048, 0.045)
  box(g, black, 0, 0.62, 0.331, 1.038, 0.455, 0.027, 0.02)
  for (let i = 0; i <= 6; i++) {
    box(g, iron, 0, 0.41 + i * 0.072, 0.383, 1.114, 0.012, 0.033)
    if (i < 5) box(g, iron, (i - 2) * 0.24, 0.623, 0.379, 0.012, 0.456, 0.013)
  }
  for (const i of [-1, 1]) {
    for (let k = 0; k < 4; k++) box(g, iron, i * 0.37, 0.236 + k * 0.026, 0.278, 0.31, 0.013, 0.024)
    for (const y of [0.387, 0.86]) ball(g, brass, i * 0.55, y, 0.33, 0.011, 0.011, 0.005)
  }
  cyl(g, brass, 0.447, 0.947, 0.301, 0.055, 0.055, 0.057, 20).rotation.x = pi / 2
  cyl(g, black, 0.447, 0.947, 0.343, 0.042, 0.042, 0.055, 20).rotation.x = pi / 2
  box(g, ivory, 0.45, 0.962, 0.372, 0.006, 0.032, 0.006)
  box(g, cream, 0, 0.275, 0.293, 0.277, 0.087, 0.028, 0.012)
  plane(g, label('گرما', '#432523', 115), 0, 0.278, 0.31, 0.24, 0.062)
  cyl(g, iron, -0.29, 1.854, -0.15, 0.095, 0.095, 1.6, 28)
  for (const y of [1.124, 1.21, 1.88, 1.92, 2.56]) cyl(g, iron, -0.29, y, -0.15, 0.106, 0.106, 0.032, 28)
  pipe(g, iron, 0.096, [
    [-0.29, 2.54, -0.15],
    [-0.29, 2.65, -0.16],
    [-0.29, 2.73, -0.22],
    [-0.29, 2.74, -0.45],
  ])
  cyl(g, brass, -0.29, 2.74, -0.328, 0.141, 0.141, 0.045).rotation.x = pi / 2
  pipe(g, copper, 0.021, [
    [0.68, 0.22, 0.07],
    [0.86, 0.225, 0.02],
    [0.95, 0.32, -0.09],
    [0.95, 0.53, -0.42],
  ])
  box(g, brass, 0.95, 0.48, -0.25, 0.13, 0.04, 0.08)
  bake(g)
  const pilot = glow(scene, -3.42, 0.62, -2.62, 2.72, 0xff6217)
  // One small emitter behind the grille, with ceramic radiator holes and gas jets.
  const fire = new T.ShaderMaterial({
    uniforms: { power: { value: 0 }, time: { value: 0 } },
    vertexShader: `varying vec2 v;
      void main(){v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float power, time;
      varying vec2 v;
      void main(){
        vec2 tile=v*vec2(47.,20.);
        tile.x+=.5*mod(floor(tile.y),2.);
        float d=length(fract(tile)-.5);
        float hole=1.-smoothstep(.18,.31,d);
        vec2 p=2.*v-1.;
        float heat=1.-.44*dot(p,p)+.11*sin(p.x*11.+sin(time*2.));
        float jet=v.x*25.+v.y*.21*sin(9.*time+v.x*47.);
        float crest=.32+.09*sin(floor(jet)*6.87+time*8.)+.048*sin(jet*4.-time*17.);
        float plume=(1.-smoothstep(0.,crest,v.y))*(1.-smoothstep(.04,.48,abs(fract(jet)-.5)));
        vec3 amber=vec3(1.,.155,.018)*heat*(1.3-.78*hole);
        vec3 flame=vec3(1.,.66,.23)*2.*plume+vec3(.09,.26,1.)*pow(plume,5.);
        vec3 idle=vec3(.013,.009,.007)*(1.-hole*.94);
        gl_FragColor=vec4(idle+power*(amber+flame),1.);
        #include <colorspace_fragment>
      }`,
  })
  plane(scene, fire, -3.42, 0.62, -3.196, 1.035, 0.438)
  const light = new T.PointLight(0xff7626, 0, 5.6, 1.65)
  light.position.set(-3.42, 0.68, -2.92)
  scene.add(light)
  let level = 0
  return (t: number, on: boolean, dt: number) => {
    level += (+on - level) * Math.min(1, dt * 6.5)
    const f = level * (1 + 0.047 * Math.sin(t * 23) + 0.026 * Math.cos(t * 18))
    fire.uniforms.power.value = f
    fire.uniforms.time.value = t
    light.intensity = f * 5.16
    pilot.material.opacity = f * 0.42
  }
}
export function teaGlass(g: T.Object3D) {
  cyl(g, ivory, 0, 0.013, 0, 0.133, 0.091, 0.022, 30)
  ring(g, brass, 0, 0.024, 0, 0.13, 0.005, pi / 2)
  lathe(
    g,
    glass,
    0,
    0.023,
    0,
    [
      [0.006, 0.002],
      [0.066, 0.003],
      [0.066, 0.015],
      [0.051, 0.032],
      [0.074, 0.076],
      [0.056, 0.129],
      [0.075, 0.206],
      [0.073, 0.208],
    ],
    28,
  )
  lathe(
    g,
    tea,
    0,
    0.023,
    0,
    [
      [0.029, 0.026],
      [0.07, 0.075],
      [0.052, 0.128],
      [0.065, 0.183],
      [0, 0.184],
    ],
    24,
  )
  ring(g, brass, 0, 0.231, 0, 0.074, 0.003, pi / 2)
  pipe(g, glass, 0.011, [
    [0.06, 0.208, 0],
    [0.119, 0.195, 0],
    [0.114, 0.148, 0],
    [0.066, 0.104, 0],
  ])
}
function samovar(g: T.Object3D) {
  lathe(
    g,
    brass,
    0,
    0,
    0,
    [
      [0, 0],
      [0.172, 0.006],
      [0.183, 0.025],
      [0.181, 0.055],
      [0.134, 0.064],
      [0.094, 0.109],
      [0.092, 0.147],
      [0.12, 0.154],
      [0.126, 0.175],
      [0.112, 0.185],
      [0.15, 0.212],
      [0.192, 0.264],
      [0.213, 0.338],
      [0.199, 0.443],
      [0.174, 0.5],
      [0.184, 0.533],
      [0.148, 0.55],
      [0.13, 0.572],
      [0.118, 0.624],
      [0.134, 0.653],
      [0, 0.653],
    ],
    32,
  )
  for (const [y, r] of [
    [0.06, 0.149],
    [0.155, 0.125],
    [0.19, 0.124],
    [0.49, 0.18],
    [0.535, 0.185],
    [0.64, 0.13],
  ])
    ring(g, copper, 0, y, 0, r, 0.009, pi / 2)
  for (let j = 0; j < 20; j++) {
    const a = (j * pi) / 10
    ball(g, copper, 0.208 * Math.sin(a), 0.348, 0.208 * Math.cos(a), 0.009, 0.064, 0.009, 8)
  }
  for (const s of [-1, 1]) {
    pipe(g, brass, 0.013, [
      [0.18 * s, 0.36, 0],
      [0.26 * s, 0.36, 0],
      [0.286 * s, 0.436, 0],
      [0.282 * s, 0.49, 0],
      [0.167 * s, 0.492, 0],
    ])
    cyl(g, black, s * 0.286, 0.444, 0, 0.023, 0.023, 0.099)
  }
  pipe(g, brass, 0.023, [
    [0, 0.26, 0.162],
    [0, 0.26, 0.31],
    [0, 0.243, 0.34],
    [0, 0.21, 0.34],
  ])
  cyl(g, brass, 0, 0.293, 0.3, 0.02, 0.023, 0.082)
  box(g, black, 0, 0.342, 0.3, 0.125, 0.02, 0.025, 0.009)
  lathe(g, ivory, 0, 0.656, 0, [
    [0, 0],
    [0.091, 0.002],
    [0.128, 0.074],
    [0.119, 0.13],
    [0.076, 0.164],
    [0.084, 0.185],
    [0.04, 0.205],
    [0, 0.208],
  ])
  for (const [y, r] of [
    [0.72, 0.126],
    [0.78, 0.122],
    [0.835, 0.083],
  ])
    ring(g, china, 0, y, 0, r, 0.005, pi / 2)
  ball(g, brass, 0, 0.881, 0, 0.028, 0.023, 0.028)
  ring(g, ivory, -0.121, 0.755, 0, 0.065, 0.012)
  pipe(g, ivory, 0.021, [
    [0.084, 0.727, 0],
    [0.15, 0.74, 0],
    [0.183, 0.81, 0],
    [0.213, 0.829, 0],
  ])
}
export function table(root: T.Group, m: Mats) {
  const g = group(root, -2.3, 0, 0.72)
  contact(g, 0, 0, 2.2, 3.35)
  for (const x of [-0.51, 0.51])
    for (const z of [-0.86, 0.86]) {
      lathe(
        g,
        m.wood,
        x,
        0,
        z,
        [
          [0.048, 0.01],
          [0.064, 0.04],
          [0.04, 0.085],
          [0.06, 0.102],
          [0.038, 0.205],
          [0.055, 0.292],
          [0.087, 0.34],
          [0.072, 0.426],
        ],
        12,
      )
      contact(g, x, z, 0.45, 0.48, 0.02)
    }
  box(g, m.wood, 0, 0.406, 0, 1.203, 0.107, 1.885, 0.03)
  box(g, brass, 0, 0.458, 0, 1.261, 0.018, 1.943, 0.007)
  box(g, m.wood, 0, 0.496, 0, 1.303, 0.063, 1.982, 0.024)
  plane(g, m.rug, 0, 0.53, 0, 0.69, 1.98, -pi / 2)

  cyl(g, copper, -0.04, 0.546, -0.4, 0.417, 0.409, 0.025, 40)
  ring(g, brass, -0.04, 0.565, -0.4, 0.403, 0.012, pi / 2)
  contact(g, -0.04, -0.42, 0.96, 0.96, 0.566)
  samovar(group(g, -0.144, 0.56, -0.276, -0.8))
  lathe(g, ivory, 0.155, 0.557, -0.227, [
    [0.057, 0],
    [0.099, 0.034],
    [0.122, 0.087],
    [0.115, 0.087],
    [0.063, 0.043],
    [0, 0.039],
  ])
  for (let j = 0; j < 18; j++)
    box(
      g,
      ivory,
      0.155 + rand() * 0.114 - 0.057,
      0.618 + rand() * 0.039,
      -0.227 + rand() * 0.112 - 0.056,
      0.031,
      0.026,
      0.03,
      0.004,
    ).rotation.set(rand(), rand(), rand())
  const fruit = group(g, 0.018, 0.532, 0.55)
  lathe(fruit, china, 0, 0, 0, [
    [0.117, 0],
    [0.117, 0.02],
    [0.254, 0.111],
    [0.271, 0.16],
    [0.258, 0.16],
    [0.238, 0.119],
    [0.089, 0.042],
    [0, 0.042],
  ])
  ring(fruit, brass, 0, 0.16, 0, 0.27, 0.005, pi / 2)
  for (let j = 0; j < 7; j++) {
    const x = j < 6 ? 0.154 * Math.cos((j * pi) / 3) : 0,
      z = j < 6 ? 0.154 * Math.sin((j * pi) / 3) : 0,
      y = j < 6 ? 0.175 : 0.23
    ball(fruit, j % 2 ? 0xa51c21 : 0xf28614, x, y, z, 0.082, 0.08, 0.08)
    cyl(fruit, 0x42351f, x, y + 0.079, z, 0.01, 0.006, 0.027, 6)
    ball(fruit, 0x384d27, x + 0.021, y + 0.081, z, 0.034, 0.006, 0.014)
  }
}
export function winterCoat(g: T.Object3D, fitting = false) {
  const cloth = (x: number, y: number, z: number, w: number, h: number, d: number, c = 0xa92620) =>
    tint(box(g, knit, x, y, z, w, h, d, 0.067), c)
  for (let k = 0; k < 5; k++) cloth(0, k * 0.135, 0, 0.58 + k * 0.012, 0.16, 0.253, 0xb63829)
  for (const s of [-1, 1]) {
    for (let j = 0; j < 5; j++)
      cloth(s * (0.29 + j * 0.024), 0.535 - j * 0.124, -0.01, 0.188, 0.18, 0.229).rotation.z = s * 0.189
    cloth(
      0.152 * s,
      0.675,
      0,
      0.352,
      fitting ? 0.117 : 0.198,
      0.238,
      fitting ? 0xd3451a : 0xe6d7ae,
    ).rotation.z = 0.34 * s
    box(g, black, s * 0.172, 0.135, 0.13, 0.016, 0.143, 0.014).rotation.z = -s * 0.48
  }
  box(g, black, 0, 0.286, 0.129, 0.026, 0.692, 0.017)
  if (!fitting) box(g, brass, 0, 0.54, 0.15, 0.039, 0.084, 0.013, 0.005)
  else for (let j = 0; j < 25; j++) box(g, brass, 0, 0.014 + j * 0.024, 0.144, 0.023, 0.009, 0.006)
}
export function keyModel(g: T.Group) {
  const gold = paint(0xffc239, 0.22, 0.72, { emissive: 0xff8e02, emissiveIntensity: 0 })
  ring(g, gold, 0, 0.129, 0, 0.093, 0.025)
  cyl(g, gold, 0, -0.099, 0, 0.026, 0.026, 0.29, 10)
  for (let i = 0; i < 2; i++) box(g, gold, 0.04, -0.224 + 0.072 * i, 0, 0.091, 0.041, 0.046, 0.006)
  ring(g, brass, 0, 0.035, 0, 0.042, 0.013, pi / 2)
  return gold
}
