import * as T from 'three'
import type { Portal } from './portals'

// The laboratory is the way into the next game, and its door says so: painted
// across both leaves, and on a board above that stays when they swing open.
const [W, H] = [1024, 512]
export function createSoon(scene: T.Scene, door: Portal | undefined, boardY: number) {
  if (!door) return
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const p = c.getContext('2d')!
  const write = (text: string, x: number, y: number, size: number, wide: number) => {
    p.font = `900 ${size}px "Vazirmatn Variable", Tahoma`
    p.fillText(text, x, y, wide)
  }
  p.direction = 'rtl'
  p.textAlign = 'center'
  p.textBaseline = 'middle'
  // Upper half: the board, in the colours of the two signs beside it.
  p.fillStyle = '#0d3b26'
  p.fillRect(0, 0, W, 256)
  p.strokeStyle = '#8ff0b4'
  p.lineWidth = 8
  p.strokeRect(16, 16, W - 32, 224)
  p.shadowColor = '#4dff9a'
  p.shadowBlur = 26
  p.fillStyle = '#d9ffe6'
  write('بازی بعدی…', W / 2, 134, 150, W - 120)
  // Lower half: one word for each leaf, with runs of paint.
  p.shadowBlur = 0
  p.fillStyle = '#1f9a55'
  write('بعدی…', 256, 372, 190, 470)
  write('بازی', 768, 372, 190, 470)
  for (const [x, y, l] of [[150, 440, 50], [330, 432, 34], [690, 430, 58], [850, 440, 36]]) p.fillRect(x, y, 6, l)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  const sheet = (u0: number, u1: number, v0: number, v1: number, w: number, h: number, m: T.Material) => {
    const g = new T.PlaneGeometry(w, h),
      uv = g.attributes.uv
    for (let i = 0; i < 4; i++) uv.setXY(i, u0 + (u1 - u0) * uv.getX(i), v0 + (v1 - v0) * uv.getY(i))
    return new T.Mesh(g, m)
  }
  const board = sheet(0, 1, 0.5, 1, 2.5, 0.625, new T.MeshBasicMaterial({ map }))
  const { position, rotation } = door.near
  board.position.set(position.x + Math.sin(rotation.y) * 0.1, boardY, position.z + Math.cos(rotation.y) * 0.1)
  board.rotation.y = rotation.y
  scene.add(board)
  const paint = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, color: 0xd8d8d8 })
  for (const { pivot, way } of door.leaves.slice(0, 2)) {
    const word = way > 0 ? sheet(0.5, 1, 0, 0.5, 0.86, 0.43, paint) : sheet(0, 0.5, 0, 0.5, 0.86, 0.43, paint)
    word.position.set(-way * 0.475, 1.17, 0.075)
    pivot.add(word)
  }
}
