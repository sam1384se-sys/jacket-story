"""Finer things on the houses of the town.

Run from anywhere with Blender 5.3 or its Python module:
    python tools/details.py [output folder] [name ...]
Every piece hangs on a wall: x right, y up, z out of the wall, in metres.
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import forge as _f
from forge import *

ice, soot = 'cfe6f5', '2a2622'


def shanashir():
    """A wooden bay with coloured glass, as they hang over old lanes."""
    w, h, d = 1.62, 1.95, .52
    box(wood, 0, -h / 2, d / 2, w + .1, .1, d + .08, .015, 'wood')
    box(wood, 0, h / 2, d / 2, w + .16, .09, d + .12, .015, 'wood')
    for s in (-1, 1):
        tube(walnut, [(s * .62, -h / 2 - .5, .02), (s * .62, -h / 2 - .42, .2), (s * .62, -h / 2 - .12, .36), (s * .62, -h / 2 - .04, .5)], .035, 7, 6, 'wood')
        box(walnut, s * .62, -h / 2 - .28, .03, .08, .5, .06, .01, 'wood')
    # A skirt of cut boards below, panes above.
    for i in range(9):
        x = -w / 2 + .09 + i * (w - .18) / 8
        panel(['8a5530', '7a4928'][i % 2], [(x - .08, -h / 2 + .03), (x + .08, -h / 2 + .03), (x + .08, -.32), (x, -.27), (x - .08, -.32)], d + .005, .025, 'wood')
        lathe(brass, x, -.52, d + .008, [(.026, 0), (.012, .016), (0, .018)], 8, turn=rot('X', pi / 2))
    tones = ['d8432f', 'f0a92e', '2f9f8a', '3a6fd0', 'efe3c4']
    for i in range(4):
        x0 = -w / 2 + .05 + i * .383
        for j in range(3):
            for k in range(2):
                box(tones[(i * 2 + j + k * 3) % 5] if j == 2 or (i + j + k) % 3 == 0 else 'ffd9a0', x0 + .1 + k * .176, -.13 + j * .33, d - .005, .16, .31, .008, 0, 'glow')
        box(walnut, x0 - .005, .25, d + .005, .05, 1.3, .05, .008, 'wood')
        box(walnut, x0 + .188, .25, d + .005, .018, 1.2, .03, 0, 'wood')
    box(walnut, w / 2 - .045, .25, d + .005, .05, 1.3, .05, .008, 'wood')
    for y in (-.3, .04, .37, .71, .9):
        box(walnut, 0, y, d + .005, w - .06, .035, .035, .005, 'wood')
    for s in (-1, 1):
        box('7a4928', s * (w / 2 - .02), -.62, d / 2, .04, .66, d, .006, 'wood')
        box('ffd9a0', s * (w / 2 - .03), .28, d / 2, .012, 1.16, d - .12, 0, 'glow')
        for y in (-.29, .28, .88):
            box(walnut, s * (w / 2 - .02), y, d / 2, .045, .05, d, .005, 'wood')
        box(walnut, s * (w / 2 - .02), .28, d / 2, .05, 1.2, .035, .004, 'wood')
    for i in range(13):
        x = -w / 2 + .02 + i * (w - .04) / 12
        ball(walnut, x, h / 2 - .09, d + .05, .032, 7, 1.3, 1., 'wood')
    snow(0, h / 2 + .045, d / 2, w + .2, d + .16, .11)


def plinth():
    """Two metres of rough stone at the foot of a wall."""
    for r, (y, h) in enumerate(((.13, .25), (.37, .21))):
        x = -1.
        i = 0
        while x < .99:
            w = min(1 - x, [.42, .34, .5, .38, .46][(i + r * 2) % 5])
            if 1 - x - w < .12:
                w = 1 - x
            box(['a89a86', '9a8f80', 'b5a792', '8f877c'][(i * 3 + r) % 4], x + w / 2, y, .035, w - .012, h - .012, .07 + .012 * ((i * 7 + r) % 3), .018, 'stone')
            x += w
            i += 1
    box('b8ab96', 0, .5, .045, 2, .055, .11, .014, 'stone')
    snow(0, .52, .06, 1.98, .1, .035)


def brickwork():
    """A band of turned bricks: lozenges with a turquoise heart."""
    box('6f4030', 0, 0, .006, 2, .62, .012, 0, 'stone')
    for y in (-.33, .33):
        box('b5673f', 0, y, .035, 2, .055, .07, .008, 'stone')
    for i in range(4):
        x = -.75 + i * .5
        for q in range(4):
            sx, sy = (1 if q in (0, 3) else -1), (1 if q < 2 else -1)
            for k in range(3):
                t = (k + .5) / 3
                box(['a85c3a', 'b86c45', '94502f'][(k + q) % 3], x + sx * .22 * (1 - t), sy * .25 * t, .032, .115, .05, .05, .006, 'stone', rot('Z', np.arctan2(sy * .25, -sx * .22)))
        box(['2f9aa8', '3f7fc0'][i % 2], x, 0, .03, .15, .15, .04, .008, 'gloss', rot('Z', pi / 4))
        ball('f0cf80', x, 0, .052, .018, 7, 1., .5)
        for sy in (-1, 1):
            box('2f9aa8', x + .25, sy * .24, .028, .08, .08, .03, .005, 'gloss', rot('Z', pi / 4))


def icicles():
    """They grow wherever a warm roof meets a cold night."""
    g = np.random.default_rng(5)
    for i in range(24):
        x = -1 + (i + .5) / 12 + g.uniform(-.025, .025)
        l = .07 + .34 * g.random() ** 2.2
        r = .012 + .02 * l / .4
        lathe([ice, 'b5d6ee', '9cc6e6', ice], x, -l, g.uniform(-.02, .02), [(0, 0), (r * .45, l * .3), (r * .8, l * .7), (r * 1.3, l)], 6, 'glass')
    for i in range(8):
        ball('e8f2fb', -1 + (i + .5) / 4, .0, 0, .05, 7, .55, 1., 'snow')


def tilepanel():
    """Seven-colour tiles: a vase, two birds and more flowers than leaves."""
    box('1f4f86', 0, 0, .012, 1.16, 1.5, .024, .004, 'gloss')
    for i in range(9):
        for s in (-1, 1):
            box(['e8dcc0', '2f9aa8'][i % 2], s * .53, -.68 + i * .17, .028, .09, .16, .014, .004, 'gloss')
    for i in range(6):
        for s in (-1, 1):
            box(['2f9aa8', 'e8dcc0'][i % 2], -.4 + i * .16, s * .7, .028, .15, .09, .014, .004, 'gloss')
    arch = [(-.44, -.61), (.44, -.61), (.44, .2), (.36, .42), (.16, .54), (0, .63), (-.16, .54), (-.36, .42), (-.44, .2)]
    panel('f3ead2', arch, .034, .01, 'gloss')
    vase = [(-.09, -.52), (.09, -.52), (.06, -.46), (.15, -.36), (.16, -.24), (.07, -.13), (.1, -.07), (-.1, -.07), (-.07, -.13), (-.16, -.24), (-.15, -.36), (-.06, -.46)]
    panel('2f6fb0', vase, .046, .012, 'gloss')
    tube('e0a63c', [(-.15, -.28, .05), (0, -.32, .052), (.15, -.28, .05)], .012, 5, 3, 'gloss')
    g = np.random.default_rng(11)
    for i in range(9):
        a = pi * (.12 + .76 * i / 8)
        l = .34 + .2 * (i % 2)
        x, y = l * cos(a) * .78, -.07 + l * sin(a)
        tube('3f8a4f', [(0, -.08, .046), (x * .4, -.07 + (y + .07) * .6, .05), (x, y, .046)], .007, 4, 4, 'gloss')
        c = ['c8353f', 'e8853a', 'd85a8a', '7a4aa8', 'c8353f'][i % 5]
        for k in range(6):
            b = k * tau / 6
            ball(c, x + .034 * cos(b), y + .034 * sin(b), .05, .024, 7, 1., .4, 'gloss')
        ball('f4cf5a', x, y, .058, .018, 7, 1., .5, 'gloss')
        for k in range(2):
            q = .45 + .25 * k
            ball('4f9a55', x * q + .03 * (-1) ** k, -.07 + (y + .07) * q, .047, .022, 6, .7, .35, 'gloss')
    for s in (-1, 1):
        ball('2f9aa8', s * .3, -.34, .05, .055, 9, .72, .35, 'gloss')
        ball('2f9aa8', s * .25, -.27, .052, .03, 8, 1., .4, 'gloss')
        panel('1f6f8a', [(s * .34 + p, -.36 + q) for p, q in ((-.02, -.02), (.05 * s + .01, -.1), (.02 * s + .03, .02))][::1 if s > 0 else -1], .05, .006, 'gloss')
        panel('e8a23a', [(s * .222 + p, -.27 + q) for p, q in ((0, -.012), (0, .012), (-s * .035, 0))][::1 if s < 0 else -1], .054, .006, 'gloss')


def canopy():
    """Corrugated iron over a front door."""
    sheet('6f7f86', lambda u, v: (-.95 + 1.9 * u, .3 - .34 * v, .03 + .82 * v + .0), 2, 2, 'metal')
    sheet('8a969c', lambda u, v: (-.95 + 1.9 * u, .325 - .34 * v + .016 * cos(u * 17 * tau), .02 + .84 * v), 68, 2, 'metal')
    for s in (-1, 1):
        tube(iron, [(s * .8, .28, .02), (s * .8, -.03, .8)], .014, 6, 0)
        tube(iron, [(s * .8, -.35, .02), (s * .8, -.2, .3), (s * .8, -.03, .76)], .014, 6, 6)
        tube(iron, [(s * .8, p[1] - .13, p[0] + .16) for p in spiral(0, 0, 0, .09, 1., 0, 1.4, 12)], .008, 5, 0)
    n = 15
    for i in range(n):
        x = -.93 + 1.86 * i / (n - 1)
        panel('5a6a72', [(x - .055, -.03), (x - .055, -.09), (x, -.13), (x + .055, -.09), (x + .055, -.03)], .865, .006, 'metal')
    g = np.random.default_rng(3)
    v = lambda a, b: (-.96 + 1.92 * a, .35 - .33 * b + .075 * (sin(pi * a) ** .35) * (sin(pi * min(1, b * .93 + .06)) ** .45), .02 + .86 * b)
    sheet('e4eefb', v, 16, 8, 'snow')


def doorbell():
    """The wall beside a front door: number, letterbox, intercom, and a visitor's note."""
    box('1f4f86', 0, .62, .012, .24, .17, .02, .02, 'gloss')
    box(white, 0, .62, .024, .2, .13, .006, .01, 'gloss')
    for k, pts in enumerate(([(0, .04), (0, -.04)], [(-.014, -.04), (-.014, .04), (.012, .03), (.026, .042)])):
        tube('1f4f86', [(-.045 + k * .09 + x, .62 + y, .03) for x, y in pts], .008, 5, 0, 'gloss')
    box('9a3a34', 0, .13, .06, .3, .4, .12, .02, 'gloss')
    box('7a2c28', 0, .345, .07, .33, .035, .15, .01, 'gloss')
    box(dark, 0, .25, .121, .2, .022, .006, 0)
    box(brass, 0, .1, .122, .1, .07, .006, .008)
    panel('f3ead2', [(.0, .245), (.14, .215), (.155, .3), (.015, .33)], .15, .004)
    box(galv, .32, .3, .02, .13, .24, .04, .012)
    for i in range(4):
        box(iron, .32, .37 - i * .022, .042, .085, .008, .004)
    for i in range(3):
        cyl(white, .305, .26 - i * .045, .042, .012, .008, 10, 'gloss', 'z')
        box('f3ead2', .345, .26 - i * .045, .041, .035, .02, .003, 0)
    tube(iron, [(.32, .43, .02), (.32, .9, .015), (.1, 1.0, .015)], .008, 5, 4)
    snow(0, .36, .075, .32, .15, .045)


def vinewall():
    """A grape vine that waits for spring."""
    g = np.random.default_rng(21)
    main = [(-.1, 0, .06), (-.16, .5, .07), (.02, 1.1, .08), (-.08, 1.8, .07), (.16, 2.5, .08), (.04, 3.1, .07)]
    tube('4a3527', main, .045, 7, 26, taper=.35)
    tube('5a4230', [(.02, 0, .08), (.1, .6, .1), (-.06, 1.2, .1), (.12, 1.9, .09)], .028, 6, 18, taper=.4)
    line = curve(main, 8)
    for i in range(11):
        q = line[4 + int(i * (len(line) - 6) / 11)]
        s = 1 if i % 2 else -1
        l = g.uniform(.5, 1.15)
        pts = [q, q + (s * l * .4, .14 + .12 * g.random(), .01), q + (s * l * .75, .1 + .2 * g.random(), .0), q + (s * l, .24 * g.random() + .05, .0)]
        tube('5a4230', pts, .013, 5, 9, taper=.3)
        tw = curve([np.asarray(p, float) for p in pts], 5)
        tube('e4eefb', [p + (0, .014, .004) for p in tw[2:-2]], .011, 5, 0, 'snow')
        for k in range(4):
            p = tw[int(g.uniform(3, len(tw) - 1))]
            if g.random() < .5:
                ball(['7a4a28', '8f5a2c', '6a3f24'][k % 3], *(p + (.01, -.05, .02)), .034, 6, .9, .3)
            else:
                tube('5a4230', [p, p + (.05 * s, -.05, .02), p + (.02 * s, -.11, .03)], .005, 4, 4)
    for y in (.9, 1.9, 2.8):
        tube(iron, [(-1.05, y, .02), (1.05, y, .02)], .004, 4, 0)


def pigeons():
    """Four of them, and a fifth who does not get along with the rest."""
    for i, (x, s, c) in enumerate(((-.62, 1, '8c95a5'), (-.4, 1, '7a8494'), (-.2, -1, 'c9ccd2'), (.02, 1, '8c95a5'), (.6, -1, '6a5548'))):
        ball(c, x, .1, .06, .072, 10, .86, .82)
        ball(c, x + s * .065, .19, .062, .038, 9, 1.05, 1.)
        tube(['3f8f7a', '7a4f9a'][i % 2], [(x + s * .045, .15, .062), (x + s * .06, .175, .062)], .036, 8, 0, 'gloss')
        panel(['6d7686', '5d6676', 'aab0ba'][i % 3], ([(x - s * .04, .06), (x - s * .19, .03), (x - s * .17, .08), (x - s * .05, .13)])[::-1 if s > 0 else 1], .078, .03)
        lathe('e8a23a', x + s * .1, .19, .062, [(.009, 0), (.006, .014), (0, .028)], 5, turn=rot('Z', -s * pi / 2))
        for d in (-1, 1):
            ball('e0452f', x + s * .08, .198, .062 + d * .03, .006, 5)
            tube('d0705a', [(x + d * .018, .04, .06), (x + d * .018, 0, .07)], .005, 4, 0)


def capsule():
    """Gas bottles, a broom and a stack of firewood under the snow."""
    for x, c in ((-.62, '3f7f8a'), (-.28, 'c8582f')):
        lathe([c] * 7 + [iron, iron], x, 0, .2, [(.13, .0), (.145, .03), (.15, .08), (.15, .48), (.14, .55), (.1, .61), (.05, .635), (.05, .66), (.0, .66)], 16, 'gloss')
        for k in range(3):
            tube(c, [(x + .1 * cos(k * 2.1), .6, .2 + .1 * sin(k * 2.1)), (x + .1 * cos(k * 2.1), .72, .2 + .1 * sin(k * 2.1))], .008, 5, 0, 'gloss')
        ring_ = [(x + .1 * cos(a), .72, .2 + .1 * sin(a)) for a in np.linspace(0, tau, 17)]
        tube(c, ring_, .011, 5, 0, 'gloss')
        cyl(brass, x, .69, .2, .02, .07, 8)
        snow(x, .56, .2, .2, .2, .05)
    g = np.random.default_rng(8)
    for r in range(4):
        for k in range(5 - r % 2):
            x = .12 + k * .16 + (r % 2) * .08
            c = ['8a6242', '7a5236', '9a7350'][(k + r) % 3]
            rr = .07 + .008 * g.random()
            cyl(c, x, .075 + r * .135, .2, rr, .34, 9, 'plain', 'z')
            cyl('d9b482', x, .075 + r * .135, .371, rr * .86, .006, 9, 'plain', 'z')
            tube('b88a58', arc(x, .075 + r * .135, .375, rr * .45, 0, tau, 9), .004, 4, 0)
    snow(.44, .55, .2, .78, .36, .08)
    tube(wood, [(-.98, .0, .22), (-.93, 1.25, .05)], .014, 7, 0, 'wood')
    lathe('c9a25a', -.985, -.0, .225, [(.13, .0), (.1, .16), (.035, .32), (.02, .38)], 12, 'cloth', squash=.45)


def walllamp():
    """A shop lamp on a swan neck."""
    cyl(brass, 0, 0, .012, .06, .024, 16, axis='z')
    tube(iron, [(0, 0, .02), (0, .06, .16), (0, .2, .32), (0, .24, .46), (0, .13, .54)], .014, 8, 7)
    lathe(['2f6b62'] * 4 + ['f0e6cc'] * 3, 0, 0, .54, [(.02, .14), (.05, .125), (.09, .07), (.17, .0), (.165, -.002), (.085, .06), (.03, .1)], 18, 'gloss')
    ball('ffdf9c', 0, .015, .54, .05, 10, 1., 1., 'glow')
    snow(0, .1, .54, .16, .16, .06)


def posters():
    """Notices, one over the other: a lost cat, a concert, and a coat."""
    for i, (x, y, w, h, c, a) in enumerate(((-.36, .06, .42, .58, 'efe0bd', .03), (.08, .12, .4, .54, 'c8443a', -.04), (.44, -.02, .34, .46, 'f4f1e6', .05), (-.08, -.3, .36, .26, '3f8f9a', -.02))):
        t = rot('Z', a)
        def lay(col, dx, dy, ww, hh, out=0., kind='plain'):
            q = t @ np.array((dx, dy, 0))
            box(col, x + q[0], y + q[1], .008 + i * .003 + out, ww, hh, .003, 0, kind, t)
        lay(c, 0, 0, w, h)
        if i == 0:
            lay('2a2622', 0, h * .36, w * .8, .05, .002)
            ball('e08a3a', x, y - .02, .02, .085, 10, 1., .2)
            for s in (-1, 1):
                panel('e08a3a', [(x + s * .05 + p, y + .04 + q) for p, q in ((-.03, 0), (.03, 0), (s * .012, .06))], .03, .004)
                ball('2a2622', x + s * .03, y - .01, .036, .01, 6, 1., .4)
            for k in range(3):
                lay('6a5a48', 0, -h * .26 - k * .035, w * (.7 - .12 * k), .012, .002)
        elif i == 1:
            tube('f6d48a', arc(x - .04, y - .08, .022, .075, 0, tau, 17), .012, 5, 0)
            tube('f6d48a', [(x + .03, y - .03, .022), (x + .13, y + .13, .022)], .012, 5, 0)
            for k in range(2):
                lay('f6d48a', 0, -h * .34 - k * .035, w * .7, .014, .002)
        elif i == 2:
            lay('24365c', 0, .02, w * .56, h * .5, .002)
            lay('e8862a', 0, .02, .014, h * .5, .004)
            for s in (-1, 1):
                lay('24365c', s * w * .34, .04, .06, h * .36, .002)
            lay('b8392e', 0, -h * .38, w * .7, .04, .002)
        else:
            for k in range(4):
                lay('f4f1e6', 0, .08 - k * .045, w * (.8 - .1 * (k % 2)), .014, .002)


def snowman():
    """Somebody had time."""
    ball('e8f0fb', 0, .3, .42, .34, 16, .92, 1., 'snow')
    ball('e8f0fb', 0, .78, .42, .245, 16, .92, 1., 'snow')
    ball('e8f0fb', 0, 1.14, .42, .17, 16, .96, 1., 'snow')
    lathe('e8762a', 0, 1.14, .57, [(.026, 0), (.018, .08), (0, .17)], 8, turn=rot('X', pi / 2))
    for s in (-1, 1):
        ball(soot, s * .06, 1.19, .57, .018, 7)
        tube('5a4230', [(s * .2, .84, .42), (s * .42, .98, .46), (s * .56, 1.1, .5)], .013, 5, 4)
        tube('5a4230', [(s * .45, 1.0, .465), (s * .52, .98, .5)], .008, 4, 0)
    for k in range(5):
        a = pi * (1.2 + .6 * k / 4)
        ball(soot, .075 * cos(a), 1.12 + .07 * sin(a), .575 - .01 * abs(k - 2), .011, 6)
    for k in range(3):
        ball(soot, 0, .68 + k * .1, .64 - .012 * k, .018, 7)
    tube('b03a3f', [(.17 * cos(a), .99 + .01 * sin(3 * a), .42 + .17 * sin(a)) for a in np.linspace(0, tau, 21)], .034, 7, 0, 'cloth')
    sheet('b03a3f', lambda u, v: (.05 + .09 * u + .02 * v, .99 - .36 * v, .6 + .03 * sin(v * 3) + .01 * cos(u * 6)), 5, 9, 'cloth', paint=lambda u, v: 'e8dcc0' if int(v * 9) % 3 == 1 else 'b03a3f')
    lathe(['24365c'] * 3 + ['e8862a'] * 2 + ['24365c'] * 3, 0, 1.24, .42, [(.165, 0), (.17, .04), (.16, .07), (.158, .071), (.15, .1), (.149, .101), (.1, .2), (0, .24)], 16, 'cloth')
    ball('e8862a', 0, 1.5, .42, .04, 9, 1., 1., 'cloth')


def pigeonloft():
    """A pigeon fancier's loft for the roof."""
    box('7a8f6a', 0, .55, 0, 1.5, .9, 1., .02)
    for s in (-1, 1):
        for d in (-1, 1):
            box(walnut, s * .72, .28, d * .46, .08, .56, .08, .01, 'wood')
    for i in range(3):
        for j in range(2):
            x, y = -.46 + i * .46, .4 + j * .36
            box(soot, x, y, .505, .26, .22, .01, 0)
            for k in range(4):
                tube(galv, [(x - .1 + k * .066, y - .11, .515), (x - .1 + k * .066, y + .11, .515)], .004, 4, 0)
            box(wood, x, y - .135, .56, .3, .02, .12, .004, 'wood')
    box('c8443a', 0, 1.02, .02, 1.7, .05, 1.2, .01)
    snow(0, 1.045, .02, 1.66, 1.16, .12)
    for x, s in ((-.42, 1), (.1, -1)):
        ball('c9ccd2', x, .35, .58, .06, 8, .86, .82)
        ball('c9ccd2', x + s * .055, .42, .58, .032, 8)


def sash():
    """A wooden window of a closed house, 1.1 by 1.35 metres. The glass stands behind it."""
    w, h, z = 1.1, 1.35, .05
    for s in (-1, 1):
        box('ffffff', s * (w / 2 + .035), 0, z, .1, h + .16, .1, .016, 'tint')
        box('f4f4f4', s * (w / 2 - .03), 0, z - .005, .05, h, .05, .01, 'tint')
        box('f4f4f4', s * .03, -.12, z - .005, .055, h - .26, .055, .01, 'tint')
    for y, k in ((h / 2 + .035, .1), (-h / 2 - .035, .1)):
        box('ffffff', 0, y, z, w + .17, k, .1, .016, 'tint')
    box('f4f4f4', 0, h / 2 - .02, z - .005, w, .05, .05, .01, 'tint')
    box('f4f4f4', 0, -h / 2 + .025, z - .005, w, .06, .05, .01, 'tint')
    box('ffffff', 0, .33, z, w, .062, .07, .012, 'tint')
    box('f4f4f4', 0, .29 + .19, z - .01, .03, .33, .03, .006, 'tint')
    for s in (-1, 1):
        box('f4f4f4', s * .27, -.12, z - .012, .45, .026, .03, .006, 'tint')
        for y in (-.5, .2):
            cyl(iron, s * (w / 2 - .004), y, z + .035, .011, .075, 8)
    box(brass, .03, -.17, z + .03, .022, .09, .012, .004, 'metal')
    tube(brass, [(.03, -.17, z + .035), (.03, -.17, z + .06), (.03, -.24, z + .065)], .008, 6, 3, 'metal')
    box('ffffff', 0, -h / 2 - .1, .1, w + .26, .05, .2, .012, 'tint')
    snow(0, -h / 2 - .077, .11, w + .24, .18, .055)
    for x, k in ((-w / 2 + .1, .13), (w / 2 - .12, .1), (-.1, .08), (.12, .09)):
        ball('e8f0fb', x, -h / 2 + .055, z + .015, k, 8, .3, .2, 'snow')
    snow(0, .36, z + .02, w - .05, .045, .018)
    g = np.random.default_rng(2)
    for i in range(7):
        x, l = -w / 2 + .05 + i * w / 7 + .06 * g.random(), .05 + .17 * g.random() ** 2
        lathe([ice, 'b5d6ee', ice], x, -h / 2 - .12 - l, .185, [(0, 0), (.008, l * .5), (.016, l)], 6, 'glass')


def bay():
    """One casement of a shop window, a metre wide, seen from the street. Its glass
    stands eleven centimetres inside the wall."""
    w, h, z = 1., 1.35, -.07
    for s in (-1, 1):
        box('ffffff', s * (w / 2 - .03), 0, z, .06, h, .06, .01, 'tint')
        box('f2f2f2', s * (w / 2 - .07), -.13, z - .01, .04, h - .34, .045, .008, 'tint')
    for y in (h / 2 - .035, -h / 2 + .045):
        box('ffffff', 0, y, z, w, .07 if y > 0 else .09, .06, .01, 'tint')
    box('ffffff', 0, .37, z, w, .055, .07, .01, 'tint')
    for i in (-1, 1):
        box('f2f2f2', i * w / 6, .5, z - .01, .022, .24, .03, .004, 'tint')
    for y in (-.45, .15):
        cyl(iron, -w / 2 + .055, y, z + .035, .01, .08, 8)
    box(stone, 0, -h / 2 - .035, .015, w, .07, .33, .014, 'stone')
    snow(0, -h / 2 - .005, .06, w, .2, .05)
    for x, k in ((-.36, .13), (.34, .1)):
        ball('e8f0fb', x, -h / 2 + .09, z + .02, k, 8, .3, .2, 'snow')


def bayin():
    """The same casement from the room, with its handle and a window board."""
    w, h, z = 1., 1.35, -.15
    for s in (-1, 1):
        box('fffaf0', s * (w / 2 - .03), 0, z, .06, h, .06, .01, 'gloss')
        box('f4eee0', s * (w / 2 - .07), -.13, z + .01, .04, h - .34, .045, .008, 'gloss')
    for y in (h / 2 - .035, -h / 2 + .045):
        box('fffaf0', 0, y, z, w, .07 if y > 0 else .09, .06, .01, 'gloss')
    box('fffaf0', 0, .37, z, w, .055, .07, .01, 'gloss')
    for i in (-1, 1):
        box('f4eee0', i * w / 6, .5, z + .01, .022, .24, .03, .004, 'gloss')
    cyl(brass, -w / 2 + .07, -.1, z + .045, .018, .02, 10, axis='z')
    tube(brass, [(-w / 2 + .07, -.1, z + .05), (-w / 2 + .07, -.1, z + .08), (-w / 2 + .07, -.2, z + .085)], .009, 6, 3)
    box('fffaf0', 0, -h / 2 - .025, -.03, w, .05, .36, .012, 'gloss')


def drapes():
    """A rod with two curtains held back, and pots on the board. Two metres wide."""
    W, H = 2., 1.35
    cyl(brass, 0, H / 2 + .2, .1, .014, W + .55, 8, axis='x')
    for s in (-1, 1):
        ball(brass, s * (W / 2 + .29), H / 2 + .2, .1, .035, 10)
        for i in range(7):
            cyl(brass, s * (W / 2 + .24 - i * .066), H / 2 + .2, .1, .024, .008, 8, axis='x')

        def drape(u, v):
            tie = 1 - .5 * np.exp(-((v - .62) / .2) ** 2)
            x = W / 2 + .27 - (.44 * u) * tie
            return s * x, H / 2 + .19 - 1.95 * v, .1 + .032 * sin(u * 38) * (.5 + .5 * tie)
        sheet('ffffff', drape, 32, 10, 'tint', lambda u, v: 'c9c9c9' if v > .94 else 'ffffff')
        tube(brass, [(s * (W / 2 + .3), H / 2 - 1.0, .03), (s * (W / 2 + .17), H / 2 - 1.06, .16), (s * (W / 2 + .02), H / 2 - 1.0, .07)], .013, 5, 5)
    pot(-.6, -H / 2, -.02, .62, clay, True, False)
    pot(.7, -H / 2, -.02, .5, '35557f', True, False)


def mirrorframe():
    """An arched frame of walnut and gilt with a border of cut mirror, as in the old houses."""
    w, foot, sh, crown = .39, -.68, .4, .72

    def arch(k):
        # The same curve as the glass, pushed outwards by k.
        out = []
        for s in (1, -1):
            pts = [(w + k, sh)]
            p0, p1, p2, p3 = (w + k, sh), (w + k, .58 + k * .8), (.16 + k * .3, .58 + k), (0, crown + k * 1.15)
            for i in range(1, 11):
                t = i / 10
                pts.append(tuple((1 - t) ** 3 * p0[j] + 3 * (1 - t) ** 2 * t * p1[j] + 3 * (1 - t) * t * t * p2[j] + t ** 3 * p3[j] for j in (0, 1)))
            out += [(s * x, y) for x, y in (pts if s > 0 else pts[::-1][1:])]
        return out
    ring = lambda k: [(-(w + k), foot - k)] + [(w + k, foot - k)] + arch(k)
    panel(walnut, ring(.125), .02, .02, 'wood')
    loop = lambda k, z: [(x, y, z) for x, y in ring(k)] + [(-(w + k), foot - k, z)]
    tube(walnut, loop(.115, .04), .026, 7, 0, 'wood')
    tube('e0b04e', loop(.088, .048), .009, 6, 0)
    tube('e0b04e', loop(.012, .046), .013, 7, 0)
    # Little facets of mirror between the two gilt beads.
    pts = ring(.05) + [(-(w + .05), foot - .05)]
    n = 0
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        l = np.hypot(x1 - x0, y1 - y0)
        c = max(1, round(l / .052))
        a = np.arctan2(y1 - y0, x1 - x0)
        for i in range(c):
            t = (i + .5) / c
            tilt = [.22, -.18, .1, -.26][n % 4]
            box(['b9cfdc', '9db6c8', 'd4e0e6', '7f9db2'][n % 4], x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, .034, min(.046, l / c - .004), .046, .014, .003, 'glass', rot('Z', a) @ rot('Y', tilt) @ rot('X', -tilt))
            n += 1
    # A palmette on the crown and a shelf with two candle cups at the foot.
    for i in range(7):
        a = pi * (.14 + .72 * i / 6)
        ball('e0b04e', .075 * cos(a), crown + .15 + .085 * sin(a), .04, .034, 8, 1.25, .5, 'metal')
    ball('2f9aa8', 0, crown + .155, .06, .03, 10, 1., .6, 'gloss')
    box(walnut, 0, foot - .15, .085, 1.04, .03, .17, .01, 'wood')
    for s in (-1, 1):
        tube(walnut, [(s * .4, foot - .32, .02), (s * .4, foot - .26, .08), (s * .4, foot - .17, .13)], .018, 6, 4, 'wood')
        lathe(brass, s * .43, foot - .135, .1, [(.034, 0), (.036, .006), (.014, .014), (.012, .035), (.024, .045), (.02, .06)], 12)
        cyl('fff3dc', s * .43, foot - .04, .1, .012, .09, 10)
    box('b03a3f', -.06, foot - .125, .1, .15, .02, .1, .004, 'cloth')
    tube('c98a4a', [(.02, foot - .126, .1), (.19, foot - .126, .1)], .008, 6, 0, 'wood')


pieces = {f.__name__: f for f in (sash, bay, bayin, drapes, shanashir, plinth, brickwork, icicles, tilepanel, canopy, doorbell, vinewall, pigeons, capsule, walllamp, posters, snowman, pigeonloft, mirrorframe)}
forge('details.glb', pieces, cloth=dict(sash=('gloss', None), bay=('gloss', None), drapes=('cloth', None)), walled=lambda name: name not in ('pigeonloft', 'bay', 'bayin', 'sash'), samples=32, reach=.2)
