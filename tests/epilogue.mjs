import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { startClip, finish } from './mix-tap.mjs'

export async function crossGate({ page, aim, use, until, read, wait, shot, click }) {
  const folder = 'artifacts/alley'
  mkdirSync(folder, { recursive: true })
  const samples = []
  async function sample(name) {
    const g = await read()
    samples.push({
      name,
      time: g.time,
      elapsed: g.epilogueTime,
      noticed: g.noticed,
      enemy: g.enemy,
      mode: g.mode,
      visible: g.enemyVisible,
      state: g.state,
      locked: g.locked,
      player: g.player,
      audio: g.audio,
      renderer: g.renderer,
      fps: g.fps,
    })
    console.log(name, g.state, g.epilogueTime.toFixed(2), g.player.x.toFixed(2), g.player.z.toFixed(2))
    assert(!g.enemyVisible && g.mode === 'DORMANT' && !g.inspector.sight && !g.inspector.memory)
    assert(g.heated && g.canEscape && !g.keyAvailable && g.taken.includes('key'))
    assert(g.time === samples[0].time)
    assert.equal(g.audio.events.win, 1)
    assert.deepEqual(g.enemy, samples[0].enemy)
    for (const k of ['boot', 'beat', 'chase', 'dialogue', 'caught', 'knock'])
      assert.equal(g.audio.events[k], samples[0].audio.events[k], k)
    assert(!g.audio.danger && g.audio.chase < 0.002 && g.audio.suspense < 0.002)
    await page.screenshot({ path: folder + '/' + name + '.jpg', quality: 91 })
    return g
  }
  async function walk(x, z) {
    await aim(x, z, -0.17)
    await page.keyboard.down('w')
    await page.waitForFunction(
      ([x, z]) => {
        const d = window.__THREE_GAME_DIAGNOSTICS__
        return Math.hypot(d.player.x - x, d.player.z - z) < 0.157
      },
      [x, z],
      { timeout: 6500 },
    )
    await page.keyboard.up('w')
  }
  await startClip(page)
  const start = Date.now()
  await use('gate', -3.67, -9.84)
  await until(() => window.__THREE_GAME_DIAGNOSTICS__.state === 'epilogue')
  await until(() => window.__THREE_GAME_DIAGNOSTICS__.epilogueTime > 2.3)
  const entry = await sample('walk-in')
  const walkInMs = Date.now() - start
  console.log('Gate through first frame at 2.3 seconds', walkInMs)
  assert(entry.locked && !entry.canEnd && !entry.noticed && entry.audio.urban > 0)
  assert.equal(await page.locator('#overlay').isVisible(), false)
  await page.keyboard.press('e')
  await wait(270)
  assert.equal((await read()).closing, 0)
  assert(!entry.audio.events.undertone)
  await walk(0.77, -14.96)
  await aim(1.36, -16.18, -0.264)
  await wait(1250)
  const view = await sample('approach')
  assert(view.noticed && view.audio.events.undertone === 1)
  assert(view.audio.events.step > entry.audio.events.step && view.audio.step === 'snow')
  assert(Math.abs(view.player.yaw - entry.player.yaw) > 0.18)
  await aim(3.72, -17.24, 0.182)
  await wait(990)
  await sample('look-up')
  await walk(-2.3, -15.08)
  await aim(-2.34, -17.84, 0.012)
  await wait(1540)
  await sample('wall')
  await walk(-0.54, -14.43)
  await aim(-2.32, -14.14, -0.697)
  await wait(1550)
  await sample('keepsakes')
  await aim(-0.14, -10.1, -0.11)
  await wait(890)
  await sample('look-back')
  await aim(1.36, -16.18, -0.175)
  await wait(690)
  const stop = await sample('wait')
  assert(stop.audio.events.metal >= 1)
  await until(() => window.__THREE_GAME_DIAGNOSTICS__.canEnd, 25000)
  await wait(820)
  const ready = await sample('end-prompt')
  assert(ready.epilogueTime >= 30 && ready.epilogueTime < 45)
  assert((await page.locator('#action').innerText()).includes('پایان روایت'))
  await page.keyboard.press('e')
  await until(() => window.__THREE_GAME_DIAGNOSTICS__.closing > 0.38)
  await sample('fade')
  await until(() => window.__THREE_GAME_DIAGNOSTICS__.state === 'win')
  await wait(1430)
  await sample('final')
  await finish(page, 'crossing', folder)
  const title = await page.locator('#panel-title').innerText()
  assert(title.includes('تو فرار کردی...') && title.includes('اما همه نجات پیدا نکردن.'))
  assert.equal(await page.locator('#panel button:visible').count(), 3)
  await shot('win')
  // Replay must use the same won round, with no new score or countdown.
  await click('revisit')
  await until(() => window.__THREE_GAME_DIAGNOSTICS__.locked)
  const replay = await read()
  assert(replay.state === 'epilogue' && replay.epilogueTime < 2 && !replay.canEnd && !replay.noticed)
  assert.equal(replay.time, entry.time)
  await page.keyboard.press('Escape')
  await until(() => window.__THREE_GAME_DIAGNOSTICS__.state === 'paused')
  const frozen = (await read()).epilogueTime
  await wait(410)
  assert.equal((await read()).epilogueTime, frozen)
  await click('resume')
  await until(() => window.__THREE_GAME_DIAGNOSTICS__.epilogueTime > 1.45)
  assert.equal((await read()).state, 'epilogue')
  await page.keyboard.press('Escape')
  await until(() => window.__THREE_GAME_DIAGNOSTICS__.state === 'paused')
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('jacket.snow.v1')))
  assert.deepEqual(stored.best, [entry.time])
  writeFileSync(
    folder + '/walk.json',
    JSON.stringify({ ok: true, samples, stored, pausedAt: frozen, walkInMs }, null, 2),
  )
  return entry
}
