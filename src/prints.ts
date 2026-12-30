import * as T from 'three'

// Whoever walks through the snow leaves a trail. Each print is a small square
// that darkens and brightens what lies below it, so it suits any ground and any
// lamp. The oldest ones fill with snow and make room for new ones.
const vertex = /* glsl */ `
attribute vec4 place,light; attribute vec3 aim; uniform float head,room;
varying vec2 vMap; varying vec4 vLight; varying vec3 vWorld; varying vec4 vTurn;
void main(){
  float age=mod(head-place.w,room)/room,c=cos(aim.x),s=sin(aim.x);
  vec3 p=vec3(position.x*aim.y*aim.z,0.,position.z*aim.y);
  // Heel to toe lies along +z of the figure.
  vWorld=place.xyz+vec3(c*p.x+s*p.z,0.,c*p.z-s*p.x);
  vMap=uv; vLight=light; vTurn=vec4(c,s,aim.z,(aim.y>0.?1.:0.)*smoothstep(1.,.86,age)*mix(1.,.72,age));
  gl_Position=aim.y>0.?projectionMatrix*viewMatrix*vec4(vWorld,1.):vec4(2.,2.,2.,1.);
}`
const fragment = /* glsl */ `
uniform sampler2D boot; uniform vec3 moonAt; uniform float moon,power,reach;
varying vec2 vMap; varying vec4 vLight; varying vec3 vWorld; varying vec4 vTurn;
void main(){
  vec4 t=texture2D(boot,vMap); vec2 k=(t.xy*2.-1.)*vec2(vTurn.z,1.);
  vec3 n=vec3(vTurn.x*k.x+vTurn.y*k.y,0.,vTurn.x*k.y-vTurn.y*k.x); n.y=sqrt(max(.04,1.-dot(k,k)));
  float lamp=vLight.w*power;
  float even=.3+lamp*max(.08,vLight.y)+moon*moonAt.y;
  float got=.3*t.a*t.a+lamp*max(0.,dot(n,vLight.xyz))*mix(.55,1.,t.a)+moon*max(0.,dot(n,moonAt));
  vec2 e=min(vMap,1.-vMap); float d=distance(cameraPosition,vWorld);
  float f=pow(clamp(got/even,.05,2.4),.62);
  f=mix(1.,f,vTurn.w*smoothstep(0.,.08,min(e.x,e.y))*smoothstep(reach,reach*.5,d));
  // Twice the product of this and the ground: one half changes nothing.
  gl_FragColor=vec4(clamp(vec3(pow(f,1.12),f,pow(f,.9))*.5,0.,1.),1.);
}`
type Step = { x: number; z: number; far: number; left: boolean }
export type Lit = (x: number, z: number, out: T.Vector4) => void

export function createPrints(scene: T.Scene, room: number, height: (x: number, z: number) => number, lit: Lit, moonAt: { value: T.Vector3 }) {
  const map = new T.TextureLoader().load(import.meta.env.BASE_URL + 'surfaces/storm-boot.webp')
  map.anisotropy = 4
  const geo = new T.InstancedBufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute([-0.5 * 0.625, 0, -0.5, 0.5 * 0.625, 0, -0.5, 0.5 * 0.625, 0, 0.5, -0.5 * 0.625, 0, 0.5], 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2))
  geo.setIndex([0, 2, 1, 0, 3, 2])
  const slot = (n: number) => new T.InstancedBufferAttribute(new Float32Array(room * n), n).setUsage(T.DynamicDrawUsage)
  const place = slot(4),
    aim = slot(3),
    light = slot(4)
  geo.setAttribute('place', place)
  geo.setAttribute('aim', aim)
  geo.setAttribute('light', light)
  geo.instanceCount = 0
  const uniforms = { boot: { value: map }, head: { value: 0 }, room: { value: room }, moonAt, moon: { value: 0.34 }, power: { value: 1 }, reach: { value: 26 } }
  const mesh = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      uniforms,
      vertexShader: vertex,
      fragmentShader: fragment,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.CustomBlending,
      blendSrc: T.DstColorFactor,
      blendDst: T.SrcColorFactor,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  )
  mesh.frustumCulled = false
  mesh.renderOrder = 1
  scene.add(mesh)
  let head = 0,
    whole = true
  const walkers = new Map<string, Step>(),
    sum = new T.Vector4()
  function press(x: number, z: number, yaw: number, left: boolean, size = 0.48) {
    const i = head % room
    place.setXYZW(i, x, height(x, z) + 0.012, z, head)
    aim.setXYZ(i, yaw, size, left ? -1 : 1)
    lit(x, z, sum)
    light.setXYZW(i, sum.x, sum.y, sum.z, sum.w)
    for (const a of [place, aim, light]) {
      if (!whole) a.addUpdateRange(i * a.itemSize, a.itemSize)
      a.needsUpdate = true
    }
    head++
    uniforms.head.value = head
    geo.instanceCount = Math.min(head, room)
  }
  return {
    mesh,
    uniforms,
    press,
    get count() {
      return Math.min(head, room)
    },
    /** The first upload holds everything, every later one a single step. */
    settled() {
      whole = false
    },
    /** Follows somebody from frame to frame, and sets one foot after the other. */
    walk(id: string, x: number, z: number, ok: () => boolean, run = false, size = 0.48) {
      const s = walkers.get(id)
      if (!s) return void walkers.set(id, { x, z, far: 0, left: false })
      const dx = x - s.x,
        dz = z - s.z,
        d = Math.hypot(dx, dz),
        stride = run ? 0.98 : 0.64
      // Whoever jumps was put somewhere else by the story.
      if (d > 2.2) {
        s.x = x
        s.z = z
        s.far = 0
        return
      }
      if (d < stride) return
      s.x = x
      s.z = z
      s.left = !s.left
      if (!ok()) return
      const yaw = Math.atan2(dx, dz),
        out = s.left ? 0.105 : -0.105
      press(x + out * Math.cos(yaw), z - out * Math.sin(yaw), yaw + (s.left ? 0.12 : -0.12), s.left, size)
    },
    forget() {
      walkers.clear()
    },
  }
}
