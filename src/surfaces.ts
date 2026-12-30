import * as T from 'three'
import { level } from './level'
import { brass, copper, iron, knit, type Mats } from './kit'

// Each WebP has OpenGL tangent-space normals in RGB and roughness in A.
// Use the stock derivatives and tangent frame. Folding the finish into this
// lookup also avoids a second sampler for every piece of furniture.
const tap = 'vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;'
const normals = T.ShaderChunk.normal_fragment_maps

function finish(mat: T.MeshStandardMaterial, texture: T.Texture, strength: number, midpoint: number) {
  mat.bumpMap = null
  mat.normalMap = texture
  mat.normalScale.setScalar(strength)
  const offset = (mat.roughness - midpoint).toFixed(3)
  // Cloned curtains and tiles retain valid RGB normals and scalar roughness
  // even where Three.js drops a material's optional onBeforeCompile hook.
  if (normals.includes(tap)) {
    const packed = normals.replace(
      tap,
      `
        vec4 loom = texture2D( normalMap, vNormalMapUv );
        vec3 mapN = loom.rgb * 2.0 - 1.0;
        roughnessFactor = clamp( loom.a + (${offset}), 0.14, 1.0 );`,
    )
    mat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>', packed)
    }
    mat.customProgramCacheKey = () => 'loom-normal-v1-' + offset
  }
  mat.needsUpdate = true
}

/** Apply the authored relief to the shared, UV-scaled materials before batching. */
export async function dressSurfaces(m: Mats): Promise<void> {
  if (level.plain) {
    // Even colour is what an old phone can shade in time.
    for (const a of [m.floor, m.wood, m.paper, m.rug, m.tile, knit]) {
      a.bumpMap = null
      a.needsUpdate = true
    }
    return
  }
  const loader = new T.TextureLoader()
  const [boards, wood, paper, pile, glaze, twill] = await Promise.all(
    ['parquet', 'walnut', 'damask', 'pile', 'glaze', 'twill'].map(async (name) => {
      const t = await loader.loadAsync(import.meta.env.BASE_URL + 'surfaces/loom-' + name + '.webp')
      t.colorSpace = T.NoColorSpace
      t.wrapS = t.wrapT = T.RepeatWrapping
      t.anisotropy = name === 'parquet' || name === 'pile' ? 4 : 2
      return t
    }),
  )
  // Keep the vertex tints on the armchair, upholstery and quilted jacket.
  // The brass, copper and cast iron share the fine horizontal scoring in
  // the wood map at a much smaller amplitude with their own metal finish.
  finish(m.floor, boards, 1.08, 0.46)
  finish(m.wood, wood, 0.79, 0.46)
  finish(m.paper, paper, 0.83, 0.82)
  finish(m.rug, pile, 0.94, 0.94)
  finish(m.tile, glaze, 1.14, 0.34)
  finish(knit, twill, 0.84, 0.91)
  finish(brass, wood, 0.19, 0.42)
  finish(copper, wood, 0.25, 0.42)
  finish(iron, wood, 0.34, 0.42)
}
