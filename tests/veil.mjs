// Draws the town twice from many spots, with and without leaving out what the
// houses hide. Both pictures must be the same. Needs npm run dev.
// Run: node tests/veil.mjs [first] [count]
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const [first, count] = [+(process.argv[2] ?? 0), +(process.argv[3] ?? 40)]
const b = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const p = await b.newPage({ viewport: { width: 320, height: 160 } })
await p.route('**/blank', (r) => r.fulfill({ contentType: 'text/html', body: '<body style="margin:0"><canvas id="world" style="width:100vw;height:100vh;display:block"></canvas>' }))
await p.goto((process.env.URL || 'http://localhost:5188/') + 'blank')
const bad = await p.evaluate(async ([first, count]) => {
  const { createView } = await import('/src/view.ts'), { createCity } = await import('/src/story/city.ts'), W = await import('/src/story/world.ts'), S = await import('/src/story/street.ts')
  const v = await createView(document.getElementById('world'), false)
  v.resize(false)
  const city = createCity(v.renderer, v.camera, v.share.m, v.share.actor, v.share.environment, await (await import('/src/story/people.ts')).loadPortraits(), await (await import('/src/story/homes.ts')).loadKit(), await (await import('/src/story/skyline.ts')).loadSkyline())
  const gl = v.renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight
  let s = 7
  const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
  const free = []
  for (let i = 0; i < W.grid.nx * W.grid.nz; i++) { const q = W.cellPoint(i); if (!W.solids.some((o) => !o.ghost && o.y0 < 1.6 && Math.abs(q.x - o.x) < o.w / 2 + 0.27 && Math.abs(q.z - o.z) < o.d / 2 + 0.27)) free.push(q) }
  const out = [],
    sums = new Set()
  for (let n = 0; n < first + count; n++) {
    // Only where one can walk to. Some free cells lie sealed inside a block.
    if (n === 0) for (let i = free.length; i--; ) if (!W.route({ x: 0, z: 0 }, free[i])?.length) free.splice(i, 1)
    const a = free[Math.floor(rnd() * free.length)], yaw = rnd() * 6.283
    if (n < first) continue
    const shot = (on) => {
      if (on) window.__LIFTED__ = true
      else delete window.__LIFTED__
      const g = new S.Street(() => {}, { ...S.freshSave(), chapter: 2, step: 3 }, () => {}, 5)
      g.mode = 'play'
      g.guards = []
      Object.assign(g.player, { x: a.x, z: a.z, yaw, pitch: 0 })
      city.reset()
      city.draw(g, 0, a.x, a.z)
      const d = new Uint8Array(w * h * 4)
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, d)
      return d
    }
    const A = shot(true), B = shot(false)
    let sum = 0
    for (let i = 0; i < A.length; i += 40) sum += A[i]
    sums.add(sum)
    let miss = 0
    for (let i = 0; i < A.length; i += 4) if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 40) miss++
    if (miss > w * h * 0.0004) out.push([+a.x.toFixed(1), +a.z.toFixed(1), +yaw.toFixed(2), miss])
  }
  // The camera really went somewhere else each time.
  if (sums.size < count * 0.9) throw Error('only ' + sums.size + ' different views')
  return out
}, [first, count])
await b.close()
console.log(`veil ${first}+${count}:`, bad.length ? JSON.stringify(bad) : 'same picture everywhere')
assert.ok(bad.length <= count * 0.02, 'something in sight was left out')
