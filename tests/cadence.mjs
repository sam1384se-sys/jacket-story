import { chromium } from 'playwright'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

// Give the normal game loop known frame timestamps. Input still goes through
// Chromium. These rates are time-step fixtures, not a graphics benchmark.
const url = (process.env.URL || 'http://127.0.0.1:5188/') + '?qa'
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : { channel: 'chromium' })
const report = { url, samples: [], errors: [] }
try {
  const page = await browser.newPage({ viewport: { width: 720, height: 405 } })
  page.on('pageerror', (err) => report.errors.push(err.message))
  page.on('console', (m) => {
    if (m.type() === 'error') report.errors.push(m.text())
  })
  await page.goto(url)
  await page.waitForSelector('#loading', { state: 'detached', timeout: 90000 })
  await page.locator('[data-do=start]').click()
  await page.waitForFunction(() => window.__THREE_GAME_DIAGNOSTICS__.locked)
  await page.evaluate(
    () =>
      new Promise((resolve) => {
        // Hold the next frame and advance its successors using the same clock origin.
        const real = window.requestAnimationFrame.bind(window)
        real((now) => {
          window.frameTime = now
          window.requestAnimationFrame = (callback) => {
            window.advance = callback
            return 0
          }
          real((stamp) => {
            window.frameTime = stamp
            resolve()
          })
        })
      }),
  )
  for (const [fps, key] of [
    [30, 'd'],
    [60, 'a'],
    [144, 'd'],
  ]) {
    await page.keyboard.down(key)
    const result = await page.evaluate((fps) => {
      const sample = () => {
        const { player, camera, time, mode } = window.__THREE_GAME_DIAGNOSTICS__
        return { x: player.x, z: player.z, cx: camera.x, cz: camera.z, time, mode }
      }
      const start = sample(),
        t = window.frameTime
      for (let i = 1; i <= fps / 2; i++) window.advance(t + (1000 * i) / fps)
      window.frameTime += 500
      const end = sample()
      return {
        fps,
        seconds: end.time - start.time,
        travel: Math.hypot(end.x - start.x, end.z - start.z),
        cameraTravel: Math.hypot(end.cx - start.cx, end.cz - start.cz),
        mode: end.mode,
      }
    }, fps)
    await page.keyboard.up(key)
    await page.evaluate(() => {
      window.frameTime += 50
      window.advance(window.frameTime)
    })
    report.samples.push(result)
    console.log(result)
    assert.equal(result.mode, 'DORMANT')
    assert(Math.abs(result.seconds - 0.5) < 1e-6)
    assert(Math.abs(result.travel - 1.165) < 1e-6)
    // Render interpolation trails the fixed-step simulation by at most one tick.
    assert(Math.abs(result.cameraTravel - 1.165) <= 2.33 / 60 + 1e-6)
  }
  assert.deepEqual(report.errors, [])
  report.ok = true
} finally {
  writeFileSync('artifacts/cadence.json', JSON.stringify(report, null, 2))
  await browser.close()
}
