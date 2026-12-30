import * as T from 'three'
import { together } from './batch'
import { half, places, type Place, type PlaceId } from './world'

// Glass that behaves like glass. The shops and homes you can enter have real
// openings: from the street you look into the room, from the room you look out.
// Every closed house keeps a furnished room behind each window. Its depth is
// worked out per pixel from one path traced picture of the open room, so the
// sofa slides behind the curtain as you walk past. The street itself, held in
// a small cube around the player, lies over all of it as a reflection.

/** A window: centre of its outer face, where it looks, and its size. */
export type Glass = { x: number; y: number; z: number; yaw: number; w: number; h: number; lit: number; shop?: Place }
const cells = 4
const side = 256
/** Depth of the glass behind the outer face of a shop wall. */
export const inset = 0.11

const vertex = /* glsl */ `
attribute vec3 out_; attribute vec4 room,spot; attribute vec4 mood;
varying vec3 vWorld,vOut; varying vec4 vRoom,vSpot,vMood;
void main(){
  vec4 w=modelMatrix*vec4(position,1.);
  vWorld=w.xyz; vOut=out_; vRoom=room; vSpot=spot; vMood=mood;
  gl_Position=projectionMatrix*viewMatrix*w;
}`
// room: width, height, depth, picture. spot: place in the room, place in the window.
// mood: light behind it, curtain, how far a real room shows, tone of the cloth.
const fragment = /* glsl */ `
precision highp float;
uniform sampler2D rooms,curtains,frost; uniform samplerCube around; uniform vec3 uProbe;
uniform vec3 uFog; uniform float uDense,uPower,uDawn,uNear,uTorch; uniform vec4 uWave;
#ifdef SHOP
uniform sampler2D places;
#endif
varying vec3 vWorld,vOut; varying vec4 vRoom,vSpot,vMood;
// Walk a ray through the empty box of the room and read the picture where it lands.
vec2 walk(vec3 p,vec3 r){
  vec3 far=vec3(r.x>0.?vRoom.x*.5:-vRoom.x*.5,r.y>0.?vRoom.y:0.,vRoom.z);
  vec3 t=(far-p)/(r+vec3(equal(r,vec3(0.)))*1e-5);
  vec3 h=p+r*min(t.x,min(t.y,t.z));
  float s=2.*vRoom.z/(2.*vRoom.z+max(0.,h.z));
  return clamp(vec2(h.x/vRoom.x,h.y/vRoom.y-.5)*s+.5,.004,.996);
}
vec3 linear(vec3 c){return pow(c,vec3(2.2));}
float air(float d){d=min(d,30.)+max(0.,d-30.)*.34; return 1.-exp(-uDense*uDense*d*d);}
void main(){
  float live=uPower;
  if(uWave.w>.5){float e=smoothstep(-1.5,1.5,uWave.z-distance(vWorld.xz,uWave.xy)); live=uWave.w>1.5?e:1.-e;}
  vec3 eye=vWorld-cameraPosition; float dist=length(eye); eye/=dist;
  float face=-dot(eye,vOut);
  bool inner=face<0.;
  vec3 n=inner?-vOut:vOut;
  vec3 right=vec3(vOut.z,0.,-vOut.x);
  vec2 w=vSpot.zw;
  float key=floor(vMood.w*37.);
  // Old glass was drawn by hand. It is never quite flat.
  vec2 wave=vec2(sin(vWorld.y*7.+key)+sin(vWorld.y*3.1+(vWorld.x+vWorld.z)*2.3),sin((vWorld.x+vWorld.z)*5.7+key*1.7))*.006;
  vec3 bent=normalize(n+right*wave.x+vec3(0.,wave.y,0.));
  float facing=clamp(dot(-eye,bent),0.,1.);
  float gloss=.05+.95*pow(1.-facing,5.);
  gloss=1.-(1.-gloss)*(1.-gloss);
  vec3 r=reflect(eye,bent);
  // The cube was taken from one spot. Bend the ray to where the street really is.
  vec3 q=vWorld-uProbe,wall=(sign(r)*vec3(11.,9.,11.)-q)/(r+1e-5);
  vec3 street=textureCube(around,q+r*max(1.,min(wall.x,min(wall.y,wall.z)))).rgb;
  float shine=mix(1.,3.2,smoothstep(.0,.25,.3-dot(street,vec3(.33))));
  // Frost creeps in from the corners.
  vec2 e=1.-abs(w*2.-1.);
  float ice=texture2D(frost,vec2(vWorld.x+vWorld.z,vWorld.y)*.9).g;
  float rime=smoothstep(.2,.0,min(e.x*1.6,e.y)+.22*ice+.03*sin(key+w.x*9.))*.75;
  vec3 cold=vec3(.30,.41,.56)*(.22+.8*uDawn)*(.5+ice);
#ifdef SHOP
  vec3 dir=vec3(dot(eye,right),eye.y,-dot(eye,vOut));
  if(inner){
    // From the warm side the room itself hangs in the dark glass.
    vec3 m=vec3(dir.x,dir.y,-dir.z);
    vec2 at=(vec2(mod(vRoom.w,4.),floor(vRoom.w/4.))+walk(vec3(vSpot.xy,.05),m))/4.;
    vec3 self=texture2D(places,at).rgb*(.12+.88*live);
    float a=max(gloss*.85,rime*.8);
    gl_FragColor=vec4(self*gloss*.62+cold*rime*(.6+.6*live),a);
  } else {
    vec2 at=(vec2(mod(vRoom.w,4.),floor(vRoom.w/4.))+walk(vec3(vSpot.xy,.12),dir))/4.;
    vec3 room=texture2D(places,at).rgb*(.05+.95*live);
    float gone=smoothstep(uNear-3.5,uNear-.5,dist);
    // Dust and breath on the pane hold a little of the light from inside.
    vec3 c=mix(room*gone+vec3(.05,.032,.016)*live,cold*(1.+live*1.6),rime);
    float a=mix(gone,1.,rime*.85);
    float haze=air(dist);
    gl_FragColor=vec4(mix(c*(1.-gloss)+street*gloss*shine,uFog*max(a,gloss),haze),max(a,gloss));
  }
#else
  if(inner)discard;
  vec3 dir=vec3(dot(eye,right),eye.y,-dot(eye,vOut));
  dir.z=max(dir.z,.02);
  // Behind the pane: the reveal of the wall, a curtain, and then the room.
  vec3 p=vec3(vSpot.xy,0.);
  vec2 hang=w+dir.xy/dir.z*.13/vec2(1.1,1.35);
  vec3 lamp=vMood.x*vec3(1.,.93,.84)*live;
  vec3 dim=vec3(.045,.065,.1)*(1.+7.*uDawn);
  vec2 cell=vec2(mod(vRoom.w,2.),floor(vRoom.w/2.));
  vec3 room=linear(texture2D(rooms,(cell+walk(p,dir))/2.).rgb);
  vec3 c=room*(lamp*2.3+dim);
  vec4 cloth=texture2D(curtains,vec2((vMood.y+clamp(hang.x,.004,.996))/4.,clamp(hang.y,.004,.996)));
  vec3 dye=mix(vec3(1.),.5+.5*cos(6.283*(vMood.w+vec3(0.,.1,.24))),.42*step(vMood.y,.5)+.3*step(1.5,vMood.y)*step(vMood.y,2.5));
  c=mix(c,linear(cloth.rgb)*dye*(lamp*1.3+dim*1.6),cloth.a);
  vec2 over=max(abs(hang-.5)-.5,0.);
  c=mix(c,vec3(.55,.42,.32)*(lamp*.5+dim),step(.0001,over.x+over.y));
  c=mix(c,cold*(1.+vMood.x*live*2.2),rime);
  c=c*(1.-gloss)+street*gloss*shine;
  gl_FragColor=vec4(mix(c,uFog,air(dist)),1.);
#endif
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

export function createPanes(scene: T.Scene, list: Glass[], shared: Record<string, { value: unknown }>, frost: T.Texture, dawn: { value: number }) {
  const load = (name: string) => {
    const t = new T.TextureLoader().load(import.meta.env.BASE_URL + 'surfaces/' + name + '.webp')
    t.anisotropy = 4
    return t
  }
  const cubes = [0, 1].map(() => new T.WebGLCubeRenderTarget(128, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }))
  const atlas = new T.WebGLRenderTarget(cells * side, cells * side, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter })
  const uniforms = {
    ...shared,
    rooms: { value: load('rooms') },
    curtains: { value: load('curtains') },
    places: { value: atlas.texture },
    frost: { value: frost },
    around: { value: cubes[0].texture as T.Texture },
    uProbe: { value: new T.Vector3(0, 1.6, 0) },
    uDawn: dawn,
    uNear: { value: 18 },
  }
  const closed = new T.ShaderMaterial({ uniforms, vertexShader: vertex, fragmentShader: fragment })
  const shop = new T.ShaderMaterial({
    uniforms, defines: { SHOP: 1 }, vertexShader: vertex, fragmentShader: fragment, side: T.DoubleSide, transparent: true, depthWrite: false,
    blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
  })
  // Yards have no windows. The rest just fill the sixteen cells.
  const ids = (Object.keys(places) as PlaceId[]).filter((id) => !places[id].yard)
  const plots = new Map<string, Glass[]>()
  for (const g of list) {
    const k = g.shop ? 'shop' : Math.floor((g.x + 66) / 22) + ':' + Math.floor((g.z + 55) / 22)
    plots.set(k, [...(plots.get(k) ?? []), g])
  }
  const meshes: T.Mesh[] = [],
    shut: [string, T.BufferGeometry][] = []
  for (const [k, group] of plots) {
    const data: Record<string, number[]> = { position: [], out_: [], room: [], spot: [], mood: [] }
    const index: number[] = []
    for (const g of group) {
      const nx = Math.sin(g.yaw),
        nz = Math.cos(g.yaw)
      const first = data.position.length / 3
      const dice = Math.abs(Math.sin(g.x * 12.9898 + g.y * 41.3 + g.z * 78.233) * 43758.5453)
      const one = dice % 1,
        two = (dice * 7.13) % 1
      for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
        const u = (a - 0.5) * g.w,
          v = (b - 0.5) * g.h
        const x = g.x + u * nz,
          z = g.z - u * nx
        data.position.push(x, g.y + v, z)
        data.out_.push(nx, 0, nz)
        const p = g.shop
        if (p) {
          const across = p.side === 'n' || p.side === 's'
          data.room.push(across ? p.w : p.d, 3.3, across ? p.d : p.w, ids.indexOf(p.id))
          data.spot.push((x - p.x) * nz - (z - p.z) * nx, g.y + v, a, b)
          data.mood.push(1, 0, 1, one)
        } else {
          data.room.push(3.6, 2.7, 3.4, Math.floor(one * 4))
          data.spot.push((two - 0.5) * 0.9 + u, 0.86 + b * 1.35, a, b)
          data.mood.push(g.lit, Math.floor(two * 4), 0, (one * 3.7) % 1)
        }
      }
      index.push(first, first + 1, first + 2, first, first + 2, first + 3)
    }
    const geo = new T.BufferGeometry()
    for (const [name, a] of Object.entries(data)) geo.setAttribute(name, new T.Float32BufferAttribute(a, name === 'position' || name === 'out_' ? 3 : 4))
    geo.setIndex(index)
    if (k !== 'shop') {
      shut.push(['panes:' + k, geo])
      continue
    }
    const mesh = new T.Mesh(geo, shop)
    mesh.name = 'panes:shop'
    mesh.matrixAutoUpdate = false
    mesh.renderOrder = 4
    scene.add(mesh)
    meshes.push(mesh)
  }
  meshes.push(together(scene, 'panes:', closed, shut).mesh)

  // One look around the player, a side at a time, so no frame has to pay for all six.
  const eyes = new T.CubeCamera(0.3, 60, cubes[1])
  scene.add(eyes)
  const spot = new T.Vector3(1e4, 0, 0)
  let step = -1,
    active = 0
  function look(renderer: T.WebGLRenderer, hide: () => () => void, all: boolean) {
    const target = cubes[1 - active]
    if (eyes.coordinateSystem !== renderer.coordinateSystem) {
      eyes.coordinateSystem = renderer.coordinateSystem
      eyes.updateCoordinateSystem()
    }
    const was = renderer.getRenderTarget(),
      tone = renderer.toneMapping,
      show = hide(),
      shadows = renderer.shadowMap.autoUpdate
    for (const m of meshes) m.visible = false
    renderer.toneMapping = T.NoToneMapping
    renderer.shadowMap.autoUpdate = false
    do {
      target.texture.generateMipmaps = step === 5
      renderer.setRenderTarget(target, step)
      renderer.render(scene, eyes.children[step] as T.PerspectiveCamera)
      step++
    } while (all && step < 6)
    renderer.setRenderTarget(was)
    renderer.toneMapping = tone
    renderer.shadowMap.autoUpdate = shadows
    for (const m of meshes) m.visible = true
    show()
    if (step < 6) return
    step = -1
    active = 1 - active
    uniforms.around.value = target.texture
    uniforms.uProbe.value.copy(eyes.position)
  }
  return {
    /** The pictures of the rooms behind the shop windows, taken once. */
    portray(renderer: T.WebGLRenderer, only: (p: Place) => () => void) {
      const was = renderer.getRenderTarget(),
        tone = renderer.toneMapping
      renderer.toneMapping = T.NoToneMapping
      const cam = new T.PerspectiveCamera()
      cam.matrixAutoUpdate = true
      atlas.texture.generateMipmaps = false
      const used = ids.filter((id) => list.some((g) => g.shop?.id === id))
      used.forEach((id, k) => {
        const p = places[id],
          i = ids.indexOf(id)
        const { yaw } = list.find((g) => g.shop?.id === id)!
        const across = p.side === 'n' || p.side === 's'
        const w = across ? p.w : p.d,
          d = across ? p.d : p.w
        cam.position.set(p.x + Math.sin(yaw) * 2.5 * d, 1.65, p.z + Math.cos(yaw) * 2.5 * d)
        cam.rotation.set(0, yaw, 0)
        cam.updateMatrixWorld()
        // The near plane cuts the street and the wall away.
        const n = 2 * d + 0.4,
          f = n / (2 * d)
        cam.projectionMatrix.makePerspective((-w / 2) * f, (w / 2) * f, 1.65 * f, -1.65 * f, n, 4 * d)
        cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
        const show = only(p)
        for (const m of meshes) m.visible = false
        atlas.viewport.set((i % cells) * side, Math.floor(i / cells) * side, side, side)
        atlas.scissor.copy(atlas.viewport)
        atlas.scissorTest = true
        atlas.texture.generateMipmaps = k === used.length - 1
        renderer.setRenderTarget(atlas)
        renderer.render(scene, cam)
        show()
      })
      for (const m of meshes) m.visible = true
      renderer.setRenderTarget(was)
      renderer.toneMapping = tone
    },
    draw(renderer: T.WebGLRenderer, cam: T.Vector3, now: number, fresh: boolean, hide: () => () => void) {
      uniforms.uNear.value = [5, 13, 18][now]
      if (Math.abs(cam.x) > half.x + 14 || cam.y > 9) return
      const far = Math.hypot(cam.x - spot.x, cam.z - spot.z)
      if (step < 0 && far > ([17, 11, 6][now])) {
        step = 0
        spot.copy(cam)
        eyes.position.set(cam.x, Math.max(1.5, Math.min(2.4, cam.y)), cam.z)
        eyes.updateMatrixWorld(true)
      }
      if (step >= 0) look(renderer, hide, fresh || far > 25)
    },
    /** The light of the street has changed, so its reflection must too. */
    stale() {
      spot.x = 1e4
    },
    near: () => uniforms.uNear.value,
    around: uniforms.around,
    probe: uniforms.uProbe,
  }
}
