import { tap } from './mix-tap.mjs'
import { crossGate } from './epilogue.mjs'
import { controls } from './controls.mjs'
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const out = 'artifacts/playtest'
mkdirSync(out, { recursive: true })
const url = (process.env.URL || 'http://127.0.0.1:5188/') + '?qa'
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : { channel: 'chromium' })
const focused = process.argv.includes('--controls')
const results = { url, errors: [], checkpoints: [], motion: [], distance: 0, stallWindows: 0 }
let page
const read = () => page.evaluate(() => window.__THREE_GAME_DIAGNOSTICS__)
const wait = (ms) => page.waitForTimeout(ms)
const shot = (name) => page.screenshot({ path: out + '/' + name + '.jpg', quality: 90 })
const until = (fn, t = 8000) => page.waitForFunction(fn, undefined, { timeout: t })
const click = (action) =>
  page
    .locator('[data-do=' + action + ']:visible')
    .first()
    .click({ timeout: 4500 })
const snap = async (name) => {
  const d = await read()
  results.checkpoints.push({ name, ...d })
  console.log(name, d.state, d.time.toFixed(2), d.player.x.toFixed(2), d.player.z.toFixed(2), d.near, d.mode)
  return d
}
async function load(mobile = false) {
  page = await browser.newPage({
    viewport: mobile ? { width: 844, height: 390 } : { width: 1024, height: 576 },
    isMobile: mobile,
    hasTouch: mobile,
  })
  page.on('console', (msg) => {
    if (msg.type() === 'error') results.errors.push(msg.text())
  })
  page.on('pageerror', (err) => results.errors.push(String(err)))
  page.on('requestfailed', (req) => results.errors.push(req.url() + ' ' + req.failure()?.errorText))
  if (!mobile) await tap(page)
  await page.goto(url)
  await page.waitForSelector('#loading', { state: 'detached', timeout: 90000 })
  await wait(750)
}
let x, y
async function start(btn = 'start') {
  const pos = await page
    .locator('[data-do=' + btn + ']:visible')
    .first()
    .boundingBox()
  x = Math.floor(pos.x + pos.width * 0.5)
  y = Math.floor(pos.y + pos.height * 0.5)
  await page.mouse.click(x, y)
  await until(
    () =>
      window.__THREE_GAME_DIAGNOSTICS__.state === 'playing' &&
      document.pointerLockElement &&
      window.__THREE_GAME_DIAGNOSTICS__.locked,
  )
}
async function moveMouse(dx, dy) {
  x += dx
  y += dy
  await page.mouse.move(x, y)
}
async function aim(tx, tz, pitch = -0.12) {
  const { player: p } = await read()
  const a = Math.atan2(p.x - tx, p.z - tz) - p.yaw
  x -= Math.round(Math.atan2(Math.sin(a), Math.cos(a)) / 0.00235)
  y -= Math.round((pitch - p.pitch) / 0.00235)
  await page.mouse.move(x, y)
}
async function walk(tx, tz, run = true) {
  const d = await read()
  const len = Math.hypot(tx - d.player.x, tz - d.player.z)
  await aim(tx, tz)
  if (run) await page.keyboard.down('Shift')
  await page.keyboard.down('w')
  await page.waitForFunction(
    ([x, z]) => {
      const g = window.__THREE_GAME_DIAGNOSTICS__
      return Math.hypot(g.player.x - x, g.player.z - z) < 0.227 || g.state !== 'playing'
    },
    [tx, tz],
    { timeout: Math.max(2600, len * 780) },
  )
  await page.keyboard.up('w')
  if (run) await page.keyboard.up('Shift')
  const q = await snap('walk ' + tx + ',' + tz)
  if (q.time - d.time > 0.4 && Math.hypot(q.player.x - d.player.x, q.player.z - d.player.z) < 0.1)
    results.stallWindows++
  results.distance += Math.hypot(q.player.x - d.player.x, q.player.z - d.player.z)
  assert.equal(q.state, 'playing')
}
async function use(name, tx, tz) {
  await aim(tx, tz, -0.24)
  await until(() => true)
  await wait(65)
  const d = await snap(name)
  assert.equal(d.near, name)
  await page.keyboard.press('e')
}
async function victory() {
  // Seed the existing full kitchen detour so its route stays reproducible.
  await page.evaluate(() => window.__THREE_GAME_TEST_HOOKS__.seed(7))
  await page.keyboard.press('e')
  await until(() => window.__THREE_GAME_DIAGNOSTICS__.keyAvailable)
  const spawned = await read()
  assert.equal(spawned.keyIds.length, 1)
  assert.equal(spawned.keySpot.id, 'sink')
  await page.keyboard.press('e')
  await until(() => !window.__THREE_GAME_DIAGNOSTICS__.heater)
  await until(() => window.__THREE_GAME_DIAGNOSTICS__.time > 3.74)
  await walk(-1, -0.97)
  await walk(-0.99, 2.27)
  await walk(5.96, 2.33)
  await walk(7.85, 1.44, false)
  await use('inner', 7.95, 0.3)
  // Sprint through the kitchen shortcut, then recover in the courtyard.
  await walk(7.98, -2.14)
  const beforePickup = await read()
  assert(!beforePickup.heater && beforePickup.heated && !beforePickup.canEscape)
  assert.deepEqual(beforePickup.keyIds, spawned.keyIds)
  await use('key', spawned.keySpot.x, spawned.keySpot.z)
  await until(() => window.__THREE_GAME_DIAGNOSTICS__.taken.includes('key'))
  const collected = await snap('collected key with heater off')
  assert.equal(collected.audio.step, 'tile')
  assert(!collected.keyAvailable && !collected.canEscape && !collected.open[0])
  assert.deepEqual(collected.keyIds, [])
  assert.equal(collected.audio.events.key, 1)
  await walk(4.15, -1.82)
  await walk(2.07, -1.86)
  await walk(2.04, -3.11)
  await use('exit', 2.05, -4)
  await until(() => window.__THREE_GAME_DIAGNOSTICS__.canEscape)
  const unlocked = await snap('door open, gate enabled')
  assert(
    unlocked.state === 'playing' && unlocked.open[0] && unlocked.heated && unlocked.taken.includes('key'),
  )
  await walk(2.04, -5.27)
  await walk(0.9, -8.737, false)
  await walk(-3.52, -9)
  const yard = await read()
  assert.equal(yard.audio.step, 'snow')
  assert(yard.audio.wind > collected.audio.wind)
  const win = await crossGate({ page, aim, use, until, read, wait, shot, click })
  await snap('replay paused')
  assert.equal(win.state, 'epilogue')
  assert(win.taken.includes('key'))
  assert(win.open[0] && win.heated && win.canEscape && !win.heater)
  assert.equal(win.audio.events.objective, 1)
  assert.equal(win.audio.events.key, 1)
  assert.deepEqual(win.keyIds, [])
  assert(win.audio.events.win && win.audio.events.key && win.audio.events.door && win.audio.events.chase)
  await start('retry')
  const retry = await snap('retry after escape')
  assert(!retry.canEscape && !retry.open[0] && !retry.heated && !retry.heater && !retry.keyAvailable)
  assert.equal(retry.mode, 'DORMANT')
  assert.deepEqual(retry.taken, [])
  assert.deepEqual(retry.keyIds, [])
  assert.deepEqual(retry.audio.events, {})
  assert.equal(retry.graceRemaining, 0)
  assert((await page.locator('#objective').innerText()).includes('بخاری'))
  await shot('reset')
  await page.keyboard.press('Escape')
  await until(() => window.__THREE_GAME_DIAGNOSTICS__.state === 'paused')
  await click('home')
  await click('scores')
  await wait(300)
  assert.equal(await page.locator('.record').count(), 1)
  await shot('scores')
  await click('back')
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('jacket.snow.v1')))
  assert(stored.best.includes(win.time) && stored.volume === 37)
  results.stored = stored
}
async function reckless() {
  await page.keyboard.press('e')
  await until(() => window.__THREE_GAME_DIAGNOSTICS__.heater)
  const initial = await snap('ignition')
  assert.equal(initial.audio.state, 'running')
  await wait(460)
  await page.keyboard.press('Escape')
  await until(() => window.__THREE_GAME_DIAGNOSTICS__.state === 'paused')
  await wait(310)
  const pause = await snap('pause')
  await shot('pause')
  assert.equal(pause.audio.state, 'suspended')
  assert.equal((await read()).time, pause.time)
  await start('resume')
  await aim(2.05, -3.1, -0.14)
  await until(() => window.__THREE_GAME_DIAGNOSTICS__.graceRemaining < 0.3)
  assert.equal(initial.mode, 'ALERTED')
  assert.equal(initial.audio.events.knock, 1)
  assert(!initial.enemyVisible && !initial.audio.events.boot && !initial.audio.events.chase)
  assert(
    !pause.locked &&
      Math.abs(pause.graceRemaining + pause.time - initial.graceRemaining - initial.time) < 0.001,
  )
  for (let i = 0; i < 75; i++) {
    const d = await read()
    if (d.state === 'lost') break
    results.motion.push({
      i,
      t: d.time,
      progress: d.catchTime,
      x: d.enemy.x,
      z: d.enemy.z,
      mode: d.mode,
      entering: d.entering,
    })
    await shot('motion-' + String(i).padStart(2, '0'))
    await wait(59)
  }
  await until(() => window.__THREE_GAME_DIAGNOSTICS__.state === 'lost')
  await wait(350)
  const lost = await snap('caught')
  await shot('lost')
  assert.equal(await page.locator('#panel-title').innerText(), 'کاپشن اجباری شد!')
  assert(
    lost.audio.events.zip && lost.audio.events.boot && lost.audio.events.caught && lost.audio.events.beat,
  )
  assert(lost.temp > initial.temp)
  assert(results.motion.some((s) => s.entering && s.mode === 'ENTERING' && s.z < -4))
  assert(results.motion.some((s) => s.mode === 'CHASING' && s.z > -4))
  await start('retry')
  const fresh = await snap('retry')
  assert(
    !fresh.heater &&
      !fresh.heated &&
      fresh.mode === 'DORMANT' &&
      !fresh.enemyVisible &&
      fresh.stamina === 100 &&
      fresh.time < 1,
  )
  assert.deepEqual(fresh.audio.events, {})
}
async function mobile() {
  await load(true)
  await shot('mobile-menu')
  await click('guide')
  await wait(400)
  await shot('mobile-guide')
  await click('back')
  await page.tap('[data-do=start]')
  await until(() => window.__THREE_GAME_DIAGNOSTICS__.state === 'playing')
  await page.tap('#use')
  await until(() => window.__THREE_GAME_DIAGNOSTICS__.heater)
  assert.equal(
    await page.locator('#objective').innerText(),
    'کلید خروج یه جایی توی خونه‌ست. پیداش کن قبل از اینکه بازرس بگیرتت!',
  )
  assert.equal((await read()).keyIds.length, 1)
  await shot('mobile-play')
  const session = await page.context().newCDPSession(page)
  const center = async (selector, id) => {
    const a = await page.locator(selector).boundingBox()
    return { x: a.x + a.width / 2, y: a.y + a.height / 2, id }
  }
  const joy = await center('#stick', 1),
    sprint = await center('#sprint', 2)
  const look = { id: 3, x: 494, y: 180 }
  const send = (type, touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints })
  await send('touchStart', [joy, sprint, look])
  await send('touchMove', [{ ...joy, x: joy.x + 38 }, sprint, { ...look, x: 628 }])
  await wait(490)
  const held = await snap('mobile multitouch')
  await send('touchEnd', [])
  await wait(110)
  assert(held.touch && held.player.x > -2.41 && held.player.yaw < 0 && held.stamina < 99)
  await page.tap('[data-do=pause]')
  await wait(350)
  assert.equal((await read()).state, 'paused')
  await shot('mobile-pause')
  await click('settings')
  await wait(350)
  await shot('mobile-settings')
  await click('back')
  await click('resume')
  await wait(280)
  const after = await read()
  assert.equal(after.state, 'playing')
  await wait(160)
  assert.equal((await read()).player.x, after.player.x)
}
try {
  if (!process.argv.includes('--touch')) {
    await load()
    await shot('menu')
    await click('guide')
    await wait(350)
    await shot('guide')
    await click('back')
    await click('settings')
    await page.locator('#volume').fill('37')
    await click('audio')
    await wait(150)
    assert((await read()).audio.volume < 0.01)
    await click('audio')
    await wait(170)
    assert((await read()).audio.volume > 0.34)
    await click('back')
    await start()
    if (!process.argv.includes('--win') && !process.argv.includes('--routes'))
      results.controls = await controls(
        { page, moveMouse, aim, click, read, shot, start, snap, until, walk, use, wait },
        process.argv.includes('--idle'),
      )
    if (!focused) {
      if (!process.argv.includes('--win')) await reckless()
      await victory()
    }
    await page.close()
  }
  if (!process.argv.includes('--win') && !focused) await mobile()
  assert.equal(results.stallWindows, 0)
  assert.deepEqual(results.errors, [])
  results.ok = true
} catch (e) {
  if (!page.isClosed()) {
    await snap('failure')
    await shot('failure')
  }
  results.failure = String(e)
  console.error(e)
  process.exitCode = 1
} finally {
  writeFileSync(
    out + (focused ? '/controls.json' : process.argv.includes('--win') ? '/escape.json' : '/bot.json'),
    JSON.stringify(results, null, 2),
  )
  await browser.close()
}
