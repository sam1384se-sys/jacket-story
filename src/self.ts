import * as T from 'three'
import { person } from './story/people'

const turned = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
// Your own body, as you see it when you look down: coat, legs and boots. The
// head stays off, because the eyes that look are in it.
export function createSelf(scene: T.Object3D, copy: () => T.Group, look: Parameters<typeof person>[3]) {
  const body = person(copy, new Map(), 'self', look)
  body.root.visible = false
  scene.add(body.root)
  let ready = false,
    hips = 0,
    behind = false
  return {
    root: body.root,
    /** Yaw and pitch are the camera's. The course is the way you walk, whichever way you look. */
    draw(show: boolean, x: number, z: number, yaw: number, pitch: number, speed: number, dt: number, course: number) {
      const down = T.MathUtils.smoothstep(-pitch, 0.3, 0.75)
      body.root.visible = show && down > 0
      if (!show) {
        ready = false
        return
      }
      if (!ready) {
        body.reset()
        hips = 0
        behind = false
      }
      ready = true
      // Hips and boots turn into the walk while the shoulders keep facing ahead:
      // into a sidestep, and the other way round for a step back.
      const facing = yaw + Math.PI,
        off = turned(course - facing)
      if (speed) behind = Math.abs(off) > (behind ? 1.85 : 2.1)
      const into = !speed ? 0 : behind ? turned(off + Math.PI) : off
      hips = T.MathUtils.damp(hips, T.MathUtils.clamp(into, -1.05, 1.05), 9, dt)
      // It stands a little behind the eyes, and more so the further they bow.
      const back = 0.2 + 0.05 * T.MathUtils.smoothstep(-pitch, 1, 1.45)
      body.root.position.set(x + Math.sin(yaw) * back, 0.005, z + Math.cos(yaw) * back)
      body.root.rotation.y = facing + hips
      if (!body.root.visible) return
      body.animate(dt, speed, 'patrol', 0, course)
      body.chest.rotation.x -= 0.34 * down
      body.chest.rotation.y -= hips
    },
  }
}
