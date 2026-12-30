import * as T from 'three'

// Every call to the graphics card costs the processor time, and the one in a
// PS4 or an old phone has little. All parts of the town with the same surface
// lie in one buffer, and one call draws those of them that are in sight.
export type Piece = { name: string; visible: boolean; ball: T.Sphere; start: number; count: number; away: number }
type Typed = Float32Array | Uint32Array | Uint16Array | Int8Array | Uint8Array

/** Puts the shapes one after the other. All must have the same attributes, in world coordinates.
 *  Only for shaders of our own: those of three.js would ask a batched mesh for its matrices. */
export function together(scene: T.Scene, name: string, material: T.Material, shapes: [name: string, geo: T.BufferGeometry][]) {
  const geo = new T.BufferGeometry()
  const total = shapes.reduce((n, [, g]) => n + g.attributes.position.count, 0)
  for (const [key, a] of Object.entries(shapes[0][1].attributes) as [string, T.BufferAttribute][]) {
    const all = new (a.array.constructor as new (n: number) => Typed)(total * a.itemSize)
    let at = 0
    for (const [, g] of shapes) {
      const part = g.attributes[key] as T.BufferAttribute
      if (part.array.constructor !== a.array.constructor || part.itemSize !== a.itemSize) throw Error(name + ': ' + key + ' differs')
      all.set(part.array as Typed, at)
      at += part.array.length
    }
    geo.setAttribute(key, a instanceof T.Float16BufferAttribute ? new T.Float16BufferAttribute(all as Uint16Array, a.itemSize) : new T.BufferAttribute(all, a.itemSize, a.normalized))
  }
  const index = new Uint32Array(shapes.reduce((n, [, g]) => n + g.index!.count, 0))
  const pieces: Piece[] = []
  let first = 0,
    start = 0
  for (const [label, g] of shapes) {
    const from = g.index!.array
    for (let i = 0; i < from.length; i++) index[start + i] = from[i] + first
    if (!g.boundingSphere) g.computeBoundingSphere()
    pieces.push({ name: label, visible: true, ball: g.boundingSphere!, start, count: from.length, away: 0 })
    first += g.attributes.position.count
    start += from.length
    g.dispose()
  }
  geo.setIndex(new T.BufferAttribute(index, 1))
  geo.boundingSphere = new T.Sphere(new T.Vector3(), 200)
  // The renderer draws a list of ranges for what calls itself a batched mesh.
  const mesh = Object.assign(new T.Mesh(geo, material), {
    isBatchedMesh: true,
    _multiDrawStarts: new Int32Array(pieces.length),
    _multiDrawCounts: new Int32Array(pieces.length),
    _multiDrawCount: 0,
    _multiDrawInstances: null,
    _matricesTexture: null,
    _indirectTexture: null,
    _colorsTexture: null,
    // Without this one the renderer looks for another program in every picture.
    colorTexture: null,
  })
  mesh.name = name
  mesh.matrixAutoUpdate = mesh.frustumCulled = false
  const frustum = new T.Frustum(),
    view = new T.Matrix4(),
    eye = new T.Vector3(),
    list: Piece[] = []
  let done = false
  const look = (camera: T.Camera) => {
    frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    eye.setFromMatrixPosition(camera.matrixWorld)
    list.length = 0
    for (const p of pieces)
      if (p.visible && frustum.intersectsSphere(p.ball)) {
        p.away = p.ball.center.distanceTo(eye) - p.ball.radius
        list.push(p)
      }
    // What is near hides what is far before anybody has to paint it.
    list.sort((a, b) => a.away - b.away)
    list.forEach((p, i) => {
      mesh._multiDrawStarts[i] = p.start * 4
      mesh._multiDrawCounts[i] = p.count
    })
    mesh._multiDrawCount = list.length
  }
  mesh.onBeforeRender = (_renderer, _scene, camera) => done || look(camera)
  scene.add(mesh)
  return {
    mesh,
    pieces,
    /** Even an empty list costs a change of program. So look first, and call `rest` after the picture. */
    aim(camera: T.Camera) {
      look(camera)
      done = true
      mesh.visible = list.length > 0
    },
    rest() {
      done = false
      mesh.visible = true
    },
  }
}

/** All small lights that only add their glow, in one call. They must be set again for every frame. */
export function createSparks(scene: T.Scene, map: T.Texture, most: number) {
  const geo = new T.InstancedBufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2))
  geo.setIndex([0, 1, 2, 0, 2, 3])
  const at = new T.InstancedBufferAttribute(new Float32Array(most * 3), 3).setUsage(T.DynamicDrawUsage),
    size = new T.InstancedBufferAttribute(new Float32Array(most * 2), 2).setUsage(T.DynamicDrawUsage),
    tint = new T.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('at', at)
  geo.setAttribute('size', size)
  geo.setAttribute('tint', tint)
  const material = new T.ShaderMaterial({
    uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), map: { value: map } },
    // Like a sprite, always facing the eye.
    vertexShader: `attribute vec3 at;attribute vec2 size;attribute vec4 tint;varying vec2 vMap;varying vec4 vTint;
    #include <fog_pars_vertex>
    void main(){vMap=uv;vTint=tint;vec4 mvPosition=modelViewMatrix*vec4(at,1.);mvPosition.xy+=position.xy*size;gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
    }`,
    fragmentShader: `uniform sampler2D map;varying vec2 vMap;varying vec4 vTint;
    #include <fog_pars_fragment>
    void main(){gl_FragColor=texture2D(map,vMap)*vTint;
    #include <colorspace_fragment>
    #include <fog_fragment>
    }`,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    toneMapped: false,
    fog: true,
  })
  const mesh = new T.Mesh(geo, material)
  mesh.name = 'sparks'
  mesh.matrixAutoUpdate = mesh.frustumCulled = false
  geo.boundingSphere = new T.Sphere(new T.Vector3(), 200)
  scene.add(mesh)
  let n = 0
  return {
    clear: () => void (n = 0),
    put(x: number, y: number, z: number, w: number, h: number, colour: T.Color, opacity: number) {
      if (n === most || opacity <= 0.002) return
      at.setXYZ(n, x, y, z)
      size.setXY(n, w, h)
      tint.setXYZW(n++, colour.r, colour.g, colour.b, opacity)
    },
    done() {
      geo.instanceCount = n
      mesh.visible = n > 0
      at.needsUpdate = size.needsUpdate = tint.needsUpdate = n > 0
    },
  }
}
