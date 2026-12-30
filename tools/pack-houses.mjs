// Run from the project root after tools/houses.py has written artifacts/tmp.
// node tools/pack-houses.mjs [folder holding houses.glb]
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { meshopt, prune, unpartition, weld } from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer'
import { readFile, writeFile } from 'node:fs/promises'
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready])
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder })
const source = await readFile((process.argv[2] ?? 'artifacts/tmp') + '/houses.glb')
const doc = await io.readBinary(source)
await doc.transform(unpartition(), weld())
MeshoptSimplifier.useExperimentalFeatures = true
// Every piece loses the triangles nobody would miss. The ones on the street
// also get a light copy for the far end of it. Colour counts as shape.
const street = 'surround grille balcony balconyrug awning dish tank chimney door lantern pipe quoin laundry paykan pride pickup'.split(' ')
const root = doc.getRoot()
const [scene] = root.listScenes()
const buffer = root.listBuffers()[0]
function light(mesh, ratio, error) {
  const out = doc.createMesh(mesh.getName())
  for (const p of mesh.listPrimitives()) {
    const pos = p.getAttribute('POSITION').getArray(),
      tone = p.getAttribute('COLOR_0'),
      index = new Uint32Array(p.getIndices().getArray())
    const colour = new Float32Array((pos.length / 3) * 3)
    for (let i = 0; i < pos.length / 3; i++) colour.set(tone.getElement(i, []).slice(0, 3), i * 3)
    const size = MeshoptSimplifier.getScale(pos, 3)
    const [kept] = MeshoptSimplifier.simplifyWithAttributes(index, pos, 3, colour, 3, [0.12, 0.12, 0.12], null, Math.floor((index.length * ratio) / 3) * 3, error / size, [])
    if (!kept.length) continue
    const q = doc.createPrimitive().setMaterial(p.getMaterial())
    const map = new Map()
    const list = Uint16Array.from(kept, (i) => map.get(i) ?? (map.set(i, map.size), map.size - 1))
    for (const name of ['POSITION', 'NORMAL', 'COLOR_0']) {
      const a = p.getAttribute(name),
        size = a.getElementSize()
      const array = new (a.getArray().constructor)(map.size * size)
      for (const [from, to] of map) for (let j = 0; j < size; j++) array[to * size + j] = a.getArray()[from * size + j]
      q.setAttribute(name, doc.createAccessor().setType(a.getType()).setArray(array).setNormalized(a.getNormalized()).setBuffer(buffer))
    }
    out.addPrimitive(q.setIndices(doc.createAccessor().setType('SCALAR').setArray(list).setBuffer(buffer)))
  }
  return out
}
const count = (m) => m.listPrimitives().reduce((n, p) => n + p.getIndices().getCount() / 3, 0)
for (const node of [...scene.listChildren()]) {
  const full = node.getMesh(),
    name = node.getName()
  if (name.endsWith('-far')) continue
  const near = light(full, 0.5, 0.0035)
  node.setMesh(near)
  let far = null
  if (street.includes(name)) {
    far = light(full, 0.1, 0.035)
    scene.addChild(doc.createNode(name + '-far').setMesh(far))
  }
  console.log(name.padEnd(13), count(full), count(near), far ? count(far) : '')
}
await doc.transform(
  prune({ keepAttributes: true }),
  meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 14, quantizeNormal: 8, quantizeColor: 8 }),
)
const packed = await io.writeBinary(doc)
const parts = doc.getRoot().listMeshes().flatMap((m) => m.listPrimitives())
console.log(source.length, '→', packed.length, 'bytes', parts.reduce((n, p) => n + p.getIndices().getCount() / 3, 0), 'triangles', parts.reduce((n, p) => n + p.getAttribute('POSITION').getCount(), 0), 'vertices')
await writeFile('public/houses.glb', packed)
