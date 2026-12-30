import * as T from 'three'
import { fit } from './level'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const pi = Math.PI,
  v = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
let seed = 241
export function rand() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}
export type Paint = number | T.Material
export const matte = new T.MeshStandardMaterial({ roughness: 0.72, vertexColors: true })
export const paint = (
  color: number,
  roughness = 0.6,
  metalness = 0,
  extra: T.MeshStandardMaterialParameters = {},
) => new T.MeshStandardMaterial({ color, roughness, metalness, ...extra })
export const lit = (color: number, bright = 1) =>
  new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(bright), toneMapped: false })
export const brass = paint(0xdfaa5d, 0.28, 0.8),
  copper = paint(0xbb633e, 0.28, 0.75),
  iron = paint(0x343338, 0.36, 0.78)
export const ivory = paint(0xefe3c9, 0.32, 0.13),
  china = paint(0x1d7980, 0.23, 0.25),
  black = 0x1b1719
export function canvas(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  draw(el.getContext('2d')!)
  const t = new T.CanvasTexture(el)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}
export const fade = canvas(128, 128, (c) => {
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [a, b] of [
    [0, 1],
    [0.22, 0.72],
    [0.52, 0.23],
    [0.81, 0.045],
    [1, 0],
  ])
    g.addColorStop(a, 'rgba(255,255,255,' + b + ')')
  c.fillStyle = g
  c.fillRect(0, 0, 128, 128)
})
const bump = canvas(256, 256, (c) => {
  const pixels = c.createImageData(256, 256)
  for (let i = 0; i < 256 * 256; i++) {
    const y = i >> 8,
      x = i % 256,
      n = 125 + rand() * 75 + Math.sin(x * pi) * 15 + Math.sin((y * pi) / 2) * 15
    pixels.data.set([n, n, n, 255], i * 4)
  }
  c.putImageData(pixels, 0, 0)
})
bump.colorSpace = T.NoColorSpace
bump.wrapS = bump.wrapT = T.RepeatWrapping
export const knit = paint(0xffffff, 0.91, 0, { vertexColors: true, bumpMap: bump, bumpScale: 0.0018 })
export async function textures() {
  const loader = new T.TextureLoader()
  async function get(name: string, color: number, rough: number, scale: number) {
    const t = await loader.loadAsync(import.meta.env.BASE_URL + 'surfaces/' + name + '.webp')
    t.anisotropy = 8
    fit(t)
    t.colorSpace = T.SRGBColorSpace
    t.wrapS = t.wrapT = T.RepeatWrapping
    const m = paint(color, rough, 0, {
      map: t,
      bumpMap: name === 'loom-rug' || name === 'wallpaper' ? bump : t,
      bumpScale: name === 'loom-rug' ? 0.003 : 0.004,
    })
    m.userData.uv = scale
    return m
  }
  const [wood, floor, paper, rug, tile] = await Promise.all([
    get('walnut', 0xd6ac91, 0.46, 1.05),
    get('parquet', 0xffffff, 0.46, 2.2),
    get('wallpaper', 0xffffff, 0.82, 1.2),
    get('loom-rug', 0xffffff, 0.94, 0),
    get('tile', 0xffffff, 0.34, 0.64),
  ])
  return { wood, floor, paper, rug, tile }
}
export type Mats = Awaited<ReturnType<typeof textures>>
export function group(host: T.Object3D, x = 0, y = 0, z = 0, ry = 0) {
  const g = new T.Group()
  host.add(g)
  g.position.set(x, y, z)
  g.rotation.y = ry
  return g
}
export function mesh(host: T.Object3D, m: Paint, geo: T.BufferGeometry, x = 0, y = 0, z = 0) {
  const a = new T.Mesh(geo, typeof m === 'number' ? matte : m)
  if (typeof m === 'number') tint(a, m)
  a.position.set(x, y, z)
  host.add(a)
  return a
}
export function tint(a: T.Mesh, n: number) {
  const c = new T.Color(n),
    count = a.geometry.attributes.position.count,
    attr = new T.BufferAttribute(new Float32Array(count * 3), 3)
  for (let i = 0; i < count; i++) attr.setXYZ(i, c.r, c.g, c.b)
  a.geometry.setAttribute('color', attr)
  return a
}
export function box(
  g: T.Object3D,
  m: Paint,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  r = 0,
) {
  const geo = r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d)
  const scale = typeof m === 'number' ? 0 : m.userData.uv
  if (scale) {
    const { uv, position, normal } = geo.attributes
    for (let i = 0; i < uv.count; i++) {
      const ny = Math.abs(normal.getY(i)),
        nx = Math.abs(normal.getX(i))
      const a = nx > 0.65 ? position.getZ(i) : position.getX(i),
        b = ny > 0.65 ? position.getZ(i) : position.getY(i)
      const portrait = h > Math.max(w, d) && scale === 1.05
      uv.setXY(i, (portrait ? b : a) / scale, (portrait ? a : b) / scale)
    }
  }
  return mesh(g, m, geo, x, y, z)
}
export function plane(
  g: T.Object3D,
  m: Paint,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  rx = 0,
  ry = 0,
) {
  const a = mesh(g, m, new T.PlaneGeometry(w, h), x, y, z)
  a.rotation.set(rx, ry, 0, 'YXZ')
  return a
}
export function ball(
  g: T.Object3D,
  m: Paint,
  x: number,
  y: number,
  z: number,
  w: number,
  h = w,
  d = w,
  n = 12,
) {
  const geo = new T.SphereGeometry(1, n, Math.max(6, Math.round(n * 0.6)))
  geo.scale(w, h, d)
  return mesh(g, m, geo, x, y, z)
}
export function cyl(
  g: T.Object3D,
  m: Paint,
  x: number,
  y: number,
  z: number,
  rt: number,
  rb: number,
  h: number,
  n = 18,
) {
  return mesh(g, m, new T.CylinderGeometry(rt, rb, h, n), x, y, z)
}
export function ring(
  g: T.Object3D,
  m: Paint,
  x: number,
  y: number,
  z: number,
  r: number,
  t: number,
  rx = 0,
  ry = 0,
  n = 24,
) {
  const a = mesh(g, m, new T.TorusGeometry(r, t, 6, n), x, y, z)
  a.rotation.set(rx, ry, 0)
  return a
}
export function lathe(
  g: T.Object3D,
  m: Paint,
  x: number,
  y: number,
  z: number,
  profile: number[][],
  n = 24,
) {
  return mesh(
    g,
    m,
    new T.LatheGeometry(
      profile.map(([r, y]) => new T.Vector2(r, y)),
      n,
    ),
    x,
    y,
    z,
  )
}
export function pipe(g: T.Object3D, m: Paint, t: number, points: number[][], n = 12) {
  return mesh(
    g,
    m,
    new T.TubeGeometry(new T.CatmullRomCurve3(points.map(([x, y, z]) => v(x, y, z))), n, t, 7, false),
  )
}
const shadowMat = new T.MeshBasicMaterial({
  map: fade,
  transparent: true,
  color: 0x100b16,
  opacity: 0.88,
  depthWrite: false,
  polygonOffset: true,
  polygonOffsetFactor: -1,
  polygonOffsetUnits: -1,
})
export function contact(g: T.Object3D, x: number, z: number, w: number, d: number, y = 0.019) {
  return plane(g, shadowMat, x, y, z, w, d, -pi / 2)
}
/** What nobody sees need not work out where its parts are. */
export function dormant<A extends T.Object3D>(o: A): A {
  const update = o.updateMatrixWorld
  o.updateMatrixWorld = function (force) {
    if (this.visible) update.call(this, force)
  }
  return o
}
export function glow(
  g: T.Object3D,
  x: number,
  y: number,
  z: number,
  r: number,
  color: number,
  amount = 0.52,
) {
  const a = new T.Sprite(
    new T.SpriteMaterial({
      map: fade,
      color,
      blending: T.AdditiveBlending,
      opacity: amount,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
  )
  a.position.set(x, y, z)
  a.scale.set(r, r, 1)
  g.add(a)
  return a
}
// Bake transforms into one static mesh per shared material. Moving pieces have separate batches.
export function bake(root: T.Group) {
  root.updateWorldMatrix(true, true)
  const inverse = root.matrixWorld.clone().invert(),
    sets = new Map<T.Material, T.BufferGeometry[]>()
  root.traverse((obj) => {
    if (!(obj instanceof T.Mesh)) return
    const geo: T.BufferGeometry = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry
    geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse, obj.matrixWorld))
    const list = sets.get(obj.material) || []
    list.push(geo)
    sets.set(obj.material, list)
  })
  root.clear()
  for (const [material, geos] of sets) {
    const result = mergeGeometries(geos, false)
    const obj = mesh(root, material, result)
    obj.castShadow = !material.transparent
    obj.receiveShadow = true
    geos.forEach((geo) => geo.dispose())
  }
  return root
}
