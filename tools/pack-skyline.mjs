// Run from the project root after tools/skyline.py has written artifacts/tmp.
// node tools/pack-skyline.mjs [folder holding skyline.glb]
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { meshopt, prune, unpartition, weld } from '@gltf-transform/functions'
import { MeshoptEncoder } from 'meshoptimizer'
import { readFile, writeFile } from 'node:fs/promises'
await MeshoptEncoder.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder })
const source = await readFile((process.argv[2] ?? 'artifacts/tmp') + '/skyline.glb')
const doc = await io.readBinary(source)
await doc.transform(unpartition(), weld(), prune({ keepAttributes: true }), meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 14, quantizeNormal: 8, quantizeColor: 8 }))
for (const m of doc.getRoot().listMeshes()) console.log(m.getName().padEnd(12), m.listPrimitives().reduce((n, p) => n + p.getIndices().getCount() / 3, 0), 'triangles')
const packed = await io.writeBinary(doc)
console.log(source.length, '→', packed.length, 'bytes')
await writeFile('public/skyline.glb', packed)
