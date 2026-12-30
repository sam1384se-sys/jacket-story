import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { tap, finish, startClip } from './mix-tap.mjs'

const dir = 'artifacts/audio-after'
mkdirSync(dir, { recursive: true })
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : { channel: 'chromium' })
const page = await browser.newPage({ viewport: { width: 1024, height: 576 } })
const url = (process.env.URL || 'http://127.0.0.1:5188/') + '?qa'
const report = { url, errors: [], levels: {}, frames: [], checks: [] }
const check = (name, truth) => {
  assert(truth, name)
  console.log('PASS', name)
  report.checks.push(name)
}
const wait = (ms) => page.waitForTimeout(ms)
const read = () => page.evaluate(() => window.__THREE_GAME_DIAGNOSTICS__)
const click = (id) =>
  page
    .locator('[data-do=' + id + ']:visible')
    .first()
    .click({ timeout: 6000 })
const use = () => page.keyboard.press('e')
const until = (fn) => page.waitForFunction(fn, undefined, { timeout: 12500 })
const start = async (id = 'start') => {
  await click(id)
  await until(
    () =>
      window.__THREE_GAME_DIAGNOSTICS__.state === 'playing' &&
      window.__THREE_GAME_DIAGNOSTICS__.audio.state === 'running',
  )
}
const load = async () => {
  await page.goto(url)
  await page.waitForSelector('#loading', { state: 'detached', timeout: 60000 })
}
const measure = async (id, ms = 320) => {
  const peak = await page.evaluate(async (ms) => {
    const end = performance.now() + ms
    let p = 0
    while (performance.now() < end) {
      p = Math.max(p, window.rms())
      await new Promise((resolve) => setTimeout(resolve, 23))
    }
    return p
  }, ms)
  report.levels[id] = peak
  return peak
}
const mix = async (m, e, d) => {
  for (const [id, v] of Object.entries({ volume: 80, music: m, effects: e, dialogue: d }))
    await page.locator('#' + id).fill(String(v))
}
async function pause() {
  await page.keyboard.press('Escape')
  await until(() => window.__THREE_GAME_DIAGNOSTICS__.audio.state === 'suspended')
}
async function dormantWalk(key, surface) {
  await page.keyboard.down(key)
  await page.waitForFunction(
    (surface) => window.__THREE_GAME_DIAGNOSTICS__.audio.step === surface,
    surface,
    { timeout: 3600 },
  )
  await page.keyboard.up(key)
  const d = await read()
  check(
    surface + ' steps are player-only',
    d.mode === 'DORMANT' &&
      Object.keys(d.audio.events).every((k) => k === 'step') &&
      d.audio.chase === 0 &&
      d.audio.suspense === 0 &&
      !d.audio.danger,
  )
}
page.on('pageerror', (e) => report.errors.push(String(e)))
page.on('console', (m) => {
  if (m.type() === 'error') report.errors.push(m.text())
})
try {
  await tap(page)
  await load()
  check('no audio context on initial load', await page.evaluate(() => window.masters === 0))
  await click('settings')
  await mix(27, 64, 36)
  await click('audio')
  await wait(270)
  check('master mute', (await read()).audio.volume < 0.001)
  await page.reload()
  await page.waitForSelector('#loading', { state: 'detached', timeout: 60000 })
  await click('settings')
  await wait(310)
  const persisted = (await read()).audio
  check(
    'mute and three independent buses survive reload',
    persisted.volume < 0.001 &&
      Math.abs(persisted.music - 0.27) < 0.005 &&
      Math.abs(persisted.effects - 0.64) < 0.005 &&
      Math.abs(persisted.dialogue - 0.36) < 0.005,
  )
  await click('back')
  await start()
  await use()
  await wait(290)
  check(
    'mute silences actual ignition and knocking, keeps subtitles',
    (await measure('muted')) < 0.00001 && (await page.locator('#subtitle').innerText()).includes('بخاری'),
  )
  await pause()
  await click('settings')
  await click('audio')
  await mix(0, 0, 100)
  check('adjustment keeps paused audio suspended', (await read()).audio.state === 'suspended')
  await click('back')
  await start('retry')
  await wait(310)
  check('isolated dialogue silent in dormancy', (await measure('dialogueOnlyDormant')) < 0.00001)
  await use()
  check('no effects bleed into dialogue', (await measure('dialogueOnlyIgnition', 480)) < 0.00001)
  check('subtitle chirp audible on dialogue bus', (await measure('dialogueOnlyReaction', 1850)) > 0.003)
  await pause()
  await click('settings')
  await mix(100, 0, 0)
  await click('back')
  await start('retry')
  await wait(280)
  await use()
  check('music alone stays silent throughout grace', (await measure('musicOnlyGrace', 2510)) < 0.00001)
  await until(() => window.__THREE_GAME_DIAGNOSTICS__.mode === 'ENTERING')
  check('suspense audible after entry', (await measure('musicOnlySuspense', 780)) > 0.001)
  await until(() => window.__THREE_GAME_DIAGNOSTICS__.mode === 'CHASING')
  check('music on confirmed pursuit', (await measure('musicOnlyChase', 540)) > 0.008)
  await pause()
  await click('settings')
  await mix(65, 85, 80)
  await page.locator('#volume').fill('65')
  await click('back')
  await start('retry')
  await wait(450)
  check(
    'bed audible with no inspector voices',
    (await measure('room')) > 0.0005 && (await read()).audio.voices === 0,
  )
  await page.evaluate(() => window.recordMix())
  await dormantWalk('d', 'carpet')
  await dormantWalk('a', 'wood')
  await wait(240)
  await finish(page, 'floor')
  await pause()
  await start('retry')
  await wait(470)
  await startClip(page)
  await wait(470)
  await use()
  await until(() => window.__THREE_GAME_DIAGNOSTICS__.heated)
  const frames = report.frames
  for (let i = 0; i < 185; i++) {
    const d = await read()
    frames.push({
      time: d.time,
      mode: d.mode,
      state: d.state,
      grace: d.graceRemaining,
      subtitle: d.inspector.subtitle,
      a: d.audio,
    })
    if (d.state === 'lost') break
    await wait(74)
  }
  await wait(680)
  await finish(page, 'capture')
  const alert = frames.filter((f) => f.mode === 'ALERTED')
  check(
    'three seconds reserved for ignition, knocks and subtitle',
    alert.length > 4 &&
      alert[0].grace > 2.6 &&
      alert.every(
        (f) => !f.a.events.boot && !f.a.events.chase && !f.a.events.beat && !f.a.chase && !f.a.suspense,
      ) &&
      alert.some((f) => f.a.fire > 0.07),
  )
  check(
    'opening and closing slide cues on entry',
    frames.some((f) => f.a.door === 'open') && frames.some((f) => f.a.door === 'close'),
  )
  const boots = frames
    .map((f) => f.a.boot)
    .filter(Boolean)
    .filter((b) => !b.obstructed)
  check(
    'approaching boots pan right and get louder',
    boots.length > 3 &&
      boots[0].distance > boots.at(-1).distance &&
      boots[0].gain < boots.at(-1).gain &&
      boots.some((b) => b.pan > 0.45),
  )
  check(
    'chase starts with sight, heartbeat builds and both release',
    frames.some((f) => f.mode === 'CHASING' && f.a.chase > 0.52 && f.a.danger > 0.5 && f.a.events.beat) &&
      frames.at(-1).a.chase < 0.005 &&
      !frames.at(-1).a.danger,
  )
  const end = await read()
  check(
    'one sequence, one zipper, two or more distinct reactions',
    end.state === 'lost' &&
      ['ignite', 'knock', 'objective', 'caught', 'zip', 'chase'].every((k) => end.audio.events[k] === 1) &&
      end.audio.events.dialogue >= 2,
  )
  check('result settles to silence', (await measure('settled')) < 0.0001)
  await start('retry')
  await wait(250)
  const reset = await read()
  check(
    'one shared master, no tails or repeated cues after retry',
    reset.mode === 'DORMANT' &&
      !reset.audio.voices &&
      !Object.keys(reset.audio.events).length &&
      reset.audio.fire === 0 &&
      reset.audio.suspense === 0 &&
      reset.audio.chase === 0 &&
      (await page.evaluate(() => window.masters === 1)),
  )
  assert.deepEqual(report.errors, [])
  report.ok = true
} catch (err) {
  report.failure = String(err)
  console.log('failed snapshot', (await read())?.audio)
  throw err
} finally {
  writeFileSync(dir + '/mix.json', JSON.stringify(report, null, 2))
  await browser.close()
}
