"""The hundred small things that make a quarter of Tehran look lived in.

Run from anywhere with Blender 5.3 or its Python module:
    python tools/quarter.py [output folder] [name ...]
Pieces of a wall hang at z = 0 and come out of it; the rest stands on the
ground or on a roof. x right, y up, z to the front, in metres.
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from forge import *

WHITE, yellow, rubber, bulb = 'dfeafa', 'd9a62e', '1a1c20', 'ffd98a'
steel, green, navy = '8d989f', '2f6b52', '24406b'


def bolt(x, y, z, r=.012):
    cyl(steel, x, y, z, r, .012, 6, 'metal', 'z')


# --- On the walls
def gasline():
    """The yellow gas pipe that runs along every house."""
    y = 2.42
    tube(yellow, [(-1, y, .07), (1, y, .07)], .024, 8, 0, 'paint')
    tube(yellow, [(-.45, y, .07), (-.45, y - .5, .07), (-.45, y - .56, .02)], .017, 7, 4, 'paint')
    for x in (-.8, .1, .8):
        box(steel, x, y, .035, .03, .1, .07, .006, 'metal')
        tube(steel, [(x, y - .03, .07), (x, y, .1), (x, y + .03, .07)], .007, 5, 4, 'metal')
    cyl(yellow, .42, y, .07, .036, .07, 10, 'paint', 'x')
    cyl(brass, .42, y + .05, .07, .014, .06, 8)
    box('b8322c', .46, y + .085, .07, .13, .014, .022, .005, 'gloss')
    cyl(yellow, -.45, y, .07, .034, .06, 10, 'paint', 'x')
    snow(0, y + .015, .07, 1.9, .05, .03)


def splitac():
    """The outdoor half of a split air conditioner, asleep since autumn."""
    w, h, d = .86, .6, .32
    box('d9dcd8', 0, .3, .26, w, h, d, .03, 'paint')
    lathe('c4c8c5', -.12, .3, .425, [(.25, 0), (.255, .016), (.235, .02), (.23, .004)], 28, turn=rot('X', pi / 2))
    lathe('23272c', -.12, .3, .418, [(.23, 0), (0, .001)], 28, turn=rot('X', pi / 2))
    for r in (.06, .1, .14, .18, .215):
        ring('8b9296', -.12, .3, .438, r, .004, 24, 'metal')
    for a in range(6):
        tube('8b9296', [(-.12 + .03 * cos(a * tau / 6), .3 + .03 * sin(a * tau / 6), .44), (-.12 + .23 * cos(a * tau / 6), .3 + .23 * sin(a * tau / 6), .44)], .005, 5, 0, 'metal')
    for a in range(5):
        t = a * tau / 5
        panel('59626a', [(-.12 + .05 * cos(t), .3 + .05 * sin(t)), (-.12 + .19 * cos(t + .1), .3 + .19 * sin(t + .1)), (-.12 + .2 * cos(t + .7), .3 + .2 * sin(t + .7)), (-.12 + .05 * cos(t + .9), .3 + .05 * sin(t + .9))], .424, .004, 'metal')
    for i in range(7):
        box('aeb4b2', .28, .12 + i * .06, .424, .18, .018, .012, .004, 'paint')
    for s in (-1, 1):
        box(steel, s * .32, -.02, .2, .035, .035, .4, .004, 'metal')
        tube(steel, [(s * .32, -.03, .36), (s * .32, -.3, .01)], .012, 5, 0, 'metal')
    tube('e4e1d6', [(.44, .15, .2), (.55, .1, .12), (.56, -.4, .06), (.5, -.9, .05)], .022, 7, 6, 'cloth')
    snow(0, .6, .26, .88, .34, .13)
    for i in range(5):
        x = -.36 + i * .17 + rng.uniform(-.03, .03)
        lathe('cfe6f5', x, 0, .4, [(0, -rng.uniform(.08, .24)), (.008, -.05), (.014, .002)], 6, 'glass')


def niche():
    """A blind arch of patterned brick with a tiled star in it."""
    w, h = .74, 2.3
    pts = [(-w, .5), (w, .5), (w, 1.7)] + [(w * cos(a) ** 1. if cos(a) > 0 else -w * abs(cos(a)), 1.7 + .72 * sin(a) ** .8) for a in np.linspace(.12, pi - .12, 15)] + [(-w, 1.7)]
    panel('8d5a44', pts, .03, .03, 'stone')
    path = [(x * 1.07, y if y > .6 else .46, .05) for x, y in pts[2:]]
    tube('c9a27a', [(w * 1.07, .46, .05), *path, (-w * 1.07, .46, .05)], .05, 6, 0, 'stone')
    # Bricks set on edge, one course proud and one behind.
    for j in range(12):
        for i in range(7):
            x, y = (i - 3) * .2 + (.1 if j % 2 else 0), .58 + j * .13
            if abs(x) < w - .1 and hypot(max(0, x), 0) < w and (y < 1.72 or hypot(x / w, (y - 1.7) / .7) < .82) and hypot(x, y - 1.35) > .4:
                box(['a4674b', '95593f', 'b27556'][(i * 2 + j) % 3], x, y, .036 + .014 * ((i + j) % 2), .17, .055, .03, .005, 'stone')
    panel('1f6f8a', star(0, 1.35, .38, 8, .72), .055, .03, 'gloss')
    panel('e9e2cf', star(0, 1.35, .3, 8, .6, pi / 8), .064, .02, 'gloss')
    panel('d9a62e', star(0, 1.35, .17, 8, .6), .072, .02, 'gloss')
    panel('1f6f8a', star(0, 1.35, .09, 8, .6, pi / 8), .08, .02, 'gloss')
    box(stone, 0, .46, .07, 1.7, .08, .16, .015, 'stone')
    snow(0, .5, .08, 1.6, .15, .07)


def signblade():
    """A lit box sign that stands out from a shop."""
    for y in (.32, -.32):
        tube(iron, [(0, y, 0), (0, y, .2)], .014, 6, 0, 'metal')
        cyl(iron, 0, y, .012, .045, .02, 10, 'metal', 'z')
    box(iron, 0, 0, .46, .13, .98, .54, .02, 'metal')
    for s in (-1, 1):
        box('ffe2ac', s * .066, 0, .46, .008, .88, .44, 0, 'glow')
        # A flame, a glass of tea: signs for whoever cannot read by this light.
        t = rot('Y', s * pi / 2)
        lathe('b3322b', s * .075, -.2, .46, [(.05, 0), (.1, .1), (.085, .2), (.035, .32), (0, .42)], 10, 'gloss', squash=1.)
        lathe('ffb13d', s * .085, -.17, .46, [(.03, 0), (.062, .07), (.045, .15), (0, .27)], 9, 'gloss')
        for y in (.33, .27):
            box('b3322b', s * .072, y, .46, .006, .025, .34, 0, 'gloss')
    snow(0, .49, .46, .15, .56, .07)


def ladder():
    """Left leaning where somebody cleared the gutter."""
    H, z0 = 3.1, .72
    at = lambda t, s: (s * (.23 - .03 * t), H * t, z0 * (1 - t) + .06)
    for s in (-1, 1):
        tube('b98a4e', [at(0, s), at(1, s)], .026, 6, 0, 'wood', flat=1.5)
    for i in range(10):
        a, b = at((i + .7) / 10.4, -1), at((i + .7) / 10.4, 1)
        tube('a3763f', [a, b], .017, 6, 0, 'wood')
        snow(0, a[1] + .012, a[2], .36, .035, .022)


def firewood():
    """Split logs under a blue tarpaulin, the wealth of the street."""
    g = np.random.default_rng(5)
    for j in range(6):
        for i in range(10 - (j % 2)):
            x, y, r = -.74 + i * .165 + (.08 if j % 2 else 0), .08 + j * .148, g.uniform(.068, .084)
            turn = rot('X', pi / 2) @ rot('Y', g.uniform(0, 6))
            k = g.choice(['6a4a35', '7a5842', '5c4030'])
            lathe([k, k, 'd8b27a', 'c59a62', 'a87b48'], x, y, .54 + g.uniform(-.02, .03), [(r, -.46), (r, .0), (r * .93, .004), (r * .5, .006), (0, .006)], 8, 'wood', turn)
    for s in (-1, 1):
        for z in (.14, .5):
            tube(wood, [(s * .87, 0, z), (s * .87, 1.08, z)], .03, 6, 0, 'wood')
    sheet('2f5f8f', lambda u, v: ((2 * u - 1) * .98, .96 + .05 * sin(5 * u + 3 * v) * v - .42 * max(0, v - .68) * 2.2 - .16 * abs(2 * u - 1) ** 6, .02 + .62 * min(1, v * 1.35) + .02 * sin(u * 22) * max(0, v - .6)), 28, 14, 'gloss')
    snow(0, .985, .3, 1.8, .52, .13)


def camera():
    box('dfe3e4', 0, 0, .02, .1, .14, .04, .01, 'paint')
    tube('c9cfd1', [(0, 0, .03), (0, .02, .14), (0, -.05, .2)], .016, 7, 4, 'paint')
    box('dfe3e4', 0, -.08, .3, .1, .1, .27, .02, 'paint', rot('X', .28))
    cyl('14171b', 0, -.125, .44, .036, .03, 14, 'glass', 'z')
    ball('ff3a2a', .03, -.09, .435, .007, 6, kind='gloss')
    snow(0, -.02, .28, .12, .26, .05)


def cables():
    """Telephone and power lines, clipped to the wall by three generations."""
    for k, (y, c, r) in enumerate(((3.02, '15181c', .013), (2.97, '22262b', .01), (2.93, '15181c', .008), (2.99, '3a3f45', .007))):
        tube(c, [(-1, y, .05), (-.5, y - .035 - .012 * k, .06), (0, y - .005, .05), (.5, y - .05 - .008 * k, .065), (1, y, .05)], r, 5, 6, 'cloth')
    for x in (-1, 0, .98):
        box(steel, x, 2.98, .03, .03, .15, .05, .004, 'metal')
    box('c9c4b4', .3, 2.84, .06, .2, .24, .1, .012, 'paint')
    box('8e2f28', .3, 2.88, .113, .07, .05, .004, 0, 'gloss')
    tube('15181c', [(.24, 2.72, .06), (.2, 2.5, .09), (.27, 2.4, .05), (.32, 2.55, .07), (.36, 2.72, .06)], .007, 5, 6, 'cloth')


# --- On the roofs
def parapet():
    """Two metres of low wall with a pattern of open brick, and the snow on it."""
    for y in (.05, .11):
        box('a4674b', 0, y, 0, 2, .055, .16, .006, 'stone')
    for i in range(10):
        s = 1 if i % 2 else -1
        box(['a4674b', '95593f'][i % 2], -.9 + i * .2, .24, 0, .055, .2, .15, .006, 'stone', rot('Z', s * .5))
    for x in (-.985, .985):
        box('95593f', x, .3, 0, .1, .5, .18, .008, 'stone')
    box('a4674b', 0, .39, 0, 2, .06, .16, .006, 'stone')
    box(stone, 0, .46, 0, 2, .07, .24, .015, 'stone')
    snow(0, .49, 0, 2.02, .27, .14)


def aerial():
    """Every roof looked this way for the neighbours' channels."""
    tube(steel, [(0, 0, 0), (0, 2.9, 0)], .02, 7, 0, 'metal')
    for s in (-1, 1):
        tube(steel, [(0, 1.6, 0), (s * .7, 0, .35)], .004, 4, 0, 'metal')
    tube(steel, [(-.75, 2.8, 0), (.75, 2.8, 0)], .014, 6, 0, 'metal')
    for i in range(8):
        k = .52 - i * .045
        tube(steel, [(-.68 + i * .18, 2.8, -k), (-.68 + i * .18, 2.8, k)], .007, 5, 0, 'metal')
    tube(steel, [(-.3, 2.3, 0), (.36, 2.3, 0)], .01, 6, 0, 'metal')
    for i in range(5):
        tube(steel, [(-.25 + i * .14, 2.18, 0), (-.25 + i * .14, 2.42, 0)], .005, 5, 0, 'metal')
    tube(rubber, [(0, 2.75, .02), (.03, 1.9, .03), (-.02, 1, .03), (.1, .05, .12), (.5, .02, .2)], .008, 5, 5, 'cloth')
    snow(0, -.02, 0, .8, .7, .14)


def vents():
    """Stove pipes under their hats, and one that turns in the wind."""
    for x, z, h in ((-.45, .1, 1.), (.05, -.12, .72), (.42, .16, .86)):
        cyl(galv, x, h / 2, z, .085, h, 14, 'metal')
        cyl(galv, x, h * .55, z, .092, .03, 14, 'metal')
        for a in range(3):
            tube(steel, [(x + .07 * cos(a * 2.1), h - .02, z + .07 * sin(a * 2.1)), (x + .07 * cos(a * 2.1), h + .1, z + .07 * sin(a * 2.1))], .006, 4, 0, 'metal')
        lathe(galv, x, h + .08, z, [(.17, 0), (.165, .012), (0, .11)], 16, 'metal')
        lathe(WHITE, x, h + .1, z, [(.16, 0), (.13, .06), (.06, .12), (0, .135)], 14, 'snow')
        lathe(WHITE, x, -.03, z, [(.32, 0), (.2, .07), (.09, .08)], 14, 'snow')


def condenser():
    """A swamp cooler of the big kind, wrapped up for the winter."""
    box('8fa3a8', 0, .72, 0, 1.12, 1.02, 1.0, .02, 'metal')
    for i in range(9):
        for s in (-1, 1):
            box('6f858b', 0, .34 + i * .095, s * .505, .94, .03, .03, .005, 'metal', rot('X', s * .5))
            box('6f858b', s * .565, .34 + i * .095, 0, .03, .03, .84, .005, 'metal', rot('Z', s * -.5))
    for x in (-.5, .5):
        for z in (-.44, .44):
            box(iron, x, .1, z, .05, .24, .05, .004, 'metal')
    sheet('b8a06a', lambda u, v: ((2 * u - 1) * .62, 1.25 + .02 * sin(9 * u) * sin(7 * v) - .26 * max(0, abs(2 * u - 1) - .88) * 8 - .3 * max(0, abs(2 * v - 1) - .86) * 7, (1 - 2 * v) * .57), 22, 18, 'cloth')
    tube('d9c9a0', [(-.62, .98, .56), (0, .95, .6), (.62, .98, .56), (.62, .98, -.56), (-.62, .98, -.56), (-.62, .98, .56)], .009, 5, 0, 'cloth')
    snow(0, 1.27, 0, 1.18, 1.06, .2)
    tube(copper, [(.5, .25, .4), (.7, .15, .5), (.75, .02, .8)], .014, 6, 5, 'metal')


def roofhut():
    """Where the stairs come out: a door, a bulb, a slanting tin roof."""
    box('b89a78', 0, 1.05, 0, 2, 2.1, 1.7, .01, 'stone')
    for j in range(10):
        for i in range(5):
            if rng.random() < .3:
                box('a6866a', -.8 + i * .4, .2 + j * .2, .852, .19, .06, .014, .003, 'stone')
    box('4b6f66', -.35, .95, .87, .84, 1.84, .05, .01, 'paint')
    for y in (.5, 1.35):
        box('3d5d55', -.35, y, .9, .6, .62, .02, .01, 'paint')
    ball(brass, -.02, .95, .92, .028, 8)
    cyl(iron, .55, 1.72, .9, .05, .05, 10, 'metal', 'z')
    ball(bulb, .55, 1.68, .97, .045, 10, kind='glow')
    t = rot('X', .13)
    box(galv, 0, 2.2, .06, 2.3, .03, 2.1, .004, 'metal', t)
    for i in range(16):
        box('87939b', -1.1 + i * .147, 2.225, .06, .04, .03, 2.08, .008, 'metal', t)
    n0 = len(parts)
    snow(0, 0, 0, 2.32, 2.08, .2)
    v, *rest = parts[n0]
    parts[n0] = (v @ np.array(t).T + (0, 2.24, .06), *rest)


def skylight():
    box('8e9aa2', 0, .16, 0, 1.3, .32, 1, .012, 'metal')
    for s in (-1, 1):
        t = rot('X', s * .6)
        box('ffd79a', 0, .5, s * .25, 1.2, .012, .58, 0, 'glow', t)
        for i in range(5):
            box(iron, -.6 + i * .3, .505, s * .25, .03, .03, .6, .004, 'metal', t)
        box(iron, 0, .34, s * .49, 1.26, .04, .04, .005, 'metal')
    tube(iron, [(-.62, .665, 0), (.62, .665, 0)], .025, 6, 0, 'metal')
    snow(0, .67, 0, 1.24, .2, .09)
    for s in (-1, 1):
        snow(.1 * s, .3, s * .58, 1.3, .2, .16)


# --- In the street
def pole():
    """A concrete pole with a transformer and more wire than anybody can explain."""
    H = 7.4
    v, f = [], []
    for y, k in ((0, .16), (H, .09)):
        v += [(sx * k, y, sz * k) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    f = [(i, (i + 1) % 4, (i + 1) % 4 + 4, i + 4)[::-1] for i in range(4)] + [(4, 5, 6, 7)[::-1]]
    add(v, f, 'a8a59c', 'stone')
    for i in range(7):
        for s in (-1, 1):
            tube(steel, [(s * .1, 2.6 + i * .55, 0), (s * .24, 2.6 + i * .55, 0)], .011, 5, 0, 'metal')
    for y, w in ((7.1, 1.9), (6.3, 1.5)):
        box('6b4a35', 0, y, .1, w, .1, .09, .01, 'wood')
        for x in np.linspace(-w / 2 + .1, w / 2 - .1, 4):
            lathe(['7c4a36', '8d5842', 'efe9dc', 'efe9dc', '8d5842'], x, y + .05, .1, [(.02, 0), (.045, .03), (.03, .06), (.045, .09), (0, .12)], 10, 'gloss')
        snow(0, y + .05, .1, w, .09, .05)
    # The transformer hums on its little shelf.
    box(iron, 0, 4.6, .34, .7, .05, .55, .006, 'metal')
    for s in (-1, 1):
        tube(iron, [(s * .28, 4.58, .55), (s * .1, 4.05, .1)], .018, 5, 0, 'metal')
    cyl('7f8f94', 0, 5.06, .36, .27, .84, 20, 'metal')
    for a in range(12):
        t = a * tau / 12
        box('6f7f84', .285 * cos(t), 5.02, .36 + .285 * sin(t), .05, .62, .012, .003, 'metal', rot('Y', -t))
    lathe('8b9ba0', 0, 5.48, .36, [(.29, 0), (.28, .04), (0, .09)], 20, 'metal')
    for x in (-.12, .12):
        lathe(['8d5842', 'efe9dc', '8d5842', 'efe9dc', steel], x, 5.54, .36, [(.035, 0), (.05, .04), (.03, .08), (.045, .12), (0, .2)], 10, 'gloss')
        tube(rubber, [(x, 5.72, .36), (x * 2.4, 6.0, .3), (x * 4, 6.4, .12)], .009, 5, 5, 'cloth')
    snow(0, 5.55, .36, .5, .5, .12)
    box('e2b52a', 0, 3.5, .13, .3, .27, .012, .003, 'gloss')
    panel('1b1f26', [(-.03, 3.41), (.07, 3.53), (.01, 3.53), (.04, 3.6), (-.06, 3.49), (0, 3.49)], .14, .003, 'gloss')
    # Coils of spare cable that nobody came back for.
    for k, (y, r) in enumerate(((3.95, .2), (4.0, .24), (3.9, .17))):
        tube(rubber, [(r * cos(a) * 1.05 + .02 * k, y + r * sin(a), .19 + .02 * k + .02 * sin(3 * a)) for a in np.linspace(0, tau, 20)], .011, 5, 0, 'cloth')
    tube(rubber, [(.05, 6.3, .15), (.13, 5.3, .13), (.13, 4.2, .15), (.05, 3.9, .18)], .013, 5, 5, 'cloth')
    lathe(WHITE, 0, -.05, 0, [(.62, 0), (.42, .13), (.2, .2), (.12, .21)], 18, 'snow')


def cabinet():
    """The telephone company's green box, with twenty years of stickers."""
    box('8d8a80', 0, .06, 0, 1.06, .14, .46, .01, 'stone')
    box('6f8a78', 0, .72, 0, 1, 1.2, .4, .015, 'paint')
    box('5f7a68', 0, 1.35, 0, 1.08, .07, .48, .015, 'paint')
    for s in (-1, 1):
        box('7b9685', s * .245, .72, .205, .46, 1.1, .016, .008, 'paint')
        for i in range(5):
            box('55705f', s * .245, 1.02 + i * .04, .216, .3, .014, .01, .002, 'paint')
    box(iron, .04, .74, .225, .03, .14, .03, .006, 'metal')
    for i, (x, y, w, h, c) in enumerate(((-.3, .7, .17, .22, 'efe4cc'), (-.18, .5, .14, .18, 'd9614a'), (.26, .6, .2, .14, 'f3d25a'), (.33, .8, .13, .18, '9fc4d6'), (-.34, .38, .19, .12, 'e9e2cf'), (.18, .37, .15, .2, 'b7d3a8'))):
        t = rot('Z', (-.12, .09, .05, -.06, .03, -.1)[i])
        box(c, x, y, .216 + .001 * i, w, h, .003, 0, 'cloth', t)
        for k in range(3):
            box('4a4640', x, y + h * (.22 - .2 * k), .219 + .001 * i, w * (.7 - .15 * k), .008, .002, 0, 'cloth', t)
    snow(0, 1.38, 0, 1.08, .48, .16)
    snow(0, -.05, .3, 1.3, .3, .13)


def postbox():
    """The yellow box of the Iranian post."""
    cyl(iron, 0, .3, 0, .05, .6, 12, 'metal')
    box('e0b024', 0, .98, 0, .46, .74, .36, .035, 'gloss')
    lathe('e0b024', 0, 1.35, 0, [(.23, 0), (.225, .05), (.15, .1), (0, .12)], 4, 'gloss', rot('Y', pi / 4), 1.)
    box('1b1f26', 0, 1.2, .182, .28, .035, .01, .004)
    box('e8bd3a', 0, 1.235, .2, .32, .02, .05, .005, 'gloss')
    box('24406b', 0, 1.02, .183, .3, .16, .006, .003, 'gloss')
    panel('f1ead6', [(-.09, .98), (0, 1.03), (.09, .98), (.09, 1.07), (-.09, 1.07)], .19, .003, 'gloss')
    box('d3a31c', 0, .77, .182, .3, .2, .008, .004, 'gloss')
    cyl(steel, .1, .77, .19, .016, .012, 8, 'metal', 'z')
    snow(0, 1.36, 0, .47, .37, .17)
    lathe(WHITE, 0, -.05, 0, [(.42, 0), (.26, .1), (.05, .14)], 14, 'snow')


def phonebooth():
    """Nobody has a coin for it any more. It still has a light."""
    for x in (-.45, .45):
        for z in (-.45, .45):
            box('d08a2a', x, 1.1, z, .07, 2.2, .07, .01, 'gloss')
    box('d08a2a', 0, 2.24, 0, 1.02, .2, 1.02, .04, 'gloss')
    box('fff0c8', 0, 2.12, 0, .74, .03, .74, 0, 'glow')
    box('8d8a80', 0, .03, 0, 1, .08, 1, .01, 'stone')
    for y in (.75, 1.4):
        box('d08a2a', 0, y, -.45, .84, .04, .04, .005, 'gloss')
        for s in (-1, 1):
            box('d08a2a', s * .45, y, 0, .04, .04, .84, .005, 'gloss')
    box('9fc0cc', 0, 1.1, -.45, .84, 1.9, .012, 0, 'glass')
    for s in (-1, 1):
        box('9fc0cc', s * .45, 1.45, 0, .012, 1.2, .84, 0, 'glass')
    box('38536e', 0, 1.35, -.36, .34, .52, .14, .02, 'gloss')
    box('c9cfd1', 0, 1.47, -.285, .22, .1, .012, .004, 'gloss')
    for i in range(12):
        box('dfe3e4', -.045 + .045 * (i % 3), 1.36 - .045 * (i // 3), -.283, .032, .032, .016, .005, 'gloss')
    tube(rubber, [(-.2, 1.5, -.28), (-.23, 1.42, -.25), (-.23, 1.28, -.25), (-.2, 1.2, -.28)], .024, 8, 4, 'gloss')
    tube(steel, [(-.2, 1.2, -.27), (-.22, .95, -.2), (-.08, .85, -.22), (-.05, 1.08, -.3)], .009, 5, 6, 'metal')
    box('e9dcc0', .22, .95, -.33, .22, .3, .06, .006, 'cloth', rot('X', -.2))
    snow(0, 2.33, 0, 1.04, 1.04, .22)
    for s in (-1, 1):
        snow(s * .5, -.05, .1, .34, 1.1, .2)


def hydrant():
    lathe('b3322b', 0, 0, 0, [(.15, 0), (.15, .04), (.1, .05), (.1, .5), (.13, .52), (.13, .56), (.1, .6), (.06, .68), (0, .7)], 16, 'gloss')
    for s in (-1, 1):
        cyl('b3322b', s * .12, .42, 0, .05, .1, 12, 'gloss', 'x')
        cyl(brass, s * .18, .42, 0, .055, .03, 8, 'metal', 'x')
    cyl('b3322b', 0, .4, .12, .062, .1, 12, 'gloss', 'z')
    cyl(brass, 0, .4, .18, .066, .03, 8, 'metal', 'z')
    tube(steel, [(.06, .4, .19), (.1, .32, .17), (.09, .25, .11)], .006, 5, 4, 'metal')
    lathe(WHITE, 0, .62, 0, [(.12, 0), (.1, .07), (.04, .12), (0, .125)], 12, 'snow')
    lathe(WHITE, 0, -.06, 0, [(.44, 0), (.28, .12), (.1, .17)], 14, 'snow')


def signpost():
    """No parking, and nobody has ever read it."""
    tube(galv, [(0, 0, 0), (.02, 2.5, 0)], .028, 8, 0, 'metal')
    back = rot('X', pi / 2)
    lathe('b3322b', .02, 2.3, .035, [(.3, 0), (.3, .012), (.245, .013)], 28, 'gloss', back)
    lathe('27549b', .02, 2.3, .034, [(.25, .004), (.245, .0125), (0, .013)], 28, 'gloss', back)
    for a in (pi / 4,):
        box('b3322b', .02, 2.3, .05, .5, .06, .006, 0, 'gloss', rot('Z', a))
    box('27549b', .02, 1.78, .035, .52, .2, .014, .01, 'gloss')
    box('eef2f4', .02, 1.78, .043, .47, .15, .004, .004, 'gloss')
    for i, (w, x) in enumerate(((.18, .1), (.12, -.1), (.3, .02))):
        box('27549b', .02 + x, 1.81 - .055 * (i // 2), .046, w, .018, .003, 0, 'gloss')
    snow(.02, 2.59, .03, .28, .06, .07)
    snow(.02, 1.88, .035, .5, .04, .035)
    lathe(WHITE, 0, -.05, 0, [(.36, 0), (.2, .1), (.03, .15)], 12, 'snow')


def bollards():
    """Three iron posts and the chain that children swing on."""
    for x in (-.9, 0, .9):
        lathe(iron, x, 0, 0, [(.085, 0), (.085, .05), (.06, .07), (.055, .5), (.075, .53), (.075, .57), (.05, .59), (.06, .64), (.035, .7), (0, .71)], 14, 'metal')
        lathe(WHITE, x, .65, 0, [(.06, 0), (.065, .03), (.035, .08), (0, .09)], 10, 'snow')
        lathe(WHITE, x, -.05, 0, [(.26, 0), (.15, .1), (.05, .13)], 12, 'snow')
    for a in (-.9, 0):
        for k in range(15):
            t = (k + .5) / 15
            x, y = a + .9 * t, .54 - .2 * 4 * t * (1 - t)
            slope = -.2 * 4 * (1 - 2 * t) / .9
            pts = np.array([(.036 * cos(q), .017 * sin(q), 0) for q in np.linspace(0, tau, 9)])
            if k % 2:
                pts = pts @ np.array(rot('X', pi / 2)).T
            pts = pts @ np.array(rot('Z', np.arctan(slope))).T + (x, y, 0)
            tube(iron, pts, .006, 4, 0, 'metal')


def wheel2(x, y, z, r, c=rubber, spokes=12, hub='metal'):
    t = rot('Z', pi / 2)
    lathe(c, x, y, z, [(r * .84, -.02), (r * .97, -.02), (r, 0), (r * .97, .02), (r * .84, .02), (r * .84, -.02)], 26, 'cloth', t)
    lathe(steel, x, y, z, [(r * .83, -.014), (r * .86, 0), (r * .83, .014)], 26, hub, t)
    cyl(steel, x, y, z, r * .12, .07, 10, hub, 'x')
    for k in range(spokes):
        a = k * tau / spokes
        tube(steel, [(x + (.02 if k % 2 else -.02), y + r * .1 * sin(a), z + r * .1 * cos(a)), (x, y + r * .84 * sin(a), z + r * .84 * cos(a))], .004, 4, 0, hub)


def cart():
    """Hot beetroot from a handcart: a copper tray, a gas flame and a striped roof."""
    box('8a5530', 0, .8, 0, 1.7, .08, .86, .01, 'wood')
    for z in (-.43, .43):
        for i in range(3):
            box(['2f8f95', 'e0b024', 'b3322b'][i], 0, .72 - i * .1, z, 1.7, .09, .025, .006, 'gloss')
        for i in range(9):
            panel('f1ead6', [(-.75 + i * .19 + dx, .62 + dy) for dx, dy in ((-.05, 0), (0, -.045), (.05, 0), (0, .045))][::(1 if z > 0 else 1)], z + (.016 if z > 0 else -.001), .014, 'gloss')
    for s in (-1, 1):
        box(['2f8f95', 'e0b024'][s > 0], s * .85, .66, 0, .03, .28, .86, .008, 'gloss')
        wheel2(s * .82 + s * .1, .4, -.16, .4, rubber, 14)
        tube(wood, [(s * .4, .8, .42), (s * .42, .82, .9), (s * .42, .9, 1.02)], .024, 7, 4, 'wood')
    tube(steel, [(-.92, .4, -.16), (.92, .4, -.16)], .02, 6, 0, 'metal')
    tube(wood, [(0, .76, .36), (0, .02, .38)], .03, 6, 0, 'wood')
    # The tray, the beets in their syrup and the ladle.
    lathe(copper, -.3, .84, 0, [(.33, 0), (.4, .1), (.415, .1), (.4, .13), (.37, .12), (.33, .06), (0, .055)], 28, 'metal')
    lathe('6e1026', -.3, .92, 0, [(.375, 0), (0, .004)], 28, 'gloss')
    g = np.random.default_rng(3)
    for k in range(19):
        a, r = k * 2.4, .33 * ((k + .5) / 19) ** .5
        ball(g.choice(['7f1230', '94193b', '6b0f28']), -.3 + r * cos(a), .95 + .03 * (1 - r / .33), r * sin(a), g.uniform(.05, .068), 9, .9, kind='gloss')
    tube(copper, [(-.12, .98, .1), (.04, 1.12, .2), (.12, 1.16, .24)], .01, 6, 3, 'metal')
    # Paper plates, a lamp and a kettle on the other end.
    for i in range(8):
        lathe('f1ead6', .5, .85 + i * .008, .22, [(.05, 0), (.09, .012)], 12, 'cloth')
    lathe(copper, .5, .85, -.16, [(.09, 0), (.13, .05), (.125, .13), (.07, .19), (.05, .2), (.02, .23), (0, .24)], 16, 'metal')
    tube(copper, [(.61, .94, -.16), (.7, .99, -.16), (.72, 1.06, -.16)], .018, 7, 4, 'metal', taper=.6)
    for x in (-.8, .8):
        for z in (-.38, .38):
            tube('e9e2cf', [(x, .8, z), (x, 1.98, z)], .018, 6, 0, 'paint')
    n = 10
    for i in range(n):
        x0, x1 = -.98 + i * 1.96 / n, -.98 + (i + 1) * 1.96 / n
        c = 'b3322b' if i % 2 else 'f1ead6'
        for s in (-1, 1):
            sheet(c, lambda u, v: (x0 + (x1 - x0) * u, 2.24 - .22 * v ** 1.3, s * .62 * v) if s > 0 else (x1 - (x1 - x0) * u, 2.24 - .22 * v ** 1.3, s * .62 * v), 1, 5, 'cloth')
            sheet(c, lambda u, v: (x0 + (x1 - x0) * u if s > 0 else x1 - (x1 - x0) * u, 2.02 - v * (.1 + .06 * sin(pi * u)), s * .62), 4, 1, 'cloth')
    snow(0, 2.22, 0, 1.9, 1., .14)
    tube(rubber, [(-.8, 1.95, .38), (-.3, 1.84, .4), (0, 1.88, .4), (.4, 1.82, .4), (.8, 1.95, .38)], .006, 4, 6, 'cloth')
    for x, y in ((-.55, 1.84), (-.2, 1.8), (.16, 1.81), (.5, 1.8)):
        cyl(rubber, x, y, .4, .016, .04, 8)
        ball(bulb, x, y - .05, .4, .032, 10, 1.2, kind='glow')


def motorbike():
    """The 125 of every delivery man, waiting under a night of snow."""
    r = .29
    for z in (-.62, .62):
        wheel2(0, r, z, r, rubber, 16)
        lathe('b3322b' if z > 0 else '1b1f26', 0, r, z, [(r + .035, -.045), (r + .05, 0), (r + .035, .045)], 30, 'gloss', rot('Z', pi / 2)) if False else None
        tube('1b1f26', [(0, r + (r + .05) * sin(a), z + (r + .05) * cos(a)) for a in np.linspace(.3, pi - .3, 9)], .05, 8, 0, 'gloss', flat=.4)
    for s in (-1, 1):
        tube(steel, [(s * .075, r, .62), (s * .085, .62, .5), (s * .09, .95, .4)], .02, 7, 0, 'metal')
        tube(iron, [(s * .1, r, -.62), (s * .1, .45, -.2), (s * .06, .36, .1)], .017, 6, 3, 'metal')
        tube(steel, [(s * .11, r + .02, -.6), (s * .12, .68, -.44)], .024, 8, 0, 'metal')
        tube(steel, [(0, .98, .38), (s * .2, 1.02, .34), (s * .33, 1., .22)], .013, 6, 4, 'metal')
        cyl(rubber, s * .37, .995, .2, .02, .12, 8, 'cloth', 'x')
        tube(steel, [(s * .2, 1.02, .33), (s * .24, 1.18, .34)], .006, 5, 0, 'metal')
        ball('9fb6c4', s * .25, 1.22, .34, .055, 10, .75, .3, kind='glass')
        ball('ff8a2a', s * .14, .78, .5, .03, 8, kind='gloss')
    # The tank, the seat, the engine and the pipe.
    sheet('a3241f', lambda u, v: (.13 * cos(tau * u) * sin(pi * v) ** .5, .76 + .11 * sin(tau * u) * sin(pi * v) ** .5 + .04 * v, -.06 + .42 * v), 18, 12, 'gloss', both=False)
    ball(steel, 0, .885, .2, .03, 8, .5, kind='metal')
    sheet('14171b', lambda u, v: (.13 * cos(tau * u) * (1 - .1 * v) * sin(pi * min(1, max(0, .06 + .9 * v))) ** .3, .74 + .055 * sin(tau * u) + .05 * v ** 3, -.08 - .66 * v), 14, 12, 'cloth', both=False)
    box('6f777c', 0, .4, .02, .2, .24, .3, .03, 'metal')
    for i in range(6):
        box('8b949a', 0, .5 + i * .024, .12, .22, .01, .2, .004, 'metal', rot('X', .25))
    tube(steel, [(.08, .5, .2), (.13, .3, .26), (.15, .22, 0), (.15, .24, -.35), (.15, .3, -.75)], .03, 9, 5, 'metal')
    box('1b1f26', 0, .5, -.18, .16, .2, .22, .02, 'gloss')
    lathe(['1b1f26', steel, 'f4efdc'], 0, .86, .5, [(.05, -.06), (.1, .04), (0, .065)], 16, 'gloss', rot('X', pi / 2))
    box('e9e2cf', 0, .56, -.86, .2, .13, .01, .004, 'gloss', rot('X', -.2))
    ball('d3322b', 0, .69, -.82, .035, 8, kind='gloss')
    # A crate for the bread behind the seat.
    for y in (.86, .95, 1.04):
        for z, w, t in ((-.58, .4, 0), (-.94, .4, 0)):
            box('b98a4e', 0, y, z, .4, .06, .012, .003, 'wood')
        for s in (-1, 1):
            box('b98a4e', s * .2, y, -.76, .012, .06, .37, .003, 'wood')
    box('a3763f', 0, .83, -.76, .4, .012, .37, 0, 'wood')
    snow(0, .86, -.76, .38, .35, .14)
    snow(0, .77, -.3, .24, .42, .1)
    snow(0, .86, .16, .2, .3, .07)
    tube(steel, [(-.1, .3, .0), (-.2, .02, .05)], .012, 5, 0, 'metal')
    snow(0, -.06, 0, .5, 1.7, .13)


def cabledrum():
    t = rot('Z', pi / 2)
    for x in (-.34, .34):
        lathe(['8a6238', '9b7044', '8a6238', '7b5630'], x, .58, 0, [(.0, -.035), (.58, -.035), (.58, .035), (0, .035)], 22, 'wood', t)
        for k in range(5):
            box('6f4c2a', x + (.037 if x > 0 else -.037), .58, -.44 + k * .22, .004, 2 * (.55 ** 2 - (-.44 + k * .22) ** 2) ** .5, .012, 0, 'wood')
        for a in range(6):
            cyl(steel, x + (.04 if x > 0 else -.04), .58 + .22 * sin(a * tau / 6), .22 * cos(a * tau / 6), .02, .02, 6, 'metal', 'x')
    for k in range(9):
        lathe(rubber, -.27 + k * .068, .58, 0, [(.33, -.034), (.4, -.02), (.41, 0), (.4, .02), (.33, .034)], 22, 'cloth', t)
    tube(rubber, [(.1, .2, .3), (.15, .05, .5), (.45, .03, .72), (.8, .03, .6)], .032, 7, 6, 'cloth')
    snow(0, 1.1, 0, .76, .5, .12)
    snow(0, -.06, 0, 1.2, 1.1, .15)


def bricks():
    """Half a wall that waits for spring."""
    g = np.random.default_rng(12)
    for j in range(6):
        for k in range(4):
            for i in range(5):
                if j == 5 and (i + k) % 3 == 0 or j == 4 and i == 4 and k > 1:
                    continue
                box(g.choice(['a4543c', '95492f', 'b5654a', '8c4630']), -.44 + i * .22, .05 + j * .075, -.18 + k * .115, .205, .066, .1, .006, 'stone', rot('Y', g.uniform(-.05, .05)))
    for x, z, a in ((.8, .2, .6), (.92, -.1, 1.9), (.7, .42, 2.6)):
        box('a4543c', x, .04, z, .205, .066, .1, .006, 'stone', rot('Y', a))
    for k in range(2):
        sheet('c9b58e', lambda u, v: (-.95 + .27 * cos(tau * u) * sin(pi * v) ** .5 + .05 * k, .02 + k * .18 + .2 * v, .05 + .2 * sin(tau * u) * sin(pi * v) ** .5), 16, 8, 'cloth', both=False)
    snow(0, .44, 0, 1.1, .5, .16)
    snow(-.92, .37, .05, .46, .34, .09)
    snow(0, -.06, .36, 2.3, .5, .14)


def planter():
    """A stone trough with a box shrub, trimmed in October and white since."""
    box(stone, 0, .24, 0, 1.3, .48, .5, .03, 'stone')
    box('bba684', 0, .47, 0, 1.4, .07, .6, .02, 'stone')
    for i in range(3):
        panel('2f8f95', star(-.42 + i * .42, .24, .13, 8, .72), .256, .012, 'gloss')
        panel('e9e2cf', star(-.42 + i * .42, .24, .06, 8, .6), .262, .012, 'gloss')
    g = np.random.default_rng(9)
    for k in range(150):
        x, y, z = g.uniform(-.55, .55), g.uniform(.5, .95), g.uniform(-.2, .2)
        k_ = g.uniform(.05, .09)
        t = rot('Y', g.uniform(0, 6)) @ rot('X', g.uniform(-.9, .9))
        panel_ = np.array([(-k_, 0, 0), (0, -k_ * .5, .01), (k_, 0, 0), (0, k_ * .5, .01)])
        c = g.choice(['2f5a38', '3c6b3f', '274a30', '4a7a45'])
        add(panel_, [(0, 1, 2, 3), (3, 2, 1, 0)], c, 'cloth', False, (x, y, z), t)
    box('274a30', 0, .7, 0, 1.06, .38, .36, .08, 'cloth')
    snow(0, .9, 0, 1.18, .44, .17)
    snow(0, .5, .27, 1.3, .08, .05)


def cypress():
    """The tree of the old gardens, bowed a little under its load."""
    tube('4a372b', [(0, 0, 0), (.02, .5, 0)], .08, 8, 0, 'wood')
    g = np.random.default_rng(21)
    prof = lambda t: .62 * (sin(pi * min(1, t * .92 + .1)) ** .75) * (1 - .55 * t)
    H = 4.6
    n, m = 14, 18
    sheet('1f3f2c', lambda u, v: (prof(v) * .86 * cos(tau * u) * (1 + .1 * sin(5 * tau * u + 9 * v)), .28 + H * v, prof(v) * .86 * sin(tau * u) * (1 + .1 * sin(5 * tau * u + 9 * v))), n * 2, m, 'cloth', both=False)
    for k in range(1300):
        t = g.uniform(0, 1) ** 1.15
        a = g.uniform(0, tau)
        r = prof(t) * g.uniform(.86, 1.1)
        s = g.uniform(.07, .135)
        c = g.choice(['28512f', '1f4229', '346139', '2c5a3a'])
        white = g.random() < .2
        tip = np.array([(-.3 * s, 0, 0), (.3 * s, 0, 0), (.05 * s, s * 1.7, .12 * s), (-.05 * s, s * 1.7, .12 * s)])
        turn = rot('Y', pi / 2 - a) @ rot('X', g.uniform(.1, .6))
        p = (r * cos(a), .26 + H * t, r * sin(a))
        add(tip, [(0, 1, 2, 3), (3, 2, 1, 0)], 'dfeafa' if white else c, 'snow' if white else 'cloth', False, p, turn)
    lathe(WHITE, 0, -.06, 0, [(.75, 0), (.45, .14), (.12, .2)], 16, 'snow')


def curb():
    """Two metres of kerbstone with the snow that a shovel left on it."""
    for i in range(4):
        box(['b9b2a4', 'a9a294', 'c4bdae', 'b1aa9c'][i], -.75 + i * .5, .03, 0, .485, .2, .16, .012, 'stone')
    snow(-.3, .12, -.03, 1.3, .15, .06)


def festoon():
    """Six metres of coloured bulbs, hung across the street for Yalda."""
    y = lambda x: .55 * (x / 3) ** 2 - .55
    tube(rubber, [(x, y(x), 0) for x in np.linspace(-3, 3, 13)], .009, 4, 0, 'cloth')
    for i in range(17):
        x = -2.88 + i * .36
        cyl('1b1f26', x, y(x) - .035, 0, .018, .055, 8)
        ball(['ffcf6a', 'ff6a4a', '7fd08a', 'ffcf6a', '6ab4ff'][i % 5], x, y(x) - .095, 0, .042, 9, 1.2, kind='glow')


def swing():
    """Two swings. The wind uses them now."""
    for x in (-1.3, 1.3):
        for s in (-1, 1):
            tube('b3322b', [(x, 2.2, 0), (x * 1.08, 0, s * .75)], .035, 8, 0, 'gloss')
        tube('b3322b', [(x * 1.045, .8, -.48), (x * 1.045, .8, .48)], .022, 6, 0, 'gloss')
    tube('e0b024', [(-1.36, 2.2, 0), (1.36, 2.2, 0)], .042, 9, 0, 'gloss')
    for x, a in ((-.6, .1), (.6, -.16)):
        for s in (-1, 1):
            p, q = np.array((x + s * .2, 2.18, 0)), np.array((x + s * .2, .55, 1.6 * sin(a)))
            tube(steel, [p, q], .008, 5, 0, 'metal')
            for t in np.linspace(.03, .97, 22):
                c = p + (q - p) * t
                box(steel, *c, .022, .034, .012, .004, 'metal')
        box('2f5f8f', x, .54, 1.6 * sin(a), .48, .04, .2, .012, 'gloss')
        snow(x, .56, 1.6 * sin(a), .44, .19, .1)
    snow(0, 2.235, 0, 2.6, .08, .07)


def slide():
    for s in (-1, 1):
        tube('2f8f95', [(s * .27, 0, -1.25), (s * .27, 1.55, -.9), (s * .27, 2.15, -.85), (s * .27, 2.15, -.5), (s * .27, 1.6, -.35)], .026, 8, 3, 'gloss')
        tube('2f8f95', [(s * .27, 1.5, -.4), (s * .27, 0, -.4)], .026, 8, 0, 'gloss')
    for i in range(6):
        t = (i + 1) / 7
        tube(steel, [(-.27, 1.5 * t, -1.25 + .33 * t), (.27, 1.5 * t, -1.25 + .33 * t)], .018, 6, 0, 'metal')
    box('b98a4e', 0, 1.5, -.65, .56, .04, .55, .006, 'wood')
    path = lambda v: (1.5 - 1.28 * v + .08 * sin(pi * v), -.4 + 1.95 * v + .25 * max(0, v - .85) * 4)
    prof = [(-.27, .14), (-.26, .02), (-.2, 0), (.2, 0), (.26, .02), (.27, .14)]
    for k in range(5):
        (x0, y0), (x1, y1) = prof[k], prof[k + 1]
        sheet('e0b024' if k in (0, 4) else 'c9d0d3', lambda u, v: (x0 + (x1 - x0) * u, max(.14, path(v)[0]) + y0 + (y1 - y0) * u, path(v)[1]), 1, 14, 'gloss')
    sheet(WHITE, lambda u, v: ((2 * u - 1) * .2, max(.14, path(v)[0]) + .02 + .07 * (1 - (2 * u - 1) ** 2) * min(1, 6 * (1 - v), 6 * v + .2), path(v)[1]), 8, 16, 'snow', both=False)
    snow(0, 1.52, -.65, .5, .5, .12)
    snow(0, -.06, 1.7, 1, .7, .16)


def seesaw():
    lathe('b3322b', 0, 0, 0, [(.16, 0), (.12, .06), (.06, .4), (.05, .46)], 10, 'gloss')
    t = rot('Z', .17)
    box('e0b024', 0, .5, 0, 2.7, .06, .22, .015, 'gloss', t)
    for s in (-1, 1):
        x, y = s * 1.02, .5 + s * .175
        tube(steel, [(x, y, -.08), (x, y + .26, -.1), (x, y + .26, .1), (x, y, .08)], .014, 6, 3, 'metal')
        snow(s * 1.2, .52 + s * .205, 0, .28, .22, .09)
    snow(0, -.06, 0, .9, .7, .13)


def sled():
    """Forgotten outside by somebody small."""
    for s in (-1, 1):
        tube(steel, [(s * .19, .04, -.5), (s * .19, .035, .3), (s * .19, .1, .5), (s * .19, .24, .54)], .014, 6, 4, 'metal')
        for z in (-.35, .15):
            tube(steel, [(s * .19, .04, z), (s * .16, .2, z)], .012, 5, 0, 'metal')
    for i in range(5):
        box(['b3322b', 'b98a4e'][i % 2], -.16 + i * .08, .215, -.08, .07, .02, .95, .005, 'wood')
    tube('d9c9a0', [(-.19, .24, .54), (-.1, .05, .8), (.12, .03, .85), (.19, .24, .54)], .008, 5, 6, 'cloth')
    snow(0, .225, -.12, .36, .8, .08)


def cat():
    """She owns the street."""
    c, d = 'c98a4a', 'a86c34'
    sheet(c, lambda u, v: (.1 * (1 - .35 * v) * cos(tau * u) * sin(pi * (.04 + .92 * v)) ** .45, .02 + .27 * v, -.03 + .05 * v + .13 * (1 - .5 * v) * sin(tau * u) * sin(pi * (.04 + .92 * v)) ** .45), 16, 10, 'pile', lambda u, v: d if sin(v * 26) > .55 else c, both=False)
    ball(c, 0, .335, .055, .075, 12, .88, 1., 'pile')
    ball('efe0c6', 0, .315, .118, .033, 8, .7, .7, 'pile')
    ball('c9605a', 0, .328, .143, .008, 6, kind='gloss')
    ball('efe0c6', 0, .17, .075, .055, 8, 1.2, .7, 'pile')
    for s in (-1, 1):
        lathe([c, c, d], s * .045, .385, .05, [(.028, 0), (.018, .03), (0, .06)], 6, 'pile', squash=.6)
        ball('d9d24a', s * .028, .345, .12, .013, 8, 1.1, .5, 'gloss')
        ball('14171b', s * .028, .345, .127, .006, 6, 1.7, .4, 'gloss')
        ball(c, s * .05, .022, .12, .03, 8, .75, 1.5, 'pile')
        for k in range(3):
            tube('efe9dc', [(s * .025, .318 - .006 * k, .14), (s * .1, .325 - .016 * k, .15)], .0012, 3, 0, 'gloss')
    tube(c, [(.05, .04, -.13), (.17, .03, -.08), (.18, .03, .06), (.1, .03, .14)], .022, 8, 6, 'pile', taper=.8)


walls = (gasline, splitac, niche, signblade, ladder, firewood, camera, cables)
pieces = {f.__name__: f for f in (*walls, parapet, aerial, vents, condenser, roofhut, skylight, pole, cabinet, postbox, phonebooth, hydrant, signpost, bollards, cart, motorbike, cabledrum, bricks, planter, cypress, curb, festoon, swing, slide, seesaw, sled, cat)}
hung = {f.__name__ for f in walls}
forge('quarter.glb', pieces, walled=lambda name: name in hung, samples=24, reach=.3)
