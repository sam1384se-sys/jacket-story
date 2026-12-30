import * as T from 'three'
import { ps4 } from '../level'
import { frame, looking, places, type Place } from './world'

// Mirrors that show what stands in front of them. The big ones in the rooms draw
// the room a second time, you included, but only the one you look into and only
// from close by. The small ones on the cars borrow the street that the windows
// already keep in a cube.

/** Half the width of the glass, its foot, its shoulder and its crown, from the middle. */
const glass = { w: 0.39, foot: -0.68, shoulder: 0.4, crown: 0.72 }

const common = /* glsl */ `
uniform vec3 uFog; uniform float uDense;
float air(float d){d=min(d,30.)+max(0.,d-30.)*.34; return 1.-exp(-uDense*uDense*d*d);}`

export type Wing = { matrix: T.Matrix4; x: number; y: number; z: number; w: number; h: number }
export function createMirrors(scene: T.Scene, shared: Record<string, { value: unknown }>, around: { value: T.Texture }, probe: { value: T.Vector3 }, wings: Wing[]) {
  // --- In the rooms
  const target = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 0 })
  const uniforms = { ...shared, seen: { value: target.texture }, uView: { value: new T.Matrix4() }, uOn: { value: 0 } }
  const silver = new T.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
uniform mat4 uView; varying vec4 vSeen; varying vec2 vAt; varying vec3 vWorld;
void main(){ vec4 w=modelMatrix*vec4(position,1.); vWorld=w.xyz; vSeen=uView*w; vAt=position.xy; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */ `
uniform sampler2D seen; uniform float uOn,uPower; varying vec4 vSeen; varying vec2 vAt; varying vec3 vWorld;
${common}
void main(){
  // A ground bevel runs around old glass and bends what it shows.
  vec2 e=vec2(${glass.w.toFixed(2)}-abs(vAt.x),min(vAt.y-(${glass.foot.toFixed(2)}),${glass.crown.toFixed(2)}-vAt.y-.32*smoothstep(0.,.39,abs(vAt.x))));
  float rim=min(e.x,e.y),bevel=1.-smoothstep(.022,.026,rim);
  vec2 uv=vSeen.xy/vSeen.w+bevel*vec2(sign(vAt.x)*step(e.x,e.y)*.02,sign(vAt.y)*step(e.y,e.x)*.02);
  vec3 c=texture2D(seen,uv).rgb;
  // From afar, or through a window, silver is only a pale sheet.
  vec3 pale=vec3(.2,.17,.13)*(.12+.88*uPower)*(.8+.5*smoothstep(-.7,.7,vAt.y+vAt.x*.6));
  c=mix(pale,c,uOn);
  // The silver has gone a little grey, and black where damp got behind it.
  float spot=fract(sin(dot(floor(vAt*90.),vec2(12.99,78.23)))*43758.5);
  c*=vec3(.9,.94,.92)*(1.-.45*step(.93,spot)*(1.-smoothstep(.0,.09,rim)));
  c+=bevel*(.035+.06*uPower)*vec3(1.,.93,.8);
  gl_FragColor=vec4(mix(c,uFog,air(distance(vWorld,cameraPosition))),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  })
  const shape = new T.Shape()
  shape.moveTo(-glass.w, glass.foot)
  shape.lineTo(glass.w, glass.foot)
  shape.lineTo(glass.w, glass.shoulder)
  shape.bezierCurveTo(glass.w, 0.58, 0.16, 0.58, 0, glass.crown)
  shape.bezierCurveTo(-0.16, 0.58, -glass.w, 0.58, -glass.w, glass.shoulder)
  const geo = new T.ShapeGeometry(shape, 10)
  const list = looking.map(([id, u, v, y, face]) => {
    const f = frame(places[id]),
      a = f.at(u, v),
      d = { out: [0, -1], left: [1, 0], right: [-1, 0] }[face],
      b = f.at(u + d[0], v + d[1])
    const n = new T.Vector3(b.x - a.x, 0, b.z - a.z)
    const mesh = new T.Mesh(geo, silver)
    mesh.position.set(a.x, y, a.z).addScaledVector(n, 0.034)
    mesh.rotation.y = Math.atan2(n.x, n.z)
    mesh.updateMatrixWorld()
    mesh.name = 'mirror'
    scene.add(mesh)
    return { mesh, n, place: places[id] as Place }
  })

  // --- On the cars
  if (wings.length) {
    const position: number[] = [],
      out: number[] = [],
      at: number[] = [],
      index: number[] = []
    const p = new T.Vector3(),
      n = new T.Vector3()
    for (const q of wings) {
      n.set(-1, 0, 0).transformDirection(q.matrix)
      for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
        p.set(q.x, q.y + (b - 0.5) * q.h, q.z + (a - 0.5) * q.w).applyMatrix4(q.matrix)
        position.push(p.x, p.y, p.z)
        out.push(n.x, n.y, n.z)
        at.push(a * 2 - 1, b * 2 - 1)
      }
      const k = position.length / 3 - 4
      index.push(k, k + 1, k + 2, k, k + 2, k + 3)
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
    g.setAttribute('out_', new T.Float32BufferAttribute(out, 3))
    g.setAttribute('at', new T.Float32BufferAttribute(at, 2))
    g.setIndex(index)
    const m = new T.ShaderMaterial({
      uniforms: { ...shared, around, uProbe: probe },
      vertexShader: /* glsl */ `
attribute vec3 out_; attribute vec2 at; varying vec3 vWorld,vOut; varying vec2 vAt;
void main(){ vWorld=position; vOut=out_; vAt=at; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
      fragmentShader: /* glsl */ `
uniform samplerCube around; uniform vec3 uProbe; varying vec3 vWorld,vOut; varying vec2 vAt;
${common}
void main(){
  vec3 eye=vWorld-cameraPosition; float d=length(eye); eye/=d;
  // Car mirrors bulge, so that a small one can hold the whole street.
  vec3 side=vec3(-vOut.z,0.,vOut.x);
  vec3 n=normalize(vOut-side*vAt.x*.2+vec3(0.,vAt.y*.13,0.)),r=reflect(eye,n);
  vec3 q=vWorld-uProbe,wall=(sign(r)*vec3(11.,9.,11.)-q)/(r+1e-5);
  vec3 c=textureCube(around,q+r*max(1.,min(wall.x,min(wall.y,wall.z)))).rgb*1.15;
  vec2 e=1.-abs(vAt);
  c=mix(vec3(.012),c,smoothstep(.0,.09,min(e.x,e.y)));
  gl_FragColor=vec4(mix(c,uFog,air(d)),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
      side: T.DoubleSide,
    })
    const mesh = new T.Mesh(g, m)
    mesh.name = 'mirror:cars'
    mesh.matrixAutoUpdate = false
    scene.add(mesh)
  }

  const twin = new T.PerspectiveCamera(),
    size = new T.Vector2(),
    v = new T.Vector3(),
    aim = new T.Vector3(),
    up = new T.Vector3(),
    plane = new T.Plane(),
    clip = new T.Vector4(),
    q = new T.Vector4(),
    box = new T.Box2()
  const flip = (p: T.Vector3, n: T.Vector3) => p.addScaledVector(n, -2 * p.dot(n))
  let beat = 0
  return {
    list,
    /** Draws the room behind the glass you look into. `during` readies the scene for the second pair of eyes. */
    draw(renderer: T.WebGLRenderer, camera: T.PerspectiveCamera, room: Place | null, now: number, during: (twin: T.PerspectiveCamera, out: T.Vector3) => () => void) {
      uniforms.uOn.value = 0
      const cam = camera.position
      let best = 6.5,
        one: (typeof list)[number] | null = null
      for (const m of list) {
        if (m.place !== room) continue
        const d = v.copy(cam).sub(m.mesh.position)
        const ahead = d.dot(m.n),
          far = d.length()
        if (ahead < 0.05 || far > best) continue
        // Its place on the screen. Behind the shoulder there is nothing to draw.
        box.makeEmpty()
        let front = false
        for (const x of [-glass.w, glass.w])
          for (const y of [glass.foot, glass.crown]) {
            q.set(x, y, 0, 1).applyMatrix4(m.mesh.matrixWorld).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix)
            if (q.w > 0.05) front = true
            const w = Math.max(q.w, 0.05)
            box.expandByPoint(size.set(q.x / w, q.y / w))
          }
        if (!front || box.max.x < -1 || box.min.x > 1 || box.max.y < -1 || box.min.y > 1) continue
        best = far
        one = m
      }
      if (!one) return
      uniforms.uOn.value = T.MathUtils.smoothstep(6.5 - best, 0, 1)
      // A phone looks into the glass every other frame, an old one every third.
      if (beat++ % (ps4 ? 2 : 3 - now) && uniforms.uView.value.elements[15] !== 1) return
      const { mesh, n } = one
      renderer.getDrawingBufferSize(size)
      const h = Math.min(size.y, [220, 360, ps4 ? 540 : 720][now]),
        w = Math.round((h * size.x) / size.y)
      if (target.width !== w || target.height !== h) target.setSize(w, h)
      // The same eyes, on the far side of the glass.
      twin.position.copy(flip(v.copy(cam).sub(mesh.position), n)).add(mesh.position)
      flip(camera.getWorldDirection(aim), n)
      flip(up.set(0, 1, 0).applyQuaternion(camera.quaternion), n)
      twin.up.copy(up)
      twin.lookAt(aim.add(twin.position))
      twin.near = camera.near
      twin.far = camera.far
      twin.projectionMatrix.copy(camera.projectionMatrix)
      twin.updateMatrixWorld(true)
      uniforms.uView.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(twin.projectionMatrix).multiply(twin.matrixWorldInverse)
      const back = during(twin, n)
      // Nothing between those eyes and the glass may show (Lengyel's near plane).
      plane.setFromNormalAndCoplanarPoint(n, mesh.position).applyMatrix4(twin.matrixWorldInverse)
      clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant)
      const e = twin.projectionMatrix.elements
      q.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14])
      clip.multiplyScalar(2 / clip.dot(q))
      e[2] = clip.x
      e[6] = clip.y
      e[10] = clip.z + 1
      e[14] = clip.w
      twin.projectionMatrixInverse.copy(twin.projectionMatrix).invert()
      const was = renderer.getRenderTarget(),
        tone = renderer.toneMapping,
        shadows = renderer.shadowMap.autoUpdate
      renderer.toneMapping = T.NoToneMapping
      renderer.shadowMap.autoUpdate = false
      const shown = list.map((m) => m.mesh.visible)
      for (const m of list) m.mesh.visible = false
      renderer.setRenderTarget(target)
      renderer.clear()
      renderer.render(scene, twin)
      renderer.setRenderTarget(was)
      renderer.toneMapping = tone
      renderer.shadowMap.autoUpdate = shadows
      list.forEach((m, i) => (m.mesh.visible = shown[i]))
      back()
    },
  }
}
