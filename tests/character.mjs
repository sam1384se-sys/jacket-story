import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'

// Measure the actual decoded, animated rig in live play. Never move the player or
// advance the simulation from a test hook during this run.
const url = new URL(process.env.URL || 'http://127.0.0.1:5188/')
url.searchParams.set('qa', '')
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : { channel: 'chromium' })
const errors = []
const span = (xs) => Math.max(...xs) - Math.min(...xs)
try {
  const page = await browser.newPage({ viewport: { width: 1024, height: 576 } })
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.goto(url.href)
  await page.waitForSelector('#loading', { state: 'detached', timeout: 90000 })
  await page.evaluate(() => {
    window.rigSamples = []
    function sample() {
      const d = window.__THREE_GAME_DIAGNOSTICS__
      window.rigSamples.push({
        state: d.state,
        mode: d.mode,
        t: d.time,
        heated: d.heated,
        rig: d.rig,
        speed: d.enemy.speed,
        yaw: d.enemy.yaw,
        keys: d.keyIds.length,
      })
      if (d.state !== 'lost') requestAnimationFrame(sample)
    }
    requestAnimationFrame(sample)
  })
  await page.waitForFunction(() => window.rigSamples.some((f) => f.rig?.eye < 0.7), null, { timeout: 16000 })
  await page.locator('[data-do=start]:visible').first().click()
  await page.waitForFunction(
    () => document.pointerLockElement && window.__THREE_GAME_DIAGNOSTICS__.state === 'playing',
  )
  await page.waitForTimeout(380)
  await page.keyboard.press('e')
  await page.waitForFunction(() => window.rigSamples.at(-1)?.state === 'lost', null, { timeout: 26000 })
  const frames = await page.evaluate(() => window.rigSamples)
  const idle = frames.filter((f) => f.state === 'menu')
  const live = frames.filter((f) => f.state === 'playing')
  const cold = live.filter((f) => !f.heated)
  const grace = live.filter((f) => f.mode === 'ALERTED')
  const active = live.filter((f) => f.rig)
  const catching = frames.filter((f) => f.state === 'caught')
  const segments = {}
  for (const mode of ['ENTERING', 'INVESTIGATING', 'CHASING']) {
    const series = active.filter((f) => f.mode === mode && f.speed > 0.1)
    const shoes = [0, 1].map((side) => {
      let pairs = 0,
        slide = 0,
        groundError = 0,
        lift = 0
      for (let i = 0; i < series.length; i++) {
        const a = series[i].rig.sides[side]
        const b = series[i - 1]?.rig.sides[side]
        lift = Math.max(lift, Math.min(a.toe[1], a.heel[1]))
        if (!a.planted) continue
        for (const p of ['toe', 'heel']) {
          groundError = Math.max(groundError, Math.abs(a[p][1]))
          if (b?.planted) slide = Math.max(slide, Math.hypot(a[p][0] - b[p][0], a[p][2] - b[p][2]))
        }
        if (b?.planted) pairs++
      }
      return { pairs, maxDriftMm: slide * 1000, maxGroundErrorMm: groundError * 1000, liftMm: lift * 1000 }
    })
    segments[mode] = {
      samples: series.length,
      maxSpeed: Math.max(...series.map((f) => f.speed)),
      hipTravelMm: 1000 * span(series.map((f) => f.rig.hipY)),
      armSwingRad: [0, 1].map((i) => span(series.map((f) => f.rig.sides[i].arm))),
      shoes,
    }
  }
  const metrics = {
    url: url.href,
    errors,
    samples: frames.length,
    idleSamples: idle.length,
    blinkMin: Math.min(...idle.map((f) => f.rig.eye)),
    idleHeadTurnRad: span(idle.map((f) => f.rig.headYaw)),
    coldSamples: cold.length,
    graceSamples: grace.length,
    visibleBeforeActivation: cold.filter((f) => f.rig || f.keys).length,
    visibleDuringGrace: grace.filter((f) => f.rig).length,
    turnRad: span(active.map((f) => f.yaw)),
    catchSamples: catching.length,
    jawTravelMm: 1000 * span(catching.map((f) => f.rig.jawY)),
    segments,
  }
  console.log(JSON.stringify(metrics, null, 2))
  assert.deepEqual(errors, [])
  assert(cold.length && cold.every((f) => f.mode === 'DORMANT' && !f.rig && !f.keys))
  assert(grace.length && grace.every((f) => f.heated && !f.rig && f.keys === 1))
  assert(metrics.blinkMin < 0.7 && metrics.idleHeadTurnRad > 0.02)
  assert(metrics.turnRad > 0.65 && metrics.jawTravelMm > 1 && metrics.catchSamples > 5)
  for (const section of Object.values(segments)) {
    assert(section.samples >= 5 && section.hipTravelMm > 8)
    assert(section.armSwingRad.every((v) => v > 0.25))
    for (const shoe of section.shoes) {
      assert(shoe.pairs > 0 && shoe.liftMm > 20)
      assert(shoe.maxDriftMm < 1 && shoe.maxGroundErrorMm < 1)
    }
  }
  mkdirSync('artifacts/character', { recursive: true })
  writeFileSync('artifacts/character/gait.json', JSON.stringify({ ...metrics, ok: true }, null, 2))
} finally {
  await browser.close()
}
