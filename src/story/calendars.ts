import * as T from 'three'
import { fa } from '../ui'
import { comforts, days } from './comforts'
import { frame, places, type PlaceId } from './world'

// The pages of the tear-off calendars. tools/comforts.py makes the block, the
// rail and the cord. All pages share one picture and one draw call.
const [W, H, across] = [256, 344, 4]
const inks = { بهار: '#2f7a4a', تابستان: '#b5842f', پاییز: '#a8562a', زمستان: '#176569' }

export function createCalendars(scene: T.Scene, light: (at: T.Vector3, room: PlaceId) => T.Color) {
  const all = (Object.keys(days) as (keyof typeof days)[]).filter((id) => comforts[id]?.some(([name]) => name === 'calendar'))
  const canvas = document.createElement('canvas')
  canvas.width = W * across
  canvas.height = H * Math.ceil(all.length / across)
  const c = canvas.getContext('2d')!
  const position: number[] = [],
    uv: number[] = [],
    tone: number[] = [],
    index: number[] = []
  const fit = (text: string, size: number, wide: number, weight = 800) => {
    do c.font = `${weight} ${size}px "Vazirmatn Variable", sans-serif`
    while (c.measureText(text).width > wide && --size > 10)
  }
  all.forEach((id, n) => {
    const d = days[id],
      x = (n % across) * W,
      y = Math.floor(n / across) * H
    c.save()
    c.translate(x, y)
    c.beginPath()
    c.rect(0, 0, W, H)
    c.clip()
    c.fillStyle = '#efe4cb'
    c.fillRect(0, 0, W, H)
    c.fillStyle = inks[d.season]
    c.fillRect(0, 0, W, 60)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.direction = 'rtl'
    c.fillStyle = '#ffe9c2'
    fit(d.season, 38, W - 40)
    c.fillText(d.season, W / 2, 33)
    c.fillStyle = '#8c211c'
    fit(fa(d.day), 122, W - 50, 900)
    c.fillText(fa(d.day), W / 2, 131)
    c.fillStyle = '#173c40'
    fit(d.month, 36, W - 40)
    c.fillText(d.month, W / 2, 204)
    c.fillStyle = '#6d5636'
    fit(d.week, 25, W - 50, 700)
    c.fillText(d.week, W / 2, 240)
    c.fillStyle = '#17656944'
    c.fillRect(18, 260, W - 36, 2)
    c.fillStyle = '#173c40'
    fit(d.note, 24, W - 30, 700)
    c.fillText(d.note, W / 2, 286)
    c.strokeStyle = '#96764a'
    c.lineWidth = 2
    c.strokeRect(7, 7, W - 14, H - 14)
    c.restore()

    const [, u, v, h, face = 'out'] = comforts[id]!.find(([name]) => name === 'calendar')!
    const p = places[id as PlaceId],
      f = frame(p),
      way = { in: [0, 1], out: [0, -1], left: [1, 0], right: [-1, 0] }[face],
      a = f.at(u + way[0] * 0.0215, v + way[1] * 0.0215),
      b = f.at(u + way[0], v + way[1]),
      yaw = Math.atan2(b.x - a.x, b.z - a.z)
    const lit = light(new T.Vector3(a.x + 0.5 * Math.sin(yaw), h, a.z + 0.5 * Math.cos(yaw)), id)
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      position.push(a.x + i * 0.21 * Math.cos(yaw), h + j * 0.28, a.z - i * 0.21 * Math.sin(yaw))
      uv.push((x + ((i + 1) / 2) * W) / canvas.width, 1 - (y + ((1 - j) / 2) * H) / canvas.height)
      tone.push(lit.r, lit.g, lit.b)
    }
    index.push(...[0, 1, 2, 0, 2, 3].map((q) => n * 4 + q))
  })
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  const geo = new T.BufferGeometry()
  geo.setIndex(index)
  geo.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new T.Float32BufferAttribute(tone, 3))
  const cloth = new T.MeshBasicMaterial({ map, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2 })
  const mesh = new T.Mesh(geo, cloth)
  mesh.matrixAutoUpdate = mesh.frustumCulled = false
  mesh.name = 'calendars'
  scene.add(mesh)
  return (dark: boolean, seen: boolean) => {
    mesh.visible = seen
    cloth.color.setScalar(dark ? 0.6 : 1)
  }
}
