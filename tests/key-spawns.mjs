import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'

// Real keyboard, pointer lock and pause-menu retries. Only the random number
// stream is seeded. The test never places the player or spawns an item.
const url = (process.env.URL || 'http://127.0.0.1:5188/') + '?qa'
const routes = {
  sink: [
    [7.92, -1.75],
    [8.25, -2.3],
  ],
  jars: [[8.3, -1.81]],
  bed: [
    [-1, -0.97],
    [-1, 2.25],
    [6.76, 2.27],
    [7.36, 1.18],
  ],
  sofa: [
    [-3.49, -0.82],
    [-3.44, 0.62],
  ],
  teaTable: [
    [-1, -0.94],
    [-0.79, 0.94],
  ],
  sideboard: [
    [-1, -0.94],
    [-1.04, 2.32],
  ],
  console: [[1.33, 0.29]],
  window: [[-0.75, -2.67]],
}
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : { channel: 'chromium' })
const page = await browser.newPage({ viewport: { width: 1024, height: 576 } })
const report = { url, seed: 20261215, sequence: [], routes: {}, errors: [] }
const out = 'artifacts/key-routes'
mkdirSync(out, { recursive: true })
page.on('pageerror', (e) => report.errors.push(String(e)))
page.on('console', (m) => {
  if (m.type() === 'error') report.errors.push(m.text())
})
const read = () => page.evaluate(() => window.__THREE_GAME_DIAGNOSTICS__)
const until = (fn) => page.waitForFunction(fn, null, { timeout: 6000 })
const press = (key) => page.keyboard.press(key)
let x, y
async function start(button) {
  const box = await page
    .locator('[data-do=' + button + ']:visible')
    .first()
    .boundingBox()
  x = Math.floor(box.x + box.width * 0.5)
  y = Math.floor(box.y + box.height * 0.5)
  await page.mouse.click(x, y)
  await until(
    () =>
      document.pointerLockElement &&
      window.__THREE_GAME_DIAGNOSTICS__.locked &&
      window.__THREE_GAME_DIAGNOSTICS__.state === 'playing',
  )
  const d = await read()
  assert(!d.heated && !d.heater && !d.keyAvailable && !d.open[0] && !d.canEscape && !d.taken.length)
  assert.equal(d.keySpot, null)
  assert.equal(d.keyPose, null)
  assert.deepEqual(d.keyIds, [])
  assert.equal(d.mode, 'DORMANT')
}
async function ignite() {
  await press('e')
  await until(() => window.__THREE_GAME_DIAGNOSTICS__.heater)
  const d = await read()
  assert.equal(d.keyIds.length, 1)
  assert.equal(d.mode, 'ALERTED')
  assert(d.keyAvailable && !d.enemyVisible && !d.canEscape)
  assert.equal(
    await page.locator('#objective').textContent(),
    'کلید خروج یه جایی توی خونه‌ست. پیداش کن قبل از اینکه بازرس بگیرتت!',
  )
  assert.equal(d.keyPose.x, d.keySpot.x)
  assert.equal(d.keyPose.z, d.keySpot.z)
  if (Math.hypot(d.player.x - d.keySpot.x, d.player.z - d.keySpot.z) > 2.85) {
    assert.equal(d.keyPose.glint, 0)
    assert.equal(d.keyPose.emission, 0)
  }
  return d
}
async function aim(tx, tz, h = 1.36) {
  const { player: p } = await read()
  const yaw = Math.atan2(p.x - tx, p.z - tz) - p.yaw
  const pitch = Math.atan2(h - 1.585, Math.hypot(p.x - tx, p.z - tz))
  x -= Math.round(Math.atan2(Math.sin(yaw), Math.cos(yaw)) / 0.00235)
  y -= Math.round((pitch - p.pitch) / 0.00235)
  await page.mouse.move(x, y)
}
async function walk([tx, tz]) {
  await aim(tx, tz)
  await page.keyboard.down('Shift')
  await page.keyboard.down('w')
  try {
    await page.waitForFunction(
      ([a, b]) => {
        const d = window.__THREE_GAME_DIAGNOSTICS__
        return Math.hypot(d.player.x - a, d.player.z - b) < 0.21 || d.state !== 'playing'
      },
      [tx, tz],
      { timeout: 4800 },
    )
  } finally {
    await page.keyboard.up('w')
    await page.keyboard.up('Shift')
  }
  assert.equal((await read()).state, 'playing')
}
async function approach(d) {
  const spot = d.keySpot
  for (const waypoint of routes[spot.id]) await walk(waypoint)
  await aim(spot.x, spot.z, spot.y)
  await until(() => window.__THREE_GAME_DIAGNOSTICS__.near === 'key')
  const near = await read()
  assert.equal(near.keySpot.id, spot.id)
  assert.deepEqual(near.keyIds, d.keyIds)
  assert(near.keyPose.emission > 0)
  assert((await page.locator('#action').innerText()).includes('کلید'))
  const check = await page.evaluate(() => window.__THREE_GAME_TEST_HOOKS__.inspectKey())
  console.log(spot.id, near.player.x.toFixed(2), near.player.z.toFixed(2), check)
  assert(check.clearSight)
  assert.equal(check.intersections, 0)
  assert(Math.abs(spot.y - check.support - 0.33) < 0.002)
  await page.screenshot({ path: out + '/' + spot.id + '.jpg', quality: 92 })
  await press('e')
  await until(() => window.__THREE_GAME_DIAGNOSTICS__.taken.includes('key'))
  const after = await read()
  assert(!after.keyAvailable && !after.keyPose && !after.open[0] && !after.canEscape)
  assert.deepEqual(after.keyIds, [])
  assert.equal(after.audio.events.key, 1)
  report.routes[spot.id] = { spot, from: near.player, ...check, time: after.time, pickup: true }
}
async function load() {
  await page.goto(url)
  await page.waitForSelector('#loading', { state: 'detached', timeout: 90000 })
  await start('start')
}
try {
  // Exercise the non-seeded path and storage as well as deterministic retries.
  await load()
  const first = (await ignite()).keySpot.id
  await page.reload()
  await page.waitForSelector('#loading', { state: 'detached', timeout: 90000 })
  await start('start')
  const afterReload = (await ignite()).keySpot.id
  assert.notEqual(afterReload, first)
  report.reload = [first, afterReload]
  await page.evaluate((seed) => window.__THREE_GAME_TEST_HOOKS__.seed(seed), report.seed)
  for (let i = 0; i < 32; i++) {
    await press('Escape')
    await until(() => window.__THREE_GAME_DIAGNOSTICS__.state === 'paused' && !document.pointerLockElement)
    await start('retry')
    const on = await ignite()
    const id = on.keySpot.id
    assert.notEqual(id, report.sequence.at(-1))
    report.sequence.push(id)
    assert.equal(on.audio.events.objective, 1)
    for (const enabled of [false, true]) {
      await press('e')
      await page.waitForFunction((value) => window.__THREE_GAME_DIAGNOSTICS__.heater === value, enabled, {
        timeout: 3000,
      })
      const d = await read()
      assert.deepEqual(d.keySpot, on.keySpot)
      assert.deepEqual(d.keyIds, on.keyIds)
      assert.equal(d.keyPose.x, on.keyPose.x)
      assert.equal(d.keyPose.z, on.keyPose.z)
      assert.equal(d.audio.events.objective, 1)
      assert.equal(d.audio.events.knock, 1)
    }
    if (!report.routes[id]) await approach(on)
  }
  assert.deepEqual(Object.keys(report.routes).sort(), Object.keys(routes).sort())
  assert.deepEqual(report.errors, [])
  report.ok = true
  console.log(
    'PASS',
    report.sequence.length,
    'seeded retries,',
    Object.keys(report.routes).length,
    'walked pickups and a fresh page reload',
  )
} catch (error) {
  console.error('Rounds', report.sequence, 'last state', await read())
  await page.screenshot({ path: 'artifacts/tmp/key-failure.jpg', quality: 90 })
  throw error
} finally {
  writeFileSync('artifacts/key-spawns.json', JSON.stringify(report, null, 2))
  await browser.close()
}
