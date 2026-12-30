// Takes people out of a packed file, with everything only they used.
// node tools/drop-people.mjs public/statesmen.glb name [name…]
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { prune } from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'
import { readFile, writeFile } from 'node:fs/promises'
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready])
const [file, ...names] = process.argv.slice(2)
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder })
const before = await readFile(file)
const doc = await io.readBinary(before)
const gone = doc.getRoot().listNodes().filter((n) => names.includes(n.getName().replace(/-far$/, '')))
for (const n of gone) n.dispose()
await doc.transform(prune({ keepLeaves: true, keepAttributes: true }))
const after = await io.writeBinary(doc)
await writeFile(file, after)
console.log(file, gone.map((n) => n.getName()).length, 'nodes gone,', before.length, '→', after.length, 'bytes')
