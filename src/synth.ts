// Original Web Audio instruments. One shared noise buffer, no sample fetches,
// microphone, speech service or audio work before a user gesture.
type Timbre = OscillatorType | 'air' | 'grain' | 'reed'
export function fade(param: AudioParam, value: number, time: number, seconds = 0.035) {
  param.setTargetAtTime(value, time, seconds)
}

export class Synth {
  private noise: AudioBuffer
  private voices = new Map<AudioScheduledSourceNode, AudioNode>()
  private seed = 137
  // Use a private sequence. Sound variation must never change a key draw.
  random() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0
    return this.seed / 4294967296
  }
  constructor(readonly c: AudioContext) {
    this.noise = c.createBuffer(1, c.sampleRate * 3, c.sampleRate)
    const samples = this.noise.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = this.random() * 2 - 1
  }
  get active() {
    return this.voices.size
  }
  bus(out: AudioNode, value = 0) {
    const node = this.c.createGain()
    node.gain.value = value
    node.connect(out)
    return node
  }
  // Vary offset and rate so gusts, burner and room never loop in phase.
  bed(out: AudioNode, hz: number, q: number, pan: number, rate: number) {
    const c = this.c,
      gain = this.bus(out),
      spatial = c.createStereoPanner()
    spatial.pan.value = pan
    const source = c.createBufferSource(),
      filter = c.createBiquadFilter()
    source.buffer = this.noise
    source.loop = true
    source.playbackRate.value = rate
    filter.type = 'bandpass'
    filter.frequency.value = hz
    filter.Q.value = q
    source.connect(filter).connect(spatial).connect(gain)
    source.start(0, this.random() * 2)
    return { gain: gain.gain, pan: spatial.pan, hz: filter.frequency }
  }
  stop(bus?: AudioNode) {
    for (const [src, out] of this.voices) {
      if (bus && bus !== out) continue
      src.stop()
      src.disconnect()
      this.voices.delete(src)
    }
  }
  // Each composite cue has one stereo position and audio-clock origin.
  at(out: AudioNode, pan = 0, scale = 1, time = this.c.currentTime) {
    const c = this.c
    let sink = out
    if (pan) {
      const spatial = c.createStereoPanner()
      spatial.pan.value = pan
      spatial.connect(out)
      sink = spatial
    }
    return (
      from: number,
      to: number,
      duration: number,
      level: number,
      delay = 0,
      kind: Timbre = 'sine',
      attack = 0.007,
    ) => {
      const start = time + delay,
        end = start + duration,
        peak = level * scale
      if (peak < 0.0001) return
      const amp = this.bus(sink)
      amp.gain.setValueAtTime(0, start)
      amp.gain.linearRampToValueAtTime(peak, start + Math.min(duration * 0.65, attack))
      amp.gain.exponentialRampToValueAtTime(peak * 0.002, end)
      amp.gain.linearRampToValueAtTime(0, end + 0.009)
      let src: AudioScheduledSourceNode, pitch: AudioParam
      if (kind === 'air' || kind === 'grain') {
        const buf = c.createBufferSource(),
          filter = c.createBiquadFilter()
        buf.buffer = this.noise
        filter.type = kind === 'air' ? 'lowpass' : 'bandpass'
        filter.Q.value = kind === 'air' ? 0.65 : 1.6
        pitch = filter.frequency
        buf.connect(filter).connect(amp)
        buf.start(start, this.random() * Math.max(0, 2.98 - duration))
        src = buf
      } else {
        const osc = c.createOscillator()
        pitch = osc.frequency
        if (kind === 'reed') {
          // A small resonant wooden, nasal sound for wordless comic replies.
          osc.type = 'sawtooth'
          const formant = c.createBiquadFilter()
          formant.type = 'lowpass'
          formant.frequency.setValueAtTime(480, start)
          formant.frequency.linearRampToValueAtTime(830, start + duration * 0.3)
          formant.frequency.exponentialRampToValueAtTime(330, end)
          formant.Q.value = 5
          osc.connect(formant).connect(amp)
        } else {
          osc.type = kind
          osc.connect(amp)
        }
        osc.start(start)
        src = osc
      }
      pitch.setValueAtTime(from, start)
      pitch.exponentialRampToValueAtTime(to, end)
      this.voices.set(src, out)
      src.onended = () => {
        src.disconnect()
        this.voices.delete(src)
      }
      src.stop(end + 0.012)
    }
  }
}
