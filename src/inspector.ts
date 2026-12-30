import * as T from 'three'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const { cos, sin, PI } = Math
const { lerp: mix, smoothstep: ramp, damp, clamp } = T.MathUtils
const acos = (x: number) => Math.acos(clamp(x, -1, 1))
const angle = (x: number) => Math.atan2(sin(x), cos(x))

/** Metres between boot contacts, matching the simulation's footstep cues. */
export function stepLength(speed: number) {
  return Math.min(0.76, 0.4 + 0.13 * speed)
}

export async function createInspector() {
  const { scene: root } = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .loadAsync(import.meta.env.BASE_URL + 'inspector.glb')
  // The story dresses untouched copies of the same rig as neighbours and patrols.
  const template = clone(root) as T.Group
  return { ...rig(root), copy: () => clone(template) as T.Group }
}

export type Rig = ReturnType<typeof rig>
export function rig(root: T.Group) {
  const bones: Record<string, T.Bone> = {}
  root.traverse((node) => {
    if (node instanceof T.Bone) bones[node.name] = node
    if (node instanceof T.SkinnedMesh) {
      node.castShadow = node.receiveShadow = true
      for (const mat of Array.isArray(node.material) ? node.material : [node.material])
        mat.side = T.FrontSide
      // Include the hands at full reach, even when the character is entering a doorway.
      node.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0.05), 1.25)
    }
  })
  const { hips, chest, head, jaw } = bones
  const pelvis = hips.position.clone()
  const jawRest = jaw.position.y
  let lips = 0
  const legs = ['L', 'R'].map((suffix, i) => {
    const thigh = bones['thigh' + suffix],
      shin = bones['shin' + suffix],
      foot = bones['foot' + suffix]
    const brow = bones['brow' + suffix],
      corner = bones['corner' + suffix]
    return {
      side: i === 0 ? -1 : 1,
      thigh,
      shin,
      foot,
      upper: shin.position.length(),
      lower: foot.position.length(),
      sole: pelvis.y + thigh.position.y + shin.position.y + foot.position.y,
      arm: bones['arm' + suffix],
      fore: bones['fore' + suffix],
      hand: bones['hand' + suffix],
      eye: bones['eye' + suffix],
      brow,
      corner,
      browRest: brow.position.y,
      cornerRest: corner.position.y,
      // Anchors stay in world space while the simulation translates and turns the root.
      anchor: { x: 0, z: 0, yaw: 0 },
      landing: { x: 0, z: 0, yaw: 0 },
      hip: new T.Vector3(),
      ankle: new T.Vector3(),
      pitch: 0,
      yaw: 0,
    }
  })
  const rotation = new T.Euler()
  const legFrame = new T.Quaternion(),
    bootFrame = new T.Quaternion()
  let time = 0,
    pace = 0,
    turn = 0,
    alert = 0,
    looking = 0
  let initialized = false,
    lastX = 0,
    lastZ = 0,
    lastYaw = 0,
    travelYaw = 0
  let stepping = false,
    first = false,
    swing = 0,
    progress = 0,
    toeOff = 0,
    flight = 0

  function reset() {
    initialized = stepping = false
    time = pace = turn = alert = looking = progress = toeOff = flight = 0
    hips.position.copy(pelvis)
  }

  function animate(dt: number, speed: number, mode: string, catchProgress: number, course?: number) {
    const { x, z } = root.position,
      yaw = root.rotation.y
    const catching = mode === 'caught'
    const p = catching ? catchProgress : 0
    const wind = ramp(p, 0.05, 0.22) * (1 - ramp(p, 0.26, 0.45))
    const reach = ramp(p, 0.26, 0.51) * (1 - 0.32 * ramp(p, 0.56, 0.72))
    // Release outwards as the collar moves from the gloves to the player.
    const releaseCoat = ramp(p, 0.53, 0.65) * (1 - ramp(p, 0.73, 0.92))
    const grab = ramp(p, 0, 0.19)
    if (!initialized || Math.hypot(x - lastX, z - lastZ) > 0.65) {
      lastX = x
      lastZ = z
      lastYaw = travelYaw = yaw
      stepping = false
      progress = toeOff = flight = 0
      for (const l of legs) {
        const width = l.thigh.position.x
        l.anchor.x = x + width * cos(yaw)
        l.anchor.z = z - width * sin(yaw)
        l.anchor.yaw = yaw + l.side * 0.07
      }
      initialized = true
    }
    const dx = x - lastX,
      dz = z - lastZ,
      distance = Math.hypot(dx, dz),
      dyaw = angle(yaw - lastYaw)
    lastX = x
    lastZ = z
    lastYaw = yaw
    // Whoever is steered by a player also walks backwards and sideways.
    if (course !== undefined) travelYaw = course
    else if (distance > 0.00001) travelYaw = Math.atan2(dx, dz)
    const ahead = course === undefined ? 1 : Math.max(0, cos(travelYaw - yaw))
    time += dt
    const moving = !catching && (speed > 0.03 || distance > 0.0001)
    pace = damp(pace, moving ? speed : 0, 13, dt)
    turn = damp(turn, clamp(dyaw / Math.max(0.001, dt), -8, 8), 12, dt)
    alert = damp(alert, mode === 'CHASING' || catching ? 1 : 0, 7, dt)
    looking = damp(looking, mode === 'SEARCHING' || mode === 'INVESTIGATING' ? 1 : 0, 5, dt)
    const move = ramp(pace, 0.06, 0.98)
    const run = ramp(pace, 1.15, 2.49)
    const pivot = ramp(Math.abs(turn), 1.2, 6)
    // Sideways the feet stand wider and the steps get shorter, so that no leg
    // crosses the other. Backwards they are shorter too.
    const across = course === undefined ? 0 : Math.abs(sin(travelYaw - yaw))
    const length = stepLength(speed) * (course === undefined ? 1 : 1 - 0.24 * across - 0.2 * Math.max(0, -cos(travelYaw - yaw)))
    // A turn in place needs small corrective steps. Idle breathing and head
    // motion must not drag the soles around with the body.
    function error(i: number) {
      const l = legs[i],
        a = l.anchor,
        w = l.thigh.position.x
      return Math.max(
        Math.hypot(a.x - x - w * cos(yaw), a.z - z + w * sin(yaw)) / 0.145,
        Math.abs(angle(a.yaw - yaw - 0.07 * l.side)) / 0.46,
      )
    }
    const left = error(0),
      right = error(1)
    if (!stepping && (moving || Math.max(left, right) > 1)) {
      swing = moving ? +(dyaw > 0.01) : +(right > left)
      first = stepping = true
      progress = 0
    }
    // A half-length first stride gets a standing actor up to cadence. Crossing a
    // contact between renders must preserve the residual distance of the next step.
    if (stepping) {
      const advance = moving ? Math.max(distance / length, Math.abs(dyaw) / 1.34) : dt * 3.9
      const step = first && moving ? 0.54 : 1
      // A sharp bend can leave the support foot well behind the new line
      // of travel. Shorten this step smoothly before that leg overextends.
      const support = legs[1 - swing].anchor
      const trail = (x - support.x) * sin(travelYaw) + (z - support.z) * cos(travelYaw)
      const lag = trail / length + 0.42 - 0.04 * run - progress
      const catchup = first || !moving ? 1 : 1 + 0.66 * ramp(lag, 0.07, 0.27)
      const delta = (advance * catchup) / step
      const next = progress + delta
      const f = next > 1 ? (1 - progress) / delta : 1
      const u = Math.min(1, next)
      const l = legs[swing]
      const heading = yaw - dyaw * (1 - f) + turn * 0.055 * (1 - u)
      const width = l.thigh.position.x * (1 - 0.23 * run * (1 - across) + 0.25 * pivot + 0.35 * across)
      const lead = length * ((1 - u) * step + 0.48 - 0.075 * run) * move * (1 - 0.22 * pivot)
      const direction = heading + (course === undefined ? clamp(angle(travelYaw - heading), -0.6, 0.6) : angle(travelYaw - heading))
      const goalX = x - dx * (1 - f) + width * cos(heading) + lead * sin(direction)
      const goalZ = z - dz * (1 - f) - width * sin(heading) + lead * cos(direction)
      const follow = progress === 0 ? 1 : 1 - Math.exp(-dt * 30)
      const goal = l.landing
      goal.x = mix(goal.x, goalX, follow)
      goal.z = mix(goal.z, goalZ, follow)
      const desiredYaw = heading + 0.07 * l.side
      goal.yaw = progress === 0 ? desiredYaw : goal.yaw + angle(desiredYaw - goal.yaw) * follow
      progress = u
      if (next >= 1) {
        Object.assign(l.anchor, goal)
        swing = 1 - swing
        first = false
        stepping = moving || error(swing) > 1
        progress = stepping ? (1 - f) * advance : 0
        toeOff = stepping ? (0.2 + 0.28 * run) * move * ahead : 0
        flight = stepping ? 0.026 * run : 0
        if (stepping) {
          const foot = legs[swing]
          Object.assign(foot.landing, foot.anchor)
        }
      }
    }
    const phase = progress * PI
    const side = legs[swing].side
    const weight = stepping ? -side * sin(phase) : 0
    const stride = stepping ? -side * cos(phase) : 0
    const sway = weight * move
    const twist = stride * move
    const breath = sin(time * 2.7 + 0.17 * sin(time * 0.8))
    const lean = 0.025 + 0.127 * run + 0.022 * looking + 0.115 * reach - 0.098 * wind
    const scan = looking * Math.tanh(1.86 * sin(time * 2.42))
    const fidget = (1 - move) * (1 - alert) * ramp(sin(time * 1.63 - 0.9), 0.29, 0.94)
    const bob = mix(-0.021 * cos(phase * 2 - 0.25), 0.025 * cos(phase * 2 + 0.73), run)
    const rise = mix(-0.013 + 0.003 * breath, -0.044 - 0.019 * run + bob, move)
    hips.position.x =
      pelvis.x + weight * (0.013 + 0.016 * move - 0.009 * run) + 0.006 * sin(time * 1.25) * (1 - move)
    hips.position.z = pelvis.z - 0.027 * wind + 0.016 * reach
    hips.rotation.set(0, -0.093 * twist, 0.037 * sway, 'YXZ')
    let height = pelvis.y + rise - 0.073 * wind - 0.024 * reach
    for (const l of legs) {
      const swinging = stepping && l === legs[swing]
      const u = swinging ? clamp((progress - (1 - run) * 0.075) / (1 - (1 - run) * 0.075), 0, 1) : 0
      const wave = sin(PI * u)
      const blend = T.MathUtils.smootherstep(u, 0, 1)
      const a = l.anchor,
        b = l.landing
      const tx = mix(a.x, b.x, blend) - x,
        tz = mix(a.z, b.z, blend) - z
      // During push-off rotate about the front of the sole. In a sprint the
      // trailing boot clears the floor just before the opposite heel arrives.
      const release = 1 - ramp(u, 0, 0.3)
      const roll = swinging ? toeOff * release : (0.2 + 0.28 * run) * move * ahead * ramp(progress, 0.66, 1)
      const airborne = swinging ? flight * release : 0.026 * run * ramp(progress, 0.78, 1)
      l.pitch =
        roll + wave * move * (0.25 + 0.75 * ahead) * ((0.39 + 0.52 * run) * (1 - ramp(u, 0.26, 0.73)) - 0.29 * ramp(u, 0.54, 1))
      l.yaw = clamp(angle(a.yaw - yaw + angle(b.yaw - a.yaw) * blend), -1.24, 1.24)
      const push = 0.165 * (1 - cos(roll)) + l.sole * sin(roll)
      const clearance = wave * wave * (0.55 + 0.45 * ahead) * (0.044 + 0.022 * move + 0.098 * run)
      const ankleY =
        l.sole * cos(l.pitch) + (l.pitch > 0 ? 0.165 : -0.085) * sin(l.pitch) + airborne + clearance
      l.ankle.set(
        tx * cos(yaw) - tz * sin(yaw) + push * sin(l.yaw) + l.side * 0.024 * wave * wave,
        ankleY,
        tx * sin(yaw) + tz * cos(yaw) + push * cos(l.yaw),
      )
      l.foot.userData.planted = u === 0 && roll === 0 && airborne === 0
      l.hip.copy(l.thigh.position).applyQuaternion(hips.quaternion)
      l.hip.x += hips.position.x
      l.hip.z += hips.position.z
      // Both legs share a pelvis. Lower it just enough for the longest reach
      // instead of stretching a shin or dragging a contact point toward the hip.
      const maxLeg = l.upper + l.lower - 0.001
      const lateral = l.ankle.x - l.hip.x,
        forward = l.ankle.z - l.hip.z
      const radius = Math.hypot(lateral, forward)
      const available = Math.sqrt(Math.max(0, maxLeg * maxLeg - (height + l.hip.y - ankleY) ** 2))
      if ((airborne > 0 || u > 0) && radius > available) {
        // Fold a flying heel under the body instead of making the whole
        // pelvis dive when the inspector accelerates out of a pivot.
        l.ankle.x = l.hip.x + (lateral * available) / radius
        l.ankle.z = l.hip.z + (forward * available) / radius
      } else {
        height = Math.min(
          height,
          ankleY - l.hip.y + Math.sqrt(Math.max(0, maxLeg * maxLeg - radius * radius)),
        )
      }
    }
    hips.position.y = Math.min(height, damp(hips.position.y, height, 31, dt))
    for (const l of legs) {
      // Rotate the bend plane toward the boot and solve two links by the law
      // of cosines. The independent ankle frame cancels knee and pelvis tilt.
      const plane = l.yaw * 0.58
      const h = l.hip,
        a = l.ankle,
        dx = a.x - h.x,
        dy = hips.position.y + h.y - a.y,
        dz = a.z - h.z
      const out = dx * cos(plane) - dz * sin(plane),
        forward = dx * sin(plane) + dz * cos(plane)
      const length = Math.hypot(dx, dy, dz),
        A = l.upper,
        B = l.lower
      const thigh =
        -Math.atan2(forward, Math.hypot(dy, out)) -
        acos((A * A + length * length - B * B) / (2 * A * length))
      const knee = acos((length * length - A * A - B * B) / (2 * A * B))
      legFrame.setFromEuler(rotation.set(thigh, plane, Math.atan2(out, dy), 'YZX'))
      l.thigh.quaternion.copy(hips.quaternion).invert().multiply(legFrame)
      l.shin.rotation.x = knee
      bootFrame.setFromEuler(rotation.set(l.pitch, l.yaw, 0, 'YXZ'))
      l.foot.quaternion.copy(legFrame).multiply(l.shin.quaternion).invert().multiply(bootFrame)
    }

    chest.rotation.set(
      lean + 0.011 * breath,
      0.217 * twist + 0.04 * scan,
      -0.062 * sway - 0.012 * turn + 0.009 * breath,
      'YXZ',
    )
    head.rotation.set(
      -lean +
        0.017 * move * cos(2 * phase - 0.6) -
        0.067 * wind +
        0.049 * sin(19 * p) -
        0.019 * breath +
        0.031 * alert,
      -0.1 * twist + 0.31 * scan + 0.095 * (1 - alert) * sin(time * 1.55) + 0.024 * turn,
      0.028 * sway - 0.061 * scan + 0.077 * wind + 0.036 * fidget,
      'YXZ',
    )
    const talk = catching
      ? 0.55 - 0.45 * cos(p * 40)
      : alert * (0.49 + 0.3 * sin(time * 15) + 0.15 * sin(time * 23))
    // A recorded voice moves the mouth itself, and the head a little with it.
    jaw.position.y = jawRest - (lips > 0.01 ? 0.0135 * lips : 0.003 * talk)
    head.rotation.x += 0.026 * lips * sin(time * 5.3)
    head.rotation.z += 0.02 * lips * sin(time * 3.1)
    const blinkPhase = (time + 0.31 * sin(0.84 * time)) % 3.37
    const blink = ramp(blinkPhase, 2.5, 2.56) * (1 - ramp(blinkPhase, 2.59, 2.68)) * (1 - grab)
    for (const l of legs) {
      const s = l.side
      // The leading thigh pulls the opposite shoulder forward. Elbows trail
      // the shoulders slightly, then both hands lead the jacket on capture.
      const pump = s * (twist + 0.18 * sway)
      const check = fidget * (s === 1 ? 1 : 0.18)
      const shoulder = 0.035 + 0.2 * run + pump * (0.31 + 0.25 * run) - 0.29 * check + 0.017 * breath
      const elbow = -0.3 - 0.83 * run + 0.15 * sway * s - 0.88 * check - 0.06 * alert
      // Bend the elbows and curl the wrists around the raised collar. Full arm
      // extension would bring the fingertips almost into the player's camera.
      l.arm.rotation.set(
        mix(shoulder, 0.14 + 0.32 * wind - 0.956 * reach, grab),
        -s * (0.055 + 0.24 * check + 0.095 * reach - 0.39 * releaseCoat),
        s * (0.052 + 0.11 * run + 0.24 * wind - 0.08 * reach),
        'YXZ',
      )
      l.fore.rotation.set(mix(elbow, -1.16 - 0.63 * reach, grab), 0, -s * (0.057 + 0.16 * check))
      l.hand.rotation.set(-0.09 + 0.13 * pump + 0.91 * reach, -s * (0.08 + 0.22 * reach), s * 0.16 * wind)
      l.eye.scale.y = 1 - 0.95 * blink
      l.brow.rotation.z = s * (-0.014 + 0.052 * alert - 0.057 * wind - 0.029 * scan * s)
      l.brow.position.y =
        l.browRest +
        0.0025 * clamp(0.65 * check + 0.94 * wind + 0.33 * talk + 0.25 * Math.max(0, s * scan), 0, 1)
      l.corner.position.y =
        l.cornerRest + 0.002 * clamp((s === 1 ? 0.79 : 0.47) * alert + 0.19 * talk + 0.12 * check, 0, 1)
    }
  }
  animate(0, 0, 'patrol', 0)
  // Sample the loaded rig after rendering, including the GLB's bone transforms.
  function sampleRig() {
    if (!root.visible) return null
    return {
      hipY: hips.position.y,
      headYaw: head.rotation.y,
      jawY: jaw.position.y,
      eye: legs[0].eye.scale.y,
      sides: legs.map((l) => ({
        arm: l.arm.rotation.x,
        planted: Boolean(l.foot.userData.planted),
        toe: new T.Vector3(0, -l.sole, 0.165).applyMatrix4(l.foot.matrixWorld).toArray(),
        heel: new T.Vector3(0, -l.sole, -0.085).applyMatrix4(l.foot.matrixWorld).toArray(),
      })),
    }
  }
  return { root, animate, reset, sampleRig, head, hips, chest, right: legs[0], speak: (open: number) => void (lips = open) }
}
