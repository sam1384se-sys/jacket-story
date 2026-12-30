import * as T from 'three'
import type { Point } from '../sim'
import { blocks } from './world'

// The light of a hand torch. Rays measure the way to the nearest wall every
// frame, and the whole beam ends there: nothing shines through a house. It lies
// on the snow as a pool, and where it meets a wall it leaves a bright patch.
const rays = 17,
  spread = 0.25,
  far = 7.5
type Wall = { x0: number; x1: number; z0: number; z1: number }
const walls: Wall[] = blocks.filter((b) => (b as { y1?: number }).y1! > 1.02 && b.w + b.d > 0.9).map((b) => ({ x0: b.x - b.w / 2, x1: b.x + b.w / 2, z0: b.z - b.d / 2, z1: b.z + b.d / 2 }))
/** Metres from a point to the first wall along a direction. */
function reach(x: number, z: number, dx: number, dz: number, max: number, list: Wall[]) {
  let best = max
  for (const w of list) {
    const ax = (w.x0 - x) / (dx || 1e-9),
      bx = (w.x1 - x) / (dx || 1e-9),
      az = (w.z0 - z) / (dz || 1e-9),
      bz = (w.z1 - z) / (dz || 1e-9)
    const enter = Math.max(Math.min(ax, bx), Math.min(az, bz)),
      leave = Math.min(Math.max(ax, bx), Math.max(az, bz))
    if (enter > 0 && enter < leave && enter < best) best = enter
  }
  return best
}

const geometry = () => {
  // at: which ray (−1…1), how far along it, and a third way; kind: cone, pool or patch.
  const at: number[] = [],
    kind: number[] = [],
    index: number[] = []
  const sheet = (k: number, nu: number, nv: number, put: (u: number, v: number) => [number, number, number]) => {
    const first = at.length / 3
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        at.push(...put(i / nu, j / nv))
        kind.push(k)
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const a = first + j * (nu + 1) + i
        index.push(a, a + 1, a + nu + 2, a, a + nu + 2, a + nu + 1)
      }
  }
  sheet(0, 24, 7, (u, v) => [Math.cos(u * Math.PI * 2), v, Math.sin(u * Math.PI * 2)])
  sheet(1, 16, 10, (u, v) => [u * 2 - 1, v, 0])
  sheet(2, 16, 8, (u, v) => [u * 2 - 1, 1, v * 2 - 1])
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  g.setAttribute('kind', new T.Float32BufferAttribute(kind, 1))
  g.setIndex(index)
  return g
}
let shape: T.BufferGeometry | null = null

export function createBeam(parent: T.Object3D) {
  const uniforms = {
    uFrom: { value: new T.Vector3() },
    uYaw: { value: 0 },
    uFar: { value: new Float32Array(rays).fill(far) },
    uHit: { value: new Float32Array(rays) },
    uHue: { value: new T.Color(0xffe2a4) },
    uPower: { value: 1 },
  }
  const mesh = new T.Mesh(
    (shape ??= geometry()),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: /* glsl */ `
attribute float kind; uniform vec3 uFrom; uniform float uYaw,uFar[${rays}],uHit[${rays}];
varying vec3 vIt; varying float vKind,vHit,vSoft;
float pick(float a,bool hit){ float f=clamp((a*.5+.5)*${rays - 1}.,0.,${rays - 1}.-.001); int i=int(f); return hit?mix(uHit[i],uHit[i+1],fract(f)):mix(uFar[i],uFar[i+1],fract(f)); }
void main(){
  float side=position.x,far=pick(side,false),angle=side*${spread.toFixed(3)}; vHit=pick(side,true); vKind=kind;
  float run=kind<.5?far*position.y:kind<1.5?mix(.5,far,position.y):far-.03;
  float rise=kind<.5?position.z*.25*run-.085*run:kind<1.5?.055-uFrom.y:position.z*(.25*far+.15)-.085*far;
  vec3 p=uFrom+vec3(sin(uYaw+angle)*run,rise,cos(uYaw+angle)*run);
  vIt=vec3(side,run,kind<1.5?position.z:(p.y-uFrom.y+.085*far)/(.25*far+.15));
  // The rim of the cone melts into the night, and so does its foot on the snow.
  vec3 across=vec3(cos(uYaw)*side,position.z,-sin(uYaw)*side); vSoft=kind<.5?pow(abs(dot(normalize(across),normalize(cameraPosition-p))),1.3)*smoothstep(-.02,.5,p.y):1.;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`,
      fragmentShader: /* glsl */ `
uniform vec3 uHue; uniform float uPower; varying vec3 vIt; varying float vKind,vHit,vSoft;
void main(){
  float a;
  if(vKind<.5) a=.42*vSoft*pow(max(0.,1.-vIt.y/${far.toFixed(1)}),1.5);
  else if(vKind<1.5){ float s=1.-vIt.x*vIt.x; a=.8*s*s*smoothstep(1.1,3.6,vIt.y)*(1.-smoothstep(4.2,${far.toFixed(1)},vIt.y)); }
  else { float r=length(vIt.xz); a=.55*vHit*(1.-smoothstep(.2,1.,r))*(.5+.5*smoothstep(.62,.3,r)); }
  gl_FragColor=vec4(uHue*a*uPower,1.);
}`,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    }),
  )
  mesh.name = 'torchlight'
  mesh.frustumCulled = false
  parent.add(mesh)
  const list: Wall[] = []
  return {
    mesh,
    /** `body` is who holds the torch: a wall between the two swallows the light. */
    aim(body: Point, hand: T.Vector3, yaw: number, hue: number, power: number) {
      list.length = 0
      for (const w of walls) if (w.x0 < hand.x + far && w.x1 > hand.x - far && w.z0 < hand.z + far && w.z1 > hand.z - far) list.push(w)
      const dx = hand.x - body.x,
        dz = hand.z - body.z,
        d = Math.hypot(dx, dz) || 1e-3
      mesh.visible = reach(body.x, body.z, dx / d, dz / d, d + 0.05, list) > d
      if (!mesh.visible) return
      const { uFar, uHit } = uniforms
      for (let i = 0; i < rays; i++) {
        const a = yaw + ((i / (rays - 1)) * 2 - 1) * spread
        uFar.value[i] = reach(hand.x, hand.z, Math.sin(a), Math.cos(a), far, list)
      }
      for (let i = 0; i < rays; i++) {
        const v = uFar.value[i],
          step = Math.max(Math.abs(v - (uFar.value[i - 1] ?? v)), Math.abs(v - (uFar.value[i + 1] ?? v)))
        uHit.value[i] = v < far - 0.01 && step < 0.6 ? 1 / (1 + 0.16 * v) : 0
      }
      uniforms.uFrom.value.copy(hand)
      uniforms.uYaw.value = yaw
      uniforms.uHue.value.setHex(hue)
      uniforms.uPower.value = power
    },
  }
}
export type Beam = ReturnType<typeof createBeam>
