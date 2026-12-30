// Turns every page of the story in the real page: each step, scene, line, choice,
// board, fall and ending is shown for a moment. Any error or a button that no
// thumb can reach fails it. Needs npm run dev.
// Run: node tests/pages.mjs [first chapter] [last chapter] [width,height]
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const [from, to] = [+(process.argv[2] ?? 0), +(process.argv[3] ?? 99)]
const [width, height] = (process.argv[4] ?? '568,320').split(',').map(Number)
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] })
const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true })
const page = await context.newPage()
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
await page.addInitScript(() => {
  if (self !== top) return
  localStorage['jacket.weak.v2'] = '1'
  localStorage['jacket.story.v1'] = JSON.stringify({ chapter: 1, best: 15, step: 0, oranges: [], flags: [], endings: [], edition: 3 })
})
await page.goto(process.env.URL || 'http://localhost:5188/?qa')
await page.waitForSelector('#loading', { state: 'detached', timeout: 60_000 })
await page.tap('#title [data-do=story]')
await page.waitForFunction(() => window.__STORY__, undefined, { timeout: 60_000 })
const notes = await page.evaluate(async ([from, to]) => {
  const { chapters } = await import('/src/story/chapters.ts')
  const s = __STORY__,
    out = [],
    seen = new Set()
  const frames = (n) => new Promise((r) => { const f = () => (n-- > 0 ? requestAnimationFrame(f) : r()); f() })
  // What can be pressed must be on the screen, or in something that scrolls.
  const check = (where) => {
    for (const b of document.querySelectorAll('#ui button')) {
      const q = b.getBoundingClientRect()
      if (!q.width || getComputedStyle(b).visibility === 'hidden') continue
      const scroll = b.closest('#panel')
      const box = scroll ? { left: scroll.getBoundingClientRect().left, right: scroll.getBoundingClientRect().right, top: -1e4, bottom: 1e4 } : { left: 0, top: 0, right: innerWidth, bottom: innerHeight }
      if (q.left < box.left - 2 || q.right > box.right + 2 || q.top < box.top - 2 || q.bottom > box.bottom + 2) {
        const key = (b.dataset.do ?? b.id) + ' off the screen'
        if (!seen.has(key)) seen.add(key), out.push(where + ': ' + key + ' ' + [q.left, q.top, q.right, q.bottom].map(Math.round))
      }
    }
    if (document.documentElement.scrollWidth > innerWidth + 1) out.push(where + ': page is too wide')
  }
  for (let c = from; c <= Math.min(to, chapters.length - 1); c++) {
    s.act('chapter-' + c)
    await frames(2)
    for (let turns = 0; turns < 400; turns++) {
      const g = s.street
      if (g.save.chapter !== c || g.mode === 'finale') break
      const where = `${c}:${g.save.step}:${g.step.t}:${g.mode}`
      await frames(g.mode === 'game' ? 3 : 1)
      check(where)
      if (!document.getElementById('ui').textContent.trim()) out.push(where + ': empty screen')
      if (g.mode === 'scene') g.nextShot()
      else if (g.mode === 'talk') g.nextLine()
      else if (g.mode === 'choice') {
        if (!document.querySelector('[data-do="option-0"]')) out.push(where + ': no choices')
        s.act('option-0')
      } else if (g.mode === 'game') {
        if (!document.querySelector('.puzzle')) out.push(where + ': no board')
        g.solved(true)
      } else if (g.mode === 'fallen') s.act('recover')
      else if (g.mode === 'card') g.mode = 'play'
      else if (g.mode === 'play') {
        if (g.step.t === 'use' && g.step.game && !g.__played) {
          g.__played = g.step
          g.mode = 'game'
        } else if (g.step.t === 'choice') g.mode = 'choice'
        else {
          g.__played = null
          g.advance()
        }
      }
      s.sync()
    }
    if (s.street.mode === 'finale') {
      await frames(3)
      check(c + ':finale')
    }
  }
  return out
}, [from, to])
await browser.close()
console.log(`pages ${from}-${to} at ${width}x${height}:`, errors.length || notes.length ? [...new Set(errors), ...notes].join('\n  ') : 'all fine')
assert.equal(errors.length + notes.length, 0)
