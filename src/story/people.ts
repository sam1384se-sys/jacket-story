import * as T from 'three'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { rig, type Rig } from '../inspector'
import { bake, cyl, group, knit, lathe, pi, tint } from '../kit'
import type { Look } from './cast'
import type { Beam } from './beam'

// Neighbours and patrols wear the inspector's own coat, boots and walk cycle.
// Their heads come from tools/neighbours.py, which grows each one from the
// inspector's portrait sculpt and weights it to the same bones.
export type Portraits = Map<string, T.SkinnedMesh[]>
export async function loadPortraits(): Promise<Portraits> {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const files = await Promise.all(['neighbours', 'statesmen', 'chemists'].map((name) => loader.loadAsync(import.meta.env.BASE_URL + name + '.glb')))
  const out: Portraits = new Map()
  const sort = (o: T.Object3D) => {
    // The loader numbers repeated names. Both skeletons use the same bones.
    if (o instanceof T.Bone) o.name = o.name.replace(/_\d+$/, '')
    if (!(o instanceof T.SkinnedMesh)) return
    let q: T.Object3D | null = o
    let name = ''
    while (q && !name) {
      name = /^[a-z]+\d?(-far)?$/.test(q.name) ? q.name : ''
      q = q.parent
    }
    out.set(name, [...(out.get(name) ?? []), o])
  }
  for (const { scene } of files) scene.traverse(sort)
  return out
}
const paint = new T.Color()
// Packed positions are quantized. Any bone at rest maps them back to metres.
const restPose = (mesh: T.SkinnedMesh) => {
  mesh.skeleton.bones[0].updateWorldMatrix(true, false)
  return new T.Matrix4().multiplyMatrices(mesh.skeleton.bones[0].matrixWorld, mesh.skeleton.boneInverses[0]).multiply(mesh.bindMatrix)
}
function dye(mesh: T.SkinnedMesh, look: Look) {
  const old = mesh.geometry.attributes.color as T.BufferAttribute
  const pos = mesh.geometry.attributes.position
  const next = new T.BufferAttribute(new Float32Array(old.count * 3), 3)
  const coat = new T.Color(look.coat),
    legs = new T.Color(look.trousers)
  const p = new T.Vector3(),
    rest = restPose(mesh)
  for (let i = 0; i < old.count; i++) {
    paint.setRGB(old.getX(i), old.getY(i), old.getZ(i))
    const light = 0.299 * paint.r + 0.587 * paint.g + 0.114 * paint.b
    // The shirt front and the saffron piping keep their own colours.
    if (light > 0.3 || paint.r > paint.b * 1.6) next.setXYZ(i, paint.r, paint.g, paint.b)
    else {
      p.fromBufferAttribute(pos, i).applyMatrix4(rest)
      const c = p.y < 0.84 ? legs : coat
      // Seams and folds of the original paint survive as light and shade.
      const f = 0.42 + Math.min(1, light * 13) * 0.68
      next.setXYZ(i, c.r * f, c.g * f, c.b * f)
    }
  }
  const geo = new T.BufferGeometry()
  for (const [name, a] of Object.entries(mesh.geometry.attributes)) geo.setAttribute(name, name === 'color' ? next : a)
  geo.setIndex(mesh.geometry.index)
  geo.boundingSphere = mesh.geometry.boundingSphere
  mesh.geometry = geo
}
// One cut of robe, many tailors. The aba is brown thread, the qaba under it grey.
const tailored = new Map<string, T.BufferGeometry>()
function tailor(src: T.BufferGeometry, look: Look) {
  const key = src.uuid + look.robe + look.coat
  let geo = tailored.get(key)
  if (!geo) {
    const old = src.attributes.color as T.BufferAttribute
    const next = new T.BufferAttribute(new Float32Array(old.count * 3), 3)
    const aba = new T.Color(look.robe),
      qaba = new T.Color(look.coat)
    const base = { aba: new T.Color(0x3b2c22), qaba: new T.Color(0x6d737c) }
    for (let i = 0; i < old.count; i++) {
      paint.setRGB(old.getX(i), old.getY(i), old.getZ(i))
      const light = (paint.r + paint.g + paint.b) / 3
      const brown = paint.r > paint.b * 1.25
      if (!brown && light > 0.42) next.setXYZ(i, paint.r, paint.g, paint.b)
      else {
        const from = brown ? base.aba : base.qaba,
          to = brown ? aba : qaba
        const f = Math.min(1.7, light / ((from.r + from.g + from.b) / 3))
        next.setXYZ(i, to.r * f, to.g * f, to.b * f)
      }
    }
    geo = src.clone().setAttribute('color', next)
    geo.boundingSphere = src.boundingSphere
    tailored.set(key, geo)
  }
  return geo
}
// Gloves become bare hands for a man who never planned to go out.
function bare(mesh: T.SkinnedMesh) {
  const old = mesh.geometry.attributes.color as T.BufferAttribute
  const pos = mesh.geometry.attributes.position
  const next = new T.BufferAttribute(new Float32Array(old.count * 3), 3)
  const p = new T.Vector3(),
    rest = restPose(mesh)
  for (let i = 0; i < old.count; i++) {
    p.fromBufferAttribute(pos, i).applyMatrix4(rest)
    if (p.y > 0.5) next.setXYZ(i, 0.6, 0.34, 0.21)
    else next.setXYZ(i, old.getX(i), old.getY(i), old.getZ(i))
  }
  mesh.geometry = mesh.geometry.clone().setAttribute('color', next)
}
// Far figures collapse into one skinned mesh, so a crowd stays cheap to draw.
function cast1(parts: T.SkinnedMesh[], bones: Record<string, T.Bone>, mat: T.Material) {
  const names = parts[0].skeleton.bones.map((b) => b.name)
  const count = parts.reduce((n, m) => n + m.geometry.attributes.position.count, 0)
  const pos = new Float32Array(count * 3),
    nor = new Float32Array(count * 3),
    col = new Float32Array(count * 3),
    idx = new Uint16Array(count * 4),
    wgt = new Float32Array(count * 4),
    faces: number[] = []
  const p = new T.Vector3()
  let at = 0
  for (const m of parts) {
    const g = m.geometry.attributes,
      rest = restPose(m)
    const map = m.skeleton.bones.map((b) => names.indexOf(b.name))
    for (let i = 0; i < g.position.count; i++) {
      const o = at + i
      p.fromBufferAttribute(g.position, i).applyMatrix4(rest).toArray(pos, o * 3)
      p.fromBufferAttribute(g.normal, i).normalize().toArray(nor, o * 3)
      col.set([g.color.getX(i), g.color.getY(i), g.color.getZ(i)], o * 3)
      for (let k = 0; k < 4; k++) {
        idx[o * 4 + k] = map[g.skinIndex.getComponent(i, k)] ?? 0
        wgt[o * 4 + k] = g.skinWeight.getComponent(i, k)
      }
    }
    const f = m.geometry.index!
    for (let i = 0; i < f.count; i++) faces.push(at + f.getX(i))
    at += g.position.count
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(pos, 3))
  geo.setAttribute('normal', new T.BufferAttribute(nor, 3))
  geo.setAttribute('color', new T.BufferAttribute(col, 3))
  geo.setAttribute('skinIndex', new T.BufferAttribute(idx, 4))
  geo.setAttribute('skinWeight', new T.BufferAttribute(wgt, 4))
  geo.setIndex(faces)
  const out = new T.SkinnedMesh(geo, mat)
  // Bones still stand in their rest pose here, so they define the binding.
  out.bind(new T.Skeleton(names.map((n) => bones[n])), new T.Matrix4())
  out.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0.05), 1.25)
  return out
}
const cloth = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, side: T.DoubleSide })
export type Person = Rig & { torch?: T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>; beam?: Beam; near: T.Object3D[]; far: T.Object3D[] }
export function person(copy: () => T.Group, portraits: Portraits, id: string, look: Look, officer = false): Person {
  const root = copy()
  const robe = !!look.robe
  const drop: T.Object3D[] = []
  const mats = new Map<string, T.MeshStandardMaterial>()
  let body: T.SkinnedMesh | null = null
  root.traverse((o) => {
    if (!(o instanceof T.SkinnedMesh)) return
    body = o
    const mat = o.material as T.MeshStandardMaterial
    mats.set(mat.name, mat)
    if (/skin|hair|Eye/i.test(mat.name) || (robe && /twill|brass/i.test(mat.name))) drop.push(o)
    else if (/twill/i.test(mat.name)) dye(o, look)
    else if (robe) bare(o)
  })
  const bones: Record<string, T.Bone> = {}
  root.traverse((o) => o instanceof T.Bone && (bones[o.name] = o))
  const near: T.Object3D[] = [],
    far: T.Object3D[] = []
  // Parts that hang on the same bones share them, so they are worked out once a picture.
  const shared = new Map<string, T.Skeleton>()
  const boned = (names: string[], inverses: T.Matrix4[]) => {
    const key = names.join() + inverses.map((m) => m.elements.map((x) => x.toFixed(4)).join()).join()
    let s = shared.get(key)
    if (!s) shared.set(key, (s = new T.Skeleton(names.map((n) => bones[n]), inverses)))
    return s
  }
  const attach = (name: string, list: T.Object3D[]) => {
    for (const src of portraits.get(name) ?? []) {
      // Bind to this person's own bones. Both files share names and rest pose.
      const skeleton = boned(src.skeleton.bones.map((b) => b.name), src.skeleton.boneInverses)
      const kind = (src.material as T.Material).name
      const base = mats.get(kind)!
      let mat = base
      if (/skin/i.test(kind) && ['golly', 'shirin', 'mina', 'sara', 'negar', 'ali'].includes(id)) mat = smooth(base)
      if (/twill/i.test(kind)) mat = woven(base)
      if (/Eye/.test(kind)) mat = moist(base)
      const a = new T.SkinnedMesh(name.startsWith('robe') ? tailor(src.geometry, look) : src.geometry, mat)
      a.bind(skeleton, src.bindMatrix)
      a.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0.05), 1.25)
      body!.parent!.add(a)
      list.push(a)
    }
  }
  attach(id, near)
  attach(id + '-far', far)
  if (robe) {
    attach('robe', near)
    attach('robe-far', far)
  }
  root.traverse((o) => o instanceof T.SkinnedMesh && (o.skeleton = boned(o.skeleton.bones.map((b) => b.name), o.skeleton.boneInverses)))
  root.updateWorldMatrix(true, true)
  if (portraits.has('coat-far')) {
    // The near coat shows only up close, like the head above it.
    const parts = (portraits.get('coat-far') ?? []).map((src) => {
      const a = new T.SkinnedMesh(src.geometry, src.material)
      a.bind(boned(src.skeleton.bones.map((b) => b.name), src.skeleton.boneInverses), src.bindMatrix)
      if (/twill/i.test((src.material as T.Material).name)) dye(a, look)
      else if (robe) bare(a)
      return a
    })
    const worn = parts.filter((a) => !(robe && /twill|brass/i.test((a.material as T.Material).name)))
    const one = cast1([...far as T.SkinnedMesh[], ...worn], bones, cloth)
    for (const o of far) o.removeFromParent()
    far.length = 0
    far.push(one)
    body!.parent!.add(one)
    root.traverse((o) => o instanceof T.SkinnedMesh && o !== one && !near.includes(o) && !drop.includes(o) && near.push(o))
  }
  for (const o of drop) o.removeFromParent()
  const r = rig(root) as Person
  r.near = near
  r.far = far
  if (look.veil) {
    // A long winter skirt over the trousers.
    const skirt = lathe(r.hips, knit, 0, 0, 0, [[0.187, 0.09], [0.205, -0.02], [0.225, -0.3], [0.264, -0.66], [0.25, -0.668], [0.2, -0.3]], 30)
    skirt.scale.z = 0.83
    tint(skirt, look.trousers)
  }
  if (look.tie) {
    // Knot and blade over the shirt front, tucked into the coat.
    const tie = group(root)
    cyl(tie, look.tie, 0, 1.468, 0.128, 0.021, 0.013, 0.036, 8).rotation.x = -0.35
    cyl(tie, look.tie, 0, 1.335, 0.16, 0.013, 0.031, 0.25, 4).rotation.x = -0.15
    for (const o of tie.children) o.scale.z = 0.4
    bake(tie)
    r.chest.attach(tie)
  }
  root.scale.setScalar(look.size ?? 1)
  if ((look.size ?? 1) < 0.8) r.head.scale.setScalar(1.2)
  root.traverse((o) => {
    if (o instanceof T.Mesh) o.castShadow = o.receiveShadow = false
  })
  if (officer) {
    // The torch lies in the right hand, and the forearm points it down the street.
    const { arm, fore, hand } = r.right
    const walk = r.animate
    r.animate = (dt, speed, mode, p) => {
      walk(dt, speed, mode, p)
      const swing = arm.rotation.x
      arm.rotation.set(-0.12 + 0.22 * swing, -0.02, -0.09, 'YXZ')
      fore.rotation.set(-1.28 + 0.12 * swing, 0, -0.02)
      hand.rotation.set(-0.12, 0, 0)
    }
    r.animate(0, 0, 'patrol', 0)
    root.updateWorldMatrix(true, true)
    const grip = root.worldToLocal(hand.getWorldPosition(new T.Vector3()))
    const torch = group(root, grip.x, grip.y - 0.005, grip.z + 0.075)
    const tube = (color: number, a: number, b: number, l: number, z: number) => (cyl(torch, color, 0, 0, z, a, b, l, 14).rotation.x = pi / 2)
    tube(0x20242c, 0.019, 0.019, 0.2, 0)
    tube(0x343a45, 0.036, 0.021, 0.055, 0.125)
    tube(0x20242c, 0.038, 0.038, 0.018, 0.158)
    tube(0x11141a, 0.021, 0.021, 0.02, -0.1)
    bake(torch)
    const lens = new T.Mesh(new T.CircleGeometry(0.032, 16), new T.MeshBasicMaterial({ color: 0xfff1cf }))
    lens.position.z = 0.169
    torch.add(lens)
    hand.attach(torch)
    r.torch = lens
  }
  return r
}
// Shared variants, so a crowd still compiles only a couple of programs.
const variants = new Map<string, T.MeshStandardMaterial>()
function variant(key: string, base: T.MeshStandardMaterial, change: (m: T.MeshStandardMaterial) => void) {
  const id = key + base.uuid
  let m = variants.get(id)
  if (!m) {
    m = base.clone()
    change(m)
    variants.set(id, m)
  }
  return m
}
const smooth = (b: T.MeshStandardMaterial) => variant('smooth', b, (m) => (m.map = null))
const moist = (b: T.MeshStandardMaterial) => variant('moist', b, (m) => (m.roughness = 0.46))
const woven = (b: T.MeshStandardMaterial) =>
  variant('woven', b, (m) => {
    m.roughness = 0.92
  })
export const patrolLooks: Look[] = [
  { coat: 0x243a66, trousers: 0x1b2438, skin: 0xcf9b74, hair: 0x241b18 },
  { coat: 0x2b4272, trousers: 0x1b2438, skin: 0xba845f, hair: 0x15100f, size: 1.05 },
  { coat: 0x203358, trousers: 0x232b3b, skin: 0xe0af89, hair: 0x5a4636, size: 0.97 },
]
