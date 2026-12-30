"""A door of its own for every place the player can enter.

Run from anywhere with Blender 5.3 or its Python module:
    python tools/doors.py [output folder] [name ...]
Each place has a frame, name-f, that stays on the wall, and two leaves, name-l
and name-r. The street lies towards +z and the wall ends at z = 0. A leaf turns
about its own origin, which is its hinge. The gap is 1.9 m wide and 2.6 m tall,
and 2.6 by 2.3 m at the gas yard.
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import forge as _f
from forge import *

Z = -.17          # Where the leaves hang, inside the depth of the wall.
HALF = .95
T = .05


def slab(s, c, y0=.03, y1=2.56, x0=.012, x1=.935, z=Z, t=T, kind='plain', bevel=.008):
    box(c, s * (x0 + x1) / 2, (y0 + y1) / 2, z, x1 - x0, y1 - y0, t, bevel, kind)


def frame_(s, c, x0, x1, y0, y1, w=.05, z=Z + .03, t=.03, kind='plain'):
    """Four mitred strips around a panel."""
    for y in (y0, y1):
        box(c, s * (x0 + x1) / 2, y, z, x1 - x0 + w, w, t, .006, kind)
    for x in (x0, x1):
        box(c, s * x, (y0 + y1) / 2, z, w, y1 - y0, t, .006, kind)


def pane(s, c, x0, x1, y0, y1, z=Z + .028, kind='glow'):
    box(c, s * (x0 + x1) / 2, (y0 + y1) / 2, z, x1 - x0, y1 - y0, .006, 0, kind)
    # The same light on the inner face.
    box(c, s * (x0 + x1) / 2, (y0 + y1) / 2, 2 * Z - z, x1 - x0, y1 - y0, .006, 0, kind)


def knob(s, x, y, c=brass, r=.03):
    for d in (1, -1):
        cyl(c, s * x, y, Z + d * .045, .012, .05, 8, axis='z')
        ball(c, s * x, y, Z + d * .08, r, 12)


def bar(s, x, y0, y1, c=brass, r=.016, z=Z + .09):
    tube(c, [(s * x, y0, Z + .02), (s * x, y0 + .03, z), (s * x, y1 - .03, z), (s * x, y1, Z + .02)], r, 8, 4)


def back(s, c):
    """The inside of a door is plainer: a brace and a latch."""
    for y in (.4, 1.25, 2.2):
        box(c, s * .47, y, Z - .04, .86, .12, .03, .008)
    cyl(brass, s * .1, 1.12, Z - .045, .012, .05, 8, axis='z')
    ball(brass, s * .1, 1.12, Z - .08, .03, 12)


def post(c, y1=2.6, w=.13, d=.16, kind='plain', x=HALF + .065):
    for s in (-1, 1):
        box(c, s * x, y1 / 2, d / 2 - .06, w, y1, d, .012, kind)


def lintel(c, y=2.66, h=.14, d=.2, w=2.2, kind='plain'):
    box(c, 0, y, d / 2 - .06, w, h, d, .014, kind)


def step(c='b3a894', w=2.2):
    box(c, 0, .035, .1, w, .07, .42, .012, 'stone')


def half(s, points, z, c, depth=.02, kind='plain'):
    """The part of an outline that belongs to one leaf, cut at the middle line."""
    out = []
    n = len(points)
    for i in range(n):
        a, b = points[i], points[(i + 1) % n]
        if a[0] * s >= 0:
            out.append(a)
        if a[0] * b[0] < 0:
            t = a[0] / (a[0] - b[0])
            out.append((0., a[1] + t * (b[1] - a[1])))
    if len(out) > 2:
        panel(c, [(x + s * .008, y) for x, y in out], z, depth, kind)


# --- Bakery: oak planks, a sheaf of wheat, rolling pins for handles ---------
def bakery_f():
    step()
    for s in (-1, 1):
        for i in range(13):
            box(['b5562f', 'e3c58d', '8f3d26'][i % 3], s * 1.02, .1 + i * .2, .03, .15, .19, .1, .012, 'gloss')
    lintel(walnut, 2.67, .16, .24, 2.34)
    # One long barbari above the door.
    n = 26
    v = lambda u, w: (-.72 + 1.44 * u, 2.66 + .085 * cos(pi * w) * (1 - abs(2 * u - 1) ** 5), .17 + .075 * sin(pi * w) * (1 - abs(2 * u - 1) ** 6) - .014 * (abs((w * 5) % 1 - .5) < .16))
    sheet('cf8b45', v, n, 14, paint=lambda u, w: 'e2ab62' if abs((w * 5) % 1 - .5) < .2 else 'c07a38')
    for i in range(46):
        ball('f1e2b8', rng.uniform(-.62, .62), 2.66 + rng.uniform(-.05, .05), .242, .006, 5)


def bakery(s):
    for i in range(5):
        x = .1 + i * .183
        box(['9a6236', '8a5530', 'a56a3c'][(i + (s > 0)) % 3], s * x, 1.295, Z, .178, 2.53, T, .008, 'wood')
    pane(s, 'ffc06a', .17, .79, 1.5, 2.3)
    frame_(s, walnut, .15, .81, 1.48, 2.32, .06)
    for x in (.36, .59):
        box(walnut, s * x, 1.9, Z + .036, .025, .8, .02, .004)
    box(walnut, s * .48, 1.9, Z + .036, .62, .025, .02, .004)
    for y in (.32, 1.2, 2.44):
        box(iron, s * .56, y, Z + .034, .7, .05, .014, .005)
        tube(iron, [(s * p[0], p[1], p[2]) for p in spiral(.21, y, Z + .04, .06, 1., 0, 1, 9)], .009, 5, 0)
        for x in (.36, .62, .86):
            ball(iron, s * x, y, Z + .043, .014, 6)
    for k in range(5):
        a = (k - 2) * .17
        top = (s * (.48 + .4 * sin(a)), .52 + .5 * cos(a))
        tube('d9a648', [(s * .48, .5, Z + .04), ((s * .48 + top[0]) / 2, .5 + .2, Z + .05), (*top, Z + .045)], .007, 5, 4)
        for j in range(5):
            for e in (-1, 1):
                q = 1 - j * .1
                x, y = s * (.48 + (.4 * q) * sin(a)) + e * .016, .52 + .5 * q * cos(a)
                ball('e9bd5c', x, y, Z + .052, .017, 6, 1.6)
    tube(red, arc(s * .48, .6, Z + .055, .05, 0, tau, 13, .018), .009, 5, 0)
    cyl('d9b482', s * .075, 1.28, Z + .1, .032, .3, 14, 'wood')
    for y in (1.08, 1.48):
        cyl(walnut, s * .075, y, Z + .1, .016, .1, 10, 'wood')
        box(iron, s * .075, y, Z + .05, .02, .02, .09)
    back(s, walnut)


# --- School: two giant pencils and a ruler -----------------------------------
def school_f():
    step('8d97a3')
    for s, c in ((-1, 'd8433c'), (1, '2f6fc0')):
        lathe([c, c, 'e6c08c', 'e6c08c', c, c], s * 1.03, 0, .03, [(.085, .3), (.085, 2.24), (.085, 2.241), (.03, 2.52), (.029, 2.521), (.0, 2.62)], 6, 'gloss')
        lathe([galv] * 4 + ['e58a90'] * 4, s * 1.03, 0, .03, [(.09, .18), (.094, .2), (.094, .28), (.09, .3), (.088, .02), (.088, .1), (.084, .18), (.0, .18)], 12)
    box('e9c34f', 0, 2.68, .05, 2.3, .15, .1, .01, 'gloss')
    for i in range(45):
        h = .07 if i % 10 == 0 else .05 if i % 5 == 0 else .03
        box(dark, -1.1 + i * .05, 2.755 - h / 2, .102, .006, h, .004)
    tube(iron, [(1.24, 2.5, .02), (1.24, 2.56, .2), (1.24, 2.5, .27)], .012, 6, 4)
    lathe(brass, 1.24, 2.26, .27, [(.11, 0), (.095, .03), (.07, .12), (.045, .19), (.0, .21)], 16)
    ball(iron, 1.24, 2.25, .27, .022, 8)


def school(s):
    c = '2b7fb5' if s < 0 else '2f8f7a'
    slab(s, c, kind='gloss')
    for i in range(2):
        for j in range(3):
            x0, y0 = .16 + i * .34, 1.42 + j * .345
            pane(s, 'ffe2a0', x0, x0 + .29, y0, y0 + .3)
            frame_(s, 'f2efe4', x0, x0 + .29, y0, y0 + .3, .03)
    shapes = [('e9b53a', [(.1 * cos(a), .1 * sin(a)) for a in np.linspace(0, tau, 21)[:-1]]), ('d8433c', [(-.11, -.09), (.11, -.09), (0, .11)]), ('f2efe4', star(0, 0, .12, 5, .45, pi / 2)), ('e58a3a', [(-.09, -.09), (.09, -.09), (.09, .09), (-.09, .09)])]
    for k, (y, x) in enumerate(((.36, .3), (.36, .68), (.84, .3), (.84, .68))):
        frame_(s, 'f2efe4', x - .16, x + .16, y - .19, y + .19, .02)
        c2, p = shapes[(k + (s > 0) * 2) % 4]
        panel(c2, [(s * x + q[0], y + q[1]) for q in p], Z + .055, .03, 'gloss')
    box(brass, s * .5, 1.16, Z + .03, .7, .09, .008, .003)
    lathe(['e9b53a', 'e9b53a', 'e6c08c', dark, dark], s * .08, .95, Z + .09, [(.022, 0), (.022, .42), (.007, .49), (.006, .491), (0, .51)], 6, 'gloss')
    for y in (1.0, 1.32):
        box(iron, s * .08, y, Z + .05, .018, .018, .08)
    back(s, 'f2efe4')


# --- Clinic: a heartbeat runs across both leaves -----------------------------
def clinic_f():
    step('c9d3d6')
    post('dfe8ea', kind='gloss')
    lintel('dfe8ea', 2.67, .16, .18, 2.32, 'gloss')
    cyl(white, 0, 2.6, .16, .17, .05, 32, axis='z')
    ring(galv, 0, 2.6, .185, .17, .012, 28)
    a = np.linspace(.75, tau - .75, 22)
    outer = [(.115 * cos(t), 2.6 + .115 * sin(t)) for t in a]
    inner = [(.035 + .092 * cos(t), 2.6 + .092 * sin(t)) for t in np.linspace(tau - 1.0, 1.0, 22)]
    pts = outer + inner
    m = len(a)
    add([(x, y, .2) for x, y in pts], [(i, i + 1, 2 * m - 2 - i, 2 * m - 1 - i) for i in range(m - 1)], 'd32a2a', 'glow')
    for s in (-1, 1):
        lathe('9fe8d8', s * 1.02, 2.2, .1, [(.03, 0), (.045, .02), (.045, .16), (.03, .18)], 12, 'glow')
        box(galv, s * 1.02, 2.17, .08, .08, .03, .08)


def clinic(s):
    slab(s, 'eef3f3', kind='gloss')
    cyl('bfeaf2', s * .48, 1.76, Z, .235, T + .012, 28, 'glow', 'z')
    for d in (1, -1):
        ring(galv, s * .48, 1.76, Z + d * .034, .25, .024, 28)
        for i in range(8):
            ball(iron, s * .48 + .25 * cos(i * tau / 8), 1.76 + .25 * sin(i * tau / 8), Z + d * .056, .009, 6)
    box(galv, s * .475, .22, Z + .03, .86, .36, .008, .003)
    box('86c5c9', s * .475, 2.32, Z + .029, .92, .1, .006, 0, 'gloss')
    beat = [(-.92, 0), (-.62, 0), (-.56, .06), (-.5, 0), (-.4, 0), (-.34, -.08), (-.26, .3), (-.17, -.18), (-.1, 0), (0, 0)]
    if s > 0:
        beat = [(0, 0), (.12, 0), (.18, .07), (.25, 0), (.36, 0), (.42, -.08), (.5, .34), (.59, -.2), (.66, 0), (.92, 0)]
    tube('d32a2a', [(x + s * .006, 1.05 + y * .8, Z + .036) for x, y in beat], .014, 6, 0, 'gloss')
    for d in (1, -1):
        tube(galv, [(s * .08, .72, Z), (s * .08, .72, Z + d * .08), (s * .84, .72, Z + d * .08), (s * .84, .72, Z)], .018, 8, 0)


# --- Pharmacy: glass, a serpent on each handle, jars above -------------------
def pharmacy_f():
    step('b9cfc4')
    post('1f6b4f', kind='gloss')
    lintel('1f6b4f', 2.62, .07, .3, 2.3, 'gloss')
    jars = ['e0553f', 'e8b23c', '3fae8a', '4a86d8', 'b05cc0', '3fae8a', 'e8b23c']
    for i, c in enumerate(jars):
        x = -.84 + i * .28
        k = [1, .8, 1.15][i % 3]
        lathe([c] * 6 + [brass] * 4, x, 2.655, .12, [(.04 * k, 0), (.075 * k, .015), (.08 * k, .06), (.06 * k, .12 * k), (.035, .14 * k), (.035, .165 * k), (.045, .165 * k), (.045, .185 * k), (.015, .2 * k), (0, .225 * k)], 12, 'glow' if i % 2 == 0 else 'gloss')
    for s in (-1, 1):
        for y in (.12, 1.3, 2.45):
            box(brass, s * 1.02, y, .035, .16, .04, .16, .008)


def pharmacy(s):
    slab(s, '236f54', kind='gloss')
    pane(s, 'd4f2d8', .2, .82, .98, 2.36)
    frame_(s, brass, .19, .83, .97, 2.37, .025)
    # Etched lattice of small lozenges.
    for i in range(5):
        y = 1.12 + i * .275
        for x in (.36, .66):
            tube('8fc9a4', [(s * x, y - .11, Z + .034), (s * (x + .1), y, Z + .034), (s * x, y + .11, Z + .034), (s * (x - .1), y, Z + .034), (s * x, y - .11, Z + .034)], .005, 4, 0)
    frame_(s, '3c8f6e', .2, .82, .2, .8, .03)
    for k in range(6):
        a = k * tau / 6
        ball('3c8f6e', s * .51 + .1 * cos(a), .5 + .1 * sin(a), Z + .03, .05, 8, 1., .5)
    ball(brass, s * .51, .5, Z + .045, .03, 8)
    bar(s, .085, .85, 1.75, brass, .014, Z + .11)
    t = np.linspace(0, 1, 40)
    tube('3f9c5f', [(s * .085 + .04 * cos(q * 5 * tau), .92 + .7 * q, Z + .11 + .04 * sin(q * 5 * tau)) for q in t] + [(s * .16, 1.69, Z + .16)], .014, 7, 0, 'gloss')
    ball('3f9c5f', s * .175, 1.7, Z + .165, .026, 8, .7, 1., 'gloss')
    ball('ffd23f', s * .185, 1.71, Z + .185, .006, 5, 1., 1., 'glow')
    back(s, '1a5741')


# --- Power station: do not touch ----------------------------------------------
def power_f():
    step('6f7880')
    post('4b555d', w=.3, x=1.28)
    lintel('4b555d', 2.68, .18, .22, 2.98)
    for s in (-1, 1):
        for i in range(6):
            r = .085 if i % 2 == 0 else .05
            cyl('7a3f22', s * 1.27, 2.86 + i * .035, .06, r, .035, 14, 'gloss')
        tube(copper, [(s * 1.27, 3.08, .06), (s * .85, 2.98, .1), (s * .3, 2.95, .1), (0, 2.96, .1)], .014, 6, 5)
        for i in range(9):
            ball(galv, s * 1.27, .2 + i * .28, .105, .016, 6)
    lathe('ff4a2a', 0, 2.77, .1, [(.055, 0), (.06, .06), (.04, .12), (0, .14)], 12, 'glow')
    for k in range(6):
        a = k * tau / 6
        tube(iron, [(.075 * cos(a), 2.77, .1 + .075 * sin(a)), (.075 * cos(a), 2.87, .1 + .075 * sin(a)), (0, 2.94, .1)], .006, 4, 3)


def power(s):
    slab(s, '7d8a92')
    for i in range(6):
        box('5a656d', s * .5, 1.98 + i * .075, Z + .035, .62, .05, .014, 0, turn=rot('X', .5))
    frame_(s, '5f6a72', .17, .83, 1.92, 2.44, .04)
    for i in range(6):
        x0, x1 = .02 + i * .155, .02 + (i + 1) * .155
        c = 'e9b824' if i % 2 else dark
        panel(c, [(s * a, b) for a, b in (((x0, .08), (x1, .08), (min(.93, x1 + .1), .36), (x0 + .1 if x0 + .1 < .93 else .93, .36)) if s > 0 else ((x1, .08), (x0, .08), (x0 + .1 if x0 + .1 < .93 else .93, .36), (min(.93, x1 + .1), .36)))], Z + .034, .006, 'gloss')
    tri = [(-.42, .72), (.42, .72), (0, 1.5)]
    half(s, tri, Z + .045, 'e9b824', .02, 'gloss')
    half(s, [(-.31, .78), (.31, .78), (0, 1.36)], Z + .052, 'f6cf4a', .01, 'gloss')
    bolt = [(.05, 1.26), (-.11, 1.0), (-.01, 1.0), (-.06, .8), (.12, 1.07), (.02, 1.07)]
    half(s, bolt, Z + .062, dark, .012)
    for y in (.5, 1.6, 2.5):
        for x in (.08, .9):
            ball(galv, s * x, y, Z + .03, .015, 6)
    ring(red, s * .7, 1.2, Z + .1, .1, .014, 18, 'gloss')
    for k in range(3):
        tube(red, [(s * .7 + .1 * cos(k * tau / 3 + .5), 1.2 + .1 * sin(k * tau / 3 + .5), Z + .1), (s * .7, 1.2, Z + .1)], .009, 5, 0, 'gloss')
    cyl(iron, s * .7, 1.2, Z + .06, .02, .09, 8, axis='z')
    back(s, '5f6a72')


# --- Warehouse: sheet steel on a rail -----------------------------------------
def warehouse_f():
    step('767d82')
    post('5b4238', w=.14, d=.2)
    lintel('5b4238', 2.68, .12, .2, 2.5)
    box(iron, 0, 2.56, -.1, 3.7, .05, .03)
    for s in (-1, 1):
        for i in range(10):
            ball('7a5a48', s * 1.015, .16 + i * .26, .142, .014, 6)
        lathe(['e9b824', 'e9b824', dark, dark, 'e9b824', 'e9b824', dark, dark, 'e9b824'], s * 1.24, 0, .3, [(.07, 0), (.07, .2), (.0705, .2), (.0705, .36), (.071, .36), (.071, .54), (.07, .54), (.06, .7), (0, .72)], 14, 'gloss')
    for i in range(3):
        tube(iron, [(-.4 + i * .4, 2.74, .1), (-.4 + i * .4, 2.8, .25), (-.4 + i * .4, 2.72, .3)], .01, 5, 3)
        lathe('ffd79a', -.4 + i * .4, 2.6, .3, [(.05, 0), (.055, .05), (.02, .12)], 10, 'glow')


def warehouse(s):
    n = 23
    sheet('7f8b91', lambda u, v: (s * (.012 + .92 * u) if s > 0 else s * (.932 - .92 * u), .04 + 2.46 * v, Z + .02 * cos(u * n * pi)), n * 2, 2)
    for y in (.1, 1.27, 2.44):
        box('6a4a3c', s * .47, y, Z + .035, .92, .1, .03, .006)
    for y0, y1 in ((.1, 1.27), (2.44, 1.27)):
        a = np.arctan2(y1 - y0, s * .84)
        box('6a4a3c', s * .47, (y0 + y1) / 2, Z + .035, hypot(.84, y1 - y0), .07, .024, .005, turn=rot('Z', a))
    for x in (.05, .89):
        box('6a4a3c', s * x, 1.27, Z + .036, .07, 2.4, .03, .006)
        for y in (.1, 1.27, 2.44):
            ball(galv, s * x, y, Z + .056, .013, 6)
    for x in (.22, .72):
        cyl(iron, s * x, 2.6, Z + .07, .055, .03, 14, axis='z')
        box(iron, s * x, 2.53, Z + .07, .05, .14, .02)
    bar(s, .14, .95, 1.4, iron, .016)
    if s < 0:
        for i in range(8):
            t = i / 7
            ring(galv, -.14 + .28 * t, 1.18 - .09 * sin(pi * t), Z + .115 + .012 * (i % 2), .022, .006, 10)
    else:
        box(brass, .0, 1.03, Z + .125, .1, .09, .035, .01)
        tube(galv, arc(0, 1.075, Z + .125, .035, 0, pi, 9, .05), .009, 6, 0)


# --- Teahouse: carved walnut and coloured glass -------------------------------
def teahouse_f():
    step('a98a6a')
    for s in (-1, 1):
        lathe(walnut, s * 1.04, .06, .05, [(.1, 0), (.1, .12), (.07, .16), (.085, .24), (.06, .3), (.055, 1.2), (.07, 1.3), (.06, 1.36), (.055, 2.05), (.09, 2.12), (.07, 2.2), (.11, 2.36), (.12, 2.5)], 12, 'wood')
        for k in range(6):
            tube(brass, [(s * 1.04 + .064 * cos(k * tau / 6 + q * 3), .4 + q * .75, .05 + .064 * sin(k * tau / 6 + q * 3)) for q in np.linspace(0, 1, 8)], .006, 4, 0)
    lintel(walnut, 2.65, .1, .26, 2.36, 'wood')
    for i in range(13):
        x = -.9 + i * .15
        tube(walnut, [(x - .07, 2.6, .15), (x - .055, 2.52, .15), (x, 2.48, .15), (x + .055, 2.52, .15), (x + .07, 2.6, .15)], .012, 5, 2, 'wood')
    for i, c in enumerate(('e0453a', 'f0b53c', '38a58a', '4a7fd8', 'e0453a')):
        x = -.8 + i * .4
        tube(iron, [(x, 2.6, .2), (x, 2.46, .2)], .004, 4, 0)
        lathe([brass, c, c, brass], x, 2.3, .2, [(.02, 0), (.05, .04), (.045, .12), (.015, .16)], 8, 'glow')


def teahouse(s):
    slab(s, '6e3f24', kind='wood')
    frame_(s, walnut, .13, .82, 1.32, 2.42, .06, kind='wood')
    tones = ['d8432f', 'f0a92e', '2f9f8a', '3a6fd0', 'e8dcc0', '8a3fa0']
    # An orosi: stars and kites of glass in a lattice.
    for i in range(3):
        for j in range(5):
            x, y = .245 + i * .23, 1.44 + j * .215
            panel(tones[(i + 2 * j) % 6], [(s * x + p[0], y + p[1]) for p in star(0, 0, .092, 8, .72, pi / 8)], Z + .034, .008, 'glow')
            tube(walnut, [(s * x + p[0], y + p[1], Z + .04) for p in [*star(0, 0, .1, 8, .72, pi / 8), star(0, 0, .1, 8, .72, pi / 8)[0]]], .007, 4, 0, 'wood')
            if i < 2 and j < 4:
                panel(tones[(i + j + 3) % 6], [(s * (x + .115) + p[0], y + .107 + p[1]) for p in star(0, 0, .05, 4, .6, 0)], Z + .034, .008, 'glow')
    # A samovar in brass, half on each leaf.
    pot_ = [(.0, .3), (.15, .3), (.12, .36), (.07, .42), (.15, .5), (.21, .66), (.2, .8), (.13, .9), (.08, .94), (.1, 1.0), (.06, 1.06), (.02, 1.12), (0, 1.12)]
    pts = [(s * x + s * .008, y) for x, y in pot_]
    panel(brass, pts if s > 0 else list(reversed(pts)), Z + .055, .03)
    tube(brass, [(s * .2, .8, Z + .06), (s * .3, .84, Z + .07), (s * .29, .7, Z + .07), (s * .21, .66, Z + .06)], .012, 6, 5)
    tube('f0cf80', [(s * .01, .56, Z + .058), (s * .17, .56, Z + .058)], .006, 4, 0)
    for y in (.2, 1.2):
        for x in (.3, .45, .6, .75, .88):
            ball(brass, s * x, y, Z + .03, .02, 8)
    # Two knockers: a heavy bar for men, a light ring for women.
    if s < 0:
        box(iron, -.36, 1.02, Z + .06, .04, .2, .03, .008)
        cyl(brass, -.36, 1.12, Z + .05, .035, .03, 12, axis='z')
    else:
        ring(iron, .36, 1.03, Z + .06, .07, .012, 16)
        cyl(brass, .36, 1.1, Z + .05, .035, .03, 12, axis='z')
    back(s, walnut)


# --- Workshop: one gear, two spanners -------------------------------------------
def workshop_f():
    step('6d7076')
    post('37505f', w=.14)
    lintel('37505f', 2.68, .14, .2, 2.4)
    for s in (-1, 1):
        for i in range(3):
            y = .13 + i * .24
            lathe('15161a', s * 1.28, y - .1, .3, [(.13, 0), (.24, .0), (.27, .05), (.27, .15), (.24, .2), (.13, .2), (.13, 0)], 20)
        for i in range(4):
            box(['e9b824', dark][i % 2], s * 1.015, 1.2 + i * .12, .105, .14, .115, .01)
    tube(galv, [(-1.02, 2.75, .1), (-1.02, 2.9, .1), (.7, 2.9, .1), (.7, 2.78, .3)], .024, 8, 0)
    lathe('ffe2b0', .7, 2.58, .3, [(.13, 0), (.1, .09), (.03, .16)], 14, 'glow')
    lathe('37505f', .7, 2.6, .3, [(.15, 0), (.11, .1), (.035, .18), (0, .19)], 14)


def workshop(s):
    slab(s, '4d7a86')
    for x in (.12, .35, .6, .83):
        box('3c636e', s * x, 1.3, Z + .03, .025, 2.46, .02, .004)
    for i in range(3):
        for j in range(2):
            x0 = .15 + i * .235
            pane(s, 'ffd9a0' if (i + j + (s > 0)) % 4 else '6a7f8a', x0, x0 + .19, 1.75 + j * .36, 2.07 + j * .36)
            frame_(s, '2b4852', x0, x0 + .19, 1.75 + j * .36, 2.07 + j * .36, .022)
    gear, n = [], 14
    for i in range(n):
        a = tau * (i + .5) / n
        for d, r in ((-.16, .4), (-.09, .47), (.09, .47), (.16, .4)):
            gear.append((r * cos(a + d), 1.05 + r * sin(a + d)))
    half(s, gear, Z + .06, galv, .035)
    half(s, [(.27 * cos(a), 1.05 + .27 * sin(a)) for a in np.linspace(.05, tau + .05, 29)[:-1]], Z + .066, '59666e', .01)
    half(s, [(.12 * cos(a), 1.05 + .12 * sin(a)) for a in np.linspace(.05, tau + .05, 21)[:-1]], Z + .085, brass, .03)
    # A spanner is the handle.
    x = s * .62
    box('c9d2d6', x, 1.05, Z + .1, .035, .42, .016, .006, 'metal')
    for y, o in ((1.3, pi / 2), (.8, -pi / 2)):
        tube('c9d2d6', arc(x, y, Z + .1, .042, o + .7, o + tau - .7, 10), .014, 6, 0, 'metal')
        box(iron, x, 1.05 + .15 * (1 if y > 1 else -1), Z + .06, .02, .02, .08)
    box('3c636e', s * .47, .3, Z + .03, .8, .36, .012, .004)
    for i in range(5):
        ball(dark, s * (.15 + i * .16), .46, Z + .035, .012, 6)
    back(s, '3c636e')


# --- Granny's house: old turquoise wood, tiles, geraniums ------------------------
def nane_f():
    step('b8a285')
    blue = ['2f7fa8', '3fa9a0', 'e8dcc0', '1f4f86']
    for s in (-1, 1):
        for i in range(12):
            x, y = s * 1.05, .14 + i * .21
            box(blue[i % 2 * 3], x, y, .02, .19, .2, .05, .006, 'gloss')
            panel(blue[2 - i % 2], [(x + p[0], y + p[1]) for p in star(0, 0, .075, 4, .55, 0)], .052, .012, 'gloss')
            ball('e0a63c', x, y, .053, .016, 6, 1., .5)
        # The seats where neighbours wait beside the door.
        box('a8825e', s * 1.38, .2, .22, .42, .4, .42, .02, 'stone')
        box('c9b08a', s * 1.38, .42, .22, .46, .05, .46, .015, 'stone')
        pot(s * 1.46, .445, .15, 1.05, clay, True, False)
        pot(s * 1.28, .445, .3, .7, '3fa9a0', True, False)
    n = 9
    for i in range(n):
        x = -.96 + i * .24
        box(blue[(i % 2) * 3], x, 2.68, .02, .235, .17, .05, .006, 'gloss')
        panel(blue[2], [(x + p[0], 2.68 + p[1]) for p in star(0, 0, .07, 8, .7, 0)], .054, .014, 'gloss')
        ball('c8483f', x, 2.68, .056, .02, 6, 1., .5)
    snow(1.38, .44, .1, .3, .12, .03)


def nane(s):
    for i in range(4):
        box(['2f8f95', '3a9c9d', '2a7f88'][(i * 2 + (s > 0)) % 3], s * (.125 + i * .228), 1.295, Z, .224, 2.53, T, .01)
    for y in (.3, .82, 1.75, 2.3):
        box('246f78', s * .47, y, Z + .035, .9, .11, .022, .006)
        for i in range(6):
            lathe(brass, s * (.09 + i * .152), y, Z + .044, [(.034, 0), (.03, .012), (.012, .03), (0, .034)], 8, turn=rot('X', pi / 2))
    # A star of girih that closes with the door.
    for r, c, z in ((.36, '1d5f69', .034), (.31, '3fa9a0', .046), (.2, 'e0b45a', .056), (.13, '246f78', .066)):
        half(s, [(x, y) for x, y in star(0, 1.28, r, 8, .72, pi / 8)], Z + z, c, .012)
    if s < 0:
        box(iron, -.52, 1.3, Z + .07, .035, .2, .03, .008)
        cyl(iron, -.52, 1.42, Z + .05, .04, .04, 12, axis='z')
        cyl(iron, -.52, 1.17, Z + .045, .025, .03, 8, axis='z')
    else:
        cyl(iron, .52, 1.42, Z + .05, .04, .04, 12, axis='z')
        ring(iron, .52, 1.32, Z + .068, .085, .013, 18)
    # Someone hung a wreath of wild rue against the evil eye.
    if s > 0:
        for i in range(22):
            a = i * tau / 22
            ball(['6b8f3f', 'a8593a', 'e0a63c'][i % 3], .52 + .11 * cos(a), 2.02 + .11 * sin(a), Z + .05, .021, 6)
        cyl('2f6fc0', .52, 2.02, Z + .045, .045, .02, 14, 'gloss', 'z')
        cyl(white, .52, 2.02, Z + .057, .024, .008, 12, axis='z')
        cyl(dark, .52, 2.02, Z + .063, .011, .006, 10, axis='z')
    back(s, '246f78')


# --- Radio: quilted leather, half a record on each side ---------------------------
def radio_f():
    step('5b5566')
    post('2b2836', kind='gloss')
    lintel('2b2836', 2.67, .17, .2, 2.32, 'gloss')
    bars = [2, 4, 3, 5, 6, 4, 7, 5, 6, 3, 5, 4, 2, 3, 1]
    for i, k in enumerate(bars):
        for j in range(k):
            box(['3fe0a0', '3fe0a0', '9be04a', 'f0d03c', 'f0953c', 'f0503c', 'f0503c'][j], -.7 + i * .1, 2.605 + j * .021, .143, .075, .014, .006, 0, 'glow')
    tube(galv, [(.95, 2.74, .06), (1.02, 3.2, .06)], .009, 6, 0)
    ball('f0503c', 1.02, 3.22, .06, .022, 8, 1., 1., 'glow')
    for s in (-1, 1):
        for i in range(3):
            tube(galv, arc(1.02, 3.22, .06, .07 + .05 * i, (.15 if s > 0 else pi - .5), (.5 if s > 0 else pi - .15), 5), .005, 4, 0)
        cyl('15131b', s * 1.015, 1.5, .105, .055, .03, 16, axis='z')
        cyl('15131b', s * 1.015, 1.32, .105, .035, .03, 14, axis='z')
        ring(galv, s * 1.015, 1.5, .12, .056, .006, 16)


def radio(s):
    slab(s, '4a3570', t=.04)
    # Tufted leather. Buttons pull it down.
    nx, ny = 36, 96
    def fn(u, v):
        x, y = .03 + .89 * u, .05 + 2.49 * v
        p, q = x / .18, y / .18
        a, b = (p + q) % 1, (p - q) % 1
        puff = (sin(pi * a) * sin(pi * b)) ** .45
        edge = min(1, 14 * min(u, 1 - u)) * min(1, 36 * min(v, 1 - v))
        return (s * x if s > 0 else -(.95 - x), y, Z + .02 + .045 * puff * edge)
    sheet('5d428c', fn, nx, ny, 'cloth', both=False)
    for i in range(6):
        for j in range(28):
            if (i + j) % 2 == 0:
                x, y = .09 * i + (.09 if i else .09), .09 * j + .09
                if x < .9 and y < 2.5 and hypot(x, y - 1.25) > .46:
                    ball(brass, s * (x if s > 0 else .95 - x), y, Z + .03, .013, 6)
    disc = lambda r: [(r * cos(a), 1.25 + r * sin(a)) for a in np.linspace(.04, tau + .04, 41)[:-1]]
    half(s, disc(.42), Z + .085, '101014', .05, 'gloss')
    for r in (.38, .33, .28, .23):
        tube('2c2c34', [(s * .008 + p[0], p[1], Z + .087) for p in arc(0, 1.25, 0, r, -pi / 2 if s > 0 else pi / 2, pi / 2 if s > 0 else pi * 1.5, 18)], .005, 4, 0, 'gloss')
    half(s, disc(.16), Z + .092, 'f0893c', .01, 'gloss')
    half(s, disc(.05), Z + .097, white, .01)
    bar(s, .56, 1.05, 1.45, galv, .015, Z + .13)
    pane(s, 'e6c8ff', .3, .66, 2.02, 2.32, Z + .066)
    frame_(s, galv, .3, .66, 2.02, 2.32, .035, Z + .07)


# --- Greenhouse: white iron and climbing roses ---------------------------------------
def vine(pts, n, flower, seed, r=.012):
    g = np.random.default_rng(seed)
    line = curve(pts, 8)
    tube('4a6b35', line, r, 5, 0, taper=.6)
    for i in range(n):
        q = line[int(g.uniform(0, len(line) - 1))]
        a, l = g.uniform(0, tau), g.uniform(.05, .085)
        d = np.array((cos(a), sin(a), 0))
        e = np.array((-d[1], d[0], 0))
        c = q + d * l
        add([q + (0, 0, .01), q + d * l * .5 + e * l * .32 + (0, 0, .02), c + (0, 0, .012), q + d * l * .5 - e * l * .32 + (0, 0, .02)], [(0, 3, 2, 1)], ['3f7a42', '5b9a4a', '78b558', '4c8a45'], 'paint', True)
        if i % 4 == 0:
            for k in range(5):
                b = k * tau / 5
                ball(flower, *(q + d * .03 + (.02 * cos(b), .02 * sin(b), .03)), .019, 6, 1., .7)
            ball('f4cf5a', *(q + d * .03 + (0, 0, .045)), .011, 5)


def greenhouse_f():
    step('a9b5a0')
    post('e9efe6', w=.08, x=.99, kind='gloss')
    lintel('e9efe6', 2.65, .08, .14, 2.16, 'gloss')
    for s in (-1, 1):
        for i in range(9):
            tube('e9efe6', [(s * 1.05, .1 + i * .29, .03), (s * 1.33, .1 + i * .29 + .28, .03)], .009, 4, 0, 'gloss')
            tube('e9efe6', [(s * 1.33, .1 + i * .29, .03), (s * 1.05, .1 + i * .29 + .28, .03)], .009, 4, 0, 'gloss')
        vine([(s * 1.2, .02, .06), (s * 1.1, .6, .07), (s * 1.28, 1.2, .07), (s * 1.08, 1.8, .07), (s * 1.18, 2.4, .08), (s * .8, 2.7, .1), (s * .2, 2.74, .11)], 52, 'e2607a' if s < 0 else 'f0a0b0', 3 + s)
    pot(-1.36, .0, .3, 1.6, clay, True, False)
    pot(1.38, .0, .3, 1.4, 'e9efe6', True, False)


def greenhouse(s):
    for x in (.03, .915):
        box('e9efe6', s * x, 1.295, Z, .045, 2.53, .045, .006, 'gloss')
    for y in (.05, .72, 1.42, 2.02, 2.54):
        box('e9efe6', s * .47, y, Z, .9, .04, .04, .006, 'gloss')
    box('e9efe6', s * .47, 1.63, Z, .026, 1.8, .03, .004, 'gloss')
    for i, (y0, y1) in enumerate(((.74, 1.4), (1.44, 2.0), (2.04, 2.52))):
        for x0, x1 in ((.055, .455), (.485, .89)):
            pane(s, ['cfe9a8', 'dff0bc', 'bfe0a0'][(i + int(x0 > .2)) % 3], x0, x1, y0, y1, Z + .004)
    box('7fa07a', s * .47, .385, Z, .84, .62, .02, .004, 'gloss')
    for k in range(5):
        a = pi * (k + .5) / 5
        tube('e9efe6', [(s * .47, .12, Z + .016), (s * .47 + .17 * cos(a), .12 + .24 * sin(a), Z + .03), (s * .47 + .32 * cos(a), .12 + .46 * sin(a), Z + .018)], .01, 5, 5, 'gloss')
    vine([(s * .9, .1, Z + .04), (s * .8, .7, Z + .05), (s * .88, 1.3, Z + .05), (s * .6, 1.9, Z + .05), (s * .75, 2.4, Z + .05)], 26, 'f4f0e6', 9 + s, .008)
    bar(s, .075, 1.0, 1.35, 'b98a3c', .013)


# --- Bath: copper, tiles, and Lady Sun ------------------------------------------------
def bath_f():
    step('8fb0b2')
    tile = ['2f8fa8', 'e8e2cc', '1f5f8a', '57b5ae']
    for s in (-1, 1):
        for i in range(17):
            for j in range(2):
                box(tile[(i + j) % 4], s * (1.0 + j * .125), .13 + i * .15, .02, .12, .145, .05, .006, 'gloss')
        # Red bath cloths on a peg.
        box(walnut, s * 1.42, 1.86, .05, .3, .05, .05, .01, 'wood')
        for k in range(2):
            c = ['b83a3a', 'd9d0ba'][k]
            sheet(c, lambda u, v: (s * 1.42 - .13 + k * .14 + .115 * u, 1.86 - .62 * v - .02 * sin(u * 5), .085 + .012 * sin(u * 14 + v * 3)), 10, 8, 'cloth', paint=lambda u, v, c=c, k=k: ['f0e6d2', '7a2430'][k] if .82 < v < .88 or .9 < v < .93 else c)
    for i in range(14):
        a = pi * (.06 + .88 * (i + .5) / 14)
        box(tile[i % 4], 1.09 * cos(a), 2.6 + .19 * sin(a), .035, .19, .1, .06, .008, 'gloss', rot('Z', np.arctan2(-.19 * cos(a), 1.09 * sin(a))))


def bath(s):
    slab(s, 'b5703f', kind='metal')
    for y in (.12, 1.0, 2.5):
        box('8f5530', s * .47, y, Z + .03, .9, .07, .014, .005, 'metal')
        for i in range(7):
            ball('d9a05a', s * (.08 + i * .13), y, Z + .038, .013, 6, kind='metal')
    # The lady of the sun wakes when both leaves meet.
    c0, r0 = 1.76, .24
    for i in range(16):
        a = tau * (i + .5) / 16
        l = .47 if i % 2 else .4
        ray = [((r0 - .02) * cos(a - .13), c0 + (r0 - .02) * sin(a - .13)), (l * cos(a), c0 + l * sin(a)), ((r0 - .02) * cos(a + .13), c0 + (r0 - .02) * sin(a + .13))]
        if cos(a) * s > 0:
            panel(['e9b84a', 'd08a35'][i % 2], ray, Z + .045, .018, 'metal')
    v = lambda u, w: (s * (r0 * sin(pi * w / 2 * 1.0) * max(0, cos(pi * (u - .5)))) + s * .006, c0 + r0 * sin(pi * (u - .5)), Z + .03 + .07 * cos(pi * w / 2) * max(0, cos(pi * (u - .5))) ** .6)
    sheet('f0cf8a', v if s > 0 else (lambda u, w: v(1 - u, w)), 14, 8, 'gloss', both=False)
    tube('5a2f1f', [(s * p, q, Z + z) for p, q, z in ((.04, c0 + .075, .1), (.085, c0 + .1, .093), (.14, c0 + .07, .078))], .009, 5, 4)
    ball(white, s * .085, c0 + .035, Z + .087, .026, 10, .6, .5)
    ball('3a2018', s * .085, c0 + .035, Z + .1, .012, 8)
    ball('d9776a', s * .13, c0 - .05, Z + .073, .028, 8, .7, .4)
    tube('b8433a', [(s * .004, c0 - .105, Z + .098), (s * .04, c0 - .1, Z + .093), (s * .065, c0 - .08, Z + .087)], .01, 5, 4)
    cyl('ffdca0', s * .5, .56, Z, .15, T + .014, 22, 'glow', 'z')
    ring('8f5530', s * .5, .56, Z + .036, .16, .02, 22, 'metal')
    bar(s, .08, .98, 1.32, brass, .016)
    back(s, '8f5530')


# --- Heating office: the biggest coat in town --------------------------------------------
def office_f():
    step('9a958c', 2.7)
    for s in (-1, 1):
        x = s * 1.2
        box(stone, x, .15, .2, .4, .3, .4, .02)
        lathe(stone, x, .3, .2, [(.17, 0), (.17, .05), (.14, .09), (.13, .14), (.115, 1.9), (.13, 1.95), (.15, 2.0), (.13, 2.05)], 20)
        box(stone, x, 2.43, .2, .4, .16, .4, .02)
        for i in range(10):
            a = tau * i / 10
            tube('a8957a', [(x + .131 * cos(a), .5, .2 + .131 * sin(a)), (x + .118 * cos(a), 2.15, .2 + .118 * sin(a))], .008, 4, 0, 'stone')
    box(stone, 0, 2.6, .18, 2.9, .16, .44, .02)
    box('b7a283', 0, 2.71, .2, 3.02, .07, .5, .015)
    snow(0, 2.745, .2, 2.95, .46, .07)
    # The collar stands open over the doorway.
    for s in (-1, 1):
        tube('24365c', [(s * .98, .1, -.02), (s * .98, 2.2, -.02), (s * .8, 2.5, .02), (s * .3, 2.56, .05), (0, 2.5, .05)], .07, 8, 6, 'cloth')
        tube('e8862a', [(s * .9, .1, .03), (s * .9, 2.16, .03), (s * .74, 2.43, .06), (s * .3, 2.48, .1), (0, 2.42, .1)], .013, 6, 6, 'cloth')


def office(s):
    rows = 11
    sheet('24365c', lambda u, v: (s * (.07 + .86 * u) if s > 0 else s * (.93 - .86 * u), .04 + 2.5 * v, Z + .025 + .085 * abs(sin(pi * v * rows)) ** .55 * min(1, 9 * u + .25, 9 * (1 - u) + .25)), 14, rows * 8, 'cloth', both=False)
    slab(s, '1c2b4a', t=.04, kind='cloth')
    for i in range(1, rows):
        y = .04 + 2.5 * i / rows
        tube('16223c', [(s * .07, y, Z + .036), (s * .93, y, Z + .036)], .006, 4, 0, 'cloth')
    # Half a zip on each leaf. The door opens the coat.
    box('14203a', s * .036, 1.3, Z + .05, .062, 2.5, .03, .006, 'cloth')
    tube('e8862a', [(s * .07, .05, Z + .07), (s * .07, 2.55, Z + .07)], .012, 6, 0, 'cloth')
    for i in range(48):
        box(brass, s * .012, .08 + i * .052 + (.026 if s > 0 else 0), Z + .074, .034, .026, .022, .005)
    if s < 0:
        box(brass, .0, 1.52, Z + .095, .09, .12, .04, .012)
        tube(brass, [(-.0, 1.47, Z + .115), (-.02, 1.4, Z + .125), (-.02, 1.2, Z + .12)], .012, 6, 4)
        tube(brass, arc(-.02, 1.1, Z + .12, .05, 0, tau, 14, .1), .014, 6, 0)
    # Slanted pockets with brass pulls, and a badge that says two degrees less.
    tube('e8862a', [(s * .34, .62, Z + .115), (s * .62, 1.02, Z + .115)], .016, 6, 0, 'cloth')
    tube(brass, [(s * .62, 1.02, Z + .12), (s * .64, .95, Z + .14)], .01, 5, 0)
    if s > 0:
        cyl('e8dcc0', .52, 1.92, Z + .12, .105, .02, 24, 'gloss', 'z')
        ring(brass, .52, 1.92, Z + .13, .105, .01, 24)
        for k in range(6):
            a = k * tau / 6
            tube('2f6fc0', [(.52, 1.92, Z + .135), (.52 + .08 * cos(a), 1.92 + .08 * sin(a), Z + .135)], .007, 4, 0, 'gloss')
            for d in (-.45, .45):
                tube('2f6fc0', [(.52 + .048 * cos(a), 1.92 + .048 * sin(a), Z + .135), (.52 + .078 * cos(a + d), 1.92 + .078 * sin(a + d), Z + .135)], .005, 4, 0, 'gloss')
    back(s, '16223c')


# --- Gas yard: a flame in the gate --------------------------------------------------------
def gas_f():
    for s in (-1, 1):
        tube('e2b52c', [(s * 1.42, 0, .06), (s * 1.42, 2.62, .06), (s * 1.2, 2.86, .06), (0, 2.86, .06)], .06, 10, 6, 'gloss')
        for y in (.3, 1.5, 2.3):
            cyl('c0951c', s * 1.42, y, .06, .085, .05, 14, 'gloss')
            for k in range(6):
                ball(galv, s * 1.42 + .07 * cos(k * tau / 6), y + .03, .06 + .07 * sin(k * tau / 6), .011, 5)
    ring(red, 0, 2.86, .2, .14, .018, 20, 'gloss')
    for k in range(4):
        tube(red, [(.14 * cos(k * pi / 2 + .4), 2.86 + .14 * sin(k * pi / 2 + .4), .2), (0, 2.86, .19)], .011, 5, 0, 'gloss')
    cyl(brass, 0, 2.86, .13, .03, .14, 10, axis='z')
    cyl(white, .55, 2.86, .14, .1, .05, 20, axis='z')
    tube(red, [(.55, 2.86, .17), (.6, 2.92, .17)], .006, 4, 0)
    for k in range(7):
        a = pi * 1.2 - k * pi * 1.4 / 6
        tube(dark, [(.55 + .07 * cos(a), 2.86 + .07 * sin(a), .168), (.55 + .09 * cos(a), 2.86 + .09 * sin(a), .168)], .004, 4, 0)
    for s in (-1, 1):
        snow(s * .7, 2.915, .06, .9, .09, .04)


def gas(s):
    W = 1.27
    for x in (.03, W - .03):
        box(iron, s * x, 1.1, Z, .05, 2.1, .05, .006)
    for y in (.12, .62, 2.05):
        box(iron, s * W / 2, y, Z, W - .02, .045, .035, .005)
    for i in range(9):
        x = .14 + i * .124
        top = 2.12 + .1 * sin(pi * i / 8)
        tube(iron, [(s * x, .12, Z), (s * x, top, Z)], .01, 6, 0)
        lathe(iron, s * x, top, Z, [(.012, 0), (.026, .03), (.018, .06), (0, .13)], 6)
    box('5a4a2a', s * W / 2, .37, Z, W - .1, .46, .012, 0)
    flame = [(0, .72), (.2, .74), (.34, .9), (.36, 1.1), (.26, 1.34), (.28, 1.5), (.12, 1.42), (.1, 1.66), (0, 1.95)]
    inner = [(0, .8), (.13, .82), (.2, .96), (.18, 1.12), (.08, 1.26), (0, 1.48)]
    for shape, c, z, k in ((flame, 'e8662a', .03, 'gloss'), (inner, 'ffc04a', .045, 'glow')):
        pts = [(s * x + s * .008, y) for x, y in shape]
        panel(c, pts if s > 0 else list(reversed(pts)), Z + z, .02, k)
    bar(s, .46, 1.0, 1.3, brass, .014)


# --- The lab nobody talks about --------------------------------------------------------------
def lab_f():
    step('6a6f6c')
    post('6f7672')
    lintel('6f7672', 2.66, .12, .16, 2.24)
    # Two green tiles, as on a certain chart on a classroom wall.
    for x, letters in ((-.17, 'br'), (.17, 'ba')):
        box('1f7a4a', x, 2.92, .03, .31, .31, .05, .012, 'gloss')
        frame = [(x - .14, 2.78, .058), (x + .14, 2.78, .058), (x + .14, 3.06, .058), (x - .14, 3.06, .058), (x - .14, 2.78, .058)]
        tube('dff5e2', frame, .004, 4, 0, 'glow')
        bx = x - .075
        tube('dff5e2', [(bx, 2.83, .062), (bx, 3.0, .062)], .011, 5, 0, 'glow')
        for y, r in ((2.957, .043), (2.873, .043)):
            tube('dff5e2', [(bx, y + r, .062), (bx + .035, y + r, .062), (bx + .07, y, .062), (bx + .035, y - r, .062), (bx, y - r, .062)], .011, 5, 4, 'glow')
        if letters == 'br':
            tube('dff5e2', [(x + .04, 2.83, .062), (x + .04, 2.92, .062)], .01, 5, 0, 'glow')
            tube('dff5e2', [(x + .04, 2.89, .062), (x + .065, 2.92, .062), (x + .095, 2.915, .062)], .01, 5, 4, 'glow')
        else:
            tube('dff5e2', arc(x + .06, 2.868, .062, .034, 0, tau, 13), .01, 5, 0, 'glow')
            tube('dff5e2', [(x + .097, 2.83, .062), (x + .097, 2.91, .062)], .01, 5, 0, 'glow')
    # A yellow suit on a nail, a black hat above it.
    x = 1.42
    cyl(iron, x, 1.92, .05, .012, .1, 6, axis='z')
    sheet('e9c62f', lambda u, v: (x + (.24 - .05 * sin(pi * v)) * (2 * u - 1) * (.55 + .45 * min(1, 3 * v)), 1.86 - .95 * v, .07 + .05 * sin(pi * u) + .012 * sin(u * 22)), 14, 12, 'cloth')
    for s in (-1, 1):
        tube('e9c62f', [(x + s * .13, 1.76, .1), (x + s * .27, 1.5, .1), (x + s * .27, 1.12, .1)], .06, 8, 5, 'cloth', taper=.75)
        tube('e9c62f', [(x + s * .1, .96, .09), (x + s * .11, .6, .09), (x + s * .1, .34, .09)], .085, 8, 4, 'cloth', taper=.8)
        tube('2f6fa8', [(x + s * .27, 1.12, .1), (x + s * .275, .96, .1)], .046, 7, 3, 'gloss', taper=.7)
    lathe('15151a', x, 1.98, .16, [(.17, 0), (.175, .012), (.1, .022), (.1, .1), (.088, .115), (.05, .1), (0, .102)], 22, 'cloth', turn=rot('X', .5))
    lathe('3a3a42', x, 1.98, .16, [(.103, .024), (.104, .05), (.1, .052)], 22, 'cloth', turn=rot('X', .5))


def lab(s):
    slab(s, '8d958f')
    for y in (.5, 1.28, 2.06):
        frame_(s, '7a827c', .14, .81, y - .3, y + .3, .03)
    for i in range(6):
        t = np.random.default_rng(60 + i + (s > 0) * 9).uniform(0, 1, 3)
        x, y = .12 + .7 * t[0], .1 + 1.0 * t[1]
        panel('6e4a34', [(s * x + (.02 + .05 * t[2]) * cos(a) * (1 + .3 * sin(3 * a)), y + (.02 + .04 * t[2]) * sin(a)) for a in np.linspace(0, tau, 11)[:-1]], Z + .029, .003)
    if s > 0:
        pane(s, 'd6f27a', .33, .63, 1.88, 2.24)
        frame_(s, '59605b', .33, .63, 1.88, 2.24, .04)
        for k in range(3):
            box(iron, .405 + k * .075, 2.06, Z + .045, .012, .4, .012)
        # One blue crystal, left on the ledge by someone careless.
        for k in range(5):
            a = k * 1.3
            lathe('6fd0ff', .42 + .03 * k, 1.835, Z + .06, [(.012, 0), (.014, .02 + .01 * (k % 2)), (0, .04 + .012 * (k % 3))], 6, 'glow', turn=rot('Z', .5 * sin(a)))
        box('59605b', .48, 1.825, Z + .06, .36, .018, .07, .004)
        bar(s, .1, 1.05, 1.35, iron, .014)
        box(brass, .1, 1.5, Z + .04, .07, .1, .03, .008)
    else:
        box('e9c62f', -.47, 1.72, Z + .032, .36, .26, .008, .003)
        panel(dark, [(-.47 + p[0], 1.72 + p[1]) for p in [(-.085, -.075), (.085, -.075), (0, .085)]], Z + .042, .006)
        panel('e9c62f', [(-.47 + p[0], 1.715 + p[1]) for p in [(-.055, -.05), (.055, -.05), (0, .055)]], Z + .046, .005)
        ball(dark, -.47, 1.7, Z + .046, .012, 6, 1., .4)
    back(s, '6f7672')



# --- Doors with music behind them -----------------------------------------
def horn(x, y, z, k, c0='b07a30', c1='e0b45a'):
    """A gramophone flower, seen from the front."""
    prof = ((.02, 0), (.05, .02), (.1, .05), (.17, .085), (.2, .09))
    n = 20
    v, tones = [], []
    for i, (r, h) in enumerate(prof):
        for a in range(n):
            q = r * (1 + (.08 if a % 2 else -.05) * i / 4)
            v.append((x + k * q * cos(tau * a / n), y + k * q * sin(tau * a / n), z + k * h))
            tones.append(('5c1a20' if i < 2 else c1 if a % 2 else c0))
    f = [(i * n + a, i * n + (a + 1) % n, (i + 1) * n + (a + 1) % n, (i + 1) * n + a) for i in range(4) for a in range(n)]
    add(v, f, tones, 'metal', True)
    add(v, [tuple(reversed(q)) for q in f], tones, 'metal', True)


def note(c, x, y, z, k=1.):
    """Two quavers under one beam."""
    for s in (-1, 1):
        ball(c, x + s * .05 * k, y, z, .026 * k, 10, .75, .4, 'gloss')
        box(c, x + s * .05 * k + .022 * k, y + .08 * k, z, .009 * k, .16 * k, .01, 0, 'gloss')
    box(c, x + .022 * k, y + .155 * k, z, .11 * k, .026 * k, .01, 0, 'gloss')


def music_f(c, light, crest):
    step('8d7f6d')
    post(c, kind='wood')
    lintel(c, 2.66, .13, .16, 2.24)
    crest()
    for s in (-1, 1):
        lathe(brass, s * 1.18, 1.95, .16, [(.03, 0), (.055, .02), (.055, .03), (.045, .03)], 14)
        lathe([light] * 4, s * 1.18, 1.98, .16, [(.045, 0), (.05, .06), (.045, .14), (.03, .17)], 14, 'glow')
        lathe(brass, s * 1.18, 2.15, .16, [(.055, 0), (.03, .04), (0, .07)], 14)
        tube(brass, [(s * 1.18, 1.95, .16), (s * 1.18, 1.88, .1), (s * 1.18, 1.9, .01)], .012, 6, 4)


def den1_f():
    def crest():
        horn(0, 2.98, .06, 1.35)
        for s in (-1, 1):
            tube(brass, [(s * .2, 2.8, .05), (s * .5, 2.86, .05), (s * .72, 3.0, .05), (s * .6, 3.08, .05), (s * .52, 2.98, .05)], .016, 7, 5)
    music_f('5a2a22', 'ffc46a', crest)


def den1(s):
    """Oxblood leather with brass nails in the shape of a record."""
    slab(s, '6d2027', kind='pile')
    frame_(s, '4a2016', .06, .89, .1, 2.48, .07, kind='wood')
    for r, n in ((.33, 26), (.22, 18), (.1, 9)):
        for k in range(n):
            a = tau * k / n
            ball(brass, s * .475 + r * cos(a), 1.55 + r * sin(a) * 1.05, Z + .034, .011, 6, 1., .6)
    for i in range(9):
        for x in (.14, .81):
            ball(brass, s * x, .22 + i * .27, Z + .034, .009, 6, 1., .6)
    lathe(['15161a', '26282e', '15161a', 'd9b25c', 'd9b25c'], s * .475, 1.55, Z + .028, [(.085, 0), (.08, .008), (.045, .009), (.04, .012), (0, .012)], 24, 'gloss', turn=rot('X', pi / 2))
    bar(s, .13, .82, 1.2)
    back(s, '4a2016')


def den2_f():
    def crest():
        for k, x in enumerate((-.42, 0, .42)):
            lathe(['15161a', '15161a', '2a2c33', '15161a', ['b03a3f', 'd9b25c', '2f7a6c'][k], 'efe9dc'], x, 2.96, .03, [(.17, 0), (.17, .012), (.12, .015), (.065, .014), (.062, .018), (0, .018)], 28, 'gloss', turn=rot('X', pi / 2))
    music_f('1f5a55', 'ffd28a', crest)


def den2(s):
    """A shop door in green, with a record for a window."""
    slab(s, '24685f', kind='gloss')
    frame_(s, '1a4a46', .1, .85, .14, .78, .04)
    pane(s, 'ffcf8a', .17, .78, .2, .72)
    for k in range(4):
        box(['b03a3f', 'e8dcc0', '35557f', 'd9a94e'][k], s * (.25 + k * .15), .36 + .03 * (k % 2), Z + .034, .13, .24, .008, .002, 'cloth')
    ring(brass, s * .475, 1.62, Z + .03, .345, .022, 32)
    lathe(['1a1b20', '2a2c33', '1a1b20', '2a2c33', '1a1b20', 'c8452f', 'e8b84a', 'e8b84a'], s * .475, 1.62, Z + .024, [(.33, 0), (.3, .006), (.25, .004), (.2, .006), (.13, .005), (.12, .01), (.03, .012), (0, .012)], 36, 'gloss', turn=rot('X', pi / 2))
    note('e8dcc0', s * .475, 2.2, Z + .032, 1.2)
    bar(s, .08, .95, 1.4)
    back(s, '1a4a46')


def den3_f():
    def crest():
        lathe(['efe3c4', 'f7edd2', 'efe3c4'], 0, 2.98, .03, [(.24, 0), (.22, .02), (0, .024)], 32, 'glow', turn=rot('X', pi / 2))
        ball('22304a', .07, 3.02, .05, .19, 20, 1., .25)
        for x, y in ((-.55, 2.92), (-.75, 3.06), (.5, 3.08), (.72, 2.94)):
            panel('ffe3a0', star(x, y, .045, 5, .42, pi / 2), .04, .012, 'glow')
    music_f('26324d', 'cfe0ff', crest)


def den3(s):
    """Night blue, and the whole of a moonlit tune written on it."""
    slab(s, '2a3a5c')
    frame_(s, '1c2842', .06, .89, .1, 2.5, .05)
    for b in range(4):
        y = .5 + b * .5
        for k in range(5):
            box('8fa6cc', s * .475, y + .038 * k, Z + .028, .7, .005, .004)
        for k in range(5):
            h = [0, 2, 4, 3, 1, 5, 2, 4][(k + 3 * b + (s > 0) * 2) % 8]
            x = s * .475 + (-.28 + .14 * k)
            ball('f0e2b8', x, y + .019 * h, Z + .034, .017, 8, .75, .4, 'glow')
            box('f0e2b8', x + .014, y + .019 * h + .05, Z + .034, .005, .1, .004, 0, 'glow')
    # The moon is cut in half by the opening.
    a = np.linspace(-pi / 2, pi / 2, 13)
    panel('f7edd2', [(s * .3 * cos(q) + s * .014, 2.2 + .22 * sin(q)) for q in (a if s > 0 else a[::-1])], Z + .032, .006, 'glow')
    knob(s, .1, 1.18)
    back(s, '1c2842')


places = ('bakery', 'school', 'clinic', 'pharmacy', 'power', 'warehouse', 'teahouse', 'workshop', 'nane', 'radio', 'greenhouse', 'bath', 'office', 'gas', 'lab', 'den1', 'den2', 'den3')


def leaf(name, s):
    def build():
        globals()[name](s)
        # The power yard has a wider gap. Its frame fills some of it.
        wide = (1.13 / HALF, 1, 1) if name == 'power' else (1, 1, 1)
        hinge = np.array((s * (1.27 if name == 'gas' else HALF * wide[0]), 0, Z))
        for i, p in enumerate(_f.parts):
            _f.parts[i] = (p[0] * wide - hinge, *p[1:])
    return build


pieces = {}
for name in places:
    pieces[name + '-f'] = globals()[name + '_f']
    pieces[name + '-l'] = leaf(name, -1)
    pieces[name + '-r'] = leaf(name, 1)
if only:
    _f.only[:] = [f'{n}-{k}' for n in only for k in 'flr']
forge('doors.glb', pieces, walled=lambda name: name.endswith('-f'), samples=32, reach=.18)
