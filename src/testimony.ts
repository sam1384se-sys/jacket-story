import * as T from 'three'
import { canvas, box, pipe, paint, mesh, cyl, iron, brass, pi, plane, ball } from './kit'

export const inscription = ['اگه کمتر مصرف می‌کردی', 'الان اون نوزاد زنده بود']
// Draw whole RTL runs. Splitting them into glyphs breaks Persian shaping.
function plaster(rnd: () => number) {
  return canvas(2048, 896, (c) => {
    c.fillStyle = '#354453'
    c.fillRect(0, 0, 2048, 896)
    // Mottled plaster with traces of rain below the cap.
    for (let i = 0; i < 5700; i++) {
      const x = rnd() * 2048,
        y = rnd() * 896,
        r = rnd() ** 3 * 119 + 3
      const stain = c.createRadialGradient(x, y, 0, x, y, r)
      stain.addColorStop(0, rnd() < 0.56 ? '#0c172317' : '#d4d1c313')
      stain.addColorStop(1, '#27323a00')
      c.fillStyle = stain
      c.fillRect(x - r, y - r, 2 * r, 2 * r)
    }
    for (let i = 0; i < 420; i++) {
      c.fillStyle = rnd() < 0.5 ? '#1a272f1c' : '#c5cbc818'
      c.fillRect(rnd() * 2048, 0, 1 + rnd() * 9, 25 + 500 * rnd() ** 3)
    }
    for (let i = 0; i < 22; i++) {
      let x = rnd() * 2048,
        y = rnd() < 0.52 ? 0 : 896,
        dir = y ? -1 : 1
      c.beginPath()
      c.moveTo(x, y)
      const vel = rnd() * 12 - 6
      for (let j = 0; j < 25; j++) {
        x += vel + 20 * rnd() - 10
        y += dir * rnd() * 17
        c.lineTo(x, y)
      }
      c.lineWidth = 1.8
      c.strokeStyle = '#0e192663'
      c.stroke()
    }
    const mask = document.createElement('canvas')
    mask.width = 2048
    mask.height = 896
    const ctx = mask.getContext('2d')!
    ctx.direction = 'rtl'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#fff'
    for (const [i, line] of inscription.entries()) {
      ctx.save()
      ctx.font = '800 224px "Vazirmatn Variable",Tahoma,sans-serif'
      ctx.translate(i ? 979 : 1058, i ? 573 : 285)
      ctx.rotate(i ? -0.023 : 0.018)
      ctx.scale((i ? 1740 : 1840) / ctx.measureText(line).width, 1.065)
      ctx.fillText(line, 0, 0)
      ctx.restore()
    }
    const alpha = ctx.getImageData(0, 0, 2048, 896).data
    // Paint catches in the pits. Overspray is sampled from the actual stencil.
    c.fillStyle = '#e5e1cea2'
    for (let j = 0; j < 142000; j++) {
      const x = Math.floor(2048 * rnd()),
        y = Math.floor(896 * rnd())
      if (!alpha[(x + y * 2048) * 4 + 3]) continue
      const a = rnd() * 2 * pi,
        r = 5 + 51 * rnd() ** 3
      c.fillRect(x + r * cos(a), y + r * sin(a), 1 + rnd() * 2, 1 + rnd() * 2)
    }
    let drops = 0
    for (let i = 0; i < 18000 && drops < 45; i++) {
      const x = Math.floor(2010 * rnd()),
        y = Math.floor(824 * rnd()),
        idx = (x + y * 2048) * 4 + 3
      if (alpha[idx] > 190 && !alpha[idx + 2048 * 4 * 3]) {
        const d = rnd() ** 2 * 69 + 7
        c.fillStyle = '#d0d1c4b3'
        c.fillRect(x, y - 1, 1.5 + rnd() * 3, d)
        c.beginPath()
        c.arc(x + 1.5, y + d, 2.1, 0, pi * 2)
        c.fill()
        drops++
      }
    }
    c.save()
    c.shadowBlur = 8
    c.shadowColor = '#dfdbcd8f'
    c.globalAlpha = 0.89
    for (let x = 0; x < 2048; x++)
      c.drawImage(
        mask,
        x,
        0,
        1,
        896,
        x,
        Math.round(4 * sin(x * 0.018) + 1.8 * sin(x * 0.064) + 8 * cos(x * 0.009) + rnd() * 2),
        1,
        896,
      )
    c.restore()
    const image = c.getImageData(0, 0, 2048, 896)
    for (let j = 0; j < image.data.length; j += 4) {
      const grain = (rnd() - 0.5) * 32 - (rnd() < 0.043 ? rnd() * 121 : 0)
      for (let i = 0; i < 3; i++) image.data[j + i] += grain
    }
    c.putImageData(image, 0, 0)
  })
}
const { sin, cos } = Math
function banner(rnd: () => number) {
  return canvas(924, 528, (c) => {
    for (const [i, color] of ['#179759', '#fcf9e8', '#c52b3b'].entries()) {
      c.fillStyle = color
      c.fillRect(0, 176 * i, 924, 176)
    }
    c.fillStyle = '#f2f3e7'
    c.textAlign = 'center'
    c.direction = 'rtl'
    c.font = '900 17px "Vazirmatn Variable",Tahoma'
    for (const y of [169, 371]) {
      for (let i = 0; i < 11; i++) {
        c.fillText('الله اکبر', 42 + 84 * i, y, 78)
        c.fillRect(i * 84 + 4, y - 17, 76, 2)
        for (let j = 0; j < 10; j++) c.fillRect(i * 84 + 4 + j * 8, y + 3, 5, 3)
      }
    }
    // The four crescents and central sword of the tricolour.
    c.save()
    c.translate(462, 264)
    c.fillStyle = '#bb2338'
    for (const dir of [-1, 1]) {
      c.save()
      c.scale(dir, 1)
      for (const outline of [
        'M26 -56 C79 -53 89 15 49 44 C68 11 61 -34 26 -56Z',
        'M10 -56 C61 -23 35 45 -23 56 C43 59 73 -24 10 -56Z',
        'M0 -60 Q14 -50 18 -71 Q8 -60 0 -71Z',
      ])
        c.fill(new Path2D(outline))
      c.restore()
    }
    c.fill(new Path2D('M0 -55 L8 -46 L5 46 L0 62 L-5 46 L-8 -46Z'))
    c.restore()
    for (let i = 0; i < 35000; i++) {
      c.fillStyle = i % 2 ? '#b4ceea55' : '#ffffff6e'
      c.fillRect(924 * rnd(), 528 * rnd(), 1 + rnd() * 2, 1)
    }
    for (let j = 0; j < 924; j++) {
      c.fillStyle = '#dde6f0a1'
      c.fillRect(j, 0, 1, 6 + sin(j * 0.036) * 4 + 12 * rnd())
      c.fillRect(j, 528, 1, -10 - 20 * rnd() ** 3)
    }
  })
}
// Pack plaster, fabric and the ground into one GPU texture.
function ground(c: CanvasRenderingContext2D, rnd: () => number) {
  const w = 1100,
    h = 620
  c.fillStyle = '#c8d3e1'
  c.fillRect(0, 0, w, h)
  const dab = (x: number, y: number, rx: number, ry: number, ink: string, rotation = 0) => {
    c.save()
    c.translate(x, y)
    c.rotate(rotation)
    c.scale(rx, ry)
    const fall = c.createRadialGradient(0, 0, 0, 0, 0, 1)
    fall.addColorStop(0, ink)
    fall.addColorStop(1, '#4c637300')
    c.fillStyle = fall
    c.fillRect(-1, -1, 2, 2)
    c.restore()
  }
  for (let i = 0; i < 4400; i++) {
    const x = rnd() * w,
      y = rnd() * h
    dab(x, y, rnd() * 81 + 6, 4 + rnd() * 24, rnd() < 0.52 ? '#4453711c' : '#ffffff26', -0.24 + 0.31 * rnd())
  }
  for (let i = 0; i < 12500; i++) {
    const u = rnd(),
      a = i % 2 ? 1 : -1
    const x = (a < 0 ? 398 : 760) + a * 250 * u + rnd() ** 2 * 90
    const y = (a < 0 ? 317 : 230) + u * 83 + (rnd() + rnd() - 1) * 74
    dab(x, y, 1 + rnd() ** 2 * 20, rnd() * 6 + 0.5, i % 4 ? '#374f6c49' : '#ffffff66', 0.28)
  }
  // Occlusion at the walls and isolated warm light from the streetlamp.
  for (let i = 0; i < 2; i++) {
    dab(i * w, h / 2, 124, h, '#182634c4')
    dab(w * 0.5, i * h, w, 136, '#202d44c4')
  }
  dab(618, 138, 221, 166, '#ffcd9194')
  dab(664, 146, 61, 23, '#112338c0')
  dab(346, 302, 96, 52, '#132238ac')
  for (let i = 0; i < 17; i++) {
    const a = i / 16
    const x = 940 - 283 * a + (i % 2 ? 8 : -8)
    const y = 527 - 342 * a - 57 * sin(a * 3)
    dab(x, y + 3, 9, 15, '#ecf3ff93', -0.72)
    dab(x, y, 8, 13, '#34506da2', -0.72)
    dab(x + 7, y + 9, 6, 6, '#3b496abc', -0.72)
  }
  const pic = c.getImageData(0, 0, w, h)
  for (let j = 0; j < pic.data.length; j += 4) {
    const shade = 24 * (rnd() - 0.5) + 38 * (rnd() - 0.5) * (rnd() < 0.12 ? 1 : 0)
    for (let k = 0; k < 3; k++) pic.data[j + k] += shade
  }
  c.putImageData(pic, 0, 0)
}

export function testimony(g: T.Group, rnd: () => number, ice: T.Material) {
  const mural = canvas(2048, 1536, (c) => {
    c.drawImage(plaster(rnd).image, 0, 0)
    c.drawImage(banner(rnd).image, 0, 920)
    c.save()
    c.translate(940, 912)
    // getImageData ignores transforms, so draw the snow into a local canvas.
    c.drawImage(canvas(1100, 620, (c) => ground(c, rnd)).image, 0, 0)
    c.restore()
  })
  function area(geo: T.BufferGeometry, x: number, y: number, w: number, h: number) {
    const uv = geo.attributes.uv
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, (x + uv.getX(i) * w) / 2048, 1 - (y + (1 - uv.getY(i)) * h) / 1536)
  }
  const bed = paint(0xe3ebfa, 0.643, 0, {
    map: mural,
    bumpMap: mural,
    bumpScale: 0.008,
    emissiveMap: mural,
    emissive: 0x182c49,
  })
  const drifts = new T.PlaneGeometry(12.44, 8.36, 104, 68)
  const snow = drifts.attributes.position
  for (let i = 0; i < snow.count; i++) {
    const x = snow.getX(i),
      z = snow.getY(i)
    const edge = Math.min(6.1 - Math.abs(x), 3.91 - Math.abs(z))
    const h = 0.024 * sin(5 * x + 3 * z) + 0.047 * cos(z * 5 - x * 2) + 0.21 + 0.052 * sin(x * 4)
    snow.setZ(i, h * Math.exp(-(Math.max(0, edge) ** 2) / 0.27) + 0.003 * sin(3 * x + 2 * z) - 0.006)
  }
  drifts.computeVertexNormals()
  area(drifts, 945, 917, 1090, 610)
  mesh(g, bed, drifts, 0, 0, -14).rotation.x = -pi / 2
  const concrete = paint(0xffffff, 0.92, 0, {
    map: mural,
    emissive: 0x94a3b1,
    emissiveMap: mural,
    emissiveIntensity: 0.37,
  })
  area(plane(g, concrete, -2.34, 1.562, -17.824, 5.88, 2.59).geometry, 6, 6, 2036, 884)
  for (const start of [-5.28, -3.95, -1.11, 0.6]) {
    for (let i = 0; i < 4; i++)
      cyl(g, ice, start + 0.1 * rnd(), 2.79 + 0.062 * rnd(), -17.693, 0.019, 0.001, 0.11 + 0.17 * rnd(), 5)
  }
  const material = paint(0xffffff, 0.82, 0, {
    map: mural,
    side: T.DoubleSide,
    emissive: 0xbad0e5,
    emissiveIntensity: 0.28,
  })
  material.emissiveMap = material.map
  const pole = 2.79
  cyl(g, iron, pole, 1.69, -17.42, 0.03, 0.039, 3.38, 10)
  ball(g, brass, pole, 3.403, -17.42, 0.063)
  for (const h of [0.35, 1.55, 2.79]) box(g, iron, pole, h, -17.64, 0.074, 0.064, 0.48)
  function fold(u: number, v: number): [number, number, number] {
    const a = u * pi * 9 - v * 1.53
    return [
      pole + 1.96 * u - 0.059 * sin(v * 2.8) * u,
      3.181 - 1.185 * v - 0.343 * u - 0.153 * sin(pi * u) + 0.041 * sin(a) * u,
      -17.38 + 0.092 * sin(a) * (0.47 + 0.53 * u) + 0.048 * sin(1.8 * a + 0.4 * v) + 0.143 * u + 0.068 * v,
    ]
  }
  const geo = new T.PlaneGeometry(2, 1, 66, 32),
    pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) pos.setXYZ(i, ...fold((i % 67) / 66, Math.floor(i / 67) / 32))
  area(geo, 4, 924, 916, 520)
  geo.computeVertexNormals()
  mesh(g, material, geo)
  for (const top of [0, 1]) {
    pipe(
      g,
      top ? ice : 0xd6e6f2,
      top ? 0.012 : 0.025,
      Array.from({ length: 47 }, (_, i) => fold(i / 46, top)),
      56,
    )
  }
  for (let i = 0; i < 45; i++) {
    const [x, y, z] = fold(rnd(), 1),
      h = 0.013 + 0.178 * rnd() ** 3
    cyl(g, ice, x, y - h * 0.48, z, 0.009 + 0.01 * rnd(), 0.001, h, 6)
  }
}
