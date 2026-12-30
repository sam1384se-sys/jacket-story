"""Neighbours for the story, grown from the inspector's own portrait sculpt.

Run from anywhere with Blender 5.3 or its Python module:
    python tools/neighbours.py [output folder] [name ...]
The sculpt in portrait.py is built once, unchanged. Every neighbour is that
head after a landmark morph in millimetres, with new pigment, hair, beard and
winter headwear. Weights follow the original rig, so blinking and speech work.
"""
import sys
from pathlib import Path
import numpy as np

tools = Path(__file__).resolve().parent
args = [a for a in (sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])]
target = Path(args[0]) if args else tools.parent / 'artifacts' / 'tmp'
only = args[1:]
source = (tools / 'inspector.py').read_text(encoding='utf-8-sig')
exec(compile(source.split('if globals().get("BUST_ONLY"')[0], 'inspector.py', 'exec'), globals())

# The complete rig, in the order and at the places winter_body.py gives it.
pivot('hips', None, 0, .92, 0)
for s, side in ((-1, 'L'), (1, 'R')):
    pivot('thigh' + side, 'hips', .097 * s, .92, 0)
    pivot('shin' + side, 'thigh' + side, .097 * s, .505, 0)
    pivot('foot' + side, 'shin' + side, .097 * s, .105, 0)
pivot('chest', 'hips', 0, 1.02, 0)
for s, side in ((-1, 'L'), (1, 'R')):
    pivot('arm' + side, 'chest', .231 * s, 1.438, 0)
    pivot('fore' + side, 'arm' + side, .30 * s, 1.124, 0)
    pivot('hand' + side, 'fore' + side, .303 * s, .851, 0)

# Execute the portrait in its own sections and remember what each one drew.
text = (tools / 'portrait.py').read_text(encoding='utf-8-sig')
marks = [('neck', '# Skin across the nape'), ('face', '# Concentrate sampling'), ('nose', '# Nasal vestibules'),
         ('mouth', '# Smile. A darker'), ('eyes', '# The corneas follow'), ('brow', "bone='head'\nfinish=2\nfor k in range(4)"),
         ('hair', '# Hair follows'), ('stubble', '# Tapered silver stubble')]
cuts = [text.index(m) for _, m in marks] + [len(text)]
label = []
furrow = False
def tag(name):
    label.extend([name] * (len(pts) - len(label)))
exec(compile(text[:cuts[0]], 'portrait.py', 'exec'), globals())
for (name, _), a, b in zip(marks, cuts, cuts[1:]):
    exec(compile(text[a:b], 'portrait.py ' + name, 'exec'), globals())
    if name == 'face':
        plain = wrinkle
        tag('face')
        def wrinkle(*a, **k):
            tag('part')
            plain(*a, **k)
            tag('wrinkle')
    tag(name)
label = np.array(label)
base = np.array(pts)
P0 = np.column_stack((base[:, 0] * 1000, (base[:, 2] - H) * 1000, -base[:, 1] * 1000))
C0 = np.array(colors)
W0 = list(weights)
F0 = [tuple(f) for f in polys]
M0 = np.array(coats)
print('Original portrait:', len(P0), 'vertices', len(F0), 'faces')

def soft(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)
def G(x, y, w, h): return np.exp(-(x / w) ** 2 - (y / h) ** 2)
ys = np.arange(-60, 330, .5)
noseT = np.array([nasal(float(y)) for y in ys])
def nasalN(y): return [np.interp(y, ys, noseT[:, i]) for i in range(3)]
def lineN(u): return 77.3 + 10.9 * (u / 46) ** 2.1 - .85 * np.exp(-(u / 6) ** 2)
def rgbA(code): return np.array(rgb(code))

class Who:
    """Landmark controls. Zero everywhere returns the original sculpt."""
    skin = 'D6A27D'; hair = '5b5450'; grey = .5; young = 0.; jaw = 0.; wide = 0.; long = 0.; cheek = 0.
    nose = 0.; nosew = 0.; eyes = 0.; smile = 0.; chin = 0.; skull = 0.; brow = 1.; lift = 0.; ridge = 0.
    full = 0.; small = 0.; neck = 0.; lips = None; stubble = 0.; beard = 0.; beardlen = 0.; moustache = 0.; lashes = False; blush = 0.
    # Finer likeness, in millimetres or as a share of the original.
    eyegap = 0.; hood = 0.; bags = 0.; bridge = 0.; tip = 0.; droop = 0.; wings = 0.; hollow = 0.; jowl = 0.; bone = 0.
    shut = 0.; glum = 0.; browcol = None; bushy = 0; wing = 0.; browin = 0.; lensw = 1.; lensh = 1.; frame = '24262c'; wire = 1.35
    beardw = 0.; beardtop = 0.; chinsilver = 0.; tash = None; hatw = 1.; hath = 1.; hatlow = 0.; shawl = False
    goatee = False; bald = False
    hat = None; hatcol = '8a3030'; cuff = None; veil = None; glasses = False; braids = False; fringe = False
    def __init__(self, **k): self.__dict__.update(k)

def morph(P, k, accessory=False):
    X, Y, Z = P.T.copy()
    s = np.sign(X); u = np.abs(X)
    front = soft(40, 95, Z)
    smooth = k.young
    if smooth or k.ridge:
        i = Y - 1.15 * s
        dx = u - (28 + 24 * soft(124, 67, Y))
        Z -= front * smooth * (-2.9 * np.exp(-(dx / 3.5) ** 2) + 3.4 * np.exp(-((dx - 7) / 10) ** 2)) * np.exp(-((Y - 98) / 22) ** 2)
        Z -= front * smooth * (5 * G(u - 42, i - 150, 22, 6) - 2.4 * G(u - 40, i - 143, 24, 3.7))
        Z -= front * smooth * (4.4 * G(u - 72, i - 104, 22, 32))
        Z += front * np.maximum(k.ridge, smooth) * 2.1 * G(u - 7.5, Y - 191, 2.4, 11)
        Z -= front * k.ridge * (7.4 * G(u - 42, i - 177 - 4 * np.sin(.068 * (u - 21)), 32, 9) + 2.5 * G(u, Y - 180, 13, 16))
    # Nose: a shorter bridge and narrower wings, never a detached tip.
    d, w, wing = nasalN(Y)
    Z -= front * k.nose * (d * np.exp(-(u / np.maximum(w, 6)) ** 2) + wing * np.exp(-((u - 22) / 8.5) ** 2))
    X *= 1 - k.nosew * front * G(u, Y - 108, 34, 26)
    # The bridge, the tip and the wings each have a say of their own.
    Z += front * (k.bridge * G(u, Y - 146, 11, 24) + k.tip * G(u, Y - 112, 17, 15))
    X += s * front * k.wings * G(u - 20, Y - 104, 12, 13)
    Y -= front * k.droop * G(u, Y - 104, 19, 15)
    X += s * k.eyegap * front * G(u - 43, Y - 164, 30, 30)
    # Hollow cheeks, wide cheekbones and the weight along the jaw.
    dip = k.hollow * G(u - 72, Y - 92, 24, 30) * soft(0, 60, Z)
    X -= s * dip * .55; Z -= dip * .8
    X += s * k.bone * G(u - 88, Y - 134, 34, 22) * soft(-40, 40, Z)
    X += s * k.jowl * np.exp(-((Y - 48) / 42) ** 2) * soft(30, 80, u)
    if k.shut:
        # The lips meet. Only the seam between them stays dark.
        seam = Y - lineN(np.minimum(u, 50))
        close = np.minimum(np.abs(seam) * .8, 3. * k.shut * np.maximum(0, 1 - (u / 47) ** 2) ** .8)
        Y -= np.sign(seam) * close * front * soft(26, 12, np.abs(seam))
    Y -= k.glum * front * G(u - 44, Y - 86, 17, 16)
    if k.hood and not accessory:
        # Heavy upper lids.
        lid = front * G(u - 43, Y - 169, 27, 6)
        Y -= k.hood * lid; Z += .35 * k.hood * lid
    # The mouth corners settle for people who do not grin all day.
    calm = front * np.exp(-((Y - lineN(np.minimum(u, 52))) / 24) ** 2) * soft(78, 40, u)
    Y -= k.smile * calm * 10.9 * np.minimum(u / 46, 1.05) ** 2.1
    Z -= k.chin * front * np.exp(-((Y - 28) / 30) ** 2)
    bump = np.exp(-((u - 60) / 30) ** 2 - ((Y - 106) / 30) ** 2) * soft(10, 80, Z)
    X += s * k.cheek * bump * .7
    Z += k.cheek * bump * .6
    # Eyes grow about their own centres, which keeps the lid pivots honest.
    if k.eyes and not accessory:
        dx, dy = u - 43.25, Y - 160.5
        # Open the lids far more than they widen. A round eye reads as young.
        f = k.eyes * np.exp(-(dx / 33) ** 2 - (dy / 29) ** 2) * front
        X = np.where(s == 0, X, s * (43.25 + dx * (1 + .42 * f)))
        Y = Y + dy * f * 2.5
        Z += 4 * f
    # A smaller mouth and a slimmer neck for women and children.
    X *= 1 - k.small * front * np.exp(-((Y - 84) / 22) ** 2) * soft(74, 44, u)
    if not accessory:
        slim = 1 - k.neck * soft(14, -10, Y) * soft(-135, -70, Y)
        X *= slim; Z *= slim
    X *= (1 + k.wide) * (1 - k.jaw * soft(118, 12, Y) * soft(-150, -10, Y))
    below = np.where(Y > 0, (Y - 160) * k.long * (Y < 160), -160 * k.long * soft(-120, 0, Y))
    Y = Y + below
    up = np.maximum(0, Y - 185)
    Y = Y + up * k.skull
    X *= 1 + k.skull * .4 * soft(150, 230, Y)
    Z = Z + (Z > 0) * 0
    return np.column_stack((X, Y, Z))

def pigmentN(P, k):
    """The original facial tones, rebuilt around another complexion."""
    X, Y, _ = P.T
    u = np.abs(X)
    skin = rgbA(k.skin)
    ref = rgbA('D6A27D')
    def mixc(v, code, t):
        c = rgbA(code) / ref * skin
        return v + (c - v) * np.clip(t, 0, 1)[:, None]
    v = np.tile(skin, (len(P), 1))
    v = mixc(v, 'E3AF7F', .32 * np.exp(-((Y - 214) / 72) ** 2) + .14 * np.exp(-(u / 24) ** 2))
    v = mixc(v, 'B77B61', (.62 - .3 * k.young) * G(u - 54, Y - 127, 27, 19) + (.62 - .35 * k.young) * G(u, Y - 113, 28, 15))
    v = mixc(v, '966048', (.72 - .5 * k.young) * G(u - 43, Y - 160, 28, 21))
    v = mixc(v, '7c5648', k.bags * (.8 * G(u - 42, Y - 144, 22, 6) + .5 * G(u - 40, Y - 172, 26, 7)))
    v = mixc(v, '8f5f49', .26 * min(1., k.hollow / 12) * G(u - 74, Y - 92, 18, 26))
    v = mixc(v, 'D4705E', k.blush * G(u - 58, Y - 122, 24, 20) + .5 * k.blush * G(u, Y - 108, 16, 12))
    v = mixc(v, 'A45542', .5 * G(u, Y - lineN(np.minimum(u, 52)), 37, 8))
    shadow = np.clip(.94 * soft(71, 23, Y) + .63 * soft(51, 95, u) * soft(130, 61, Y) + .54 * G(u - 21, Y - 92, 22, 6), 0, 1)
    v = mixc(v, '7d6f66', shadow * .8 * k.stubble)
    fold = (1 - k.young) * (.28 * G(u - (28 + 24 * soft(124, 67, Y)), Y - 92, 3, 23) + .19 * G(u - 42, Y - 142, 22, 3)) + .12 * G(u, Y - 57, 26, 5)
    grain = np.random.default_rng(5).uniform(-.007, .007, len(P))
    return np.clip(v * (1 - fold + grain)[:, None], 0, 1)

class Kit:
    """Collects new geometry in sculpt millimetres."""
    def __init__(self): self.p, self.c, self.w, self.f, self.m = [], [], [], [], []
    def add(self, P, C, F, mat, weight):
        n = sum(len(a) for a in self.p)
        self.p.append(np.asarray(P, float))
        self.c.append(np.broadcast_to(C, (len(P), 3)).copy())
        self.w += [weight(q) if callable(weight) else weight for q in P]
        self.f += [tuple(i + n for i in f) for f in F]
        self.m += [mat] * len(F)
    def grid(self, P, C, mat, weight={'head': 1}, closed=False, flip=None, lining=False):
        a, b = P.shape[:2]
        if flip is None:
            # Face away from the middle of each row, or from the axis of the head.
            mid = P.mean(1, keepdims=True) if closed else np.array([0, 0, 0]) * P[:, :1] + P[:, :1] * [0, 1, 0]
            du = np.roll(P, -1, 1) - P if closed else np.diff(P, axis=1, append=P[:, -1:])
            dv = np.diff(P, axis=0, append=P[-1:])
            flip = (np.cross(du, dv) * (P - mid)).sum() < 0
            if lining: flip = not flip
        F = []
        for i in range(a - 1):
            for j in range(b if closed else b - 1):
                q = (i * b + j, i * b + (j + 1) % b, (i + 1) * b + (j + 1) % b, (i + 1) * b + j)
                F.append(q[::-1] if flip else q)
        C = np.asarray(C, float)
        self.add(P.reshape(-1, 3), C.reshape(-1, 3) if C.ndim == 3 else C, F, mat, weight)
    def tube(self, path, r, C, mat, n=7, weight={'head': 1}, flat=1.):
        path = np.asarray(path, float)
        r = np.broadcast_to(r, len(path))
        t = np.gradient(path, axis=0); t /= np.linalg.norm(t, axis=1)[:, None] + 1e-9
        u = np.cross(t[0], [0.1, .9, .3]); rows = []
        for i in range(len(path)):
            v = np.cross(t[i], u); v /= np.linalg.norm(v) + 1e-9
            u = np.cross(v, t[i])
            a = np.linspace(0, 2 * np.pi, n, endpoint=False)
            rows.append(path[i] + r[i] * (np.cos(a)[:, None] * u * flat + np.sin(a)[:, None] * v))
        self.grid(np.array(rows), C, mat, weight, closed=True)
    def ball(self, c, r, C, mat, n=12, m=8, weight={'head': 1}):
        a = np.linspace(0, 2 * np.pi, n, endpoint=False)
        t = np.linspace(.04, np.pi - .04, m)
        r = np.broadcast_to(r, 3)
        P = np.stack([np.stack([c[0] + r[0] * np.sin(q) * np.sin(a), c[1] - r[1] * np.cos(q) * np.ones(n), c[2] + r[2] * np.sin(q) * np.cos(a)], -1) for q in t])
        self.grid(P, C, mat, weight, closed=True)

sec = np.array([section(float(y)) for y in ys])
def around(y, a, off=0.):
    """A point on the skull at one height, pushed out by off millimetres."""
    y, a, off = np.broadcast_arrays(np.asarray(y, float), a, off)
    w, f, m, b = [np.interp(y, ys, sec[:, i]) for i in range(4)]
    depth = np.where(np.cos(a) > 0, f - m, m - b)
    return np.stack((np.sin(a) * (w + off), y, m + np.cos(a) * (depth + off)), -1)

def paint(code, k): return np.clip(rgbA(code) * np.asarray(k, float)[..., None], 0, 1)
turn = lambda n: np.linspace(0, 2 * np.pi, n, endpoint=False)

def beanie(kit, k, visor=False):
    """Ribbed wool with a doubled cuff that follows the shape of the skull."""
    n = 96
    a = turn(n)
    rib = .5 + .5 * np.cos(a * 32)
    rows, cols = [], []
    prof = [(196, 4, .55), (194, 11, .8), (199, 15.5, 1), (212, 16.5, 1), (226, 16.5, 1), (236, 15, .9), (240, 10.5, .6), (243, 11, .72), (256, 14, .95),
            (272, 16, 1), (286, 17, 1), (298, 17.5, 1), (307, 18, 1)]
    for y, off, l in prof:
        tilt = -7 * np.cos(a)
        rows.append(around(y, a, off + 1.7 * rib * (l > .6)) + np.stack((0 * a, -tilt, 0 * a), -1))
        cols.append(paint(k.cuff if (k.cuff and y < 238) else k.hatcol, l * (.8 + .22 * rib)))
    top = rows[-1].mean(0)
    for t in (.8, .55, .28, .02):
        q = top + (rows[len(prof) - 1] - top) * t
        q[:, 1] = rows[len(prof) - 1][:, 1] * t + (top[1] + 0) * (1 - t) + 15 * (1 - t * t)
        rows.append(q)
        cols.append(paint(k.hatcol, .78 + .2 * rib * t))
    kit.grid(np.array(rows), np.array(cols), 0, closed=True)
    if k.hat == 'pompom':
        rng_ = np.random.default_rng(8)
        c = top + [0, 34, 0]
        kit.ball(c, 25, rgbA(k.cuff or 'fff1d8') * .8, 0)
        for _ in range(420):
            d = rng_.normal(size=3); d /= np.linalg.norm(d)
            q = np.cross(d, rng_.normal(size=3)); q /= np.linalg.norm(q)
            kit.add([c + d * 20 - q * 3.4, c + d * 20 + q * 3.4, c + d * rng_.uniform(28, 33)], rgbA(k.cuff or 'fff1d8') * rng_.uniform(.75, 1.05), [(0, 1, 2)], 0, {'head': 1})
    if visor:
        b = np.linspace(-1.12, 1.12, 26)
        rows = []
        for t in np.linspace(0, 1, 7):
            q = around(206, b, 15 + 42 * t * np.cos(b * 1.15) ** .8)
            q[:, 1] += 5 - 15 * t * t - 8 * (b / 1.12) ** 2
            rows.append(q)
        kit.grid(np.array(rows), rgbA('121a2b'), 5, flip=True)
        kit.grid(np.array(rows) - [0, 2.4, 0], rgbA('0b0f18'), 5)
        kit.tube(rows[-1] - [0, 1.2, 0], 1.7, rgbA('28344d'), 5, 6)
        band = around(215, np.append(a[:], a[0]), 19.4); band[:, 1] += 7 * np.cos(np.append(a, a[0]))
        kit.tube(band[(np.append(a, a[0]) < 1.3) | (np.append(a, a[0]) > 5)][: 1 + int(n * 1.3 / 6.283)], 1.6, rgbA('E3AE68'), 1, 6)
        # A small flame badge.
        c = around(232, np.array([0.]), 20)[0] + [0, 7, 0]
        kit.ball(c, (11, 14, 3), rgbA('C08A3E'), 1, 14, 8)
        kit.ball(c + [0, -2, 2.6], (5.4, 8.4, 2.2), rgbA('F0C878'), 1, 10, 7)

def toque(kit, k):
    n = 72; a = turn(n)
    pleat = .5 + .5 * np.cos(a * 18)
    rows, cols = [], []
    for y, off, l, p in [(206, 4, .7, 0), (206, 12, .9, 0), (222, 13.5, 1, 0), (238, 13, .95, 0), (241, 10, .7, 0), (250, 17, .92, 1.5), (272, 31, 1, 3), (296, 37, 1.02, 3.4), (314, 33, 1, 3)]:
        rows.append(around(min(y, 306), a, off + p * pleat) + np.stack((0 * a, 6 * np.cos(a) + max(0, y - 306), 0 * a), -1))
        cols.append(paint(k.hatcol, l * (.9 + .1 * pleat)))
    top = rows[-1].mean(0)
    for t, h in ((.72, 9), (.42, 13), (.02, 12)):
        q = top + (rows[8] - top) * t; q[:, 1] = rows[8][:, 1] * t + top[1] * (1 - t) + h
        rows.append(q); cols.append(paint(k.hatcol, .84 + .12 * pleat * t))
    kit.grid(np.array(rows), np.array(cols), 0, closed=True)

def flatcap(kit, k):
    n = 64; a = turn(n)
    rows, cols = [], []
    for y, off, l in [(212, 3, .6), (211, 9, .8), (222, 13, .95), (240, 21, 1), (258, 27, 1), (274, 25, 1.02)]:
        q = around(y, a, off); q[:, 1] += 8 * np.cos(a) - (y > 230) * 6 * np.cos(a); q[:, 2] += (y > 230) * 7
        rows.append(q); cols.append(paint(k.hatcol, l * (.93 + .07 * np.cos(a * 8))))
    top = rows[-1].mean(0)
    for t, h in ((.75, 12), (.45, 21), (.02, 25)):
        q = top + (rows[5] - top) * t; q[:, 1] = rows[5][:, 1] * t + top[1] * (1 - t) + h
        rows.append(q); cols.append(paint(k.hatcol, .95 + .04 * np.cos(a * 8)))
    kit.grid(np.array(rows), np.array(cols), 0, closed=True)
    b = np.linspace(-1.02, 1.02, 22)
    peak = []
    for t in np.linspace(0, 1, 6):
        q = around(216, b, 11 + 36 * t * np.cos(b * 1.2) ** .8); q[:, 1] += 6 - 11 * t * t - 9 * b * b
        peak.append(q)
    kit.grid(np.array(peak), paint(k.hatcol, np.full((6, 22), .86)), 0, flip=True)
    kit.grid(np.array(peak) - [0, 4, 0], paint(k.hatcol, np.full((6, 22), .5)), 0)
    kit.tube(peak[-1] - [0, 2, 0], 2.6, rgbA(k.hatcol) * .8, 0, 6)

def porkpie(kit, k):
    """A flat black crown, a ribbon and a short brim that turns up behind."""
    n = 72; a = turn(n)
    rows, cols = [], []
    for off, dy, l in [(30, 2, .5), (34, 5, .8), (33, 8, 1.05), (19, 5, .95), (9, 3.5, .85)]:
        q = around(218, a, off); q[:, 1] += dy - 9 * np.cos(a) - 7 * np.maximum(0, -np.cos(a)) * (off > 15)
        rows.append(q); cols.append(paint(k.hatcol, np.full(n, l)))
    for y, off, l in [(222, 8, .9), (238, 8, .9), (239, 6.5, 1), (262, 9, 1), (286, 19, 1), (300, 26, 1.1), (302, 22, 1.2)]:
        q = around(min(y, 300), a, off); q[:, 1] += (y - min(y, 300)) - 7 * np.cos(a)
        rows.append(q); cols.append(rgbA('34343c') * np.full(n, 1.)[:, None] if y < 239 else paint(k.hatcol, np.full(n, l)))
    top = rows[-1].mean(0)
    for t, h in ((.86, -9), (.6, -11), (.3, -4), (.02, -2)):
        q = top + (rows[11] - top) * t; q[:, 1] += h
        rows.append(q); cols.append(paint(k.hatcol, np.full(n, .9)))
    kit.grid(np.array(rows), np.array(cols), 0, closed=True)
    under = [rows[4] - [0, 1, 0], rows[0]]
    kit.grid(np.array(under), rgbA(k.hatcol) * .5, 0, closed=True)

def turban(kit, k):
    """Long cloth, wound in crossing diagonal folds over a low cap."""
    a = turn(76)
    cap = [around(y, a, 9) for y in (214, 236, 262, 284, 300)]
    top = cap[-1].mean(0) + [0, 16 + 88 * max(0, k.hath - 1), 0]
    for t in (.6, .3, .02): cap.append(top + (cap[4] - top) * t + np.array([0, 0, 0]))
    kit.grid(np.array(cap), rgbA(k.hatcol) * .62, 0, closed=True)
    turns = 11
    for i in range(turns):
        f = i / (turns - 1)
        side = 1 if i % 2 else -1
        y = 213 - k.hatlow + 88 * k.hath * f + side * (15 - 8 * f) * np.sin(a) * (.35 + .65 * np.cos(a / 2) ** 2) + (9 - 5 * f) * np.cos(a)
        out = 14 + 17 * k.hatw * np.sin(np.pi * (.16 + .74 * f)) + 1.3 * np.sin(a * 3 + i * 1.7)
        centre = around(np.minimum(y, 300), a, out - 9 * max(0, f - .72) / .28 * 2.2)
        centre[:, 1] = y
        rows, cols = [], []
        m = 13
        for j in range(m):
            b = 2 * np.pi * j / m
            crease = 1.15 * np.cos(3 * b + a * 2 + i) + .7 * np.sin(5 * b + a * 5)
            rad = np.stack((np.sin(a), 0 * a, np.cos(a)), -1)
            rows.append(centre + rad * ((7.6 + crease) * np.cos(b))[:, None] + np.array([0, 1, 0]) * ((10.4 + .7 * crease) * np.sin(b))[:, None])
            cols.append(paint(k.hatcol, .82 + .16 * np.sin(b) + .11 * crease))
        rows.append(rows[0]); cols.append(cols[0])
        kit.grid(np.array(rows), np.array(cols), 0, closed=True)

def headscarf(kit, k):
    """A shawl drawn round the face, folded under the chin and into the collar."""
    n, m = 96, 28
    ph = turn(n)
    cx, sy = np.sin(ph), np.cos(ph)
    C = np.array([0, 150, 0])
    ox = 99 * np.sign(cx) * np.abs(cx) ** .9
    oy = 120 + np.where(sy > 0, 116 - 5 * np.abs(cx) * sy, 133) * sy
    # The hem rests on the skin, a few millimetres proud of it.
    oz = []
    for x, y in zip(ox, oy):
        q = min(max(y, 6), 300); w = section(float(q))[0]
        z = skin(float(np.clip(x, -w * .93, w * .93)), float(q))
        oz.append(z + 5 - (16 if y < 6 else 0) * soft(6, -12, np.array(float(y))))
    E = np.stack((ox, oy, np.array(oz)), -1) - C
    def axes(s): return np.where(s > 0, 186, 158)
    size = np.stack((np.full(n, 127), axes(E[:, 1]), np.full(n, 151)), -1)
    e = E / size
    start = np.arctan2(np.hypot(e[:, 0], e[:, 1]), e[:, 2])
    way = np.arctan2(e[:, 0], e[:, 1])
    rows, cols = [], []
    for i in range(m):
        t = (i / (m - 1)) ** 1.25
        th = start + (np.pi - .015 - start) * t
        fold = (2.6 * np.sin(5 * ph + 4 * t) + 1.9 * np.sin(9 * ph - 7 * t + 1) + 1.2 * np.sin(17 * ph + 9 * t)) * soft(.02, .3, t) * soft(1, .7, t)
        back = np.where(np.cos(th) > 0, 151, 139)
        q = np.stack(((127 + fold) * np.sin(th) * np.sin(way), (axes(E[:, 1]) + fold) * np.sin(th) * np.cos(way), (back + fold) * np.cos(th)), -1)
        blend = soft(0, .2, t)
        rows.append(C + q * blend + E * (np.linalg.norm(q, axis=1) / np.linalg.norm(q, axis=1))[:, None] * (1 - blend))
        cols.append(paint(k.veil, .8 + .24 * blend + .04 * fold))
    kit.grid(np.array(rows), np.array(cols), 0, closed=True, flip=False)
    hem = np.vstack((rows[0], rows[0][:1]))
    kit.tube(hem + [0, 0, 1.2], 3.4, rgbA(k.veil) * 1.12, 0, 7)
    # Soft cowl. Its lower rows disappear inside the raised coat collar.
    a = turn(64)
    rows, cols = [], []
    for y, w, d, z, l in [(26, 83, 88, 6, .6), (4, 97, 103, 4, .9), (-14, 107, 112, 3, 1.04), (-31, 108, 110, 2, .92), (-44, 101, 103, 1, .72), (-55, 106, 104, 0, .98), (-78, 101, 98, -2, .8), (-104, 86, 82, -4, .6)]:
        wave = 3 * np.sin(4 * a + y * .06) + 2 * np.sin(9 * a - y * .1)
        rows.append(np.stack(((w + wave) * np.sin(a), y + 7 * np.cos(a - .5) * soft(26, -20, np.array(float(y))), z + (d + wave) * np.cos(a)), -1))
        cols.append(paint(k.veil, l + .03 * wave))
    kit.grid(np.array(rows), np.array(cols), 0, closed=True, weight=lambda q: {'head': float(soft(-90, 10, q[1])), 'chest': float(1 - soft(-90, 10, q[1]))})

def shawl(kit, k):
    """The chequered chafiyeh, round the neck and down both sides of the chest."""
    s = np.linspace(-1, 1, 900)
    m = np.abs(s)
    a = np.pi - (np.pi - .36) * soft(0, .5, m)
    y = np.where(m < .5, 1.492 - .03 * soft(.12, .5, m), 1.462 - .42 * (m - .5) / .5)
    # Radii of the cloak underneath, plus the thickness of the cloth.
    ys_ = [1., 1.2, 1.33, 1.4, 1.45, 1.48, 1.5]
    w = np.interp(y, ys_, [.2, .2, .196, .182, .158, .136, .112]) + .012
    d = np.interp(y, ys_, [.186, .176, .163, .148, .13, .114, .104]) + .016 + .017 * soft(.45, .6, m)
    P = np.stack((np.sign(s) * w * np.sin(a), y, d * np.cos(a)), -1)
    P[:, 0] = np.where(m > .5, np.sign(s) * np.interp(m, [.5, 1], [.128, .118]), P[:, 0])
    # Even steps along the cloth, or the checks would stretch.
    run = np.concatenate(([0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))))
    even = np.linspace(0, run[-1], 150)
    P = np.stack([np.interp(even, run, P[:, i]) for i in range(3)], -1)
    y, w, d, s = (np.interp(even, run, q) for q in (y, w, d, s))
    along = np.gradient(P, axis=0)
    for _ in range(6): along[1:-1] = (along[:-2] + 2 * along[1:-1] + along[2:]) / 4
    along /= np.linalg.norm(along, axis=1)[:, None]
    out = np.stack((P[:, 0] / w ** 2, .35 * soft(1.4, 1.48, y) / .15, P[:, 2] / d ** 2), -1); out /= np.linalg.norm(out, axis=1)[:, None]
    wide = np.cross(out, along)
    n = 17
    v = np.linspace(-1, 1, n)
    rows = []
    for q in v:
        fold = .005 * np.sin(5.2 * q + 1.2 * np.sin(5 * s)) + .003 * np.sin(9 * q + 7 * s) - .009 * q * q
        rows.append((P + wide * (.05 * q) + out * fold[:, None] - [0, H, 0]) * 1000)
    rows = np.array(rows)
    # Every check is a facet of its own, so the pattern stays crisp.
    for i in range(n - 1):
        for j in range(len(s) - 1):
            band = i in (1, n - 3) or j in (2, 4, len(s) - 4, len(s) - 6)
            tone = '17181d' if band or (i + j) % 2 else 'efece4'
            kit.add([rows[i, j], rows[i, j + 1], rows[i + 1, j + 1], rows[i + 1, j]], rgbA(tone) * (.86 + .14 * np.sin(i * .9 + j * .13)), [(0, 1, 2, 3)], 0, {'chest': 1})

def spectacles(kit, k):
    t = turn(40); t = np.append(t, t[0])
    for s in (-1, 1):
        cx, cy = 43.5 * s, 158.5
        low = 1 + .16 * (k.lensh > 1.05) * (np.sin(t) < 0)
        x = cx + 25.5 * k.lensw * np.sign(np.cos(t)) * np.abs(np.cos(t)) ** .82
        y = cy + 18 * k.lensh * low * np.sign(np.sin(t)) * np.abs(np.sin(t)) ** .82
        z = 151 + k.bridge * .4 + (4 + 5 * (1 - np.sin(t))) * (k.lensh > 1.05) - .0056 * x * x
        kit.tube(np.stack((x, y, z), -1), k.wire, rgbA(k.frame), 1, 7)
        edge = 43.5 + 25.5 * k.lensw
        kit.tube([(s * edge, 163, 151 + k.bridge * .4 - .0056 * edge * edge), (s * 94, 165, 96), (s * 115, 164, 48), (s * 119, 160, 14)], k.wire * 1.1, rgbA(k.frame), 1, 6)
    inner = 44 - 25.5 * k.lensw
    kit.tube([(-inner, 162, 149 + k.bridge * .4), (-inner * .43, 167, 156 + k.bridge * .6), (inner * .43, 167, 156 + k.bridge * .6), (inner, 162, 149 + k.bridge * .4)], k.wire, rgbA(k.frame), 1, 6)

def beards(kit, k, face):
    """A soft shell under the jaw line, then some two thousand separate hairs.

    Both follow the skull right round to the ears, and every hair lies flat on
    the skin below it, so it takes the light the way the cheek does."""
    rng_ = np.random.default_rng(31)
    dark = rgbA(k.hair) * .8
    skinV = np.vectorize(lambda x, y: skin(float(x), float(min(max(y, 1.), 300))))
    widest = np.vectorize(lambda y: section(float(min(max(y, 1.), 300)))[0])
    def cover(a, y, u):
        w = widest(y)
        lip = G(u, y - lineN(np.minimum(u, 50)), 45, 11)
        chinp = soft(66, 47, y) * soft(1.12, .9, np.abs(a))
        cheek = 2.5 * np.sin(y * .13) - k.beardtop
        side = np.maximum(soft(66 + cheek, 95, u), soft(.95, 1.1, np.abs(a))) * soft(172, 128, y)
        corner = G(u - 47, y - 74, 11, 24)
        jawl = soft(40, 76, u) * soft(92 + k.beardtop * .6, 60, y)
        tash = soft(40, 27, np.abs(y - 93) * 4) * soft(50, 38, u) * soft(82, 88, y)
        if k.goatee:
            # Only what grows round the mouth and on the chin.
            chinp = soft(70, 58, y) * soft(40, 27, u)
            corner = G(u - 40, y - 78, 8, 26) * soft(54, 47, u)
            side = jawl = 0 * y
        c = np.maximum.reduce([chinp, side + 0 * u, jawl + 0 * u, tash, corner]) - 1.25 * lip * (tash < .5)
        # It thins out before the ear, and where the jaw turns into the neck.
        edge = 1.42 + .035 * np.sin(y * .35)
        jaw = 44 * soft(.55, 1.25, np.abs(a))
        return np.clip(c * soft(edge + .09, edge - .1, np.abs(a)) * soft(jaw - 9, jaw + 7, y), 0, 1)
    def surface(a, y, loft):
        y0 = np.clip(y, 1.5, 300)
        q = around(y0, a)
        w = widest(y0)
        u = np.abs(q[..., 0])
        front = soft(.93, .74, u / w) * (np.cos(a) > 0)
        z = q[..., 2] * (1 - front) + skinV(np.clip(q[..., 0], -w * .97, w * .97), y0) * front
        c = cover(a, y0, u)
        drop = k.beardlen * soft(52, 0, y0) * soft(96, 30, u)
        out = (loft * c - 2.6 * (1 - c))
        x = q[..., 0] + np.sin(a) * out + np.sign(q[..., 0]) * k.beardw * c * np.exp(-((y0 - 34) / 34) ** 2) * soft(12, 60, u)
        return np.stack((x * (1 - .16 * drop / 60), y - drop, z + np.cos(a) * out - .16 * drop), -1), c
    v = np.linspace(-1.53, 1.53, 85)
    h = np.concatenate((np.linspace(2, 60, 20), np.linspace(63, 168, 30)))
    streak = .5 + .5 * np.sin(v * 131) * np.sin(v * 57 + 1)
    rows, cols = [], []
    for y in h:
        q, c = surface(v, np.full(85, y), 2.6 + 2.8 * k.beard)
        q -= np.stack((np.sin(v), 0 * v, np.cos(v)), -1) * 9 * soft(.3, .1, c)[:, None]
        rows.append(q); blend = soft(.14, .6, c)[:, None]
        flesh = rgbA(k.skin) * .84
        cols.append(flesh + (dark * (.74 + .16 * c + .2 * streak * (.5 + .5 * np.sin(y * .4 + 3 * v)))[:, None] - flesh) * blend)
    under = rows[0].copy(); under[:, 2] = under[:, 2] * .45 + 10; under[:, 1] += 6
    rows.insert(0, under); cols.insert(0, np.tile(dark * .7, (85, 1)))
    kit.grid(np.array(rows), np.array(cols), 3, expression_mm)
    made = 0
    while made < int(1950 * k.beard):
        a, y = rng_.uniform(-1.5, 1.5), rng_.uniform(3, 160)
        u = abs(around(y, a)[0])
        if rng_.random() > cover(np.array(a), np.array(y), np.array(u)) ** 1.4: continue
        made += 1
        t = np.linspace(0, 1, 4)
        L = rng_.uniform(8, 17) * (1 if y < 80 else .62)
        # Locks fall with gravity, sweep back along the jaw and lift at the tip.
        aa = np.clip(a + np.sign(a) * t * L * (.0008 + .0032 * min(1, abs(a))) + rng_.normal(0, .012) * t, -1.5, 1.5)
        yy = y - L * t
        loft = 3.7 + 2.8 * k.beard
        q, _ = surface(aa, np.maximum(yy, 1.5), loft)
        q[:, 1] -= np.maximum(0, 1.5 - yy)
        n = np.stack((np.sin(aa), 0 * aa, np.cos(aa)), -1)
        q += n * (1.5 * np.sin(np.pi * np.minimum(1, t * .8 + .1)))[:, None]
        along = np.gradient(q, axis=0); along /= np.linalg.norm(along, axis=1)[:, None] + 1e-9
        side = np.cross(n, along); side /= np.linalg.norm(side, axis=1)[:, None] + 1e-9
        side *= (rng_.uniform(.65, 1.45) * np.array([.55, 1, .8, .06]))[:, None]
        ribbon = np.stack((q - side, q + side), 1)
        silver = rng_.random() < min(1, k.grey + k.chinsilver * float(soft(70, 34, y) * soft(60, 25, u)))
        col = (rgbA(k.hair) + (rgbA('d6d1c7') - rgbA(k.hair)) * (.3 + .7 * k.grey) if silver else rgbA(k.hair)) * rng_.uniform(.8, 1.14)
        kit.grid(ribbon, col, 3, expression_mm)
def thicket(kit, k):
    """Loose hairs over the brow, for those whose brows arrive before them."""
    rng_ = np.random.default_rng(44)
    for j in range(2 * k.bushy):
        s = 1 if j % 2 else -1
        f = rng_.uniform(0, 1)
        t = np.linspace(0, 1, 4)
        deep = rng_.uniform(-1, 1)
        g = f + t * rng_.uniform(.12, .24)
        x = 11 + 66 * g
        arch = k.wing * np.sin(np.pi * np.minimum(1, g * .72)) ** 2 - k.browin * (1 - np.minimum(g, 1)) ** 2
        y = 172 + k.lift + 6.5 * np.sin(np.pi * np.minimum(g, 1.08)) - 1.35 * g - 3.7 * g ** 3 + arch + deep * (5.6 - 3 * f) + t * (3.4 - 5 * f)
        z = np.array([skin(float(a), float(b)) for a, b in zip(x, y)]) + 2.4 + 2.6 * np.sin(np.pi * (.15 + .7 * t)) + rng_.uniform(0, 1.6)
        q = np.stack((s * x, y, z), -1)
        side = np.array([.35 * s, 1, 0]) * rng_.uniform(.7, 1.3)
        taper = np.array([.7, 1, .8, .05])[:, None]
        kit.grid(np.stack((q - side * taper, q + side * taper), 1), rgbA(k.browcol or k.hair) * rng_.uniform(.75, 1.45), 3, expression_mm)
def moustaches(kit, k):
    rng_ = np.random.default_rng(12)
    for j in range(int(230 * k.moustache)):
        s = 1 if j % 2 else -1
        x = rng_.uniform(1.5, 34); y = rng_.uniform(88, 97.5) - .05 * x
        t = np.linspace(0, 1, 5)
        xs = s * (x + t * rng_.uniform(11, 19)); yy = y - t * (3 + .16 * x) - 5.5 * t * t
        z = np.array([skin(float(a), float(b)) for a, b in zip(xs, yy)]) + 3.2 + 2.6 * np.sin(np.pi * (.2 + .7 * t)) + rng_.uniform(0, 1.7)
        q = np.stack((xs, yy, z), -1)
        side = np.array([.12 * s, 1, 0]) * rng_.uniform(1, 1.7)
        taper = np.array([.7, 1, 1, .7, .05])[:, None]
        silver = rng_.random() < k.grey
        kit.grid(np.stack((q - side * taper, q + side * taper), 1), (rgbA('c9c4ba') * (.4 + .6 * k.grey) if silver else rgbA(k.tash or k.hair)) * rng_.uniform(.72, 1.1), 3, expression_mm, flip=s > 0)
def expression_mm(q): return expression(q[0] / 1000, q[1] / 1000 + H, q[2] / 1000)
def plaits(kit, k):
    for s in (-1, 1):
        for i in range(9):
            f = i / 8
            c = np.array([s * (101 + 7 * np.sin(f * 3)), 118 - 25 * i, 26 + 24 * f])
            for q in (-1, 1):
                kit.ball(c + [q * 5.5, 6 * q, 3 * q], (10.5 - 3 * f, 16, 10 - 3 * f), rgbA(k.hair) * (.8 + .3 * (i % 2)), 3, 10, 7)
        kit.ball([s * 104, 118 - 25 * 8.6, 52], (11, 7, 11), rgbA(k.cuff or 'd94a5a'), 0, 12, 7)
def parting(kit, k):
    # A band of combed hair between the forehead and the hem of the shawl.
    rng_ = np.random.default_rng(4)
    for j in range(210):
        s = 1 if j % 2 else -1
        t = np.linspace(0, 1, 6)
        f = rng_.uniform(0, 1)
        x = s * (1.5 + (70 + 24 * f) * t)
        y = 246 - 12 * f - (26 + 22 * f) * t ** 1.7
        z = np.array([skin(float(np.clip(a, -98, 98)), float(b)) for a, b in zip(x, y)]) + 2.2 + 3 * np.sin(np.pi * t) + rng_.uniform(0, 1.5)
        q = np.stack((x, y, z), -1)
        side = np.array([.25 * s, 1, .1]) * rng_.uniform(1.5, 2.8)
        kit.grid(np.stack((q - side, q + side), 1), rgbA(k.hair) * rng_.uniform(.7, 1.45), 3)
def bangs(kit, k):
    rng_ = np.random.default_rng(3)
    for j in range(150):
        a = rng_.uniform(-.82, .82)
        t = np.linspace(0, 1, 5)
        y = 262 - t * rng_.uniform(46, 62)
        q = around(y, a + .13 * t * np.sign(a + .2), 7.5 + 2.4 * np.sin(np.pi * t) + rng_.uniform(0, 2))
        side = np.array([np.cos(a), 0, -np.sin(a)]) * rng_.uniform(2, 3.6)
        taper = np.array([1, 1, .9, .7, .08])[:, None]
        kit.grid(np.stack((q - side * taper, q + side * taper), 1), rgbA(k.hair) * rng_.uniform(.7, 1.3), 3)

def person(k):
    keep = np.ones(len(P0), bool)
    C = C0.copy()
    X, Y, Z = P0.T
    u = np.abs(X)
    rng_ = np.random.default_rng(77)
    ratio = rgbA(k.skin) / rgbA('D6A27D')
    is_ = lambda n: label == n
    face = is_('face')
    C[face] = pigmentN(P0[face], k)
    flesh = (is_('neck') | is_('nose') | is_('wrinkle') | is_('part') | is_('mouth') | is_('brow') | is_('eyes')) & (np.isin(np.arange(len(P0)), np.unique(np.concatenate([np.array(f) for f, m in zip(F0, M0) if m == 2]))))
    C[flesh] = C[flesh] * ratio
    if k.young:
        crease = is_('wrinkle')
        near = G(u - 45, Y - 166, 22, 11) > .4
        smoothc = pigmentN(P0, k)
        C[crease] += (smoothc[crease] - C[crease]) * (k.young * np.where(near[crease], .45, 1))[:, None]
        if k.young > .55: keep &= ~(crease & ~near)
        # Ears and lids lose the red of a weathered face.
    if k.young > .55:
        # Softer nostrils and folds beside the nose.
        soften = (is_('nose') | is_('part')) & (u < 60) & (Y < 140)
        C[soften] += (pigmentN(P0, k)[soften] * .82 - C[soften]) * (.62 * k.young * (.55 + .45 * (k.small > 0)))
    if k.lips:
        mouth = is_('mouth') & (Z > 0) & (np.abs(Y - lineN(np.minimum(u, 50))) < 14) & (u < 45)
        lum = C[mouth].mean(1)
        red = C[mouth][:, 0] > C[mouth][:, 2] * 1.75
        idx = np.where(mouth)[0][red]
        C[idx] = rgbA(k.lips) * np.clip(C0[idx].mean(1) / .27, .5, 1.5)[:, None]
    if k.lashes:
        lash = np.all(np.abs(C0 - rgbA('48291F')) < 1e-6, axis=1) & is_('eyes')
        C[lash] = rgbA('120b0a')
    # Hair keeps its strand by strand variation in the new colour.
    hairy = is_('hair')
    lum = C0[:, :].mean(1)
    level = np.clip(lum / .3, .16, 2.6)
    tint_ = rgbA(k.hair)[None] * (.45 + .75 * level[:, None])
    silver = C0 * [1.02, 1., .97]
    C[hairy] = (tint_ + (silver - tint_) * np.clip((level - .7) * k.grey * 1.6, 0, k.grey)[:, None])[hairy]
    browv = np.array([any(b.startswith('brow') for b in w) and len(w) == 1 for w in W0])
    C[browv] = (tint_ * .72 + (silver - tint_ * .72) * k.grey * .55)[browv]
    if k.browcol:
        browv = is_('brow') & (Z > 40)
        C[browv] = rgbA(k.browcol) * (.8 + .3 * np.minimum(level[browv], 1.4))[:, None]
    P = P0.copy()
    if k.shut:
        teeth = is_('mouth') & (C0[:, 0] < 3.2 * C0[:, 2]) & (Z > 0)
        keep &= ~teeth
    if k.brow != 1 or k.lift:
        t = np.clip((u - 10) / 66, 0, 1)
        mid = 171.1 + 1.17 * np.sign(X) + 6.5 * np.sin(np.pi * t) - 1.35 * t - 3.7 * t ** 3
        P[browv, 1] = (mid + (Y - mid) * k.brow + k.lift + (1 - k.brow) * 3)[browv]
    if k.wing or k.browin:
        t = np.clip((u - 10) / 66, 0, 1)
        P[browv, 1] += (k.wing * np.sin(np.pi * np.minimum(1, t * .72)) ** 2 - k.browin * (1 - t) ** 2)[browv]
    if k.full:
        lipv = is_('mouth') & (u < 46)
        t = Y - lineN(np.minimum(u, 50))
        P[lipv, 1] += (t * k.full)[lipv]
        P[lipv, 2] += 2.2 * k.full
    if k.small: keep &= ~(browv & ((u < 20) | (u > 72)))
    st = is_('stubble')
    chance = np.repeat(rng_.random(len(P0) // 3 + 1), 3)[:len(P0)]
    first = np.where(st)[0]
    if len(first):
        tri = (np.arange(len(P0)) - first[0]) // 3
        roll_ = rng_.random(len(first) // 3 + 1)
        keep[first] = roll_[tri[first]] < (0 if k.beard else k.stubble * .42)
    if k.stubble and not k.beard:
        C[first] = (tint_ * 1.2 + (C0 - tint_ * 1.2) * k.grey)[first]
    if k.veil:
        keep &= ~hairy
        keep &= ~((u > 97) & (Z < 48) & (Y > 90) & (Y < 178) & ~face & ~hairy)
        keep &= ~(face & (Z < -20))
        rim = (u / 107) ** 2 + ((Y - 120) / np.where(Y > 120, 126, 170)) ** 2 > 1
        keep &= ~(rim & (face | is_('wrinkle') | is_('part')))
    elif k.hat:
        limit = 226 if k.hat != 'turban' else 224
        keep &= ~(hairy & (Y > limit + 14))
        keep &= ~(face & (Y > limit + 26))
        if k.hat != 'turban' and k.fringe: keep &= ~(hairy & (Y > 200) & (Z > 60))
    if k.bald: keep &= ~hairy
    kit = Kit()
    if k.beard: beards(kit, k, face)
    if k.moustache: moustaches(kit, k)
    if k.bushy: thicket(kit, k)
    if k.braids: plaits(kit, k)
    if k.fringe: bangs(kit, k)
    if k.glasses: spectacles(kit, k)
    if k.shawl:
        scarf = Kit()
        shawl(scarf, k)
    if k.hat in ('beanie', 'pompom'): beanie(kit, k)
    if k.hat == 'officer': beanie(kit, k, True)
    if k.hat == 'toque': toque(kit, k)
    if k.hat == 'cap': flatcap(kit, k)
    if k.hat == 'turban': turban(kit, k)
    if k.hat == 'porkpie': porkpie(kit, k)
    if k.veil:
        headscarf(kit, k)
        parting(kit, k)
    remap = -np.ones(len(P0), int); remap[keep] = np.arange(keep.sum())
    F, M = [], []
    for f, m in zip(F0, M0):
        q = remap[list(f)]
        if (q >= 0).all(): F.append(tuple(int(i) for i in q)); M.append(int(m))
    P = morph(P, k)[keep]; C = C[keep]; W = [w for w, q in zip(W0, keep) if q]; L = label[keep]
    # The dense lathe of the head can lose detail. Small pieces cannot.
    dense = np.isin(L, ['face', 'neck'])
    parts = [(np.concatenate(scarf.p), np.concatenate(scarf.c), scarf.w, scarf.f, scarf.m, 1e9)] if k.shawl else []
    for pick, budget in ((dense, 11000), (~dense, 9000)):
        index = -np.ones(len(P), int); index[pick] = np.arange(pick.sum())
        fm = [(tuple(int(index[i]) for i in f), m) for f, m in zip(F, M) if all(pick[i] for i in f)]
        parts.append((P[pick], C[pick], [w for w, q in zip(W, pick) if q], [f for f, _ in fm], [m for _, m in fm], budget))
    if kit.p:
        Q = morph(np.concatenate(kit.p), k, True)
        Cq = np.concatenate(kit.c)
        # Single hairs are already minimal. Only cloth may be reduced.
        strands = np.zeros(len(Q), bool)
        for f, m in zip(kit.f, kit.m):
            if m == 3: strands[list(f)] = True
        for pick, budget in ((strands, 1e9), (~strands, 9000)):
            if not pick.any(): continue
            index = -np.ones(len(Q), int); index[pick] = np.arange(pick.sum())
            fm = [(tuple(int(index[i]) for i in f), m) for f, m in zip(kit.f, kit.m) if pick[f[0]]]
            parts.append((Q[pick], Cq[pick], [w for w, q in zip(kit.w, pick) if q], [f for f, _ in fm], [m for _, m in fm], budget))
    return parts

people = {
    'golly': Who(skin='D9A987', hair='c9c2ba', grey=.9, young=.3, jaw=.22, long=-.1, cheek=10, nose=.36, nosew=.26, small=.14, ridge=.95, chin=6, smile=-.1, brow=.62, lift=2, full=.1, lips='b8685c', blush=.4, veil='eadcc6', eyes=0.13),
    'rahmat': Who(skin='CF9A70', hair='2e2119', grey=.12, wide=.05, cheek=9, long=-.03, young=.35, moustache=1.3, stubble=.8, hat='toque', hatcol='f2ece0', nosew=-.08, brow=1.15),
    'shirin': Who(skin='E4B594', hair='3f261b', grey=0, young=1, jaw=.33, wide=-.05, long=-.07, cheek=6, nose=.66, nosew=.42, small=.2, ridge=1.12, eyes=0.34, chin=9, smile=.5, brow=.62, lift=5, full=.6, lips='bd5752', lashes=True, blush=.3, veil='3f8f7f'),
    'mina': Who(skin='DDAB86', hair='2d1b14', grey=.05, young=.95, jaw=.28, wide=-.03, long=-.05, cheek=5, nose=.56, nosew=.36, small=.16, ridge=1.1, eyes=0.29, chin=8, smile=.45, brow=.66, lift=4.5, full=.45, lips='a84c4a', lashes=True, blush=.25, veil='7a2f3e', glasses=True),
    'kami': Who(skin='D8A47C', hair='1d1513', grey=0, young=.9, jaw=.1, long=.03, nose=.14, nosew=.1, ridge=.5, eyes=.07, smile=.1, stubble=.45, hat='beanie', hatcol='c9452f', cuff='e06a45', brow=1.1),
    'javad': Who(skin='BE8A64', hair='6f6862', grey=.55, long=.05, cheek=-3, moustache=1.5, stubble=1, hat='beanie', hatcol='2c3f57', cuff='38506e', smile=.25, brow=1.2),
    'taghi': Who(skin='C68F67', hair='77706a', grey=.6, wide=.06, cheek=10, beard=1, beardlen=20, moustache=1.2, hat='cap', hatcol='5b4637', nosew=-.12, brow=1.15),
    'doc': Who(skin='DAAA82', hair='2a1d18', grey=.04, young=.8, jaw=.05, nose=.1, ridge=.4, smile=.3, stubble=.3, hat='beanie', hatcol='e8f1f4', cuff='7fb2c4', eyes=.05),
    'baghban': Who(skin='B78159', hair='d2ccc2', grey=.95, long=.04, cheek=-4, beard=.8, beardlen=30, moustache=1, hat='cap', hatcol='8f7a4c', brow=1.25),
    'hamami': Who(skin='BF8A64', hair='ddd7cf', grey=.95, wide=.03, cheek=6, beard=1, beardlen=9, moustache=1.4, brow=1.2),
    'farrokh': Who(skin='CE9A73', hair='231a16', grey=0, young=.85, jaw=.04, nose=.08, ridge=.35, smile=.55, stubble=.35, hat='officer', hatcol='1f3052', cuff='28406b'),
    'patrol0': Who(skin='CC9870', hair='241a16', grey=.05, young=.4, wide=.03, smile=.95, moustache=1.4, stubble=.8, hat='officer', hatcol='1f3052', cuff='28406b', brow=1.25),
    'patrol1': Who(skin='B88460', hair='161110', grey=.02, young=.5, long=.05, cheek=-3, smile=.9, beard=.7, beardlen=4, moustache=1, hat='officer', hatcol='1f3052', cuff='28406b', brow=1.2),
    'patrol2': Who(skin='DDAE88', hair='5a4433', grey=.05, young=.6, wide=-.02, jaw=.05, smile=.9, stubble=.6, nosew=-.1, hat='officer', hatcol='1f3052', cuff='28406b'),
    'me': Who(skin='D8A47D', hair='2a1c16', grey=.03, young=.75, jaw=.05, nose=.1, ridge=.35, smile=.35, stubble=.6, eyes=.04),
    'sara': Who(skin='E6B895', hair='3a251b', grey=0, jaw=.15, cheek=13, eyes=0.52, smile=.1, brow=.5, lift=5, lips='c9736a', lashes=True, blush=.6, hat='pompom', hatcol='f0bf4f', cuff='fff1d8', braids=True, fringe=True, full=.2, young=1, long=-.27, nose=.78, nosew=.4, small=.24, neck=.2, ridge=1.15, chin=7, skull=.09),
    'negar': Who(skin='E2B18B', hair='241712', grey=0, jaw=.1, cheek=16, eyes=0.56, smile=0, brow=.5, lift=5, lips='c46c62', lashes=True, blush=.65, hat='pompom', hatcol='9d3b56', cuff='f3d9e0', braids=True, fringe=True, full=.2, wide=.02, young=1, long=-.27, nose=.78, nosew=.4, small=.24, neck=.2, ridge=1.15, chin=7, skull=.09),
    'ali': Who(skin='DBA77F', hair='1f1512', grey=0, jaw=.08, cheek=11, eyes=0.46, smile=-.05, brow=.7, lift=4, blush=.45, hat='pompom', hatcol='2f5fb5', cuff='e8eef8', fringe=True, young=1, long=-.27, nose=.78, nosew=.4, small=.24, neck=.2, ridge=1.15, chin=7, skull=.09),
    # The statesmen are packed into a second file, public/statesmen.glb.
    'hassan': Who(skin='E3B794', hair='c9c4bb', browcol='6b645e', tash='a9a39a', grey=.85, young=.55, wide=.085, long=-.015, cheek=12, jowl=9, smile=.5, shut=1, beard=.72, beardlen=5, beardw=2, beardtop=-3, moustache=1.1, hat='turban', hatcol='ece8de', hatw=.92, hath=1.16, hatlow=1, glasses=True, lensw=1.02, lensh=.86, frame='8b8d92', wire=.95, brow=.95, wing=2, nose=.12, tip=2, wings=1.5, hood=2.2, eyes=-.05),
    'mahmoud': Who(skin='C58F66', hair='2a211c', browcol='17110f', grey=.2, young=.2, wide=-.075, jaw=.1, long=.0, hollow=9, bone=6, smile=.05, beard=.9, beardlen=3, beardtop=6, moustache=1.05, stubble=1, brow=1.45, browin=2, wing=2.5, lift=0, bushy=60, eyes=-.08, eyegap=-4.2, hood=1.6, bags=.6, tip=5, wings=4, nosew=-.1, bridge=1.5, skull=-.05),
    'zarif': Who(skin='E6BC99', hair='d3cfc7', browcol='8b857d', tash='c6c1b7', grey=.95, young=.62, wide=.105, long=-.055, cheek=15, jowl=9, smile=-.12, beard=.62, beardlen=5, beardw=1, beardtop=-9, moustache=1.1, stubble=.4, glasses=True, lensw=1.04, lensh=.94, frame='a4a6aa', wire=.8, brow=.95, wing=2.5, nose=.1, tip=2.5, wings=3, eyes=-.02, blush=.25, skull=.02),
    # Two chemists from another story. Packed into public/chemists.glb.
    'walter': Who(skin='DDB497', hair='7a5a40', browcol='6b4c36', tash='7a5a40', grey=.35, young=.3, long=.05, wide=-.02, cheek=-2, hollow=8, bone=4, smile=1.05, glum=1.6, shut=1, bald=True, goatee=True, beard=.8, beardlen=5, moustache=1.05, brow=1.1, wing=1, browin=1.5, hood=1.8, bags=.7, tip=2, bridge=2, eyes=-.03, glasses=True, lensw=1.02, lensh=.8, frame='4a3f38', wire=1.35, hat='porkpie', hatcol='1a1a1f'),
    'jesse': Who(skin='E6BD9B', hair='6b4a2e', browcol='5a3d27', grey=0, young=.95, long=.0, wide=-.01, jaw=.08, cheek=2, nose=.14, nosew=.06, ridge=.55, smile=.9, shut=1, stubble=.75, brow=.85, lift=1, eyes=.1, blush=.15, hat='beanie', hatcol='26282e', cuff='34373f'),
}
statesmen = ('hassan', 'mahmoud', 'zarif')
chemists = ('walter', 'jesse')

def robe():
    """A long buttoned qaba under an open brown aba, weighted to the rig."""
    kit = Kit()
    n = 60
    a = turn(n)
    def body(q):
        x, y, z = q[0] / 1000, q[1] / 1000 + H, q[2] / 1000
        top = float(soft(.86, 1.22, y))
        low = float(soft(.95, .3, y)) * .8
        side_ = float(soft(-.12, .12, x))
        return {'chest': top, 'hips': (1 - top) * (1 - low), 'thighR': (1 - top) * low * side_, 'thighL': (1 - top) * low * (1 - side_)}
    prof = [(.13, .235, .19, .8), (.16, .245, .2, .95), (.35, .226, .183, 1), (.6, .205, .163, 1), (.85, .196, .15, 1), (1.0, .197, .15, 1), (1.2, .198, .142, 1), (1.34, .2, .13, 1), (1.42, .175, .112, 1), (1.465, .118, .09, .96), (1.485, .087, .087, .9)]
    rows, cols = [], []
    for y, w, d, l in prof:
        fold = (.011 * np.sin(7 * a + 1) + .006 * np.sin(13 * a)) * soft(1., .2, np.array(y))
        rows.append(np.stack(((w + fold) * np.sin(a), np.full(n, y - H), .004 + (d + fold) * np.cos(a)), -1) * 1000)
        cols.append(paint('6d737c', l * (.93 + 9 * fold)))
    kit.grid(np.array(rows), np.array(cols), 0, body, closed=True)
    b = turn(40)
    band = [np.stack((r * np.sin(b) * 1000, np.full(40, (y - H) * 1000), (.008 + r * 1.06 * np.cos(b)) * 1000), -1) for y, r in [(1.475, .0875), (1.5, .088), (1.512, .0855), (1.508, .0805), (1.48, .079)]]
    kit.grid(np.array(band), rgbA('F4F1E8'), 0, {'chest': 1}, closed=True)
    for i in range(9):
        y = 1.44 - i * .072
        d = np.interp(y, [p[0] for p in prof], [p[2] for p in prof])
        kit.ball([0, (y - H) * 1000, (d + .006) * 1000], (6, 6, 3.4), rgbA('2b2e35'), 1, 10, 6, body)
    # The aba: one cloth from edge to edge, with a rolled border.
    def cloak(y, w, d, gap, l):
        t = np.linspace(gap, 2 * np.pi - gap, 58)
        fold = (.013 * np.sin(6 * t + 2) + .008 * np.sin(11 * t)) * soft(1.15, .3, np.array(y))
        return np.stack(((w + fold) * np.sin(t), np.full(58, y - H) - .012 * np.sin(t) ** 2 * soft(1.36, 1.44, np.array(y)), (d + fold) * np.cos(t)), -1) * 1000, paint('3b2c22', l * (.9 + 11 * fold))
    prof = [(.1, .31, .245, .5, .8), (.13, .315, .25, .5, 1), (.4, .29, .226, .5, 1), (.7, .268, .2, .5, 1), (1., .256, .184, .5, 1), (1.2, .25, .172, .47, 1), (1.33, .25, .158, .45, 1), (1.4, .243, .143, .47, 1), (1.45, .205, .122, .55, 1), (1.48, .145, .103, .72, .98), (1.497, .106, .095, .85, .95)]
    outer = [cloak(*q) for q in prof]
    P = np.array([q for q, _ in outer]); Col = np.array([c for _, c in outer])
    kit.grid(P, Col, 0, body)
    kit.grid(P[:7] * [.985, 1, .982], Col[:7] * .45, 0, body, lining=True)
    for e in (0, -1): kit.tube(P[:, e], 5.2, rgbA('7a5a35'), 0, 7, body)
    for s, side_ in ((-1, 'L'), (1, 'R')):
        def sleeve(q):
            x, y = q[0] / 1000, q[1] / 1000 + H
            f = float(soft(1.207, 1.038, y)); cap = float(soft(1.427, 1.51, y) * soft(.31, .19, abs(x)))
            return {'arm' + side_: max(0, 1 - f - cap), 'fore' + side_: f * (1 - cap), 'chest': cap}
        t = turn(26)
        for shrink, tone_ in ((1, 1), (.93, .42)):
            rows, cols = [], []
            for y, w, d, x in [(.885, .104, .118, .306), (.9, .106, .121, .306), (1., .098, .113, .306), (1.12, .091, .107, .3), (1.25, .089, .106, .277), (1.36, .09, .105, .25), (1.41, .08, .096, .224), (1.436, .056, .074, .206), (1.446, .034, .046, .198), (1.451, .014, .02, .192), (1.452, .001, .001, .19)]:
                fold = (.006 * np.sin(3 * t + y * 30) + .004 * np.sin(7 * t - y * 20)) * float(soft(1.4, 1.2, y))
                rows.append(np.stack((s * x + (w * shrink + fold) * np.sin(t), y - H + .008 * np.sin(t + y * 20), (d * shrink + fold) * np.cos(t)), -1) * 1000)
                cols.append(paint('3b2c22', tone_ * (.95 + 12 * fold)))
            if shrink < 1: rows, cols = rows[:3], cols[:3]
            kit.grid(np.array(rows), np.array(cols), 0, sleeve, closed=True, lining=shrink < 1)
        # A grey qaba cuff shows under the wide sleeve.
        rows = [np.stack((s * .304 + r * np.sin(t), np.full(26, y - H), r * 1.12 * np.cos(t)), -1) * 1000 for y, r in [(.845, .05), (.85, .054), (.93, .058), (1.02, .06)]]
        kit.grid(np.array(rows), rgbA('6d737c'), 0, {'fore' + side_: 1}, closed=True)
    return [(np.concatenate(kit.p), np.concatenate(kit.c), kit.w, kit.f, kit.m, 9000)]

# ---------------------------------------------------------------- Blender
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
names_ = ['Brushed winter twill', 'Brass and steel', 'Warm skin', 'Silver and charcoal hair', 'Eye and enamel', 'Oiled leather']
mats = []
for i, n in enumerate(names_):
    m = bpy.data.materials.new(n); m.use_nodes = True
    shader = next(x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED')
    col = m.node_tree.nodes.new('ShaderNodeVertexColor'); col.layer_name = 'Paint'
    m.node_tree.links.new(col.outputs['Color'], shader.inputs['Base Color'])
    mats.append(m)
rigdata = bpy.data.armatures.new('Neighbour joints')
rig = bpy.data.objects.new('Neighbour armature', rigdata)
scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode='EDIT')
made = {}
for name, (parent, location) in bones.items():
    b = rigdata.edit_bones.new(name)
    b.head = location; b.tail = b.head + Vector((0, 0, .026 if parent == 'head' else .066))
    if parent: b.parent = made[parent]
    made[name] = b
bpy.ops.object.mode_set(mode='OBJECT')
rays = [Vector((sqrt(1 - y * y) * cos(j * 2.39996), sqrt(1 - y * y) * sin(j * 2.39996), y)) for j in range(10) for y in [2 * (j + .5) / 10 - 1]]

def build_mesh(name, P, C, W, F, M):
    V = np.column_stack((P[:, 0] / 1000, -P[:, 2] / 1000, P[:, 1] / 1000 + H))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(V.tolist(), [], F); mesh.update()
    o = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(o)
    for m in mats: mesh.materials.append(m)
    mesh.polygons.foreach_set('material_index', np.array(M, 'i'))
    mesh.polygons.foreach_set('use_smooth', np.ones(len(F), bool))
    bvh = BVHTree.FromPolygons(V.tolist(), F)
    ao = np.ones(len(V))
    for i, v in enumerate(mesh.vertices):
        nrm = v.normal; org = v.co + nrm * .0007; occ = 0.
        for ray in rays:
            cost = nrm.dot(ray)
            if cost < .05: continue
            dist = bvh.ray_cast(org, ray, .022)[-1]
            if dist is not None: occ += cost * (1 - dist / .022)
        ao[i] = max(.42, 1 - .46 * occ / 2.5)
    paint_ = mesh.color_attributes.new(name='Paint', type='BYTE_COLOR', domain='POINT')
    paint_.data.foreach_set('color', np.column_stack((np.clip(C * ao[:, None], .0004, 1), np.ones(len(V)))).astype('f').ravel())
    used = sorted({b for w in W for b, f in w.items() if f > .001})
    for b in used:
        grp = o.vertex_groups.new(name=b)
        sets = {}
        for j, w in enumerate(W):
            f = round(w.get(b, 0), 2)
            if f > 0: sets.setdefault(f, []).append(j)
        for f, idx in sets.items(): grp.add(idx, f, 'REPLACE')
    uv = mesh.uv_layers.new(name='Weave')
    idx = np.empty(len(mesh.loops), 'i'); mesh.loops.foreach_get('vertex_index', idx)
    co = np.stack((V[:, 0] / .256 + .5, np.where(P[:, 1] < 0, .09 + .073 * np.sin(P[:, 1] * .024), (P[:, 1] / 1000 + .036) / .384)), 1)
    cloth = np.stack(((V[:, 0] + .59 * V[:, 1]) * 6.6, (V[:, 2] + .16 * V[:, 1]) * 6.6), 1)
    onskin = np.zeros(len(V), bool)
    for f, m in zip(F, M):
        if m == 2: onskin[list(f)] = True
    uv.data.foreach_set('uv', np.where(onskin[:, None], co, cloth)[idx].astype('f').ravel())
    return o
def tris(o): o.data.calc_loop_triangles(); return len(o.data.loop_triangles)
def apply(o, ratio):
    m = o.modifiers.new('Reduce', 'DECIMATE'); m.ratio = ratio
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_apply(modifier=m.name)

chosen = {n: w for n, w in people.items() if (n in only if only else n not in statesmen + chemists)}
jobs = [(n, person(w)) for n, w in chosen.items()]
if not only: jobs.append(('robe', robe()))
finished = []
for name, parts in jobs:
    objs = []
    for i, (P, C, W, F, M, budget) in enumerate(parts):
        o = build_mesh(f'{name}.{i}', P, C, W, F, M)
        if tris(o) > budget: apply(o, budget / tris(o))
        objs.append(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    high = bpy.context.view_layer.objects.active
    high.name = high.data.name = name
    low = high.copy(); low.data = high.data.copy(); low.name = low.data.name = name + '-far'
    scene.collection.objects.link(low)
    apply(low, 2600 / tris(low))
    for o in (high, low): o.data.validate()
    for o in (high, low):
        o.parent = rig
        o.modifiers.new('Bind', 'ARMATURE').object = rig
        finished.append(o)
    print(name, tris(high), tris(low), flush=True)
bpy.ops.object.select_all(action='DESELECT')
for o in [rig, *finished]: o.select_set(True)
target.mkdir(parents=True, exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(target / 'neighbours.glb'), use_selection=True, export_vertex_color='ACTIVE', export_skins=True, export_animations=False, export_yup=True)
print('Written', target / 'neighbours.glb', (target / 'neighbours.glb').stat().st_size)
