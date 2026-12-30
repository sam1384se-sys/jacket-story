import type { Box, Point } from './sim.ts'

// A square swept envelope includes the inspector's shoulders as he turns.
// Every route segment, including shortcuts and the first/last links, uses it.
export const clearance = 0.31
const margin = 0.022
const length = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)

// Slab intersection on the floor plane. A radius expands obstacles for safe path smoothing.
export function clear(a: Point, c: Point, blocks: Box[], r = 0, skip?: Point) {
  const x = c.x - a.x || 1e-10,
    z = c.z - a.z || 1e-10
  for (const b of blocks) {
    if (b === skip) continue
    const dx = b.x - a.x,
      dz = b.z - a.z,
      hw = b.w / 2 + r,
      hd = b.d / 2 + r
    const l = (dx - hw) / x,
      m = (dx + hw) / x,
      t = (dz - hd) / z,
      u = (dz + hd) / z
    if (Math.max(0, Math.min(l, m), Math.min(t, u)) <= Math.min(1, Math.max(l, m), Math.max(t, u)))
      return false
  }
  return true
}

type Edge = { to: number; cost: number }
export type Route = { points: Point[]; length: number }

// The floor is flat and the blockers are rectangles. A small visibility
// graph around their expanded corners preserves both sides of each doorway.
// No node snapping on turns and no frame-by-frame grid flood.
export class Navigation {
  private nodes: Point[] = []
  private links: Edge[][] = []
  private costs: Float64Array
  private visited: Uint8Array
  private parent: Int16Array
  private blocks: Box[]

  constructor(blocks: Box[]) {
    this.blocks = blocks
    for (const b of blocks) {
      for (const sx of [-1, 1])
        for (const sz of [-1, 1]) {
          const v = {
            x: b.x + sx * (b.w / 2 + clearance + margin),
            z: b.z + sz * (b.d / 2 + clearance + margin),
          }
          // Discard exterior corners of the perimeter walls.
          if (v.x <= -5 || v.x >= 10 || v.z <= -10 || v.z >= 4 || (v.z < -4 && v.x > 3)) continue
          if (!this.fits(v)) continue
          const adjacent: Edge[] = []
          this.nodes.forEach((other, i) => {
            if (!this.segment(v, other)) return
            const cost = length(v, other)
            adjacent.push({ to: i, cost })
            this.links[i].push({ to: this.nodes.length, cost })
          })
          this.nodes.push(v)
          this.links.push(adjacent)
        }
    }
    const n = this.nodes.length
    this.costs = new Float64Array(n)
    this.visited = new Uint8Array(n)
    this.parent = new Int16Array(n)
  }
  segment(a: Point, b: Point) {
    return clear(a, b, this.blocks, clearance)
  }
  fits(a: Point) {
    return this.segment(a, a)
  }

  // A player's smaller round footprint can press closer to an edge. Approach
  // from the same side, without choosing a target across a wall or a panel.
  private landing(goal: Point) {
    if (this.fits(goal)) return { x: goal.x, z: goal.z }
    for (const r of [0.065, 0.13, 0.21, 0.32, 0.45]) {
      for (let i = 0; i < 16; i++) {
        const angle = (i * Math.PI) / 8
        const near = { x: goal.x + r * Math.sin(angle), z: goal.z + r * Math.cos(angle) }
        if (this.fits(near) && clear(goal, near, this.blocks)) return near
      }
    }
    return null
  }
  route(start: Point, goal: Point): Route | null {
    const end = this.landing(goal)
    if (!end) return null
    if (this.segment(start, end)) return { points: [end], length: length(start, end) }
    // Dijkstra from all visible corners, including the cost of the final
    // segment to the goal. A disconnected destination has no fallback route.
    const { nodes, costs, visited, parent, links } = this
    parent.fill(-1)
    visited.fill(0)
    for (let i = 0; i < nodes.length; i++)
      costs[i] = this.segment(start, nodes[i]) ? length(start, nodes[i]) : Infinity
    let best = Infinity,
      finish = -1
    while (true) {
      let next = -1,
        d = best
      for (let i = 0; i < nodes.length; i++) {
        if (!visited[i] && costs[i] < d) {
          d = costs[i]
          next = i
        }
      }
      if (next < 0) break
      visited[next] = 1
      const total = d + length(nodes[next], end)
      if (total < best && this.segment(nodes[next], end)) {
        best = total
        finish = next
      }
      for (const { to, cost } of links[next]) {
        if (costs[to] > d + cost) {
          costs[to] = d + cost
          parent[to] = next
        }
      }
    }
    if (finish < 0) return null
    const points = [end]
    for (let i = finish; i !== -1; i = parent[i]) points.push(nodes[i])
    return { points: points.reverse(), length: best }
  }
}
