import { Synth, fade } from './synth'

// Two small pieces of our own for the gramophone rooms and the laboratory.
// The first one is a nocturne in D flat, in nine eight and moonlight. The
// second is a slow, slightly seasick loop.
const hz = (n: number) => 440 * 2 ** ((n - 69) / 12)
type Bar = { bass: number; harp: number[]; song: [at: number, note: number, long: number][] }
const night: Bar[] = [
  { bass: 37, harp: [49, 56, 61, 65, 68, 65, 61, 56, 61], song: [[2, 80, 7]] },
  { bass: 34, harp: [46, 53, 58, 61, 65, 61, 58, 53, 58], song: [[0, 77, 3], [3, 75, 1], [4, 77, 2], [6, 75, 3]] },
  { bass: 30, harp: [42, 49, 54, 58, 61, 58, 54, 49, 54], song: [[0, 73, 4], [4, 70, 2], [6, 73, 3]] },
  { bass: 32, harp: [44, 51, 56, 58, 63, 58, 56, 51, 56], song: [[0, 72, 5], [6, 68, 3]] },
  { bass: 29, harp: [41, 49, 56, 61, 65, 61, 56, 49, 56], song: [[1, 73, 2], [3, 77, 3], [6, 80, 3]] },
  { bass: 30, harp: [42, 49, 53, 58, 61, 58, 53, 49, 53], song: [[0, 82, 4], [4, 80, 2], [6, 77, 3]] },
  { bass: 27, harp: [39, 46, 54, 58, 61, 58, 54, 46, 54], song: [[0, 78, 3], [3, 75, 3], [6, 73, 3]] },
  { bass: 32, harp: [44, 51, 54, 60, 63, 60, 54, 51, 54], song: [[0, 72, 6], [6, 75, 3]] },
]
const haze: { bass: number; chord: number[]; song: [number, number][] }[] = [
  { bass: 41, chord: [57, 60, 64, 67], song: [[1, 76], [2.5, 72]] },
  { bass: 40, chord: [55, 59, 62, 66], song: [[0.5, 74], [3, 71]] },
  { bass: 38, chord: [53, 57, 60, 64], song: [[1, 72], [2, 69], [3.5, 67]] },
  { bass: 36, chord: [52, 55, 59, 62], song: [[1.5, 71]] },
  { bass: 34, chord: [50, 53, 57, 60], song: [[0.5, 69], [2, 72]] },
  { bass: 33, chord: [48, 52, 55, 59], song: [[1, 67], [3, 64]] },
  { bass: 31, chord: [46, 50, 53, 57], song: [[0.5, 65], [2.5, 69]] },
  { bass: 36, chord: [46, 52, 57, 62], song: [[1, 70], [2, 67]] },
]
export class Tunes {
  private bus: GainNode
  private horn: BiquadFilterNode
  private hiss: ReturnType<Synth['bed']>
  private now: 'den' | 'lab' | null = null
  private next = 0
  private bar = 0
  private crack = 0
  private hits: number[] = []
  constructor(
    private s: Synth,
    out: AudioNode,
  ) {
    // Everything passes through a tin horn on its way into the room.
    this.bus = s.bus(out)
    this.horn = s.c.createBiquadFilter()
    this.horn.type = 'lowpass'
    this.horn.frequency.value = 2600
    this.horn.connect(this.bus)
    this.hiss = s.bed(this.bus, 3100, 0.7, 0, 1.31)
  }
  play(what: 'den' | 'lab' | null) {
    if (what === this.now) return
    const t = this.s.c.currentTime
    this.now = what
    if (what) {
      this.bar = 0
      this.next = t + (what === 'den' ? 0.9 : 0.3)
      this.horn.frequency.value = what === 'den' ? 2600 : 1500
    }
    this.hits.length = 0
    fade(this.bus.gain, what ? 1.25 : 0, t, what ? 0.4 : 0.35)
    fade(this.hiss.gain, what === 'den' ? 0.035 : what ? 0.016 : 0, t, 0.5)
  }
  /** Loudness of the moment, for a horn that trembles. */
  get beat() {
    const t = this.s.c.currentTime
    let b = 0
    for (const h of this.hits) if (h <= t) b = Math.max(b, Math.exp(-(t - h) * 2.6))
    return b
  }
  update() {
    if (!this.now) return
    const t = this.s.c.currentTime
    while (this.hits.length && this.hits[0] < t - 2) this.hits.shift()
    if (this.now === 'den' && t > this.crack) {
      this.crack = t + 0.12 + this.s.random() * 0.9
      this.s.at(this.bus, 0, 0.4 + this.s.random() * 0.6)(4200, 1800, 0.014, 0.12, 0, 'grain', 0.001)
    }
    if (this.next < t) this.next = t + 0.05
    while (this.next < t + 0.4) this.now === 'den' ? this.nocturne() : this.loop()
  }
  private nocturne() {
    const beat = 0.41
    const b = night[this.bar % night.length],
      round = Math.floor(this.bar / night.length)
    const at = (i: number) => this.next + i * beat + this.s.random() * 0.02
    const key = (note: number, when: number, long: number, loud: number) => {
      const p = this.s.at(this.horn, 0, loud, when)
      p(hz(note) * 1.002, hz(note), long * beat + 1.3, 0.12, 0, 'triangle', 0.006)
      p(hz(note) * 2, hz(note) * 1.998, long * beat * 0.7 + 0.5, 0.03, 0, 'sine', 0.004)
      p(hz(note) * 3.01, hz(note) * 3, 0.5, 0.012, 0, 'sine', 0.002)
    }
    key(b.bass, at(0), 8, 0.9)
    b.harp.forEach((n, i) => key(n, at(i), 1.6, i % 3 ? 0.34 : 0.46))
    // The second time round, the melody walks in thirds.
    for (const [i, n, long] of b.song) {
      key(n, at(i), long, 0.95)
      if (round % 2) key(n - (this.bar % 3 ? 4 : 3), at(i), long, 0.45)
      this.hits.push(this.next + i * beat)
    }
    this.next += 9 * beat
    this.bar++
  }
  private loop() {
    const beat = 0.86
    const b = haze[this.bar % haze.length]
    const sway = 1 + 0.004 * Math.sin(this.bar * 1.9)
    const pad = this.s.at(this.horn, -0.1, 1, this.next)
    b.chord.forEach((n, i) => {
      pad(hz(n) * sway * 1.004, hz(n) * sway * 0.995, beat * 4.3, 0.05, i * 0.03, 'triangle', 0.1)
      pad(hz(n) * 1.006, hz(n) * 0.998, beat * 3.6, 0.018, i * 0.03, 'sawtooth', 0.2)
    })
    const low = this.s.at(this.horn, 0, 1, this.next)
    low(hz(b.bass), hz(b.bass) * 0.996, beat * 1.7, 0.2, 0, 'triangle', 0.02)
    low(hz(b.bass), hz(b.bass) * 0.996, beat * 1.2, 0.15, beat * 2.5, 'triangle', 0.02)
    for (const i of [0, 2]) {
      low(118, 44, 0.22, 0.34, beat * i, 'sine', 0.003)
      low(1700, 500, 0.16, 0.22, beat * (i + 1), 'grain', 0.002)
      this.hits.push(this.next + beat * i)
    }
    for (let i = 0; i < 8; i++) low(6200, 4200, 0.04, i % 2 ? 0.05 : 0.025, beat * (i / 2 + (i % 2 ? 0.07 : 0)), 'grain', 0.001)
    const lead = this.s.at(this.horn, 0.25, 1, this.next)
    for (const [i, n] of b.song) lead(hz(n) * 0.985, hz(n) * 1.003, beat * 1.5, 0.075, beat * i, 'triangle', 0.05)
    this.next += 4 * beat
    this.bar++
  }
}
