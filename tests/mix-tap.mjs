import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

// Tap the real post-mix signal in Chromium. No microphone or host audio access.
export async function tap(page) {
  await page.addInitScript(() => {
    const connect = AudioNode.prototype.connect
    window.masters = 0
    AudioNode.prototype.connect = function (node, ...args) {
      if (node instanceof AudioDestinationNode && this instanceof GainNode) {
        window.masters++
        const c = this.context,
          out = c.createMediaStreamDestination()
        const meter = c.createAnalyser()
        meter.fftSize = 4096
        connect.call(this, meter)
        connect.call(this, out)
        const pcm = new Float32Array(meter.fftSize)
        window.rms = () => {
          meter.getFloatTimeDomainData(pcm)
          return Math.sqrt(pcm.reduce((s, v) => s + v * v, 0) / pcm.length)
        }
        window.recordMix = () => {
          const rec = new MediaRecorder(out.stream, {
            mimeType: 'audio/webm;codecs=opus',
            audioBitsPerSecond: 112000,
          })
          const chunks = []
          rec.ondataavailable = (e) => chunks.push(e.data)
          rec.start()
          window.finishMix = () =>
            new Promise((resolve) => {
              rec.onstop = async () =>
                resolve(Array.from(new Uint8Array(await new Blob(chunks).arrayBuffer())))
              rec.stop()
            })
        }
      }
      return connect.call(this, node, ...args)
    }
  })
}

// Optional --demo records the same unpaused browser frames and mix in one take.
const clips = new WeakMap()
export async function startClip(page) {
  if (!process.argv.includes('--demo')) return page.evaluate(() => window.recordMix())
  const client = await page.context().newCDPSession(page)
  const frames = []
  client.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    frames.push({ time: metadata.timestamp, data })
    void client.send('Page.screencastFrameAck', { sessionId }).catch(() => {})
  })
  await client.send('Page.startScreencast', { format: 'jpeg', quality: 90, maxWidth: 1024, maxHeight: 576 })
  const t = await page.evaluate(() => {
    window.recordMix()
    return Date.now() / 1000
  })
  clips.set(page, { client, frames, t })
}

export async function finish(page, name, folder = 'artifacts/audio-after') {
  const clip = clips.get(page)
  if (clip) {
    await clip.client.send('Page.stopScreencast')
    await clip.client.detach()
    clips.delete(page)
  }
  const bytes = await page.evaluate(() => window.finishMix())
  assert(bytes.length > 3000)
  mkdirSync(folder, { recursive: true })
  const path = folder + '/' + name
  writeFileSync(path + '.webm', Buffer.from(bytes))
  if (clip) {
    const dir = 'artifacts/tmp/film-' + name
    mkdirSync(dir, { recursive: true })
    const frames = clip.frames.filter((f) => f.time >= clip.t)
    assert(frames.length > 40)
    const sequence = []
    for (const [i, frame] of frames.entries()) {
      const file = i + '.jpg'
      writeFileSync(dir + '/' + file, Buffer.from(frame.data, 'base64'))
      const duration = (frames[i + 1]?.time ?? frame.time + 0.1) - (i === 0 ? clip.t : frame.time)
      sequence.push("file '" + file + "'", 'duration ' + duration.toFixed(5))
    }
    const list = dir + '/frames.ffconcat'
    writeFileSync(list, sequence.join('\n') + '\n')
    execFileSync('ffmpeg', [
      '-v',
      'error',
      '-y',
      '-f',
      'concat',
      '-safe',
      '0',
      '-i',
      list,
      '-i',
      path + '.webm',
      '-r',
      '25',
      '-c:v',
      'libx264',
      '-crf',
      '18',
      '-preset',
      'fast',
      '-pix_fmt',
      'yuv420p',
      '-c:a',
      'aac',
      '-b:a',
      '144k',
      '-movflags',
      '+faststart',
      path + '.mp4',
    ])
    console.log(name, frames.length, 'browser frames')
  }
}
