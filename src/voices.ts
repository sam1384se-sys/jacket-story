import { file } from './files'
import { clamp } from './sim'

// Every sentence is a short recording of its own. A pack holds the sentences of
// one chapter behind a small table: how many, then the key and size of each.
// Packs are written by tools/voices.py, which has to agree on the key below.
export const key = (who: string, text: string) => {
  let h = 0x811c9dc5
  for (const c of new TextEncoder().encode(who + '|' + text)) h = Math.imul(h ^ c, 0x01000193)
  return h >>> 0
}
type Clip = { data?: ArrayBuffer; sound?: Promise<AudioBuffer>; ready?: AudioBuffer }
export type Said = { who: string; text: string; seconds: number }

export class Voices {
  private packs = new Map<string, Promise<void> | null>()
  private clips = new Map<number, Clip>()
  private fresh: Clip[] = []
  private now: { source: AudioBufferSourceNode; gain: GainNode; from: number; said: Said } | null = null
  private wanted = 0
  private coming = 0
  private ear: AnalyserNode
  private wave = new Float32Array(512)
  private open = 0
  private ctx: AudioContext
  private out: AudioNode
  constructor(ctx: AudioContext, out: AudioNode) {
    this.ctx = ctx
    this.out = out
    this.ear = ctx.createAnalyser()
    this.ear.fftSize = 512
  }
  load(name: string) {
    const known = this.packs.get(name)
    if (known) return known
    this.coming++
    const job = fetch(file(`./voice/${name}.voice`))
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('Voice ' + r.status))))
      .then((data) => {
        const view = new DataView(data),
          n = view.getUint32(0, true)
        for (let i = 0, at = 4 + n * 8; i < n; i++) {
          const id = view.getUint32(4 + i * 8, true),
            size = view.getUint32(8 + i * 8, true)
          if (!this.clips.has(id)) this.clips.set(id, { data: data.slice(at, at + size) })
          at += size
        }
      })
      // A lost connection must not silence the rest of the story.
      .catch((e) => (this.packs.delete(name), console.warn(e)))
      .finally(() => this.coming--)
    this.packs.set(name, job)
    return job
  }
  // Decoded a moment early, a voice can start on the very frame its words appear.
  prepare(who: string, text: string) {
    const clip = this.clips.get(key(who, text))
    if (!clip?.data) return clip
    clip.sound ??= this.ctx.decodeAudioData(clip.data.slice(0)).then((b) => (clip.ready = b))
    clip.sound.catch(() => (clip.data = undefined))
    this.fresh = [clip, ...this.fresh.filter((c) => c !== clip)]
    for (const old of this.fresh.splice(48)) old.sound = old.ready = undefined
    return clip
  }
  has(who: string, text: string) {
    return !!this.clips.get(key(who, text))?.data
  }
  /** Starts the sentence, on time or as soon as it is there. False when nobody recorded it. */
  say(who: string, text: string, pan = 0, near = 1, delay = 0, patience = 1.2): boolean {
    this.stop()
    const turn = this.wanted,
      due = this.ctx.currentTime + delay
    const clip = this.prepare(who, text)
    if (!clip?.sound) {
      // The pack may be a moment away.
      if (!this.coming) return false
      void Promise.all(this.packs.values()).then(() => {
        const left = due - this.ctx.currentTime
        if (turn === this.wanted && left > -patience) this.say(who, text, pan, near, Math.max(0, left), patience)
      })
      return true
    }
    const start = (b: AudioBuffer) => {
      // Too late: the scene has moved on.
      if (turn !== this.wanted || this.ctx.currentTime > due + patience) return
      const source = this.ctx.createBufferSource(),
        gain = this.ctx.createGain(),
        side = this.ctx.createStereoPanner(),
        from = Math.max(due, this.ctx.currentTime)
      source.buffer = b
      gain.gain.value = near
      side.pan.value = clamp(pan, -1, 1)
      source.connect(gain).connect(side).connect(this.out)
      gain.connect(this.ear)
      source.start(from)
      const now = (this.now = { source, gain, from, said: { who, text, seconds: b.duration } })
      source.onended = () => {
        side.disconnect()
        gain.disconnect()
        if (this.now === now) this.now = null
      }
    }
    if (clip.ready) start(clip.ready)
    else clip.sound.then(start).catch(() => {})
    return true
  }
  stop() {
    this.wanted++
    const n = this.now
    if (!n) return
    const t = this.ctx.currentTime
    n.gain.gain.setTargetAtTime(0, t, 0.018)
    n.source.stop(t + 0.09)
    this.now = null
  }
  get said() {
    return this.now && this.ctx.state === 'running' ? this.now.said : null
  }
  /** How far into the sentence the voice is, from 0 to 1. */
  get progress() {
    const n = this.now
    return n ? clamp((this.ctx.currentTime - n.from) / n.said.seconds, 0, 1) : 1
  }
  /** How wide the mouth stands open. Called once a frame. */
  mouth(dt: number) {
    let want = 0
    if (this.said) {
      this.ear.getFloatTimeDomainData(this.wave)
      let sum = 0
      for (const v of this.wave) sum += v * v
      want = clamp((Math.sqrt(sum / this.wave.length) - 0.012) * 6.5, 0, 1)
    }
    return (this.open += (want - this.open) * (1 - Math.exp(-dt * (want > this.open ? 34 : 19))))
  }
}
