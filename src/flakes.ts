import * as T from 'three'

// Snow in the wind. Every flake is a small ribbon: as long as the way it goes
// while the shutter is open, seen from a camera that moves as well. It takes
// the light of the lamps around it, most of all when it hangs before one.
export const nearby = 6
/** The lamps that light the snow: place and reach, and their colour. */
export type Lights = { at: { value: T.Vector4[] }; hue: { value: T.Color[] } }
export const lights = (): Lights => ({ at: { value: Array.from({ length: nearby }, () => new T.Vector4()) }, hue: { value: Array.from({ length: nearby }, () => new T.Color(0)) } })

const lit = /* glsl */ `
uniform vec4 lampAt[${nearby}]; uniform vec3 lampHue[${nearby}]; uniform vec3 air,eye,look; uniform float torch;
vec3 shine(vec3 p){
  vec3 c=air,away=normalize(p-eye);
  for(int i=0;i<${nearby};i++){
    vec3 q=lampAt[i].xyz-p; float d=max(length(q),.05),f=max(0.,1.-d/max(lampAt[i].w,.01));
    float g=max(0.,dot(away,q/d)); g*=g; g*=g;
    c+=lampHue[i]*f*f*(.75+2.6*g);
  }
  float r=distance(p,eye),b=smoothstep(.8,.99,dot(away,look));
  return c+vec3(1.,.8,.55)*torch*b*1.6/(1.+.05*r*r);
}`

type Options = { count: number; span: T.Vector3; lamps: Lights; clock: { value: number }; air: T.Color; puffs?: number }
export type Weather = { eye: T.Vector3; mid?: T.Vector3; height: number; ratio: number; storm: number; dt: number; roof?: { x: number; z: number; w: number; d: number } | null; look?: T.Vector3; torch?: number; calm?: number }
/** What a scene without a wind of its own hands over once a frame. */
export type Eye = { eye: T.Vector3; height: number; ratio: number }

let sheet: T.Texture | null = null
export function gusts() {
  if (sheet) return sheet
  sheet = new T.TextureLoader().load(import.meta.env.BASE_URL + 'surfaces/storm-puff.webp')
  return sheet
}

export function createFlakes(scene: T.Scene, { count, span, lamps, clock, air, puffs = 0 }: Options) {
  let seed = 7129
  const rnd = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const wind = new T.Vector3(1, -1, 0.4),
    blow = new T.Vector3(),
    pan = new T.Vector3(),
    last = new T.Vector3(NaN, 0, 0)
  const uniforms = {
    lampAt: lamps.at,
    lampHue: lamps.hue,
    air: { value: air },
    clock,
    eye: { value: new T.Vector3() },
    mid: { value: new T.Vector3() },
    look: { value: new T.Vector3(0, 0, -1) },
    torch: { value: 0 },
    span: { value: span },
    blow: { value: blow },
    wind: { value: wind },
    pan: { value: pan },
    roof: { value: new T.Vector4() },
    size: { value: new T.Vector2(1280, 720) },
    fine: { value: 1 },
    rim: { value: 1 },
    thick: { value: 1 },
    sheet: { value: null as T.Texture | null },
  }
  const quad = (n: number, corners: number[]) => {
    const geo = new T.InstancedBufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(corners, 3))
    geo.setIndex([0, 1, 2, 0, 2, 3])
    geo.setAttribute('seat', new T.InstancedBufferAttribute(Float32Array.from({ length: n * 3 }, rnd), 3))
    geo.instanceCount = n
    return geo
  }
  const make = (geo: T.BufferGeometry, vertexShader: string, fragmentShader: string) => {
    const mesh = new T.Mesh(geo, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms, vertexShader: lit + vertexShader, fragmentShader }))
    mesh.frustumCulled = false
    mesh.renderOrder = 3
    scene.add(mesh)
    return mesh
  }
  const flakes = make(
    quad(count, [-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]),
    /* glsl */ `
    attribute vec3 seat; uniform vec3 span,blow,wind,pan,mid; uniform vec4 roof; uniform vec2 size; uniform float clock,fine,thick,rim;
    varying vec4 tone; varying vec3 at;
    void main(){
      gl_Position=vec4(2.,2.,2.,1.); tone=vec4(0.); at=vec3(0.);
      float s=fract(seat.x*3.2+seat.y*5.1+seat.z*7.7),q=fract(s*17.31);
      // Paces are tenths, so the wind can start over without a jump.
      float pace=.7+.1*floor(s*7.);
      float a=clock*(.6+q)+s*40.,b=clock*(.7+.6*q)+s*31.;
      vec3 p=seat*span+blow*pace+vec3(.3*sin(a),.12*sin(b*1.7),.3*cos(b));
      p=mod(p-mid+.5*span,span)-.5*span+mid;
      // Snow falls behind the window, never in the room.
      if(p.y<-.05||all(lessThan(abs(p.xz-roof.xy),roof.zw))) return;
      vec3 way=wind*pace+vec3(.3*cos(a)*(.6+q),0.,-.3*sin(b)*(.7+.6*q))-pan;
      vec4 A=projectionMatrix*viewMatrix*vec4(p,1.),B=projectionMatrix*viewMatrix*vec4(p-way*.052,1.);
      if(A.w<.22||B.w<.22) return;
      vec2 u=A.xy/A.w*size*.5,v=B.xy/B.w*size*.5,d=v-u;
      float l=length(d),most=size.y*.16; vec2 dir=l>.01?d/l:vec2(0.,1.); l=min(l,most);
      // A few big wet ones pass the lens out of focus.
      float grain=(.0056+.009*q*q)*(s>.95?1.9:1.);
      float r=grain*projectionMatrix[1][1]*size.y*.5/A.w,R=max(r,.7*fine);
      float blur=smoothstep(1.7,.5,A.w); R*=1.+blur*.9;
      vec2 c=mix(u,u+dir*l,position.y)+dir*R*(position.y*2.-1.)+vec2(-dir.y,dir.x)*R*position.x;
      gl_Position=vec4(c/(size*.5)*A.w,A.z,A.w);
      at=vec3(position.x,mix(-1.,l/R+1.,position.y),l/R);
      float far=rim*length(p.xz-mid.xz)/(.5*min(span.x,span.z));
      tone=vec4(shine(p),min(1.,r/R*1.3+.18)*(1.-.62*blur)*(2.4/(2.4+.13*l/R))*smoothstep(1.,.7,far)*smoothstep(.24,.7,A.w)*(.5+.5*q)*thick);
    }`,
    /* glsl */ `varying vec4 tone; varying vec3 at;
    void main(){
      float d=length(vec2(at.x,at.y-clamp(at.y,0.,at.z)));
      // The head of a streak is sharper than its tail.
      float a=tone.a*smoothstep(1.,.25,d)*mix(1.,.45,clamp(at.y/max(at.z,.01),0.,1.)*step(1.,at.z));
      if(a<.004) discard;
      gl_FragColor=vec4(tone.rgb,a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  )
  let powder: T.Mesh | null = null
  if (puffs) {
    uniforms.sheet.value = gusts()
    // Powder that a gust tears off the ground and the roofs.
    powder = make(
      quad(puffs, [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]),
      /* glsl */ `
      attribute vec3 seat; uniform vec3 blow,wind,mid; uniform vec4 roof; uniform float clock,thick;
      varying vec4 tone; varying vec2 at; varying float up;
      void main(){
        gl_Position=vec4(2.,2.,2.,1.); tone=vec4(0.); at=vec2(0.); up=0.;
        float s=fract(seat.x*13.7+seat.z*5.3),q=fract(s*9.1),wide=26.;
        float pace=.8+.1*floor(s*5.);
        vec2 w=(seat.xz*wide+blow.xz*pace);
        w=mod(w-mid.xz+.5*wide,wide)-.5*wide+mid.xz;
        float beat=clock*(.35+.3*q)+s*20.,k=max(0.,sin(beat)); k*=k;
        if(k<.01||all(lessThan(abs(w-roof.xy),roof.zw+.6))) return;
        float r=.7+1.5*q;
        vec3 p=vec3(w.x,r*.32+.9*s*s+.25*sin(beat*1.7),w.y);
        vec4 v=viewMatrix*vec4(p,1.);
        // Long side along the wind, as the camera sees it.
        vec2 d=(viewMatrix*vec4(wind.x,0.,wind.z,0.)).xy; d=length(d)>.3?normalize(d):vec2(1.,0.);
        vec2 c=position.xy*vec2(r*1.5,r*.62*(1.+.3*k));
        c=vec2(d.x*c.x-d.y*c.y,d.y*c.x+d.x*c.y);
        v.xy+=c; gl_Position=projectionMatrix*v; up=(inverse(viewMatrix)*v).y;
        at=(position.xy*.5+.5+vec2(floor(q*2.),floor(fract(q*7.)*2.)))*.5;
        float far=length(w-mid.xz);
        tone=vec4(shine(p+vec3(0.,.4,0.))*.9,k*.85*thick*smoothstep(13.,8.,far)*smoothstep(1.1,2.6,-v.z));
      }`,
      /* glsl */ `uniform sampler2D sheet; varying vec4 tone; varying vec2 at; varying float up;
      void main(){
        vec4 t=texture2D(sheet,at); float a=t.a*tone.a*smoothstep(-.06,.4,up);
        if(a<.004) discard;
        gl_FragColor=vec4(tone.rgb*(.35+.75*t.r),a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    )
    powder.renderOrder = 4
  }
  const step = new T.Vector3()
  return {
    wind,
    blow,
    /** A mirror has no snow in it. */
    hide() {
      flakes.visible = false
      if (powder) powder.visible = false
    },
    draw(share: number, w: Weather) {
      flakes.visible = share > 0
      if (powder) powder.visible = share > 0.5
      ;(flakes.geometry as T.InstancedBufferGeometry).instanceCount = Math.round(count * share)
      // The wind breathes. In a storm it leans on everything.
      const t = clock.value,
        gust = 0.5 + 0.32 * Math.sin(t * 0.37) + 0.18 * Math.sin(t * 1.13 + 2),
        push = T.MathUtils.lerp(1.6 + 2.6 * gust, 5.4 + 4.6 * gust, w.storm) * (w.calm ?? 1),
        aim = 0.42 + 0.25 * Math.sin(t * 0.11)
      wind.set(push * Math.cos(aim), -1.45 - 0.5 * gust - 1.3 * w.storm, push * Math.sin(aim))
      blow.addScaledVector(wind, w.dt)
      for (const k of ['x', 'y', 'z'] as const) blow[k] %= (k === 'y' ? span.y : span[k] * 26) * 10
      if (Number.isFinite(last.x) && w.dt > 0) {
        step.subVectors(w.eye, last).divideScalar(w.dt)
        // A cut to another shot is no movement.
        if (step.lengthSq() > 900) step.setScalar(0)
        pan.lerp(step, 1 - Math.exp(-w.dt * 14))
      }
      last.copy(w.eye)
      uniforms.eye.value.copy(w.eye)
      uniforms.mid.value.copy(w.mid ?? w.eye)
      uniforms.rim.value = w.mid ? 0 : 1
      if (w.look) uniforms.look.value.copy(w.look)
      uniforms.torch.value = w.torch ?? 0
      uniforms.size.value.set(w.height * w.ratio, w.height)
      uniforms.fine.value = Math.max(1, w.height / 720)
      uniforms.thick.value = 1
      if (w.roof) uniforms.roof.value.set(w.roof.x, w.roof.z, w.roof.w / 2, w.roof.d / 2)
      else uniforms.roof.value.setScalar(0)
    },
  }
}
