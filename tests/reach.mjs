// Can a thumb get everywhere? In every panel, at three screen sizes, the arrows of a
// controller must lead from any button to any other, and the sliders must turn.
// Needs npm run dev, with VITE_PS4=1 for the panels of the console.
// Run: node tests/reach.mjs [width,height …]
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const sizes = process.argv.slice(2).length ? process.argv.slice(2) : ['1920,1080', '568,320', '390,780']
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] })
async function visit(size) {
  const [width, height] = size.split(',').map(Number)
  const page = await (await browser.newContext({ viewport: { width, height } })).newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() => {
    localStorage['jacket.weak.v2'] ??= '1'
    localStorage['jacket.sixty.v2'] = '1'
    localStorage['jacket.story.v1'] ??= JSON.stringify({ chapter: 5, best: 16, step: 0, oranges: [], flags: ['out'], endings: ['warm'], edition: 3 })
    window.__PADS__ = [null]
    navigator.getGamepads = () => window.__PADS__
  })
  await page.goto(process.env.URL || 'http://localhost:5188/?qa')
  await page.waitForSelector('#loading', { state: 'detached', timeout: 60_000 })
  const out = await page.evaluate(async () => {
    const { createPad } = await import('/src/pad.ts')
    const notes = [],
      done = []
    const p = { index: 0, connected: true, id: 'STANDARD GAMEPAD 054c', mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 18 }, () => ({ pressed: false, value: 0 })) }
    const nothing = () => {}
    const own = createPad({ live: () => false, reading: () => '', use: nothing, drink: nothing, chart: nothing, next: nothing, pan: nothing, pause: nothing, back: nothing, seen: nothing })
    const at = () => document.querySelector('.aimed')
    const tap = (n) => {
      p.buttons[n] = { pressed: true, value: 1 }
      own.poll(0.5)
      p.buttons[n] = { pressed: false, value: 0 }
      own.poll(0.5)
    }
    const name = (el) => el?.dataset.do ?? (el?.id || (el?.dataset.i ? 'part ' + el.dataset.i : el?.dataset.n ? 'digit ' + el.dataset.n : el?.outerHTML.slice(0, 60)))
    // One flood from every button, with the arrows only, as fast as the page allows.
    const audit = (where) => {
      window.__PADS__ = [p]
      const host = document.getElementById('overlay').hidden ? document.getElementById('main') : document.getElementById('panel')
      const all = [...host.querySelectorAll('button:not(:disabled), input, textarea, a[href], svg [data-i]')].filter((el) => el.getBoundingClientRect().width && getComputedStyle(el).visibility !== 'hidden')
      if (!all.length) return void (notes.push(where + ': nothing to press'), (window.__PADS__ = [null]))
      tap(16 + 0)
      // L1 and R1 bring the frame to a wanted place.
      const goto = (el) => {
        for (let i = 0; i <= all.length && at() !== el; i++) tap(5)
        return at() === el
      }
      const ways = new Map()
      for (const el of all) {
        if (!goto(el)) {
          notes.push(`${where}: R1 never reaches ${name(el)}`)
          continue
        }
        const next = new Set()
        for (const n of [12, 13, 14, 15]) {
          const before = el.value
          tap(n)
          if (at() !== el) next.add(at())
          if (el.type === 'range' && n > 13) {
            if (el.value === before && +before > +el.min && +before < +el.max) notes.push(`${where}: ${name(el)} does not turn`)
            if (el.value !== before) (el.value = before), el.dispatchEvent(new Event('input', { bubbles: true }))
          }
          goto(el)
        }
        ways.set(el, next)
      }
      // Everything from the first place, and the first place from everything.
      const flood = (from) => {
        const seen = new Set([from]),
          list = [from]
        while (list.length) for (const n of ways.get(list.pop()) ?? []) if (!seen.has(n)) seen.add(n), list.push(n)
        return seen
      }
      for (const a of all) {
        const seen = flood(a)
        for (const b of all) if (!seen.has(b)) notes.push(`${where}: no way from ${name(a)} to ${name(b)}`)
      }
      done.push(where + ' ' + all.length)
      window.__PADS__ = [null]
      own.poll(0.1)
    }
    const act = (id) => {
      const b = document.createElement('button')
      b.dataset.do = id
      document.getElementById('title').append(b)
      b.click()
      b.remove()
    }
    const frame = () => new Promise((r) => requestAnimationFrame(r))
    audit('title')
    for (const n of ['guide', 'settings', 'scores', 'players', 'journal', 'code', 'story-new']) {
      act(n)
      for (let i = 0; i < 100 && document.getElementById('overlay').hidden; i++) await frame()
      await frame()
      audit(n)
      act('back')
      await frame()
    }
    for (const [state, n] of [['pause', 'house paused'], ['win', 'house won'], ['fail', 'house lost']]) {
      __THREE_GAME_TEST_HOOKS__.setState(state)
      await frame()
      if (!document.getElementById('overlay').hidden) audit(n)
      else notes.push(n + ' did not open')
    }
    act('home')
    await frame()
    act('story')
    for (let i = 0; i < 4000 && !window.__STORY__; i++) await frame()
    const s = __STORY__,
      g = s.street
    g.mode = 'play'
    s.sync(true)
    s.pause()
    audit('paused')
    s.resume()
    s.chart()
    audit('map')
    s.resume()
    const mode = (m, step) => {
      Object.defineProperty(g, 'step', { configurable: true, get: () => step })
      g.mode = m
      s.sync(true)
    }
    for (const kind of ['pipes', 'fuse', 'valve', 'code', 'lock', 'tune', 'memory'])
      for (const level of [0, 1, 2]) {
        mode('play', { t: 'go', at: [0, 0] })
        mode('game', { t: 'use', at: [0, 0], label: 'x', game: kind, level })
        audit(kind + ' ' + level)
      }
    const { chapters } = await import('/src/story/chapters.ts')
    for (const [c, chapter] of chapters.entries())
      for (const step of chapter.steps)
        if (step.t === 'choice') {
          mode('play', step)
          Object.defineProperty(g, 'options', { configurable: true, get: () => step.options })
          mode('choice', step)
          audit('choice of chapter ' + (c + 1))
        }
    delete g.step
    delete g.options
    g.mode = 'fallen'
    s.sync(true)
    audit('fallen')
    g.mode = 'den'
    s.sync(true)
    audit('gramophone')
    for (const [name, c] of [['finale', 15]]) {
      g.save.chapter = c
      g.ending = 'warm'
      g.mode = 'finale'
      s.sync(true)
      audit(name)
    }
    return { notes: [...new Set(notes)], done }
  })
  assert.deepEqual(errors, [])
  return { size, ...out }
}
const all = await Promise.all(sizes.map(visit))
await browser.close()
for (const a of all) console.log(a.size + ':', a.done.length, 'panels', a.notes.length ? '\n  ' + a.notes.join('\n  ') : 'all in reach')
process.exit(all.some((a) => a.notes.length) ? 1 : 0)
