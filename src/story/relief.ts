import * as T from 'three'
import { knit, type Mats } from '../kit'
import { fit, level } from '../level'

// The town wears the woven, carved and glazed surfaces of the first house. Its
// lamps are baked, so every corner also remembers where its light comes from.
// The relief then turns towards that lamp for each pixel, at the price of one
// more texture lookup.

/** How a painted surface is made. The order matches the table in the shader. */
export const finishes = ['paint', 'cloth', 'metal', 'stone', 'gloss', 'snow', 'pile', 'glass', 'plaster'] as const
export type Finish = (typeof finishes)[number]
export const finishOf = (name: string) => Math.max(0, finishes.indexOf(name as Finish))

const size = 512
function pixels(image: CanvasImageSource) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const p = c.getContext('2d', { willReadFrequently: true })!
  p.drawImage(image, 0, 0, size, size)
  return p.getImageData(0, 0, size, size).data
}
/** Normals in RGB and roughness in A, from a height for each pixel. */
function carve(height: Float32Array, depth: number, rough: number, swing: number) {
  const out = new Uint8Array(size * size * 4)
  const at = (x: number, y: number) => height[((y + size) % size) * size + ((x + size) % size)]
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      // Image rows run downwards. The green channel looks up.
      const a = (at(x - 1, y) - at(x + 1, y)) * depth,
        b = (at(x, y + 1) - at(x, y - 1)) * depth,
        l = Math.hypot(a, b, 1),
        i = (y * size + x) * 4
      out[i] = 127.5 + (127.5 * a) / l
      out[i + 1] = 127.5 + (127.5 * b) / l
      out[i + 2] = 127.5 + 127.5 / l
      out[i + 3] = 255 * T.MathUtils.clamp(rough - swing * (at(x, y) - 0.5), 0, 1)
    }
  return out
}
function dress<A extends T.Texture>(t: A) {
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.minFilter = T.LinearMipmapLinearFilter
  t.magFilter = T.LinearFilter
  t.generateMipmaps = true
  t.anisotropy = 2
  t.needsUpdate = true
  return t
}
/** Relief for a painted picture: what is dark lies deep. */
export function reliefOf(image: CanvasImageSource, depth: number, rough: number, mirrored = false) {
  if (level.plain) return new T.DataTexture(new Uint8Array(4), 1, 1)
  const p = pixels(image)
  const h = Float32Array.from({ length: size * size }, (_, i) => (0.3 * p[i * 4] + 0.59 * p[i * 4 + 1] + 0.11 * p[i * 4 + 2]) / 255)
  // Row zero of plain data lies at the bottom, as in a flipped image.
  const rows = new Float32Array(h.length)
  for (let y = 0; y < size; y++) rows.set(h.subarray((size - 1 - y) * size, (size - y) * size), y * size)
  const map = carve(rows, depth, rough, 0.3)
  for (let i = 1; i < map.length; i += 4) map[i] = 255 - map[i]
  const t = dress(new T.DataTexture(map, size, size))
  if (mirrored) t.wrapS = t.wrapT = T.MirroredRepeatWrapping
  return t
}
// Brick by brick, and carved squares of stone, plaster, snow, paint and metal,
// photographed in Blender by tools/town_surfaces.py.
export const surfaces = {} as Record<'brick' | 'relief' | 'field' | 'ruts', T.Texture> & { kit: HTMLImageElement }
export async function loadSurfaces() {
  if (surfaces.kit) return
  const loader = new T.TextureLoader(),
    get = (name: string) => loader.loadAsync(import.meta.env.BASE_URL + 'surfaces/town-' + name + '.webp')
  const [brick, relief, kit] = await Promise.all(['brick', 'relief', 'kit'].map(get))
  const [field, ruts] = await Promise.all(['field', 'ruts'].map((name) => loader.loadAsync(import.meta.env.BASE_URL + 'surfaces/storm-' + name + '.webp')))
  for (const t of new Set([brick, relief, field, ruts])) {
    t.wrapS = t.wrapT = T.RepeatWrapping
    t.anisotropy = 4
    fit(t)
  }
  brick.colorSpace = T.SRGBColorSpace
  Object.assign(surfaces, { brick, relief, field, ruts, kit: kit.image })
}
/** Walnut, twill, carpet pile, stone, plaster, snow, paint and metal in one stack. */
export function reliefStack(m: Mats) {
  if (level.plain) return dress(new T.DataArrayTexture(new Uint8Array(4), 1, 1, 1))
  const c = document.createElement('canvas')
  c.width = c.height = size
  const p = c.getContext('2d', { willReadFrequently: true })!
  // Row zero of plain data lies at the bottom.
  p.scale(1, -1)
  const layers = [
    pixels(m.wood.normalMap!.image as CanvasImageSource),
    pixels(knit.normalMap!.image as CanvasImageSource),
    pixels(m.rug.normalMap!.image as CanvasImageSource),
    ...[0, 1, 2, 3, 4].map((i) => {
      p.clearRect(0, -size, size, size)
      p.drawImage(surfaces.kit, 0, i * 512, 512, 512, 0, -size, size, size)
      return p.getImageData(0, 0, size, size).data
    }),
  ]
  const data = new Uint8Array(size * size * 4 * layers.length)
  layers.forEach((l, i) => data.set(l, i * size * size * 4))
  return dress(new T.DataArrayTexture(data, size, size, layers.length))
}

export const mainsGlsl = /* glsl */ `
// The edge of a power cut flickers before it goes.
float mains(vec3 p){
  if(uWave.w<.5) return uPower;
  float e=uWave.z-distance(p.xz,uWave.xy),in_=smoothstep(-1.5,1.5,e),beat=step(-1.5,e)*step(e,4.)*step(0.,sin(uTime*61.)*sin(uTime*37.));
  return uWave.w>1.5?max(in_-beat*.7,0.):max(1.-in_,beat*.55);
}
`

export const townFragment = /* glsl */ `
uniform sampler2D map;
uniform vec3 uSky,uGround,uMoon,uMoonDir,uFog,uLook;
uniform vec4 uFire[4];
uniform float uDense,uPower,uTorch,uTime,uGlow; uniform vec4 uWave;
varying vec3 vWorld; varying vec3 vN; varying vec3 vTone; varying vec4 vLamp; varying vec2 vMap; varying vec4 vFrom;
#ifdef BOX
uniform sampler2DArray relief;
// Layer, repeats per metre, depth, roughness.
const vec4 made[9]=vec4[9](vec4(6.,1.25,.85,.56),vec4(1.,3.8,1.05,.92),vec4(7.,1.1,1.,.44),vec4(3.,1.43,1.1,.8),vec4(6.,.9,.22,.22),vec4(5.,.9,1.,.66),vec4(2.,1.5,1.1,.95),vec4(6.,.6,.05,.07),vec4(4.,.625,.9,.66));
#else
uniform sampler2D relief; uniform vec3 uFinish;
#endif
#ifdef FIELD
// The open snow of the streets: a crust carved by the wind, the ruts of cars,
// and loose powder that runs along the ground.
uniform sampler2D uField,uRuts; uniform vec3 uBlow; uniform vec2 uWind; uniform float uGust;
float grit(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}
#endif
#ifdef FAR
float chance(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}
#endif
${mainsGlsl}
float sheen(vec3 n,vec3 v,vec3 l,float p){return pow(max(0.,dot(n,normalize(v+l))),p)*(p+2.)*.125;}
void main(){
  vec3 g=normalize(vN);
  vec3 toEye=cameraPosition-vWorld;
  float d=length(toEye);
  vec3 v=toEye/max(d,.001);
  vec3 base=vTone*texture2D(map,vMap).rgb;
  vec3 c; float live=mains(vWorld);
  if(uGlow>.5) c=base*mix(.045,1.18,uGlow>1.5?live:max(live,vLamp.a));
  else {
    vec3 n=g; float rough,shine=.04,metal=0.;
    #ifdef PLAIN
      // An old phone: smooth surfaces, and the light that was baked into them.
      #ifdef BOX
        int kind=int(vFrom.w+.5);
        rough=made[kind].w; metal=kind==2?1.:0.; shine=kind==7?.1:.035;
      #else
        rough=.7; shine=uFinish.z;
        #ifdef FIELD
          // Drifts, ruts and prints in two looks at a picture.
          vec2 w=vWorld.xz; float flat_=smoothstep(.55,.85,g.y);
          vec2 mid=vec2(sign(w.x)*40.*step(20.,abs(w.x)),sign(w.y)*35.*step(17.5,abs(w.y))),u=w-mid;
          vec2 on=(1.-smoothstep(vec2(1.7),vec2(2.05),abs(u)))*flat_,sway=.22*sin(w.yx*.21+mid*.3);
          bool long_=on.x>=on.y; float most=max(on.x,on.y);
          vec4 a=texture2D(uField,w/2.4),r=texture2D(uRuts,(long_?vec2(u.x+sway.x,w.y):vec2(u.y+sway.y,w.x))/4.2+.5);
          vec2 cut=r.xy*2.-1.; if(!long_) cut=cut.yx;
          vec2 slope=(a.xy*2.-1.)*(1.-.4*most)+cut*most;
          n=normalize(g+vec3(slope.x,0.,slope.y)*flat_*smoothstep(26.,7.,d));
          float grey=dot(base,vec3(.3,.59,.11));
          base=mix(vec3(grey),base,.18)*1.1*mix(1.,a.a*mix(1.,r.a,most)*(1.-.24*smoothstep(.5,.24,r.b)*most),flat_);
        #endif
      #endif
    #elif defined(BOX)
      int kind=int(vFrom.w+.5);
      vec4 k=made[kind];
      vec3 a=abs(g),px=dFdx(vWorld),py=dFdy(vWorld);
      vec3 right=vec3(1.,0.,0.),up=vec3(0.,1.,0.);
      if(a.y>max(a.x,a.z)) up=vec3(0.,0.,1.); else if(a.x>a.z) right=vec3(0.,0.,1.);
      vec4 loom=textureGrad(relief,vec3(vec2(dot(vWorld,right),dot(vWorld,up))*k.y,k.x),vec2(dot(px,right),dot(px,up))*k.y,vec2(dot(py,right),dot(py,up))*k.y);
      vec2 t=(loom.xy*2.-1.)*k.z;
      n=normalize(g+t.x*right+t.y*up);
      rough=k.w+(loom.a-.7)*.4*k.z;
      metal=kind==2?1.:0.;
      // Rust where the sheet has let go, older paint where the new one has.
      float worn=smoothstep(.62,.86,loom.a);
      if(kind==2){base=mix(base,vec3(.17,.066,.026),worn*.62); metal=1.-worn*.8;}
      else if(kind==0) base*=1.-.38*worn;
      else if(kind==3) base*=.86+.22*loom.b*smoothstep(.98,.72,loom.a);
      #ifdef FAR
        // Facing slabs, as long as an eye can part them.
        if(kind==0||kind==3){vec2 q=vec2(dot(vWorld,right),vWorld.y)/vec2(.62,.31); q.x+=.5*mod(floor(q.y),2.);
          vec2 e=min(fract(q),1.-fract(q))*vec2(.62,.31); float seen=smoothstep(46.,18.,d)*step(a.y,.5);
          base*=mix(1.,(.84+.3*chance(floor(q)))*mix(.62,1.,smoothstep(.004,.022,min(e.x,e.y))),seen);}
      #endif
      shine=kind==4?.06:kind==7?.1:.035;
    #else
      vec4 loom=texture2D(relief,vMap);
      vec2 t=(loom.xy*2.-1.)*uFinish.x;
      vec3 e0=cross(dFdy(vWorld),g),e1=cross(g,dFdx(vWorld));
      vec2 s0=dFdx(vMap),s1=dFdy(vMap);
      vec3 right=e0*s0.x+e1*s1.x,up=e0*s0.y+e1*s1.y;
      float big=max(dot(right,right),dot(up,up));
      n=normalize(g*loom.z+(right*t.x+up*t.y)*(big>0.?inversesqrt(big):0.)*(gl_FrontFacing?1.:-1.));
      rough=loom.a+uFinish.y; shine=uFinish.z;
      #ifdef FIELD
        vec2 w=vWorld.xz; float flat_=smoothstep(.55,.85,g.y);
        vec4 a=texture2D(uField,w/2.4),b=texture2D(uField,w.yx/8.3+.37);
        // Which road is this, and how far from its middle?
        vec2 mid=vec2(sign(w.x)*40.*step(20.,abs(w.x)),sign(w.y)*35.*step(17.5,abs(w.y))),u=w-mid;
        vec2 on=(1.-smoothstep(vec2(1.7),vec2(2.05),abs(u)))*flat_;
        vec2 sway=.22*sin(w.yx*.21+mid*.3);
        vec4 r0=texture2D(uRuts,vec2(u.x+sway.x,w.y)/4.2+.5),r1=texture2D(uRuts,vec2(u.y+sway.y,w.x)/4.2+.5);
        float road_=max(on.x,on.y),near=smoothstep(30.,9.,d);
        vec2 s0_=(r0.xy*2.-1.)*on.x,s1_=(r1.yx*2.-1.)*on.y;
        vec2 slope=(a.xy*2.-1.)*(1.-.55*road_)*1.15+(b.yx*2.-1.)*.8+(s0_+s1_)*1.15;
        n=normalize(g+vec3(slope.x,0.,slope.y)*flat_*mix(.35,1.,near)+(n-g)*.35);
        float deep=max(smoothstep(.5,.24,r0.b)*on.x,smoothstep(.5,.24,r1.b)*on.y);
        // White again: the blue belongs to the night, not to the snow.
        float grey=dot(base,vec3(.3,.59,.11));
        base=mix(vec3(grey),base,.18)*1.12;
        base*=mix(1.,a.a*mix(1.,r0.a,on.x)*mix(1.,r1.a,on.y),flat_)*(1.-.24*deep);
        base*=mix(1.,.86+.3*b.b,flat_);
        rough=mix(rough,.42,deep*.7);
      #endif
    #endif
    rough=clamp(rough,.06,1.);
    float power=min(900.,2./(rough*rough*rough*rough+.0005));
    // The baked lamp already holds the light on the smooth surface.
    vec3 from=vFrom.xyz; float led=length(from); from/=max(led,.001);
    float turned=(.24+.76*max(0.,dot(n,from)))/(.24+.76*max(0.,dot(g,from)));
    vec3 lamp=vLamp.rgb*live;
    vec3 light=mix(uGround,uSky,n.y*.5+.5)*mix(.6,1.,vLamp.a)+uMoon*max(0.,dot(n,uMoonDir))*vLamp.a;
    light+=lamp*mix(1.,turned,min(1.,led*1.4));
    vec3 gleam=lamp*sheen(n,v,from,power)*led+uMoon*vLamp.a*sheen(n,v,uMoonDir,power)*.8;
    #if defined(LEAN)&&!defined(FAR)
    for(int i=0;i<2;i++){
      vec3 q=uFire[i].xyz-vWorld; float r=length(q),f=max(0.,1.-r/6.5);
      light+=vec3(1.,.36,.095)*uFire[i].w*f*f*2.9*(.35+.65*max(0.,dot(n,q/max(r,.01))));
    }
    #elif !defined(FAR)
    for(int i=0;i<4;i++){
      // A fire that is out, or too far away, costs nothing.
      if(uFire[i].w<=0.) continue;
      vec3 q=uFire[i].xyz-vWorld; float r=length(q);
      if(r>=6.5) continue;
      float f=max(0.,1.-r/6.5); q/=max(r,.01);
      vec3 hot=vec3(1.,.36,.095)*uFire[i].w*f*f*2.9;
      light+=hot*(.35+.65*max(0.,dot(n,q)));
      gleam+=hot*sheen(n,v,q,power)*.5;
    }
    #endif
    float facing=max(0.,dot(n,v)); vec3 torch=vec3(0.);
    if(uTorch>0.){
      float beam=smoothstep(.76,.99,dot(-v,uLook)); beam*=beam*(3.-2.*beam);
      torch=vec3(1.,.74,.44)*uTorch*beam*2.7/(1.+.035*d*d);
      light+=torch*(.25+.75*facing);
      gleam+=torch*pow(facing,power)*(power+2.)*.125*.6;
    }
    // Metal, lacquer and glass mirror the lit sky or the ceiling.
    vec3 back=reflect(-v,n);
    float edge=pow(1.-facing,5.),clear=smoothstep(.6,.12,rough);
    vec3 above=mix(uSky*1.3,lamp*1.3+uGround,step(vLamp.a,.5))+lamp*.35;
    vec3 seen=mix(uGround*.7+lamp*.18,above,smoothstep(-.12,.55,back.y));
    vec3 tint=mix(vec3(shine),base*1.15,metal);
    #if defined(BOX)&&!defined(PLAIN)
      if(kind==5) light=mix(vec3(dot(light,vec3(.3,.59,.11))),light,.72);
    #endif
    #if defined(FIELD)&&defined(PLAIN)
      light=mix(vec3(dot(light,vec3(.3,.59,.11))),light,.72);
    #elif defined(FIELD)&&defined(LEAN)
      vec2 dir=normalize(uWind),run=w-uBlow.xz*1.12;
      float snake=smoothstep(.3,.75,texture2D(uField,vec2(dot(run,dir)*.034,dot(w,vec2(-dir.y,dir.x))*.66)).b)*uGust*flat_*smoothstep(1.,4.,d);
      base=mix(base,vec3(.92),snake*.36); light*=1.+snake*.25;
      light=mix(vec3(dot(light,vec3(.3,.59,.11))),light,.72);
    #elif defined(FIELD)
      // Powder snakes over the crust, and single crystals catch a lamp.
      vec2 dir=normalize(uWind),run=w-uBlow.xz*1.12;
      vec2 q0=vec2(dot(run,dir)*.034,dot(w,vec2(-dir.y,dir.x))*.66);
      float snake=texture2D(uField,q0+vec2(0.,.05*sin(dot(run,dir)*.7))).b*texture2D(uField,q0*vec2(2.7,.41)+.21).b;
      snake=smoothstep(.07,.62,snake)*uGust*flat_*smoothstep(1.,4.,d);
      base=mix(base,vec3(.92),snake*.42); light*=1.+snake*.3;
      light=mix(vec3(dot(light,vec3(.3,.59,.11))),light,.72);
      if(d<9.&&flat_>0.){
        vec2 cell=floor(vWorld.xz*95.); float g0=grit(cell);
        float glint=step(.972,g0)*smoothstep(.86,1.,sin(g0*900.+dot(v.xz,vec2(23.,31.))*3.+v.y*17.)*.5+.5)*smoothstep(9.,2.,d)*flat_;
        gleam+=(lamp*2.2+torch*1.6+uMoon*vLamp.a*.9)*glint*9.;
      }
    #endif
    c=base*light*mix(1.,.38,metal);
    c+=gleam*tint+seen*(tint+(1.-tint)*edge*.75)*max(clear,.12*(1.-rough));
  }
  // Clear winter air: past the end of a street the haze thickens slowly.
  d=min(d,30.)+max(0.,d-30.)*.34;
  float f=1.-exp(-uDense*uDense*d*d);
  gl_FragColor=vec4(mix(c,uFog,f),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
