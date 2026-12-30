// The closing song, written and synthesised from scratch. No samples.
// node tools/song.mjs out.wav && ffmpeg -i out.wav -b:a 128k public/afterglow.mp3
import { writeFileSync } from 'node:fs'
const rate = 44100,
  eighth = 0.338,
  bar = eighth * 6,
  bars = 52,
  length = Math.ceil((bars * bar + 5) * rate)
const dry = [new Float32Array(length), new Float32Array(length)],
  wet = [new Float32Array(length), new Float32Array(length)]
let seed = 1405
const rnd = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
// Every voice leaves its generator equally loud, so the gains below are a mix.
function even(buf, secs, level = 0.2) {
  const n = Math.min(buf.length, Math.round(secs * rate))
  let sum = 0
  for (let i = 0; i < n; i++) sum += buf[i] ** 2
  const k = level / Math.sqrt(sum / n || 1)
  for (let i = 0; i < buf.length; i++) buf[i] *= k
  return buf
}
const hz = (n) => 440 * 2 ** ((n - 69) / 12)
function lay(buf, t, pan, gain, send) {
  const at = Math.round(t * rate),
    l = Math.cos(((pan + 1) * Math.PI) / 4) * gain,
    r = Math.sin(((pan + 1) * Math.PI) / 4) * gain
  for (let i = 0; i < buf.length && at + i < length; i++) {
    if (at + i < 0) continue
    dry[0][at + i] += buf[i] * l
    dry[1][at + i] += buf[i] * r
    wet[0][at + i] += buf[i] * l * send
    wet[1][at + i] += buf[i] * r * send
  }
}
// Santur: two slightly detuned struck strings per course.
function string(f, secs, bright = 0.5, damp = 0.9965) {
  const out = new Float32Array(Math.round(secs * rate))
  for (const d of [0.9988, 1.0013]) {
    const p = rate / (f * d),
      n = Math.floor(p - 0.5),
      frac = p - 0.5 - n,
      line = new Float32Array(n + 1)
    let low = 0
    for (let i = 0; i <= n; i++) {
      low += (rnd() * 2 - 1 - low) * bright
      line[i] = low
    }
    // A hammer lands near the bridge and thins out every eighth partial.
    const hit = Math.round(n / 8),
      shaped = line.map((v, i) => v - 0.8 * line[(i + n + 1 - hit) % (n + 1)])
    let k = 0,
      last = 0
    const loss = damp ** (220 / f + 0.35)
    for (let i = 0; i < out.length; i++) {
      const a = shaped[k],
        b = shaped[(k + 1) % (n + 1)],
        v = (a * 0.5 + b * 0.5) * loss
      const y = v * (1 - frac) + last * frac
      last = v
      shaped[k] = y
      out[i] += a * 0.5
      k = (k + 1) % (n + 1)
    }
  }
  const tail = Math.min(out.length, 2600)
  for (let i = 0; i < tail; i++) out[out.length - 1 - i] *= i / tail
  return even(out, 0.3)
}
// Kamancheh: one bowed line with glides, breath and a slowly opening vibrato.
function bow(notes, gain, pan, warm = 0) {
  const total = notes.reduce((s, n) => s + n[1], 0) * eighth + 0.4,
    out = new Float32Array(Math.round(total * rate))
  let phase = 0,
    f = 0,
    amp = 0,
    k = 0,
    edge = 0,
    start = 0,
    air = 0
  const body = [[480, 7, 0.9], [1050, 6, 0.7], [2350, 5, 0.42]].map(([c, q, g]) => ({ w: 2 * Math.sin((Math.PI * c) / rate), q: 1 / q, g, lo: 0, band: 0 }))
  for (let i = 0; i < out.length; i++) {
    const t = i / rate
    while (k < notes.length - 1 && t >= edge + notes[k][1] * eighth) {
      edge += notes[k][1] * eighth
      k++
      start = t
    }
    const [n, len] = notes[k],
      secs = len * eighth,
      own = t - edge
    const rest = n === null || own > secs
    const goal = rest ? f || 220 : hz(n)
    f = f ? f + (goal - f) * (1 - Math.exp(-1 / (rate * 0.026))) : goal
    const open = Math.min(1, Math.max(0, (t - start - 0.16) / 0.5))
    const swell = rest ? 0 : (0.66 + 0.34 * Math.sin(Math.PI * Math.min(1, own / secs))) * (own > secs - 0.05 ? 0.62 : 1)
    amp += (swell - amp) * (1 - Math.exp(-1 / (rate * (swell > amp ? 0.055 : 0.09))))
    const now = f * (1 + open * 0.0072 * Math.sin(2 * Math.PI * 5.4 * t) + 0.0012 * Math.sin(2 * Math.PI * 0.7 * t))
    phase += now / rate
    if (phase >= 1) phase--
    let v = 0
    const top = Math.min(18, Math.floor(9000 / now))
    for (let h = 1; h <= top; h++) v += Math.sin(2 * Math.PI * h * phase) / h ** (1.15 + warm)
    air += (rnd() * 2 - 1 - air) * 0.3
    v = (v * 0.55 + air * 0.07) * amp
    let sum = v * 0.4
    for (const b of body) {
      b.lo += b.w * b.band
      b.band += b.w * (v - b.lo - b.q * b.band)
      sum += b.band * b.g * 0.42
    }
    out[i] = sum
  }
  even(out, total)
  return (t, send = 0.5) => lay(out, t, pan, gain, send)
}
// A small choir and strings hold the harmony.
function pad(n, secs, bright) {
  const out = new Float32Array(Math.round((secs + 1.2) * rate))
  for (const d of [-0.0028, 0.0004, 0.0031]) {
    const f = hz(n) * (1 + d)
    let p = rnd()
    for (let i = 0; i < out.length; i++) {
      const t = i / rate
      p += (f * (1 + 0.0024 * Math.sin(2 * Math.PI * 4.6 * t + d * 900))) / rate
      const e = Math.min(1, t / 0.55) * Math.min(1, Math.max(0, (secs + 1.2 - t) / 1.2))
      let v = 0
      for (let h = 1; h < 8; h++) v += (Math.sin(2 * Math.PI * h * p) / h ** (2.3 - bright)) * (h === 3 ? 1.2 : 1)
      out[i] += v * e * 0.2
    }
  }
  return out
}
function bass(n, secs) {
  const out = new Float32Array(Math.round(secs * rate))
  let p = 0
  for (let i = 0; i < out.length; i++) {
    const t = i / rate
    p += hz(n) / rate
    out[i] = (Math.sin(2 * Math.PI * p) + 0.36 * Math.sin(4 * Math.PI * p) + 0.12 * Math.sin(6 * Math.PI * p)) * Math.min(1, t / 0.012) * Math.exp(-t * 1.7) * Math.min(1, (secs - t) / 0.05)
  }
  return out
}
// Tombak: tom in the middle of the skin, bak at the rim. Daf: skin and rings.
function skin(kind) {
  const secs = { tom: 0.5, bak: 0.16, daf: 0.62, snap: 0.09 }[kind],
    out = new Float32Array(Math.round(secs * rate))
  let p = 0,
    lp = 0,
    hp = 0
  const [f0, f1, drop, tone, noise, cut] = { tom: [138, 82, 26, 1, 0.12, 0.12], bak: [420, 330, 40, 0.42, 0.5, 0.5], daf: [104, 66, 17, 1, 0.34, 0.6], snap: [900, 700, 60, 0.1, 0.6, 0.8] }[kind]
  for (let i = 0; i < out.length; i++) {
    const t = i / rate
    p += (f1 + (f0 - f1) * Math.exp(-t * drop)) / rate
    const n = rnd() * 2 - 1
    lp += (n - lp) * cut
    hp += (lp - hp) * 0.09
    const rings = kind === 'daf' ? (n - lp) * 0.22 * Math.exp(-t * 9) * (0.6 + 0.4 * Math.sin(t * 190)) : 0
    out[i] = (Math.sin(2 * Math.PI * p) * tone * Math.exp((-t * 4.6) / secs) + (lp - hp) * noise * Math.exp((-t * 9) / secs) + rings) * Math.min(1, t / 0.0015) * Math.min(1, (secs - t) / 0.02)
  }
  return out
}
const drum = { tom: skin('tom'), bak: skin('bak'), daf: skin('daf'), snap: skin('snap') }

const chord = {
  Dm: [38, 50, 53, 57], Bb: [34, 50, 53, 58], F: [41, 48, 53, 57], C: [36, 48, 52, 55], Gm: [43, 50, 55, 58], A: [33, 49, 52, 57], D: [38, 50, 54, 57], Bm: [35, 50, 54, 59], G: [43, 50, 55, 59], Em: [40, 47, 52, 55],
}
const verse = ['Dm', 'Bb', 'F', 'C', 'Dm', 'Gm', 'A', 'Dm'],
  lift = ['Bb', 'C', 'Dm', 'Dm', 'Gm', 'C', 'F', 'A'],
  spring = ['D', 'A', 'Bm', 'G', 'D', 'A', 'G', 'D']
const plan = ['Dm', 'Dm', 'Bb', 'A', ...verse, ...lift, ...verse, ...lift, ...spring, ...spring]
const from = (n) => n * bar
// Melodies: [note, eighths]. The last verse is the first one, an octave closer to home.
const first = [[69, 3], [74, 2], [72, 1], [70, 3], [69, 1], [70, 2], [72, 3], [69, 3], [67, 4], [69, 1], [70, 1], [69, 3], [65, 3], [67, 2], [70, 1], [69, 2], [67, 1], [64, 2], [65, 1], [67, 1], [61, 2], [62, 5], [null, 1]]
const second = [[74, 3], [77, 3], [76, 2], [74, 1], [72, 3], [74, 4], [76, 1], [77, 1], [81, 4], [79, 1], [77, 1], [79, 2], [77, 1], [74, 3], [76, 3], [72, 3], [77, 3], [76, 1], [74, 2], [73, 3], [76, 3]]
const hope = [[78, 3], [76, 1], [74, 2], [76, 4], [73, 2], [74, 2], [73, 1], [71, 3], [71, 2], [74, 1], [79, 3], [78, 3], [81, 3], [79, 1], [78, 1], [76, 4], [74, 2], [71, 1], [74, 2], [76, 1], [74, 6]]
bow(first, 0.3, -0.16)(from(4))
bow(second, 0.38, -0.12)(from(12))
bow(first, 0.33, -0.2)(from(20))
bow(first.map(([n, l]) => [n && n - 5 + (n === 61 || n === 64 ? 1 : 0), l]), 0.15, 0.34, 0.3)(from(20))
// The statesmen get the santur to themselves, over a low answering bow.
const solo = [[74, 1], [77, 1], [82, 1], [81, 1], [77, 1], [74, 1], [79, 1], [76, 1], [72, 1], [76, 3], [77, 1], [74, 1], [69, 1], [74, 1], [77, 1], [81, 1], [86, 6], [82, 1], [81, 1], [79, 1], [74, 1], [79, 1], [82, 1], [84, 2], [82, 1], [79, 1], [76, 2], [81, 2], [79, 1], [77, 1], [72, 2], [76, 1], [73, 1], [69, 1], [73, 3]]
let at = from(28)
for (const [n, len] of solo) {
  const beats = len > 2 ? len * 3 : 1
  for (let i = 0; i < beats; i++) lay(string(hz(n), 1.9, 0.6), at + (i * eighth) / 3, 0.12, (beats > 1 ? 0.13 + 0.08 * Math.sin((Math.PI * i) / beats) : 0.29) * (0.9 + 0.2 * rnd()), 0.45)
  at += len * eighth
}
bow([[58, 6], [60, 6], [57, 6], [53, 6], [55, 6], [52, 6], [57, 6], [57, 5], [null, 1]], 0.2, -0.34, 0.2)(from(28))
bow(hope, 0.42, -0.1)(from(36))
bow(hope, 0.44, -0.14)(from(44))
bow(hope.map(([n, l]) => [n && n - 12, l]), 0.24, 0.3, 0.25)(from(44))

plan.forEach((name, b) => {
  const t = from(b),
    [low, ...tones] = chord[name],
    major = b >= 36
  const human = () => (rnd() - 0.5) * 0.012
  // Rolling santur figure.
  const roll = [tones[0], tones[1], tones[2], tones[0] + 12, tones[2], tones[1]]
  roll.forEach((n, i) => lay(string(hz(n + 12), 2.1, 0.36 + 0.2 * rnd()), t + i * eighth + human(), 0.32 - i * 0.1, (i ? 0.24 : 0.33) * (b < 4 ? 1.25 : major ? 1.1 : 0.9), 0.4))
  if (b % 4 === 3) for (let i = 0; i < 9; i++) lay(string(hz(tones[2] + 24), 0.7, 0.4), t + 3 * eighth + i * 0.108 + human(), 0.36, 0.05 + i * 0.013, 0.6)
  if (b >= 2) for (const [i, g] of [[0, 0.17], [3, 0.1]]) lay(bass(i ? tones[2] - 12 : low, 1.25), t + i * eighth, 0, g * (b < 4 ? 0.6 : major ? 1.25 : 1), 0.08)
  if (b >= 8) for (const n of tones) lay(pad(n + (major ? 12 : 0), bar - 0.1, major ? 0.35 : 0.1), t, (n % 5) / 5 - 0.4, major ? 0.062 : 0.05, 0.7)
  // Tombak enters with the second theme, the daf with the thaw.
  if (b >= 12 && b < 50) {
    const beat = b % 2 ? ['tom', '', 'bak', 'tom', 'bak', 'snap'] : ['tom', '', 'bak', 'tom', '', 'bak']
    const soft = b >= 20 && b < 28 ? 0.7 : 1
    beat.forEach((d, i) => d && lay(drum[d], t + i * eighth + human(), d === 'tom' ? -0.05 : 0.18, soft * { tom: 0.34, bak: 0.17, snap: 0.13 }[d] * (0.86 + 0.24 * rnd()), 0.16))
  }
  if (b >= 36 && b < 51) {
    for (const [i, g] of [[0, 0.3], [2, 0.12], [3, 0.2], [5, 0.13]]) lay(drum.daf, t + i * eighth + human(), -0.22, g, 0.28)
    lay(string(hz(tones[(b * 2) % 3] + 24), 1.6, 0.6), t + 1.5 * eighth, -0.4, 0.13, 0.7)
  }
})
// The last chord is left to ring while the sun comes up.
const end = from(bars)
;[38, 50, 57, 62, 66, 69, 74].forEach((n, i) => lay(string(hz(n), 4.8, 0.45, 0.9985), end + i * 0.07, -0.4 + i * 0.13, 0.3, 0.6))
for (const n of [50, 57, 62, 66]) lay(pad(n, 3.1, 0.1), end, n % 2 ? -0.3 : 0.3, 0.05, 0.8)
lay(bass(38, 3.4), end, 0, 0.2, 0.1)

// Room: eight combs into four allpasses, wider than the alley and warmer than the hall.
function room(input, spread) {
  const out = new Float32Array(length)
  for (const d of [1557, 1617, 1491, 1422, 1277, 1356, 1188, 1116]) {
    const n = Math.round((d + spread) * 1.32),
      line = new Float32Array(n)
    let low = 0
    for (let i = 0, k = 0; i < length; i++, k = (k + 1) % n) {
      const y = line[k]
      low = y * 0.68 + low * 0.32
      line[k] = input[i] + low * 0.845
      out[i] += y * 0.125
    }
  }
  for (const d of [556, 441, 341, 225]) {
    const n = d + spread,
      line = new Float32Array(n)
    for (let i = 0, k = 0; i < length; i++, k = (k + 1) % n) {
      const b = line[k],
        x = out[i]
      line[k] = x + b * 0.5
      out[i] = b - x * 0.5
    }
  }
  return out
}
const hall = [room(wet[0], 0), room(wet[1], 23)]
let peak = 0
const mix = [0, 1].map((c) => {
  let x1 = 0,
    y1 = 0
  return dry[c].map((v, i) => {
    const x = v + hall[c][i] * 0.55
    y1 = x - x1 + 0.9965 * y1
    x1 = x
    return y1
  })
})
for (const c of mix) for (const v of c) peak = Math.max(peak, Math.abs(v))
const wav = Buffer.alloc(44 + length * 4)
wav.write('RIFF', 0)
wav.writeUInt32LE(36 + length * 4, 4)
wav.write('WAVEfmt ', 8)
wav.writeUInt32LE(16, 16)
wav.writeUInt16LE(1, 20)
wav.writeUInt16LE(2, 22)
wav.writeUInt32LE(rate, 24)
wav.writeUInt32LE(rate * 4, 28)
wav.writeUInt16LE(4, 32)
wav.writeUInt16LE(16, 34)
wav.write('data', 36)
wav.writeUInt32LE(length * 4, 40)
for (let i = 0; i < length; i++)
  for (const c of [0, 1]) {
    const fade = Math.min(1, (length - i) / (rate * 1.4))
    // Gentle saturation keeps the plucks from poking out of the mix.
    wav.writeInt16LE(Math.round(Math.tanh((mix[c][i] / peak) * 1.7) * 0.9 * fade * 32767), 44 + i * 4 + c * 2)
  }
writeFileSync(process.argv[2] ?? 'afterglow.wav', wav)
console.log('seconds', (length / rate).toFixed(1), 'peak', peak.toFixed(2))
