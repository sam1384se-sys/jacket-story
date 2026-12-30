#!/usr/bin/env python3
"""Packs recorded takes into the voices of the game.

  python3 tools/voices.py LINES.json TAKES OUT [mp3|opus]

LINES.json comes from tools/voice-lines.mjs. TAKES holds NAME.wav with
NAME.cut.json beside it: a list of {who, text, from, to, score}, in samples.
Each pack is: count, then the key and size of every clip, then the clips.
Needs numpy and ffmpeg."""
import collections, concurrent.futures as cf, json, pathlib, struct, subprocess, sys, wave
import numpy as np

# Semitones, for speakers who share one voice.
shift = {'walter': -1.2, 'jesse': 1.2, 'sara': 1.2, 'ali': -1.4, 'guard': -1.6}
least = .72

def key(who, text):
    h = 0x811c9dc5
    for c in f'{who}|{text}'.encode(): h = (h ^ c) * 0x01000193 & 0xffffffff
    return h

def load(f):
    with wave.open(str(f)) as w: return w.getframerate(), np.frombuffer(w.readframes(-1), np.int16).astype(np.float32) / 32768

def level(x, r):
    """Every sentence as loud as the next, whoever says it."""
    n = int(r * .03)
    e = np.sqrt((x[:len(x) // n * n].reshape(-1, n) ** 2).mean(1)) if len(x) > n else np.array([1e-3])
    loud = np.sqrt((e[e > e.max() * .16] ** 2).mean())
    x = x * min(12, .125 / max(loud, 1e-4))
    x = np.where(np.abs(x) > .6, np.sign(x) * (.6 + .32 * np.tanh((np.abs(x) - .6) / .32)), x)
    a, b = int(r * .006), min(len(x), int(r * .04))
    x[:a] *= np.linspace(0, 1, a); x[-b:] *= np.linspace(1, 0, b)
    return x

def encode(job):
    who, x, r, codec = job
    fx = 'highpass=f=75' + (f',rubberband=pitch={2 ** (shift[who] / 12):.4f}:formant=shifted' if who in shift else '')
    how = ['-c:a', 'libmp3lame', '-b:a', '48k', '-ar', '24000', '-id3v2_version', '0', '-f', 'mp3'] if codec == 'mp3' else ['-c:a', 'libopus', '-b:a', '17k', '-ar', '48000', '-frame_duration', '60', '-f', 'ogg']
    return subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(r), '-ac', '1', '-i', '-', '-af', fx, '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact', *how, '-'],
        input=level(x, r).astype('<f4').tobytes(), capture_output=True, check=True).stdout

lines, takes, out, codec = json.load(open(sys.argv[1])), pathlib.Path(sys.argv[2]), pathlib.Path(sys.argv[3]), (sys.argv[4:] or ['mp3'])[0]
best = {}
for f in sorted(takes.glob('*.cut.json')):
    r, x = load(str(f).replace('.cut.json', '.wav'))
    for c in json.load(open(f)):
        k = c['who'], c['text']
        if c['score'] >= least and c['score'] > best.get(k, (0,))[0]: best[k] = c['score'], x[c['from']:c['to']], r
keys = {}
for l in lines:
    k = key(l['who'], l['text'])
    if keys.setdefault(k, (l['who'], l['text'])) != (l['who'], l['text']): sys.exit('Two sentences share a key')
ready = [l for l in lines if (l['who'], l['text']) in best]
with cf.ThreadPoolExecutor(4) as e:
    sound = dict(zip([(l['who'], l['text']) for l in ready], e.map(encode, [(l['who'], *best[l['who'], l['text']][1:], codec) for l in ready])))
packs = collections.defaultdict(dict)
for l in ready:
    for c in l['chapters']:
        packs[f'{c:02d}' if c >= 0 else {'house': 'house', 'scene': 'ends'}.get(l['kind'], 'town')][key(l['who'], l['text'])] = sound[l['who'], l['text']]
out.mkdir(parents=True, exist_ok=True)
for name in {'house', 'town', 'ends', *(f'{c:02d}' for l in lines for c in l['chapters'] if c >= 0)}:
    p = packs[name]
    (out / f'{name}.voice').write_bytes(struct.pack('<I', len(p)) + b''.join(struct.pack('<II', k, len(v)) for k, v in p.items()) + b''.join(p.values()))
total = sum(f.stat().st_size for f in out.glob('*.voice'))
print(len(ready), 'of', len(lines), 'sentences,', len(packs), 'packs,', total, 'bytes,', round(sum(len(best[l['who'], l['text']][1]) / best[l['who'], l['text']][2] for l in ready) / 60, 1), 'minutes')
for l in lines:
    if (l['who'], l['text']) not in best: print('  missing', l['who'], l['text'])
