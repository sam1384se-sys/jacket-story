import * as T from 'three'

// The snow on the ground of the town: how high it lies, and where the roads are.
export const grid = 1.5
export const roadAt = (x: number, z: number) => {
  const across = Math.min(Math.abs(Math.abs(x) - 40), Math.abs(x)),
    down = Math.min(Math.abs(Math.abs(z) - 35), Math.abs(z))
  return Math.max(1 - T.MathUtils.smoothstep(across, 1.9, 3.3), 1 - T.MathUtils.smoothstep(down, 1.9, 3.3))
}
export const swell = (x: number, z: number) => 0.05 * Math.sin(x * 0.9 + z * 0.4) * Math.cos(z * 0.8) - 0.055 - 0.05 * roadAt(x, z)
/** The height of the drawn triangle at this place, not of the curve behind it. */
export function snowAt(x: number, z: number) {
  const i = Math.floor((x + 63) / grid) * grid - 63,
    j = Math.floor((z + 51) / grid) * grid - 51,
    u = (x - i) / grid,
    v = (z - j) / grid
  const a = swell(i, j),
    d = swell(i + grid, j + grid)
  return u < v ? a + v * (swell(i, j + grid) - a) + u * (d - swell(i, j + grid)) : a + u * (swell(i + grid, j) - a) + v * (d - swell(i + grid, j))
}
