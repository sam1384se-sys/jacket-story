import * as T from 'three'
import { mainsGlsl } from './relief'

// What a lamp does to air that is full of snow: a hot core, a wide halo, a thin
// flare across the lens, and a cone of light below the shade.
export type Beacon = { x: number; y: number; z: number; hue: number; power: number; flare: number }
export type Beam = { matrix: T.Matrix4; hue: number; power: number }

export function createGleam(scene: T.Scene, shared: Record<string, { value: unknown }>, beacons: Beacon[], beams: Beam[]) {
  const haze = { value: 1 }
  // The room the eye is in: no lamp of the street reaches through its walls.
  const roof = { value: new T.Vector4(0, 0, -9, -9) }
  const uniforms = { ...shared, haze, uRoof: roof }
  const geo = new T.InstancedBufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  geo.setIndex([0, 1, 2, 0, 2, 3])
  const at: number[] = [],
    hue: number[] = [],
    c = new T.Color()
  for (const kind of [0, 1])
    for (const b of beacons) {
      if (kind && !b.flare) continue
      at.push(b.x, b.y, b.z, kind)
      c.setHex(b.hue)
      hue.push(c.r, c.g, c.b, kind ? b.flare : b.power)
    }
  geo.setAttribute('at', new T.InstancedBufferAttribute(Float32Array.from(at), 4))
  geo.setAttribute('hue', new T.InstancedBufferAttribute(Float32Array.from(hue), 4))
  geo.instanceCount = at.length / 4
  const common = { transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms }
  const halo = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      ...common,
      vertexShader: /* glsl */ `attribute vec4 at,hue; uniform float haze,uPower,uTime; uniform vec4 uWave,uRoof; varying vec2 q; varying vec4 tone; varying float kind; varying vec3 bit;
      ${mainsGlsl}
      void main(){
        q=position.xy; kind=at.w; vec4 v=viewMatrix*vec4(at.xyz,1.); float d=length(v.xyz);
        float on=mains(at.xyz)*smoothstep(64.,34.,d)*hue.w;
        // Closer than its post, so that the arm of the lamp does not cut it.
        v.xyz*=1.-min(.42,d*.3)/max(d,.01);
        vec2 r=kind>.5?vec2(min(d*.5,7.)*(.7+.3*haze),.05+d*.0085):vec2(1.25+d*.035)*(.75+.35*haze);
        v.xy+=position.xy*r; bit=vec3(position.xy*r,at.x*3.1+at.z);
        tone=vec4(hue.rgb,on*(kind>.5?smoothstep(2.5,7.,d)*.55:mix(.45,1.,smoothstep(1.,5.,d))));
        gl_Position=vec4(2.,2.,2.,1.);
        bool outside=uRoof.z<0.||any(greaterThan(abs(at.xz-uRoof.xy),uRoof.zw+1.4));
        if(tone.a>.003&&outside){
          gl_Position=projectionMatrix*v;
          // The glow is a ball of lit air, not a sheet: the wall behind the lamp must not cut it.
          vec4 fore=projectionMatrix*vec4(0.,0.,min(v.z+(uRoof.z>0.?0.:r.y*(kind>.5?4.:2.6)),-.12),1.);
          gl_Position.z=fore.z/fore.w*gl_Position.w;
        }
      }`,
      fragmentShader: /* glsl */ `uniform float haze,uTime; uniform vec2 uWind; varying vec2 q; varying vec4 tone; varying float kind; varying vec3 bit;
      float spot(vec2 p){ vec2 c=floor(p),f=fract(p); float h=fract(sin(dot(c,vec2(12.99,78.23)))*43758.5);
        return step(.55,h)*smoothstep(.16,.02,length((f-.2-.6*vec2(h,fract(h*91.7)))*vec2(1.,.55))); }
      void main(){
        float a; vec3 c=tone.rgb;
        if(kind>.5){
          float x=abs(q.x),y=abs(q.y),e=pow(1.-x,2.6);
          a=e*(exp(-y*y*26.)*.75+exp(-y*y*3.6)*.2*(1.-y));
          // Two coatings on the glass: one flare is warm, the other cold.
          c=mix(c,vec3(1.,.95,.9),exp(-x*9.)*.7)*mix(vec3(1.),vec3(.72,.92,1.25),x*step(0.,q.x)*.6);
        } else {
          float r=length(q); if(r>1.) discard;
          float edge=1.-r; edge*=edge;
          a=exp(-r*r*150.)*1.5+edge*(.2/(1.+r*r*26.)*1.6+.07*haze);
          c=mix(c,vec3(1.,.97,.92),exp(-r*r*120.)*.85);
          // Flakes that are too far off to be drawn still show before a lamp.
          vec2 p=bit.xy+vec2(-uTime*.9,uTime*1.9)*haze+bit.z;
          a+=(spot(p*6.)+.8*spot(p*9.3+4.7))*edge*.42*haze;
        }
        gl_FragColor=vec4(c*a*tone.a,1.);
        #include <colorspace_fragment>
      }`,
    }),
  )
  halo.frustumCulled = false
  halo.renderOrder = 5
  scene.add(halo)

  const cone = new T.CylinderGeometry(0.1, 1, 1, 22, 1, true)
  cone.translate(0, -0.5, 0)
  cone.setAttribute('hue', new T.InstancedBufferAttribute(Float32Array.from(beams.flatMap((b) => [...c.setHex(b.hue).toArray(), b.power])), 4))
  const shafts = new T.InstancedMesh(
    cone,
    new T.ShaderMaterial({
      ...common,
      side: T.DoubleSide,
      vertexShader: /* glsl */ `attribute vec4 hue; uniform float uPower,uTime; uniform vec4 uWave; varying vec3 vN,vWorld; varying vec4 tone; varying float down;
      ${mainsGlsl}
      void main(){
        vec4 w=instanceMatrix*vec4(position,1.); vWorld=w.xyz; down=-position.y;
        mat3 m=mat3(instanceMatrix); vec3 s=vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2])); vN=normalize(m*(normal/s));
        vec3 foot=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
        tone=vec4(hue.rgb,hue.w*mains(foot)*smoothstep(46.,24.,distance(cameraPosition,foot)));
        gl_Position=projectionMatrix*viewMatrix*w;
      }`,
      fragmentShader: /* glsl */ `uniform float haze,uTime; uniform vec4 uRoof; varying vec3 vN,vWorld; varying vec4 tone; varying float down;
      void main(){
        if(all(lessThan(abs(vWorld.xz-uRoof.xy),uRoof.zw))) discard;
        vec3 v=cameraPosition-vWorld; float d=length(v);
        float a=abs(dot(normalize(vN),v/d)); a=a*a*(3.-2.*a);
        a*=pow(1.-down,1.35)*(1.-exp(-down*14.))*smoothstep(.2,2.4,d)*.24*(.55+.45*haze);
        gl_FragColor=vec4(tone.rgb*tone.a*a,1.);
        #include <colorspace_fragment>
      }`,
    }),
    beams.length,
  )
  beams.forEach((b, i) => shafts.setMatrixAt(i, b.matrix))
  shafts.frustumCulled = false
  shafts.renderOrder = 2
  scene.add(shafts)
  return {
    draw(thick: number, dawn: number, high: boolean, under: T.Vector4 | null) {
      if (under) roof.value.copy(under)
      else roof.value.set(0, 0, -9, -9)
      haze.value = thick * (1 - 0.85 * dawn)
      halo.visible = dawn < 0.97
      shafts.visible = high && dawn < 0.6
    },
  }
}
