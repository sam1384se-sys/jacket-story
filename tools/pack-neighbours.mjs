// Run from the project root after tools/neighbours.py has written artifacts/tmp.
// node tools/pack-neighbours.mjs [folder holding neighbours.glb] [name of the packed file]
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { dedup, dequantize, mergeDocuments, prune, meshopt, simplify, unpartition, weld } from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer'
import { validateBytes } from 'gltf-validator'
import { readFile, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready])
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder })
const source = await readFile((process.argv[2] ?? 'artifacts/tmp') + '/neighbours.glb')
const name = process.argv[3] ?? 'neighbours'
const doc = await io.readBinary(source)
const root = doc.getRoot()
for (const x of [...root.listNodes(), ...root.listMeshes(), ...root.listMaterials()]) x.setName(x.getName().replace(/\.\d{3}$/, ''))
// The shared winter coat gets a light copy too, for figures across the street.
if (name === 'neighbours') {
  const coat = await io.read('public/inspector.glb')
  for (const mesh of coat.getRoot().listMeshes())
    for (const p of mesh.listPrimitives()) if (/skin|hair|eye/i.test(p.getMaterial().getName())) p.dispose()
  await coat.transform(dequantize(), weld(), simplify({ simplifier: MeshoptSimplifier, ratio: 0.17, error: 0.012 }), prune({ keepLeaves: true, keepAttributes: true }))
  for (const node of coat.getRoot().listNodes()) if (node.getMesh()) node.setName('coat-far')
  mergeDocuments(doc, coat)
}
await doc.transform(unpartition())
const [main, ...others] = root.listScenes()
for (const s of others) {
  for (const n of s.listChildren()) main.addChild(n)
  s.dispose()
}
// Only the complexion samples a texture. Woven cloth keeps its own mapping.
for (const p of root.listMeshes().flatMap((m) => m.listPrimitives()))
  if (!/skin|twill/i.test(p.getMaterial().getName())) p.setAttribute('TEXCOORD_0', null)
await doc.transform(
  // Unique names keep skin, hair and eyes apart from the cloth.
  dedup({ keepUniqueNames: true }),
  prune({ keepLeaves: true, keepAttributes: true }),
  meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 14, quantizeNormal: 8, quantizeColor: 8, quantizeTexcoord: 12, quantizeWeight: 8 }),
)
const packed = await io.writeBinary(doc)
const roundtrip = await io.readBinary(packed)
roundtrip
  .getRoot()
  .listExtensionsUsed()
  .find((e) => e.extensionName === 'EXT_meshopt_compression')
  ?.dispose()
const { issues } = await validateBytes(await io.writeBinary(roundtrip), { maxIssues: 20 })
const primitives = root.listMeshes().flatMap((m) => m.listPrimitives())
console.log(source.length, '→', packed.length, 'bytes', primitives.reduce((n, p) => n + p.getIndices().getCount() / 3, 0), 'triangles', issues.numErrors, 'errors', issues.messages.slice(0, 2))
assert.equal(issues.numErrors, 0)
await writeFile(`public/${name}.glb`, packed)
