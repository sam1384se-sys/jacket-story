import * as T from 'three'
import { fa } from '../ui'
import { facing } from './portals'
import { notes, type PlaceId, type Place } from './world'

// The slip of paper that gives a lock away. One sheet serves every room,
// because only the room of the current job has a lock to open.
export type Note = { place: PlaceId; title: string; digits: number[] }
const [W, H] = [384, 480]
export function createNote(scene: T.Scene, places: Record<PlaceId, Place>) {
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  const cloth = new T.MeshBasicMaterial({ map, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 })
  const mesh = new T.Mesh(new T.PlaneGeometry(1, H / W), cloth)
  mesh.visible = false
  scene.add(mesh)
  let drawn = ''
  function draw(n: Note) {
    const p = canvas.getContext('2d')!
    p.clearRect(0, 0, W, H)
    p.save()
    p.shadowColor = '#0008'
    p.shadowBlur = 14
    p.shadowOffsetY = 6
    p.fillStyle = '#f6e9c4'
    p.fillRect(22, 26, W - 44, H - 52)
    p.restore()
    p.strokeStyle = '#7aa3c455'
    p.lineWidth = 2
    for (let y = 176; y < H - 40; y += 46) {
      p.beginPath()
      p.moveTo(34, y)
      p.lineTo(W - 34, y)
      p.stroke()
    }
    p.textAlign = 'center'
    p.textBaseline = 'middle'
    p.fillStyle = '#2b3a4d'
    p.direction = 'rtl'
    let size = 54
    do p.font = `900 ${size}px "Vazirmatn Variable", sans-serif`
    while (p.measureText(n.title).width > W - 84 && --size > 24)
    p.fillText(n.title, W / 2, 118)
    // Digit by digit from the left, the way the lock takes them.
    p.fillStyle = '#b3261e'
    p.font = `900 ${n.digits.length > 3 ? 128 : 152}px "Vazirmatn Variable", sans-serif`
    const gap = (W - 84) / n.digits.length
    n.digits.forEach((d, i) => p.fillText(fa(d), 42 + gap * (i + 0.5), 292 + (i % 2 ? 5 : -5)))
    p.strokeStyle = '#b3261e'
    p.lineWidth = 7
    p.lineCap = 'round'
    p.beginPath()
    p.moveTo(64, 398)
    p.quadraticCurveTo(W / 2, 382, W - 64, 400)
    p.stroke()
    // Two strips of tape hold it.
    p.fillStyle = '#dfe9efb8'
    for (const [x, r] of [[74, -0.5], [W - 74, 0.5]]) {
      p.save()
      p.translate(x, 34)
      p.rotate(r)
      p.fillRect(-46, -15, 92, 30)
      p.restore()
    }
    map.needsUpdate = true
  }
  return (note: Note | null, dark: boolean) => {
    const at = note && notes[note.place]
    mesh.visible = !!at
    if (!note || !at) return
    const key = note.place + note.title + note.digits
    if (key !== drawn) {
      drawn = key
      draw(note)
      mesh.position.set(at.x, at.y, at.z)
      mesh.rotation.set(0, facing[places[note.place].side] + at.turn, at.turn ? 0.02 : -0.035)
      mesh.scale.setScalar(at.size)
    }
    // The room is dim, and dimmer still without mains.
    cloth.color.setScalar(dark ? 0.62 : 0.92)
  }
}
