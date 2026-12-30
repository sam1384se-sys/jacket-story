import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { Game, distance, doors } from '../src/sim.ts'
const dir = 'artifacts/pursuit'
mkdirSync(dir, { recursive: true })
const url = (process.env.URL || 'http://127.0.0.1:5188/') + '?qa'
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : { channel: 'chromium' })
const report = { url, errors: [], runs: [] }
// No state or pose injection. Sample real inputs under a fixed rendering clock
// to make the two runs diverge at the same corridor junction.
async function exercise(hide) {
  const run = { hide, frames: [], shots: [] }
  report.runs.push(run)
  const page = await browser.newPage({ viewport: { width: 1024, height: 576 } })
  page.on('pageerror', (e) => report.errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') report.errors.push(m.text())
  })
  const read = () => page.evaluate(() => window.__THREE_GAME_DIAGNOSTICS__)
  const shot = async (name) => {
    const d = await read()
    await page.screenshot({ path: dir + '/' + name + '.jpg', quality: 90 })
    run.shots.push({ name, time: d.time, mode: d.mode })
  }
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
    // A render frame advances two 60 Hz simulation ticks.
    const frames = await page.evaluate((n) => {
      const samples = []
      for (let i = 0; i < n; i++) {
        window.frameStep((window.stamp += 1000 / 30))
        const d = window.__THREE_GAME_DIAGNOSTICS__
        samples.push(
          structuredClone({
            time: d.time,
            mode: d.mode,
            state: d.state,
            player: d.player,
            enemy: d.enemy,
            hidden: d.hidden,
            open: d.open,
            travel: d.doorTravel,
            ...d.inspector,
          }),
        )
      }
      return samples
    }, n)
    run.frames.push(...frames)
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

  async function sprint(tx, tz) {
    await aim(tx, tz)
    const p = (await read()).player
    await page.keyboard.down('Shift')
    await page.keyboard.down('w')
    await step(Math.round((30 * Math.hypot(tx - p.x, tz - p.z)) / 4.65))
    await page.keyboard.up('w')
    await page.keyboard.up('Shift')
    const d = await read()
    assert.equal(d.state, 'playing')
    assert(Math.hypot(d.player.x - tx, d.player.z - tz) < 0.12, 'Blocked on approach to ' + tx + ',' + tz)
  }
  await step(4)
  assert.equal((await read()).mode, 'DORMANT')
  await page.keyboard.press('e')
  await aim(2.05, -3.3)
  await step(104)
  assert.equal((await read()).mode, 'ENTERING')
  if (!hide) await shot('arrival')
  await step(39)
  assert.equal((await read()).mode, 'CHASING')
  if (!hide) await shot('pursuit')
  await sprint(-1, -0.93)
  await sprint(-1, 2.25)
  if (hide) {
    await sprint(6.6, 2.25)
    await aim(6.53, 3.06)
    assert.equal((await read()).near, 'closet2')
    await page.keyboard.press('e')
    await step(35)
    assert.equal((await read()).mode, 'SEARCHING')
    await shot('search')
    await step(52)
    await shot('wardrobe')
    for (let i = 0; i < 13; i++) await step(33)
    const d = await read()
    assert.equal(d.state, 'playing')
    assert.equal(d.mode, 'PATROLLING')
    assert.equal(d.hidden, 'closet2')
    await shot('patrol')
    await page.keyboard.press('e')
    await step(2)
    assert.equal((await read()).hidden, null)
  } else {
    await sprint(3.65, 2.28)
    await sprint(3.65, -1.7)
    await aim(2.8, 1.9)
    await sprint(6.28, -1.68)
    await sprint(6.32, -0.33)
    await aim(4.5, -1.35)
    await step(11)
    assert.equal((await read()).inspector.sight, false)
    await shot('lost-sight')
    await sprint(8.42, -0.33)
    await aim(5.5, -1.38)
    await shot('heard')
    await step(21)
    await shot('reacquired')
    await step(140)
    assert.equal((await read()).state, 'lost')
    await shot('capture')
  }
  const transitions = run.frames.filter((f, i) => f.mode !== run.frames[i - 1]?.mode)
  const modes = transitions.map((t) => t.mode)
  console.log(
    hide ? 'wardrobe' : 'loop',
    transitions.map((f) => [f.mode, f.time.toFixed(2)]),
  )
  assert.deepEqual(modes.slice(0, 5), ['DORMANT', 'ALERTED', 'ENTERING', 'INVESTIGATING', 'CHASING'])
  const after = modes.slice(5)
  if (hide) {
    assert.deepEqual(after, ['SEARCHING', 'RECOVERING', 'PATROLLING'])
    const concealed = run.frames.filter((f) => f.hidden)
    assert(concealed.every((f) => !f.sight && f.state === 'playing'))
    assert(
      concealed.some((f) => f.enemy.x > 5.8) &&
        concealed.some((f) => f.mode === 'PATROLLING' && f.enemy.x < 3),
    )
  } else {
    assert(after.includes('INVESTIGATING') && after.at(-1) === 'CHASING')
    assert(
      run.frames.some(
        (f) => f.mode === 'CHASING' && !f.sight && f.memory && distance(f.memory, f.player) > 1,
      ),
    )
    const heard = run.frames.find(
      (f, i) =>
        f.mode === 'INVESTIGATING' &&
        !f.sight &&
        f.memory?.x > 5.5 &&
        f.memory.x !== run.frames[i - 1]?.memory?.x &&
        distance(f.memory, f.player) < 0.16,
    )
    assert(heard, 'No audible kitchen footstep outside the sight cone')
    assert(run.frames.some((f) => f.enemy.x > 5.5 && f.mode === 'CHASING'))
  }
  const world = new Game(() => {})
  const doorPanel = { ...doors[0] }
  const blocks = world.blocks.filter((b) => b !== doors[0])
  blocks.push(doorPanel)
  let travel = 0
  for (const [i, f] of run.frames.entries()) {
    if (!i) continue
    const d = distance(f.enemy, run.frames[i - 1].enemy)
    travel += d
    assert(d < 0.135, 'Step discontinuity')
    doorPanel.x = doors[0].x - f.travel[0] * (doorPanel.w - 0.045)
    for (const b of blocks) {
      const dx = Math.max(0, Math.abs(b.x - f.enemy.x) - b.w / 2)
      const dz = Math.max(0, Math.abs(b.z - f.enemy.z) - b.d / 2)
      assert(Math.hypot(dx, dz) >= 0.3099, 'Obstacle overlap at ' + f.time)
    }
  }
  run.travel = travel
  run.modes = modes
  await page.close()
}
try {
  await exercise(false)
  await exercise(true)
  const subtitles = new Set(report.runs.flatMap((r) => r.frames.map((f) => f.subtitle)).filter(Boolean))
  for (const line of [
    'باز بخاری رو روشن کردی؟',
    'خودم برات کاپشن آوردم!',
    'کجا فرار می‌کنی؟',
    'فقط دو درجه کمتر!',
  ])
    assert(subtitles.has(line), line)
  assert.deepEqual(report.errors, [])
  report.ok = true
} finally {
  writeFileSync(dir + '/browser.json', JSON.stringify(report))
  await browser.close()
}
