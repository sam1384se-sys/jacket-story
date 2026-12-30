// Solves the live puzzle boards through their own controls. Needs npm run dev.
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)('playwright')
const b = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : { channel: 'chromium' })
const p = await (await b.newContext({ viewport: { width: 480, height: 300 } })).newPage()
await p.route('**/blank', (r) => r.fulfill({ contentType: 'text/html', body: '<body><div id="h"></div>' })); await p.goto((process.env.URL || 'http://localhost:5188/') + 'blank')
// Real DOM boards, driven by their own controls.
const out = await p.evaluate(async () => {
  const { openBoard } = await import('/src/story/board.ts'), out = {}
  const down = (e) => e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1 }))
  const setCap = Element.prototype.setPointerCapture; Element.prototype.setPointerCapture = () => {}
  for (const kind of ['valve', 'lock', 'memory', 'fuse', 'code', 'tune', 'tune', 'tune', 'tune', 'tune', 'tune']) {
    const h = document.getElementById('h'); let done = false
    const tick = openBoard(h, kind, 1, () => {}, () => (done = true)); const t0 = performance.now(); let lit = []
    let t = 0, open = false, was = null
    while (t < 60 && !h.classList.contains('solved')) {
      tick(1 / 60); t += 1 / 60
      if (kind === 'valve') { const a = +h.querySelector('.needle').style.transform.slice(7).replace('rad)', ''); const want = a < 0; if (want !== open) { open = want; h.querySelector('.press').dispatchEvent(new PointerEvent(want ? 'pointerdown' : 'pointerup', { bubbles: true, pointerId: 1 })) } }
      if (kind === 'lock') { const n = h.querySelector('.notch'), L = n.getTotalLength(), m = n.getPointAtLength(L / 2), a = parseFloat(h.querySelector('.needle').style.transform.slice(7)); const w = Math.atan2(m.x - 100, 84 - m.y); if (Math.abs(Math.atan2(Math.sin(a - w), Math.cos(a - w))) < 0.05) down(h.querySelector('.press')) }
      if (kind === 'memory') { const l = h.querySelector('.lit'); if (h.classList.contains('watch')) { if (l && l !== was) lit.push(l); was = l; if (t % 0.4 < 0.017) await new Promise(r => setTimeout(r, 340)) } else { was = null; const s = lit; lit = []; for (const x of s) down(x); await new Promise(r => setTimeout(r, 340)) } }
      if (kind === 'fuse') { const B = [...h.querySelectorAll('button')], v = B.map(x => +[...x.textContent].map(c => '۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).join('')), need = +[...h.querySelector('.load b').textContent].map(c => '۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).join(''); for (let m = 1; m < 1 << v.length; m++) if (v.reduce((s, a, i) => s + (m >> i & 1 ? a : 0), 0) === need) { B.forEach((x, i) => m >> i & 1 && down(x)); break } }
      if (kind === 'code') { const all = []; for (let a = 1; a < 6; a++) for (let c = 1; c < 6; c++) for (let d = 1; d < 6; d++) if (a !== c && c !== d && a !== d) all.push([a, c, d]); for (const g of all) { for (const d of g) h.querySelector(`[data-n="${d}"]`).click(); if (h.classList.contains('solved')) break; await new Promise(r => setTimeout(r, 385)) } }
      if (kind === 'tune' && t < 0.02) { const I = [...h.querySelectorAll('input')], bar = () => parseFloat(h.querySelector('.clear em').style.width); for (let k = 0; k < 2; k++) for (const x of I) { let best = 0, bv = -1; for (let v = 0; v <= 1; v += .02) { x.value = v; x.dispatchEvent(new Event('input')); tick(0.0001); if (bar() > bv) { bv = bar(); best = v } } x.value = best; x.dispatchEvent(new Event('input')) } }
    }
    if (/FAILED|no finish/.test(out[kind] ?? '')) continue
    out[kind] = h.classList.contains('solved') ? 'solved ' + t.toFixed(1) + 's' : 'FAILED'
    await new Promise(r => setTimeout(r, 700)); if (!done) out[kind] += ' no finish'
  }
  return out })
await b.close()
console.log(out)
if (Object.values(out).some((v) => /FAILED|no finish/.test(v))) process.exit(1)
