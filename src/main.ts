import './older'
import './files'
import '@fontsource-variable/vazirmatn'
import { createView } from './view'
import { Game, leaving, clamp, createKeyPicker, keySpots, type State, type Cue } from './sim'
import { Sound } from './audio'
import { $, fa, homeScreen, load, save, timer, ui, touch } from './ui'
import { addPlayer, choosePlayer, readLedger, readRuns, readSave, renamePlayer, roster, underway, writeLedger, writeRuns, writeSave } from './story/save'
import { chip, featsPanel, playersPanel } from './story/shelf'
import { createPad } from './pad'
import { beat, createPace, level, ps4, remember, started } from './level'
import type { Story } from './story/play'

async function boot() {
  const canvas = $<HTMLCanvasElement>('world')
  const prefs = load(),
    screen = ui(prefs),
    sound = new Sound()
  await document.fonts.load('900 24px "Vazirmatn Variable"', 'خانه')
  const view = await createView(canvas, prefs.high)
  const resize = () => view.resize(prefs.high)
  const pace = createPace(resize)
  window.addEventListener('resize', resize)
  // iOS settles its bars a moment after a turn or a launch from the home screen.
  const settle = () => [120, 500, 1200].forEach((t) => setTimeout(resize, t))
  window.addEventListener('orientationchange', settle)
  window.addEventListener('pageshow', settle)
  resize()
  const cue = (id: Cue) => sound.cue(id, sim)
  // Retries and menu visits keep the last drawn location, even when a
  // round ends before ignition. Settings storage also covers a page reload.
  const nextSpot = createKeyPicker(undefined, prefs.lastKey)
  let pickKey = () => {
    const spot = nextSpot()
    prefs.lastKey = spot.id
    save(prefs)
    return spot
  }
  const newRound = (): Game => new Game(cue, () => pickKey())
  let sim: Game = newRound(),
    lastState: State | '' = '',
    locked = false,
    useMouse = !touch,
    freeze = false
  const keys = new Set<string>(),
    stick = $('stick'),
    thumb = stick.firstElementChild as HTMLElement
  let dragging = -1,
    joystick = -1,
    sprint = -1,
    px = 0,
    py = 0,
    ax = 0,
    az = 0
  // The story starts in the same house. Its gate opens onto the neighbourhood.
  let story: Story | null = null,
    town: Story | null = null,
    storyRun = false,
    opening = false
  const control = () => (opening ? false : story ? story.live : sim.inControl)
  const veil = (text = '') => {
    $('veil').hidden = !text
    $('veil').lastElementChild!.textContent = text
  }
  function invite() {
    const s = readSave()
    $('who').innerHTML = chip()
    document.querySelector('#title [data-do="story"] span')!.textContent = underway(s) ? 'ادامهٔ داستان' : s?.done ? 'دوباره داستان' : 'شروع داستان'
  }
  async function enterTown(action = '') {
    if (opening) return
    opening = true
    release()
    veil('در حال برف‌روبی کوچه‌ها…')
    try {
      const play = await import('./story/play')
      // Let the veil paint before the streets are built.
      await new Promise((r) => setTimeout(r, 60))
      town ??= await play.createStory({ view, sound, screen, release, grab: lock, loudness: () => (prefs.muted ? 0 : Math.round((prefs.volume * prefs.music) / 100)) })
      sound.clear()
      volume()
      sim.state = lastState = 'paused'
      story = town
      opening = false
      story.enter(play.restore())
      if (action) story.act(action)
      prev = performance.now()
    } catch (e) {
      console.error(e)
      story = null
      storyRun = false
      begin(false)
      sim.message('محله بارگذاری نشد. اینترنت را ببین و دوباره امتحان کن')
    } finally {
      opening = false
      // The gate closes on black. The street must never open behind it.
      $('crossing').hidden = true
      veil()
    }
  }
  function leaveTown() {
    story?.leave()
    story = null
    storyRun = false
  }
  async function openJournal() {
    const play = await import('./story/play')
    screen.present('journal', play.journal(story ? story.street.save : play.restore()))
  }
  function resetStick() {
    ax = az = 0
    joystick = -1
    thumb.style.transform = ''
  }
  function release() {
    keys.clear()
    resetStick()
    sprint = dragging = -1
    if (document.pointerLockElement) document.exitPointerLock()
    locked = false
  }
  const volume = () => {
    sound.mix(prefs)
    screen.audioIcon()
  }
  function unlock() {
    sound.enable()
    volume()
  }
  function lockHint() {
    if (ps4 || !control() || !useMouse || document.pointerLockElement) return
    const text = 'برای گرفتن ماوس کلیک کن یا برای نگاه کردن بکش'
    if (story) story.street.say(text)
    else sim.message(text)
  }
  function lock() {
    if (ps4 || !useMouse || document.pointerLockElement || !control()) return
    if (!canvas.requestPointerLock) return lockHint()
    try {
      canvas.requestPointerLock()?.catch(lockHint)
    } catch {
      lockHint()
    }
  }
  document.addEventListener('pointerlockerror', lockHint)
  function sync() {
    if (story || lastState === sim.state) return
    const last = lastState
    lastState = sim.state
    const s = sim.state
    if (!sim.inControl) release()
    if (s === 'epilogue' && last === 'playing') {
      prefs.best = [...prefs.best, sim.time].sort((a, b) => a - b).slice(0, 5)
      writeRuns(prefs.best)
      const l = readLedger()
      l.sums.escape++
      writeLedger(l)
      save(prefs)
    }
    screen.show(['paused', 'cold', 'win', 'lost'].includes(s) ? s : '', sim)
    if (s === 'paused') sound.pause()
  }
  function begin(go = true) {
    if (!go) invite()
    sound.clear()
    release()
    sim = newRound()
    elapsed = 0
    prev = performance.now()
    fromX = sim.player.x
    fromZ = sim.player.z
    lastState = ''
    if (go) {
      sim.state = 'playing'
      unlock()
      lock()
    }
    sync()
  }
  function pause() {
    if (opening) return
    if (story) {
      story.pause()
      if (story.paused) sound.pause()
      return
    }
    if (sim.inControl) {
      sim.state = 'paused'
      sync()
    }
  }
  function resume() {
    if (story) {
      unlock()
      prev = performance.now()
      story.resume()
      return
    }
    if (sim.state !== 'paused') return
    unlock()
    prev = performance.now()
    sim.state = sim.outsideStory ? 'epilogue' : 'playing'
    sync()
    lock()
  }
  function back() {
    if (story) {
      if (['settings', 'journal', 'wipe', 'code', 'scores'].includes(screen.panel)) story.sync(true)
      else if (story.paused) resume()
      else pause()
      return
    }
    if (sim.state === 'win' || sim.state === 'cold' || sim.state === 'lost') begin(false)
    else if (screen.panel === 'paused') resume()
    else if (screen.panel) screen.show(sim.state === 'paused' ? 'paused' : '', sim)
    else pause()
  }
  document.addEventListener('pointerlockchange', () => {
    const was = locked
    locked = document.pointerLockElement === canvas
    if (locked) {
      dragging = -1
      if (!control() && !story) release()
    } else if (was) pause()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      pause()
      sound.pause()
    }
  })
  window.addEventListener('blur', pause)
  // Phones may take the graphics memory back. Keep the save, then start clean.
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    if (story) writeSave(story.street.save)
    $('crossing').hidden = true
    veil('تصویر قطع شد. بازی را از همین‌جا باز می‌کنم…')
    const again = 'jacket.reload'
    const last = Number(sessionStorage.getItem(again))
    if (Date.now() - last < 60_000) return veil('حافظهٔ گوشی پر است. برنامه‌های دیگر را ببند و صفحه را تازه کن.')
    sessionStorage.setItem(again, String(Date.now()))
    setTimeout(() => location.reload(), 900)
  })
  const sensitivity = () => (0.00235 * prefs.sensitivity) / 100
  const maxPitch = (85 * Math.PI) / 180
  function look(x: number, y: number) {
    if (!control() || !Number.isFinite(x + y)) return
    if (story) return story.look(x, y)
    if (sim.hidden) return
    // YXZ camera faces local -Z. Positive Y rotation turns left.
    sim.player.yaw -= x
    sim.player.pitch = clamp(sim.player.pitch - y, -maxPitch, maxPitch)
  }
  document.addEventListener('mousemove', (e) => {
    if (locked && document.pointerLockElement === canvas)
      look(e.movementX * sensitivity(), e.movementY * sensitivity())
  })
  function interact() {
    if (story) return story.interact()
    sim.interact()
    sync()
  }
  window.addEventListener('keydown', (e) => {
    if (e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement) return
    if (e.code === 'KeyM' && !e.repeat && screen.panel === 'map') return resume()
    if (e.code === 'Escape') {
      // Browsers can release pointer lock before delivering Escape.
      if (!e.repeat && screen.panel !== 'paused' && screen.panel !== 'town-pause') back()
      return
    }
    if (e.metaKey || e.ctrlKey || e.repeat) return
    if (story && !story.paused && !opening) {
      const { mode } = story.street
      if (['KeyE', 'Space', 'Enter'].includes(e.code) && ['talk', 'card', 'scene'].includes(mode)) return story.next()
      if (mode === 'choice' && /^Digit[1-9]$/.test(e.code)) return void story.act('option-' + (+e.code.slice(5) - 1))
      if (e.code === 'KeyQ' && control()) return story.drink()
      if (e.code === 'KeyM' && control()) return story.chart()
    }
    if (!control()) return
    if (e.code.startsWith('Arrow')) e.preventDefault()
    keys.add(e.code)
    if (e.code === 'KeyE') interact()
  })
  window.addEventListener('keyup', (e) => keys.delete(e.code))
  const dragStick = (e: PointerEvent) => {
    const b = stick.getBoundingClientRect()
    let x = (e.clientX - b.x - b.width / 2) / (b.width * 0.32),
      z = (e.clientY - b.y - b.height / 2) / (b.height * 0.32)
    const n = Math.max(Math.hypot(x, z), 1)
    ax = x / n
    az = z / n
    thumb.style.transform = 'translate(' + ax * b.width * 0.27 + 'px,' + az * b.width * 0.27 + 'px)'
  }
  function onDown(el: HTMLElement, fn: (e: PointerEvent) => void) {
    el.addEventListener('pointerdown', (e) => {
      if (!control()) return
      if (el === canvas && e.pointerType === 'mouse' && locked) return
      // A locked mouse refuses capture. The press itself still counts.
      try {
        el.setPointerCapture(e.pointerId)
      } catch {}
      fn(e)
    })
  }
  onDown(canvas, (e) => {
    if (dragging === -1) {
      dragging = e.pointerId
      px = e.clientX
      py = e.clientY
    }
  })
  onDown(stick, (e) => {
    joystick = e.pointerId
    dragStick(e)
  })
  onDown($('sprint'), (e) => (sprint = e.pointerId))
  onDown($('use'), interact)
  onDown($('tea'), () => story?.drink())
  document.addEventListener('pointermove', (e) => {
    if (e.pointerId === joystick) dragStick(e)
    if (e.pointerId === dragging && !locked) {
      const f = e.pointerType === 'mouse' ? sensitivity() : 2.55 / Math.min(innerHeight, innerWidth)
      look((e.clientX - px) * f, (e.clientY - py) * f)
      px = e.clientX
      py = e.clientY
    }
  })
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'])
    document.addEventListener(name, (event) => {
      const id = (event as PointerEvent).pointerId
      if (joystick === id) resetStick()
      if (sprint === id) sprint = -1
      if (dragging === id) dragging = -1
    })
  document.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-do]')
    const type = (e as PointerEvent).pointerType
    if (!btn) {
      if (story && !story.paused && ['talk', 'card'].includes(story.street.mode)) return story.next()
      if (e.target === canvas && type === 'mouse' && !locked) {
        useMouse = true
        lock()
      }
      return
    }
    if (type) useMouse = type === 'mouse'
    const action = btn.dataset.do!
    if ((story || sim.state !== 'paused') && !['start', 'retry', 'home', 'pause'].includes(action)) {
      unlock()
      if (action !== 'audio') sound.cue('click', sim)
    }
    if (story && action !== 'home' && story.act(action)) return
    switch (action) {
      case 'story': {
        const s = readSave()
        if (underway(s)) void enterTown()
        else if (s?.done) void openJournal()
        else tale()
        break
      }
      case 'journal':
        void openJournal()
        break
      case 'story-new':
        screen.present(
          'wipe',
          '<h2 id="panel-title">داستان از اول؟</h2><div class="detail"><p>فصل‌های باز و پایان‌هایی که دیده‌ای می‌مانند، ولی تصمیم‌ها و کاپشن‌ها از نو شروع می‌شوند.</p></div><nav><button class="primary" data-do="story-wipe">از اول شروع کن</button><button class="secondary" data-do="back">نه، برگرد</button></nav>',
        )
        break
      case 'code':
        void import('./story/play').then((play) => screen.present('code', play.codePanel(story ? story.street.save : play.restore())))
        break
      case 'code-copy': {
        const box = $<HTMLTextAreaElement>('code')
        box.select()
        const told = () => ($('code-note').textContent = 'کپی شد. آن‌طرف، همین‌جا بچسبان.')
        if (navigator.clipboard) void navigator.clipboard.writeText(box.value).then(told, () => document.execCommand('copy') && told())
        else if (document.execCommand('copy')) told()
        break
      }
      case 'code-use':
        void import('./story/play').then((play) => {
          const next = play.unpack($<HTMLTextAreaElement>('code-in').value)
          if (!next) return void ($('code-note').textContent = 'این کد درست نیست. کامل کپی‌اش کن.')
          leaveTown()
          writeSave(next)
          begin(false)
        })
        break
      case 'story-wipe':
        void import('./story/play').then((play) => {
          const old = story ? story.street.save : play.restore()
          leaveTown()
          writeSave({ ...play.blank(), best: old.best, endings: old.endings })
          tale()
        })
        break
      case 'players':
        // Another player is another story. Leave this one safely first.
        if (story) {
          leaveTown()
          begin(false)
        }
        screen.present('players', playersPanel())
        break
      case 'player-add':
      case 'player-rename': {
        const name = $<HTMLInputElement>('player-name').value
        const ok = action === 'player-add' ? addPlayer(name) : renamePlayer(name)
        if (ok) enrol()
        screen.present('players', playersPanel(ok ? 'آماده شد!' : name.trim() ? 'جا برای نفر تازه نیست.' : 'اول یک اسم بنویس.'))
        break
      }
      case 'scores':
        screen.present('scores', featsPanel(prefs.best.map((t) => timer(t, true))))
        break
      case 'start':
        storyRun = false
        begin()
        break
      case 'retry':
        begin()
        break
      case 'pause':
        pause()
        break
      case 'revisit':
        if (sim.state === 'win' && sim.outsideStory) {
          sound.clear()
          sim.revisit()
          fromX = sim.player.x
          fromZ = sim.player.z
          sync()
          lock()
        }
        break
      case 'resume':
        resume()
        break
      case 'home':
        leaveTown()
        begin(false)
        break
      case 'back':
        back()
        break
      case 'audio':
        prefs.muted = !prefs.muted
        if (prefs.volume === 0) {
          prefs.muted = false
          prefs.volume = 65
          if ($('volume')) $<HTMLInputElement>('volume').value = '65'
        }
        save(prefs)
        volume()
        break
      case 'quit':
        window.close()
        break
      case 'full':
        if (!document.fullscreenEnabled) screen.present('app', homeScreen)
        else if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
        else void document.documentElement.requestFullscreen().catch(() => {})
        break
      case 'meter-on':
      case 'meter-off':
        prefs.meter = action === 'meter-on'
        save(prefs)
        showMeter()
        screen.show('settings', sim)
        break
      case 'high':
      case 'low':
      case 'plain': {
        const weak = action === 'plain'
        prefs.high = action === 'high'
        save(prefs)
        remember(weak)
        // Surfaces are made once, when the game opens.
        if (weak !== level.plain) {
          if (story) writeSave(story.street.save)
          veil('در حال عوض کردن کیفیت تصویر…')
          setTimeout(() => location.reload(), 350)
          break
        }
        resize()
        screen.show('settings', sim)
        break
      }
      default:
        if (/^player-\d+$/.test(action)) {
          choosePlayer(roster().list[+action.slice(7)].id)
          enrol()
          screen.present('players', playersPanel())
        } else if (/^(chapter-\d+|seek-\w+|last-word|credits)$/.test(action)) void enterTown(action)
        else screen.show(action, sim)
    }
  })
  document.addEventListener('input', (e) => {
    if (e.target === $('sensitivity')) {
      prefs.sensitivity = +$<HTMLInputElement>('sensitivity').value
      $('sensitivity-value').textContent = fa(prefs.sensitivity) + '٪'
      save(prefs)
      return
    }
    if (!(e.target instanceof HTMLInputElement)) return
    const id = e.target.id
    if (id !== 'volume' && id !== 'music' && id !== 'effects' && id !== 'dialogue') return
    prefs[id] = e.target.valueAsNumber
    if (id === 'volume') prefs.muted = false
    volume()
    save(prefs)
  })
  function enrol() {
    prefs.best = readRuns(prefs.best)
    save(prefs)
    invite()
  }
  enrol()
  // Chapter zero is the original escape. Fetch the neighbours meanwhile.
  function tale() {
    storyRun = true
    begin()
    // The street opens with a voice.
    void sound.voices?.load('00')
    void import('./story/play').then((play) => play.prepare()).catch(() => {})
  }
  const pad = createPad({
    live: control,
    reading: () => (!story || story.paused || opening ? '' : story.street.mode === 'scene' ? 'scene' : ['talk', 'card'].includes(story.street.mode) ? 'text' : ''),
    use: interact,
    drink: () => story?.drink(),
    chart: () => story?.chart(),
    next: () => story?.next(),
    pan: (x, y) => story?.pan(x, y),
    pause,
    back,
    seen(on) {
      if (on) useMouse = false
      if (!on || !document.pointerLockElement) return
      // Letting go of the mouse is no pause here.
      locked = false
      document.exitPointerLock()
    },
  })
  let shaken = ''
  /** What the hands should feel: a chase, a catch, an explosion of a boiler. */
  function shake() {
    if (!pad.active) return
    const now = story ? (story.street.mode === 'fallen' ? 'fall' : story.live && story.street.chased ? 'chase' : '') : sim.state === 'caught' ? 'fall' : sim.state === 'playing' && sim.mode === 'CHASING' ? 'chase' : ''
    if (now === shaken) return
    shaken = now
    if (now === 'fall') pad.rumble(1, 0.7, 600)
    else if (now === 'chase') pad.rumble(0.35, 0.8, 260)
  }
  const turn = (axis: 'x' | 'y') => (axis === 'x' ? (+keys.has('ArrowRight') - +keys.has('ArrowLeft')) * 2.35 + (pad.out.lookX * 3.1 * prefs.sensitivity) / 100 : (+keys.has('ArrowDown') - +keys.has('ArrowUp')) * 1.6 + (pad.out.lookY * 2 * prefs.sensitivity) / 100)
  const input = { x: 0, z: 0, sprint: false }
  const fixed = 1 / 60
  let fromX = sim.player.x,
    fromZ = sim.player.z,
    elapsed = 0,
    prev = performance.now(),
    frames = 0,
    sum = 0,
    longest = 0,
    busy = 0,
    fps = 0
  const qa = import.meta.env.DEV || new URLSearchParams(location.search).has('qa')
  function steer() {
    input.x = +keys.has('KeyD') - +keys.has('KeyA') + ax + pad.out.x
    input.z = +keys.has('KeyS') - +keys.has('KeyW') + az + pad.out.z
    input.sprint = keys.has('ShiftLeft') || keys.has('ShiftRight') || sprint !== -1 || pad.out.sprint
  }
  function update(dt: number) {
    if (opening) return
    if (storyRun && !story && sim.state === 'epilogue' && sim.epilogueTime > leaving - 0.03) return void enterTown()
    if (story) {
      steer()
      story.update(freeze ? 0 : dt, input, {
        x: turn('x'),
        y: turn('y'),
      })
      if (qa) Object.assign(window, { __STORY__: story, __STORY_FPS__: fps, __STORY_INFO__: view.renderer.info.render, __STORY_AUDIO__: sound.diagnostics() })
      return
    }
    if (!freeze) {
      steer()
      if (sim.inControl || sim.state === 'caught') elapsed += dt
      // The head turns by the clock of the screen: in whole steps it would stutter.
      if (sim.inControl) look(turn('x') * dt, turn('y') * dt)
      while (elapsed >= fixed) {
        fromX = sim.player.x
        fromZ = sim.player.z
        sim.tick(fixed, input)
        elapsed -= fixed
      }
      sync()
      sound.update(sim, dt)
      // His mouth follows his own recorded voice.
      const said = sound.lips(dt)
      view.share.actor.speak(said?.who === 'boss' ? said.open : 0)
    }
    screen.update(sim)
    // Only interpolate translation. Apply mouse rotation on the very next render.
    const blend = elapsed / fixed
    view.draw(
      sim,
      freeze || sim.state === 'paused' ? 0 : dt,
      fromX + (sim.player.x - fromX) * blend,
      fromZ + (sim.player.z - fromZ) * blend,
    )
    if (qa) {
      const r = view.renderer.info
      Object.assign(window, {
        __THREE_GAME_DIAGNOSTICS__: {
          renderer: { ...r.render, ...r.memory },
          fps,
          state: sim.state,
          time: sim.time,
          player: sim.player,
          camera: {
            x: view.camera.position.x,
            y: view.camera.position.y,
            z: view.camera.position.z,
            yaw: view.camera.rotation.y,
            pitch: view.camera.rotation.x,
            roll: view.camera.rotation.z,
          },
          locked,
          sensitivity: prefs.sensitivity,
          sprinting: sim.sprinting,
          enemy: sim.enemy,
          enemyVisible: view.inspector.visible,
          rig: view.sampleRig(),
          heated: sim.heated,
          entering: sim.entering,
          graceRemaining: sim.graceRemaining,
          doorTravel: sim.doorTravel,
          mode: sim.mode,
          inspector: {
            age: sim.inspector.age,
            sight: sim.inspector.visible,
            goal: sim.target,
            memory: sim.lastKnown,
            waypoint: sim.inspector.waypoint,
            subtitle: sim.talkTime > 0 ? sim.dialogue : '',
          },
          temp: sim.temp,
          stamina: sim.stamina,
          hidden: sim.hidden,
          near: sim.near,
          open: sim.open,
          taken: [...sim.taken],
          keyAvailable: sim.keyAvailable,
          keySpot: sim.keySpot,
          keyPose: view.keyPose(),
          keyIds: view.keyIds(),
          canEscape: sim.canEscape,
          heater: sim.heater,
          catchTime: sim.catchTime,
          epilogueTime: sim.epilogueTime,
          noticed: sim.noticed,
          canEnd: sim.canEnd,
          closing: sim.closing,
          audio: sound.diagnostics(),
          touch,
          quality: level.plain ? 'plain' : prefs.high ? 'high' : 'low',
          scale: level.scale,
        },
      })
    }
  }
  if (ps4) document.documentElement.classList.add('console')
  let meter: HTMLElement | null = null
  // The share of the graphics card, where the browser tells it: the clock runs for one picture at a time.
  const gl = view.renderer.getContext() as WebGL2RenderingContext
  let watch: { TIME_ELAPSED_EXT: number } | null | undefined,
    query: WebGLQuery | null = null,
    asked = false,
    card = 0,
    cards = 0
  function clockIn() {
    if (!meter) return false
    if (watch === undefined) watch = gl.getExtension('EXT_disjoint_timer_query_webgl2')
    if (!watch) return false
    if (asked) {
      if (!gl.getQueryParameter(query!, gl.QUERY_RESULT_AVAILABLE)) return false
      card += gl.getQueryParameter(query!, gl.QUERY_RESULT) / 1e6
      cards++
    }
    asked = true
    gl.beginQuery(watch.TIME_ELAPSED_EXT, (query ??= gl.createQuery()!))
    return true
  }
  function showMeter() {
    meter?.remove()
    meter = null
    if (!prefs.meter) return
    meter = document.createElement('div')
    meter.id = 'meter'
    meter.dir = 'ltr'
    document.body.append(meter)
  }
  showMeter()
  function frame(now: number) {
    const begun = performance.now()
    const passed = Math.max(0, (now - prev) / 1000)
    prev = now
    sum += passed
    frames++
    longest = Math.max(longest, passed)
    if (sum >= 1) {
      fps = Math.round(frames / sum)
      // The slowest picture of the second and our own share of the time tell a stutter from a slow console.
      if (meter) meter.textContent = `${fps} FPS · ${canvas.height}p · ${Math.round(longest * 1000)} ms · JS ${((busy / frames) * 1000).toFixed(1)}${cards ? ` · GPU ${(card / cards).toFixed(1)}` : ''}`
      card = cards = 0
      sum = frames = longest = busy = 0
    }
    const dt = beat(passed)
    // Only a walk through the world tells how fast the device is.
    if (control() && !document.hidden) pace.frame(dt)
    if (!opening) pad.poll(Math.min(dt, 0.1))
    shake()
    const timed = clockIn()
    update(Math.min(dt, 0.1))
    if (timed) gl.endQuery(watch!.TIME_ELAPSED_EXT)
    busy += (performance.now() - begun) / 1000
    requestAnimationFrame(frame)
  }
  if (qa) {
    Object.assign(window, {
      __THREE_GAME_TEST_HOOKS__: {
        inspectKey: () => view.inspectKey(sim),
        seed: (seed: number) => {
          pickKey = createKeyPicker(seed)
        },
        setPausedForScreenshot: (value: boolean) => {
          freeze = value
        },
        place: (x: number, z: number, yaw: number, pitch = -0.06) => {
          sim.state = 'playing'
          Object.assign(sim.player, { x, z, yaw, pitch })
        },
        setState: (name: string) => {
          const angles: Record<string, [number, number]> = {
            'portrait-front': [0, 0.94],
            'portrait-quarter': [0.7, 1.18],
            'portrait-profile': [1.32, 1.62],
          }
          const keyView = keySpots.find((spot) => name === 'key-' + spot.id)
          const valid = [
            ...Object.keys(angles),
            'menu',
            'settings',
            'win',
            'alley',
            'vigil',
            'writing',
            'flag',
            'remnants',
            'lane-back',
            'dormant',
            'entry',
            'active-play',
            'chase',
            'caught',
            'fail',
            'kitchen',
            'kitchen-active',
            'locked-gate',
            'courtyard',
            'pause',
          ]
          if (!keyView && !valid.includes(name)) throw new Error('Unknown view')
          sound.clear()
          release()
          const endViews: Record<string, number[]> = {
            alley: [0, -10.94, 0, -0.08],
            vigil: [0.82, -14.79, -0.32, -0.235],
            writing: [-2.32, -14.87, 0, 0.015],
            flag: [3.17, -15.07, -0.23, 0.13],
            remnants: [-2.34, -12.49, 0, -0.81],
            'lane-back': [2.8, -15.75, 2.71, -0.055],
            win: [0, -10.94, 0, -0.08],
          }
          const yard = name === 'courtyard' || !!endViews[name]
          const fixedSpot = keyView ?? (yard || name === 'kitchen-active' ? keySpots[0] : null)
          sim = fixedSpot ? new Game(cue, () => fixedSpot) : newRound()
          lastState = ''
          elapsed = 0
          if (name !== 'menu' && name !== 'settings') sim.state = 'playing'
          const portrait = angles[name]
          if (portrait || ['active-play', 'chase', 'caught', 'fail', 'entry'].includes(name)) {
            sim.interact()
            const steps =
              name === 'fail' || name === 'caught'
                ? 900
                : name === 'chase' || portrait
                  ? 302
                  : name === 'entry'
                    ? 234
                    : 64
            for (let i = 0; i < steps; i++) {
              sim.tick(1 / 60, { x: 0, z: 0, sprint: false })
              view.previewStep(sim, 1 / 60)
              // Use the encounter's actual outcome, independent of chase speed.
              if (name === 'fail' && sim.state === 'lost') break
              if (name === 'caught' && sim.catchTime >= 1.55) break
            }
            if (name === 'fail' && sim.state !== 'lost') throw Error('Capture did not reach defeat')
            if (name === 'caught' && sim.state !== 'caught') throw Error('Capture missed coat fitting')
            // Staged doorway inspection gets an unobstructed view down the entry lane.
            if (name === 'entry') Object.assign(sim.player, { x: 1.55, z: -1.12 })
            if (portrait) {
              const [offset, range] = portrait
              const yaw = sim.enemy.yaw + offset
              Object.assign(sim.player, {
                x: sim.enemy.x + range * Math.sin(yaw),
                z: sim.enemy.z + range * Math.cos(yaw),
                yaw,
                pitch: -0.06,
              })
            }
            if (name === 'chase' || name === 'entry') {
              sim.player.yaw = Math.atan2(sim.player.x - sim.enemy.x, sim.player.z - sim.enemy.z)
              sim.player.pitch = -0.112
            }
            if (name === 'active-play') {
              sim.player.yaw = -0.14
              sim.player.pitch = -0.29
            }
          }
          if (keyView) {
            sim.interact()
            const d = keyView.id === 'sofa' ? 0.75 : 1.1
            Object.assign(sim.player, {
              x: keyView.x + d * Math.sin(keyView.yaw),
              z: keyView.z + d * Math.cos(keyView.yaw),
              yaw: keyView.yaw,
              pitch: Math.atan2(keyView.y - 1.585, d),
            })
            for (let i = 0; i < 29; i++) sim.tick(1 / 60, { x: 0, z: 0, sprint: false })
          }
          if (name === 'kitchen-active' || yard) sim.interact()
          if (name === 'kitchen' || name === 'kitchen-active') {
            Object.assign(sim.player, { x: 6.42, z: -0.91, yaw: -0.61, pitch: -0.177 })
          }
          if (name === 'locked-gate') Object.assign(sim.player, { x: -3.67, z: -8.92, yaw: 0, pitch: 0 })
          if (yard) {
            Object.assign(sim.player, { x: 8.35, z: -2.14, yaw: 0 })
            sim.interact()
            Object.assign(sim.player, { x: 2.05, z: -3, yaw: 0 })
            sim.interact()
            sim.doorTravel[0] = 1
            Object.assign(sim.player, { x: 1.75, z: -4.74, yaw: 0.7, pitch: -0.072 })
            if (endViews[name]) {
              Object.assign(sim.player, { x: -3.67, z: -8.92, yaw: 0, pitch: 0 })
              sim.interact()
              if (sim.state !== 'epilogue') throw Error('Gate did not unlock')
              const [x, z, yaw, pitch] = endViews[name]
              Object.assign(sim.player, { x, z, yaw, pitch })
              for (let i = 0; i < (name === 'win' ? 5405 : 334); i++)
                sim.tick(1 / 60, { x: 0, z: 0, sprint: false })
            }
          }
          fromX = sim.player.x
          fromZ = sim.player.z
          if (name === 'pause') sim.state = 'paused'
          sync()
          if (name === 'settings') screen.show(name, sim)
          screen.update(sim)
          view.draw(sim, name === 'win' ? 2 : sim.inspectorPresent && sim.inControl ? 0 : 0.22)
          return { state: name }
        },
      },
    })
  }
  invite()
  update(0.016)
  $('loading').remove()
  started()
  requestAnimationFrame(frame)
}
boot().catch((err) => {
  console.error(err)
  $('loading').textContent = 'بارگذاری انجام نشد. مرورگر دارای WebGL 2 لازم است.'
})
