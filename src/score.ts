import { Synth, fade } from './synth'

const clampTo = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
// Two stems share a 132 BPM transport. Start new phrases only inside
// the encounter. Let their releases crossfade across changes of state.
export class Score {
  readonly suspense: GainNode
  readonly chase: GainNode
  readonly undertone: GainNode
  readonly calm: GainNode
  private next = 0
  private index = 0
  private nextPhrase = 0
  private active = false
  private running = false
  constructor(
    private synth: Synth,
    music: GainNode,
  ) {
    this.suspense = synth.bus(music)
    this.chase = synth.bus(music)
    this.undertone = synth.bus(music)
    this.calm = synth.bus(music)
  }
  reset() {
    this.active = this.running = false
    this.index = this.next = this.nextPhrase = 0
    this.beat = this.nextBeat = 0
    for (const bus of [this.chase, this.suspense, this.undertone, this.calm]) {
      bus.gain.cancelScheduledValues(0)
      bus.gain.value = 0
    }
  }
  update(active: boolean, pursuit: boolean, hidden: boolean) {
    const now = this.synth.c.currentTime
    if (!active && !this.active) return
    const chasing = active && pursuit && !hidden
    fade(this.suspense.gain, active ? (chasing ? 0.23 : hidden ? 0.46 : 1) : 0, now, active ? 0.28 : 0.073)
    fade(this.chase.gain, chasing ? 1 : 0, now, chasing ? 0.12 : 0.18)
    if (active !== this.active || chasing !== this.running) {
      this.index = 0
      this.next = now + 0.018
      this.active = active
      this.running = chasing
    }
    if (!active) return
    // Discard elapsed beats after a long render stall. Never play a backlog.
    const eighth = 30 / 132
    if (this.next < now) this.next = now
    while (this.next < now + 0.12) {
      const n = this.index % 16,
        variation = Math.floor(this.index / 16) % 4
      if (n % 8 === 0 && (!chasing || n !== 0)) {
        const bass = [73.42, 73.42, 65.41, 77.78][variation]
        const drone = this.synth.at(this.suspense, n ? -0.22 : 0.22, 1, this.next)
        drone(bass, bass * 0.989, 3.6, 0.097, 0, 'triangle', 0.47)
        drone(bass * 1.51, bass * 1.493, 3.2, 0.068, 0.13, 'sine', 0.64)
        drone(610, 204, 2.6, 0.22, 0.05, 'grain', 0.68)
      }
      if (!chasing && (n === 5 || n === 12)) {
        const ring = this.synth.at(this.suspense, n === 5 ? 0.47 : -0.43, 1, this.next)
        const hz = n === 5 ? 440 : variation % 2 ? 311 : 293.66
        ring(hz, hz * 0.993, 1.58, 0.044)
        ring(hz * 2.01, hz * 2, 0.97, 0.019)
      }
      if (chasing) {
        // Restrained frame drum, plucked bass and a broken minor-second figure.
        const hit = this.synth.at(this.chase, n % 2 ? 0.15 : -0.15, 1, this.next)
        if (n % 4 === 0 || n === 7 || n === 14) {
          hit(146, 52, 0.32, 0.25, 0, 'sine', 0.004)
          hit(840, 128, 0.19, 0.72, 0, 'air')
        }
        if (n % 2 === 0 || n === 3 || n === 11) {
          const hz = n % 8 === 3 ? 155.56 : n % 8 === 6 ? 110 : 146.83
          hit(hz * 1.015, hz, 0.48, 0.192, 0.018, 'triangle', 0.024)
          hit(hz * 2, hz * 1.99, 0.38, 0.087, 0.021)
        }
        if (n % 2) hit(3800, 1350, 0.125, 0.14, 0, 'grain')
        if (n === 2 || n === 6 || n === 13) {
          const string = n === 2 ? 440 : n === 6 ? 466.16 : 587.33
          hit(string, string * 0.992, 0.73, 0.097, 0.015, 'triangle', 0.064)
          hit(string * 1.013, string, 0.62, 0.041, 0.029, 'sine', 0.08)
        }
      }
      this.index++
      this.next += eighth
    }
  }
  // Long walks get a plucked santur line over a low drone. A slow random walk
  // on a Dashti-like scale keeps three hours from repeating one loop.
  private beat = 0
  private nextBeat = 0
  private degree = 4
  stroll(active: boolean, mood: 'night' | 'storm' | 'dawn') {
    const now = this.synth.c.currentTime
    fade(this.calm.gain, active ? 1 : 0, now, active ? 1.4 : 0.35)
    if (!active) return
    const scale = mood === 'dawn' ? [146.83, 164.81, 185, 196, 220, 246.94, 277.18, 293.66, 329.63, 369.99] : [146.83, 155.56, 174.61, 196, 220, 233.08, 261.63, 293.66, 311.13, 349.23]
    const tick = mood === 'dawn' ? 0.34 : mood === 'storm' ? 0.62 : 0.47
    if (this.nextBeat < now) this.nextBeat = now + 0.02
    while (this.nextBeat < now + 0.15) {
      const n = this.beat++ % 32,
        r = () => this.synth.random()
      if (n % 16 === 0) {
        const low = this.synth.at(this.calm, 0, 1, this.nextBeat)
        const bass = scale[[0, 3, 1, 0][Math.floor(this.beat / 16) % 4]] / 2
        low(bass, bass * 0.997, tick * 17, 0.062, 0, 'triangle', 1.2)
        low(bass * 1.5, bass * 1.496, tick * 14, 0.03, 0.4, 'sine', 1.6)
      }
      // Phrases breathe: twenty beats of melody, then a rest.
      if (n < 20 && (n % 4 === 0 || r() < (mood === 'storm' ? 0.22 : 0.42))) {
        this.degree = clampTo(this.degree + Math.round((r() - 0.5) * 4.4), 0, scale.length - 1)
        if (n === 16) this.degree = r() < 0.5 ? 4 : 0
        const hz = scale[this.degree] * 2
        const pluck = this.synth.at(this.calm, (this.degree - 4.5) * 0.09, 0.75 + 0.35 * r(), this.nextBeat + r() * 0.016)
        pluck(hz * 1.004, hz, 1.5, 0.052, 0, 'triangle', 0.003)
        pluck(hz * 2.003, hz * 2, 0.8, 0.02, 0, 'sine', 0.002)
        pluck(5200, 1900, 0.03, 0.05, 0, 'grain', 0.001)
        if (r() < 0.16) for (let i = 1; i < 5; i++) pluck(hz, hz, 0.42, 0.026, i * 0.075, 'triangle', 0.003)
      }
      this.nextBeat += tick
    }
  }
  // Triggered by noticing the mother. Leave several seconds of bare wind
  // between low, slowly detuning intervals. There is no beat in the alley.
  reflect(elapsed: number) {
    if (elapsed < this.nextPhrase) return false
    const phase = this.index++ % 3
    this.nextPhrase = elapsed + [17.5, 22.8, 19][phase]
    const bass = [110, 98, 87.31][phase]
    const now = this.synth.c.currentTime
    fade(this.undertone.gain, 1, now, 0.4)
    fade(this.undertone.gain, 0, now + 7.2, 0.45)
    const low = this.synth.at(this.undertone, -0.16)
    low(bass, bass * 0.997, 7.4, 0.044, 0, 'sine', 1.85)
    low(bass * 1.005, bass, 7.9, 0.019, 0.17, 'triangle', 2.2)
    const high = this.synth.at(this.undertone, 0.21)
    high(164.81, phase === 1 ? 146.83 : 164.32, 6.4, 0.024, 1.6, 'sine', 1.8)
    return true
  }
  finish() {
    if (this.nextPhrase === 0) return
    this.nextPhrase = 0
    fade(this.undertone.gain, 0, this.synth.c.currentTime, 0.22)
  }
}
