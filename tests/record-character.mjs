// Capture the unpaused WebGL view via Chromium. The Persian DOM overlay
// stays in the full-screen evidence captured by tests/play.mjs.
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'

const url = new URL(process.env.URL || 'http://127.0.0.1:5188/')
url.searchParams.set('qa', '')
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : { channel: 'chromium' })
const temp = 'artifacts/tmp/character-live.webm'
const fixed = process.argv.includes('--fixed')
const out = fixed ? 'artifacts/character/stride.mp4' : 'artifacts/character/live.mp4'
const frames = 'artifacts/tmp/character-frames'
let count = 0
try {
  const page = await browser.newPage({ viewport: { width: 1024, height: 576 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.goto(url.href)
  await page.waitForSelector('#loading', { state: 'detached', timeout: 90000 })
  const rect = await page.locator('[data-do=start]:visible').first().boundingBox()
  const x = Math.floor(rect.x + rect.width / 2),
    y = Math.floor(rect.y + rect.height / 2)
  await page.mouse.click(x, y)
  await page.waitForFunction(() => window.__THREE_GAME_DIAGNOSTICS__.locked)
  await page.keyboard.press('e')
  await page.waitForFunction(() => window.__THREE_GAME_DIAGNOSTICS__.heated)
  const p = await page.evaluate(() => window.__THREE_GAME_DIAGNOSTICS__.player)
  const yaw = Math.atan2(p.x - 2.05, p.z + 3.1)
  await page.mouse.move(x - Math.round((yaw - p.yaw) / 0.00235), y - Math.round((-0.14 - p.pitch) / 0.00235))
  await page.waitForFunction(
    (target) => Math.abs(window.__THREE_GAME_DIAGNOSTICS__.camera.yaw - target) < 0.02,
    yaw,
  )
  await page.waitForFunction(() => window.__THREE_GAME_DIAGNOSTICS__.graceRemaining < 0.65)
  mkdirSync('artifacts/character', { recursive: true })
  if (fixed) {
    // Reuse the game's requestAnimationFrame callback, sampling one image
    // every two physics ticks. Capture before the WebGL backbuffer swaps.
    mkdirSync(frames, { recursive: true })
    await page.evaluate(
      () =>
        new Promise((resolve) => {
          const native = window.requestAnimationFrame.bind(window)
          native(() => {
            window.requestAnimationFrame = (next) => {
              window.drawNext = next
              return 0
            }
            native((stamp) => {
              window.timestamp = stamp
              resolve()
            })
          })
        }),
    )
    const states = new Set()
    while (count < 210) {
      const samples = await page.evaluate(() => {
        const batch = [],
          canvas = document.querySelector('canvas')
        for (let i = 0; i < 5; i++) {
          window.timestamp += 1000 / 30
          window.drawNext(window.timestamp)
          const d = window.__THREE_GAME_DIAGNOSTICS__
          batch.push({
            state: d.state === 'playing' ? d.mode : d.state,
            image: canvas.toDataURL('image/jpeg', 0.952).split(',')[1],
          })
        }
        return batch
      })
      for (const sample of samples) {
        states.add(sample.state)
        writeFileSync(
          frames + '/' + String(count++).padStart(3, '0') + '.jpg',
          Buffer.from(sample.image, 'base64'),
        )
      }
      if (states.has('lost')) break
    }
    assert.deepEqual([...states], ['ALERTED', 'ENTERING', 'INVESTIGATING', 'CHASING', 'caught', 'lost'])
    assert.deepEqual(errors, [])
  } else {
    const clip = await page.evaluate(async () => {
      const stream = document.querySelector('canvas').captureStream(30)
      const recorder = new MediaRecorder(stream, {
        mimeType: 'video/webm;codecs=vp8',
        videoBitsPerSecond: 6500000,
      })
      const chunks = []
      recorder.ondataavailable = (ev) => chunks.push(ev.data)
      const done = new Promise((resolve) => {
        recorder.onstop = resolve
      })
      recorder.start()
      const states = new Set()
      const start = performance.now()
      for (;;) {
        await new Promise(requestAnimationFrame)
        const d = window.__THREE_GAME_DIAGNOSTICS__
        states.add(d.state === 'playing' ? d.mode : d.state)
        if (d.state === 'lost' || performance.now() - start > 16000) break
      }
      await new Promise((r) => setTimeout(r, 700))
      recorder.stop()
      await done
      stream.getTracks().forEach((t) => t.stop())
      const data = await new Promise((r) => {
        const reader = new FileReader()
        reader.onload = () => r(reader.result)
        reader.readAsDataURL(new Blob(chunks))
      })
      return { data, states: Array.from(states) }
    })
    assert.deepEqual(errors, [])
    assert.deepEqual(clip.states, ['ALERTED', 'ENTERING', 'INVESTIGATING', 'CHASING', 'caught', 'lost'])
    console.log(clip.states)
    mkdirSync('artifacts/tmp', { recursive: true })
    mkdirSync('artifacts/character', { recursive: true })
    writeFileSync(temp, Buffer.from(clip.data.split(',')[1], 'base64'))
  }
} finally {
  await browser.close()
}
if (fixed)
  execFileSync('ffmpeg', [
    '-v',
    'error',
    '-y',
    '-framerate',
    '30',
    '-i',
    frames + '/%03d.jpg',
    '-frames:v',
    String(count),
    '-an',
    '-vcodec',
    'libx264',
    '-preset',
    'veryfast',
    '-crf',
    '16',
    '-pix_fmt',
    'yuv420p',
    '-movflags',
    '+faststart',
    out,
  ])
else
  execFileSync('ffmpeg', [
    '-v',
    'error',
    '-y',
    '-i',
    temp,
    '-an',
    '-vcodec',
    'libx264',
    '-preset',
    'veryfast',
    '-crf',
    '17',
    '-pix_fmt',
    'yuv420p',
    '-fps_mode',
    'vfr',
    '-movflags',
    '+faststart',
    out,
  ])
console.log(
  execFileSync(
    'ffprobe',
    ['-v', 'error', '-show_entries', 'stream=duration,width,height,nb_frames', '-of', 'json', out],
    { encoding: 'utf8' },
  ),
)
