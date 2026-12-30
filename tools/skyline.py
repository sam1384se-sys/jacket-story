"""The houses beyond the last street of the neighbourhood.

Run from anywhere with Blender 5.3 or its Python module:
    python tools/skyline.py [output folder] [name ...]
Six buildings, each in three steps of detail: name, name-1 and name-2. They
stand on y = 0 in metres, with their front towards +z. The names of the
materials match tools/houses.py. A pane of glass carries a random number in its
red channel and the shade of its curtain in green, so that the game can decide
who is still awake.
"""
import sys
from math import pi, sin, cos, tau
from pathlib import Path
import bpy
import bmesh
import numpy as np
from mathutils import Matrix

root = Path(__file__).resolve().parent.parent
args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
target = Path(args[0]) if args else root / 'artifacts' / 'tmp'
only = args[1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
rng = np.random.default_rng(19)

iron, galv, stone, white, dark, brick = '1d232b', '98a4ac', 'cdb998', 'efe9dc', '141a22', '8a4b35'
wool = ('a33a44', '2f5f8f', 'd8c28a', '3f7f6a', 'e6e1d6', '7a4a86')
KINDS = ('paint', 'cloth', 'metal', 'stone', 'gloss', 'snow', 'glow', 'tint-paint', 'tint-stone')
parts = []
lod = 0


def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [v / 12.92 if v < .04045 else ((v + .055) / 1.055) ** 2.4 for v in c]


def add(v, f, color, kind='paint', smooth=False, move=(0, 0, 0), turn=None, shade=0.):
    v = np.asarray(v, float)
    if turn is not None:
        v = v @ np.array(turn).T
    v = v + np.asarray(move, float)
    tone = np.array([lin(c) for c in color]) if isinstance(color, (list, tuple)) else np.tile(lin(color), (len(v), 1))
    parts.append((v, f, tone, kind, smooth, shade))


def rot(axis, a):
    return np.array(Matrix.Rotation(a, 3, axis))


def box(c, x, y, z, w, h, d, bevel=0., kind='paint', turn=None):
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


def lathe(c, x, y, z, profile, n=16, kind='paint', turn=None, squash=1.):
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


def cyl(c, x, y, z, r, h, n=12, kind='paint', axis='y', r2=None):
    r2 = r if r2 is None else r2
    turn = {'y': None, 'x': rot('Z', -pi / 2), 'z': rot('X', pi / 2)}[axis]
    e = min(.006, r * .3, h * .2)
    lathe(c, x, y, z, [(r - e, -h / 2), (r, -h / 2 + e), (r2, h / 2 - e), (max(0, r2 - e), h / 2)], n, kind, turn)


def ball(c, x, y, z, r, n=10, sy=1., sz=1., kind='paint'):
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


def tube(c, points, r, n=6, bend=5, kind='paint', taper=1., flat=1.):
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


def sheet(c, fn, nu, nv, kind='paint', paint=None, both=True):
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


# --- Pieces ---------------------------------------------------------------
def quad(c, a, b, d, e, kind='paint'):
    add([a, b, d, e], [(0, 1, 2, 3)], c, kind)


class Side:
    """One wall of a building, seen from outside. u runs right, w runs out."""

    def __init__(self, k, W, D):
        self.a = k * pi / 2
        self.wide, self.deep = (D, W) if k % 2 else (W, D)
        self.turn = rot('Y', self.a)

    def at(self, u, y, w=0.):
        return self.turn @ np.array((u, y, self.deep / 2 + w))

    def box(self, c, u, y, w, a, h, d, kind='paint', bevel=0.):
        p = self.at(u, y, w)
        box(c, *p, a, h, d, bevel if not lod else 0, kind, self.turn)

    def quad(self, c, pts, kind='paint'):
        quad(c, *[self.at(*p) for p in pts], kind)

    def tube(self, c, pts, r, n=5, kind='metal'):
        tube(c, [self.at(*p) for p in pts], r, n, 0, kind)


def pane(s, u, y, a, h, w, arch=False):
    """Glass, its curtain and the joinery in front of it."""
    c = np.array([[rng.random(), rng.random(), 0]] * 4)
    parts.append((np.array([s.at(u - a / 2, y, w), s.at(u + a / 2, y, w), s.at(u + a / 2, y + h, w), s.at(u - a / 2, y + h, w)]), [(0, 1, 2, 3)], c, 'glow', False, 0.))
    if lod == 2:
        return
    f = white if rng.random() < .5 else '3b2b22'
    s.box(f, u, y + h / 2, w + .03, .06, h, .05)
    if lod:
        return
    for e in (-1, 1):
        s.box(f, u + e * (a / 2 - .03), y + h / 2, w + .03, .06, h, .06)
        s.box(f, u, y + h / 2 + e * (h / 2 - .03), w + .03, a, .06, .06)
    s.box(f, u, y + h * .68, w + .03, a, .045, .05)


def bay(s, u0, u1, y0, y1, wall, kind, win=None, deep=.2):
    """A piece of wall with a window cut in it: (centre, sill, width, height)."""
    if not win:
        return s.quad(wall, [(u0, y0), (u1, y0), (u1, y1), (u0, y1)], kind)
    u, y, a, h = win
    l, r, b, t = u - a / 2, u + a / 2, y0 + y, y0 + y + h
    if lod == 2:
        s.quad(wall, [(u0, y0), (u1, y0), (u1, y1), (u0, y1)], kind)
        return pane(s, u, b, a, h, .03)
    for q in ([(u0, y0), (u1, y0), (r, b), (l, b)], [(u1, y0), (u1, y1), (r, t), (r, b)], [(u1, y1), (u0, y1), (l, t), (r, t)], [(u0, y1), (u0, y0), (l, b), (l, t)]):
        s.quad(wall, q, kind)
    for p, q in (((l, b), (r, b)), ((r, b), (r, t)), ((r, t), (l, t)), ((l, t), (l, b))):
        s.quad('b8ab94', [(*p, 0), (*q, 0), (*q, -deep), (*p, -deep)], 'stone')
    pane(s, u, b, a, h, -deep)


def sill(s, u, y, a):
    if lod == 2:
        return s.quad('dfeafa', [(u - a / 2 - .1, y - .12, .05), (u + a / 2 + .1, y - .12, .05), (u + a / 2 + .1, y, .05), (u - a / 2 - .1, y, .05)], 'snow')
    s.box(stone, u, y - .05, .08, a + .24, .1, .26, 'stone')
    if lod < 2:
        s.box('dfeafa', u, y + .03, .1, a + .16, .06, .2, 'snow', .025)


def lintel(s, u, y, a, c=stone):
    if lod < 2:
        s.box(c, u, y + .12, .05, a + .3, .24, .12, 'stone')


def rails(s, u, y, a, w):
    """A balcony with whatever people keep on one."""
    c = iron if rng.random() < .7 else '5d6b74'
    if lod == 2:
        l, r = u - a / 2, u + a / 2
        s.quad('b9ab93', [(l, y, w), (r, y, w), (r, y, 0), (l, y, 0)], 'snow')
        s.quad('8d8270', [(l, y - .1, 0), (r, y - .1, 0), (r, y - .1, w), (l, y - .1, w)], 'stone')
        for p, q in (((l, 0), (l, w)), ((l, w), (r, w)), ((r, w), (r, 0))):
            s.quad(c, [(p[0], y - .1, p[1]), (q[0], y - .1, q[1]), (q[0], y + .95, q[1]), (p[0], y + .95, p[1])], 'metal')
        return
    s.box('b9ab93', u, y - .08, w / 2, a, .16, w, 'stone')
    s.box('dfeafa', u, y + .02, w / 2 + .05, a - .12, .05, w - .2, 'snow')
    s.box(c, u, y + 1., w - .05, a, .06, .06, 'metal')
    s.box(c, u, y + .16, w - .05, a, .04, .04, 'metal')
    for e in (-1, 1):
        s.box(c, u + e * (a / 2 - .03), y + 1., w / 2, .05, .05, w, 'metal')
    n = int(a / (.2 if not lod else .5))
    for i in range(n + 1):
        s.box(c, u - a / 2 + .03 + i * (a - .06) / n, y + .55, w - .05, .028, .86, .028, 'metal')
    if not lod:
        for e in (-1, 1):
            for i in range(3):
                s.box(c, u + e * (a / 2 - .03), y + .55, .15 + i * (w - .2) / 3, .028, .86, .028, 'metal')
    s.box('dfeafa', u, y + 1.05, w - .05, a - .1, .05, .08, 'snow')
    roll = rng.random()
    if roll < .3:
        for i in range(4):
            x = u - a * .36 + i * a * .24
            s.box(wool[int(rng.integers(6))], x, y + .74 - .06 * (i % 2), w + .03, a * .19, .56 + .16 * (i % 2), .03, 'cloth')
    elif roll < .55:
        cooler(*s.at(u + a * .24, y + .05, w * .5), s.turn)
    elif roll < .8 and not lod:
        for i in range(3):
            p = s.at(u - a * .34 + i * .3, y, w - .28)
            cyl('a8593a', p[0], p[1] + .14, p[2], .1, .26, 7, 'stone', r2=.13)
            ball('3c5a3a', p[0], p[1] + .4, p[2], .17, 6, .9, kind='cloth')


def cooler(x, y, z, turn=None):
    """The evaporative cooler of every roof."""
    turn = np.eye(3) if turn is None else turn
    put = lambda c, a, b, e, w, h, d, k='metal': box(c, *(np.array((x, y, z)) + turn @ np.array((a, b, e))), w, h, d, 0, k, turn)
    put('c3cbca', 0, .5, 0, .86, .92, .86)
    if not lod:
        for i in range(5):
            put('7f8a8b', 0, .2 + i * .15, .44, .72, .06, .03)
            for e in (-1, 1):
                put('7f8a8b', e * .44, .2 + i * .15, 0, .03, .06, .72)
    put('dfeafa', 0, 1.0, 0, .92, .12, .92, 'snow')


def tank(x, y, z):
    for e in (-1, 1):
        if lod < 2:
            box(iron, x + e * .6, y + .25, z, .06, .5, .8, 0, 'metal')
    cyl('5f7f92' if rng.random() < .5 else galv, x, y + .95, z, .48, 1.7, 14 if not lod else 8, 'gloss', 'x')
    if lod < 2:
        box('dfeafa', x, y + 1.42, z, 1.5, .1, .5, .04 if not lod else 0, 'snow')


def dish(x, y, z, a):
    if lod == 2:
        return
    t = rot('Y', a) @ rot('X', -.62)
    tube(iron, [(x, y, z), (x, y + .75, z)], .03, 5, 0, 'metal')
    r = .55
    prof = [(r * k / 4, -.16 + .16 * (k / 4) ** 2) for k in range(5)]
    n = 14 if not lod else 8
    v = [t @ np.array((q * cos(tau * i / n), q * sin(tau * i / n), h)) for q, h in prof for i in range(n)]
    f = [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(4) for i in range(n)]
    add(np.array(v) + (x, y + .85, z), f + [tuple(reversed(q)) for q in f], 'cfd6d9', 'gloss', True)
    if not lod:
        tip = np.array((x, y + .85, z)) + t @ np.array((0, 0, .45))
        tube(iron, [np.array((x, y + .85, z)) + t @ np.array((0, -.5, 0)), tip], .014, 4, 0, 'metal')
        box('e8e4da', *tip, .07, .07, .12, 0, 'gloss')


def aerial(x, y, z):
    tube(iron, [(x, y, z), (x, y + 3.2, z)], .028, 4, 0, 'metal')
    for i in range(5 if not lod else 2):
        box(iron, x, y + 2.4 + i * .18, z, 1.1 - .13 * i, .025, .025, 0, 'metal')


def flue(x, y, z, h=1.1):
    cyl(galv, x, y + h / 2, z, .09, h, 8 if not lod else 5, 'metal')
    if lod < 2:
        cyl(galv, x, y + h, z, .08, .5, 6, 'metal', 'x')
        cyl(galv, x - .22, y + h, z, .085, .3, 6, 'metal')
        cyl(galv, x + .22, y + h, z, .085, .3, 6, 'metal')


def hut(x, y, z, w, d, wall, kind):
    """The room at the head of the stairs."""
    h = 2.5
    box(wall, x, y + h / 2, z, w, h, d, 0, kind)
    box('4c5963', x - w * .18, y + 1., z + d / 2 + .03, .9, 2., .06, 0, 'metal')
    box(stone, x, y + h + .06, z, w + .3, .14, d + .3, 0, 'stone')
    box('dfeafa', x, y + h + .22, z, w + .22, .2, d + .22, .07 if not lod else 0, 'snow')
    if w > 2.6:
        c = np.array([[rng.random(), rng.random(), 0]] * 4)
        a, b, e = x + w * .16, x + w * .16 + .7, z + d / 2 + .02
        parts.append((np.array([(a, y + 1.2, e), (b, y + 1.2, e), (b, y + 1.8, e), (a, y + 1.8, e)]), [(0, 1, 2, 3)], c, 'glow', False, 0.))


def deck(W, D, y, wall, kind, up=.75):
    """A flat roof behind its parapet, under a night of snow."""
    n = 6 if not lod else 3 if lod == 1 else 1
    bumps = rng.uniform(0, .09, (n + 1, n + 1))
    g = [(-W / 2 + W * i / n, y + .06 + bumps[i][j], -D / 2 + D * j / n) for j in range(n + 1) for i in range(n + 1)]
    add(g, [(j * (n + 1) + i, (j + 1) * (n + 1) + i, (j + 1) * (n + 1) + i + 1, j * (n + 1) + i + 1) for j in range(n) for i in range(n)], 'cfdcf0', 'snow', True)
    for k in range(4):
        s = Side(k, W, D)
        s.box(wall, 0, y + up / 2, -.09, s.wide, up, .2, kind)
        s.box(stone, 0, y + up + .05, -.08, s.wide + .12, .1, .36, 'stone')
        s.box('dfeafa', 0, y + up + .15, -.08, s.wide + .08, .12, .32, 'snow', .05)


def gutter(s, u, h):
    s.tube(galv, [(u, 0, .09), (u, h, .09)], .055, 6 if not lod else 4)
    if not lod:
        for i in range(int(h / 1.6)):
            s.box(iron, u, .8 + i * 1.6, .06, .17, .05, .12, 'metal')
        s.box(galv, u, h, .1, .24, .26, .2, 'metal')


def line(a, b, y):
    """Washing on a roof, frozen stiff."""
    if lod == 2:
        return
    a, b = np.array((a[0], y + 1.9, a[1])), np.array((b[0], y + 1.9, b[1]))
    for p in (a, b):
        tube(iron, [(p[0], y, p[2]), p], .03, 4, 0, 'metal')
    tube(iron, [a, (a + b) / 2 - (0, .12, 0), b], .01, 3, 0, 'metal')
    t = np.arctan2(-(b - a)[2], (b - a)[0])
    for i in range(5):
        p = a + (b - a) * (.14 + .18 * i)
        h = rng.uniform(.55, 1.05)
        box(wool[int(rng.integers(6))], p[0], p[1] - .1 - h / 2, p[2], .5, h, .03, 0, 'cloth', rot('Y', t) @ rot('X', rng.uniform(-.12, .12)))


def flat(W, D, floors, H, plan, wall, kind, trim, shop=False, bands=True, terrace=2):
    """An apartment house. plan holds the kinds of bay along the front:
    w window, b balcony, g tall stair glass, . blank wall."""
    top = floors * H + .4
    for k in range(4):
        s = Side(k, W, D)
        front = k == 0
        bays = plan if front else plan[::-1] if k == 2 else '.w.w.'[: max(3, round(s.wide / 3))]
        n = len(bays)
        step = s.wide / n
        for i, what in enumerate(bays):
            u0, u1 = -s.wide / 2 + i * step, -s.wide / 2 + (i + 1) * step
            u = (u0 + u1) / 2
            bay(s, u0, u1, 0, .4, 'a39a8c', 'stone')
            for f in range(floors):
                y0 = .4 + f * H
                if f == 0 and front and shop and what != 'g':
                    bay(s, u0, u1, y0, y0 + H, wall, kind, (u, .25, step - .5, 2.1), .3)
                    if lod < 2:
                        s.box(wool[int(rng.integers(6))], u, y0 + 2.62, .5, step - .3, .06, 1., 'cloth')
                        s.box('0f2b39', u, y0 + 2.92, .08, step - .4, .42, .1, 'gloss')
                    continue
                if what == 'g':
                    bay(s, u0, u1, y0, y0 + H, trim, 'stone', (u, .5, min(1.1, step - .8), H - .8), .12)
                elif what == 'b':
                    a = min(2.1, step - .9)
                    bay(s, u0, u1, y0, y0 + H, wall, kind, (u, .1, a, 2.25))
                    if f:
                        rails(s, u, y0 + .05, step - .35, 1.15 if front else .95)
                    lintel(s, u, y0 + 2.35, a)
                elif what == 'w':
                    a = 1.35 if step > 2.4 else 1.
                    bay(s, u0, u1, y0, y0 + H, wall, kind, (u, .95, a, 1.4))
                    sill(s, u, y0 + .95, a)
                    lintel(s, u, y0 + 2.35, a)
                    if f and rng.random() < .16 and lod < 2:
                        cooler(*s.at(u, y0 - .32, .5), s.turn)
                else:
                    bay(s, u0, u1, y0, y0 + H, wall, kind)
        if bands and lod < 2:
            for f in range(1, floors + 1):
                s.box(trim, 0, .4 + f * H - .09, .04, s.wide + .1, .18, .12, 'stone')
        for e in (-1, 1):
            if lod < 2:
                s.box(trim, e * (s.wide / 2 - .16), top / 2, .025, .34, top, .07, 'stone')
        if lod < 2:
            gutter(s, s.wide / 2 - .55, top)
    if not shop:
        s = Side(0, W, D)
        s.box('5a3a28', 0, 1.35, .05, 1.5, 2.1, .1, 'gloss')
        s.box(stone, 0, 2.55, .5, 2.2, .14, 1.2, 'stone')
        s.box('dfeafa', 0, 2.68, .5, 2.1, .12, 1.1, 'snow')
    deck(W, D, top, wall, kind)
    hut(W * .18, top, -D * .18, min(3.4, W * .32), 2.7, wall, kind)
    tank(-W * .26, top, -D * .25)
    cooler(-W * .3, top, D * .2)
    cooler(-W * .12, top, D * .26)
    dish(W * .36, top, D * .3, .5)
    dish(W * .24, top, D * .34, .8)
    aerial(W * .3, top, -D * .3)
    for i in range(3):
        flue(-W * .05 + i * .5, top, -D * .38, 1.1 + .25 * (i % 2))
    if terrace > 1:
        line((-W * .36, D * .02), (W * .02, D * .05), top)


def tin(W, D, floors, H, wall, kind, metal, pitch=.42):
    """An old house of the north: brick below, a tin roof with a load of snow."""
    top = floors * H + .5
    over = .55
    rise = (D / 2 + over) * pitch
    for k in range(4):
        s = Side(k, W, D)
        n = max(2, round(s.wide / 2.6))
        step = s.wide / n
        for i in range(n):
            u0, u1 = -s.wide / 2 + i * step, -s.wide / 2 + (i + 1) * step
            u = (u0 + u1) / 2
            bay(s, u0, u1, 0, .5, '8f8577', 'stone')
            for f in range(floors):
                y0 = .5 + f * H
                door = k == 0 and f == 0 and i == n // 2
                if door:
                    bay(s, u0, u1, y0, y0 + H, wall, kind)
                    s.box('2f6b62', u, y0 + 1.1, .06, 1.4, 2.2, .12, 'gloss')
                    for e in (-1, 1):
                        s.box(stone, u + e * .85, y0 + 1.15, .08, .24, 2.4, .16, 'stone')
                    s.box(stone, u, y0 + 2.45, .1, 2.0, .26, .24, 'stone')
                    s.box('dfeafa', u, y0 + 2.62, .14, 1.9, .1, .26, 'snow')
                    continue
                bay(s, u0, u1, y0, y0 + H, wall, kind, (u, .85, 1.1, 1.5))
                sill(s, u, y0 + .85, 1.1)
                if lod < 2:
                    for q in range(5 if not lod else 1):
                        a = (q - 2) / 5 if not lod else 0
                        s.box(['d8c6a4', 'b9875f'][q % 2], u + a * 1.5, y0 + 2.5 - .5 * a * a, .05, .3 if not lod else 1.4, .3, .1, 'stone')
                    for e in (-1, 1):
                        s.box('35557f' if W > 9 else '2f6b62', u + e * .86, y0 + 1.6, .05, .42, 1.5, .06, 'paint')
                        if not lod:
                            for q in range(8):
                                s.box('24405f' if W > 9 else '1f4f48', u + e * .86, y0 + 1. + q * .17, .085, .34, .04, .02, 'paint')
                if k == 0 and f and i == n // 2:
                    rails(s, u, y0 + .05, step - .1, 1.1)
        if lod < 2:
            s.box(stone, 0, .5 + H - .06, .05, s.wide + .1, .2, .14, 'stone')
            gutter(s, s.wide / 2 - .3, top)
            m = int(s.wide / .45)
            if not lod:
                for i in range(m):
                    s.box('c9a27c', -s.wide / 2 + (i + .5) * s.wide / m, top - .16, .1, .17, .2, .22, 'stone')
    # Gable walls, then two slopes of tin and the snow that has not slid off.
    for e in (-1, 1):
        x = e * W / 2
        v = [(x, top, -D / 2), (x, top, D / 2), (x, top + D / 2 * pitch, 0)]
        add(v, [(0, 2, 1) if e > 0 else (0, 1, 2)], wall, kind)
        if lod < 2:
            box(dark, x, top + D * .1, 0, .06, .8, .7, 0, 'paint')
            box(stone, x + e * .02, top + D * .1 - .46, 0, .12, .1, .95, 0, 'stone')
    y1, y2, L = top - over * pitch, top + D / 2 * pitch, W / 2 + .45
    for e in (-1, 1):
        z = e * (D / 2 + over)
        for lift, col, kd, a, b in ((0, metal, 'metal', 0, 1), (.13, 'dfeafa', 'snow', .16, 1.)):
            n = (7 if not lod else 3 if lod == 1 else 1) if kd == 'snow' else 1
            low = lambda i: a + (rng.uniform(-.1, .12) if kd == 'snow' and not lod else 0)
            pts, f = [], []
            for i in range(n + 1):
                x = -L + 2 * L * i / n
                q = low(i)
                pts += [(x, y1 + (y2 - y1) * q + lift, z * (1 - q)), (x, y2 + lift, 0)]
            for i in range(n):
                q = (2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1)
                f.append(q if e > 0 else tuple(reversed(q)))
            add(pts, f, col, kd, kd == 'snow')
            if kd == 'metal':
                add(np.array(pts) - (0, .05, 0), [tuple(reversed(q)) for q in f], '4a3a30', 'paint')
        if lod < 2:
            t = rot('X', e * np.arctan(pitch))
            for i in range(int(2 * L / (.55 if not lod else 1.4)) + 1):
                x = -L + .05 + i * (.55 if not lod else 1.4)
                if x < L:
                    box(metal, x, (y1 + y2) / 2 + .03 - (y2 - y1) * .34, z * .84, .05, .07, (D / 2 + over) * .36, 0, 'metal', t)
            box(galv, 0, y1 - .02, z, 2 * L, .12, .14, 0, 'metal')
            if not lod:
                for i in range(int(2 * L / .5)):
                    h = rng.uniform(.12, .55)
                    x = -L + .25 + i * .5
                    lathe('cfe4f6', x, y1 - .08 - h, z, [(.003, 0), (.035, h)], 5, 'gloss')
    box(brick, W * .26, y2 + .1, -D * .12, .7, 1.9, .55, 0, 'stone')
    box(stone, W * .26, y2 + 1.08, -D * .12, .86, .14, .7, 0, 'stone')
    box('dfeafa', W * .26, y2 + 1.2, -D * .12, .8, .12, .64, 0, 'snow')
    for e in (-1, 1):
        cyl(brick, W * .26 + e * .17, y2 + 1.4, -D * .12, .1, .35, 7 if not lod else 4, 'stone')
    aerial(-W * .3, y2 - .5, 0)
    dish(-W * .1, y2 - .2, D * .1, .6)


def house():
    tin(8.4, 8, 2, 3.2, 'ffffff', 'tint-stone', '5f7a86')


def cottage():
    tin(10.6, 7.6, 1, 3.3, 'ffffff', 'tint-paint', '7d3b34', .5)


def four():
    flat(11.5, 9.5, 4, 3.1, 'wbgbw', 'ffffff', 'tint-paint', stone)


def six():
    flat(14, 10.5, 6, 3.05, 'bwgwb', 'ffffff', 'tint-stone', 'd9d0bf')


def shops():
    flat(13, 9, 3, 3.2, 'wbbw', 'ffffff', 'tint-paint', 'b9a37f', True)


def tower():
    flat(13, 12, 11, 3., 'bw.wb', 'ffffff', 'tint-paint', 'c6ccd0', False, True, 0)


def roof():
    """What stands on a flat roof in the neighbourhood itself."""
    hut(1.7, 0, -1.6, 2.9, 2.5, 'ffffff', 'tint-paint')
    cooler(-2.2, 0, 1.6)
    cooler(-2.3, 0, -2.2)
    line((-1.2, .9), (2.6, 1.5), 0)
    for i in range(3):
        flue(-.6 + i * .5, 0, -2.6, 1. + .3 * (i % 2))
    aerial(2.7, 0, 2.3)


def roofs():
    """Another roof, with a vine frame and a water tank."""
    hut(-1.6, 0, -1.5, 2.7, 2.6, 'ffffff', 'tint-paint')
    tank(1.7, 0, -1.9)
    if lod < 2:
        for x in (-2.4, .1, 2.6):
            for z in (.7, 2.6):
                box('6b4630', x, 1.1, z, .12, 2.2, .12, 0, 'paint')
        for i in range(9 if not lod else 4):
            k = i * (5.4 / (8 if not lod else 3))
            box('7d5538', -2.6 + k, 2.26, 1.65, .09, .1, 2.6, 0, 'paint')
            box('dfeafa', -2.6 + k, 2.34, 1.65, .1, .06, 2.5, 0, 'snow')
        box('5a3a28', .1, .4, 1.6, 2., .1, 1.3, 0, 'paint')
        box('dfeafa', .1, .5, 1.6, 1.9, .12, 1.2, .03 if not lod else 0, 'snow')
    cooler(2.5, 0, .1)
    flue(.4, 0, -2.6)


pieces = [house, cottage, four, six, shops, tower, roof, roofs]
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 24
scene.cycles.device = 'CPU'
world = bpy.data.worlds.new('sky')
scene.world = world
world.light_settings.distance = 1.6
mats = {}
for k in KINDS:
    mats[k] = bpy.data.materials.new(k)
    mats[k].use_nodes = True
    mats[k].use_backface_culling = True
bpy.ops.mesh.primitive_plane_add(size=80)
ground = bpy.context.object
keep = []
total = 0
# Nobody ever stands close to the tall ones.
for piece, lod in [(p, l) for p in pieces for l in (0, 1, 2) if l or p not in (six, tower)]:
    if only and piece.__name__ not in only:
        continue
    parts.clear()
    # Every step of detail draws the same balconies, coolers and washing.
    rng = np.random.default_rng(100 + pieces.index(piece))
    piece()
    verts, faces, tones, kinds, smooth, least = [], [], [], [], [], []
    for v, f, tone, kind, sm, low in parts:
        n = len(verts)
        least += [low] * len(v)
        verts += [(p[0], -p[2], p[1]) for p in v]
        tones += [(*t, 1) for t in tone]
        for q in f:
            faces.append([n + i for i in q])
            kinds.append(KINDS.index(kind))
            smooth.append(sm)
    name = piece.__name__ + (f'-{lod}' if lod else '')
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
    k = .34 + .66 * np.clip(ao * 1.15, 0, 1)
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
bpy.data.objects.remove(ground)
bpy.ops.object.select_all(action='SELECT')
target.mkdir(parents=True, exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(target / 'skyline.glb'), export_format='GLB', export_yup=True, export_apply=True, export_texcoords=False, export_normals=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_materials='EXPORT', export_animations=False, export_skins=False, export_morph=False, use_selection=True)
print('Written', target / 'skyline.glb', total, 'triangles')
