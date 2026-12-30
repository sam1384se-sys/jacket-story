import { chromium } from 'playwright'
import { createServer } from 'node:http'
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { extname } from 'node:path'
import { strict as assert } from 'node:assert'
const mime = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.glb': 'model/gltf-binary',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
}
const dir = process.argv[2] || 'dist'
const files = new Set(readdirSync(dir, { recursive: true }).map((s) => s.replaceAll('\\', '/')))
const data = { requested: [], errors: [], bytes: 0 }
const host = createServer((req, res) => {
  const file = req.url === '/winter/' ? 'index.html' : req.url.slice('/winter/'.length)
  if (!req.url.startsWith('/winter/') || !files.has(file) || !mime[extname(file)]) {
    res.writeHead(404)
    res.end()
    return
  }
  const buffer = readFileSync(dir + '/' + file)
  data.requested.push(file)
  data.bytes += buffer.length
  res.setHeader('content-type', mime[extname(file)])
  res.end(buffer)
})
await new Promise((ok) => host.listen(0, '127.0.0.1', ok))
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : { channel: 'chromium' })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  page.on('pageerror', (e) => data.errors.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') data.errors.push(e.text())
  })
  await page.addInitScript(() => {
    // Tap only the game's master output, without touching any system audio settings.
    const connect = AudioNode.prototype.connect
    AudioNode.prototype.connect = function (node, ...args) {
      if (node instanceof AudioDestinationNode && this instanceof GainNode) {
        const c = this.context,
          out = c.createMediaStreamDestination()
        connect.call(this, out)
        window.samples = []
        const rec = new MediaRecorder(out.stream, { mimeType: 'audio/webm;codecs=opus' })
        rec.ondataavailable = async (e) => window.samples.push(...new Uint8Array(await e.data.arrayBuffer()))
        window.rec = rec
        rec.start(300)
      }
      return connect.call(this, node, ...args)
    }
  })
  await page.goto('http://127.0.0.1:' + host.address().port + '/winter/')
  await page.waitForSelector('#loading', { state: 'detached', timeout: 45000 })
  data.normal = await page.evaluate(
    () => !window.__THREE_GAME_DIAGNOSTICS__ && !window.__THREE_GAME_TEST_HOOKS__,
  )
  assert(data.normal)
  await page.locator('[data-do=start]').click()
  await page.keyboard.press('e')
  await page.waitForFunction(() => document.querySelector('#action').textContent.includes('خاموش'))
  await page.waitForSelector('[data-do=retry]', { timeout: 17000 })
  await page.evaluate(() => window.rec.stop())
  await page.waitForTimeout(500)
  const audio = await page.evaluate(() => window.samples)
  data.audioBytes = audio.length
  assert(data.audioBytes > 2000)
  writeFileSync('artifacts/game-audio.webm', Buffer.from(audio))
  assert.deepEqual(data.errors, [])
  assert(data.bytes < 25000000)
  data.ok = true
  console.log(data)
} finally {
  writeFileSync('artifacts/release.json', JSON.stringify(data, null, 2))
  await browser.close()
  host.close()
}
