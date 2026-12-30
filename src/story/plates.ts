import * as T from 'three'

// Every car carries a plate the way Iran makes them: a blue band with the flag,
// two digits, a letter, three digits, and the number of the province in a box
// of its own. White is private, yellow with an ain works for a living, yellow
// with a te is a taxi and red belongs to an office.
type Colour = 'white' | 'yellow' | 'red'
type Number_ = [two: string, letter: string, three: string, province: string, colour?: Colour]
export type Car = 'paykan' | 'pride' | 'pickup'
const wide = 512,
  tall = 112
const list: Record<'home' | 'work' | 'taxi' | 'office', Number_[]> = {
  home: [
    ['۴۷', 'ب', '۳۸۲', '۷۴'], ['۲۵', 'ج', '۶۱۴', '۳۶'], ['۶۸', 'د', '۲۹۷', '۱۲'], ['۱۳', 'س', '۸۴۵', '۴۲'], ['۹۲', 'ص', '۱۷۶', '۳۲'], ['۵۴', 'ط', '۷۲۳', '۷۴'],
    ['۳۱', 'ق', '۴۵۸', '۳۶'], ['۷۶', 'ل', '۹۳۱', '۱۲'], ['۱۸', 'م', '۵۶۴', '۴۲'], ['۸۵', 'ن', '۲۱۹', '۳۲'], ['۲۹', 'و', '۶۷۳', '۷۴'], ['۶۳', 'ه', '۱۴۸', '۳۶'],
  ],
  work: [['۳۸', 'ع', '۵۲۶', '۷۴', 'yellow'], ['۷۱', 'ع', '۹۴۳', '۱۲', 'yellow'], ['۴۴', 'ع', '۱۸۷', '۳۲', 'yellow']],
  taxi: [['۵۲', 'ت', '۳۶۴', '۴۲', 'yellow'], ['۱۶', 'ت', '۷۵۹', '۱۲', 'yellow']],
  office: [['۱۱', 'الف', '۴۱۴', '۱۲', 'red']],
}
const all = Object.values(list).flat()
const rows = Math.ceil(all.length / 2)

function paint() {
  const c = document.createElement('canvas')
  c.width = wide * 2
  c.height = rows * tall
  const p = c.getContext('2d')!
  p.textAlign = 'center'
  p.textBaseline = 'middle'
  all.forEach(([two, letter, three, province, colour = 'white'], i) => {
    p.save()
    p.translate((i % 2) * wide, Math.floor(i / 2) * tall)
    const ink = colour === 'red' ? '#ffffff' : '#0c0c0e'
    p.fillStyle = '#17181b'
    p.fillRect(0, 0, wide, tall)
    p.fillStyle = { white: '#f4f4ef', yellow: '#f2b91d', red: '#b3161b' }[colour]
    p.beginPath()
    p.roundRect(5, 5, wide - 10, tall - 10, 9)
    p.fill()
    p.strokeStyle = ink
    p.lineWidth = 3
    p.beginPath()
    p.roundRect(9, 9, wide - 18, tall - 18, 7)
    p.stroke()
    // The band at the left, the same for every country that reads it.
    p.fillStyle = '#123f9b'
    p.beginPath()
    p.roundRect(9, 9, 48, tall - 18, [7, 0, 0, 7])
    p.fill()
    ;['#239f40', '#ffffff', '#da0000'].forEach((f, k) => {
      p.fillStyle = f
      p.fillRect(16, 17 + k * 8, 34, 8)
    })
    p.fillStyle = '#da0000'
    p.beginPath()
    p.arc(33, 29, 2.6, 0, 7)
    p.fill()
    p.direction = 'ltr'
    p.fillStyle = '#ffffff'
    p.font = '700 15px Arial, "Liberation Sans", sans-serif'
    p.textAlign = 'left'
    p.fillText('I.R.', 15, 69)
    p.fillText('IRAN', 15, 87, 38)
    p.textAlign = 'center'
    p.fillStyle = ink
    const font = '"Vazirmatn Variable", Tahoma, sans-serif'
    p.font = '800 78px ' + font
    p.fillText(two, 112, 62)
    p.font = `800 ${letter.length > 1 ? 42 : 60}px ${font}`
    p.fillText(letter, 206, 52)
    p.font = '800 78px ' + font
    p.fillText(three, 318, 62)
    // The province stands apart, under the name of the country.
    p.fillRect(405, 9, 3, tall - 18)
    p.font = '800 25px ' + font
    p.direction = 'rtl'
    p.fillText('ایران', 454, 27)
    p.font = '800 56px ' + font
    p.fillText(province, 454, 74)
    p.restore()
  })
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 8
  return t
}

// Where tools/houses.py screwed the plates on: how far out, how high, how wide.
const spots: Record<Car, [x: number, y: number, w: number][]> = {
  paykan: [[2.072, 0.43, 0.5], [-2.072, 0.43, 0.5]],
  pride: [[1.932, 0.42, 0.5], [-1.822, 0.67, 0.46]],
  pickup: [[2.082, 0.46, 0.5], [-2.112, 0.42, 0.5]],
}
export type Parked = { name: Car; matrix: T.Matrix4; taxi: boolean; light: T.Color; from: T.Vector3 }
export function createPlates(scene: T.Scene, cars: Parked[], cloth: (map: T.Texture, relief: T.Texture) => T.Material) {
  const flat = new T.DataTexture(new Uint8Array([128, 128, 255, 120]), 1, 1)
  flat.needsUpdate = true
  const material = cloth(paint(), flat)
  const used = { home: 0, work: 0, taxi: 0, office: 0 }
  function build(some: Parked[], office = false) {
    const data = { position: [] as number[], normal: [] as number[], uv: [] as number[], tone: [] as number[], lamp: [] as number[], from: [] as number[] }
    const index: number[] = []
    const v = new T.Vector3()
    for (const q of some) {
      const kind = office ? 'office' : q.taxi ? 'taxi' : q.name === 'pickup' ? 'work' : 'home'
      const i = all.indexOf(list[kind][used[kind]++ % list[kind].length])
      for (const [x, y, w] of spots[q.name]) {
        const out = Math.sign(x),
          h = (w * tall) / wide + 0.012,
          first = data.position.length / 3
        const n = v.set(out, 0, 0).transformDirection(q.matrix).clone()
        const f = 0.3 + 0.7 * Math.max(0, n.dot(q.from))
        for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
          // Seen from outside, the band is always on the left.
          v.set(x, y + (b - 0.5) * h, -out * (a - 0.5) * w).applyMatrix4(q.matrix)
          data.position.push(v.x, v.y, v.z)
          data.normal.push(n.x, n.y, n.z)
          data.uv.push(((i % 2) + a) / 2, 1 - (Math.floor(i / 2) + 1 - b) / rows)
          data.tone.push(1, 1, 1)
          data.lamp.push(q.light.r * f, q.light.g * f, q.light.b * f, 1)
          data.from.push(q.from.x, q.from.y, q.from.z, 0)
        }
        index.push(first, first + 1, first + 2, first, first + 2, first + 3)
      }
    }
    const geo = new T.BufferGeometry()
    for (const [name, a] of Object.entries(data)) geo.setAttribute(name, new T.Float32BufferAttribute(a, name === 'uv' ? 2 : name === 'lamp' || name === 'from' ? 4 : 3))
    geo.setIndex(index)
    return new T.Mesh(geo, material)
  }
  const parked = build(cars)
  parked.name = 'plain:plates'
  scene.add(parked)
  return {
    /** The lorry of the heating office wears red. */
    office: () => build([{ name: 'pickup', matrix: new T.Matrix4(), taxi: false, light: new T.Color(0.5, 0.45, 0.38), from: new T.Vector3() }], true),
  }
}
