import assert from 'node:assert/strict'

// Use the same input path as the player. Diagnostics are sampled read-only.
export async function controls(
  { page, moveMouse, aim, click, read, shot, start, snap, until, walk, use, wait },
  idle,
) {
  const checks = []
  const pass = (name) => {
    checks.push(name)
    console.log('PASS', name)
  }
  const press = (key) => page.keyboard.press(key)
  const down = (key) => page.keyboard.down(key)
  const up = (key) => page.keyboard.up(key)
  const near = (a, b, tol = 0.005) => assert(Math.abs(a - b) < tol, a + ' expected ' + b)
  const settle = async (duration = 0.09) => {
    const g = await read()
    await page.waitForFunction((t) => window.__THREE_GAME_DIAGNOSTICS__.time >= t, g.time + duration, {
      timeout: 4000,
    })
    return read()
  }
  async function pause() {
    await press('Escape')
    await until(() => window.__THREE_GAME_DIAGNOSTICS__.state === 'paused' && !document.pointerLockElement)
  }
  function dormant(g) {
    assert.equal(g.mode, 'DORMANT')
    assert(!g.keyAvailable && !g.taken.includes('key') && !g.canEscape && !g.open[0])
    assert.deepEqual(g.keyIds, [])
    assert(!g.audio.events.key && !g.audio.events.objective && !g.audio.events.win)
    assert(!g.heater && !g.heated && !g.enemyVisible && !g.entering && !g.graceRemaining)
    near(g.enemy.x, 2.05)
    near(g.enemy.z, -5.45)
    assert.equal(g.enemy.speed, 0)
    for (const id of ['boot', 'beat', 'chase', 'caught', 'knock', 'zip']) assert(!g.audio.events[id], id)
  }
  async function restart() {
    if ((await read()).state === 'playing') await pause()
    await start('retry')
    const g = await settle()
    dormant(g)
    assert.deepEqual(g.audio.events, {})
    assert.deepEqual(g.taken, [])
    assert.deepEqual(g.open, [false, false, true])
    assert.deepEqual(g.doorTravel, [0, 0, 1])
    assert(!g.hidden && g.time < 1 && g.stamina === 100 && g.near === 'heater')
  }
  async function turn(dx, dy) {
    const pre = await read()
    await moveMouse(dx, dy)
    const post = await settle()
    near(post.camera.yaw - pre.camera.yaw, (-dx * 0.00235 * pre.sensitivity) / 100)
    near(
      post.camera.pitch,
      Math.max(
        (-85 * Math.PI) / 180,
        Math.min((85 * Math.PI) / 180, pre.camera.pitch - (dy * 0.00235 * pre.sensitivity) / 100),
      ),
    )
    assert.equal(post.camera.roll, 0)
    assert.equal(post.camera.yaw, post.player.yaw)
    return post
  }
  async function travel(keys, x, z, run = false) {
    for (const k of keys) await down(k)
    // Sample within the page, so Playwright transport latency never adds travel
    // to the measured interval or causes a spurious collision.
    const [a, b] = await page.evaluate(async () => {
      const sample = () => {
        const { player, camera, time, sprinting, stamina } = window.__THREE_GAME_DIAGNOSTICS__
        return { player: { ...player }, camera: { ...camera }, time, sprinting, stamina }
      }
      await new Promise(requestAnimationFrame)
      const a = sample()
      while (window.__THREE_GAME_DIAGNOSTICS__.time < a.time + 0.135)
        await new Promise(requestAnimationFrame)
      return [a, sample()]
    })
    for (const k of [...keys].reverse()) await up(k)
    const yaw = a.camera.yaw
    const scale = ((run ? 4.65 : 2.33) * (b.time - a.time)) / Math.max(1, Math.hypot(x, z))
    near(b.player.x - a.player.x, (x * Math.cos(yaw) + z * Math.sin(yaw)) * scale)
    near(b.player.z - a.player.z, (z * Math.cos(yaw) - x * Math.sin(yaw)) * scale)
    assert.equal(b.sprinting, run)
    assert.equal(b.camera.roll, 0)
    assert.equal(b.camera.y, 1.585)
    return b
  }
  async function hold(keys, seconds) {
    for (const k of keys) await down(k)
    await settle(seconds)
    for (const k of [...keys].reverse()) await up(k)
    return settle()
  }
  const initial = await snap('new game')
  dormant(initial)
  assert(initial.locked && initial.sensitivity === 100)
  await turn(160, 0)
  await turn(-160, 0)
  for (let i = 0; i < 4; i++) await turn(730, 0)
  const high = await turn(0, -1200)
  const low = await turn(0, 2000)
  assert(
    high.camera.pitch > 1.45 &&
      low.camera.pitch < -1.45 &&
      initial.camera.yaw - low.camera.yaw > 2 * Math.PI,
  )
  assert.deepEqual((await settle(0.25)).camera, low.camera)
  pass('Pointer lock, left/right, full revolution, vertical limits, stable camera')
  await pause()
  await click('settings')
  await page.locator('#sensitivity').fill('150')
  await wait(250)
  await shot('sensitivity')
  await click('back')
  await start('resume')
  const changed = await turn(100, 0)
  assert.equal(changed.sensitivity, 150)
  assert.equal(
    await page.evaluate(() => JSON.parse(localStorage.getItem('jacket.snow.v1')).sensitivity),
    150,
  )
  await pause()
  await click('settings')
  assert.equal(await page.locator('#sensitivity').inputValue(), '150')
  await page.locator('#sensitivity').fill('100')
  await click('back')
  await start('resume')
  pass('Persian sensitivity setting, storage, Escape unlock and resume')
  await walk(0.1, -0.15)
  await aim(0.1, -5, 0)
  for (const [key, x, z] of [
    ['w', 0, -1],
    ['s', 0, 1],
    ['a', -1, 0],
    ['d', 1, 0],
  ])
    await travel([key], x, z)
  await travel(['w', 's', 'a', 'd'], 0, 0)
  await travel(['w', 'd'], 1, -1)
  await travel(['a', 's'], -1, 1)
  pass('WASD, opposite keys, normalized diagonals')
  // Measure sprint along the long living-room / kitchen passage.
  await restart()
  await aim(-2.93, -4, 0)
  await settle()
  const p = (await read()).player
  await aim(p.x + 5, p.z, 0.8)
  const run = await travel(['Shift', 'w'], 0, -1, true)
  assert(run.stamina < 100 && run.player.x > p.x)
  await travel(['a'], -1, 0)
  pass('Camera-relative forward and strafe after 90 degree turn, pitched sprint')
  await down('w')
  await down('Shift')
  await settle(0.08)
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  await until(() => window.__THREE_GAME_DIAGNOSTICS__.state === 'paused' && !document.pointerLockElement)
  const paused = await read()
  await start('resume')
  const resumed = await settle(0.29)
  assert.deepEqual(paused.player, resumed.player)
  assert(!resumed.sprinting)
  await up('w')
  await up('Shift')
  await page.evaluate(() => document.exitPointerLock())
  await until(() => window.__THREE_GAME_DIAGNOSTICS__.state === 'paused' && !document.pointerLockElement)
  pass('Focus loss clears held keys and pointer loss pauses play')
  await restart()
  await aim(-2.93, -4, 0)
  const stopped = await hold(['Shift', 'w'], 0.61)
  near(stopped.camera.z, -2.965)
  near(stopped.player.z, stopped.camera.z)
  await shot('heater-contact')
  await aim(-5, stopped.player.z)
  const wall = await hold(['Shift', 'w'], 0.75)
  near(wall.camera.x, -4.64)
  near(wall.camera.z, stopped.player.z)
  await aim(wall.player.x, -4)
  const corner = await hold(['w'], 0.48)
  near(corner.camera.z, -3.64)
  dormant(corner)
  pass('Sprinting into furniture, sliding along it, solid outer walls and corner clearance')
  await restart()
  await walk(8.13, -1.77)
  await aim(8.35, -3.14, -0.24)
  const kitchen = await settle()
  dormant(kitchen)
  assert.notEqual(kitchen.near, 'key')
  assert(!(await page.locator('#action').innerText()).includes('کلید'))
  assert((await page.locator('#objective').innerText()).includes('بخاری'))
  await shot('no-key')
  await press('e')
  await settle()
  dormant(await snap('empty key position after E'))
  await walk(2.07, -1.75)
  await walk(2.05, -3.05)
  await use('exit', 2.05, -4)
  const blocked = await hold(['Shift', 'w'], 0.5)
  dormant(blocked)
  assert(blocked.player.z > -3.7 && blocked.audio.events.lock && !blocked.audio.events.door)
  await snap('locked courtyard after sprint')
  await shot('exit-locked')
  pass('Visiting the kitchen, pressing E and sprinting into the exit cannot bypass ignition')

  // Only this negative case uses a prepared position. Even direct access to
  // the gate must not award a score if the normal doorway was bypassed.
  await page.evaluate(() => window.__THREE_GAME_TEST_HOOKS__.setState('locked-gate'))
  await until(() => window.__THREE_GAME_DIAGNOSTICS__.near === 'gate')
  await press('e')
  await until(() => window.__THREE_GAME_DIAGNOSTICS__.audio.events.lock === 1)
  const gate = await snap('gate refused without progression')
  dormant(gate)
  assert.equal(gate.state, 'playing')
  assert.equal(await page.locator('[data-do=retry]:visible').count(), 0)
  assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('jacket.snow.v1')).best), [])
  pass('Gate independently refuses a win before ignition')
  await restart()
  await press('e')
  await until(() => window.__THREE_GAME_DIAGNOSTICS__.heater)
  const on = await snap('first key spawn')
  assert(on.keyAvailable && on.mode === 'ALERTED' && !on.canEscape)
  assert.equal(on.keyIds.length, 1)
  assert.equal(on.audio.events.objective, 1)
  assert.equal(
    await page.locator('#objective').innerText(),
    'کلید خروج یه جایی توی خونه‌ست. پیداش کن قبل از اینکه بازرس بگیرتت!',
  )
  await shot('objective')
  const sameKey = async () => {
    const g = await read()
    assert(g.keyAvailable && !g.taken.includes('key'))
    assert.deepEqual(g.keyIds, on.keyIds)
    assert.deepEqual(g.keySpot, on.keySpot)
    assert.equal(g.audio.events.objective, 1)
  }
  await press('e')
  await until(() => !window.__THREE_GAME_DIAGNOSTICS__.heater)
  await sameKey()
  await press('e')
  await until(() => window.__THREE_GAME_DIAGNOSTICS__.heater)
  await sameKey()
  await press('e')
  await until(() => !window.__THREE_GAME_DIAGNOSTICS__.heater)
  await sameKey()
  const off = await snap('same key after repeated toggles')
  pass('One exit key and Persian objective cue, preserved through heater toggles')
  assert(off.heated && !off.heater && off.mode === 'ALERTED' && !off.enemyVisible && !off.audio.events.boot)
  assert.equal(off.audio.events.knock, 1)
  near(off.graceRemaining + off.time, on.graceRemaining + on.time)
  await until(() => window.__THREE_GAME_DIAGNOSTICS__.entering)
  const entry = await snap('entry after switching off')
  await sameKey()
  assert((await page.locator('#objective').innerText()).includes('در خانه'))
  assert(!entry.canEscape)
  assert(entry.mode === 'ENTERING' && entry.enemyVisible && !entry.audio.events.chase && !entry.open[0])
  assert(entry.time >= on.graceRemaining + on.time - 0.001)
  await until(() => window.__THREE_GAME_DIAGNOSTICS__.mode === 'CHASING')
  const chase = await read()
  assert(chase.audio.events.chase === 1 && chase.audio.events.boot && !chase.heater)
  pass('First ignition latches once, grace survives toggles, investigation and chase with heat off')
  await restart()
  await press('e')
  await until(() => window.__THREE_GAME_DIAGNOSTICS__.mode === 'ALERTED')
  await restart()
  await settle(1.25)
  dormant(await read())
  pass('Restart during pursuit and pending knocks clears heat, sounds and encounter state')
  await press('e')
  await walk(-1, -0.96)
  await walk(-1, 2.32)
  await walk(-3.55, 2.4)
  await aim(-3.84, 3.04)
  await until(() => window.__THREE_GAME_DIAGNOSTICS__.mode === 'CHASING')
  await press('e')
  await until(() => window.__THREE_GAME_DIAGNOSTICS__.hidden === 'closet')
  const hidden = await snap('wardrobe')
  assert.equal(hidden.mode, 'SEARCHING')
  assert.equal(hidden.keyIds.length, 1)
  assert(hidden.keyAvailable && !hidden.taken.includes('key'))
  await shot('hidden')
  const quiet = await hold(['w', 'Shift'], 1.8)
  assert.deepEqual(quiet.player, hidden.player)
  assert(quiet.state === 'playing' && quiet.hidden && quiet.mode === 'SEARCHING')
  await press('e')
  await until(() => !window.__THREE_GAME_DIAGNOSTICS__.hidden)
  const emerged = await read()
  assert.equal(emerged.state, 'playing')
  assert(emerged.keyAvailable && !emerged.taken.includes('key') && !emerged.audio.events.key)
  assert.deepEqual(emerged.keyIds, hidden.keyIds)
  pass('E leaves the wardrobe without collecting the spawned key')
  await restart()
  if (idle) {
    await until(() => window.__THREE_GAME_DIAGNOSTICS__.state !== 'playing', 100000)
    const cold = await snap('full unheated run')
    dormant(cold)
    assert(cold.state === 'cold' && cold.time >= 39.99 && cold.audio.events.cold === 1)
    await shot('cold')
    pass('Full unheated lifetime including low temperature, silent inspector through cold loss')
    await restart()
  }
  return checks
}
