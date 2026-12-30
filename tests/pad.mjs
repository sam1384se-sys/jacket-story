// Plays with nothing but a make-believe PS5 controller. Needs npm run dev.
// Run: node tests/pad.mjs [house|street|raw]. Without a name all parts run.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const url = process.env.URL || 'http://localhost:5188/?qa'
const part = process.argv[2],
  shots = process.env.SHOTS
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] })
const [Cross, Circle, Square, Triangle, , , , R2, , Options, , , Up, Down, Left, Right] = Array(18).keys()
async function player(raw = false) {
  const page = await (await browser.newContext({ viewport: { width: 480, height: 270 } })).newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript((raw) => {
    const p = { index: 0, connected: true, id: raw ? '054c-0ce6-Wireless Controller' : 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)', mapping: raw ? '' : 'standard', axes: raw ? [0, 0, 0, -1, -1, 0, 0, 0, 0, 1.28] : [0, 0, 0, 0], buttons: Array.from({ length: 18 }, () => ({ pressed: false, value: 0 })), shakes: 0 }
    p.vibrationActuator = { playEffect: async () => void p.shakes++ }
    window.__PAD__ = p
    navigator.getGamepads = () => [p, null, null, null]
  }, raw)
  await page.goto(url)
  await page.waitForSelector('#loading', { state: 'detached', timeout: 60_000 })
  const frames = (n = 2) => page.evaluate((n) => new Promise((r) => { const f = () => (n-- ? requestAnimationFrame(f) : r()); f() }), n)
  const button = (n, on) => page.evaluate(([n, on]) => void (__PAD__.buttons[n] = { pressed: on, value: +on }), [n, on])
  const tap = async (n) => { await button(n, true); await frames(3); await button(n, false); await frames(3) }
  const axes = (...a) => page.evaluate((a) => a.forEach((v, i) => (__PAD__.axes[i] = v)), a)
  const aimed = () => page.evaluate(() => { const a = document.querySelector('.aimed'); return a && (a.dataset.do ?? a.id ?? a.className) })
  /** Walks the frame to a button the way a thumb would. */
const reach = async (name) => {
    for (let i = 0; i < 14; i++) {
      const way = await page.evaluate((name) => {
        const a = document.querySelector('.aimed'),
          b = document.querySelector(`#overlay:not([hidden]) [data-do="${name}"], #main:not([hidden]) [data-do="${name}"]`) ?? document.getElementById(name)
        if (a === b) return ''
        const p = a.getBoundingClientRect(),
          q = b.getBoundingClientRect(),
          y = q.y + q.height / 2 - p.y - p.height / 2,
          x = q.x + q.width / 2 - p.x - p.width / 2
        return Math.abs(y) > 24 ? (y > 0 ? 'down' : 'up') : x > 0 ? 'right' : 'left'
      }, name)
      if (!way) return
      await tap({ up: Up, down: Down, left: Left, right: Right }[way])
    }
    assert.fail('cannot reach ' + name + ', stuck on ' + (await aimed()))
  }
  const shot = async (name) => shots && page.screenshot({ path: `${shots}/pad-${name}.png` })
  return { page, errors, frames, button, tap, axes, aimed, reach, shot }
}
async function house() {
  const { page, errors, frames, button, tap, axes, aimed, reach, shot } = await player()
  const g = () => page.evaluate(() => { const d = __THREE_GAME_DIAGNOSTICS__; return { x: d.player.x, z: d.player.z, yaw: d.player.yaw, state: d.state, sprinting: d.sprinting } })
  await tap(Cross)
  assert.equal(await aimed(), 'story', 'the first press only shows the frame')
  await shot('menu')
  await reach('settings')
  await tap(Cross)
  await reach('volume')
  const before = await page.inputValue('#volume')
  await tap(Right)
  assert.ok(+(await page.inputValue('#volume')) > +before, 'right turns the volume up')
  await shot('settings')
  await tap(Circle)
  assert.equal(await page.isVisible('#title'), true, 'circle goes back')
  await reach('start')
  await tap(Cross)
  await frames(5)
  const a = await g()
  assert.equal(a.state, 'playing')
  await axes(0, -1, 0, 0)
  await button(R2, true)
  await frames(20)
  const b = await g()
  assert.ok(Math.hypot(b.x - a.x, b.z - a.z) > 0.3, 'the left stick walks')
  assert.ok(b.sprinting, 'R2 runs')
  await button(R2, false)
  await axes(0.1, 0.1, 1, 0)
  await frames(12)
  const c = await g()
  assert.ok(c.yaw < b.yaw - 0.1, 'the right stick turns')
  await axes(0.1, 0.1, 0.1, 0.1)
  await frames(3)
  const d = await g()
  await frames(12)
  const e = await g()
  assert.ok(Math.abs(e.yaw - d.yaw) < 1e-6 && Math.hypot(e.x - d.x, e.z - d.z) < 1e-6, 'a worn stick does not drift')
  await shot('house')
  await tap(Options)
  assert.equal((await g()).state, 'paused')
  await tap(Options)
  assert.equal((await g()).state, 'playing')
  await page.evaluate(() => { const e = new Event('gamepaddisconnected'); e.gamepad = __PAD__; __PAD__.connected = false; dispatchEvent(e) })
  await frames(3)
  assert.equal((await g()).state, 'paused', 'a dead battery stops the game')
  assert.deepEqual(errors, [])
  return 'house'
}
async function street() {
  const { page, errors, frames, tap, axes, aimed, reach, shot } = await player()
  const s = () => page.evaluate(() => __STORY__.street.mode)
  await tap(Cross)
  await reach('journal')
  await tap(Cross)
  await page.waitForSelector('[data-do="back"]')
  await tap(Circle)
  await page.evaluate(() => { const b = document.createElement('button'); b.dataset.do = 'chapter-1'; document.getElementById('title').append(b); b.click(); b.remove() })
  await page.waitForFunction(() => window.__STORY__, undefined, { timeout: 60_000 })
  await frames(3)
  // Cards, scenes and lines all go on with Cross.
  for (let i = 0; i < 60 && (await s()) !== 'play'; i++) await tap(i % 2 ? Cross : Circle)
  assert.equal(await s(), 'play')
  await shot('street')
  await axes(0, -1, 0, 0)
  const at = () => page.evaluate(() => ({ ...__STORY__.street.player }))
  const a = await at()
  await frames(12)
  await axes(0, 0, 0, 0)
  const b = await at()
  assert.ok(Math.hypot(b.x - a.x, b.z - a.z) > 0.15, 'the stick walks in the street')
  const tea = await page.evaluate(() => { __STORY__.street.temp = 33; return __STORY__.street.save.tea })
  await tap(Triangle)
  assert.equal(await page.evaluate(() => __STORY__.street.save.tea), tea - 1, 'triangle drinks')
  await tap(Square)
  assert.equal(await page.evaluate(() => document.getElementById('overlay').dataset.panel), 'map')
  await shot('map')
  await tap(Square)
  assert.equal(await page.evaluate(() => __STORY__.live), true, 'the map closes with the same button')
  // Every puzzle can be entered, touched and left.
  for (const kind of ['pipes', 'fuse', 'valve', 'code', 'lock', 'tune', 'memory']) {
    await page.evaluate((kind) => {
      const g = __STORY__.street
      window.__STEP__ = { t: 'use', at: [0, 0], label: 'x', game: kind, level: 1 }
      Object.defineProperty(g, 'step', { configurable: true, get: () => window.__STEP__ })
      g.mode = 'game'
      __STORY__.sync(true)
    }, kind)
    await frames(3)
    assert.ok(await page.$('.puzzle.' + kind), kind + ' opens')
    const face = () => page.evaluate(() => { const h = document.querySelector('.puzzle'); return h.innerHTML.replaceAll(/ ?aimed/g, '') + [...h.querySelectorAll('input')].map((i) => i.value) + (window.__LIT__ ?? 0) })
    // Its light is out again before a slow machine can look.
    if (kind === 'memory') {
      await page.waitForFunction(() => document.querySelector('.puzzle').classList.contains('watch'))
      await page.waitForFunction(() => !document.querySelector('.puzzle').classList.contains('watch'), undefined, { timeout: 20_000 })
      await page.evaluate(() => new MutationObserver(() => document.querySelector('.simon .lit') && (window.__LIT__ = 1)).observe(document.querySelector('.simon'), { subtree: true, attributes: true }))
    }
    const on = await page.evaluate(() => !!document.querySelector('.puzzle .aimed'))
    if (!on) for (let i = 0; i < 6 && !(await page.evaluate(() => !!document.querySelector('.puzzle .aimed'))); i++) await tap(Up)
    assert.ok(await page.evaluate(() => !!document.querySelector('.puzzle .aimed')), kind + ' has a frame, not ' + (await page.evaluate(() => document.querySelector('.aimed')?.outerHTML.slice(0, 90) + document.getElementById('ui').className + document.getElementById('panel').innerHTML.slice(0, 60)) + errors))
    const was = await face()
    await tap(kind === 'tune' ? Right : Cross)
    if (kind === 'tune') await tap(Left)
    assert.notEqual(await face(), was, kind + ' answers')
    if (kind === 'pipes' || kind === 'tune') await shot(kind)
    await tap(Circle)
    assert.equal(await s(), 'play', kind + ' can be left')
  }
  assert.deepEqual(errors, [])
  return 'street'
}
async function raw() {
  // Firefox gives a DualSense in its own order, with the arrows on one axis.
  const { page, tap, aimed, frames, errors } = await player(true)
  const hat = async (v) => {
    await page.evaluate((v) => (__PAD__.axes[9] = v), v)
    await frames(3)
    await page.evaluate(() => (__PAD__.axes[9] = 1.28))
    await frames(3)
  }
  await tap(1)
  assert.equal(await aimed(), 'story')
  await hat(1 / 7)
  assert.equal(await aimed(), 'guide', 'the arrow down goes down')
  await hat(-3 / 7)
  assert.notEqual(await aimed(), 'guide', 'the arrow right goes right')
  await hat(-3 / 7)
  assert.equal(await aimed(), 'start')
  await tap(1)
  await frames(4)
  assert.equal(await page.evaluate(() => __THREE_GAME_DIAGNOSTICS__.state), 'playing')
  assert.deepEqual(errors, [])
  return 'raw'
}
const parts = { house, street, raw }
try {
  const done = await Promise.all((part ? [part] : Object.keys(parts)).map((n) => parts[n]()))
  console.log('controller: ' + done.join(', ') + ' pass')
} finally {
  await browser.close()
}
