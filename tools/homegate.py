"""The gate of the player's own house: enamel, brass, coloured glass and two lamps.

    python tools/homegate.py [output folder]
A stone frame, home-f, and two leaves, home-l and home-r. The street lies
towards +z. The leaves hang at z = 0, .98 m to each side, and their hinge is
their origin.
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import forge as _f
from forge import *

HINGE = .985
teal, deep, night, gold, bright = '2a8a90', '1d5f69', '17363f', 'c08a3e', 'e0b45a'


def arch(x0, x1, y0, y1, rise, n=9):
    """An outline with a pointed Persian head."""
    m, h = (x0 + x1) / 2, y1 - rise
    side = [(x1 - (x1 - m) * (t ** 1.7), h + rise * sin(t * pi / 2) ** .9) for t in [i / n for i in range(n + 1)]]
    return [(x0, y0), (x1, y0)] + side + [(2 * m - x, y) for x, y in reversed(side[:-1])]


def panel(c, points, *rest):
    # Mirrored outlines run the other way round. Turn them, or they face the wall.
    area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(points, [*points[1:], points[0]]))
    _f.panel(c, points if area > 0 else points[::-1], *rest)


def rim(c, pts, z, r=.011):
    tube(c, [(*p, z) for p in [*pts, pts[0]]], r, 6, 0)


def flower(x, y, z, r, petals, heart=bright):
    for i in range(6):
        a = i * tau / 6
        ball(petals, x + r * .62 * cos(a), y + r * .62 * sin(a), z, r * .42, 7, 1, .45, 'gloss')
    ball(heart, x, y, z + .006, r * .32, 7, 1, .6)


def leafs(s):
    x = lambda u: s * (HINGE - u)          # Measured from the hinge.
    mid = lambda u0, u1: x((u0 + u1) / 2)
    box(night, mid(.005, .984), 1.24, 0, .979, 2.44, .06, .008, 'metal')
    box(teal, mid(.04, .945), 1.24, .034, .905, 2.36, .022, .01, 'gloss')
    # A raised border with studs all the way round.
    for y in (.09, 2.39):
        box(deep, mid(.05, .935), y, .05, .885, .07, .022, .008, 'gloss')
    for u in (.082, .903):
        box(deep, x(u), 1.24, .05, .07, 2.36, .022, .008, 'gloss')
    for i in range(17):
        for u in (.082, .903):
            lathe(gold, x(u), .15 + i * .1362, .06, [(.021, 0), (.019, .007), (.009, .017), (0, .02)], 10, 'metal', turn=rot('X', pi / 2))
    for i in range(6):
        for y in (.09, 2.39):
            lathe(gold, x(.19 + i * .121), y, .06, [(.021, 0), (.019, .007), (.009, .017), (0, .02)], 10, 'metal', turn=rot('X', pi / 2))

    # Foot: a kick plate with a star of girih.
    c, y = mid(.13, .855), .43
    box(deep, c, y, .05, .66, .5, .016, .01, 'gloss')
    rim(gold, [(c - .32, y - .24), (c + .32, y - .24), (c + .32, y + .24), (c - .32, y + .24)], .06, .008)
    for r, col, z in ((.205, night, .062), (.18, turquoise, .07), (.115, bright, .078), (.07, 'a33a36', .086)):
        panel(col, star(c, y, r, 8, .7, pi / 8), z, .012, 'gloss')
    ball(bright, c, y, .096, .022, 12)
    for a in (-1, 1):
        for b in (-1, 1):
            tube(gold, [(p[0], p[1], .066) for p in spiral(c + a * .245, y + b * .165, 0, .055, 1.2, pi / 2 if a > 0 else 0, a * b, 14)], .006, 5, 0, 'metal')

    # Heart: a cypress under a pointed arch, with a bird on each side of the gate.
    x0, x1 = sorted((x(.14), x(.845)))
    pts = arch(x0, x1, .76, 1.86, .34)
    panel(night, pts, .056, .012, 'gloss')
    rim(gold, pts, .068, .012)
    inner = arch(x0 + .035, x1 - .035, .795, 1.82, .31)
    rim(bright, inner, .068, .005)
    m = (x0 + x1) / 2
    body = lambda t: .105 * sin(pi * min(1, t * 1.02 + .02) ** .72) ** .9
    ring_ = [(m + body(t) + .05 * t ** 5, .93 + .74 * t) for t in [i / 16 for i in range(17)]]
    ring_ += [(m - body(t) + .05 * t ** 5, .93 + .74 * t) for t in [i / 16 for i in range(16, -1, -1)]]
    panel('2f7a4a', ring_, .074, .014, 'gloss')
    rim(bright, ring_, .082, .006)
    for i in range(6):
        yy, w = 1.0 + i * .095, body(.09 + i * .13) * .72
        for e in (-1, 1):
            tube(bright, [(m, yy - .03, .084), (m + e * w * .55, yy + .004, .086), (m + e * w, yy + .042, .084)], .004, 5, 4, 'metal')
    tube('8a5530', [(m, .82, .078), (m, .94, .078)], .012, 7, 0, 'wood')
    # The vine starts at the foot of the tree and holds five flowers.
    for e in (-1, 1):
        vine = [(m + e * .02, .84, .076), (m + e * .14, .87, .08), (m + e * .24, .98, .078), (m + e * .17, 1.12, .08), (m + e * .2, 1.27, .078), (m + e * .27, 1.38, .08), (m + e * .2, 1.52, .078)]
        tube(gold, vine, .0065, 6, 5, 'metal', taper=.5)
        for k, (px, py, _) in enumerate(vine[1:]):
            for d in (-1, 1):
                a = d * .9 + (pi / 2 if e > 0 else pi / 2)
                ball('3f9a5a', px + .034 * cos(a), py + .034 * sin(a), .08, .014, 6, 1.5, .4, 'gloss')
        flower(m + e * .25, .98, .084, .042, 'd8433c')
        flower(m + e * .17, 1.16, .084, .034, 'e8dcc0', 'a33a36')
        flower(m + e * .2, 1.53, .084, .036, 'd8433c')
    # The bird sits on the side of the street lamp and looks at its mate.
    bx, by, f = m - s * .19, 1.345, -s
    ball('e8dcc0', bx, by, .09, .044, 12, .72, .5, 'gloss')
    ball('2f7fa8', bx - f * .012, by + .006, .1, .034, 10, .6, .45, 'gloss')
    ball('e8dcc0', bx + f * .042, by + .034, .094, .022, 10, 1, .7, 'gloss')
    ball(dark, bx + f * .049, by + .038, .108, .0045, 6)
    tube(bright, [(bx + f * .06, by + .033, .096), (bx + f * .082, by + .028, .096)], .006, 5, 0, taper=.2)
    for k in (-1, 0, 1):
        tube('2f7fa8', [(bx - f * .035, by - .004, .092), (bx - f * .1, by - .03 + k * .014, .092)], .008, 5, 0, 'gloss', taper=.6, flat=.5)

    # Head: half a fanlight of coloured glass. Both leaves together make the sun.
    cx, cy = x(.905), 1.96
    glassy = ['ffb24a', 'e0563c', '4fb0c8', 'ffd98a', '5fae6a']
    for k in range(5):
        a0, a1 = [pi / 2 + s * (.04 + (pi / 2 - .06) * (k + e) / 5) for e in (0, 1)]
        for r0, r1, col in ((.13, .235, glassy[k]), (.25, .35, glassy[(k + 2) % 5])):
            b0, b1 = a0 + s * .018, a1 - s * .018
            seg = [(cx + r0 * 1.9 * cos(b), cy + r0 * sin(b)) for b in (b0, (b0 + b1) / 2, b1)] + [(cx + r1 * 1.9 * cos(b), cy + r1 * sin(b)) for b in (b1, (b0 + b1) / 2, b0)]
            panel(col, seg, .05, .008, 'glow')
        tube(night, [(cx + .1 * 1.9 * cos(a1), cy + .1 * sin(a1), .06), (cx + .36 * 1.9 * cos(a1), cy + .36 * sin(a1), .06)], .009, 6, 0, 'metal')
    for r, w, col in ((.36, .014, gold), (.242, .009, night), (.12, .012, gold)):
        tube(col, [(cx + r * 1.9 * cos(pi / 2 + s * a), cy + r * sin(pi / 2 + s * a), .062) for a in [i * pi / 2 / 14 for i in range(15)]], w, 6, 0, 'metal')
    box(gold, mid(.13, .945), 1.945, .058, .8, .022, .022, .006, 'metal')

    # Lock side: plate, handle, keyhole. A knocker hangs on each leaf, as it should:
    # a heavy bar on one and a ring on the other.
    box(gold, x(.905), 1.07, .068, .062, .34, .014, .01, 'metal')
    tube(gold, [(x(.905), 1.14, .07), (x(.905), 1.14, .125), (x(.89), 1.14, .135), (x(.79), 1.13, .135)], .012, 8, 5, 'metal')
    ball(gold, x(.785), 1.13, .135, .018, 10)
    cyl(dark, x(.905), 1.0, .078, .009, .006, 10, axis='z')
    box(dark, x(.905), .985, .077, .008, .024, .006)
    k = x(.905)
    cyl(gold, k, 1.48, .07, .038, .016, 16, 'metal', 'z')
    if s < 0:
        tube(gold, [(k, 1.49, .08), (k, 1.48, .11), (k, 1.42, .118), (k, 1.34, .108)], .013, 8, 5, 'metal')
        ball(gold, k, 1.325, .102, .026, 12)
    else:
        tube(gold, arc(k, 1.42, .105, .06, 0, tau, 22), .011, 8, 0, 'metal')
        ball(gold, k, 1.482, .095, .018, 10)
    for yy in (.34, 1.24, 2.14):
        cyl(night, x(.0), yy, .035, .02, .15, 12, 'metal')
        box(night, x(.06), yy, .062, .12, .05, .012, .004, 'metal')
    if s < 0:
        # The strip that covers the gap between the leaves.
        box(night, x(.984), 1.24, .038, .034, 2.42, .022, .006, 'metal')
    # Inside there are only braces and a bolt.
    for yy in (.45, 1.24, 2.05):
        box(night, mid(.06, .93), yy, -.04, .87, .09, .02, .006, 'metal')
    box(gold, x(.86), 1.12, -.05, .16, .03, .02, .005, 'metal')


def home_f():
    box('b3a894', 0, .03, .12, 2.5, .06, .5, .014, 'stone')
    for s in (-1, 1):
        # A pier of dressed stone, with a strip of Yazd tiles let into it.
        for i in range(9):
            w = .33 if i % 2 else .29
            box(['b9ab92', 'a89a82', 'c2b59c'][(i * 2 + (s > 0)) % 3], s * 1.155, .06 + .146 + i * .292, .035, w, .284, .3, .014, 'stone')
        for i in range(8):
            box(['1f4f86', '2f8f95'][i % 2], s * 1.155, .5 + i * .165, .19, .15, .155, .016, .004, 'gloss')
            panel('e8dcc0', star(s * 1.155, .5 + i * .165, .062, 8, .62, 0), .2, .008, 'gloss')
            ball(bright, s * 1.155, .5 + i * .165, .206, .012, 7, 1, .5)
        box('c2b59c', s * 1.155, 2.73, .06, .4, .09, .4, .014, 'stone')
        # A lantern on a wrought bracket.
        x, z = s * 1.155, .43
        tube(iron, [(x, 2.36, .18), (x, 2.42, .3), (x, 2.4, z), (x, 2.33, z)], .012, 7, 6, 'metal')
        tube(iron, [(x, p[0], p[1]) for p in [(2.12, .19), (2.16, .27), (2.24, .31), (2.32, .27), (2.3, .22)]], .008, 6, 5, 'metal')
        lathe(iron, x, 2.21, z, [(.02, .13), (.035, .12), (.05, .1), (.105, .05), (.11, .035), (.085, .03)], 6, 'metal')
        lathe(iron, x, 1.9, z, [(.0, -.04), (.018, -.03), (.03, 0), (.075, .015), (.08, .03), (.06, .035)], 6, 'metal')
        lathe('ffc27a', x, 1.93, z, [(.058, 0), (.078, .3)], 6, 'glow')
        for i in range(6):
            a = i * tau / 6
            tube(iron, [(x + .061 * cos(a), 1.93, z + .061 * sin(a)), (x + .082 * cos(a), 2.235, z + .082 * sin(a))], .006, 5, 0, 'metal')
        snow(x, 2.315, z, .16, .16, .04)
    # Lintel with a row of tiles, a cornice, and a night's worth of snow.
    box('b9ab92', 0, 2.66, .03, 2.0, .24, .3, .012, 'stone')
    for i in range(11):
        x = -.9 + i * .18
        box(['1f4f86', '2f8f95'][i % 2], x, 2.66, .19, .17, .17, .016, .004, 'gloss')
        panel('e8dcc0', star(x, 2.66, .068, 8, .62, 0), .2, .008, 'gloss')
        ball(['a33a36', bright][i % 2], x, 2.66, .206, .014, 7, 1, .5)
    box('c2b59c', 0, 2.82, .08, 2.78, .09, .46, .016, 'stone')
    for i in range(17):
        box('a89a82', -1.28 + i * .16, 2.755, .2, .07, .05, .1, .006, 'stone')
    snow(0, 2.86, .1, 2.74, .44, .11)
    for i in range(15):
        x = rng.uniform(-1.3, 1.3)
        l = rng.uniform(.06, .19)
        cyl('cfe6f6', x, 2.775 - l / 2, .3, .002, l, 6, 'glass', r2=.012)
    # The enamel plate that carries the number.
    box('1f4f86', 0, 3.0, .12, .5, .2, .03, .02, 'gloss')
    rim('e8dcc0', [(-.225, 2.922), (.225, 2.922), (.225, 3.078), (-.225, 3.078)], .137, .005)


def side(s):
    def build():
        leafs(s)
        hinge = np.array((s * HINGE, 0, 0))
        for i, p in enumerate(_f.parts):
            _f.parts[i] = (p[0] - hinge, *p[1:])
    return build


forge('homegate.glb', {'home-f': home_f, 'home-l': side(-1), 'home-r': side(1)}, walled=lambda name: name.endswith('-f'), samples=48, reach=.16)
