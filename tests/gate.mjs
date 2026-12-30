// Walks out of the real gate in story mode. The street's opening scene must be
// visible, "continue" must work after a reload, and a code must carry the save.
// Run: node tests/gate.mjs [gate|code]. Without a name both parts run.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const url = process.env.URL || 'http://localhost:5188/?qa'
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const context = await browser.newContext({ viewport: { width: 812, height: 375 }, hasTouch: true, isMobile: true })
const page = await context.newPage()
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
const part = process.argv[2]
const open = async (p) => {
  await p.goto(url)
  await p.waitForSelector('#loading', { state: 'detached', timeout: 60_000 })
}
const curtain = () => page.evaluate(() => ['crossing', 'veil'].map((id) => document.getElementById(id).hidden))
const town = () => page.waitForFunction(() => window.__STORY__, undefined, { timeout: 45_000 })
async function gate() {
  await open(page)
  await page.tap('#title [data-do=story]')
  await page.waitForTimeout(500)
  await page.evaluate(() => {
    __THREE_GAME_TEST_HOOKS__.setState('courtyard')
  })
  await page.waitForTimeout(500)
  await page.evaluate(() => Object.assign(__THREE_GAME_DIAGNOSTICS__.player, { x: -3.67, z: -8.92, yaw: 0, pitch: 0 }))
  await page.waitForTimeout(500)
  await page.keyboard.press('e')
  await town()
  await page.waitForTimeout(1200)
  assert.deepEqual(await curtain(), [true, true], 'a curtain covers the street')
  assert.equal(await page.evaluate(() => __STORY__.street.mode), 'scene', 'the street opens with its scene')
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT })
  await open(page)
  assert.equal(await page.textContent('#title [data-do=story] span'), 'ادامهٔ داستان', 'the gate counts as progress')
  await page.tap('#title [data-do=story]')
  await town()
  await page.waitForTimeout(800)
  assert.deepEqual(await curtain(), [true, true])
  await page.tap('#skip')
  await page.waitForTimeout(400)
  assert.notEqual(await page.evaluate(() => __STORY__.street.mode), 'scene')
}
async function carry() {
  // Carry a later save by code.
  await context.addInitScript(() => {
    localStorage['jacket.story.v1'] = JSON.stringify({ chapter: 5, best: 7, step: 0, oranges: [1, 4], flags: ['out', 'k:tea'], endings: [], edition: 2 })
  })
  await open(page)
  await page.tap('#title [data-do=journal]')
  await page.tap('[data-do=code]')
  const code = await page.inputValue('#code')
  await page.close()
  const other = await (await browser.newContext({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true })).newPage()
  await open(other)
  await other.tap('#title [data-do=journal]')
  await other.tap('[data-do=code]')
  await other.fill('#code-in', 'broken')
  await other.tap('[data-do=code-use]')
  await other.waitForFunction(() => /درست نیست/.test(document.getElementById('code-note').textContent), undefined, { timeout: 20_000 })
  await other.fill('#code-in', code)
  if (process.env.SHOT) await other.screenshot({ path: process.env.SHOT.replace('.png', '-code.png') })
  await other.tap('[data-do=code-use]')
  await other.waitForSelector('#title [data-do=story]', { timeout: 20_000 })
  const moved = await other.evaluate(() => JSON.parse(localStorage['jacket.story.v1']))
  // Chapters were added since that save. It still points at the same nights.
  assert.deepEqual([moved.chapter, moved.best, moved.oranges, moved.flags], [5, 8, [1, 4], ['out', 'k:tea']])
  assert.equal(await other.textContent('#title [data-do=story] span'), 'ادامهٔ داستان')
}
if (part !== 'code') await gate()
if (part !== 'gate') await carry()
assert.deepEqual(errors, [])
await browser.close()
console.log('PASS', part || 'gate and code')
