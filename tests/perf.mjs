import { chromium } from 'playwright'
import { writeFileSync } from 'node:fs'
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : { channel: 'chromium' })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  page.on('pageerror', console.error)
  await page.goto((process.env.URL || 'http://127.0.0.1:5188/') + '?qa')
  await page.waitForSelector('#loading', { state: 'detached', timeout: 45000 })
  const gpu = await page.evaluate(() => {
    let gl = document.querySelector('canvas').getContext('webgl2')
    return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
  })
  const data = { gpu }
  for (const quality of ['high', 'low']) {
    await page.click('[data-do=settings]')
    await page.click('[data-do=' + quality + ']')
    await page.click('[data-do=back]')
    await page.evaluate(() => {
      const h = window.__THREE_GAME_TEST_HOOKS__
      h.setState('chase')
      h.setPausedForScreenshot(true)
    })
    await page.waitForTimeout(1700)
    data[quality] = await page.evaluate(async () => {
      const times = []
      let prev = await new Promise(requestAnimationFrame)
      for (let i = 0; i < 100; i++) {
        const t = await new Promise(requestAnimationFrame)
        times.push(t - prev)
        prev = t
      }
      times.sort((a, b) => a - b)
      return {
        fps: 100000 / times.reduce((a, b) => a + b),
        medianMs: times[50],
        p95ms: times[95],
        renderer: window.__THREE_GAME_DIAGNOSTICS__.renderer,
      }
    })
    console.log(quality, data[quality])
    await page.evaluate(() => window.__THREE_GAME_TEST_HOOKS__.setState('menu'))
  }
  writeFileSync('artifacts/' + (process.argv[2] || 'profile') + '.json', JSON.stringify(data, null, 2))
} finally {
  await browser.close()
}
