import { Voices } from './voices'
import { file } from './files'
import { clamp, distance, doors, floorAt, items, type Cue, type Game, type Point } from './sim'
import { clear } from './navigation'
import { Synth, fade } from './synth'
import { Score } from './score'
import { Tunes } from './tunes'

type Mix = { volume: number; music: number; effects: number; dialogue: number; muted: boolean }
type EventName = Cue | 'click' | 'beat' | 'dialogue'
function pan(g: Game, b: Point) {
  const a = g.player
  return (
    (0.82 * ((b.x - a.x) * Math.cos(a.yaw) - (b.z - a.z) * Math.sin(a.yaw))) / Math.max(0.55, distance(a, b))
  )
}
function room(synth: Synth, out: AudioNode) {
  return {
    air: synth.bed(out, 148, 0.72, 0, 0.678),
    wind: synth.bed(out, 380, 2.8, -0.51, 0.884),
    draft: synth.bed(out, 1140, 1.15, 0.57, 1.047),
    burner: synth.bed(out, 563, 0.86, 0, 1.21),
    flame: synth.bed(out, 165, 1.27, 0, 0.714),
    urban: synth.bed(out, 92, 1.1, -0.18, 0.53),
  }
}

// What the neighbourhood sounds like this frame.
export type Town = { live: boolean; inside: boolean; storm: boolean; dawn: boolean; wary: boolean; chased: boolean; hidden: boolean; fire: number; record?: boolean }
type Ear = Point & { yaw: number }
const throats: Record<string, number> = { me: 176, golly: 236, rahmat: 138, shirin: 252, kami: 204, javad: 122, mina: 262, taghi: 112, doc: 184, baghban: 130, hamami: 126, farrokh: 158, sara: 352, ali: 330, negar: 372, boss: 162, hassan: 136, mahmoud: 190, zarif: 156, walter: 98, jesse: 172 }

export class Sound {
  ctx?: AudioContext
  master!: GainNode
  private effects!: GainNode
  private music!: GainNode
  private dialogue!: GainNode
  private hall!: GainNode
  voices?: Voices
  private handle!: GainNode
  private valve!: GainNode
  private threat!: GainNode
  private beds!: ReturnType<typeof room>
  private synth!: Synth
  private score!: Score
  private tunes!: Tunes
  private pulse = 0
  private danger = 0
  private nextMetal = 0
  private speech = ''
  private previous = new Map<EventName, number>()
  private lastBoot?: { distance: number; pan: number; gain: number; obstructed: boolean }
  private lastStep?: ReturnType<typeof floorAt>
  private door?: string
  private reel?: { gain: GainNode; source?: AudioBufferSourceNode; from: number }
  private tape?: Promise<AudioBuffer>
  private disc?: { what: 'den' | 'lab'; at: number; from: number; buffer?: AudioBuffer; failed?: boolean; source?: AudioBufferSourceNode; gain?: GainNode }
  counts: Partial<Record<EventName | 'metal' | 'undertone', number>> = {}

  enable() {
    if (!this.ctx) {
      if (!window.AudioContext) return
      const c = (this.ctx = new AudioContext()),
        s = (this.synth = new Synth(c))
      this.master = s.bus(c.destination)
      const limiter = c.createDynamicsCompressor()
      limiter.threshold.value = -8
      limiter.knee.value = 8
      limiter.ratio.value = 9
      limiter.attack.value = 0.003
      limiter.release.value = 0.16
      limiter.connect(this.master)
      // Music steps back while somebody speaks.
      this.hall = c.createGain()
      this.hall.connect(limiter)
      this.music = s.bus(this.hall)
      this.effects = s.bus(limiter)
      this.dialogue = s.bus(limiter)
      this.voices = new Voices(c, this.dialogue)
      void this.voices.load('house')
      this.handle = s.bus(this.effects, 1)
      this.valve = s.bus(this.effects, 1)
      this.threat = s.bus(this.effects, 1)
      this.beds = room(s, this.effects)
      this.score = new Score(s, this.music)
      this.tunes = new Tunes(s, this.music)
    }
    if (this.ctx.state !== 'running') void this.ctx.resume().catch(() => {})
  }
  tune(what: 'den' | 'lab' | null) {
    this.tunes?.play(what)
  }
  /** A record that came with the package. It goes on from where the needle was lifted. */
  record(what: 'den' | 'lab' | null, playing: boolean) {
    const c = this.ctx
    if (this.disc && this.disc.what !== what) {
      this.lift()
      this.disc = undefined
    }
    if (!c || !what) return false
    if (!this.disc) {
      const disc = (this.disc = { what, at: 0, from: 0 } as NonNullable<Sound['disc']>)
      fetch(file(`./songs/${what}.ogg`))
        .then((r) => r.arrayBuffer())
        .then((data) => c.decodeAudioData(data))
        .then((buffer) => (disc.buffer = buffer))
        .catch((e) => {
          disc.failed = true
          console.warn('Song', what, e)
        })
    }
    const disc = this.disc
    if (!playing) this.lift()
    else if (disc.buffer && !disc.source) {
      const gain = (disc.gain = c.createGain()),
        source = (disc.source = c.createBufferSource())
      gain.gain.value = 0
      fade(gain.gain, what === 'den' ? 2.2 : 1.2, c.currentTime, 0.4)
      source.buffer = disc.buffer
      source.loop = true
      source.connect(gain).connect(this.music)
      disc.from = c.currentTime - disc.at
      source.start(0, disc.at)
    }
    return !disc.failed
  }
  private lift() {
    const d = this.disc
    if (!d?.source) return
    const now = this.ctx!.currentTime,
      { source, gain } = d
    d.at = (now - d.from) % d.buffer!.duration
    d.source = undefined
    fade(gain!.gain, 0, now, 0.1)
    source.stop(now + 0.5)
    source.onended = () => gain!.disconnect()
  }
  /** Seconds into the record, or null while none turns. */
  get needle() {
    const d = this.disc
    return d?.source ? (this.ctx!.currentTime - d.from) % d.buffer!.duration : null
  }
  get beat() {
    return this.tunes?.beat ?? 0
  }
  // The closing song is the one recorded track. It is written in tools/song.mjs.
  loadSong() {
    const c = this.ctx
    if (!c) return Promise.reject(new Error('No audio'))
    return (this.tape ??= fetch(file('./afterglow.mp3'))
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('Song ' + r.status))))
      .then((data) => c.decodeAudioData(data))
      .catch((e) => ((this.tape = undefined), Promise.reject(e))))
  }
  async playSong() {
    this.stopSong()
    const c = this.ctx!,
      reel = (this.reel = { gain: c.createGain(), from: -1 } as NonNullable<Sound['reel']>)
    reel.gain.gain.value = 0.92
    reel.gain.connect(this.music)
    const buffer = await this.loadSong()
    // The credits may have been skipped while the song was on its way.
    if (this.reel !== reel) return
    const source = (reel.source = c.createBufferSource())
    source.buffer = buffer
    source.connect(reel.gain)
    reel.from = c.currentTime + 0.04
    source.start(reel.from)
  }
  stopSong(tail = 0) {
    const reel = this.reel
    if (!reel) return
    this.reel = undefined
    const now = this.ctx!.currentTime
    if (tail) reel.gain.gain.setTargetAtTime(0, now, tail / 4)
    reel.source?.stop(now + tail)
    setTimeout(() => reel.gain.disconnect(), tail * 1000 + 80)
  }
  // Where the song is, in seconds. Null until it sounds.
  get songTime() {
    return this.reel && this.reel.from >= 0 ? Math.max(0, this.ctx!.currentTime - this.reel.from) : null
  }
  pause() {
    if (this.ctx) void this.ctx.suspend()
  }
  mix(p: Mix) {
    if (!this.ctx) return
    const ctx = this.ctx
    function level(bus: GainNode, amount: number) {
      // A paused context has no clock. Commit the new levels before resuming.
      if (ctx.state !== 'running') {
        bus.gain.cancelScheduledValues(0)
        bus.gain.value = amount / 100
      } else fade(bus.gain, amount / 100, ctx.currentTime, 0.012)
    }
    level(this.master, p.muted ? 0 : p.volume)
    level(this.effects, p.effects)
    level(this.music, p.music)
    level(this.dialogue, p.dialogue)
  }
  clear() {
    if (!this.ctx) return
    this.stopSong()
    this.hush()
    this.synth.stop()
    this.tunes.play(null)
    this.score.reset()
    for (const { gain } of Object.values(this.beds)) {
      gain.cancelScheduledValues(0)
      gain.value = 0
    }
    this.previous.clear()
    this.counts = {}
    this.speech = ''
    this.lastStep = this.lastBoot = this.door = undefined
    this.pulse = this.danger = this.nextMetal = 0
  }
  diagnostics() {
    return {
      state: this.ctx?.state,
      events: this.counts,
      volume: this.master?.gain.value,
      music: this.music?.gain.value,
      effects: this.effects?.gain.value,
      dialogue: this.dialogue?.gain.value,
      voices: this.synth?.active,
      step: this.lastStep,
      boot: this.lastBoot,
      door: this.door,
      chase: this.score?.chase.gain.value,
      suspense: this.score?.suspense.gain.value,
      undertone: this.score?.undertone.gain.value,
      danger: this.danger,
      wind: this.beds?.wind.gain.value,
      urban: this.beds?.urban.gain.value,
      fire: this.beds?.burner.gain.value,
    }
  }
  private foot(g: Game, boot: boolean) {
    const p = boot ? g.enemy : g.player,
      mat = floorAt(p)
    const carpet = mat === 'carpet',
      tile = mat === 'tile',
      snow = mat === 'snow'
    const d = distance(g.player, p),
      blocked = boot && !clear(g.player, p, g.sight, 0)
    // The simulation reports travel every 72 cm for hearing. At sprint
    // speed a full stride spans two reports, with a lighter push-off between.
    const stride = this.counts.step ?? 0
    const side = boot ? pan(g, p) : (g.sprinting ? Math.ceil(stride / 2) : stride) % 2 ? 0.115 : -0.115
    const gain = boot
      ? (1.64 * (blocked ? 0.47 : 1)) / (1 + 0.19 * d + 0.022 * d * d)
      : g.sprinting
        ? 0.96
        : 0.82
    if (boot) this.lastBoot = { distance: d, pan: side, gain, obstructed: blocked }
    else this.lastStep = mat
    const r = 0.91 + this.synth.random() * 0.18
    const f = this.synth.at(boot ? this.threat : this.effects, side, gain)
    const heel = (boot ? 94 : 126) * r
    const toe = 0.043 + this.synth.random() * 0.028
    const high = (blocked ? 0.48 : 1) * r
    if (!boot && g.sprinting && stride % 2 === 0) {
      f((snow ? 2970 : carpet ? 810 : 1580) * high, 390, 0.127, snow ? 0.22 : 0.153, 0, 'grain', 0.019)
      return
    }
    f(heel, heel * 0.51, boot ? 0.244 : 0.146, carpet ? 0.107 : 0.16)
    f(carpet ? 384 : 677, 96, 0.187, carpet ? 0.44 : 0.72, 0, 'air')
    if (carpet) {
      f(1300 * high, 475, 0.189, 0.19, toe, 'grain', 0.043)
    } else if (snow) {
      f(3120 * high, 730, 0.31, 0.46, 0.014, 'grain', 0.041)
      f(5400 * high, 1440, 0.146, 0.21, toe, 'grain')
    } else {
      f((tile ? 3430 : 1770) * high, 375, 0.068, 0.48, 0, 'air', 0.002)
      f((tile ? 1900 : 1010) * high, 259, 0.159, 0.39, toe, 'air')
      f(tile ? 814 : 263, tile ? 793 : 249, 0.119, tile ? 0.038 : 0.047, toe)
    }
    if (boot) f(264 * high, 129, 0.145, 0.092, toe, 'triangle')
  }
  private slide(g: Game, wardrobe: boolean) {
    const { index, opening } = g.lastDoor
    const close = wardrobe ? !!g.hidden : !opening
    const door = doors[index]
    this.synth.stop(this.handle)
    const f = this.synth.at(
      this.handle,
      wardrobe ? 0 : pan(g, door),
      wardrobe ? 0.66 : 1 / (1 + 0.1 * distance(g.player, door)),
    )
    this.door = close ? 'close' : 'open'
    f(1980, 380, 0.115, 0.42, 0, 'air')
    f(502, 341, 0.097, 0.079, 0.009, 'triangle')
    f(close ? 1090 : 490, close ? 356 : 1510, 0.428, 0.62, 0.017, 'grain', 0.11)
    f(close ? 298 : 184, close ? 134 : 352, 0.34, 0.065, 0.032, 'triangle', 0.09)
    f(138, 61, 0.29, close ? 0.32 : 0.139, 0.254)
    f(1340, 167, 0.185, close ? 0.73 : 0.37, 0.25, 'air')
    if (close) f(933, 871, 0.113, 0.041, 0.291)
  }
  private reply(g: Game) {
    // Recorded lines come first. Without one, the reply is a wordless musical gesture.
    this.synth.stop(this.dialogue)
    const m = this.synth.at(this.dialogue, pan(g, g.enemy) * 0.52)
    const delay = g.mode === 'ALERTED' ? 1.48 : 0.05
    if (this.voices?.say('boss', g.dialogue, pan(g, g.enemy) * 0.6, 1 / (1 + 0.09 * distance(g.player, g.enemy)), delay)) return
    const question = g.dialogue.endsWith('؟')
    const hz = g.state === 'caught' ? 181 : g.mode === 'CHASING' ? 190 : 162
    m(hz * 0.91, hz * 1.31, 0.214, 0.123, delay, 'reed', 0.049)
    m(hz * 1.13, hz * 0.84, 0.19, 0.114, delay + 0.152, 'reed', 0.041)
    m(question ? hz : hz * 1.43, question ? hz * 1.97 : hz * 0.67, 0.379, 0.14, delay + 0.314, 'reed', 0.085)
  }
  cue(name: EventName, g: Game) {
    if (!this.ctx) return
    if (g.outsideStory && name !== 'win' && name !== 'click' && !(name === 'step' && g.state === 'epilogue'))
      return
    if (
      !g.heated &&
      ['boot', 'beat', 'chase', 'dialogue', 'knock', 'objective', 'caught', 'zip', 'win', 'key'].includes(
        name,
      )
    )
      return
    if ((name === 'boot' || name === 'beat') && (!g.inspectorPresent || g.state !== 'playing')) return
    if (name === 'chase' && (g.mode !== 'CHASING' || g.hidden)) return
    if (['knock', 'objective', 'caught', 'win', 'zip', 'key'].includes(name) && this.counts[name]) return
    const now = this.ctx.currentTime
    const gap =
      name === 'lock' ? 0.28 : name === 'click' ? 0.05 : name === 'step' || name === 'boot' ? 0.082 : 0
    if (now - (this.previous.get(name) ?? -1) < gap) return
    this.previous.set(name, now)
    this.counts[name] = (this.counts[name] ?? 0) + 1
    const s = this.synth
    if (name === 'cold' || name === 'caught') {
      s.stop(this.threat)
      s.stop(this.dialogue)
    }
    const valve = name === 'ignite' || name === 'off'
    if (valve) s.stop(this.valve)
    const f = s.at(valve ? this.valve : name === 'beat' || name === 'chase' ? this.threat : this.effects)
    switch (name) {
      case 'dialogue':
        this.reply(g)
        break
      case 'boot':
      case 'step':
        this.foot(g, name === 'boot')
        break
      case 'beat': {
        const amp = 0.05 + this.danger * 0.29
        f(88, 41, 0.224, amp, 0, 'sine', 0.02)
        f(76, 46, 0.179, amp * 0.71, 0.157, 'sine', 0.016)
        break
      }
      case 'click':
        f(810, 516, 0.086, 0.079, 0, 'triangle')
        break
      case 'ignite':
        f(3710, 1230, 0.045, 0.6, 0, 'air', 0.001)
        f(1830, 980, 0.067, 0.16, 0.018)
        f(2130, 161, 0.855, 0.94, 0.113, 'air', 0.067)
        f(147, 42, 0.58, 0.27, 0.13, 'sine', 0.043)
        break
      case 'off':
        f(960, 113, 0.294, 0.56, 0, 'air')
        f(811, 604, 0.077, 0.119, 0.019, 'triangle')
        break
      case 'objective':
        f(659, 659, 0.29, 0.088, 0.046)
        f(988, 988, 0.43, 0.083, 0.175)
        break
      case 'knock': {
        const k = s.at(this.effects, pan(g, doors[0]) * 0.73)
        for (const t of [0.42, 0.708, 1.137]) {
          k(1520, 183, 0.109, 0.85, t, 'air', 0.002)
          k(131, 56, 0.43, 0.57, t)
          k(274, 182, 0.32, 0.219, t + 0.006, 'triangle')
          k(129, 74, 0.36, 0.117, t + 0.079)
        }
        break
      }
      case 'door':
      case 'hide':
        this.slide(g, name === 'hide')
        break
      case 'key':
        for (const [i, hz] of [1046.5, 1567.98, 2093].entries()) {
          const t = i * 0.078
          f(hz, hz, 0.64, 0.104, t)
          f(hz * 2.48, hz * 2.47, 0.237, 0.036, t)
          f(4830, 1280, 0.064, 0.23, t, 'grain', 0.002)
        }
        break
      case 'lock':
        for (const t of [0, 0.106]) {
          f(1160, 217, 0.154, 0.67, t, 'air')
          f(393, 226, 0.157, 0.106, t, 'triangle')
        }
        break
      case 'tea':
        f(1741, 1739, 0.414, 0.081)
        f(1230, 341, 0.58, 0.39, 0.086, 'grain', 0.114)
        f(277, 587, 0.191, 0.084, 0.24)
        break
      case 'wear':
      case 'zip':
        f(601, 4970, 0.59, 0.57, 0, 'grain', 0.219)
        f(373, 2330, 0.448, 0.078, 0, 'triangle', 0.105)
        for (let i = 0; i < 13; i++) f(1340 + 160 * i, 540, 0.042, 0.34, 0.03 * i, 'air', 0.002)
        f(1520, 1142, 0.133, 0.147, 0.422, 'triangle')
        if (name === 'zip') {
          f(394, 861, 0.179, 0.144, 0.46)
          f(1030, 1030, 0.43, 0.109, 0.575)
        }
        break
      case 'chase':
        f(277, 55, 1.24, 0.156, 0, 'triangle', 0.057)
        f(291, 61, 1.04, 0.117, 0.03, 'triangle', 0.049)
        f(2105, 349, 0.78, 0.364, 0, 'grain', 0.096)
        break
      case 'caught':
        // Fabric unfurls. Give the subtitle chirp room, then a comic brass fall.
        f(1010, 370, 0.68, 0.61, 0.229, 'grain', 0.206)
        for (const [i, hz] of [329.63, 277.18, 220, 146.83].entries()) {
          f(
            hz,
            hz * (i === 3 ? 0.48 : 0.91),
            i === 3 ? 0.538 : 0.186,
            0.187,
            0.605 + 0.136 * i,
            'reed',
            0.031,
          )
        }
        break
      case 'cold':
        f(480, 53, 1.72, 0.18, 0, 'triangle')
        break
      case 'win': {
        // Cut every scheduled source, including delayed knocks and replies.
        // The continuous room beds survive, so the wind crosses the gate.
        s.stop()
        this.score.reset()
        this.pulse = this.danger = 0
        this.lastBoot = undefined
        this.speech = ''
        this.previous.delete('step')
        fade(this.beds.burner.gain, 0, now, 0.025)
        fade(this.beds.flame.gain, 0, now, 0.025)
        // An iron tongue slides over the catch, then settles against the frame.
        const latch = s.at(this.effects, -0.28)
        latch(1770, 366, 0.22, 0.27, 0, 'grain', 0.039)
        latch(1070, 244, 0.088, 0.33, 0.138, 'air', 0.002)
        latch(141, 74, 0.33, 0.114, 0.141)
        latch(516, 507, 0.47, 0.035, 0.14)
        latch(883, 879, 0.27, 0.017, 0.165)
        latch(371, 363, 0.33, 0.019, 0.238)
        break
      }
    }
  }
  private alley(g: Game) {
    const t = g.epilogueTime
    const now = this.synth.c.currentTime
    const { air, wind, draft, urban } = this.beds
    // A revisit starts its own ambience timeline without replaying the latch.
    if (!this.nextMetal) {
      this.nextMetal = t + 7 + 4 * this.synth.random()
      this.synth.stop(this.score.undertone)
      this.score.reset()
    }
    // The low wash of distant traffic drifts across the street. Two
    // independent bands of wind rise and fall on opposite sides.
    const passing = (0.5 + 0.5 * Math.cos(t * 0.31 + 0.51 * Math.sin(t * 0.14))) ** 4
    const gust = (0.5 + 0.5 * Math.sin(t * 0.58 + 1.13 * Math.sin(t * 0.21))) ** 2
    const eddy = 0.5 + 0.5 * Math.sin(t * 1.31 + 0.71 * Math.cos(t * 0.42))
    fade(air.gain, 0.097 + 0.068 * eddy, now, 0.48)
    fade(wind.gain, 0.14 + 0.26 * gust, now, 0.61)
    fade(wind.hz, 269 + 149 * gust, now, 0.33)
    fade(draft.gain, 0.023 + 0.081 * gust + 0.045 * eddy, now, 0.31)
    fade(urban.gain, 0.073 + 0.17 * passing, now, 1.36)
    fade(urban.hz, 83 + 46 * passing, now, 1.1)
    fade(urban.pan, 0.41 * Math.sin(t * 0.31), now, 0.65)

    if (t >= this.nextMetal) {
      const s = this.synth
      this.nextMetal = t + 14 + 11 * s.random()
      const rattle = s.at(this.effects, 0.63 * Math.cos(g.player.yaw + 0.6))
      const pitch = 0.95 + 0.1 * s.random()
      for (const delay of [0, 0.14 + 0.08 * s.random()]) {
        const level = delay ? 0.47 : 1
        rattle(1420, 395, 0.16, 0.064 * level, delay, 'grain', 0.012)
        rattle(673 * pitch, 667 * pitch, 0.57, 0.012 * level, delay)
        rattle(1083 * pitch, 1078 * pitch, 0.36, 0.005 * level, delay)
      }
      this.counts.metal = (this.counts.metal ?? 0) + 1
    }
    if (g.noticed && this.score.reflect(t)) this.counts.undertone = (this.counts.undertone ?? 0) + 1
  }
  // The recorded sentence, from where its speaker stands. Someone without a
  // recording gets a short wordless phrase in a pitch of their own.
  // With patience, a voice still on its way over the network may start that much later.
  voice(who: string, text: string, line: [Ear, Point] | null, delay = 0, patience = 1.2) {
    if (!this.ctx) return false
    this.synth.stop(this.dialogue)
    const d = line ? distance(...line) : 0
    if (this.voices?.say(who, text, line ? this.side(...line) * 0.6 : 0, 1 / (1 + 0.05 * Math.max(0, d - 2)), delay, patience)) return true
    if (who === 'narrator') return false
    const question = text.endsWith('؟')
    const m = this.synth.at(this.dialogue, line ? this.side(...line) * 0.5 : 0)
    const hz = throats[who] ?? 170,
      r = () => 0.94 + this.synth.random() * 0.12
    m(hz * r(), hz * 1.24 * r(), 0.17, 0.1, 0.02, 'reed', 0.04)
    m(hz * 1.12 * r(), hz * 0.88 * r(), 0.16, 0.094, 0.16, 'reed', 0.036)
    m(question ? hz : hz * 1.3, question ? hz * 1.7 : hz * 0.76, 0.3, 0.11, 0.31, 'reed', 0.07)
    return false
  }
  hush() {
    this.voices?.stop()
  }
  /** Who is speaking, and how far the mouth stands open. Once a frame. */
  lips(dt: number) {
    const v = this.voices
    if (!v) return null
    const open = v.mouth(dt),
      said = v.said
    if (!!said !== this.low) {
      this.low = !!said
      fade(this.hall.gain, said ? 0.42 : 1, this.ctx!.currentTime, said ? 0.09 : 0.45)
    }
    return said && { who: said.who, open }
  }
  private low = false
  private side(a: Ear, b: Point) {
    return clamp((0.8 * ((b.x - a.x) * Math.cos(a.yaw) - (b.z - a.z) * Math.sin(a.yaw))) / Math.max(0.6, distance(a, b)), -1, 1)
  }
  private strides = 0
  townCue(name: string, ear: Ear | undefined, at: Point | undefined, how: { run: boolean; inside: boolean }) {
    if (!this.ctx) return
    const s = this.synth
    const d = ear && at ? distance(ear, at) : 0
    const f = s.at(name === 'boot' ? this.threat : this.effects, ear && at ? this.side(ear, at) : 0, 1 / (1 + 0.16 * d + 0.012 * d * d))
    const r = 0.92 + s.random() * 0.16
    switch (name) {
      case 'step': {
        const loud = how.run ? 1 : 0.8
        const g = s.at(this.effects, this.strides++ % 2 ? 0.11 : -0.11, loud)
        g(124 * r, 62, 0.15, 0.15)
        if (how.inside) {
          g(1720 * r, 360, 0.07, 0.42, 0, 'air', 0.002)
          g(980 * r, 250, 0.15, 0.32, 0.05, 'air')
        } else {
          g(3120 * r, 730, 0.29, 0.44, 0.012, 'grain', 0.04)
          g(5400 * r, 1440, 0.14, 0.2, 0.055, 'grain')
        }
        break
      }
      case 'boot':
        f(92 * r, 47, 0.24, 0.2)
        f(2700 * r, 640, 0.27, 0.5, 0.01, 'grain', 0.03)
        break
      case 'pick':
        f(1046, 1046, 0.32, 0.07)
        f(1568, 1568, 0.4, 0.06, 0.07)
        break
      case 'done':
        for (const [i, hz] of [587.3, 740, 880].entries()) f(hz, hz, 0.5, 0.075, i * 0.09)
        break
      case 'deny':
        f(233, 174, 0.2, 0.13, 0, 'triangle')
        f(196, 139, 0.24, 0.12, 0.11, 'triangle')
        break
      case 'spot': {
        // Two notes on a patrol whistle.
        const w = s.at(this.threat)
        w(2090, 2200, 0.16, 0.08, 0, 'triangle', 0.01)
        w(2330, 2080, 0.42, 0.09, 0.2, 'triangle', 0.02)
        w(3100, 2500, 0.5, 0.09, 0.02, 'grain', 0.05)
        break
      }
      case 'caught':
        f(601, 4970, 0.59, 0.5, 0, 'grain', 0.2)
        for (let i = 0; i < 13; i++) f(1340 + 160 * i, 540, 0.042, 0.3, 0.03 * i, 'air', 0.002)
        for (const [i, hz] of [329.6, 277.2, 220, 146.8].entries()) f(hz, hz * 0.9, i === 3 ? 0.5 : 0.18, 0.15, 0.55 + 0.136 * i, 'reed', 0.03)
        break
      case 'cold':
        f(480, 53, 1.72, 0.18, 0, 'triangle')
        break
      case 'hide':
        f(502, 341, 0.1, 0.08, 0, 'triangle')
        f(1090, 356, 0.4, 0.5, 0.02, 'grain', 0.1)
        f(138, 61, 0.29, 0.3, 0.24)
        break
      case 'drink':
        f(1741, 1739, 0.41, 0.08)
        f(1230, 341, 0.58, 0.39, 0.086, 'grain', 0.114)
        f(277, 587, 0.19, 0.084, 0.24)
        break
      case 'coat':
        // Rustling sleeves, then the zip.
        f(2100, 700, 0.22, 0.5, 0, 'grain', 0.05)
        f(1700, 520, 0.26, 0.45, 0.19, 'grain', 0.07)
        for (let i = 0; i < 9; i++) f(1500 + 170 * i, 700, 0.035, 0.22, 0.46 + 0.026 * i, 'air', 0.002)
        f(392, 392, 0.4, 0.05, 0.72, 'triangle', 0.01)
        f(587, 587, 0.5, 0.045, 0.79, 'triangle', 0.01)
        break
      case 'open':
        for (let i = 0; i < 4; i++) f(410 * r + 60 * i, 330 + 90 * i, 0.16, 0.05, 0.11 * i, 'triangle', 0.05)
        f(1900, 420, 0.1, 0.3, 0, 'air')
        f(620, 180, 0.5, 0.13, 0.05, 'grain', 0.2)
        break
      case 'shut':
        f(520 * r, 300, 0.4, 0.04, 0, 'triangle', 0.1)
        f(132, 52, 0.3, 0.3, 0.42)
        f(1240, 170, 0.16, 0.5, 0.42, 'air')
        break
      case 'light':
      case 'fire':
        f(3710, 1230, 0.045, 0.6, 0, 'air', 0.001)
        f(2130, 161, 0.85, 0.9, 0.11, 'air', 0.067)
        f(147, 42, 0.58, 0.27, 0.13, 'sine', 0.043)
        break
      case 'boom':
        f(92, 31, 1.4, 0.42, 0, 'sine', 0.01)
        f(1100, 70, 1.1, 0.9, 0, 'air', 0.006)
        f(420, 60, 1.6, 0.4, 0.05, 'grain', 0.03)
        break
      case 'power':
        // The mains sag, buzz and let go.
        f(100, 31, 1.5, 0.22, 0, 'sawtooth', 0.02)
        f(1900, 180, 0.09, 0.6, 0.1, 'air', 0.002)
        f(1400, 120, 0.12, 0.5, 0.42, 'air', 0.002)
        f(420, 380, 0.08, 0.1, 0.9, 'triangle')
        break
      case 'trophy':
      case 'platinum': {
        // Three rising bells; the last trophy of all gets a longer run.
        const c = s.at(this.effects, 0, 0.9),
          run = name === 'trophy' ? [784, 1175, 1568] : [523, 659, 784, 1047, 1319, 1568]
        for (const [i, hz] of run.entries()) {
          c(hz, hz * 0.999, 1.5 - i * 0.12, 0.075, i * 0.105, 'sine', 0.006)
          c(hz * 2.76, hz * 2.75, 0.4, 0.016, i * 0.105, 'sine', 0.004)
        }
        break
      }
      case 'chapter': {
        const c = s.at(this.music, 0, 0.9)
        for (const [i, hz] of [146.8, 220, 293.7, 349.2, 440].entries()) {
          c(hz, hz * 0.998, 2.6 - i * 0.2, 0.085, i * 0.16, 'triangle', 0.02)
          c(hz * 2, hz * 1.996, 1.7, 0.03, i * 0.16 + 0.01)
        }
        break
      }
    }
  }
  town(a: Town, dt: number) {
    const c = this.ctx
    if (!c) return
    const now = c.currentTime
    const { air, wind, draft, burner, flame, urban } = this.beds
    const gust = 0.84 + 0.22 * Math.sin(now * 0.73) + 0.11 * Math.sin(now * 1.55)
    const open = a.record ? 0.07 : a.inside ? 0.22 : 1,
      blow = a.storm ? 1.75 : a.dawn ? 0.5 : 1
    fade(air.gain, a.inside ? 0.2 : 0.3, now, 0.3)
    fade(wind.gain, 0.4 * open * blow * gust, now, 0.3)
    fade(wind.hz, (a.storm ? 330 : 262) + 128 * gust, now, 0.31)
    fade(draft.gain, 0.17 * open * blow * gust, now, 0.25)
    fade(urban.gain, a.inside ? 0.03 : 0.11, now, 0.8)
    const heat = 1 / (1 + 0.32 * a.fire * a.fire)
    fade(burner.gain, heat * 0.3 * (0.9 + 0.1 * Math.sin(now * 9)), now, 0.12)
    fade(flame.gain, heat * 0.32, now, 0.15)
    this.score.update(a.wary || a.chased, a.chased, a.hidden)
    this.tunes.update()
    this.score.stroll(a.live && !a.record && !a.wary && !a.chased, a.dawn ? 'dawn' : a.storm ? 'storm' : 'night')
    this.danger += ((a.chased && !a.hidden ? 0.8 : 0) - this.danger) * (1 - Math.exp(-dt * 6))
    if (this.danger > 0.2 && now >= this.pulse) {
      const f = this.synth.at(this.threat)
      f(88, 41, 0.224, 0.05 + this.danger * 0.24, 0, 'sine', 0.02)
      f(76, 46, 0.179, 0.04 + this.danger * 0.16, 0.157, 'sine', 0.016)
      this.pulse = now + 1.06 - 0.55 * this.danger
    }
  }
  update(g: Game, dt: number) {
    const c = this.ctx
    if (!c || g.state === 'paused') return
    if (g.outsideStory) {
      if (g.state === 'epilogue' && !g.closing) return this.alley(g)
      if (this.nextMetal) {
        // The image fades over the final second. Release once and stay silent.
        this.nextMetal = 0
        for (const { gain } of Object.values(this.beds)) fade(gain, 0, c.currentTime, 0.17)
        this.score.finish()
      }
      return
    }
    const live = g.state === 'playing',
      active = live && g.heated && g.inspectorPresent
    const now = c.currentTime,
      { air, wind, draft, burner, flame } = this.beds
    const gust = 0.84 + 0.22 * Math.sin(now * 0.73) + 0.11 * Math.sin(now * 1.55)
    const outside = g.player.z < -4
    const exposure = outside ? 1 : (g.doorTravel[0] * 0.47) / (1 + distance(g.player, doors[0]))
    const heat = live && g.heater ? 1 / (1 + 0.4 * distance(g.player, items.heater)) : 0
    fade(air.gain, live ? (outside ? 0.39 : 0.185) : 0, now, 0.19)
    fade(wind.gain, live ? (0.184 + 0.382 * exposure) * gust : 0, now, 0.24)
    fade(wind.hz, 263 + 114 * gust + 102 * exposure, now, 0.31)
    fade(draft.gain, live ? (0.028 + 0.207 * exposure) * gust : 0, now, 0.17)
    fade(burner.gain, heat * (0.23 + 0.018 * Math.sin(9 * now)), now, 0.086)
    fade(flame.gain, heat * 0.34, now, 0.13)
    if (heat) {
      const side = pan(g, items.heater)
      fade(burner.pan, side, now)
      fade(flame.pan, side, now)
    }
    const line = g.heated && (live || g.state === 'caught') && g.talkTime > 0 ? g.dialogue : ''
    if (line && line !== this.speech) this.cue('dialogue', g)
    this.speech = line
    const pursuit = g.mode === 'CHASING'
    this.score.update(active, pursuit, !!g.hidden)
    const near = clamp(1 - distance(g.player, g.enemy) / 7, 0, 1)
    const danger = active && !g.hidden ? (pursuit ? 0.48 + 0.52 * near : near * 0.39) : 0
    this.danger += (danger - this.danger) * (1 - Math.exp(-dt * 6))
    if (!active || g.hidden) {
      this.pulse = 0
      this.danger = 0
    } else if (this.danger > 0.14 && now >= this.pulse) {
      this.cue('beat', g)
      this.pulse = now + 1.06 - 0.61 * this.danger
    }
  }
}
