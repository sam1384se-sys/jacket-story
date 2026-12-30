"""What stands in the streets of the town on a night of heavy snow.

Run from anywhere with Blender 5.3 or its Python module:
    python tools/street.py [output folder] [name ...]
Every piece stands on the ground: x right, y up, z to the front, in metres.
Sizes follow the solids of src/story/world.ts, which the player walks around.
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from forge import *

ice, soot, bark, frost = 'cfe6f5', '2a2622', '3a2e2a', 'e4eefb'
WHITE = 'dfeafa'


def lump(x, z, k=0.):
    """A cheap smooth noise from about -1 to 1."""
    return (sin(x * 2.3 + k) * cos(z * 2.9 - k) + .55 * sin(x * 5.9 - z * 4.1 + k * 2) + .3 * cos(x * 13. + z * 11. + k * 3)) / 1.6


def clods(n, spot, lo, hi):
    for _ in range(n):
        x, y, z = spot()
        r = rng.uniform(lo, hi)
        v = np.array([(a, b, c) for a in (-1, 0, 1) for b in (-1, 0, 1) for c in (-1, 0, 1) if (a, b, c) != (0, 0, 0)], float)
        m = bmesh.new()
        bmesh.ops.create_icosphere(m, subdivisions=1, radius=r)
        jag = rng.uniform(.72, 1.2, len(m.verts))
        m.verts.index_update()
        add([np.array(q.co) * jag[i] for i, q in enumerate(m.verts)], [tuple(q.index for q in f.verts) for f in m.faces], WHITE, 'snow', False, (x, y, z), rot('Y', rng.uniform(0, 6)))
        m.free()


def ridge(w, d, h, k, n=30):
    """Snow that a plough has thrown aside: steep to the road, lumpy, tapered."""
    def fn(u, v):
        a, b = 2 * u - 1, 2 * v - 1
        ends = max(0., 1 - abs(a) ** 5)
        side = max(0., 1 - abs(b) ** 2.2) ** .8
        crest = h * (1 + .34 * lump(a * w * .8, b, k)) * side * ends
        return a * w / 2, crest + .035 * lump(a * w * 2.6, b * 3, k + 2) * side * ends - .13, -b * d / 2 * (1 + .1 * lump(a * w, 0, k))
    sheet(WHITE, fn, n, 10, 'snow', both=False)
    clods(24, lambda: fn(rng.uniform(.06, .94), rng.uniform(.06, .94)), .02, .075)


def bank():
    ridge(2.4, .85, .46, 0)


def banklow():
    ridge(2.4, .95, .3, 4)


def heap():
    """What a shovel leaves behind. The old round mounds had the same size."""
    def fn(u, v):
        a, r = tau * u, v
        k = max(0., 1 - r ** 1.7)
        return .95 * r * cos(a) * (1 + .13 * sin(3 * a + 1)), .3 * k * (1 + .3 * lump(2 * r * cos(a), 2 * r * sin(a), 5)) - .1, .72 * r * sin(a) * (1 + .1 * cos(2 * a))
    sheet(WHITE, fn, 22, 8, 'snow', both=False)
    clods(14, lambda: fn(rng.uniform(0, 1), rng.uniform(.3, .97)), .02, .07)


def lamppost():
    """A municipal lamp of cast iron, with a goose neck and an enamel shade."""
    lathe(iron, 0, -.12, 0, [(.2, 0), (.2, .16), (.17, .2), (.155, .23), (.15, .5), (.165, .53), (.165, .57), (.12, .62), (.085, .74), (.062, .82), (.058, 1.3), (.075, 1.33), (.075, 1.37), (.056, 1.41), (.044, 3.3), (.07, 3.34), (.07, 3.4), (.04, 3.45), (.034, 3.74)], 14, 'metal')
    for i in range(8):
        a = tau * i / 8
        tube(iron, [(.153 * cos(a), .13, .153 * sin(a)), (.15 * cos(a), .4, .15 * sin(a))], .013, 5, 0, 'metal')
    for i in range(4):
        a = pi / 4 + tau * i / 4
        tube(iron, [(.06 * cos(a), .95, .06 * sin(a)), (.115 * cos(a), .78, .115 * sin(a)), (.16 * cos(a), .56, .16 * sin(a))], .012, 5, 4, 'metal')
    tube(iron, [(0, 3.66, 0), (.01, 3.95, 0), (.13, 4.16, 0), (.32, 4.18, 0), (.44, 4.08, 0)], .026, 8, 6, 'metal')
    tube(iron, spiral(.17, 3.88, 0, .13, 1.2, pi * .9, -1), .011, 5, 0, 'metal')
    tube(iron, [(.04, 3.5, 0), (.2, 3.62, 0), (.3, 3.9, 0), (.33, 4.17, 0)], .011, 5, 5, 'metal')
    # The shade, its lining and a glass globe inside a cage.
    lathe('2f5a52', .44, 3.86, 0, [(.235, 0), (.24, .012), (.19, .075), (.1, .13), (.06, .17), (.052, .25), (.028, .27)], 20, 'gloss')
    lathe(cream, .44, 3.858, 0, [(.23, .004), (.18, .066), (.05, .11)], 20, 'gloss')
    ball('ffe2b0', .44, 3.86, 0, .092, 12, 1.05, 1., 'glow')
    for i in range(5):
        a = tau * i / 5
        tube(iron, [(.44 + .1 * cos(a), 3.92, .1 * sin(a)), (.44 + .115 * cos(a), 3.84, .115 * sin(a)), (.44 + .02 * cos(a), 3.74, .02 * sin(a))], .0045, 4, 4, 'metal')
    # Snow on the shade and the neck, and icicles along the rim.
    lathe(WHITE, .44, 3.93, 0, [(.226, .0), (.225, .02), (.19, .09), (.11, .15), (.07, .19)], 18, 'snow')
    tube(WHITE, [(.05, 4.09, 0), (.13, 4.185, 0), (.32, 4.205, 0), (.4, 4.14, 0)], .026, 6, 5, 'snow', 1., .7)
    for i in range(9):
        a = tau * i / 9 + .2
        l = rng.uniform(.05, .17)
        lathe(ice, .44 + .232 * cos(a), 3.862 - l, .232 * sin(a), [(0, 0), (.004, l * .4), (.009, l)], 5, 'glass')
    lathe(WHITE, 0, .1, 0, [(.21, -.2), (.2, .02), (.17, .04)], 14, 'snow')
    # A service hatch, a number plate and what is left of a notice.
    box('3a434e', 0, .3, .158, .1, .2, .012, .004, 'metal')
    box('d8b04a', 0, 1.72, .062, .11, .07, .006, .002, 'gloss')
    sheet('d9d2bf', lambda u, v: (.063 * sin((u - .5) * 2.6), 1.5 - .24 * v - .02 * sin(u * 9) * v, .063 * cos((u - .5) * 2.6)), 7, 3, 'cloth', both=False)


def barrel():
    """An oil drum with holes knocked into it, and a fire that has burnt a while."""
    rust, burnt = '6a3a24', '2c1c18'
    prof = [(.285, 0), (.3, .012), (.3, .04), (.285, .05)]
    for y in (.3, .59):
        prof += [(.287, y - .04), (.306, y - .015), (.306, y + .015), (.287, y + .04)]
    prof += [(.287, .85), (.303, .865), (.303, .89), (.285, .895), (.27, .88), (.27, .6)]
    tones = [rust] * 4 + ['7a4229'] * 4 + ['5c3322'] * 4 + [burnt] * 6
    lathe(tones, 0, 0, 0, prof, 26, 'metal')
    for r, y, n in ((0, .2, 7), (1, .44, 7), (0, .72, 7)):
        for i in range(n):
            a = tau * (i + .5 * r) / n
            t = rot('Y', pi / 2 - a)
            box('ff5a12', .294 * cos(a), y, .294 * sin(a), .055, .075, .012, 0, 'glow', t)
            for s in (-1, 1):
                box(burnt, .3 * cos(a) - s * .036 * sin(a), y, .3 * sin(a) + s * .036 * cos(a), .012, .1, .022, .003, 'metal', t)
    lathe('ff6a1c', 0, .7, 0, [(.262, 0), (.2, .035), (0, .05)], 16, 'glow')
    for i in range(9):
        a, r = i * 2.4, rng.uniform(.03, .16)
        lean = rot('Z', rng.uniform(-.5, .5)) @ rot('X', rng.uniform(-.5, .5))
        cyl(['4a3022', '2a1c18', '5a3a28'][i % 3], r * cos(a), .86 + .05 * (i % 3), r * sin(a), .034, rng.uniform(.32, .46), 7, 'wood')
        parts[-1] = ((parts[-1][0] - (r * cos(a), .86, r * sin(a))) @ lean.T + (r * cos(a), .86, r * sin(a)), *parts[-1][1:])
    # The heat keeps a ring of ground bare; meltwater froze around it.
    lathe('8fb4cf', 0, -.1, 0, [(.62, 0), (.56, .035), (.4, .045), (.3, .045)], 20, 'glass')
    clods(8, lambda: ((lambda a: (.68 * cos(a), -.03, .68 * sin(a)))(rng.uniform(0, tau))), .025, .06)
    for i in range(4):
        a = .5 + i * .32
        cyl('6a4a30', .62 + .03 * i, .0 + .07 * (i % 2), .3 - .1 * i, .04, .5, 8, 'wood', 'z')


def bin():
    """The dented green container that people hide behind."""
    g, dark_ = '2b5c49', '1f4437'
    def side(y):
        return .69 + .06 * y / 1.05, .44 + .05 * y / 1.05
    v = []
    for y in (.16, 1.05):
        a, b = side(y)
        v += [(-a, y, b), (a, y, b), (a, y, -b), (-a, y, -b)]
    add(v, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (3, 2, 1, 0)], g, 'metal')
    for s in (-1, 1):
        for x in (-.5, -.17, .17, .5):
            a0, b0 = side(.2)
            a1, b1 = side(1.)
            tube(g, [(x * .95, .2, s * (b0 + .004)), (x, .98, s * (b1 + .004))], .022, 5, 0, 'metal', 1., .8)
        tube(dark_, [(s * .72, .72, -.26), (s * .81, .72, -.26), (s * .81, .72, .26), (s * .72, .72, .26)], .016, 6, 0, 'metal')
        for z in (-.36, .36):
            cyl('15181c', s * .56, .06, z, .085, .05, 12, 'cloth', 'z')
            box(iron, s * .56, .15, z, .09, .07, .1, .01, 'metal')
    box(g, 0, 1.06, .5, 1.54, .05, .035, .01, 'metal')
    box(g, 0, 1.06, -.5, 1.54, .05, .035, .01, 'metal')
    for s in (-1, 1):
        box(g, s * .765, 1.06, 0, .035, .05, 1.03, .01, 'metal')
    # Two lids. One does not close over the bags any more.
    for s, up in ((-1, .0), (1, .2)):
        t = rot('X', -up)
        box(dark_, s * .385, 1.105 + .5 * sin(up), .5 * (cos(up) - 1) * .5, .74, .035, 1.03, .012, 'gloss', t)
        tube(iron, [(s * .385 - .12, 1.13 + sin(up) * 1.0, .5), (s * .385 - .1, 1.17 + sin(up), .53), (s * .385 + .1, 1.17 + sin(up), .53), (s * .385 + .12, 1.13 + sin(up) * 1.0, .5)], .01, 5, 0, 'metal')
    snow(-.385, 1.115, 0, .76, 1.05, .15)
    n = len(parts)
    snow(.385, 0, 0, .74, 1.02, .12)
    parts[n] = (parts[n][0] @ rot('X', -.2).T + (0, 1.22, 0), *parts[n][1:])
    ball('23262c', .3, 1.08, .36, .15, 10, .7, .8, 'gloss')
    ball('2c3a5a', .56, 1.09, .3, .12, 9, .7, .8, 'gloss')
    box('d8b04a', 0, .62, side(.62)[1] + .012, .52, .2, .008, .003, 'gloss')
    box('b03a3f', 0, .62, side(.62)[1] + .017, .44, .035, .006, 0, 'gloss')
    # Bags at its foot, and a crate that nobody took.
    for x, z, r, c in ((-1.02, .16, .2, '23262c'), (-1.1, -.2, .24, '1c2430'), (-.94, .46, .15, '3a4456')):
        lathe(c, x, -.08, z, [(r * .62, 0), (r, r * .4), (r * .92, r * .95), (r * .5, r * 1.35), (r * .16, r * 1.5), (r * .24, r * 1.78)], 11, 'gloss', None, .9)
        lathe(WHITE, x, -.08 + r * .98, z, [(r * .9, 0), (r * .8, r * .2), (r * .42, r * .46), (0, r * .5)], 10, 'snow')


def bench():
    """Cast-iron ends, seven slats, and a cushion of snow."""
    for s in (-1, 1):
        x = s * .8
        tube(iron, [(x, -.08, .24), (x, .2, .2), (x, .42, .22)], .024, 6, 4, 'metal')
        tube(iron, [(x, -.08, -.26), (x, .22, -.18), (x, .44, -.2), (x, .9, -.33)], .024, 6, 5, 'metal')
        tube(iron, [(x, .43, -.2), (x, .43, .22)], .022, 6, 0, 'metal')
        tube(iron, [(x, .66, -.26), (x, .69, .02), (x, .66, .22), (x, .55, .25), (x, .43, .2)], .02, 6, 5, 'metal')
        for a, b in ((.18, .0), (.1, -.1)):
            tube(iron, [(x, .24 + a * cos(q), b + .09 * sin(q)) for q in np.linspace(0, tau, 11)], .009, 5, 0, 'metal')
    for i in range(4):
        box(['7b5236', '6d472f'][i % 2], 0, .455, -.15 + i * .11, 1.84, .032, .085, .008, 'wood')
    for i in range(3):
        box(['7b5236', '6d472f'][i % 2], 0, .6 + i * .12, -.225 - i * .035, 1.84, .085, .028, .008, 'wood', rot('X', -.28))
    snow(0, .47, .02, 1.8, .44, .13)
    snow(0, .885, -.3, 1.84, .07, .06)


def pavilion():
    """The summer-house in the square: six posts, brackets, rafters and a hipped roof."""
    for k in range(6):
        a = k * pi / 3
        x, z = 2.7 * cos(a), -2.7 * sin(a)
        lathe('b9ad9c', x, -.12, z, [(.2, 0), (.2, .26), (.17, .3), (.14, .32)], 12, 'stone')
        lathe('7d4a30', x, .2, z, [(.095, 0), (.12, .05), (.085, .12), (.105, .3), (.078, .55), (.072, 1.5), (.1, 1.62), (.08, 1.7), (.12, 1.8), (.12, 1.88)], 12, 'wood')
        # Carved capitals, as on the wooden porches of old houses.
        for j in range(3):
            box(['8a5530', '6d4128', '8a5530'][j], x, 2.13 + j * .1, z, .3 + j * .17, .095, .3 + j * .17, .02, 'wood')
        for s in (-1, 1):
            b = a + s * .27
            tube('7a4a30', [(x, 1.82, z), (2.62 * cos(a + s * .1), 2.14, -2.62 * sin(a + s * .1)), (2.5 * cos(b), 2.4, -2.5 * sin(b))], .03, 6, 5, 'wood')
        q, r = k * pi / 3 + pi / 3, 2.7
        x1, z1 = r * cos(q), -r * sin(q)
        l = hypot(x1 - x, z1 - z)
        turn = rot('Y', np.arctan2(z - z1, x1 - x))
        box('6d4128', (x + x1) / 2, 2.44, (z + z1) / 2, l + .2, .13, .13, .015, 'wood', turn)
        for i in range(9):
            t = (i + .5) / 9
            box('8a5530', x + (x1 - x) * t, 2.33, z + (z1 - z) * t, .03, .15, .03, .004, 'wood', turn)
        box('8a5530', (x + x1) / 2, 2.25, (z + z1) / 2, l - .3, .03, .04, .005, 'wood', turn)
    # Ceiling boards with a painted star, then the eaves.
    box('6a4630', 0, 2.56, 0, 6.3, .05, 6.3, .01, 'wood')
    for i in range(-7, 8):
        box('553522', i * .43, 2.515, 0, .06, .06, 6.36, .008, 'wood')
    for r, c, y in ((1.02, '2f8f95', 2.478), (.78, 'e8dcc0', 2.47), (.6, 'b03a3f', 2.462), (.36, 'e0b04e', 2.454)):
        n = 8
        p = star(0, 0, r, n, .72)
        v = [(q[0], y, q[1]) for q in p]
        add(v, [tuple(range(len(v)))], c, 'gloss')
    for s in (-1, 1):
        box('8a5530', 0, 2.62, s * 3.2, 6.5, .2, .06, .015, 'wood')
        box('8a5530', s * 3.2, 2.62, 0, .06, .2, 6.5, .015, 'wood')
        for i in range(22):
            u = -3.12 + i * 6.24 / 21
            for q in ((u, s * 3.225), (s * 3.225, u)):
                lathe('6d4128', q[0], 2.44, q[1], [(0, 0), (.028, .025), (.018, .05), (.03, .09)], 6, 'wood')
    # The snow lies thick on the hips and hangs over the edge.
    def roof(u, v):
        a, b = 2 * u - 1, 2 * v - 1
        m = max(abs(a), abs(b))
        hang = .09 * lump(a * 5, b * 5, 1)
        return a * 3.36, 2.7 + (1 - m) * 1.05 + (.22 + .4 * hang) * (1 - m ** 14) + (-.04 if m > .99 else 0), -b * 3.36
    sheet(WHITE, roof, 26, 26, 'snow', both=False)
    for i in range(46):
        u = rng.uniform(-3.2, 3.2)
        s = [-1, 1][i % 2]
        x, z = (u, s * 3.3) if i % 4 < 2 else (s * 3.3, u)
        l = rng.uniform(.07, .36)
        lathe(ice, x, 2.68 - l, z, [(0, 0), (.006, l * .4), (.016, l)], 5, 'glass')
    # A round stone table in the middle, with tea glasses that froze.
    lathe('a89a86', 0, -.12, 0, [(.8, 0), (.8, .14), (.68, .18), (.62, .5), (.74, .56), (.78, .62), (.78, .68), (.7, .69)], 20, 'stone')
    for i in range(10):
        a = tau * i / 10
        box(turquoise, .655 * cos(a), .22, .655 * sin(a), .2, .24, .02, .01, 'gloss', rot('Y', pi / 2 - a))
    lathe(WHITE, 0, .56, 0, [(.77, 0), (.72, .06), (.4, .11), (0, .12)], 20, 'snow')
    snow(0, -.12, 2.9, 2., .5, .2)


def shelter():
    """The bus stop: glass, a bench, a timetable and a burnt-out tube."""
    fr = '3d5a6e'
    for x in (-2.2, -.75, .75, 2.2):
        box(fr, x, 1.1, 0, .07, 2.44, .07, .01, 'metal')
    for x in (-2.2, 2.2):
        box(fr, x, 1.1, -1.5, .06, 2.44, .06, .01, 'metal')
        for y in (.32, 1.35, 2.16):
            box(fr, x, y, -.75, .04, .04, 1.5, .006, 'metal')
        box('56707f', x, .84, -.75, .015, .96, 1.42, 0, 'glass')
        box('56707f', x, 1.76, -.75, .015, .74, 1.42, 0, 'glass')
    for x in (-1.475, 0, 1.475):
        for y in (.32, 1.35, 2.2):
            box(fr, x, y, 0, 1.42, .045, .05, .006, 'metal')
        box('607c8c', x, .84, 0, 1.38, .96, .015, 0, 'glass')
        box('607c8c', x, 1.78, 0, 1.38, .78, .015, 0, 'glass')
    for i in range(4):
        box('8a5530', 0, .46, -.22 - i * .1, 3.4, .03, .08, .008, 'wood')
    for x in (-1.5, 0, 1.5):
        tube(iron, [(x, -.1, -.36), (x, .3, -.36), (x, .44, -.36)], .025, 6, 0, 'metal')
        box(iron, x, .43, -.36, .05, .03, .4, .005, 'metal')
    box('efe9dc', 1.475, 1.5, -.02, .8, 1., .02, .006, 'gloss')
    box('2f6f8a', 1.475, 1.9, -.033, .72, .14, .008, 0, 'gloss')
    for i in range(7):
        box(['5a6470', '8a929a'][i % 2], 1.475, 1.76 - i * .085, -.033, .62 - .1 * (i % 3), .028, .006, 0, 'gloss')
    box(fr, 0, 2.36, -.72, 4.7, .1, 1.86, .02, 'metal')
    box('e8c04a', 0, 2.36, -1.66, 4.7, .16, .03, .008, 'gloss')
    box('ffe9c8', -.6, 2.29, -.75, 1.2, .03, .07, .01, 'glow')
    snow(0, 2.41, -.72, 4.74, 1.9, .2)
    snow(-.4, .48, -.37, 2.4, .36, .05)
    for i in range(16):
        l = rng.uniform(.06, .26)
        lathe(ice, -2.25 + i * .3, 2.3 - l, -1.66, [(0, 0), (.005, l * .4), (.013, l)], 5, 'glass')


def kiosk():
    """A newspaper stand of the kind that also sells cigarettes, batteries and hope."""
    b = '2f6f8a'
    box('9a8f80', 0, -.02, 0, 1.86, .24, 1.86, .02, 'stone')
    box(b, 0, .52, 0, 1.78, .86, 1.78, .02, 'metal')
    for x in (-.86, .86):
        for z in (-.86, .86):
            box('24566c', x, 1.14, z, .09, 2.1, .09, .012, 'metal')
    box(b, 0, 2.06, 0, 1.8, .26, 1.8, .02, 'metal')
    for k in range(4):
        t = rot('Y', k * pi / 2)
        n = len(parts)
        if k in (0, 1):
            box('ffd9a0', 0, 1.44, .84, 1.6, .96, .01, 0, 'glow')
            for x in (-.53, 0, .53):
                box('24566c', x, 1.44, .87, .035, .98, .035, .005, 'metal')
            box('24566c', 0, 1.62, .87, 1.64, .03, .035, .005, 'metal')
            # Rows of magazines hang behind the glass, more lie on the counter.
            for i in range(8):
                for j in range(2):
                    box(['b03a3f', 'e8c04a', '2f8f95', 'efe9dc', '3a6fd0', 'e8862a', '54456f', '3f7a42'][(i * 3 + j * 5 + k) % 8], -.7 + i * .2, 1.79 - j * .5, .858, .15, .2, .01, .002, 'cloth')
            box('8a5530', 0, .97, 1.0, 1.7, .04, .34, .01, 'wood')
            for i in range(6):
                box(['efe9dc', 'd9d2bf'][i % 2], -.66 + i * .26, 1.02 + .012 * (i % 3), 1.02, .22, .05 + .02 * (i % 3), .28, .004, 'cloth')
            for i in range(9):
                u = -.8 + i * .2
                sheet(['b03a3f', 'efe9dc'][i % 2], lambda p, q, u=u: (u - .1 + .2 * p, 2.1 - .26 * q - .03 * sin(q * 3), .92 + .52 * q), 2, 4, 'cloth')
            snow(0, 2.0, 1.12, 1.8, .4, .07)
        else:
            for i in range(9):
                box('c9d2d6', 0, .99 + i * .108, .885, 1.6, .092, .02, .006, 'metal')
            box('d8b04a', .5, 1.3, .9, .3, .4, .006, 0, 'cloth')
        for i in range(n, len(parts)):
            parts[i] = (parts[i][0] @ t.T, *parts[i][1:])
    box('24566c', 0, 2.24, 0, 2.2, .1, 2.2, .02, 'metal')
    def roof(u, v):
        a, q = 2 * u - 1, 2 * v - 1
        m = max(abs(a), abs(q))
        return a * 1.17, 2.28 + (1 - m) * .36 + .15 * (1 - m ** 8) + .02 * lump(a * 3, q * 3, 2), -q * 1.17
    sheet(WHITE, roof, 14, 14, 'snow', both=False)
    for i in range(14):
        l = rng.uniform(.06, .24)
        x, z = ((-1.1 + i * .17), 1.1) if i % 2 else (1.1, -1.1 + i * .17)
        lathe(ice, x, 2.22 - l, z, [(0, 0), (.005, l * .4), (.013, l)], 5, 'glass')


def plane_tree(seed, h, boughs):
    """A bare chenar. Every bough carries its own line of snow."""
    r = np.random.default_rng(seed)
    trunk = [(0, -.15, 0), (.04, h * .22, .02), (-.05, h * .45, -.02), (.05, h * .7, .04), (.12, h * .97, 0)]
    lathe(bark, 0, -.14, 0, [(.24, 0), (.16, .12), (.12, .34)], 9, 'wood')
    tube('4a3b33', trunk, .115, 8, 5, 'wood', .22)
    spine = np.array(curve(trunk, 8))
    def snowline(p, w):
        tube(WHITE, [q + np.array((0, w * 1.25 + .008, 0)) for q in np.array(p)], w * 1.05 + .006, 5, 3, 'snow', .45, .8)
    for i in range(boughs):
        t = .34 + .62 * i / boughs
        root_ = spine[int(t * (len(spine) - 1))]
        a = i * 2.4 + r.uniform(-.3, .3)
        span = (1.75 - 1.25 * t) * r.uniform(.8, 1.15) * h / 4.6
        up = span * r.uniform(.45, .8)
        end = [root_ + np.array((span * f * cos(a + .25 * f), up * f ** 1.5 - .06 * sin(f * pi), span * f * sin(a + .25 * f))) for f in (0, .3, .62, 1.)]
        w = .042 * (1.25 - t)
        tube(bark, end, w, 6, 3, 'wood', .28)
        snowline(end[1:], w * .62)
        for j in range(4):
            f = .38 + .17 * j
            q = np.array(end[0]) * (1 - f) + np.array(end[3]) * f + np.array((0, up * (f ** 1.5 - f), 0))
            b = a + (1 if j % 2 else -1) * r.uniform(.5, 1.1)
            l = span * r.uniform(.28, .46)
            twig = [q, q + np.array((l * .5 * cos(b), l * .3, l * .5 * sin(b))), q + np.array((l * cos(b), l * r.uniform(.5, .9), l * sin(b)))]
            tube(bark, twig, .012, 4, 2, 'wood', .3)
            if j % 2:
                snowline(twig, .009)
            for m in (-1, 1):
                e = twig[1]
                tube(bark, [e, e + np.array((.2 * cos(b + m * .8), .16, .2 * sin(b + m * .8)))], .006, 3, 0, 'wood', .3)
            # The seed balls of a plane tree stay on all winter.
            if r.random() < .3:
                e = twig[2]
                tube(bark, [e, e - np.array((0, .11, 0))], .0025, 3, 0, 'wood')
                ball('6a5238', e[0], e[1] - .125, e[2], .021, 6, 1., 1., 'cloth')
    def foot(u, v):
        a = tau * u
        k = max(0., 1 - v ** 2)
        return .72 * v * cos(a) * (1 + .1 * sin(3 * a)), .2 * k * (1 + .25 * lump(2 * v * cos(a), 2 * v * sin(a), seed)) - .1, .72 * v * sin(a)
    sheet(WHITE, foot, 16, 5, 'snow', both=False)


def tree():
    plane_tree(3, 4.6, 11)


def treetwo():
    plane_tree(8, 4.9, 12)


def crates():
    """Fruit crates and a broom behind a shop."""
    for x, y, z, a in ((-.3, 0, .28, .1), (.24, 0, .3, -.12), (-.05, .3, .28, .3)):
        t = rot('Y', a)
        def at(q):
            return tuple(np.array(q) @ t.T + (x, y, z))
        for s in (-1, 1):
            for j in range(3):
                box(['a97b4e', '96683f'][j % 2], *at((0, .05 + j * .095, s * .17)), .5, .075, .014, .003, 'wood', t)
                box(['96683f', 'a97b4e'][j % 2], *at((s * .245, .05 + j * .095, 0)), .014, .075, .34, .003, 'wood', t)
            for w in (-1, 1):
                box('7a5434', *at((s * .225, .14, w * .15)), .03, .28, .03, .003, 'wood', t)
        box('7a5434', *at((0, .012, 0)), .48, .015, .33, 0, 'wood', t)
        snow(*at((0, .2 if y else .16, 0)), .44, .28, .08)
    tube('b98a55', [(.62, -.05, .3), (.6, .7, .16), (.585, 1.32, .05)], .013, 6, 0, 'wood')
    lathe('c9a45a', .62, -.08, .3, [(.09, 0), (.085, .1), (.03, .24), (.02, .3)], 9, 'cloth', None, .5)
    snow(0, -.1, .42, 1.3, .5, .12)


def tyres():
    """Four worn tyres. In this country they are also a flower pot."""
    for i, (x, z) in enumerate(((0, .38), (.02, .36), (-.03, .4))):
        lathe('1a1c20', x, i * .17 - .06, z, [(.17, .02), (.2, 0), (.29, .01), (.315, .045), (.315, .125), (.29, .16), (.2, .17), (.17, .15), (.17, .02)], 22, 'cloth')
    lathe('1a1c20', .62, .22, .2, [(.17, -.08), (.29, -.075), (.315, -.04), (.315, .04), (.29, .075), (.17, .08), (.17, -.08)], 22, 'cloth', rot('X', 1.25))
    lathe(WHITE, 0, .44, .38, [(.31, -.015), (.29, .035), (.23, .06), (.17, .02), (0, -.02)], 20, 'snow')
    snow(.3, -.1, .42, 1.2, .5, .12)


def manhole():
    """An iron cover that the warm sewer keeps clear of snow."""
    lathe('38424c', 0, .0, 0, [(.36, 0), (.36, .022), (.33, .026), (.325, .016), (.3, .016)], 24, 'metal')
    lathe('4a545e', 0, .0, 0, [(.32, .0), (.32, .02), (0, .022)], 24, 'metal')
    for i in range(-3, 4):
        for j in range(-3, 4):
            if hypot(i, j) < 3.3:
                box('5a656f', i * .085, .025, j * .085, .05, .012, .018, .003, 'metal', rot('Y', pi / 4 if (i + j) % 2 else -pi / 4))
    lathe('6f93ae', 0, -.004, 0, [(.62, 0), (.5, .012), (.36, .012)], 24, 'glass')
    lathe(WHITE, 0, -.02, 0, [(.86, 0), (.78, .05), (.66, .05), (.58, .012)], 26, 'snow')


pieces = {f.__name__: f for f in (bank, banklow, heap, lamppost, barrel, bin, bench, pavilion, shelter, kiosk, tree, treetwo, crates, tyres, manhole)}
forge('street.glb', pieces, walled=lambda name: False, samples=32, reach=.3)
