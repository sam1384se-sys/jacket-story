// Run from the project root after executing tools/inspector.py in Blender.
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { dedup, prune, meshopt } from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer'
import { validateBytes } from 'gltf-validator'
import { readFile, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready])
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder })
const source = await readFile('artifacts/tmp/sculpt.glb')
const doc = await io.readBinary(source)
const root = doc.getRoot()
for (const x of [
  ...root.listNodes(),
  ...root.listMeshes(),
  ...root.listMaterials(),
  ...root.listSkins(),
  ...root.listTextures(),
])
  x.setName(x.getName().replace(/\.\d{3}$/, ''))
for (const p of root.listMeshes().flatMap((m) => m.listPrimitives())) {
  if (!p.getMaterial().getBaseColorTexture()) p.setAttribute('TEXCOORD_0', null)
}
// Blender groups this mesh under an identity armature. glTF skin joints
// already supply its world transform, so keep the skinned node at scene root.
for (const node of root.listNodes().filter((n) => n.getSkin())) {
  const parent = node.getParentNode()
  if (parent && parent.getMatrix().every((n, i) => n === (i % 5 === 0 ? 1 : 0))) {
    parent.removeChild(node)
    root.listScenes()[0].addChild(node)
  }
}
await doc.transform(
  dedup(),
  prune({ keepLeaves: true }),
  meshopt({
    encoder: MeshoptEncoder,
    level: 'high',
    quantizePosition: 16,
    quantizeColor: 8,
    quantizeTexcoord: 15,
    quantizeWeight: 8,
  }),
)
const packed = await io.writeBinary(doc)
// Validate the decoded buffers because the Khronos validator cannot decode
// EXT_meshopt_compression itself.
const roundtrip = await io.readBinary(packed)
const rt = roundtrip.getRoot()
rt.listExtensionsUsed()
  .find((e) => e.extensionName === 'EXT_meshopt_compression')
  ?.dispose()
const decoded = await io.writeBinary(roundtrip)
const { issues } = await validateBytes(decoded, { maxIssues: 20 })
const primitives = rt.listMeshes().flatMap((m) => m.listPrimitives())
const report = {
  sourceBytes: source.length,
  packedBytes: packed.length,
  triangles: primitives.reduce((n, p) => n + p.getIndices().getCount() / 3, 0),
  vertices: primitives.reduce((n, p) => n + p.getAttribute('POSITION').getCount(), 0),
  bones: rt
    .listSkins()[0]
    .listJoints()
    .map((j) => j.getName()),
  materials: rt.listMaterials().map((m) => m.getName()),
  textures: rt.listTextures().map((t) => [t.getName(), t.getSize()]),
  issues,
}
await writeFile('artifacts/character/model.json', JSON.stringify(report, null, 2))
console.log(
  report.packedBytes,
  report.triangles,
  report.vertices,
  report.bones.length,
  report.textures,
  issues.numErrors,
  issues.numWarnings,
  issues.messages.slice(0, 3),
)
assert.equal(issues.numErrors, 0)
assert.equal(report.bones.length, 22)
assert.equal(report.textures.length, 2)
assert(packed.length < 3 * 1024 * 1024)
await writeFile('public/inspector.glb', packed)
