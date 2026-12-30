import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const dir = 'artifacts/' + (process.argv[2] || 'night-study')
mkdirSync(dir, { recursive: true })
const url = (process.env.URL || 'http://127.0.0.1:5188/') + '?qa'
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : { channel: 'chromium' })
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
const report = { url, errors: [], views: {} }
page.on('pageerror', (e) => report.errors.push(String(e)))
page.on('console', (m) => {
  if (m.type() === 'error') report.errors.push(m.text())
})
const read = () => page.evaluate(() => window.__THREE_GAME_DIAGNOSTICS__)
async function shot(name) {
  const d = await read()
  await page.screenshot({ path: dir + '/' + name + '.jpg', quality: 94 })
  report.views[name] = { state: d.state, player: d.player, renderer: d.renderer, heater: d.heater }
  console.log(name, d.renderer.calls, d.renderer.triangles)
}
try {
  await page.goto(url)
  await page.waitForSelector('#loading', { state: 'detached', timeout: 90000 })
  await page.evaluate(() => window.__THREE_GAME_TEST_HOOKS__.seed?.(7))
  const box = await page.locator('[data-do=start]:visible').first().boundingBox()
  let x = Math.floor(box.x + box.width * 0.5),
    y = Math.floor(box.y + box.height * 0.5)
  await page.mouse.click(x, y)
  await page.waitForFunction(() => window.__THREE_GAME_DIAGNOSTICS__.locked)
  await page.evaluate(
    () =>
      new Promise((resolve) => {
        const raf = requestAnimationFrame.bind(window)
        raf(() => {
          window.requestAnimationFrame = (next) => {
            window.frameStep = next
            return 0
          }
          raf((t) => {
            window.stamp = t
            resolve()
          })
        })
      }),
  )
  async function step(n) {
    await page.evaluate((n) => {
      for (let i = 0; i < n; i++) window.frameStep((window.stamp += 1000 / 30))
    }, n)
  }
  async function aim(tx, tz, h = 1.5) {
    const { player: p } = await read()
    const yaw = Math.atan2(p.x - tx, p.z - tz) - p.yaw
    const pitch = Math.atan2(h - 1.585, Math.hypot(p.x - tx, p.z - tz))
    x -= Math.round(Math.atan2(Math.sin(yaw), Math.cos(yaw)) / 0.00235)
    y -= Math.round((pitch - p.pitch) / 0.00235)
    await page.mouse.move(x, y)
    await step(2)
  }
  async function walk(tx, tz) {
    await aim(tx, tz)
    const { player: p } = await read()
    await page.keyboard.down('w')
    await step(Math.round((Math.hypot(p.x - tx, p.z - tz) * 30) / 2.33))
    await page.keyboard.up('w')
    await step(2)
    const d = await read()
    assert(
      Math.hypot(d.player.x - tx, d.player.z - tz) < 0.18,
      'Route to ' + tx + ',' + tz + ' blocked at ' + JSON.stringify(d.player),
    )
  }
  await step(4)
  await shot('cold')
  await walk(1, -1.69)
  await aim(-2.48, 0.84, 1.08)
  await shot('lounge')
  await aim(-1.85, -3.65, 1.45)
  await shot('window')
  await walk(4.2, -1.72)
  await aim(4.22, 3.8, 1.34)
  await shot('hall')
  await walk(6.41, -1.62)
  await aim(8.44, -2.36, 1.36)
  await shot('kitchen')
  await walk(4.27, -1.72)
  await walk(4.22, 2.25)
  await walk(6.04, 2.28)
  await aim(9.07, 2.64, 1.22)
  await shot('bedroom')
  for (const [state, name] of [
    ['active-play', 'fire'],
    ['courtyard', 'yard'],
    ['chase', 'chase'],
    ['menu', 'menu'],
  ]) {
    await page.evaluate((s) => {
      const h = window.__THREE_GAME_TEST_HOOKS__
      h.setPausedForScreenshot(true)
      h.setState(s)
    }, state)
    await step(2)
    await shot(name)
  }
  assert.deepEqual(report.errors, [])
} finally {
  writeFileSync(dir + '/views.json', JSON.stringify(report, null, 2))
  await browser.close()
}
