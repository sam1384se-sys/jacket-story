import * as T from 'three'

// The street has some eighty kinds of things, and a hundred more programs, matrices
// and attributes to look after if every kind is an object of the renderer. That is
// what a slow processor spends its time on, not the drawing. Here all kinds of one
// material are one object: the renderer readies the program once, then each kind
// costs two calls.

/** Copies of one kind: a matrix each, then three numbers for every extra. */
export type Crowd = { data: Float32Array; count: number; stale: boolean; buffer: WebGLBuffer | null }
type Kind = { geo: T.BufferGeometry; crowd: Crowd }
type Ready = { vao: WebGLVertexArrayObject; type: number; count: number }

const home = new T.Matrix4()
export const crowd = (most: number, extras: readonly string[]): Crowd => ({ data: new Float32Array(most * (16 + 3 * extras.length)), count: 0, stale: true, buffer: null })

/** What lies ahead is worked out for a little more than the picture shows, and then
 *  holds until the head has turned or moved by a little. */
export function createGaze() {
  const frustum = new T.Frustum(),
    view = new T.Matrix4(),
    at = new T.Vector3(1e9, 0, 0),
    way = new T.Vector3(),
    now = new T.Vector3(),
    lens = [0, 0, 0]
  return {
    /** True when the lists have to be made anew. */
    turned(camera: T.Camera, force: boolean) {
      const e = camera.projectionMatrix.elements,
        m = camera.matrixWorld.elements
      now.set(-m[8], -m[9], -m[10])
      const moved = (at.x - m[12]) ** 2 + (at.y - m[13]) ** 2 + (at.z - m[14]) ** 2
      if (!force && moved < 0.0625 && now.dot(way) > 0.99966 && lens[0] === e[0] && lens[1] === e[5] && lens[2] === e[8]) return false
      way.copy(now)
      at.set(m[12], m[13], m[14])
      lens[0] = e[0]
      lens[1] = e[5]
      lens[2] = e[8]
      frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
      return true
    },
    ahead({ center: c, radius }: T.Sphere) {
      const slack = -(radius + 0.25 + 0.027 * Math.hypot(c.x - at.x, c.y - at.y, c.z - at.z))
      for (const { normal: n, constant } of frustum.planes) if (n.x * c.x + n.y * c.y + n.z * c.z + constant < slack) return false
      return true
    },
  }
}

export function createSwarm(scene: T.Scene, name: string, material: T.Material, extras: readonly string[]) {
  // One triangle without a size stands for everything.
  const still = new T.BufferGeometry()
  still.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(9), 3))
  still.setIndex([0, 1, 2])
  const lead = new T.InstancedMesh(still, material, 1)
  lead.setMatrixAt(0, home)
  lead.name = name
  lead.frustumCulled = lead.matrixAutoUpdate = false
  scene.add(lead)
  const kinds: Kind[] = [],
    stride = (16 + 3 * extras.length) * 4
  // Buffers once, but the seats of the attributes belong to a program.
  let shapes = new Map<T.BufferAttribute, WebGLBuffer>(),
    programs = new Map<object, { mine: WebGLVertexArrayObject | null; ready: Ready[] }>(),
    listening = false
  function shape(gl: WebGL2RenderingContext, a: T.BufferAttribute, target: number) {
    let b = shapes.get(a)
    gl.bindBuffer(target, b ?? null)
    if (b) return
    b = gl.createBuffer()!
    gl.bindBuffer(target, b)
    gl.bufferData(target, a.array, gl.STATIC_DRAW)
    shapes.set(a, b)
  }
  function prepare(gl: WebGL2RenderingContext, seats: Record<string, { location: number }>): Ready[] {
    const kindOf = (a: ArrayLike<number>) => (a instanceof Float32Array ? gl.FLOAT : a instanceof Uint32Array ? gl.UNSIGNED_INT : a instanceof Uint16Array ? gl.UNSIGNED_SHORT : a instanceof Int16Array ? gl.SHORT : a instanceof Int8Array ? gl.BYTE : gl.UNSIGNED_BYTE)
    return kinds.map(({ geo, crowd }) => {
      const vao = gl.createVertexArray()!
      gl.bindVertexArray(vao)
      for (const [key, raw] of Object.entries(geo.attributes)) {
        const a = raw as T.BufferAttribute,
          seat = seats[key]
        if (!seat) continue
        shape(gl, a, gl.ARRAY_BUFFER)
        gl.enableVertexAttribArray(seat.location)
        gl.vertexAttribPointer(seat.location, a.itemSize, kindOf(a.array), a.normalized, 0, 0)
      }
      shape(gl, geo.index!, gl.ELEMENT_ARRAY_BUFFER)
      if (!crowd.buffer) {
        gl.bindBuffer(gl.ARRAY_BUFFER, (crowd.buffer = gl.createBuffer()!))
        gl.bufferData(gl.ARRAY_BUFFER, crowd.data, gl.DYNAMIC_DRAW)
        crowd.stale = false
      } else gl.bindBuffer(gl.ARRAY_BUFFER, crowd.buffer)
      const each = (at: number, size: number, offset: number) => {
        gl.enableVertexAttribArray(at)
        gl.vertexAttribPointer(at, size, gl.FLOAT, false, stride, offset * 4)
        gl.vertexAttribDivisor(at, 1)
      }
      const matrix = seats.instanceMatrix
      if (matrix) for (let i = 0; i < 4; i++) each(matrix.location + i, 4, i * 4)
      extras.forEach((key, i) => seats[key] && each(seats[key].location, 3, 16 + i * 3))
      return { vao, type: kindOf(geo.index!.array), count: geo.index!.count }
    })
  }
  lead.onAfterRender = (renderer) => {
    const gl = renderer.getContext() as WebGL2RenderingContext
    if (!listening) {
      listening = true
      renderer.domElement.addEventListener('webglcontextrestored', () => {
        shapes = new Map()
        programs = new Map()
        for (const k of kinds) k.crowd.buffer = null
      })
    }
    const program = (renderer.properties.get(material) as { currentProgram: { getAttributes(): unknown } }).currentProgram
    let p = programs.get(program)
    if (!p) {
      // The renderer believes that its own arrays are bound, so they must be again.
      const mine = gl.getParameter(gl.VERTEX_ARRAY_BINDING) as WebGLVertexArrayObject | null
      programs.set(program, (p = { mine, ready: prepare(gl, program.getAttributes() as Record<string, { location: number }>) }))
    }
    for (let i = 0; i < kinds.length; i++) {
      const { crowd } = kinds[i]
      if (!crowd.count) continue
      if (crowd.stale) {
        crowd.stale = false
        gl.bindBuffer(gl.ARRAY_BUFFER, crowd.buffer)
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, crowd.data, 0, (crowd.count * stride) / 4)
      }
      const r = p.ready[i]
      gl.bindVertexArray(r.vao)
      gl.drawElementsInstanced(gl.TRIANGLES, r.count, r.type, 0, crowd.count)
      ;(renderer.info as unknown as { update(count: number, mode: number, copies: number): void }).update(r.count, gl.TRIANGLES, crowd.count)
    }
    gl.bindVertexArray(p.mine)
  }
  return {
    /** All kinds must be there before the first picture. */
    add: (geo: T.BufferGeometry, crowd: Crowd) => void kinds.push({ geo, crowd }),
  }
}
