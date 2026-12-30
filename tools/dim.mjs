// Run from the project root: node tools/dim.mjs houses details hideouts doors
// Adds a third, very light copy of every piece ("-dim") for old phones, and trims
// the few "-far" copies that cost more than anyone can see. Safe to run again.
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { meshopt, prune, unpartition, weld } from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer'
import { readFile, writeFile } from 'node:fs/promises'
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready])
MeshoptSimplifier.useExperimentalFeatures = true
const count = (m) => m.listPrimitives().reduce((n, p) => n + p.getIndices().getCount() / 3, 0)
const trim = { icicles: 0.4 },
  keep = { radiator: 0.5 }
for (const kit of process.argv.slice(2)) {
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder })
  const source = await readFile(`public/${kit}.glb`)
  const doc = await io.readBinary(source)
  await doc.transform(unpartition(), weld())
  const root = doc.getRoot(),
    buffer = root.listBuffers()[0]
  const light = (mesh, ratio, error) => {
    const out = doc.createMesh(mesh.getName())
    for (const p of mesh.listPrimitives()) {
      const at = p.getAttribute('POSITION'),
        n = at.getCount(),
        pos = new Float32Array(n * 3),
        colour = new Float32Array(n * 3),
        tone = p.getAttribute('COLOR_0')
      for (let i = 0; i < n; i++) {
        pos.set(at.getElement(i, []), i * 3)
        if (tone) colour.set(tone.getElement(i, []).slice(0, 3), i * 3)
      }
      const index = new Uint32Array(p.getIndices().getArray())
      const [kept] = MeshoptSimplifier.simplifyWithAttributes(index, pos, 3, colour, 3, [0.1, 0.1, 0.1], null, Math.min(index.length, Math.max(12, Math.floor((index.length * ratio) / 3) * 3)), error, ['Prune'])
      if (!kept.length) continue
      const q = doc.createPrimitive().setMaterial(p.getMaterial()),
        map = new Map()
      const list = Uint16Array.from(kept, (i) => map.get(i) ?? (map.set(i, map.size), map.size - 1))
      for (const name of p.listSemantics()) {
        const a = p.getAttribute(name),
          size = a.getElementSize(),
          array = new (a.getArray().constructor)(map.size * size)
        for (const [from, to] of map) for (let j = 0; j < size; j++) array[to * size + j] = a.getArray()[from * size + j]
        q.setAttribute(name, doc.createAccessor().setType(a.getType()).setArray(array).setNormalized(a.getNormalized()).setBuffer(buffer))
      }
      out.addPrimitive(q.setIndices(doc.createAccessor().setType('SCALAR').setArray(list).setBuffer(buffer)))
    }
    return out
  }
  const [scene] = root.listScenes()
  const nodes = scene.listChildren()
  const named = new Map(nodes.map((n) => [n.getName(), n]))
  let was = 0,
    now = 0
  for (const node of nodes) {
    const name = node.getName()
    // Doors and hideouts are groups of leaves. Only single pieces get a copy.
    if (/-(far|dim)$/.test(name) || !node.getMesh() || node.listChildren().length || named.has(name + '-dim')) continue
    const far = named.get(name + '-far')
    if (far && trim[name]) far.setMesh(light(far.getMesh(), trim[name], 0.2))
    const from = far ?? node,
      full = from.getMesh()
    const mesh = count(full) < 60 ? full : light(full, far ? 0.3 : keep[name] ?? 0.24, far ? 0.09 : 0.03)
    if (!mesh.listPrimitives().length) continue
    const copy = doc.createNode(name + '-dim').setMesh(mesh).setTranslation(from.getTranslation()).setRotation(from.getRotation()).setScale(from.getScale())
    scene.addChild(copy)
    was += count(full)
    now += count(mesh)
    console.log(name.padEnd(14), count(node.getMesh()), far ? count(far.getMesh()) : '-', count(mesh))
  }
  await doc.transform(prune({ keepAttributes: true }), meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 14, quantizeNormal: 8, quantizeColor: 8 }))
  const packed = await io.writeBinary(doc)
  console.log(kit, was, '→', now, source.length, '→', packed.length, 'bytes')
  await writeFile(`public/${kit}.glb`, packed)
}
