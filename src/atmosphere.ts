import * as T from 'three'
import { canvas, group, plane, pi, glow, bake, fade } from './kit'
import { furniture, walls } from './sim'

// Soft, fixed occlusion is rasterised once from the same floor plan as the
// collisions. Texture coordinates here are metres, north at the top.
function shadePlan() {
  return canvas(960, 512, (c) => {
    c.scale(64, 64)
    c.translate(5, 4)
    c.fillStyle = '#070817'
    c.shadowColor = '#080a15'
    for (const [i, b] of [...walls.slice(0, 13), ...furniture.slice(0, 12)].entries()) {
      for (const [blur, alpha, expand] of [
        [30, 0.38, 0.04],
        [8, 0.58, 0.021],
      ]) {
        c.shadowBlur = blur
        c.globalAlpha = alpha
        // Keep open floor visible between the tea table legs.
        const k = i === 15 ? 0.76 : 1
        const w = b.w * k + expand,
          d = b.d * k + expand
        c.fillRect(b.x - w / 2, b.z - d / 2, w, d)
      }
    }
  })
}
function projection() {
  return canvas(512, 512, (c) => {
    c.translate(16, 0)
    c.transform(1, 0, 0.32, 1, 0, 0)
    c.fillStyle = '#bee7ff'
    c.shadowColor = '#94c7ff'
    for (let j = 0; j < 3; j++) {
      c.shadowBlur = 9 + j * 3
      for (let i = 0; i < 4; i++) {
        c.globalAlpha = (i === 0 || i === 3 ? 0.34 : 0.81) * (1 - j * 0.19)
        c.fillRect(79 * i + 4, 149 * j + 27, 69, 137)
      }
    }
    c.resetTransform()
    c.globalAlpha = 1
    c.globalCompositeOperation = 'destination-in'
    const g = c.createLinearGradient(0, 0, 0, 512)
    g.addColorStop(0, '#0000')
    g.addColorStop(0.24, '#000')
    g.addColorStop(1, '#0000')
    c.fillStyle = g
    c.fillRect(0, 0, 512, 512)
  })
}
function wash(map: T.Texture, amount: number, add = false) {
  return new T.MeshBasicMaterial({
    map,
    transparent: true,
    opacity: amount,
    depthWrite: false,
    blending: add ? T.AdditiveBlending : T.NormalBlending,
    toneMapped: false,
  })
}
export function atmosphere(scene: T.Scene) {
  const g = group(scene)
  const occlusion = plane(g, wash(shadePlan(), 0.85), 2.5, 0.02, 0, 15, 8, -pi / 2)
  occlusion.name = 'Contact shading'
  plane(g, wash(projection(), 0.174, true), 0.24, 0.021, -1.11, 4.76, 5.45, -pi / 2)
  const shadow = wash(
    canvas(256, 128, (c) => {
      for (const [x, y] of [
        [256, 0],
        [0, 128],
      ]) {
        const shade = c.createLinearGradient(0, 0, x, y)
        for (const [t, a] of [
          [0, 0.78],
          [0.03, 0.43],
          [0.14, 0.11],
          [0.35, 0],
          [0.65, 0],
          [0.89, 0.1],
          [0.97, 0.41],
          [1, 0.71],
        ]) {
          shade.addColorStop(t, 'rgba(4,7,17,' + a + ')')
        }
        c.fillStyle = shade
        c.fillRect(0, 0, 256, 128)
      }
    }),
    0.81,
  )
  for (const [x, z, width, angle] of [
    [-4.895, 0, 7.79, pi / 2],
    [9.895, 2.14, 3.47, -pi / 2],
    [9.895, -1.85, 4.09, -pi / 2],
    [-3.57, -3.895, 2.65, 0],
    [-0.99, 3.895, 7.8, pi],
    [4.25, 3.895, 2.31, pi],
    [4.25, -3.895, 2.31, 0],
    [7.75, 3.895, 4.3, pi],
    [7.75, -3.895, 4.3, 0],
    [5.394, 0.3, 2.39, -pi / 2],
    [3.106, 0.3, 2.39, pi / 2],
    [2.894, 0.3, 2.39, -pi / 2],
  ])
    plane(g, shadow, x, 1.71, z, width, 2.95, 0, angle)
  // Small painted pools insulate practical lights from the cost of more
  // shadow maps. Leave these on the far side of the glass.
  const warm = wash(fade, 0.29, true)
  warm.color.set(0xff7c28)
  for (const x of [-4.728, -2.612]) {
    plane(g, warm, x, 1.92, -9.558, 1.47, 1.68)
    plane(g, warm, x, 0.126, -9.531, 1.75, 2.5, -pi / 2)
  }
  const shade = wash(fade, 0.66)
  shade.color.set(0x110e1b)
  for (const [x, z, w, d] of [
    [9.475, -2.588, 0.63, 0.64],
    [8.842, -3.514, 0.79, 0.78],
    [9.452, -0.418, 0.52, 0.52],
    [2.566, -0.273, 0.68, 0.67],
    [-1.785, 3.492, 0.7, 0.66],
    [2.528, 0.881, 0.58, 0.54],
  ]) {
    plane(g, shade, x, 0.936, z, w, d, -pi / 2)
  }
  for (const [z, r] of [
    [-2.234, 0.127],
    [-1.964, 0.11],
    [-1.585, 0.202],
    [-1.109, 0.157],
    [-0.679, 0.14],
  ]) {
    plane(g, shade, 9.777, 1.62 - r, z + 0.054, 4 * r, 5 * r, 0, -pi / 2)
  }
  bake(g)
  glow(scene, -0.79, 2.33, -3.805, 4.36, 0x68b4ff, 0.084)
  glow(scene, 7.89, 1.93, -3.295, 1.55, 0xffbb79, 0.155)
  glow(scene, 4.24, 2.77, -0.55, 1.85, 0xfab669, 0.15)
  // Depth-tested dust catches the window beam. One draw call, no CPU loop per frame.
  const n = 118,
    geo = new T.BufferGeometry()
  const data = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) {
    data[3 * i] = -1.88 + 3.46 * ((i * 0.877666) % 1)
    data[3 * i + 1] = 0.19 + 2.42 * ((i * 0.641037) % 1)
    data[3 * i + 2] = -3.12 + 2.93 * ((i * 0.141592) % 1)
  }
  geo.setAttribute('position', new T.BufferAttribute(data, 3))
  const dust = new T.Points(
    geo,
    new T.PointsMaterial({
      color: 0xb4dcff,
      size: 0.012,
      map: fade,
      opacity: 0.29,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
  )
  scene.add(dust)
  return (time: number, high: boolean) => {
    dust.visible = high
    dust.position.set(
      0.13 * Math.sin(time * 0.49),
      0.143 * Math.cos(time * 0.28),
      0.04 * Math.sin(time * 0.15),
    )
  }
}
