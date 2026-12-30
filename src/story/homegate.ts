import * as T from 'three'
import { label } from '../hearth'
import { glow, plane } from '../kit'
import type { Kit } from './homes'
import { carve, type Light } from './portals'
import { homeGate, places } from './world'

// The gate of your own house, seen from the street: enamelled iron, two lamps,
// and leaves that really swing. Behind them lies the yard you ran through.
const at = 31.2
export function createHomeGate(scene: T.Scene, kit: Kit, matte: T.Material, shiny: T.Material, light: Light, power: { value: number }, fog: { value: T.Color }) {
  // The two lamps by the gate light it, and nothing else on the street.
  const lamplit: Light = (x, y, z, nx, ny, nz, room, out, from, finish) => {
    light(x, y, z, nx, ny, nz, room, out, from, finish)
    const k = out.length - 4
    for (const s of [-1, 1]) {
      const dx = homeGate.x + s * 1.155 - x,
        dy = 2.08 - y,
        dz = at + 0.45 - z,
        d = Math.hypot(dx, dy, dz)
      const f = (0.34 + 0.66 * Math.max(0, (dx * nx + dy * ny + dz * nz) / d)) * Math.max(0, 1 - d / 3.4) ** 1.6
      out[k] += 1.15 * f
      out[k + 1] += 0.66 * f
      out[k + 2] += 0.3 * f
    }
  }
  const leaves = [-1, 1].map((way) => {
    const pivot = new T.Group()
    pivot.position.set(homeGate.x + way * 0.985, 0.02, at)
    scene.add(pivot)
    pivot.updateMatrixWorld(true)
    carve(kit.get(way < 0 ? 'home-l' : 'home-r'), places.nane, false, pivot.matrixWorld, pivot, matte, shiny, lamplit)
    return { pivot, way }
  })
  const still = new T.Group()
  scene.add(still)
  still.position.set(homeGate.x, 0, at)
  still.updateMatrixWorld(true)
  carve(kit.get('home-f'), places.nane, false, still.matrixWorld, still, matte, shiny, lamplit)
  plane(still, label('پلاک ۱۱۴', '#f3ead2', 84), 0, 2.995, 0.138, 0.44, 0.15)
  const halos = [-1, 1].map((s) => glow(still, s * 1.155, 2.08, 0.45, 1.5, 0xffa552, 0.4))

  // One sheet of glass-thin depth. Every pixel looks up what it would see in the yard behind.
  const yard = new T.ShaderMaterial({
    uniforms: { power, fog, dawn: { value: 0 } },
    vertexShader: 'varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: /* glsl */ `
uniform float power,dawn;uniform vec3 fog;varying vec3 p;
float cut(vec2 q,vec2 c,vec2 h){vec2 d=abs(q-c)-h;return 1.-smoothstep(-.012,.012,max(d.x,d.y));}
float dice(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
void main(){
  // The yard: four metres wide, five and a half deep, open to the sky.
  vec3 o=p-vec3(${homeGate.x.toFixed(1)},0.,${(at - 0.1).toFixed(2)}),d=normalize(p-cameraPosition);
  vec3 lo=vec3(-2.1,0.,-5.6),hi=vec3(2.1,2.7,0.);
  vec3 t=mix((lo-o)/d,(hi-o)/d,step(0.,d));
  float far=min(t.x,min(t.y,t.z));vec3 h=o+d*far;
  vec3 night=mix(vec3(.05,.085,.17),vec3(.5,.55,.66),dawn),lamp=vec3(1.,.6,.27)*power,c;
  float lit=1./(1.+1.3*dot(h-vec3(0.,1.9,-5.),h-vec3(0.,1.9,-5.)));
  if(t.y<=t.x&&t.y<=t.z){
    if(d.y>0.)c=night*.9;
    else{
      float path=smoothstep(.95,.7,abs(h.x));
      vec2 q=vec2(h.x*2.2,h.z*2.2);float seam=smoothstep(.03,.07,min(fract(q.x),fract(q.y)));
      float foot=smoothstep(.11,.07,length(vec2(abs(h.x)-.13,(fract(h.z*1.5+step(0.,h.x)*.5)-.5)*.62)));
      vec3 snow=vec3(.74,.82,.95)*(.93+.1*dice(floor(h.xz*42.)));
      c=mix(snow,mix(vec3(.3),vec3(.42,.42,.44)*(.85+.25*dice(floor(q))),seam),path*.55)*(1.-.35*foot);
      c*=night*2.2+lamp*lit*3.;
    }
  }else if(t.x<=t.z){
    vec2 q=vec2(h.z*4.,h.y*9.);q.x+=.5*step(.5,fract(q.y*.5));
    float m=smoothstep(.02,.1,min(fract(q.x),fract(q.y)));
    c=mix(vec3(.2,.18,.17),vec3(.42,.24,.17)*(.75+.5*dice(floor(q))),m);
    c=mix(c,vec3(.8,.86,.95),smoothstep(2.5,2.56,h.y));
    c*=night*1.6+lamp*lit*2.6;
  }else{
    // The front of the house: a wooden door with a pane, and a lit window.
    vec2 q=h.xy;c=vec3(.52,.42,.31)*(night*1.6+lamp*lit*2.4);
    float door=cut(q,vec2(0.,1.05),vec2(.5,1.05));
    c=mix(c,vec3(.27,.13,.07)*(night+lamp*1.1),door);
    c=mix(c,vec3(1.,.66,.3)*(.12+.95*power),cut(q,vec2(0.,1.62),vec2(.3,.3))*(1.-cut(q,vec2(0.,1.62),vec2(.016,.3))));
    for(int i=0;i<2;i++){vec2 w=vec2(i==0?-1.35:1.35,1.45);
      c=mix(c,vec3(.75,.7,.6)*(night+lamp*.7),cut(q,w,vec2(.44,.55)));
      float pane=cut(q,w,vec2(.37,.48))*(1.-cut(q,w,vec2(.018,.5)))*(1.-cut(q,w+vec2(0.,.1),vec2(.4,.016)));
      c=mix(c,mix(vec3(1.,.55,.22),vec3(1.,.78,.45),q.y-.95)*(.1+.9*power),pane);}
    c+=vec3(1.,.72,.38)*power*.9*exp(-22.*dot(q-vec2(0.,2.32),q-vec2(0.,2.32)));
  }
  gl_FragColor=vec4(mix(c,fog,clamp(far*.03,0.,.3)),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  })
  const view = new T.Mesh(new T.PlaneGeometry(1.98, 2.46), yard)
  view.position.set(homeGate.x, 1.25, at - 0.1)
  scene.add(view)
  let open = 0
  return {
    /** Returns whether the leaves have just begun to move, and which way. */
    draw(want: number, dt: number, near: boolean, dawn: number, clock: number): 'open' | 'shut' | '' {
      const was = open
      open = want > open ? Math.min(want, open + dt * 0.85) : Math.max(want, open - dt * 1.1)
      const s = T.MathUtils.smootherstep(open, 0, 1)
      for (const { pivot, way } of leaves) {
        pivot.rotation.y = way * s * 1.75
        pivot.visible = near
      }
      still.visible = near
      view.visible = near && open > 0.001
      yard.uniforms.dawn.value = dawn
      for (const h of halos) h.material.opacity = 0.4 * power.value * (1 + 0.04 * Math.sin(clock * 7))
      return was === 0 && open > 0 ? 'open' : was === 1 && open < 1 ? 'shut' : ''
    },
  }
}
