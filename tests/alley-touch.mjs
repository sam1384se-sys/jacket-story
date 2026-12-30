import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { writeFileSync, mkdirSync } from 'node:fs'
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : { channel: 'chromium' })
const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true })
const folder = 'artifacts/alley/'
mkdirSync(folder, { recursive: true })
const out = { errors: [], checks: [] }
page.on('pageerror', (e) => out.errors.push(String(e)))
page.on('console', (e) => {
  if (e.type() === 'error') out.errors.push(e.text())
})
const read = () => page.evaluate(() => window.__THREE_GAME_DIAGNOSTICS__)
const tap = (id) =>
  page
    .locator('[data-do=' + id + ']:visible')
    .first()
    .tap({ timeout: 5500 })
const wait = (fn) => page.waitForFunction(fn, undefined, { timeout: 38000 })
async function shot(name) {
  const d = await read()
  out.checks.push({
    name,
    state: d.state,
    time: d.epilogueTime,
    player: d.player,
    mode: d.mode,
    renderer: d.renderer,
    enemyVisible: d.enemyVisible,
    fps: d.fps,
  })
  console.log(name, d.state, d.epilogueTime, d.player)
  await page.screenshot({ path: folder + 'phone-' + name + '.jpg', quality: 90 })
  return d
}
try {
  await page.goto((process.env.URL || 'http://127.0.0.1:5188/') + '?qa')
  await page.waitForSelector('#loading', { state: 'detached', timeout: 75000 })
  await tap('start')
  // The desktop test walks the entire escape. Stage the accepted gate route
  // for touch to isolate multi-pointer look, pause, ending and menu reset.
  await page.evaluate(() => window.__THREE_GAME_TEST_HOOKS__.setState('alley'))
  await wait(() => window.__THREE_GAME_DIAGNOSTICS__.state === 'epilogue')
  const start = await shot('entry')
  assert(!start.enemyVisible && start.touch && start.open[0] && start.heated)
  assert(!(await page.locator('#sprint').isVisible()))
  assert(!(await page.locator('#use').isVisible()))
  const box = await page.locator('#stick').boundingBox()
  const joy = { x: box.x + box.width / 2, y: box.y + box.height / 2, id: 1 }
  const eye = { x: 540, y: 196, id: 2 }
  const cdp = await page.context().newCDPSession(page)
  const send = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
  await send('touchStart', [joy, eye])
  await send('touchMove', [
    { ...joy, y: joy.y - 45 },
    { ...eye, x: eye.x + 37, y: eye.y + 22 },
  ])
  await wait(() => window.__THREE_GAME_DIAGNOSTICS__.player.z < -14.66)
  await send('touchEnd', [])
  await page.waitForTimeout(470)
  const near = await shot('vigil')
  assert(near.noticed && near.player.yaw < -0.17 && near.player.pitch < -0.16)
  assert(near.player.x > 0.7 && near.player.x < 1.4)
  assert(near.mode === 'DORMANT' && !near.enemyVisible && !near.audio.danger)
  await tap('pause')
  await wait(() => window.__THREE_GAME_DIAGNOSTICS__.state === 'paused')
  const pause = (await read()).epilogueTime
  await page.waitForTimeout(450)
  assert.equal((await read()).epilogueTime, pause)
  await tap('resume')
  await wait(() => window.__THREE_GAME_DIAGNOSTICS__.canEnd)
  await page.waitForTimeout(870)
  const ready = await shot('end')
  assert(ready.epilogueTime > 30 && ready.noticed && !ready.enemyVisible && ready.time === near.time)
  await page.tap('#use')
  await wait(() => window.__THREE_GAME_DIAGNOSTICS__.state === 'win')
  await page.waitForTimeout(1400)
  await shot('final')
  await tap('home')
  await wait(() => window.__THREE_GAME_DIAGNOSTICS__.state === 'menu')
  await tap('start')
  await wait(() => window.__THREE_GAME_DIAGNOSTICS__.state === 'playing')
  const reset = await read()
  assert(
    !reset.epilogueTime &&
      !reset.heated &&
      !reset.taken.length &&
      !reset.enemyVisible &&
      !reset.keyAvailable &&
      !reset.open[0],
  )
  assert(await page.locator('#sprint').isVisible())
  assert.deepEqual(out.errors, [])
  out.ok = true
} finally {
  writeFileSync(folder + 'touch.json', JSON.stringify(out, null, 2))
  await browser.close()
}
