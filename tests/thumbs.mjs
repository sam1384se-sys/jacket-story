// Solves every puzzle, at every level, with the buttons of a controller and nothing else.
// Needs npm run dev. Run: node tests/thumbs.mjs
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--mute-audio'] })
const kinds = process.argv.slice(2).length ? process.argv.slice(2) : ['pipes', 'fuse', 'valve', 'code', 'lock', 'tune', 'memory:0', 'memory:1', 'memory:2']
const solve = async (name) => {
  const [kind, only] = name.split(':')
  const page = await (await browser.newContext({ viewport: { width: 1920, height: 1080 } })).newPage()
  page.on('pageerror', (e) => console.log(kind, e.message))
  await page.route('**/blank', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><html dir="rtl"><body><div id="ui"><div id="main" hidden></div><div id="overlay"><section id="panel"><div id="board"></div><nav><button data-do="leave">x</button></nav></section></div></div>' }))
  await page.goto((process.env.URL || 'http://localhost:5188/') + 'blank')
  return page.evaluate(async ([kind, only]) => {
    await import('/src/ui.css')
    await import('/src/story/story.css')
    const { openBoard } = await import('/src/story/board.ts')
    const { createPad } = await import('/src/pad.ts')
    const p = { index: 0, connected: true, id: 'STANDARD GAMEPAD 054c', mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 18 }, () => ({ pressed: false, value: 0 })) }
    navigator.getGamepads = () => [p]
    const no = () => {}
    const pad = createPad({ live: () => false, reading: () => '', use: no, drink: no, chart: no, next: no, pan: no, pause: no, back: no, seen: no })
    const out = []
    for (const level of only ? [+only] : [0, 1, 2]) {
      const h = document.getElementById('board')
      let done = false,
        t = 0
      const tick = openBoard(h, kind, level, no, () => (done = true))
      const step = (dt = 1 / 60) => (pad.poll(dt), tick(dt), (t += dt))
      const hold = (n, on) => (p.buttons[n] = { pressed: on, value: +on })
      const tap = (n) => { hold(n, true); step(); step(); hold(n, false); step(); step() }
      const at = () => document.querySelector('.aimed')
      // The frame walks with the arrows, the way a thumb would.
      const go = (el) => {
        for (let i = 0; i < 60 && at() !== el; i++) {
          if (!at()) { tap(12); continue }
          const a = at().getBoundingClientRect(), b = el.getBoundingClientRect(),
            x = b.x + b.width / 2 - a.x - a.width / 2, y = b.y + b.height / 2 - a.y - a.height / 2
          tap(at().type === 'range' || Math.abs(y) > 24 ? (y > 0 ? 13 : 12) : x > 0 ? 15 : 14)
        }
        if (at() !== el) throw Error(kind + ' ' + level + ': cannot get to ' + el.outerHTML.slice(0, 80))
      }
      const push = (el) => { go(el); tap(0) }
      const rest = (ms) => new Promise((r) => setTimeout(r, ms))
      const solved = () => h.classList.contains('solved')
      const latin = (s) => +[...s].map((c) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).filter((n) => n >= 0).join('')
      if (kind === 'tune') {
        const dials = [...h.querySelectorAll('input')],
          clear = () => parseFloat(h.querySelector('.clear em').style.width)
        // Turn while it gets clearer, dial by dial, then keep following it.
        for (let round = 0; round < 40 && !solved(); round++)
          for (const d of dials) {
            go(d)
            for (const way of [15, 14]) {
              for (let i = 0; i < 60 && !solved(); i++) {
                const was = clear()
                tap(way)
                if (clear() <= was) { tap(29 - way); break }
              }
            }
          }
      }
      if (kind === 'valve') {
        go(h.querySelector('.press'))
        while (t < 90 && !solved()) {
          const g = h.querySelector('.green'), n = h.querySelector('.needle'), a = +n.style.transform.slice(7).replace('rad)', '')
          const m = g.getPointAtLength((g.getTotalLength?.() ?? 0) / 2)
          hold(0, a < Math.atan2(m.x - 120, 100 - m.y))
          step()
        }
        hold(0, false); step()
      }
      if (kind === 'lock') {
        go(h.querySelector('.press'))
        while (t < 90 && !solved()) {
          step()
          const n = h.querySelector('.notch'), m = n.getPointAtLength(n.getTotalLength() / 2), a = parseFloat(h.querySelector('.needle').style.transform.slice(7)), w = Math.atan2(m.x - 100, 84 - m.y)
          if (Math.abs(Math.atan2(Math.sin(a - w), Math.cos(a - w))) < 0.09) tap(0)
        }
      }
      if (kind === 'fuse') {
        const b = [...h.querySelectorAll('.breakers button')], v = b.map((x) => latin(x.textContent)), need = latin(h.querySelector('.load b').textContent)
        for (let m = 1; m < 1 << v.length; m++) if (v.reduce((s, a, i) => s + ((m >> i) & 1 ? a : 0), 0) === need) { b.forEach((x, i) => (m >> i) & 1 && push(x)); break }
      }
      if (kind === 'pipes') {
        // Water runs as far as it can: try the turns of one tile after the other.
        const tiles = [...h.querySelectorAll('[data-i]')], W = Math.round((h.querySelector('svg').viewBox.baseVal.width - 32) / 56), H = tiles.length / W
        const arms = tiles.map((x) => { const d = x.querySelector('.shell').getAttribute('d'); return +d.includes('V-28') | (+/H28/.test(d) << 1) | (+/V28/.test(d) << 2) | (+d.includes('H-28') << 3) })
        const y0 = Math.round((+h.querySelector('.end').getAttribute('transform').match(/ (\d+)/)[1] - 28) / 56), y1 = Math.round((+h.querySelector('.sink').getAttribute('transform').match(/ (\d+)/)[1] - 28) / 56)
        const spin = (m, n) => { while (n--) m = ((m << 1) | (m >> 3)) & 15; return m }
        const find = (x, y, from, path, seen) => {
          if (x === W) return from === 3 && y === y1 ? path : null
          if (x < 0 || y < 0 || y >= H || seen.has(y * W + x)) return null
          const i = y * W + x
          for (let n = 0; n < 4; n++) {
            const m = spin(arms[i], n)
            if (!((m >> from) & 1)) continue
            for (let k = 0; k < 4; k++) if (k !== from && (m >> k) & 1) {
              const r = find(x + [0, 1, 0, -1][k], y + [-1, 0, 1, 0][k], (k + 2) % 4, [...path, [i, n]], new Set([...seen, i]))
              if (r) return r
            }
          }
          return null
        }
        for (const [i, n] of find(0, y0, 3, [], new Set()) ?? []) for (let k = 0; k < n && !solved(); k++) push(tiles[i])
      }
      if (kind === 'code') {
        const n = h.querySelectorAll('.slots b').length, max = h.querySelectorAll('.digits button').length - 1
        let left = [[]]
        for (let i = 0; i < n; i++) left = left.flatMap((l) => Array.from({ length: max }, (_, d) => d + 1).filter((d) => !l.includes(d)).map((d) => [...l, d]))
        const mark = (s, g) => { const green = g.filter((d, i) => s[i] === d).length; return green * 10 + g.filter((d) => s.includes(d)).length - green }
        while (!solved() && left.length) {
          const g = left[0]
          for (const d of g) push(h.querySelector(`[data-n="${d}"]`))
          if (solved()) break
          const e = h.querySelector('.tries em'), m = e.querySelectorAll('.green').length * 10 + e.querySelectorAll('.amber').length
          left = left.filter((s) => s !== g && mark(s, g) === m)
          await rest(400)
        }
      }
      if (kind === 'memory') {
        const b = [...h.querySelectorAll('[data-i]')]
        let list = [], was = null
        // Its lights go out by the wall clock.
        const start = performance.now()
        let last = start
        while (!solved() && performance.now() - start < 50000) {
          await rest(12)
          step((performance.now() - last) / 1000)
          last = performance.now()
          const lit = b.findIndex((x) => x.classList.contains('lit'))
          if (h.classList.contains('watch')) { if (lit >= 0 && lit !== was) list.push(lit); was = lit < 0 ? null : lit; continue }
          if (!list.length) continue
          for (const n of list) { push(b[n]); if (solved()) break }
          list = []; was = null
          await rest(360)
          last = performance.now()
        }
      }
      const good = solved()
      await rest(650)
      out.push(good && done ? `${t.toFixed(0)}s` : 'FAILED')
    }
    return out
  }, [kind, only])
}
const all = await Promise.all(kinds.map((k) => solve(k).catch((e) => ['FAILED ' + e.message.split('\n')[0]])))
await browser.close()
kinds.forEach((k, i) => console.log(k.padEnd(9), all[i].join(' ')))
assert.ok(!all.flat().some((r) => /FAILED/.test(r)))
