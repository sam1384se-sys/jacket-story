"""Details for the houses of the neighbourhood, inside and out.

Run from anywhere with Blender 5.3 or its Python module:
    python tools/houses.py [output folder] [name ...]
Every piece is modelled in the game's own frame: x right, y up, z out of the
wall, in metres. Cycles bakes its contact shade into the vertex colours. The
names of the materials tell the town how to paint a part:
paint, cloth, metal, stone, gloss, snow, pile, glass, wood or glow, with tint- in
front when it takes a colour where the piece is placed.
"""
import sys
from math import pi, sin, cos, tau, hypot
from pathlib import Path
import bpy
import bmesh
import numpy as np
from mathutils import Matrix, Vector

root = Path(__file__).resolve().parent.parent
args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
target = Path(args[0]) if args else root / 'artifacts' / 'tmp'
only = args[1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
rng = np.random.default_rng(84)

iron, brass, copper, stone, white, dark = '1d232b', 'c08a3e', 'b0643a', 'cdb998', 'efe9dc', '1b1f26'
wood, walnut, galv, clay, leaf, red = '8a5530', '5a321f', '98a4ac', 'a8593a', '3f7a42', 'a33a36'
turquoise, cream, glass = '2f8f95', 'e8dcc0', '20344a'
PLAIN = ('paint', 'cloth', 'metal', 'stone', 'gloss', 'snow', 'pile', 'glass')
KINDS = (*PLAIN, 'wood', 'glow', *('tint-' + k for k in PLAIN))
# What a colour is made of, unless the piece says otherwise.
STUFF = {iron: 'metal', brass: 'metal', copper: 'metal', galv: 'metal', 'd9b25c': 'metal', 'e2be6a': 'metal', stone: 'stone', clay: 'stone', white: 'gloss', turquoise: 'gloss', glass: 'glass'}
# What the dyed parts, and then the rest, of a piece are made of.
CLOTH = dict(door=('gloss', None), shutters=('paint', None), balconyrug=('pile', 'pile'), laundry=('cloth', 'cloth'), awning=('cloth', None), coats=('cloth', 'cloth'), poshti=('pile', 'pile'), inwindow=('cloth', None), cornice=(None, 'stone'), quoin=(None, 'stone'), surround=(None, 'stone'), chimney=(None, 'stone'), radiator=(None, 'gloss'), paykan=('gloss', None), pickup=('gloss', None), pride=('gloss', None))
parts = []


def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [v / 12.92 if v < .04045 else ((v + .055) / 1.055) ** 2.4 for v in c]


SHADES = {tuple(round(v, 4) for v in lin(c)): k for c, k in STUFF.items()}


def add(v, f, color, kind='plain', smooth=False, move=(0, 0, 0), turn=None, shade=0.):
    v = np.asarray(v, float)
    if turn is not None:
        v = v @ np.array(turn).T
    v = v + np.asarray(move, float)
    tone = np.array([lin(c) for c in color]) if isinstance(color, (list, tuple)) else np.tile(lin(color), (len(v), 1))
    parts.append((v, f, tone, kind, smooth, shade))


def rot(axis, a):
    return np.array(Matrix.Rotation(a, 3, axis))


def box(c, x, y, z, w, h, d, bevel=0., kind='plain', turn=None):
    if not bevel:
        s = np.array([[a, b, e] for a in (-1, 1) for b in (-1, 1) for e in (-1, 1)]) * (w / 2, h / 2, d / 2)
        f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
        return add(s, f, c, kind, False, (x, y, z), turn)
    m = bmesh.new()
    bmesh.ops.create_cube(m, size=1, matrix=Matrix.Diagonal((w, h, d, 1)))
    bmesh.ops.bevel(m, geom=list(m.edges), offset=min(bevel, .49 * min(w, h, d)), segments=1 if bevel < .03 else 2, profile=.6, affect='EDGES')
    m.verts.index_update()
    add([v.co[:] for v in m.verts], [tuple(v.index for v in f.verts) for f in m.faces], c, kind, True, (x, y, z), turn)
    m.free()


def lathe(c, x, y, z, profile, n=16, kind='plain', turn=None, squash=1.):
    """Profile of (radius, height). A list of colours paints the rings."""
    v, tones = [], []
    for i, (r, h) in enumerate(profile):
        for k in range(n):
            v.append((r * cos(tau * k / n), h, r * sin(tau * k / n) * squash))
            tones.append(c[i] if isinstance(c, (list, tuple)) else c)
    f = [(i * n + k, (i + 1) * n + k, (i + 1) * n + (k + 1) % n, i * n + (k + 1) % n) for i in range(len(profile) - 1) for k in range(n)]
    if profile[0][0] > .002:
        f.append(tuple(range(n)))
    if profile[-1][0] > .002:
        f.append(tuple((len(profile) - 1) * n + k for k in reversed(range(n))))
    add(v, f, tones, kind, True, (x, y, z), turn)


def cyl(c, x, y, z, r, h, n=12, kind='plain', axis='y', r2=None):
    r2 = r if r2 is None else r2
    turn = {'y': None, 'x': rot('Z', -pi / 2), 'z': rot('X', pi / 2)}[axis]
    e = min(.006, r * .3, h * .2)
    lathe(c, x, y, z, [(r - e, -h / 2), (r, -h / 2 + e), (r2, h / 2 - e), (max(0, r2 - e), h / 2)], n, kind, turn)


def ball(c, x, y, z, r, n=10, sy=1., sz=1., kind='plain'):
    k = max(4, n // 2)
    lathe(c, x, y, z, [(r * sin(pi * i / k), -r * sy * cos(pi * i / k)) for i in range(k + 1)], n, kind, None, sz)


def curve(p, n=6):
    """Catmull-Rom through the points."""
    p = [np.array(q, float) for q in p]
    if len(p) < 3:
        return p
    q = [2 * p[0] - p[1], *p, 2 * p[-1] - p[-2]]
    out = []
    for a, b, c, d in zip(q, q[1:], q[2:], q[3:]):
        for i in range(n):
            t = i / n
            out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return [*out, p[-1]]


def tube(c, points, r, n=6, bend=5, kind='plain', taper=1., flat=1.):
    p = np.array(curve(points, bend) if bend else points, float)
    v, f, side = [], [], None
    for i, q in enumerate(p):
        t = p[min(i + 1, len(p) - 1)] - p[max(i - 1, 0)]
        t = t / (np.linalg.norm(t) or 1)
        if side is None:
            side = np.cross(t, (0, 0, 1) if abs(t[2]) < .9 else (0, 1, 0))
        side = side - t * side.dot(t)
        side = side / (np.linalg.norm(side) or 1)
        up = np.cross(t, side)
        k = r * (1 + (taper - 1) * i / (len(p) - 1))
        v += [q + k * (cos(tau * a / n) * side + flat * sin(tau * a / n) * up) for a in range(n)]
    for i in range(len(p) - 1):
        f += [(i * n + a, i * n + (a + 1) % n, (i + 1) * n + (a + 1) % n, (i + 1) * n + a) for a in range(n)]
    f += [tuple(reversed(range(n))), tuple((len(p) - 1) * n + a for a in range(n))]
    add(v, f, c, kind, True)


def sheet(c, fn, nu, nv, kind='plain', paint=None, both=True):
    """A cloth surface fn(u, v) with u and v from 0 to 1."""
    g = [(i / nu, j / nv) for j in range(nv + 1) for i in range(nu + 1)]
    v = [fn(*q) for q in g]
    tones = [paint(*q) for q in g] if paint else c
    f = [(j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i) for j in range(nv) for i in range(nu)]
    add(v, f, tones, kind, True)
    if both:
        # The lining sits a hair behind, so the bake does not shade a cloth with itself.
        g3 = np.array(v, float).reshape(nv + 1, nu + 1, 3)
        n = np.cross(np.gradient(g3, axis=1), np.gradient(g3, axis=0)).reshape(-1, 3)
        n /= np.maximum(np.linalg.norm(n, axis=1), 1e-9)[:, None]
        add(np.array(v, float) - .004 * n, [tuple(reversed(q)) for q in f], tones, kind, True)


def snow(x, y, z, w, d, h=.06):
    """A soft drift that hangs a little over its ledge."""
    nx, nz = max(3, int(w / .14)), 4
    lump = rng.uniform(.75, 1.2, nx + 1)

    def fn(u, v):
        a, b = 2 * u - 1, 2 * v - 1
        edge = max(0, (1 - abs(a) ** 8)) * max(0, (1 - abs(b) ** 4))
        return x + a * w / 2, y + h * edge ** .5 * lump[int(round(u * nx))] - .012 * (1 - edge), z - b * d / 2
    sheet('dfeafa', fn, nx, nz, 'snow', both=False)


def spiral(cx, cy, z, r, turns, a0, way=1, n=14):
    return [(cx + r * (1 - .86 * i / n) * cos(a0 + way * turns * tau * i / n), cy + r * (1 - .86 * i / n) * sin(a0 + way * turns * tau * i / n), z) for i in range(n + 1)]


def scroll(x, y, z, s, flip=1, c=iron, r=.009):
    """An S of wrought iron with a curl at each end."""
    a = spiral(x + flip * s * .24, y + s * .52, z, s * .25, 1.15, pi if flip > 0 else 0, -flip)
    b = spiral(x - flip * s * .24, y - s * .52, z, s * .25, 1.15, 0 if flip > 0 else pi, -flip)
    tube(c, [*reversed(a), (x, y, z), *b], r, 5, 1)


def pot(x, y, z, k=1., c=clay, plant=True, cold=True):
    lathe(c, x, y, z, [(.075 * k, 0), (.105 * k, .15 * k), (.125 * k, .15 * k), (.125 * k, .19 * k), (.105 * k, .19 * k), (.1 * k, .165 * k), (0, .165 * k)], 12)
    if plant:
        for i in range(7):
            a, s = i * 2.4, rng.uniform(.5, 1) * k
            tube('5a4a34' if cold else '3c6b3a', [(x, y + .16 * k, z), (x + .05 * s * cos(a), y + .3 * s + .1 * k, z + .05 * s * sin(a)), (x + .15 * s * cos(a), y + .42 * s + .08 * k, z + .15 * s * sin(a))], .007 * k, 4, 3, taper=.4)
            ball('c23f4a' if cold and i % 3 == 0 else leaf, x + .15 * s * cos(a), y + .42 * s + .08 * k, z + .15 * s * sin(a), .034 * k, 6, .7)
        if cold:
            snow(x, y + .165 * k, z, .19 * k, .19 * k, .035)


# --- On the walls ---------------------------------------------------------
def surround():
    W, H = .68, .78
    for s in (-1, 1):
        for i in range(6):
            long = i % 2
            box(stone, s * (W + (.10 if long else .07)), -H + .13 + i * .262, .035, .2 if long else .14, .25, .07, .012)
    n = 7
    for i in range(n):
        a = (i - (n - 1) / 2) / n
        key = i == n // 2
        box(['d8c6a4', 'c4ae8a'][i % 2], a * 1.66, H + .15 - .1 * a * a, .05 if key else .038, .222, .36 if key else .27, .1 if key else .076, .012, turn=rot('Z', -a * .5))
    box(stone, 0, -H - .1, .1, 1.72, .1, .2, .015)
    box('b9a37f', 0, -H - .19, .06, 1.6, .08, .12, .01)
    for s in (-1, 1):
        tube(stone, [(s * .58, -H - .16, .17), (s * .58, -H - .26, .14), (s * .58, -H - .36, .03)], .045, 6, 3, taper=.5)
    snow(0, H + .3, .05, 1.5, .1, .07)


def grille():
    z, H = .17, .76
    for i in range(8):
        x = -.63 + i * .18
        tube(iron, [(x, -H, z), (x, -.3, z + .05), (x, .1, z), (x, H, z)], .0085, 5, 2)
        lathe(iron, x, H, z, [(.006, 0), (.02, .02), (.013, .045), (0, .1)], 5)
    for y in (-H + .02, -.06, .3, H - .04):
        box(iron, 0, y, z + (.02 if y == -.06 else 0), 1.36, .022, .014)
    for s in (-1, 1):
        for x in (.18, .5):
            scroll(s * x, .12, z + .012, .2, s, r=.0075)
        for y in (-H + .02, H - .04):
            box(iron, s * .66, y, z / 2, .02, .02, z)
    for i in range(3):
        tube(iron, spiral(-.36 + i * .36, .52, z + .01, .11, 1., pi / 2, 1, 12), .007, 5, 0)
    ball(brass, 0, .12, z + .03, .035, 8)


def shutters():
    for s in (-1, 1):
        x = s * 1.0
        for e in (-1, 1):
            box('ffffff', x + e * .185, 0, .045, .05, 1.42, .04, .008, 'tint')
        for y in (-.69, .02, .69):
            box('f2f2f2', x, y, .045, .34, .05, .04, 0, 'tint')
        for i in range(15):
            y = -.62 + i * .088
            if abs(y - .02) > .04:
                box('d5d5d5', x, y, .045, .33, .062, .012, 0, 'tint', rot('X', .6))
        box(iron, x - s * .2, .5, .072, .14, .02, .012)
        box(iron, x - s * .2, -.5, .072, .14, .02, .012)


def balcony():
    y0, z1 = -1.0, .74
    box('c2b192', 0, y0, z1 / 2, 2.1, .11, z1, .015)
    box('a99678', 0, y0 - .085, z1 / 2 - .02, 1.98, .06, z1 - .08)
    for s in (-1, 1):
        for x in (.72,):
            tube('b7a383', [(s * x, y0 - .12, z1 - .1), (s * x, y0 - .22, z1 - .22), (s * x, y0 - .3, .2), (s * x, y0 - .55, .03)], .06, 6, 4, taper=.7)
    bar = lambda x, z, ox, oz: tube(iron, [(x, y0 + .05, z), (x + .09 * ox, y0 + .28, z + .09 * oz), (x, y0 + .58, z), (x, y0 + .88, z)], .008, 5, 3)
    z = z1 - .07
    for i in range(13):
        bar(-.96 + i * .16, z, 0, 1)
    for s in (-1, 1):
        for i in range(4):
            bar(s * .98, .1 + i * .15, s, 0)
        box(iron, s * .98, y0 + .89, z / 2, .045, .025, z + .04)
        box(iron, s * .98, y0 + .08, z / 2, .02, .018, z)
        ball(brass, s * .98, y0 + .94, z, .038, 8)
        lathe(iron, s * .98, y0 + .05, z, [(.02, 0), (.02, .84)], 6)
    box(iron, 0, y0 + .89, z, 2.0, .025, .045)
    box(iron, 0, y0 + .08, z, 1.96, .018, .02)
    box(iron, 0, y0 + .6, z, 1.96, .014, .016)
    for i in range(5):
        tube(iron, spiral(-.64 + i * .32, y0 + .74, z + .012, .068, 1., pi / 2, 1, 9), .006, 4, 0)
    snow(0, y0 + .05, z1 / 2, 1.96, z1 - .1, .05)
    snow(0, y0 + .9, z, 1.9, .06, .035)


def balcony_pots():
    for x, k in ((-.78, 1.15), (.8, 1.), (.55, .8)):
        pot(x, -.94, .5, k)
    box('7b5236', -.25, -.86, .45, .5, .22, .3, .012)
    snow(-.25, -.75, .45, .5, .3, .05)


def balcony_rug():
    """A small carpet over the rail, as if someone meant to beat the snow out of it."""
    z = .67

    def fn(u, v):
        x = -.42 + .84 * u
        s = v * 1.18
        if s < .3:
            return x, -.42 - .3 + s + .01, z - .055 - .012 * sin(9 * u)
        if s < .38:
            a = (s - .3) / .08 * pi
            return x, -.105 + .055 * sin(a), z - .05 * cos(a)
        return x, -.105 - (s - .38), z + .05 + .02 * sin(8 * u + 5 * v) * (s - .38)

    def paint(u, v):
        a, b = abs(2 * u - 1), abs(2 * v - 1)
        if a > .86 or b > .92:
            return '6a6a6a'
        if a > .74 or b > .84:
            return 'f7ead0' if int(u * 26 + v * 34) % 2 else '8c8c8c'
        d = (a / .52) ** 2 + ((v - .66) / .2) ** 2
        return '454545' if d < .25 else 'fff2d8' if d < .5 else 'a8a8a8' if d < 1 else 'e6e6e6'
    sheet('ffffff', fn, 20, 30, 'tint', paint)


def awning():
    W, n = 2.4, 12
    slope = lambda v: (.02 + .82 * v, -.4 * v - .05 * sin(pi * v))
    for i in range(n):
        x0 = -W / 2 + i * W / n
        kind, c = ('tint', 'ffffff') if i % 2 else ('plain', 'efe6d2')
        sheet(c, lambda u, v: (x0 + u * W / n, slope(v)[1] + .012 * sin(pi * u), slope(v)[0]), 2, 4, kind)
        sheet(c, lambda u, v: (x0 + u * W / n, -.4 - (.13 + .06 * sin(pi * u)) * v, .84 + .015 * sin(pi * v)), 4, 1, kind)
    for s in (-1, 1):
        tube(iron, [(s * W / 2 * .97, -.7, .02), (s * W / 2 * .97, -.42, .8)], .014, 6, 0)
        tube(iron, [(s * W / 2 * .97, -.04, .02), (s * W / 2 * .97, -.42, .82)], .012, 6, 0)
    cyl(iron, 0, -.41, .83, .015, W, 6, axis='x')
    box(walnut, 0, .02, .05, W + .06, .09, .1, .012)
    sheet('dfeafa', lambda u, v: (-W / 2 + .05 + (W - .1) * u, slope(v * .8)[1] + .055 * (1 - (2 * v - 1) ** 4) * (.8 + .3 * sin(u * 17)), slope(v * .8)[0]), 16, 5, 'snow', both=False)


def cooler():
    """The evaporative cooler every roof and window has, asleep under snow."""
    c = 'c9d0cf'
    box(c, 0, .02, .5, .86, .06, .72, .01)
    box(c, 0, .84, .5, .88, .05, .74, .012)
    for x in (-.4, .4):
        for z in (.17, .83):
            box(c, x, .43, z, .06, .78, .06)
    for i in range(11):
        y = .1 + i * .067
        box('aeb8b8', 0, y, .84, .74, .05, .012, 0, turn=rot('X', .7))
        for s in (-1, 1):
            box('aeb8b8', s * .41, y, .5, .012, .05, .6, 0, turn=rot('Z', s * .7))
    box('39444c', 0, .43, .5, .7, .7, .56)
    box(galv, 0, .5, .1, .5, .5, .2)
    box(brass, .2, .68, .86, .16, .06, .012)
    for s in (-1, 1):
        tube(iron, [(s * .36, -.02, .85), (s * .36, -.45, .03)], .018, 6, 0)
        tube(iron, [(s * .36, -.02, .03), (s * .36, -.02, .86)], .018, 6, 0)
    tube('44606e', [(.3, 0, .2), (.34, -.25, .1), (.5, -.6, .03), (.5, -1.2, .03)], .012, 5, 4)
    snow(0, .865, .5, .88, .74, .13)
    for i in range(6):
        l = rng.uniform(.06, .2)
        lathe('bcd6ee', -.36 + i * .145, -.01, .85, [(0, -l), (.012, 0)], 5)


def dish():
    cyl(galv, 0, .45, 0, .028, .9, 8)
    box('6c7880', 0, .03, 0, .34, .06, .34)
    t = rot('X', .95)
    lathe('d5dadb', 0, .98, .08, [(0, 0), (.2, .02), (.36, .065), (.47, .115), (.48, .12), (.47, .13), (.36, .08), (.2, .035), (0, .015)], 20, turn=t)
    for a in (0, 2.1, 4.2):
        tube(iron, [np.array([.42 * sin(a), .1, .42 * cos(a)]) @ t.T + (0, .98, .08), np.array([0, .52, 0]) @ t.T + (0, .98, .08)], .009, 5, 0)
    lathe('30383e', *(np.array([0, .45, 0]) @ t.T + (0, .98, .08)), [(.035, 0), (.045, .06), (.02, .13)], 8, turn=t)
    snow(0, .72, .32, .5, .16, .05)


def tank():
    lathe(galv, 0, .78, 0, [(0, -.7), (.36, -.68), (.4, -.62), (.4, -.33), (.415, -.31), (.4, -.29), (.4, .29), (.415, .31), (.4, .33), (.4, .62), (.36, .68), (0, .7)], 18, turn=rot('Z', pi / 2))
    for x in (-.45, .45):
        for z in (-.28, .28):
            tube('4a545c', [(x, 0, z * 1.15), (x, .52, z)], .022, 5, 0)
        box('4a545c', x, .45, 0, .05, .05, .7)
    tube(galv, [(.6, .5, .1), (.75, .3, .15), (.75, 0, .3)], .02, 6, 3)
    lathe(galv, .15, 1.17, 0, [(.12, 0), (.12, .05), (.03, .08)], 10)
    snow(0, 1.13, 0, 1.3, .5, .1)


def chimney():
    for i in range(9):
        k = .012 if i % 2 else 0
        box(['8f5d48', '7d4f3e', '986651'][i % 3], 0, .07 + i * .135, 0, .72 - k, .125, .5 - k, .008)
    box('5d3f35', 0, .6, 0, .68, 1.2, .46)
    box(stone, 0, 1.27, 0, .86, .08, .64, .012)
    for x in (-.18, .18):
        lathe(clay, x, 1.31, 0, [(.115, 0), (.1, .06), (.085, .3), (.105, .34), (.105, .38), (.07, .38), (.07, .2)], 12)
        for a in range(3):
            tube(iron, [(x + .08 * cos(a * 2.1), 1.66, .08 * sin(a * 2.1)), (x + .08 * cos(a * 2.1), 1.8, .08 * sin(a * 2.1))], .007, 4, 0)
        lathe('4a3a34', x, 1.79, 0, [(.15, 0), (.02, .09), (0, .09)], 10)
    snow(0, 1.31, .22, .8, .16, .05)


def meter():
    """The gas riser. In this town it is the most watched pipe of all."""
    y = 'd9a92c'
    tube(y, [(-.2, 0, .1), (-.2, .62, .1)], .026, 8, 0)
    tube(y, [(-.2, .62, .1), (-.2, .78, .1), (-.12, .82, .1), (.12, .82, .1), (.2, .86, .1), (.2, 1.05, .1)], .026, 8, 3)
    tube(y, [(.2, 1.42, .1), (.2, 2.5, .1), (.2, 2.62, .08), (.2, 2.66, -.04)], .026, 8, 2)
    for x, h in ((-.2, .2), (.2, 1.75), (.2, 2.3)):
        box(iron, x, h, .06, .09, .03, .11)
    cyl('9a3a30', -.2, .5, .1, .04, .07, 8)
    box('c43f35', -.2, .5, .155, .2, .028, .014)
    lathe('8f9aa1', 0, .82, .1, [(.02, 0), (.085, .02), (.1, .05), (.085, .08), (.03, .11), (.02, .15)], 12)
    box('b9c0c3', .2, 1.24, .14, .34, .36, .2, .03)
    box('e8ece8', .2, 1.3, .245, .22, .1, .012)
    for i in range(5):
        box('b03a34' if i > 3 else dark, .12 + i * .04, 1.3, .253, .024, .05, .006)
    lathe(brass, .2, 1.17, .243, [(.04, 0), (.045, .01), (0, .012)], 12, turn=rot('X', pi / 2))
    snow(.2, 1.42, .14, .34, .2, .05)


def door():
    """A double metal street door with a sun medallion, coloured fanlight and two steps."""
    W, H = 1.5, 2.3
    for i in range(2):
        box(['b9a684', 'c9b692'][i], 0, .06 + .1 * i, .3 - .12 * i, 2.3 - .2 * i, .12, .6 - .24 * i, .015)
    snow(-.95, .12, .42, .4, .3, .05)
    snow(.98, .12, .45, .34, .26, .04)
    b = .22
    for s in (-1, 1):
        for i in range(8):
            box(stone, s * (W / 2 + (.13 if i % 2 else .1)), b + .15 + i * .3, .05, .26 if i % 2 else .2, .29, .12, .014)
        x = s * W / 4
        box('ffffff', x, b + H * .43, .02, W / 2 - .02, H * .86, .05, .008, 'tint')
        for y, h in ((.36, .5), (1.62, .56)):
            box('c4c4c4', x, b + y, .05, .56, h, .018, .008, 'tint')
            box('ffffff', x, b + y, .062, .47, h - .1, .014, .006, 'tint')
        # A half sun on each leaf makes a whole one when the door is shut.
        for i in range(9):
            a = pi / 2 - s * pi * (i + .5) / 9
            tube(brass, [(s * .03 + .1 * cos(a), b + .98 + .1 * sin(a), .06), (s * .03 + .3 * cos(a), b + .98 + .3 * sin(a), .055)], .011, 4, 0, taper=.4)
        lathe(brass, s * .055, b + .98, .05, [(.075, 0), (.07, .015), (0, .025)], 12, turn=rot('X', pi / 2))
        tube(brass, [(s * .12 + .045 * cos(a), b + 1.24 + .055 * sin(a), .085) for a in np.linspace(pi * .75, pi * 2.25, 9)], .009, 5, 0)
        ball(brass, s * .12, b + 1.29, .07, .022, 8)
        scroll(x, b + 1.62, .078, .21, s, brass, .007)
        scroll(x, b + .36, .078, .19, -s, brass, .007)
    # Fanlight
    y0 = b + H * .86 + .04
    box('6b6b6b', 0, y0, .04, W, .06, .07, 0, 'tint')
    pane = ['c8483f', 'e0a63c', '2f8f95', '3d6fb0', '2f8f95', 'e0a63c', 'c8483f']
    for i, c in enumerate(pane):
        a0, a1 = pi * i / 7, pi * (i + 1) / 7
        q = [(.15 * cos(a0), .1 * sin(a0)), (.7 * cos(a0), .4 * sin(a0)), (.7 * cos(a1), .4 * sin(a1)), (.15 * cos(a1), .1 * sin(a1))]
        add([(p[0], y0 + .03 + p[1], .035) for p in q], [(0, 1, 2, 3)], c, 'glow')
        tube(iron, [(.15 * cos(a0), y0 + .03 + .1 * sin(a0), .05), (.7 * cos(a0), y0 + .03 + .4 * sin(a0), .05)], .011, 4, 0)
    n = 11
    for i in range(n):
        a = pi * (i + .5) / n
        box(['d8c6a4', 'c4ae8a'][i % 2], .82 * cos(a), y0 + .03 + .52 * sin(a), .055, .21, .24, .12 if i != 5 else .17, .012, turn=rot('Z', a - pi / 2))
    snow(0, y0 + .66, .06, .7, .12, .05)
    box('2b5f9a', W / 2 + .38, b + 1.75, .03, .24, .17, .02, .006)
    box(white, W / 2 + .38, b + 1.75, .042, .2, .13, .006)
    for i in range(3):
        box('2b5f9a', W / 2 + .32 + i * .06, b + 1.75, .047, .03, .07, .004)
    box('9aa3a8', W / 2 + .36, b + 1.3, .03, .13, .24, .04, .01)
    box(dark, W / 2 + .36, b + 1.36, .052, .09, .07, .004)
    for i in range(3):
        cyl(brass, W / 2 + .36, b + 1.28 - i * .035, .054, .012, .01, 6, axis='z')


def lantern():
    tube(iron, [(0, -.12, .02), (0, .1, .05), (0, .22, .2), (0, .16, .32)], .014, 6, 5)
    tube(iron, [(p[2], p[1], p[0]) for p in spiral(.12, .02, 0, .08, 1.1, pi / 2, -1, 10)], .009, 5, 0)
    box(iron, 0, 0, .012, .1, .34, .024, .008)
    lathe(iron, 0, -.02, .32, [(.01, .18), (.03, .15), (.11, .08), (.115, .065), (.07, .065)], 6)
    lathe('ffd79a', 0, -.21, .32, [(.055, 0), (.085, .27)], 6, 'glow')
    for k in range(6):
        a = tau * k / 6
        tube(iron, [(.058 * cos(a), -.21, .32 + .058 * sin(a)), (.09 * cos(a), .06, .32 + .09 * sin(a))], .007, 4, 0)
    lathe(iron, 0, -.27, .32, [(0, 0), (.03, .03), (.062, .05), (.062, .07)], 6)
    snow(0, .13, .32, .15, .15, .05)


def pipe():
    """Three metres of rainwater pipe with a hopper head, frozen at the shoe."""
    cyl(galv, 0, 1.55, .09, .05, 2.7, 9)
    for y in (.6, 1.5, 2.4):
        cyl('7d8990', 0, y, .09, .062, .06, 9)
        box(iron, 0, y, .03, .17, .03, .06)
    lathe('8a969d', 0, 2.88, .1, [(.05, 0), (.13, .14), (.14, .3), (.15, .31), (.15, .34), (.11, .34)], 4)
    tube(galv, [(0, .25, .09), (0, .16, .1), (0, .1, .2), (0, .08, .28)], .052, 9, 3)
    lathe('bcd6ee', 0, -.0, .3, [(.13, 0), (.09, .04), (.03, .1), (0, .12)], 8)


def cornice():
    """Two metres of corbelled brick under the eaves."""
    box('b09a78', 0, -.05, .1, 2, .1, .2)
    box('9c7a60', 0, -.16, .06, 2, .12, .12)
    for i in range(8):
        box(['a8876a', '97745a'][i % 2], -.875 + i * .25, -.3, .055, .12, .17, .11)
    box('b09a78', 0, -.42, .03, 2, .06, .06)


def quoin():
    """Dressed stones up a corner. The corner stands at the origin, open to +x and +z."""
    for i in range(11):
        a, b = (.48, .27) if i % 2 else (.27, .48)
        box(['d2bf9d', 'c2ad89', 'cbb795'][i % 3], .035 - a / 2, .15 + i * .3, .035 - b / 2, a, .285, b, .014)


def cornice_far():
    box('b09a78', 0, -.05, .1, 2, .1, .2)
    box('8d6d55', 0, -.25, .04, 2, .3, .08)


def shutters_far():
    for s in (-1, 1):
        box('d0d0d0', s * 1., 0, .045, .42, 1.42, .04, 0, 'tint')


def cooler_far():
    box('8d9797', 0, .42, .5, .84, .82, .7)
    box('dfeafa', 0, .87, .5, .88, .08, .74)


def laundry():
    """Washing that froze before it dried."""
    for s in (-1, 1):
        tube(iron, [(s * 1.15, 0, .02), (s * 1.15, .02, .55)], .014, 5, 0)
        tube(iron, [(s * 1.15, -.3, .02), (s * 1.15, 0, .5)], .01, 5, 0)
    line = lambda x: .02 - .06 * (1 - (x / 1.15) ** 2)
    tube('c9c3b5', [(x, line(x), .5) for x in np.linspace(-1.15, 1.15, 9)], .005, 4, 0)

    def cloth(c, x0, w, h, wave, kind='plain', stripe=None):
        sheet(c, lambda u, v: (x0 + w * u, line(x0 + w * u) - h * v, .5 + .03 * sin(wave * u + 2 * v) * (.3 + v)), 8, 6, kind, stripe)
        for e in (.12, .88):
            box('d9a052', x0 + w * e, line(x0 + w * e), .5, .02, .08, .022)
        for i in range(3):
            l = rng.uniform(.05, .13)
            lathe('bcd6ee', x0 + w * (.2 + .3 * i), line(x0) - h + .01, .5, [(0, -l), (.009, 0)], 4)
    cloth('e9ecef', -1.05, .5, .62, 7)
    for s in (0, 1):
        cloth('3f5f92', -.42 + s * .2, .19, .8, 5)
    box('38558a', -.225, line(0) - .1, .5, .39, .2, .05, .012)
    cloth('ffffff', .08, .38, .5, 6, 'tint', lambda u, v: 'ffffff' if int(v * 7) % 2 else '8a8a8a')
    for s in (-1, 1):
        box('ffffff', .27 + s * .23, line(.3) - .1, .5, .16, .14, .04, .015, 'tint', rot('Z', -s * .5))
    for i, c in enumerate(('c23f4a', 'e0a63c')):
        x = .62 + i * .22
        tube(c, [(x, line(x) - .01, .5), (x, line(x) - .2, .5), (x + .08, line(x) - .26, .5)], .035, 6, 3, flat=.5)


def bike():
    """The delivery bicycle. Runs along x and leans on the wall."""
    t = lambda x, y, z=0.: (x, y, .26 - .16 * y + z)
    for x in (-.52, .52):
        p = [t(x + .33 * cos(a), .34 + .33 * sin(a)) for a in np.linspace(0, tau, 25)]
        tube('15181d', p, .021, 6, 0)
        tube(galv, [t(x + .3 * cos(a), .34 + .3 * sin(a)) for a in np.linspace(0, tau, 21)], .008, 4, 0)
        for k in range(8):
            a = pi * k / 8
            tube(galv, [t(x + .3 * cos(a), .34 + .3 * sin(a)), t(x - .3 * cos(a), .34 - .3 * sin(a))], .0025, 3, 0)
        cyl(galv, *t(x, .34), .026, .1, 8, axis='z')
        tube('2f6b62', [t(x + .37 * cos(a), .34 + .37 * sin(a)) for a in np.linspace(.3, 2.9, 11)], .024, 5, 0, flat=.4)
    f = '2f6b62'
    for a, b in (((-.52, .34), (-.05, .32)), ((-.52, .34), (-.2, .78)), ((-.05, .32), (-.22, .86)), ((-.05, .32), (.34, .78)), ((-.2, .78), (.34, .84)), ((.31, .95), (.52, .34))):
        tube(f, [t(*a), t(*b)], .016, 7, 0)
    tube(galv, [t(.31, .95), t(.33, 1.02), t(.25, 1.05, .05), t(.13, 1.03, .24)], .012, 6, 4)
    tube(galv, [t(.33, 1.02), t(.25, 1.05, -.03), t(.13, 1.03, -.1)], .012, 6, 4)
    tube(dark, [t(.2, 1.045, .15), t(.12, 1.03, .25)], .018, 6, 0)
    box('3a2418', *t(-.25, .9), .28, .06, .15, .025)
    cyl(galv, *t(-.05, .32, .03), .09, .012, 14, axis='z')
    tube(galv, [t(-.05, .32, .05), t(.08, .22, .05)], .01, 5, 0)
    box(dark, *t(.1, .2, .1), .09, .02, .07)
    box('8a6238', *t(-.55, .8), .4, .03, .26)
    for z in (-.12, .12):
        box('8a6238', *t(-.55, .9, z), .4, .16, .015)
    for s in (-1, 1):
        box('8a6238', *t(-.55 + s * .19, .9), .015, .16, .24)
    for i in range(3):
        ball('e08a2c', *t(-.66 + i * .1, .87, .02 * (i % 2)), .05, 8)
    x, y, z = t(-.25, .93)
    snow(x, y, z, .24, .12, .04)


def pots():
    pot(0, 0, .22, 2., turquoise)
    pot(.34, 0, .3, 1.3)
    pot(-.3, 0, .32, 1.1, '7a6a5a')


def shovel():
    tube('9a6b3d', [(0, .3, .3), (0, 1.3, .06)], .016, 7, 0)
    box('c2413a', 0, .22, .315, .36, .34, .02, .01, turn=rot('X', -.24))
    box('9a6b3d', 0, 1.31, .055, .15, .03, .03, .008)
    tube('b8935a', [(.3, .42, .22), (.34, 1.35, .05)], .013, 7, 0)
    lathe('c9a052', .3, .04, .29, [(.09, 0), (.1, .03), (.045, .33), (.02, .4)], 10, turn=rot('X', -.15), squash=.45)
    for y in (.3, .36):
        cyl(red, .3, y, .24, .04, .018, 8)
    snow(.05, 0, .36, .7, .3, .09)


def fusebox():
    box('8b969b', 0, 0, .09, .36, .5, .18, .015)
    box('9ca7ab', 0, 0, .185, .31, .45, .016, .008)
    box('d8b13a', 0, .1, .197, .13, .11, .004)
    for a, b in (((.01, .14), (-.02, .1)), ((-.02, .1), (.02, .1)), ((.02, .1), (-.01, .06))):
        tube(dark, [(*a, .202), (*b, .202)], .005, 4, 0)
    tube('6f7a80', [(-.1, .25, .06), (-.1, 1.3, .06)], .018, 6, 0)
    tube('6f7a80', [(.08, .25, .06), (.08, .7, .06), (.12, .8, .05), (.4, .86, .04)], .014, 6, 2)
    tube(dark, [(0, -.25, .06), (.02, -.6, .05), (-.05, -1., .04), (-.02, -1.5, .03)], .012, 5, 3)
    snow(0, .25, .09, .36, .18, .06)


def cut_sharp(m, angle=.6):
    """Give both sides of a sharp edge a normal of their own."""
    m.normal_update()
    bmesh.ops.split_edges(m, edges=[e for e in m.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > angle])
    m.verts.index_update()
    return m


class Body:
    """A car body lofted through cross sections, with the wheel arches cut out.

    Each key holds x, half width, bottom and top. The nose points to +x."""
    side = ((.0, 0.), (.8, 0.), (.93, .035), (.975, .14), (1., .42), (.998, .62), (.975, .8), (.955, .9), (.9, .965), (.78, .99), (.45, 1.012), (0., 1.02))

    def __init__(self, keys, wheels, r, front='ffffff'):
        self.keys = np.array(keys, float)
        xs = []
        for a, b in zip(self.keys[:-1, 0], self.keys[1:, 0]):
            k = max(1, int((b - a) / .16))
            xs += [a + (b - a) * i / k for i in range(k)]
        xs.append(self.keys[-1, 0])
        half = np.array(self.side)
        ring = np.vstack((half, (half * (-1, 1))[-2:0:-1]))
        v = []
        for x in xs:
            w, b, t = self.at(x)
            v += [(x, b + q * (t - b), p * w) for p, q in ring]
        n, m = len(ring), len(xs)
        f = [(i * n + k, (i + 1) * n + k, (i + 1) * n + (k + 1) % n, i * n + (k + 1) % n) for i in range(m - 1) for k in range(n)]
        f += [tuple(range(n)), tuple((m - 1) * n + k for k in reversed(range(n)))]
        body = self.mesh(v, f)
        for x in wheels:
            for s in (-1, 1):
                k = 26
                c = [(x + r * cos(tau * i / k), .29 + r * sin(tau * i / k), z) for z in (s * .52, s * 1.2) for i in range(k)]
                g = [(i, i + k, (i + 1) % k + k, (i + 1) % k) for i in range(k)] + [tuple(reversed(range(k))), tuple(range(k, 2 * k))]
                tool = self.mesh(c, g)
                mod = body.modifiers.new('arch', 'BOOLEAN')
                mod.object, mod.operation, mod.solver = tool, 'DIFFERENCE', 'EXACT'
        done = body.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
        m = bmesh.new()
        m.from_mesh(done)
        for name in [o.name for o in bpy.data.objects if o.name.startswith('temp')]:
            bpy.data.objects.remove(bpy.data.objects[name])
        cut_sharp(m)
        inside = []
        paint = []
        for q in m.faces:
            c = q.calc_center_median()
            hole = any(hypot(c.x - x, c.y - .29) < r * .99 + .012 and abs(c.z) < .95 * self.at(c.x)[0] for x in wheels) or c.y < self.at(c.x)[1] + .012
            (inside if hole else paint).append(tuple(p.index for p in q.verts))
        pos = [p.co[:] for p in m.verts]
        add(pos, paint, 'ffffff', 'tint', True, shade=.8)
        add(pos, inside, '0a0b0e', 'plain', False)
        m.free()
        for x in wheels:
            for s in (-1, 1):
                # A pressed lip follows the arch.
                pts = [(x + (r + .008) * cos(a), .29 + (r + .008) * sin(a)) for a in np.linspace(-.1, pi + .1, 15)]
                tube('ffffff', [(p, q, s * (self.z(p, q) + .002)) for p, q in pts], .012, 5, 0, 'tint')

    def mesh(self, v, f):
        me = bpy.data.meshes.new('temp')
        me.from_pydata(v, [], f)
        me.validate()
        o = bpy.data.objects.new('temp', me)
        scene.collection.objects.link(o)
        m = bmesh.new()
        m.from_mesh(me)
        bmesh.ops.recalc_face_normals(m, faces=m.faces)
        m.to_mesh(me)
        m.free()
        return o

    def at(self, x):
        return [float(np.interp(x, self.keys[:, 0], self.keys[:, i])) for i in (1, 2, 3)]

    def z(self, x, y):
        w, b, t = self.at(x)
        half = np.array(self.side)[2:9]
        return w * float(np.interp((y - b) / (t - b), half[:, 1], half[:, 0]))

    def line(self, pts, r=.0065, c='08090c', both=True, n=5, out=0.):
        """A panel gap or a strip of trim along the flank."""
        dense = []
        for (a, b), (d, e) in zip(pts, pts[1:]):
            k = max(1, int(hypot(d - a, e - b) / .14))
            dense += [(a + (d - a) * i / k, b + (e - b) * i / k) for i in range(k)]
        dense.append(pts[-1])
        for s in (-1, 1) if both else (1,):
            tube(c, [(x, y, s * (self.z(x, y) + out)) for x, y in dense], r, n, 0)


class Cabin:
    """The glasshouse: a tapered shell with real panes set into rubber."""
    def __init__(self, base, roof, y0, y1, zb, zt, crown=.045):
        self.a, self.b, self.y0, self.y1, self.zb, self.zt = base, roof, y0, y1, zb, zt
        rows = []
        for t in (0, .25, .5, .75, 1):
            rows.append(self.ring(t, y0 + (y1 - y0) * t, 1))
        for g, h in ((.965, .45), (.9, .75), (.7, .93), (.35, 1), (.02, 1.02)):
            rows.append(self.ring(1, y1 + crown * h, g))
        n = len(rows[0])
        v = [p for r in rows for p in r]
        f = [(i * n + k, (i + 1) * n + k, (i + 1) * n + (k + 1) % n, i * n + (k + 1) % n) for i in range(len(rows) - 1) for k in range(n)]
        add(v, f, 'ffffff', 'tint', True, shade=.86)

    def ring(self, t, y, grow):
        x0, x1 = (self.a[i] + (self.b[i] - self.a[i]) * t for i in (0, 1))
        z = self.zb + (self.zt - self.zb) * t
        r, out = .07 + .05 * t, []
        mid = (x0 + x1) / 2
        for cx, cz, a0 in ((x1 - r, z - r, 0), (x0 + r, z - r, pi / 2), (x0 + r, -z + r, pi), (x1 - r, -z + r, 1.5 * pi)):
            for i in range(5):
                a = a0 + pi / 2 * i / 4
                out.append((mid + (cx + r * cos(a) - mid) * grow, y, (cz + r * sin(a)) * grow))
        return out

    def pane(self, face, corners, round_=.05, trim=True, tone=('49708f', '101c2a')):
        """Corners as (x or z, y), seen from outside. Faces: side, front, back."""
        c = [np.array(q, float) for q in corners]
        line = []
        for i, q in enumerate(c):
            a, b = c[i - 1], c[(i + 1) % len(c)]
            k = min(round_, .45 * np.linalg.norm(a - q), .45 * np.linalg.norm(b - q))
            p0, p1 = q + (a - q) / np.linalg.norm(a - q) * k, q + (b - q) / np.linalg.norm(b - q) * k
            line += [(1 - t) ** 2 * p0 + 2 * t * (1 - t) * q + t * t * p1 for t in (0, .25, .5, .75, 1)]
        for s in (-1, 1) if face == 'side' else (1,):
            def put(q, out=.004):
                t = (q[1] - self.y0) / (self.y1 - self.y0)
                if face == 'side':
                    return (q[0], q[1], s * (self.zb + (self.zt - self.zb) * t + out))
                i = 1 if face == 'front' else 0
                x = self.a[i] + (self.b[i] - self.a[i]) * t
                return (x + (out if i else -out), q[1], q[0])
            mid = np.mean(line, 0)
            pts = [put(mid)] + [put(q) for q in line]
            n = len(line)
            f = [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)]
            p = np.array(pts)
            nrm = np.cross(p[1] - p[0], p[1 + n // 4] - p[0])
            want = (0, 0, s) if face == 'side' else (1, 0, 0) if face == 'front' else (-1, 0, 0)
            if np.dot(nrm, want) < 0:
                f = [tuple(reversed(q)) for q in f]
            lo, hi = min(q[1] for q in line), max(q[1] for q in line)
            blend = lambda y: tuple(int(int(tone[1][i:i + 2], 16) + (int(tone[0][i:i + 2], 16) - int(tone[1][i:i + 2], 16)) * (y - lo) / (hi - lo)) for i in (0, 2, 4))
            add(pts, f, ['%02x%02x%02x' % blend(q[1]) for q in pts], 'glass', False, shade=.9)
            loop = [put(q, .004) for q in line]
            tube('0b0c10', [*loop, loop[0]], .012, 5, 0)
            if trim:
                loop = [put(mid + (q - mid) * (1 + .02 / max(.1, np.linalg.norm(q - mid))), .008) for q in line]
                tube(galv, [*loop, loop[0]], .0065, 4, 0)


def wheel(x, z, s, r=.29, hub='chrome'):
    """A radial tyre on a pressed steel rim."""
    turn = rot('X', s * pi / 2)
    y = r
    lathe('17181c', x, y, z, [(r * .64, -.085), (r * .9, -.09), (r * .985, -.066), (r, -.035), (r, .035), (r * .985, .066), (r * .93, .086), (r * .8, .093), (r * .66, .084), (r * .6, .03), (0, .03)], 22, turn=turn)
    lathe('9aa5ad' if hub == 'chrome' else 'c4c9cc', x, y, z, [(r * .66, .082), (r * .63, .09), (r * .59, .06), (r * .4, .052), (r * .34, .074), (r * .14, .078), (r * .1, .092), (0, .096)], 18, 'metal', turn=turn)
    for i in range(8):
        a = tau * i / 8
        cyl('0a0b0e', x + r * .5 * cos(a), y + r * .5 * sin(a), z + s * .054, r * .062, .012, 7, axis='z')


def lamp_round(x, y, z, r):
    turn = rot('Z', -pi / 2)
    lathe(galv, x, y, z, [(r + .02, -.02), (r + .022, .018), (r + .006, .03), (r, .016)], 16, turn=turn)
    lathe(['cfd6d6', 'f6f1dd', 'fffbea', 'ffffff'], x, y, z, [(r, .014), (r * .8, .03), (r * .4, .041), (0, .045)], 16, 'glass', turn=turn)


def bumper(x, w, y, wrap, r=.05, over=(.42,)):
    d = 1 if x > 0 else -1
    tube(galv, [(x - d * wrap, y, -w - .01), (x - d * .1, y, -w - .005), (x + d * .015, y, -w * .86), (x + d * .04, y, 0), (x + d * .015, y, w * .86), (x - d * .1, y, w + .005), (x - d * wrap, y, w + .01)], r, 8, 4)
    for z in over:
        for s in (-1, 1):
            box('15171c', x + d * .06, y, s * z, .06, .19, .055, .02)


def plate(x, y, z=0., w=.44):
    d = 1 if x > 0 else -1
    box('1a1c20', x, y, z, .012, .125, w + .02, .004)
    box('f4f4ee', x + d * .006, y, z, .012, .108, w)
    box('2b5f9a', x + d * .008, y, z + d * -w * .43, .012, .108, .05)
    for i in range(6):
        box('15171c', x + d * .0085, y, z + (-.13 + i * .062) * 1., .012, .055, .026 if i != 2 else .04)


def mirror(x, y, z, s):
    tube(galv, [(x, y, s * z), (x + .02, y + .05, s * (z + .07)), (x + .02, y + .09, s * (z + .1))], .009, 5, 2)
    box(galv, x + .02, y + .11, s * (z + .115), .045, .1, .15, .02)
    box('9db6c8', x - .005, y + .11, s * (z + .115), .01, .08, .126, .004, 'glass')


def handle(b, x, y):
    for s in (-1, 1):
        z = b.z(x, y)
        box('15171c', x, y, s * (z + .002), .15, .05, .012, .004)
        box(galv, x, y + .004, s * (z + .022), .13, .022, .016, .006)


def paykan():
    """The car every street of the time had, under a week of snow."""
    b = Body(((-2.0, .7, .42, .8), (-1.985, .755, .37, .86), (-1.93, .785, .33, .885), (-1.4, .815, .27, .905), (-.6, .83, .25, .925), (.4, .83, .25, .925), (.95, .82, .26, .915), (1.5, .8, .29, .885), (1.9, .775, .34, .85), (1.965, .75, .37, .83), (1.985, .7, .42, .785)), (-1.2, 1.22), .345)
    c = Cabin((-1.42, .9), (-1.0, .3), .915, 1.35, .775, .635)
    c.pane('front', [(-.64, .955), (.64, .955), (.545, 1.32), (-.545, 1.32)], .07)
    c.pane('back', [(.62, .96), (-.62, .96), (-.535, 1.315), (.535, 1.315)], .08)
    c.pane('side', [(-.2, .955), (.66, .955), (.2, 1.315), (-.2, 1.315)], .035)
    c.pane('side', [(-1.02, .955), (-.29, .955), (-.29, 1.315), (-.88, 1.315)], .04)
    c.pane('side', [(-1.27, .955), (-1.1, .955), (-.975, 1.27), (-1.0, 1.27)], .03)
    b.line([(.74, .89), (.72, .33), (-.24, .31), (-.245, .895)])
    b.line([(-.245, .4), (-.98, .4), (-1.02, .62), (-1.02, .895)])
    b.line([(-1.95, .63), (1.92, .63)], .011, galv, out=.005)
    b.line([(-.8, .3), (.82, .3)], .012, galv, out=.002)
    handle(b, -.12, .76)
    handle(b, -.86, .76)
    # Bonnet and boot lids with their gaps.
    for x0, x1, w in ((.98, 1.93, .7), (-1.95, -1.46, .68)):
        y = lambda x: b.at(x)[2]
        t = lambda x: b.at(x)[1] + (b.at(x)[2] - b.at(x)[1]) * .994
        for s in (-1, 1):
            tube('08090c', [(x, t(x) + .001, s * w * .97) for x in np.linspace(x0, x1, 6)], .006, 4, 0)
        a = x0 if x0 > 0 else x1
        tube('08090c', [(a, y(a) + .008 - .012 * (z / w) ** 2, z) for z in np.linspace(-w, w, 7)], .006, 4, 0)
    tube('ffffff', [(1.0, .925, 0), (1.5, .902, 0), (1.93, .86, 0)], .014, 5, 0, 'tint')
    # The grille runs between twin lamps.
    box('0c0d11', 1.975, .625, 0, .04, .22, 1.44, .02)
    for i in range(7):
        box(galv, 1.998, .54 + i * .029, 0, .012, .009, .78)
    for z in (-.2, .2):
        box(galv, 2.0, .625, z, .012, .2, .012)
    tube(galv, [(1.995, .73, -.72), (1.995, .73, .72), (1.995, .52, .72), (1.995, .52, -.72), (1.995, .73, -.72)], .012, 5, 0)
    for s in (-1, 1):
        lamp_round(1.985, .625, s * .485, .078)
        lamp_round(1.985, .625, s * .645, .078)
        box('d9822b', 1.98, .465, s * .6, .03, .05, .17, .012, 'glass')
        box('9e241f', -1.985, .68, s * .61, .05, .15, .19, .016, 'glass')
        box('d9822b', -1.985, .68, s * .46, .05, .15, .09, .014, 'glass')
        box('e9e6da', -1.985, .68, s * .385, .05, .15, .05, .012, 'glass')
        tube(galv, [(-2.013, .765, s * .355), (-2.013, .765, s * .715), (-2.013, .595, s * .715), (-2.013, .595, s * .355), (-2.013, .765, s * .355)], .007, 4, 0)
        mirror(.72, .92, .78, s)
        for x in (-1.2, 1.22):
            wheel(x, s * .69, s)
    bumper(1.98, .77, .43, .3)
    bumper(-1.98, .77, .43, .3)
    plate(2.05, .43)
    plate(-2.05, .43)
    cyl(galv, -1.98, .3, .5, .025, .16, 8, axis='x')
    for z in (-.34, .16):
        tube('15171c', [(.95, .935, z), (.86, .965, z + .02), (.66, 1.12, z + .3)], .007, 4, 0)
    tube(galv, [(1.02, .9, .66), (1.12, 1.62, .72)], .004, 4, 0)
    snow(-.35, 1.402, 0, 1.3, 1.16, .12)
    snow(1.46, .885, .0, .84, 1.36, .07)
    snow(-1.7, .9, 0, .46, 1.36, .1)
    snow(.95, .925, 0, .16, 1.24, .035)
    snow(2.02, .478, 0, .07, 1.3, .025)


def pride():
    """The small hatchback that fills the other half of every kerb."""
    b = Body(((-1.72, .7, .4, .82), (-1.7, .76, .34, .87), (-1.62, .79, .3, .9), (-1.1, .815, .24, .915), (.3, .815, .23, .91), (.85, .805, .24, .89), (1.35, .78, .28, .83), (1.68, .74, .32, .755), (1.76, .69, .36, .72), (1.785, .62, .42, .67)), (-1.08, 1.12), .325)
    c = Cabin((-1.66, 1.02), (-1.28, .22), .9, 1.37, .77, .61, .05)
    c.pane('front', [(-.66, .93), (.66, .93), (.525, 1.34), (-.525, 1.34)], .08, False)
    c.pane('back', [(.62, .95), (-.62, .95), (-.515, 1.335), (.515, 1.335)], .08, False)
    c.pane('side', [(-.25, .94), (.72, .94), (.17, 1.335), (-.25, 1.335)], .05, False)
    c.pane('side', [(-1.0, .94), (-.33, .94), (-.33, 1.335), (-1.0, 1.335)], .04, False)
    c.pane('side', [(-1.47, .95), (-1.08, .94), (-1.08, 1.33), (-1.18, 1.33)], .04, False)
    b.line([(.8, .875), (.77, .32), (-.28, .28), (-.29, .885)])
    b.line([(-.29, .36), (-.82, .37), (-1.03, .64), (-1.04, .885)])
    b.line([(-1.68, .56), (1.7, .53)], .022, '1a1c21', out=.004)
    handle(b, -.16, .74)
    handle(b, -.92, .74)
    for s in (-1, 1):
        t = lambda x: b.at(x)[1] + (b.at(x)[2] - b.at(x)[1]) * .994
        tube('08090c', [(x, t(x) + .001, s * .92 * b.at(x)[0] * .88) for x in np.linspace(1.04, 1.7, 6)], .006, 4, 0)
        box('e8ecea', 1.735, .63, s * .5, .1, .13, .25, .03, 'glass')
        box('d9822b', 1.7, .63, s * .665, .1, .12, .09, .025, 'glass')
        box('9e241f', -1.695, .74, s * .63, .07, .2, .2, .025, 'glass')
        box('d9822b', -1.7, .67, s * .63, .072, .055, .2, .014, 'glass')
        mirror(.78, .885, .79, s)
        for x in (-1.08, 1.12):
            wheel(x, s * .69, s, .275, 'plain')
    tube('08090c', [(1.04, .892, z) for z in np.linspace(-.66, .66, 5)], .006, 4, 0)
    box('0e1014', 1.755, .635, 0, .06, .1, .72, .02)
    for y in (.615, .655):
        box(galv, 1.79, y, 0, .012, .009, .68)
    for x, d in ((1.72, 1), (-1.68, -1)):
        tube('22252b', [(x - d * .32, .42, -.8), (x - d * .06, .42, -.79), (x + d * .07, .42, -.6), (x + d * .1, .42, 0), (x + d * .07, .42, .6), (x - d * .06, .42, .79), (x - d * .32, .42, .8)], .085, 8, 4)
    plate(1.91, .42)
    plate(-1.8, .67, 0, .4)
    for z in (-.34, .16):
        tube('15171c', [(1.05, .91, z), (.96, .945, z + .02), (.72, 1.1, z + .3)], .007, 4, 0)
    snow(-.53, 1.424, 0, 1.46, 1.12, .12)
    snow(1.36, .84, 0, .62, 1.24, .06)
    snow(1.05, .9, 0, .14, 1.24, .03)
    snow(-1.76, .5, 0, .09, 1.2, .03)


def pickup():
    """The blue Nissan. It carries half the country, winter or not."""
    b = Body(((-.02, .8, .36, .93), (0., .815, .34, .96), (.6, .82, .33, .97), (1.1, .815, .34, .955), (1.7, .79, .38, .9), (1.94, .765, .42, .86), (1.985, .72, .46, .82)), (1.24,), .375)
    c = Cabin((.02, 1.1), (.12, .66), .955, 1.56, .775, .65)
    c.pane('front', [(-.66, 1.0), (.66, 1.0), (.56, 1.52), (-.56, 1.52)], .07)
    c.pane('back', [(.5, 1.12), (-.5, 1.12), (-.46, 1.48), (.46, 1.48)], .05)
    c.pane('side', [(.14, 1.0), (.94, 1.0), (.6, 1.51), (.17, 1.51)], .05)
    b.line([(.93, .93), (.86, .42), (.08, .42), (.07, .94)])
    b.line([(.02, .66), (1.9, .66)], .01, galv, out=.004)
    handle(b, .2, .8)
    # Frame, floor and the slatted sides of the bed.
    box('15171c', -1.0, .5, 0, 2.1, .16, .74, .02)
    box('ffffff', -1.02, .7, 0, 1.98, .09, 1.64, .015, 'tint')
    for s in (-1, 1):
        for x in np.linspace(-1.96, -.08, 6):
            box('ffffff', x, .98, s * .8, .06, .62, .05, .01, 'tint')
        for i, y in enumerate((.82, 1.0, 1.18)):
            box('ffffff', -1.02, y, s * .775, 1.94, .125, .025, .006, 'tint')
        tube('ffffff', [(-2.0, 1.3, s * .8), (-.04, 1.3, s * .8)], .026, 6, 0, 'tint')
        box('0f1013', -1.72, .42, s * .72, .02, .34, .26, .004)
        box('9e241f', -2.03, .6, s * .66, .04, .1, .24, .012, 'glass')
        lamp_round(1.98, .66, s * .56, .1)
        box('d9822b', 1.965, .66, s * .725, .05, .09, .07, .014, 'glass')
        wheel(1.24, s * .7, s, .32)
        wheel(-1.2, s * .7, s, .32)
        tube(galv, [(.98, .98, s * .79), (1.0, 1.05, s * .98), (1.0, 1.3, s * .98)], .012, 5, 0)
        box(galv, .99, 1.25, s * .98, .04, .28, .17, .02)
        box('9db6c8', .965, 1.25, s * .98, .012, .25, .145, .004, 'glass')
    for x in (-2.0, -.05):
        for y in (.82, 1.0, 1.18):
            box('ffffff', x, y, 0, .025, .125, 1.56, .006, 'tint')
        tube('ffffff', [(x, 1.3, -.8), (x, 1.3, .8)], .026, 6, 0, 'tint')
    box('0c0d11', 1.98, .66, 0, .04, .2, 1.44, .02)
    for i in range(6):
        box(galv, 2.003, .59 + i * .029, 0, .012, .01, .86)
    box('e9e6da', 2.012, .66, 0, .01, .06, .26, .004, 'gloss')
    bumper(1.98, .78, .46, .26, .06, (.5,))
    box('15171c', -2.04, .42, 0, .07, .1, 1.5, .01)
    plate(2.06, .46)
    plate(-2.09, .42)
    # A load for the bazaar, roped down before the snow came.
    for x, z, w, h, d, c_ in ((-1.62, -.32, .56, .42, .72, 'b98a55'), (-1.6, .42, .5, .32, .56, 'a87643'), (-.95, .3, .56, .5, .8, 'b98a55'), (-.9, -.45, .6, .36, .52, 'a87643'), (-.4, 0, .4, .3, 1.1, 'c29a66')):
        for i in range(3):
            box(c_, x, .75 + h * (i + .5) / 3, z, w, h / 3 - .025, d, .006)
        for q in (-1, 1):
            box('8d6235', x + q * w * .38, .75 + h / 2, z, .045, h, d + .02)
        snow(x, .74 + h, z, w + .04, d + .04, .09)
    for x in (-1.5, -.75):
        tube('d8c8a0', [(x, 1.3, -.82), (x + .1, 1.34, -.3), (x + .06, 1.36, .3), (x, 1.3, .82)], .011, 5, 3)
    snow(.39, 1.612, 0, .5, 1.2, .11)
    snow(1.5, .93, 0, .7, 1.36, .09)
    snow(1.14, .96, 0, .14, 1.3, .03)


# --- In the rooms ---------------------------------------------------------
def samovar():
    lathe('d9b25c', 0, 0, 0, [(.2, 0), (.21, .01), (.2, .02), (0, .02)], 20)
    lathe(brass, 0, .02, 0, [(.1, 0), (.105, .02), (.06, .04), (.05, .07), (.09, .1), (.145, .17), (.155, .26), (.13, .33), (.125, .345), (.14, .36), (.12, .375), (.06, .4), (.055, .44), (.075, .455), (.05, .46)], 20)
    lathe('e2be6a', 0, .22, 0, [(.156, 0), (.161, .012), (.156, .024)], 20)
    for s in (-1, 1):
        tube(brass, [(s * .14, .3, 0), (s * .22, .33, 0), (s * .225, .22, 0), (s * .148, .2, 0)], .012, 6, 5)
        cyl(walnut, s * .226, .275, 0, .02, .07, 8)
    tube(brass, [(0, .13, .12), (0, .13, .2), (0, .1, .22)], .013, 7, 3)
    box(brass, 0, .165, .185, .055, .012, .02, .004)
    # The pot that has been steeping since morning.
    lathe(white, 0, .48, 0, [(.045, 0), (.075, .03), (.08, .065), (.05, .1), (.03, .105), (.03, .115), (.01, .13), (.014, .14), (0, .15)], 14)
    tube(white, [(.07, .53, 0), (.115, .56, 0), (.13, .6, 0)], .014, 6, 4, taper=.6)
    tube(white, [(-.07, .57, 0), (-.13, .575, 0), (-.12, .515, 0), (-.07, .505, 0)], .009, 6, 4)
    for a in range(5):
        ball('b8434a', .079 * cos(a * tau / 5 + .3), .54, .079 * sin(a * tau / 5 + .3), .012, 6, 1, 1)


def glasses():
    lathe('c9ced1', 0, 0, 0, [(.17, 0), (.18, .012), (.165, .01), (0, .008)], 18)
    for x, z in ((-.08, .02), (.05, .07), (.06, -.07)):
        lathe(white, x, .01, z, [(.03, 0), (.05, .01), (.048, .012), (0, .008)], 12)
        lathe(['c98a4a', 'a8481c', 'a8481c', 'd8c6b0', 'd8c6b0'], x, .02, z, [(.018, 0), (.024, .01), (.02, .05), (.028, .08), (.024, .08)], 10)
    lathe('4a86b0', -.04, .01, -.09, [(.03, 0), (.045, .03), (.04, .05), (.035, .05), (0, .035)], 10)
    for i in range(4):
        box('fbfaf4', -.045 + .02 * (i % 2), .055 + .012 * (i // 2), -.095 + .02 * (i // 2), .02, .016, .02)


def radiator():
    n = 11
    for i in range(n):
        x = -.5 + i * .1
        for z in (.075, .165):
            lathe('e4dfd2', x, .1, z, [(.02, 0), (.042, .03), (.03, .07), (.03, .45), (.042, .49), (.02, .52)], 8)
        for y in (.13, .59):
            box('ddd7c8', x, y, .12, .07, .055, .12, .02)
    for y in (.13, .59):
        cyl('d3cdbd', 0, y, .12, .024, 1.1, 8, axis='x')
    for x in (-.5, .5):
        for z in (.075, .165):
            box('d3cdbd', x, .05, z, .04, .1, .04)
    tube('c9c1ae', [(.55, .13, .12), (.64, .13, .12), (.66, .08, .12), (.66, 0, .12)], .016, 7, 2)
    cyl(red, .62, .13, .17, .03, .025, 8, axis='z')


def tv():
    box(wood, 0, .28, 0, .7, .5, .42, .02, 'wood')
    box('c9b08a', 0, .28, .212, .66, .45, .012, .005)
    sheet('6f97a8', lambda u, v: (-.29 + .42 * u, .1 + .36 * v, .222 + .03 * (1 - (2 * u - 1) ** 2) * (1 - (2 * v - 1) ** 2)), 8, 6, 'glow', lambda u, v: ['7fa6b4', '5d8496', '6f97a8'][int(v * 13) % 3], False)
    for a, b, w, h in ((-.08, .47, .46, .025), (-.08, .09, .46, .025), (-.3, .28, .025, .4), (.14, .28, .025, .4)):
        box(dark, a, b, .23, w, h, .03, .006)
    for y in (.42, .32):
        cyl(dark, .245, y, .23, .036, .03, 12, axis='z')
        box(brass, .245, y, .248, .008, .05, .006)
    for i in range(6):
        box('5a4630', .245, .24 - i * .022, .222, .11, .008, .008)
    for s in (-1, 1):
        tube(galv, [(s * .01, .57, -.05), (s * .26, .98, -.1)], .004, 4, 0)
        box(walnut, s * .28, .02, 0, .06, .05, .3)
    ball(dark, 0, .56, -.05, .045, 10, .7)
    sheet(white, lambda u, v: (-.24 + .48 * u, .534 - (.09 * max(0, v - .72) / .28), -.12 + .33 * min(1, v / .72) + (.012 if v > .75 else 0)), 12, 6, paint=lambda u, v: 'd9cbb0' if (int(u * 12) + int(v * 6)) % 2 else 'faf6ea')


def chandelier():
    lathe(brass, 0, -.03, 0, [(.09, .03), (.08, .01), (.02, 0)], 14)
    for i in range(5):
        box(brass, 0, -.055 - i * .045, 0, .008 if i % 2 else .022, .05, .022 if i % 2 else .008)
    lathe(brass, 0, -.62, 0, [(0, 0), (.02, .02), (.045, .05), (.025, .09), (.07, .15), (.03, .22), (.025, .3), (.045, .33), (.01, .36)], 14)
    n = 6
    for k in range(n):
        a = tau * k / n
        p = lambda r, y: (r * cos(a), y, r * sin(a))
        tube(brass, [p(.05, -.46), p(.17, -.56), p(.3, -.53), p(.35, -.44)], .011, 6, 4)
        lathe(brass, *p(.35, -.44), [(.012, 0), (.045, .015), (.05, .025), (.015, .025)], 10)
        lathe(white, *p(.35, -.415), [(.014, 0), (.014, .08), (0, .08)], 8)
        lathe('ffe7b0', *p(.35, -.335), [(.006, 0), (.019, .022), (.012, .05), (0, .078)], 8, 'glow')
        b = tau * (k + 1) / n
        tube('dfe9ee', [p(.35, -.44), ((.24 * cos((a + b) / 2)), -.51, .24 * sin((a + b) / 2)), (.35 * cos(b), -.44, .35 * sin(b))], .007, 4, 3)
        for r, y, s in ((.35, -.49, .02), (.18, -.6, .017)):
            lathe('e6f2f7', *p(r, y), [(0, -s * 2), (s, 0), (0, s)], 5)
    lathe('e6f2f7', 0, -.66, 0, [(0, -.05), (.03, 0), (0, .04)], 6)


def poshti():
    """The carpet cushion every sitting room leans on."""
    W, H = .78, .54

    def fn(u, v):
        a, b = 2 * u - 1, 2 * v - 1
        k = max(0, 1 - abs(a) ** 4) ** .5 * max(0, 1 - abs(b) ** 4) ** .5
        y = H / 2 * (1 + b * .97)
        return a * W / 2, y, .09 + .11 * k + .1 * (1 - y / H)

    def paint(u, v):
        a, b = abs(2 * u - 1), abs(2 * v - 1)
        if a > .9 or b > .86:
            return '5c5c5c'
        if a > .78 or b > .68:
            return 'fff0d0' if int(u * 30) % 2 ^ int(v * 20) % 2 else '7a7a7a'
        d = a / .62 + b / .56
        return 'ffe9c0' if d < .22 else '555555' if d < .5 else 'fff4dc' if d < .62 else 'c9c9c9' if d < 1 else 'ffffff'
    sheet('ffffff', fn, 30, 20, 'tint', paint, False)
    box('8a8a8a', 0, H / 2, .06, W - .02, H - .04, .1, .03, 'tint')


def plates():
    """A shelf of enamelled plates and two jugs."""
    for y in (0, .42):
        box(wood, 0, y, .09, 1.1, .03, .18, .006, 'wood')
        box(wood, 0, y + .07, .165, 1.06, .014, .014, 0, 'wood')
    for s in (-1, 1):
        box(wood, s * .54, .24, .09, .03, .62, .18, .006, 'wood')
    pal = (('2f8f95', white, '2b5f9a'), ('b8434a', cream, 'c08a3e'), ('2b5f9a', white, '2f8f95'))
    for k, x in enumerate((-.34, 0, .34)):
        a, b, c = pal[k]
        lathe([a, b, a, b, c, c], x, .16, .05, [(.135, .02), (.125, .012), (.105, .006), (.08, .003), (.045, .003), (0, .003)], 20, turn=rot('X', pi / 2 - .16))
    for x, c in ((-.36, turquoise), (.02, copper), (.36, '35557f')):
        lathe(c, x, .435, .09, [(.05, 0), (.08, .05), (.075, .11), (.035, .16), (.033, .19), (.05, .21), (.04, .21)], 12)
        tube(c, [(x + .035, .62, .09), (x + .1, .61, .09), (x + .1, .53, .09), (x + .075, .51, .09)], .008, 5, 4)
    for i in range(5):
        cyl(brass, -.42 + i * .21, -.04, .13, .006, .05, 5)
        lathe(white, -.42 + i * .21, -.13, .13, [(.02, 0), (.035, .03), (.036, .07), (.03, .07)], 10)


def pendulum():
    box(walnut, 0, 0, .07, .34, .82, .14, .015, 'wood')
    box(walnut, 0, .44, .08, .42, .06, .18, .015, 'wood')
    box(walnut, 0, -.43, .08, .4, .05, .17, .015, 'wood')
    add([(-.2, .47, .02), (.2, .47, .02), (0, .62, .02), (-.2, .47, .15), (.2, .47, .15), (0, .62, .15)], [(0, 2, 1), (3, 4, 5), (0, 3, 5, 2), (1, 2, 5, 4), (0, 1, 4, 3)], walnut, 'wood')
    box('24140d', 0, -.16, .141, .25, .4, .004)
    lathe([brass, brass, cream, cream], 0, .2, .14, [(.135, 0), (.13, .015), (.118, .012), (0, .012)], 24, turn=rot('X', pi / 2))
    for i in range(12):
        a = tau * i / 12
        box(dark, .1 * sin(a), .2 + .1 * cos(a), .155, .007, .022, .003, 0, turn=rot('Z', -a))
    box(dark, -.02, .225, .157, .008, .08, .003, 0, turn=rot('Z', .7))
    box(dark, .035, .22, .157, .006, .1, .003, 0, turn=rot('Z', -1.1))
    box(brass, .02, -.12, .15, .008, .26, .004, 0, turn=rot('Z', .12))
    lathe('e2be6a', .04, -.27, .148, [(.052, 0), (.045, .01), (0, .014)], 16, turn=rot('X', pi / 2))
    for s in (-1, 1):
        cyl(brass, s * .145, -.16, .145, .009, .42, 6)


def coats():
    box(wood, 0, 0, .02, 1.05, .12, .04, .01, 'wood')
    for x in (-.4, -.13, .14, .4):
        tube(brass, [(x, .01, .04), (x, -.03, .09), (x, .02, .12)], .009, 5, 4)

    def coat(x, c, w, h, kind):
        def fn(u, v):
            a = u * tau
            r = w * (.34 + .66 * min(1, v * 3.2)) * (1 + .1 * v)
            fold = 1 + .09 * sin(a * 7 + x * 9) * v
            return x + r * cos(a) * fold, -.01 - h * v, .1 + .075 * sin(a) * fold * (.5 + v)
        sheet(c, fn, 24, 8, kind, both=False)
        for s in (-1, 1):
            tube(c, [(x + s * w * .7, -.1, .11), (x + s * w * 1.12, -.35, .12), (x + s * w * 1.1, -.68, .15)], .05, 7, 3, kind, .8)
        for i in range(4):
            ball(brass, x, -.2 - i * .14, .1 + .075 * (.65 + i * .15) + .012, .012, 6)
    coat(-.4, '5a3f2c', .15, .95, 'plain')
    coat(.14, 'ffffff', .15, .82, 'tint')
    tube('d9cdb0', [(-.17, -.75, .12), (-.15, -.2, .11), (-.13, .02, .12), (-.1, -.2, .13), (-.09, -.6, .13)], .04, 6, 4, flat=.45)
    lathe('38506b', .4, -.12, .11, [(.11, 0), (.12, .05), (.1, .12), (.04, .17), (0, .18)], 12)
    ball(white, .4, .07, .11, .03, 8)


def gramophone():
    box(walnut, 0, .08, 0, .38, .16, .38, .012, 'wood')
    box(brass, 0, .02, .192, .36, .012, .006)
    lathe(['15161a', '15161a', '26282e', '15161a', red, red], 0, .165, .01, [(.16, 0), (.16, .008), (.13, .009), (.07, .009), (.05, .01), (0, .01)], 24)
    tube(brass, [(.02, .19, .06), (.12, .23, -.04), (.13, .22, -.17), (.05, .3, -.2), (0, .42, -.16)], .016, 7, 5)
    n = 10
    v, tones = [], []
    prof = ((.02, 0), (.035, .1), (.075, .2), (.15, .27), (.24, .3))
    t = rot('X', .85)
    for i, (r, h) in enumerate(prof):
        for k in range(n * 2):
            v.append((r * (1 + (.05 if k % 2 else -.03) * i / 4) * cos(pi * k / n), h, r * (1 + (.05 if k % 2 else -.03) * i / 4) * sin(pi * k / n)))
            tones.append('d9a94e' if k % 2 else 'b07a30')
    q = [(i * 2 * n + k, (i + 1) * 2 * n + k, (i + 1) * 2 * n + (k + 1) % (2 * n), i * 2 * n + (k + 1) % (2 * n)) for i in range(4) for k in range(2 * n)]
    add(v, q, tones, 'plain', True, (0, .41, -.16), t)
    add(v, [tuple(reversed(f)) for f in q], tones, 'plain', True, (0, .41, -.16), t)
    tube(iron, [(.19, .08, 0), (.26, .08, 0), (.26, .0, 0)], .007, 5, 0)


def hookah():
    lathe(turquoise, 0, 0, 0, [(.09, 0), (.12, .05), (.11, .13), (.05, .22), (.035, .3), (.045, .31)], 14)
    lathe(brass, 0, .3, 0, [(.045, 0), (.03, .03), (.02, .06), (.04, .1), (.02, .14), (.025, .2), (.045, .24), (.02, .28), (.02, .36), (.11, .37), (.115, .385), (.02, .385), (.03, .41), (.05, .46), (.04, .46)], 14)
    lathe('3a2a24', 0, .76, 0, [(.04, 0), (.03, .02), (0, .03)], 8)
    for i in range(3):
        ball('ff6a2a', .02 * cos(i * 2.1), .785, .02 * sin(i * 2.1), .013, 6, kind='glow')
    tube(red, [(.03, .38, 0), (.2, .42, .05), (.3, .2, .12), (.2, .02, .25), (-.02, .025, .28), (-.16, .03, .2)], .013, 6, 7)
    tube(brass, [(-.16, .03, .2), (-.28, .04, .12)], .01, 6, 0)


def plant():
    lathe(turquoise, 0, 0, 0, [(.13, 0), (.19, .12), (.2, .26), (.22, .28), (.22, .31), (.185, .31), (.18, .27), (0, .27)], 16)
    lathe(cream, 0, .15, 0, [(.193, 0), (.2, .02), (.2, .05), (.198, .07)], 16)
    for i in range(3):
        tube('5b4430', [(.03 * cos(i * 2), .27, .03 * sin(i * 2)), (.05 * cos(i * 2), .6, .05 * sin(i * 2)), (.12 * cos(i * 2), .95 + .06 * i, .12 * sin(i * 2))], .014, 6, 3, taper=.5)
    for i in range(34):
        a, y = i * 2.4, .45 + .021 * i
        r0, L = .04 + .05 * (i % 3), rng.uniform(.16, .26)
        d, s = np.array([cos(a), 0, sin(a)]), np.array([-sin(a), 0, cos(a)])
        p = lambda u, v: tuple(d * (r0 + L * v) + s * (2 * u - 1) * .055 * sin(pi * min(1, .08 + v * .95)) + np.array([0, y + .1 * v - .19 * v * v + .012 * abs(2 * u - 1), 0]))
        sheet(['2f6b3a', '3f8a45', '4e9a50'][i % 3], p, 2, 4)


def fruit():
    lathe(['35557f', '35557f', '35557f', white, white], 0, 0, 0, [(.06, 0), (.05, .02), (.17, .1), (.165, .1), (0, .035)], 18)
    for i, (x, y, z) in enumerate(((-.07, .1, .02), (.06, .1, .05), (.01, .1, -.07), (.0, .165, .01), (-.09, .1, -.07), (.1, .1, -.04))):
        if i % 2:
            ball('e2842a', x, y, z, .046, 10)
        else:
            ball('b5303a', x, y, z, .052, 10, .94)
            lathe('8f2530', x, y + .045, z, [(.012, 0), (.01, .015), (.02, .03), (.01, .03)], 6)


def inwindow():
    """The street window seen from the room: frost on the panes, drapes and a sill."""
    W, H = 1.7, 1.35
    for i in range(3):
        for j in range(2):
            x, y = (i - 1) * W / 3, (j - .5) * H / 2
            sheet(glass, lambda u, v: (x + (u - .5) * W / 3, y + (v - .5) * H / 2, .012), 6, 6, 'plain', lambda u, v: 'a9c8e6' if max(abs(2 * u - 1), abs(2 * v - 1)) > .95 else '5f86b0' if hypot(2 * u - 1, 2 * v - 1) > 1.02 else '27466b' if v > .5 else '1d3350', False)
    for x in (-W / 2, -W / 6, W / 6, W / 2):
        box(white, x, 0, .03, .06 if abs(x) > .5 else .035, H + .06, .05, .006)
    for y in (-H / 2, 0, H / 2):
        box(white, 0, y, .03, W + .06, .06 if y else .035, .05, .006)
    box(white, 0, -H / 2 - .06, .09, W + .24, .045, .2, .012)
    cyl(brass, 0, H / 2 + .2, .13, .014, W + .75, 8, axis='x')
    for s in (-1, 1):
        ball(brass, s * (W / 2 + .39), H / 2 + .2, .13, .035, 10)
        for i in range(7):
            cyl(brass, s * (W / 2 + .3 - i * .075), H / 2 + .2, .13, .024, .008, 8, axis='x')

        def drape(u, v):
            tie = 1 - .42 * np.exp(-((v - .62) / .2) ** 2)
            x = W / 2 + .33 - (.52 * u) * tie
            return s * x, H / 2 + .19 - 1.95 * v, .13 + .035 * sin(u * 38) * (.5 + .5 * tie)
        sheet('ffffff', drape, 32, 10, 'tint', lambda u, v: 'c9c9c9' if v > .94 else 'ffffff')
        tube(brass, [(s * (W / 2 + .36), H / 2 - 1.0, .06), (s * (W / 2 + .2), H / 2 - 1.06, .19), (s * (W / 2 + .02), H / 2 - 1.0, .1)], .013, 5, 5)
    pot(-.45, -H / 2 - .035, .1, .62, clay, True, False)
    pot(.35, -H / 2 - .035, .1, .5, '35557f', True, False)


def books():
    y = 0
    for i, c in enumerate(('9b3a34', '2f6b62', 'c99a3f', '35557f', '6d4a7a')):
        w, h = .26 - .02 * (i % 3), .036 + .012 * (i % 2)
        t = rot('Y', .25 * sin(i * 2.3))
        box(c, 0, y + h / 2, 0, w, h, .19, .004, turn=t)
        box('efe3c8', .008, y + h / 2, 0, w - .008, h - .012, .194, 0, turn=t)
        y += h


def sewing():
    c = '1a1d24'
    box(wood, 0, .03, 0, .46, .06, .22, .01, 'wood')
    box(c, 0, .075, 0, .4, .03, .17, .008)
    tube(c, [(.14, .08, 0), (.14, .2, 0), (.12, .3, 0), (.02, .33, 0), (-.12, .32, 0), (-.16, .25, 0)], .036, 9, 5)
    cyl(galv, -.16, .17, 0, .008, .14, 6)
    box(galv, -.16, .1, 0, .04, .01, .05)
    cyl(galv, .205, .25, 0, .075, .02, 16, axis='x')
    cyl(brass, .15, .37, 0, .018, .06, 8)
    cyl(red, .15, .385, 0, .024, .035, 10)
    for i in range(3):
        box(brass, -.05 + i * .05, .33, .037, .03, .01, .004)
    sheet('4a86b0', lambda u, v: (-.32 + .3 * u, .096 + .02 * sin(9 * u) * v - .08 * max(0, v - .7), -.06 + .24 * v), 8, 8, paint=lambda u, v: 'e8dcc0' if (int(u * 8) + int(v * 8)) % 4 == 0 else '4a86b0')


def shoes():
    for k, (x, c) in enumerate(((-.3, '4a2f22'), (0, 'b8434a'), (.3, '2a3038'))):
        for s in (-1, 1):
            t = rot('Y', s * .08 + .1 * (k - 1))
            q = x + s * .055
            lathe(c, q, .015, .16, [(.045, 0), (.05, .02), (.045, .05), (.02, .07), (0, .072)], 10, turn=t @ np.diag((1, 1, 2.1)))
            lathe(c, q, .03, .1, [(.043, 0), (.045, .05), (.046, .13 if k != 1 else .06), (.036, .13 if k != 1 else .06), (.034, .05), (0, .04)], 10, turn=t)
            box(dark, q, .01, .14, .085, .02, .24, .008, turn=t)
    box('6b4a34', 0, .003, .14, .95, .006, .34)


def globe():
    lathe(walnut, 0, 0, 0, [(.1, 0), (.1, .015), (.03, .03), (.02, .09)], 14)
    n = 18
    v, tones = [], []
    for i in range(11):
        for k in range(n):
            a, b = pi * i / 10, tau * k / n
            v.append((.13 * sin(a) * cos(b), .24 - .13 * cos(a), .13 * sin(a) * sin(b)))
            land = sin(3 * b + 1) * sin(2.4 * a + b) + .6 * sin(5 * b + 3 * a)
            tones.append('d9b56a' if land > .55 else '7fae6a' if land > .25 else '3d83ad')
    add(v, [(i * n + k, (i + 1) * n + k, (i + 1) * n + (k + 1) % n, i * n + (k + 1) % n) for i in range(10) for k in range(n)], tones, 'plain', True)
    tube(brass, [(.148 * sin(a), .24 + .148 * cos(a), 0) for a in np.linspace(.3, pi + .3, 13)], .008, 5, 0)


def bread():
    """Barbari in a pile, sangak with its pebble marks on top."""
    for i in range(4):
        t = rot('Y', .12 * (i - 1.5))
        box(['c98a45', 'd99a52', 'c07d3a', 'd99a52'][i], .02 * i, .022 + i * .04, 0, .62, .04, .24, .035, turn=t)
        for k in range(4):
            box('a8642c', .02 * i, .044 + i * .04, -.075 + k * .05, .52, .006, .014, 0, turn=t)
    sheet('d6a05c', lambda u, v: (-.34 + .68 * u, .19 + .02 * sin(9 * u) + .012 * sin(13 * v), (v - .5) * .34 * (.5 + .5 * sin(.4 + 2.3 * u))), 14, 8, paint=lambda u, v: '9b6430' if (int(u * 14) * 3 + int(v * 8) * 5) % 7 < 2 else 'd6a05c')


def typewriter():
    box('2b4a52', 0, .05, 0, .36, .09, .3, .02)
    box('2b4a52', 0, .12, -.06, .34, .09, .16, .025)
    cyl(dark, 0, .19, -.08, .026, .42, 12, axis='x')
    for s in (-1, 1):
        cyl(galv, s * .22, .19, -.08, .03, .025, 10, axis='x')
    sheet('f6f0de', lambda u, v: (-.11 + .22 * u, .19 + .2 * v, -.07 - .05 * v * v), 2, 5)
    for i in range(6):
        box('8a8578', -.02 * (i % 2), .37 - .025 * i, -.103 + .0095 * i, .15 - .03 * (i % 3), .006, .003)
    for r in range(3):
        for k in range(9):
            cyl(cream, -.14 + k * .035 + r * .008, .098 - r * .012, .06 + r * .036, .012, .014, 7)


def phone():
    box('15171c', 0, .035, 0, .2, .07, .2, .02)
    lathe([dark, 'd9d2c0', 'd9d2c0', brass], 0, .072, .02, [(.075, 0), (.07, .012), (.03, .014), (0, .014)], 18, turn=rot('X', .35))
    for i in range(9):
        a = -.4 + i * .52
        cyl(dark, .052 * cos(a), .088 - .018 * sin(a), .025 + .05 * sin(a), .009, .006, 6)
    tube('15171c', [(-.13, .11, -.05), (-.09, .15, -.05), (.09, .15, -.05), (.13, .11, -.05)], .019, 7, 4)
    for s in (-1, 1):
        lathe('15171c', s * .13, .09, -.05, [(.034, 0), (.036, .015), (.018, .04)], 10)
    tube('15171c', [(-.1, .04, -.05), (-.2, .01, .02), (-.24, .012, .12), (-.17, .012, .17)], .006, 4, 6)


def lamp():
    lathe(brass, 0, 0, 0, [(.08, 0), (.085, .012), (.03, .03), (.016, .06), (.03, .12), (.016, .18), (.012, .27)], 14)
    lathe('ffcf87', 0, .25, 0, [(.15, 0), (.08, .17)], 16, 'glow')
    for y, r in ((.25, .151), (.42, .081)):
        tube(red, [(r * cos(a), y, r * sin(a)) for a in np.linspace(0, tau, 17)], .006, 4, 0)


def bedding():
    """Quilts folded away for the day."""
    c = ('ffffff', 'cfcfcf', 'ffffff', 'b5b5b5')
    for i in range(4):
        box(c[i], .012 * (i % 2), .07 + i * .125, .22, .92 - .03 * i, .125, .4, .055, 'tint')
        box('f3ead6', .012 * (i % 2), .07 + i * .125, .4, .9 - .03 * i, .03, .05, .01)
    for s in (-1, 1):
        box('f5efe0', s * .2, .61, .22, .38, .11, .28, .05)
        box('b8434a', s * .2, .61, .365, .3, .02, .012)


pieces = [surround, grille, shutters, balcony, balcony_pots, balcony_rug, awning, cooler, dish, tank, chimney, meter, door, lantern, pipe, cornice, quoin, laundry, bike, pots, shovel, fusebox, paykan, pride, pickup, cornice_far, shutters_far, cooler_far,
          samovar, glasses, radiator, tv, chandelier, poshti, plates, pendulum, coats, gramophone, hookah, plant, fruit, inwindow, books, sewing, shoes, globe, bread, typewriter, phone, lamp, bedding]
standing = {'dish', 'tank', 'chimney', 'samovar', 'glasses', 'tv', 'chandelier', 'gramophone', 'hookah', 'plant', 'fruit', 'books', 'sewing', 'globe', 'bread', 'typewriter', 'phone', 'lamp', 'quoin', 'paykan', 'pride', 'pickup'}

scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 48
scene.cycles.device = 'CPU'
world = bpy.data.worlds.new('sky')
scene.world = world
world.light_settings.distance = .22
mats = {}
for k in KINDS:
    mats[k] = bpy.data.materials.new(k)
    mats[k].use_nodes = True
    mats[k].use_backface_culling = True
bpy.ops.mesh.primitive_plane_add(size=9)
wall = bpy.context.object
wall.name = 'wall'
wall.rotation_euler = (pi / 2, 0, 0)
keep = []
total = 0
for piece in pieces:
    if only and piece.__name__ not in only:
        continue
    parts.clear()
    piece()
    verts, faces, tones, kinds, smooth, least = [], [], [], [], [], []
    dyed, rest = CLOTH.get(piece.__name__.replace('_far', '').replace('_', ''), (None, None))
    def stuff(kind, tone):
        if kind == 'tint': return 'tint-' + (dyed or 'paint')
        if kind != 'plain': return kind
        known = SHADES.get(tuple(round(v, 4) for v in tone[0]))
        return known or rest or 'paint'
    for v, f, tone, kind, sm, low in parts:
        n = len(verts)
        least += [low] * len(v)
        verts += [(p[0], -p[2], p[1]) for p in v]
        tones += [(*t, 1) for t in tone]
        for q in f:
            faces.append([n + i for i in q])
            kinds.append(KINDS.index(stuff(kind, tone)))
            smooth.append(sm)
    name = piece.__name__.replace('_far', '-far').replace('_', '')
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    used = sorted(set(kinds))
    for k in used:
        me.materials.append(mats[KINDS[k]])
    me.polygons.foreach_set('material_index', [used.index(k) for k in kinds])
    me.polygons.foreach_set('use_smooth', smooth)
    paint = me.color_attributes.new('paint', 'FLOAT_COLOR', 'POINT')
    shade = me.color_attributes.new('shade', 'FLOAT_COLOR', 'POINT')
    paint.data.foreach_set('color', np.array(tones, 'f').ravel())
    me.color_attributes.active_color = shade
    me.update()
    o = bpy.data.objects.new(name, me)
    scene.collection.objects.link(o)
    for q in keep:
        q.hide_render = True
    wall.hide_render = name in standing
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    scene.render.bake.target = 'VERTEX_COLORS'
    bpy.ops.object.bake(type='AO')
    n = len(verts)
    ao = np.empty(n * 4, 'f')
    shade.data.foreach_get('color', ao)
    ao = ao.reshape(-1, 4)[:, 0]
    # The back of a cloth or a hidden face may bake black. Keep some light.
    k = .42 + .58 * np.clip(ao * 1.2, 0, 1) ** .8
    # Broad panels have few corners. One in a hidden spot must not darken them all.
    k = np.maximum(k, least)
    glow = np.zeros(n, bool)
    for q, kind in zip(faces, kinds):
        if KINDS[kind] == 'glow':
            glow[q] = True
    k[glow] = 1
    out = np.array(tones, 'f')
    out[:, :3] *= k[:, None]
    paint.data.foreach_set('color', out.ravel())
    me.color_attributes.remove(me.color_attributes['shade'])
    me.color_attributes.active_color = me.color_attributes['paint']
    me.color_attributes.render_color_index = 0
    keep.append(o)
    me.calc_loop_triangles()
    total += len(me.loop_triangles)
    print(f'{name:13s} {len(verts):6d} vertices {len(me.loop_triangles):6d} triangles  shade {ao.mean():.2f}', flush=True)
bpy.data.objects.remove(wall)
bpy.ops.object.select_all(action='SELECT')
target.mkdir(parents=True, exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(target / 'houses.glb'), export_format='GLB', export_yup=True, export_apply=True, export_texcoords=False, export_normals=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_materials='EXPORT', export_animations=False, export_skins=False, export_morph=False, use_selection=True)
print('Written', target / 'houses.glb', total, 'triangles')
