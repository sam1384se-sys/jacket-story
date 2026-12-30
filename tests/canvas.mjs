import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { parseArgs } from 'node:util'
import { PNG } from 'pngjs'

const { values } = parseArgs({
  options: {
    url: { type: 'string', default: process.env.URL || 'http://127.0.0.1:5188/' },
    manifest: { type: 'string', default: 'tests/canvas.json' },
    wait: { type: 'string', default: '500' },
  },
})
const target = new URL(values.url)
target.searchParams.set('qa', '')
const { captures } = JSON.parse(readFileSync(values.manifest, 'utf8'))
assert(captures.length > 0)
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : { channel: 'chromium' })
try {
  for (const { mode, state, report } of captures) {
    const mobile = mode === 'mobile'
    const page = await browser.newPage({
      viewport: mobile ? { width: 844, height: 390 } : { width: 1280, height: 720 },
      isMobile: mobile,
      hasTouch: mobile,
    })
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    page.on('response', (res) => {
      if (res.status() >= 400) errors.push(res.url())
    })
    await page.goto(target.href)
    await page.waitForSelector('#loading', { state: 'detached', timeout: 90000 })
    await page.evaluate((view) => {
      const hooks = window.__THREE_GAME_TEST_HOOKS__
      hooks.setState(view)
      hooks.setPausedForScreenshot(true)
    }, state)
    await page.waitForTimeout(Number(values.wait))
    const renderer = await page.evaluate(() => window.__THREE_GAME_DIAGNOSTICS__.renderer)
    mkdirSync(dirname(report), { recursive: true })
    const frame = await page.screenshot({ path: report.replace(/\.json$/, '.png') })
    const { data } = PNG.sync.read(frame)
    const colors = new Set()
    for (let i = 0; i < data.length; i += 4 * 71) colors.add(data.readUInt32BE(i))
    const limits = mobile
      ? { calls: 150, triangles: 300000, textures: 40, geometries: 200 }
      : { calls: 300, triangles: 750000, textures: 60, geometries: 300 }
    const overBudget = Object.keys(limits).filter((key) => renderer[key] > limits[key])
    const ok = !errors.length && renderer.calls > 0 && colors.size > 64
    writeFileSync(report, JSON.stringify({ mode, state, ok, renderer, colors: colors.size, errors, overBudget }, null, 2))
    console.log(mode, state, renderer.calls, 'calls', renderer.triangles, 'triangles', { overBudget })
    await page.close()
    assert(ok, JSON.stringify({ state, errors, renderer, colors: colors.size }))
  }
} finally {
  await browser.close()
}
