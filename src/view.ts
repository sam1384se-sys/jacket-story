import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { dressSurfaces } from './surfaces'
import { atmosphere } from './atmosphere'
import * as T from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { group, contact, glow, pi, bake, textures, box, brass, ring } from './kit'
import { house } from './house'
import { hearth, keyModel, winterCoat, teaGlass } from './hearth'
import { makeAlley } from './alley'
import { winter } from './winter'
import { createPrints } from './prints'
import { createSelf } from './self'
import { cast } from './story/cast'
import { createInspector } from './inspector'
import { level, ps4 } from './level'
import { Game, leaving, items, clamp, type Item } from './sim'

export async function createView(canvas: HTMLCanvasElement, initialHigh: boolean) {
  const renderer = new T.WebGLRenderer({
    canvas,
    // Smooth edges need four times the memory.
    antialias: !level.plain,
    powerPreference: 'high-performance',
  })
  // The film curve of before, with deeper blacks, cold shadows and warm lights.
  T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace(
    /vec3 CustomToneMapping\([^}]*\}/,
    `vec3 CustomToneMapping(vec3 color){
      vec3 c=ACESFilmicToneMapping(color); float l=dot(c,vec3(.2126,.7152,.0722));
      c=mix(c,c*c*(3.-2.*c),.3);
      c*=mix(vec3(.95,1.,1.07),vec3(1.045,1.,.94),smoothstep(.02,.55,l));
      return clamp(mix(vec3(l),c,.95),0.,1.);
    }`,
  )
  renderer.toneMapping = T.CustomToneMapping
  renderer.toneMappingExposure = 1.05
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(65, 1, 0.038, 69)
  scene.add(camera)
  const env = new RoomEnvironment(),
    pmrem = new T.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(env, 0.04).texture
  scene.environmentIntensity = 0.094
  pmrem.dispose()
  env.dispose()
  scene.fog = new T.FogExp2(0x1a324e, 0.049)
  const [m, actor, metal, vigil] = await Promise.all([
    textures().then(async (m) => {
      await dressSurfaces(m)
      return m
    }),
    createInspector(),
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(import.meta.env.BASE_URL + 'metalwork.glb'),
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(import.meta.env.BASE_URL + 'vigil.glb'),
  ])
  const alley = makeAlley(m, vigil.scene, scene.environment)
  metal.scene.traverse((obj) => {
    if (!(obj instanceof T.Mesh)) return
    const mat = obj.material
    if (mat.name.includes('Pressed glass')) {
      mat.transparent = true
      mat.depthWrite = false
      mat.opacity = 0.33
    }
    obj.receiveShadow = true
    obj.castShadow = !mat.transparent
  })
  scene.add(metal.scene)
  const doorViews = house(scene, m),
    heat = hearth(scene),
    snow = winter(scene, m),
    dust = atmosphere(scene)
  scene.add(actor.root)
  actor.root.traverse((node) => (node.castShadow = false))
  const shadow = contact(scene, 0, 0, 1.52, 1.16, 0.025)
  const hemi = new T.HemisphereLight(0x87a5d9, 0x9a6963, 0.32)
  scene.add(hemi)
  const sun = new T.DirectionalLight(0x83baff, 1.66)
  sun.position.set(-4.3, 4.7, -8)
  sun.target.position.set(0.1, 0.04, 0.57)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.autoUpdate = false
  sun.shadow.needsUpdate = true
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 7, bottom: -7, near: 0.1, far: 23 })
  sun.shadow.normalBias = 0.023
  sun.shadow.bias = -0.00015
  sun.shadow.radius = 2
  renderer.shadowMap.type = T.PCFShadowMap
  scene.add(sun, sun.target)
  function point(color: number, intensity: number, d: number, x: number, y: number, z: number) {
    const light = new T.PointLight(color, intensity, d, 1.8)
    light.position.set(x, y, z)
    scene.add(light)
    return light
  }
  point(0x5bafff, 9.7, 7.8, -0.81, 2, -3.251)
  const lamp = point(0xffad59, 4.5, 6.6, 2.14, 1.64, 0.18)
  point(0xffa660, 4.28, 5.32, -1.92, 1.6, 3.083)
  point(0xffbf80, 4.16, 6.3, 7.78, 2.17, -2.189)
  point(0x76adff, 4.52, 6.4, 8.82, 2.426, 2.184)
  const front = point(0xffcd94, 1.61, 3, 0, 0, 0)
  const collect = new Map<Item, T.Group>()
  for (const k of ['coat', 'coat2', 'tea', 'cup'] as const) {
    const a = items[k],
      tea = k === 'cup' || k === 'tea'
    const g = group(scene, a.x, tea ? (k === 'tea' ? 0.563 : 0.94) : k === 'coat' ? 0.964 : 0.83, a.z)
    if (tea) {
      teaGlass(g)
      if (k === 'cup') g.position.x = 9.394
    } else {
      winterCoat(g)
      if (k === 'coat') {
        g.position.set(0.03, 1.11, 3.643)
        g.rotation.y = pi
      } else {
        g.position.set(8.63, 0.913, 2.46)
        g.rotation.set(-pi / 2, -0.18, 0, 'YXZ')
      }
    }
    bake(g)
    if (!tea) glow(g, 0, 0.32, 0, 1.482, 0xffbd36, 0.155)
    collect.set(k, g)
  }
  // Bind the model, highlight and interaction to the same per-round spot.
  function makeKey() {
    const root = new T.Group()
    root.name = 'exit-key'
    const metal = keyModel(root)
    bake(root)
    // Depth-tested highlight on the upper edge of the ring.
    const glint = glow(root, -0.066, 0.195, 0.028, 0.15, 0xfff8dc, 0)
    return { root, metal, glint }
  }
  let exitKey: ReturnType<typeof makeKey> | undefined
  function syncKey(sim: Game) {
    const spot = sim.keySpot
    if (!sim.keyAvailable || !spot) {
      exitKey?.root.removeFromParent()
      return
    }
    const { root, metal, glint } = (exitKey ??= makeKey())
    if (!root.parent) scene.add(root)
    const t = sim.time
    root.position.set(spot.x, spot.y + 0.022 * Math.sin(t * 1.83), spot.z)
    root.rotation.y = spot.yaw + 0.19 * Math.sin(t * 1.39)
    const near = 1 - T.MathUtils.smoothstep(camera.position.distanceTo(root.position), 1.45, 2.85)
    const flash = Math.max(0, Math.cos(3.2 * (t - 0.48))) ** 14
    glint.visible = near > 0
    glint.material.opacity = near * flash * 0.93
    metal.emissiveIntensity = near * (0.32 + flash * 0.58)
  }
  const grab = group(camera)
  winterCoat(grab, true)
  bake(grab)
  const pull = group(grab)
  box(pull, brass, 0, 0, 0.159, 0.044, 0.052, 0.026, 0.008)
  ring(pull, brass, 0, -0.049, 0.183, 0.026, 0.006)
  bake(pull)
  const steam = Array.from({ length: 14 }, () => glow(scene, 0, 0, 0, 0.183, 0xe7eeff, 0.16))
  const snap = glow(pull, 0, 0, 0.048, 0.146, 0xffd272, 0)
  // What the snow needs to know about the picture it falls in.
  const size = new T.Vector2(),
    spot = new T.Vector3()
  const seen = () => {
    renderer.getDrawingBufferSize(size)
    return { eye: camera.getWorldPosition(spot), height: size.y, ratio: size.x / size.y }
  }
  // Footprints in the yard, up to the step of the house and the edge of the pool.
  const yard = (x: number, z: number) => z < -4.5 && z > -9.85 && x > -4.85 && x < 2.85 && !(Math.abs(x + 1.38) < 1.75 && Math.abs(z + 7.2) < 0.98)
  const prints = createPrints(scene, level.plain ? 120 : 420, () => 0.004, (_x, _z, out) => void out.set(-0.35, 0.75, -0.55, 0.5), { value: new T.Vector3(-0.42, 0.72, -0.55).normalize() })
  // Your own coat and boots, for when you look down at them.
  const self = createSelf(scene, actor.copy, cast.me.look)
  let pace = 0,
    oldX = 0,
    course = 0,
    oldZ = 0
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  let escape = 0
  let high = !level.plain && initialHigh,
    clock = 0
  function resize(quality: boolean) {
    high = quality && !level.plain && level.scale > 0.6
    level.now = high ? 2 : level.plain || level.scale <= 0.6 ? 0 : 1
    // Cap fill rate on retina phones and large monitors without scaling the DOM HUD.
    const budget = high ? (ps4 ? 1_440_000 : 2_073_600) : 950_400
    const ratio = Math.min(window.devicePixelRatio, high ? 1.35 : level.plain ? 1.2 : navigator.maxTouchPoints ? 1 : 0.72)
    // The canvas box is the truth. A home-screen app reports its window late.
    const w = renderer.domElement.clientWidth || innerWidth,
      h = renderer.domElement.clientHeight || innerHeight
    renderer.setPixelRatio(Math.min(ratio, Math.sqrt(budget / (w * h))) * level.scale)
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    renderer.shadowMap.enabled = high
  }
  // A fast turn out of the stove corner exposes many new shaders and texture
  // uploads at once. Warm the whole floor plan while the loading screen is up.
  renderer.shadowMap.enabled = high
  await renderer.compileAsync(scene, camera)
  const overhead = new T.OrthographicCamera(-12, 12, 10, -10, 0.1, 45)
  overhead.position.set(2, 17, -3)
  overhead.up.set(0, 0, -1)
  overhead.lookAt(2, 0, -3)
  renderer.setViewport(0, 0, 4, 4)
  renderer.render(scene, overhead)
  // Warm both lighting configurations before play. Otherwise shader
  // compilation can hold the gate fade on a black frame for several seconds.
  overhead.position.set(0, 17, -14)
  overhead.lookAt(0, 0, -14)
  renderer.render(alley.scene, overhead)
  renderer.setViewport(0, 0, canvas.width, canvas.height)
  sun.shadow.needsUpdate = true
  const doorState = [0, 0, 1]
  let previous: Game | undefined
  let preview: Game | undefined
  function draw(sim: Game, dt: number, x = sim.player.x, z = sim.player.z) {
    const fresh = previous !== sim
    const went = Math.hypot(x - oldX, z - oldZ)
    if (went > 1e-4) course = Math.atan2(x - oldX, z - oldZ)
    oldX = x
    oldZ = z
    pace += ((dt > 0 && !fresh ? Math.min(6, went / dt) : 0) - pace) * (1 - Math.exp(-dt * 14))
    const speed = pace < 0.15 ? 0 : pace
    if (fresh && sim !== preview) actor.reset()
    preview = undefined
    previous = sim
    actor.root.visible = shadow.visible = sim.state === 'menu' || sim.inspectorPresent
    clock += dt
    const enteringAlley = sim.outsideStory && sim.gatePose && sim.epilogueTime < leaving
    if (sim.outsideStory && !enteringAlley) {
      camera.fov = 66
      camera.position.set(x, 1.585, z)
      camera.rotation.set(sim.player.pitch, sim.player.yaw, 0, 'YXZ')
      camera.updateProjectionMatrix()
      // The shared camera is parented to the house, outside this scene graph.
      camera.updateMatrixWorld(true)
      grab.visible = false
      if (self.root.parent !== alley.scene) alley.scene.add(self.root)
      self.draw(true, x, z, sim.player.yaw, sim.player.pitch, speed, dt, course)
      alley.draw(sim.epilogueTime, high, seen())
      renderer.render(alley.scene, camera)
      return
    }
    const menu = sim.state === 'menu',
      p = sim.gatePose ?? sim.player,
      e = sim.enemy
    const caught = sim.state === 'caught' || sim.state === 'lost',
      t = clock
    const progress = clamp(sim.catchTime / 2.15, 0, 1)
    actor.root.position.set(e.x, 0, e.z)
    actor.root.rotation.y = caught ? Math.atan2(p.x - e.x, p.z - e.z) : e.yaw
    if (menu) {
      camera.fov = 50
      const narrow = camera.aspect < 1
      camera.position.set(-3.256 + 0.032 * Math.sin(t * 0.51), 1.487 + 0.014 * Math.sin(t * 0.78), 2.755)
      camera.lookAt(narrow ? -4.59 : -2.921, 1.19, -3.9)
      actor.root.position.set(narrow ? -3.61 : -3.739, 0, 1.221)
      actor.root.rotation.y = 0.48 + 0.047 * Math.sin(t * 0.82)
    } else {
      camera.fov = 66
      camera.position.set(x, 1.585, z)
      camera.rotation.set(p.pitch, p.yaw, 0, 'YXZ')
      if (caught) {
        const amt = T.MathUtils.smoothstep(progress, 0, 0.185),
          dir = Math.atan2(p.x - e.x, p.z - e.z) - p.yaw
        camera.rotation.set(
          p.pitch * (1 - amt) - amt * 0.097 - 0.094 * Math.sin(progress * pi),
          p.yaw + amt * Math.atan2(Math.sin(dir), Math.cos(dir)),
          0,
          'YXZ',
        )
      }
      if (sim.hidden) {
        const a = items[sim.hidden]
        camera.position.set(a.x, 1.557, 2.78)
        camera.rotation.set(-0.077, 0, 0)
      }
    }
    if (sim.state === 'lost') {
      const side = Math.atan2(p.x - e.x, p.z - e.z)
      camera.position.y = 1.58
      camera.rotation.set(-0.105, side + (camera.aspect < 1 ? 0 : 0.467), 0, 'YXZ')
    }
    const won = !!enteringAlley
    // The camera stays on the playable side until the gate clears the frame.
    // All movement here happens after the outcome, never in the control loop.
    escape = won ? (still.matches ? 1 : (sim.epilogueTime * 2) / leaving) : 0
    const swing = T.MathUtils.smoothstep(escape, 0.074, 0.97)
    if (won) {
      const face = T.MathUtils.smoothstep(escape, 0, 0.44),
        advance = T.MathUtils.smoothstep(escape, 0.62, 2.1)
      const heading = Math.atan2(Math.sin(p.yaw), Math.cos(p.yaw))
      camera.position.set(
        T.MathUtils.lerp(p.x, -3.62, face),
        1.585 + 0.022 * Math.sin(advance * 18) * Math.sin(advance * pi),
        T.MathUtils.lerp(p.z, -8.77, face) - advance * 3.1,
      )
      camera.rotation.set(
        T.MathUtils.lerp(p.pitch, 0.068, face),
        heading * (1 - face) + 0.1 * advance,
        0,
        'YXZ',
      )
    }
    if (self.root.parent !== scene) scene.add(self.root)
    self.draw(sim.state === 'playing' && !sim.hidden && !won, x, z, p.yaw, p.pitch, speed, dt, course)
    camera.updateProjectionMatrix()
    shadow.position.set(actor.root.position.x, 0.024, actor.root.position.z)
    front.position.copy(camera.position)
    front.position.y += 0.264
    front.position.z += 0.146
    front.intensity = menu ? 2.48 : caught ? 0.64 : 0.23
    if (actor.root.visible)
      actor.animate(dt, menu ? 0 : e.speed, caught ? 'caught' : menu ? 'patrol' : sim.mode, progress)
    grab.visible = sim.state === 'caught' && progress > 0.32
    if (grab.visible) {
      const f = T.MathUtils.smoothstep(progress, 0.32, 0.704)
      const zip = T.MathUtils.smoothstep(progress, 0.62, 0.87)
      grab.position.set(0, -0.857 + 0.35 * f + 0.026 * zip, -0.631 + 0.274 * f + 0.057 * zip)
      grab.rotation.set(0.052 * (1 - f), 0, (1 - f) * 0.106)
      const settle = Math.max(0, sim.catchTime - 1.79)
      const spring = Math.sin(settle * 25) * Math.exp(-settle * 10)
      grab.position.y += 0.026 * spring
      grab.scale.setScalar(0.724 - 0.025 * spring)
      snap.material.opacity = 0.88 * Math.exp(-(((settle - 0.127) / 0.069) ** 2)) * zip
      pull.position.y = 0.266 + zip * 0.35
      pull.rotation.z = Math.sin(t * 21) * 0.054
    }
    for (const [k, obj] of collect) obj.visible = !sim.taken.has(k)
    syncKey(sim)
    for (let i = 0; i < 3; i++) {
      if (doorState[i] !== sim.doorTravel[i]) {
        doorState[i] = sim.doorTravel[i]
        sun.shadow.needsUpdate = true
      }
      doorViews[i](doorState[i])
    }
    lamp.intensity =
      4.34 + 0.095 * Math.cos(t * 9) - (t % 9.7 < 0.321 ? 2.36 * Math.abs(Math.sin(t * 36)) : 0)
    snow(t, high, swing, seen())
    const q = sim.player
    prints.mesh.visible = camera.position.z < 3
    if (sim.state === 'playing') {
      const at = { x: q.x + Math.sin(q.yaw) * 0.17, z: q.z + Math.cos(q.yaw) * 0.17 }
      prints.walk('me', at.x, at.z, () => yard(at.x, at.z), sim.sprinting)
      if (sim.inspectorPresent) prints.walk('him', e.x, e.z, () => yard(e.x, e.z), e.speed > 2.6, 0.51)
    }
    dust(t, high)
    heat(t, sim.heater || menu, fresh ? 1 : dt)
    for (let i = 0; i < steam.length; i++) {
      const j = i % 2,
        f = (t * 0.63 + i / steam.length) % 1,
        a = steam[i]
      a.visible = j ? sim.heater || menu : !sim.taken.has('tea')
      a.position.set(
        (j ? -2.859 : -2.216) + 0.065 * f * Math.cos(f * 8 + t),
        f * 0.52 + (j ? 1.321 : 0.799),
        j ? -3.49 : 0.2,
      )
      a.scale.set(0.068 + 0.16 * f, 0.12 + 0.288 * f, 1)
      a.material.opacity = Math.sin(f * pi) * 0.143
    }
    renderer.render(scene, camera)
    prints.settled()
  }
  // QA only. Test the entire swept volume, including bob and yaw, against
  // the rendered house instead of assuming the 2D collision boxes are solid.
  function inspectKey(sim: Game) {
    const spot = sim.keySpot
    if (!exitKey?.root.parent || !spot) return null
    const centre = new T.Vector3(spot.x, spot.y, spot.z)
    const sideways = Math.abs(Math.sin(spot.yaw)) > 0.5
    const size = new T.Vector3(sideways ? 0.13 : 0.25, 0.54, sideways ? 0.25 : 0.13)
    const volume = new T.Box3().setFromCenterAndSize(centre, size)
    const triangle = new T.Triangle()
    const solids: T.Mesh[] = []
    let intersections = 0
    const keyRoot = exitKey.root
    scene.traverseVisible((obj) => {
      if (!(obj instanceof T.Mesh) || obj.parent === keyRoot || obj instanceof T.SkinnedMesh) return
      if (obj.material.transparent && !obj.material.depthWrite) return
      solids.push(obj)
      const geo = obj.geometry,
        pos = geo.attributes.position,
        index = geo.index
      const count = index?.count ?? pos.count
      for (let i = 0; i < count; i += 3) {
        triangle.setFromAttributeAndIndices(
          pos,
          index?.getX(i) ?? i,
          index?.getX(i + 1) ?? i + 1,
          index?.getX(i + 2) ?? i + 2,
        )
        triangle.a.applyMatrix4(obj.matrixWorld)
        triangle.b.applyMatrix4(obj.matrixWorld)
        triangle.c.applyMatrix4(obj.matrixWorld)
        if (volume.intersectsTriangle(triangle)) intersections++
      }
    })
    const ray = new T.Raycaster(centre, new T.Vector3(0, -1, 0))
    const support = ray.intersectObjects(solids, false)[0]?.point.y
    const delta = centre.clone().sub(camera.position)
    ray.far = delta.length()
    ray.set(camera.position, delta.normalize())
    return { support, intersections, clearSight: !ray.intersectObjects(solids, false).length }
  }
  const keyIds = () => scene.children.filter((obj) => obj.name === 'exit-key').map((obj) => obj.id)
  // QA snapshots replay actual simulation steps so a frozen pursuit has a stride history.
  function previewStep(sim: Game, dt: number) {
    if (sim.state !== 'playing' || !sim.inspectorPresent) return
    if (preview !== sim) actor.reset()
    preview = sim
    const e = sim.enemy
    actor.root.position.set(e.x, 0, e.z)
    actor.root.rotation.y = e.yaw
    actor.animate(dt, e.speed, sim.mode, 0)
  }
  return {
    resize,
    draw,
    renderer,
    camera,
    inspector: actor.root,
    keyIds,
    inspectKey,
    keyPose: () =>
      exitKey?.root.parent
        ? {
            x: exitKey.root.position.x,
            y: exitKey.root.position.y,
            z: exitKey.root.position.z,
            glint: exitKey.glint.material.opacity,
            emission: exitKey.metal.emissiveIntensity,
          }
        : null,
    previewStep,
    sampleRig: actor.sampleRig,
    // Shared with the neighbourhood so both halves of the game look alike.
    share: { m, actor, house: scene, environment: scene.environment },
  }
}
