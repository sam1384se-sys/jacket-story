import * as T from 'three'
import { glow } from '../kit'
import type { Kit } from './homes'
import { carve, facing, type Light } from './portals'
import { dens, frame, places, type DenId } from './world'

// The old gramophones of the save rooms. The furniture around them is baked
// into the rooms. The machine itself is built of parts, because it plays.
type Gram = { id: DenId; root: T.Group; disc: T.Group; arm: T.Group; horn: T.Group; crank: T.Group; halo: ReturnType<typeof glow>; flames: ReturnType<typeof glow>[]; motes: ReturnType<typeof glow>[]; on: number; spin: number; played: number }
/** The top of the table, where the machine stands. */
export const deck = { v: 6.35, y: 0.03 + 0.826 }
const rest = 1.16,
  rim = 0.8,
  core = 0.36,
  side = 230

export function createParlour(scene: T.Scene, kit: Kit, matte: T.Material, shiny: T.Material, light: Light) {
  const list: Gram[] = dens.map((id) => {
    const p = places[id],
      at = frame(p).at(0, deck.v)
    const root = new T.Group()
    root.position.set(at.x, deck.y, at.z)
    root.rotation.y = facing[p.side]
    root.visible = false
    scene.add(root)
    const part = (name: string, x: number, y: number, z: number) => {
      const g = new T.Group()
      g.position.set(x, y, z)
      root.add(g)
      root.updateMatrixWorld(true)
      carve(kit.get(name), p, true, g.matrixWorld, g, matte, shiny, light)
      return g
    }
    part('gramchest', 0, 0, 0)
    const flames = [[-0.52, 0.24, 0.05], [0.54, 0.22, -0.06]].map(([x, y, z]) => glow(root, x, y, z, 0.24, 0xffb65a, 0.5))
    return {
      id, root, on: 0, spin: 0, played: 0, flames,
      disc: part('gramdisc', 0, 0.226, 0.01),
      arm: part('gramarm', 0, 0.33, -0.22),
      horn: part('gramhorn', 0, 0.33, -0.23),
      crank: part('gramcrank', 0.25, 0.11, 0),
      halo: glow(root, 0, 0.62, 0.1, 2.1, 0xff9a3c, 0),
      motes: Array.from({ length: 7 }, () => glow(root, 0, 0, 0, 0.035, 0xffdca0, 0)),
    }
  })
  return {
    /** `now` is the room whose record plays, `beat` how loud it is just now. */
    draw(clock: number, dt: number, cam: T.Vector3, now: DenId | null, beat: number, seen: (id: DenId) => boolean) {
      for (const g of list) {
        const near = Math.hypot(g.root.position.x - cam.x, g.root.position.z - cam.z)
        g.root.visible = near < 15 && (now === g.id || seen(g.id))
        if (!g.root.visible) {
          g.on = g.played = 0
          continue
        }
        const play = now === g.id
        g.on = T.MathUtils.clamp(g.on + (play ? dt / 2.6 : -dt / 1.7), 0, 1)
        g.played = play ? g.played + dt : 0
        // The platter gathers speed first. Then the needle comes down.
        const speed = T.MathUtils.smoothstep(g.on, 0, 0.55)
        g.spin += dt * speed * 5.2
        g.disc.rotation.set(0.011 * Math.sin(g.spin), -g.spin, 0.009 * Math.cos(g.spin), 'XYZ')
        const swing = T.MathUtils.smootherstep(g.on, 0.35, 0.82),
          down = T.MathUtils.smoothstep(g.on, 0.82, 1)
        const groove = rim + (core - rim) * Math.min(1, g.played / side)
        g.arm.rotation.set(-0.17 * (1 - down) + down * 0.012 * Math.sin(g.spin), rest + (groove - rest) * swing + 0.006 * down * Math.sin(g.spin + 1), 0, 'YXZ')
        const loud = down * (0.35 + 0.65 * beat)
        g.horn.rotation.set(loud * (0.008 * Math.sin(clock * 38) + 0.012 * beat), loud * 0.007 * Math.sin(clock * 29), loud * (0.006 * Math.sin(clock * 43) + 0.01 * Math.sin(clock * 1.7)))
        g.horn.scale.setScalar(1 + 0.014 * loud * beat)
        // Somebody long gone keeps winding it, a few turns at a time.
        const wind = clock % 9
        const winding = play && (g.played < 2.4 || wind < 1.9)
        g.crank.rotation.x += dt * (winding ? 5.4 * Math.sin(Math.min(1, (g.played < 2.4 ? g.played / 2.4 : wind / 1.9)) * Math.PI) + 0.4 : 0)
        g.halo.material.opacity = 0.05 + 0.2 * down + 0.09 * loud * beat
        g.flames.forEach((f, i) => {
          const wave = 0.8 + 0.12 * Math.sin(clock * 11 + i * 4) + 0.08 * Math.sin(clock * 23 + i)
          f.material.opacity = 0.5 * wave
          f.scale.setScalar(0.24 * wave)
        })
        g.motes.forEach((s, i) => {
          const t = (clock * 0.09 + i * 0.143) % 1,
            a = i * 2.4 + clock * 0.13
          s.position.set(0.5 * Math.cos(a) * (0.4 + t), 0.35 + t * 1.1, 0.35 + 0.4 * Math.sin(a))
          s.material.opacity = down * 0.8 * Math.sin(t * Math.PI)
          s.visible = s.material.opacity > 0.002
        })
      }
    },
  }
}
