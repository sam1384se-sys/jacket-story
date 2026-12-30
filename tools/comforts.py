"""What people have around them indoors: ceilings, panelling, shelves, tools.

Run from anywhere with Blender 5.3 or its Python module:
    python tools/comforts.py [output folder] [name ...]
Pieces of a wall hang at z = 0 and come out of it, those of a ceiling hang
below y = 0, and the rest stands on the floor or on a table at y = 0.
x right, y up, z into the room, in metres.
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from forge import *

steel, rubber, paper, bulb = 'a9b4ba', '1a1c20', 'f1ead6', 'ffd98a'
plaster, gold, blue, oak = 'ece4d2', 'c9a04c', '27549b', 'a3713f'
fresh = lambda n: np.random.default_rng(n)


def slab(w, h, z, d, c, kind, y=0, x=0, b=.006):
    box(c, x, y + h / 2, z + d / 2, w, h, d, b, kind)


def leafy(c, x, y, z, s, turn, kind='cloth'):
    v = np.array([(0, 0, 0), (-.32, .45, .06), (0, 1, -.05), (.32, .45, .06)]) * s
    add(v, [(0, 3, 2, 1), (1, 2, 3, 0)], c, kind, False, (x, y, z), turn)


# --- Along the walls
def wainscot():
    """Two metres of raised panels, as high as a chair back."""
    slab(2, .13, 0, .032, 'ffffff', 'tint-paint')
    slab(2, .76, 0, .014, 'd8d8d8', 'tint-paint', .13)
    slab(2, .055, 0, .046, 'ffffff', 'tint-paint', .86)
    slab(2, .02, 0, .06, 'ffffff', 'tint-paint', .905)
    for i in range(3):
        x = -.667 + i * .667
        slab(.075, .73, 0, .03, 'ffffff', 'tint-paint', .13, x - .333 + (.02 if i == 0 else 0))
        w, h, y = .5, .6, .495
        for s in (-1, 1):
            box('f4f4f4', x + s * w / 2, y, .022, .028, h + .028, .02, .008, 'tint-paint')
            box('f4f4f4', x, y + s * h / 2, .022, w, .028, .02, .008, 'tint-paint')
        # The middle of a panel stands proud, with a slope around it.
        v = [(x + a * (w / 2 - k), y + b * (h / 2 - k), z) for k, z in ((.04, .015), (.1, .03)) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        add(v, [(4, 5, 6, 7), *[(q, (q + 1) % 4, (q + 1) % 4 + 4, q + 4) for q in range(4)]], 'eeeeee', 'tint-paint')


def frieze():
    """Moulded plaster below the ceiling: a row of small arches with a leaf in each."""
    box(plaster, 0, -.03, .055, 2, .06, .11, .012, 'stone')
    box(plaster, 0, -.085, .035, 2, .05, .07, .012, 'stone')
    box(plaster, 0, -.36, .018, 2, .035, .036, .008, 'stone')
    n = 10
    for i in range(n):
        x = -.9 + i * .2
        tube(plaster, [(x - .085, -.34, .012), (x - .085, -.22, .014), (x - .055, -.155, .016), (x, -.125, .018), (x + .055, -.155, .016), (x + .085, -.22, .014), (x + .085, -.34, .012)], .011, 5, 2, 'stone')
        for a in (-.62, 0, .62):
            leafy(gold if i % 2 else 'e2d6bd', x, -.32, .012, .13 - .03 * abs(a), rot('Z', a), 'stone')
        ball(gold, x, -.318, .016, .014, 6, kind='metal')
        box(plaster, x + .1, -.1, .05, .06, .03, .05, .008, 'stone')


def beam():
    """Two metres of an adzed poplar beam. It hangs below the ceiling."""
    g = fresh(4)
    n = 12
    def side(p, q):
        def fn(u, v):
            j = .006 * sin(u * 40 + 9 * p[0]) + .005 * sin(u * 23 + q[1] * 30)
            return (2 * u - 1), p[1] + (q[1] - p[1]) * v + j * (1 if v else .4), p[0] + (q[0] - p[0]) * v + j
        return fn
    pts = [(.085, 0), (.085, -.12), (.055, -.15), (-.055, -.15), (-.085, -.12), (-.085, 0)]
    for a, b in zip(pts, pts[1:]):
        sheet('6b4428', side(a, b), n, 1, 'wood', lambda u, v: g.choice(['6b4428', '5e3b22', '774d2e']), both=False)


def corbel():
    """The carved foot that a beam rests on."""
    prof = [(0, 0), (.3, 0), (.3, -.05), (.25, -.07), (.24, -.12), (.17, -.15), (.13, -.23), (.05, -.27), (.04, -.33), (0, -.34)]
    n = len(prof)
    v = [(s * .065, y, z) for s in (-1, 1) for z, y in prof]
    f = [tuple(range(n)), tuple(reversed(range(n, 2 * n)))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n)[::-1] for i in range(n)]
    add(v, f, '5a3820', 'wood')
    ball('6b4428', 0, -.17, .15, .04, 10, 1, kind='wood')
    box('6b4428', 0, -.02, .16, .17, .04, .34, .008, 'wood')


def rose():
    """A plaster rose for a chandelier to hang from."""
    down = rot('X', pi)
    lathe(plaster, 0, 0, 0, [(.95, 0), (.95, .025), (.88, .04), (.86, .02), (.62, .02), (.6, .045), (.53, .05), (.51, .025), (.24, .03), (.22, .06), (.12, .08), (0, .085)], 40, 'stone', down)
    for i in range(16):
        a = i * tau / 16
        t = rot('Y', -a) @ rot('Z', -pi / 2) @ rot('Y', pi / 2)
        leafy('e2d6bd' if i % 2 else gold, .62 * cos(a), -.03, .62 * sin(a), .25, rot('Y', -a - pi / 2) @ rot('X', pi / 2 + .12), 'stone')
        ball(gold, .73 * cos(a + tau / 32), -.03, .73 * sin(a + tau / 32), .022, 7, kind='metal')
        tube(plaster, [(.26 * cos(a), -.03, .26 * sin(a)), (.38 * cos(a + .16), -.045, .38 * sin(a + .16)), (.49 * cos(a), -.03, .49 * sin(a))], .013, 5, 3, 'stone')
    for i in range(48):
        a = i * tau / 48
        ball(plaster, .915 * cos(a), -.045, .915 * sin(a), .017, 5, kind='stone')


def taghche():
    """An arched plaster shelf in the wall, with the things that mattered."""
    w, foot, sh, top = .4, -.55, .28, .66
    arch = [(w, foot), (w, sh)] + [(w * (1 - t) ** 1.15, sh + (top - sh) * sin(t * pi / 2) ** .8) for t in np.linspace(.12, 1, 8)]
    arch = arch + [(-x, y) for x, y in reversed(arch[:-1])]
    panel('b9a888', arch, .012, .01, 'stone')
    out = [(x * 1.18, y if y <= foot else y + .06 * max(0, (y - sh) / (top - sh))) for x, y in arch]
    n = len(arch)
    v = [(x, y, .13) for x, y in arch] + [(x, y, .13) for x, y in out] + [(x, y, .012) for x, y in arch] + [(x, y, 0) for x, y in out]
    f = []
    for i in range(n - 1):
        f += [(i, i + n, i + 1 + n, i + 1)[::1], (i + 2 * n, i, i + 1, i + 1 + 2 * n), (i + n, i + 3 * n, i + 1 + 3 * n, i + 1 + n)]
    add(v, f, plaster, 'stone')
    tube(gold, [(x * 1.09, y + .03 * max(0, (y - sh) / (top - sh)), .134) for x, y in arch], .011, 5, 0, 'metal')
    for y in (foot - .02, .02):
        box(plaster, 0, y, .085, 1.0 if y < 0 else .8, .035, .17, .01, 'stone')
    # Below: a gulabdan, a clay lamp and a stack of books. Above: two bowls and a photograph.
    lathe(['1f6f8a', '1f6f8a', 'e9e2cf', '1f6f8a', '1f6f8a', gold], -.24, foot, .08, [(.045, 0), (.075, .06), (.07, .12), (.02, .2), (.016, .33), (.028, .35)], 14, 'gloss')
    for i, (c, a) in enumerate((('7d3b34', .1), ('2f5b52', -.12), ('35557f', .05), (gold, .2))):
        box(c, .03, foot + .022 + i * .04, .085, .17, .036, .12, .004, 'cloth', rot('Y', a))
        box(paper, .036, foot + .022 + i * .04, .087, .168, .028, .12, 0, 'cloth', rot('Y', a))
    lathe([clay, clay, clay, clay], .25, foot, .085, [(.03, 0), (.06, .02), (.055, .05), (.02, .055)], 12, 'stone')
    lathe([bulb, 'ffb13d'], .25, foot + .06, .085, [(.012, 0), (0, .05)], 6, 'glow')
    for s, c in ((-1, turquoise), (1, 'b8863c')):
        lathe([c, c, c, paper, paper], s * .21, .038, .08, [(.03, 0), (.075, .05), (.085, .075), (.078, .075), (0, .03)], 14, 'gloss')
    box(gold, 0, .15, .06, .15, .2, .014, .005, 'metal', rot('X', -.12))
    box('8b7a66', 0, .15, .069, .12, .17, .004, 0, 'gloss', rot('X', -.12))
    ball('e2c9a8', 0, .18, .074, .026, 9, 1.2, .3, 'paint')
    ball('3a3431', 0, .105, .073, .046, 9, .9, .25, 'paint')
    ball('2a2522', 0, .197, .072, .027, 8, .8, .3, 'paint')


def spices():
    """Two shelves of jars, each with its own colour and its own smell."""
    g = fresh(8)
    for y in (0, .36):
        box(oak, 0, y, .09, 1.2, .028, .19, .006, 'wood')
        for s in (-1, 1):
            tube(iron, [(s * .5, y - .015, .165), (s * .5, y - .04, .1), (s * .5, y - .14, .01)], .008, 5, 4, 'metal')
        x = -.53
        while x < .5:
            r, h = g.uniform(.038, .055), g.uniform(.1, .17)
            c = g.choice(['c8502c', 'd9a62e', '6b7d3a', '7a4a2c', 'b8322c', 'e0c27a', '3f5a3a', '8b2b4a'])
            lathe([c, c, c, 'cfe0e4', 'cfe0e4'], x + r, y + .014, .09, [(r * .9, 0), (r, .01), (r, h * .72), (r, h * .74), (r * .75, h)], 12, 'gloss')
            lathe(g.choice([oak, brass, 'b3322b']), x + r, y + .014 + h, .09, [(r * .84, 0), (r * .84, .022), (0, .026)], 12)
            box(paper, x + r, y + .014 + h * .4, .09 + r * .97, r * 1.1, .035, .006, 0, 'cloth')
            x += 2 * r + g.uniform(.008, .03)
    # A string of dried peppers, a braid of garlic.
    for i in range(15):
        a = g.uniform(-.9, .9)
        lathe(['8f1f1c', 'b8322c', 'b8322c', '5a6b2a'], -.5 + .02 * sin(i * 2), -.12 - i * .026, .07, [(0, -.075), (.013, -.045), (.012, 0), (.004, .012)], 6, 'gloss', rot('Z', a) @ rot('X', -.3))
    for i in range(9):
        ball('efe6da', .5 + .032 * (-1) ** i, -.14 - i * .036, .07, .034, 8, .9, kind='cloth')
        tube('d8c9a0', [(.5, -.1 - i * .036, .06), (.5 + .03 * (-1) ** i, -.13 - i * .036, .07)], .006, 4, 0, 'cloth')


def pans():
    """Copper on a rail, polished before every new year."""
    tube(iron, [(-.7, 0, .07), (.7, 0, .07)], .011, 6, 0, 'metal')
    for x in (-.62, 0, .62):
        tube(iron, [(x, 0, .07), (x, .02, 0)], .01, 5, 0, 'metal')
    back = rot('X', pi / 2)
    for x, r, c, drop in ((-.52, .15, copper, .34), (-.17, .12, 'c98a4a', .28), (.13, .095, copper, .24), (.36, .075, brass, .2)):
        tube(iron, [(x, .02, .07), (x + .012, -.02, .078), (x, -.045, .075)], .005, 5, 4, 'metal')
        box(c, x, -.045 - (drop - r) / 2 + .01, .06, .024, drop - r + .02, .009, .004, 'metal')
        lathe([c, c, c, 'd9b48a', 'd9b48a'], x, -.03 - drop + .0, .03, [(r * .86, 0), (r, .015), (r * 1.02, .06), (r * .97, .06), (0, .016)], 24, 'metal', back)
    # A ladle and a skimmer
    for x, r in ((.52, .042), (.62, .052)):
        tube(steel, [(x, -.03, .075), (x, -.3, .07), (x, -.34, .08)], .007, 6, 4, 'metal')
        ball(steel, x, -.37, .085, r, 10, 1, .5, 'metal')


def tarset():
    """A tar, a daf and nobody who may play them."""
    # The body of a tar: two hearts of mulberry wood under a skin.
    for y, r in ((-.33, .125), (-.13, .09)):
        lathe(['4a2a18', '6f3f22', '6f3f22', 'e8d6b0', 'e8d6b0'], -.3, y, .02, [(r * .5, 0), (r * .92, .04), (r, .1), (r * .93, .118), (0, .12)], 22, 'gloss', rot('X', pi / 2))
        ring('3a2012', -.3, y, .138, r * .95, .007, 22, 'gloss')
    box('5a321c', -.3, .22, .09, .036, .62, .04, .008, 'gloss')
    for i in range(18):
        box('e9dcc0', -.3, .5 - .032 * i, .112, .038, .004, .004, 0, 'cloth')
    box('5a321c', -.3, .57, .08, .055, .13, .05, .012, 'gloss')
    for i in range(6):
        s = -1 if i % 2 else 1
        cyl('2a1a10', -.3 + s * .05, .52 + .022 * i, .085, .008, .05, 8, 'gloss', 'x')
        tube('e6c98a', [(-.313 + .005 * i, .52, .115), (-.313 + .005 * i, -.36, .148)], .001, 3, 0, 'metal')
    # The daf, with its rings
    y0 = .02
    lathe(['a3713f', 'a3713f', 'e6d3a8', 'e6d3a8'], .27, y0, .02, [(.26, 0), (.27, .055), (.255, .058), (0, .06)], 34, 'wood', rot('X', pi / 2))
    panel('8c2f2a', star(.27, y0, .13, 8, .72), .086, .002, 'cloth')
    panel('e6d3a8', star(.27, y0, .075, 8, .6), .089, .002, 'cloth')
    for i in range(12):
        a = i * tau / 12
        ring(brass, .27 + .283 * cos(a), y0 + .283 * sin(a), .05, .014, .003, 8, 'metal')


def sconce():
    """A pair of tulips on a brass bracket."""
    lathe(brass, 0, -.02, .0, [(.075, 0), (.07, .012), (.03, .02), (0, .03)], 16, 'metal', rot('X', pi / 2))
    for s in (-1, 1):
        tube(brass, [(0, -.02, .03), (s * .06, -.1, .1), (s * .13, -.07, .12), (s * .14, .0, .12)], .009, 7, 5, 'metal')
        lathe(brass, s * .14, .0, .12, [(.014, 0), (.032, .012), (.026, .02)], 12, 'metal')
        lathe(['ffc46b', 'ffdca0', 'ffe9c2', 'ffdca0'], s * .14, .018, .12, [(.022, 0), (.052, .05), (.046, .095), (.062, .13)], 14, 'glow')
    tube(brass, [(0, -.02, .03), (0, .07, .05), (0, .12, .02)], .006, 5, 4, 'metal')
    ball(brass, 0, -.1, .04, .018, 8, kind='metal')


def flue():
    """The pipe of a gas heater, into the wall below the ceiling. It starts at the heater's back."""
    for y, h in ((.35, .7), (1.05, .7), (1.7, .6)):
        cyl('dfe0dc', 0, y, .12, .058, h, 14, 'paint')
        cyl('c9cac6', 0, y + h / 2 - .02, .12, .064, .05, 14, 'paint')
    tube('dfe0dc', [(0, 1.98, .12), (0, 2.1, .115), (0, 2.17, .06), (0, 2.18, 0)], .058, 14, 5, 'paint')
    lathe('c9cac6', 0, 2.18, .002, [(.11, 0), (.105, .012), (.06, .014)], 18, 'paint', rot('X', pi / 2))
    tube(yellow, [(.2, .05, .04), (.2, .3, .03), (.12, .34, .06), (.06, .34, .1)], .011, 6, 5, 'paint')


yellow = 'd9a62e'


def socket():
    box('efe9dc', -.06, 0, .006, .08, .12, .012, .004, 'gloss')
    box('dcd5c5', -.06, .008, .015, .035, .055, .01, .003, 'gloss', rot('X', .14))
    box('efe9dc', .06, 0, .006, .08, .12, .012, .004, 'gloss')
    for s in (-1, 1):
        cyl('2a2622', .06 + s * .014, 0, .0125, .005, .002, 8, axis='z')


def pinboard():
    """Cork, notes and one red thread between them."""
    box(oak, 0, 0, .012, 1.3, .86, .024, .008, 'wood')
    box('b98a5a', 0, 0, .021, 1.22, .78, .012, 0, 'pile')
    g = fresh(15)
    pins = []
    for i, (x, y, w, h) in enumerate(((-.46, .22, .19, .25), (-.2, .26, .22, .15), (.08, .2, .17, .22), (.4, .24, .24, .17), (-.42, -.14, .22, .17), (-.13, -.08, .2, .26), (.16, -.16, .23, .16), (.45, -.12, .17, .23), (-.3, -.3, .14, .1), (.3, .02, .1, .1))):
        c = ['f3ecd8', 'f3d25a', 'd9e6ea', 'f3ecd8', 'efc0a8', 'f3ecd8', 'cfe0b8', 'f3ecd8', 'f3d25a', 'efc0a8'][i]
        t = rot('Z', g.uniform(-.12, .12)) @ rot('X', -.03)
        box(c, x, y, .031 + .001 * (i % 3), w, h, .003, 0, 'cloth', t)
        for k in range(int(h / .04) - 1):
            box('55504a', x - w * .05 * (k % 3), y + h / 2 - .045 - k * .034, .0338 + .001 * (i % 3), w * (.75 - .14 * (k % 3)), .006, .002, 0, 'cloth', t)
        ball(['b8322c', blue, '2f7a4a'][i % 3], x, y + h / 2 - .015, .044, .011, 7, kind='gloss')
        pins.append((x, y + h / 2 - .015, .05))
    tube('b8322c', [pins[0], pins[1], pins[5], pins[2], pins[3], pins[7]], .0025, 4, 0, 'cloth')


# The border of Iran, longitude and latitude, clockwise from Maku.
BORDER = [(44.4, 39.7), (45.5, 38.9), (46.5, 38.9), (47.8, 39.6), (48.3, 39.1), (48.0, 38.8), (48.9, 38.4), (49.1, 37.6), (50.2, 37.3), (51.1, 36.75), (52.5, 36.75), (53.8, 36.95), (54.0, 37.35), (55.4, 38.1), (56.5, 38.2), (57.3, 38.15), (58.4, 37.6), (59.3, 37.5), (60.3, 36.6), (61.15, 36.6), (61.2, 35.5), (60.6, 34.4), (60.9, 33.5), (60.6, 33.1), (60.9, 31.5), (61.7, 31.4), (61.8, 30.9), (60.9, 29.85), (61.8, 28.7), (62.75, 28.25), (62.8, 27.3), (63.3, 27.1), (63.2, 26.6), (61.9, 26.2), (61.6, 25.15), (59.5, 25.4), (57.4, 25.75), (56.9, 27.0), (56.3, 27.15), (55.0, 26.75), (53.5, 26.8), (52.5, 27.5), (51.5, 27.85), (50.85, 28.9), (50.2, 30.0), (49.0, 30.4), (48.55, 29.95), (48.0, 30.5), (48.0, 31.0), (47.7, 31.0), (47.8, 31.7), (47.4, 32.4), (46.1, 33.0), (45.4, 33.95), (45.7, 34.6), (46.1, 35.1), (46.3, 35.8), (45.3, 36.0), (44.8, 37.2), (44.2, 37.9), (44.4, 38.4), (44.0, 39.4)]


def iranmap():
    """The school map, with the Persian Gulf under its own name's colour."""
    k = 1.36 / 20
    at = lambda lon, lat: ((lon - 53.7) * k * .86, (lat - 32.3) * k)
    box('d6cbb0', 0, 0, .008, 1.5, 1.24, .006, 0, 'cloth')
    box('8fc3d6', 0, 0, .012, 1.42, 1.14, .003, 0, 'cloth')
    for s in (-1, 1):
        cyl(oak, 0, s * .63, .018, .017, 1.56, 10, 'wood', 'x')
        for e in (-1, 1):
            ball(brass, e * .79, s * .63, .018, .022, 8, kind='metal')
    pts = [at(*q) for q in reversed(BORDER)]
    m = bmesh.new()
    f = m.faces.new([m.verts.new((x, y, .017)) for x, y in pts])
    if f.normal.z < 0: f.normal_flip()
    bmesh.ops.triangulate(m, faces=m.faces[:])
    m.verts.index_update()
    m.normal_update()
    add([v.co[:] for v in m.verts], [tuple(v.index for v in (q.verts if q.normal.z > 0 else reversed(q.verts))) for q in m.faces], 'e7cf8e', 'cloth')
    m.free()
    tube('7d3b34', [(x, y, .018) for x, y in pts + pts[:1]], .004, 4, 0, 'cloth')
    # Alborz and Zagros, the two salt lakes, and the towns.
    for a, b, n, r in (((48.6, 37.3), (55.5, 36.9), 13, .024), ((45.6, 37.0), (54.5, 28.4), 20, .028)):
        for i in range(n):
            t = i / (n - 1)
            x, y = at(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - (1.3 * sin(pi * t) if n == 13 else 0))
            lathe(['9a7a4c', 'b08c58', 'f3f1ea'], x, y - .01, .016, [(r, 0), (r * .5, .012), (0, .02)], 5, 'cloth', rot('X', pi / 2))
    x, y = at(45.4, 37.7)
    ball('6fb0cc', x, y, .017, .02, 8, 1.6, .15, 'gloss')
    for lon, lat, r in ((51.4, 35.7, .014), (59.6, 36.3, .01), (51.7, 32.65, .009), (52.5, 29.6, .009), (46.3, 38.1, .009), (48.7, 31.3, .008), (57.1, 30.3, .008), (60.9, 29.5, .007), (47.1, 34.3, .007), (49.6, 37.3, .007), (56.3, 27.2, .007)):
        x, y = at(lon, lat)
        ball('b8322c', x, y, .02, r, 8, kind='gloss')
    tube('d9c9a0', [(-.5, .645, .02), (0, .8, .006), (.5, .645, .02)], .004, 4, 0, 'cloth')


def eyechart():
    """The chart of every clinic: which way does the E open?"""
    box('2a2f36', 0, 0, .014, .46, .98, .028, .008, 'gloss')
    box('fff6e4', 0, 0, .03, .42, .94, .006, 0, 'glow')
    y = .37
    for row, (n, s) in enumerate(((1, .13), (2, .1), (3, .078), (4, .06), (5, .046), (6, .036), (7, .028))):
        y -= s / 2
        for i in range(n):
            x = (i - (n - 1) / 2) * min(.38 / n, s * 1.75)
            t = rot('Z', pi / 2 * ((row * 3 + i * 7 + i * i) % 4))
            for dx, dy, w, h in ((-.4, 0, .2, 1), (.1, .4, .8, .2), (.1, 0, .8, .2), (.1, -.4, .8, .2)):
                p = np.array(t) @ np.array((dx * s, dy * s, 0))
                box('14171b', x + p[0], y + p[1], .0345, w * s, h * s, .003, 0, 'cloth', t)
        y -= s / 2 + .042


def extinguisher():
    cyl('b3221f', 0, 0, .1, .075, .4, 18, 'gloss')
    lathe('b3221f', 0, .2, .1, [(.075, 0), (.06, .035), (.025, .055), (.022, .07)], 18, 'gloss')
    box(rubber, .01, .295, .11, .03, .035, .14, .006, 'gloss')
    box(rubber, .01, .325, .13, .024, .012, .16, .004, 'gloss', rot('X', -.2))
    cyl('efe9dc', 0, .275, .135, .017, .012, 12, 'gloss', 'z')
    tube(rubber, [(.02, .28, .1), (.09, .25, .12), (.1, .05, .13), (.085, -.12, .13)], .011, 7, 5, 'cloth')
    box(paper, 0, .02, .176, .085, .16, .004, 0, 'cloth')
    for i in range(3):
        box(['b3221f', '2a2f36', blue][i], 0, .06 - i * .04, .179, .06, .02, .003, 0, 'cloth')
    for y in (.12, -.12):
        box(steel, 0, y, .02, .1, .02, .04, .003, 'metal')
        ring(steel, 0, y, 0, .001, .001, 3)
    box('b3221f', 0, .62, .006, .24, .24, .012, .006, 'gloss')
    lathe('ffe3c0', 0, .6, .013, [(.06, 0), (.03, .001)], 3, 'gloss', rot('X', pi / 2))


def herbs():
    """Bunches hung up to dry below a beam."""
    tube('d9c9a0', [(-.7, 0, .0), (0, -.06, 0), (.7, 0, 0)], .005, 4, 4, 'cloth')
    g = fresh(31)
    for i in range(6):
        x = -.56 + i * .225
        y = -.05 * (1 - (x / .7) ** 2) - .01
        c = [['6b7d3a', '7f8f48'], ['8a6fa0', 'a487b8'], ['8b3a34', 'a84c3c']][i % 3]
        cyl('c9b58e', x, y - .05, 0, .02, .03, 8, 'cloth')
        for k in range(26):
            a, b = g.uniform(0, tau), g.uniform(.08, .5)
            leafy(g.choice(c), x, y - .05, 0, g.uniform(.17, .32), rot('Y', a) @ rot('X', pi - b))


# --- On the floor
def kilim():
    """A small flat rug of wool, two metres by one."""
    W, H = 1.9, 1.05
    def dye(u, v):
        x, y = abs(2 * u - 1), abs(2 * v - 1)
        if x > .93 or y > .88: return '2a2f3a' if int(u * 38) % 2 else 'e6d8b8'
        if x > .86 or y > .76: return 'e6d8b8'
        d = (x * 2.9) % 1 + y * .92
        return 'ffffff' if d < .34 else '2a2f3a' if d < .5 else 'e6d8b8' if d < .62 else 'ffffff' if d < 1 else 'd9a62e' if d < 1.18 else '2f6b62'
    g = fresh(3)
    nx, nz = 38, 21
    for j in range(nz):
        for i in range(nx):
            c = dye((i + .5) / nx, (j + .5) / nz)
            x0, x1, z0, z1 = [(-W / 2 + W * q / nx) for q in (i, i + 1)] + [(H / 2 - H * q / nz) for q in (j, j + 1)]
            h = lambda x, z: .012 + .004 * sin(x * 5 + z * 3)
            add([(x0, h(x0, z0), z0), (x1, h(x1, z0), z0), (x1, h(x1, z1), z1), (x0, h(x0, z1), z1)], [(0, 1, 2, 3)], c, 'tint-pile' if c == 'ffffff' else 'pile', False)
    for s in (-1, 1):
        for i in range(24):
            z = -H / 2 + (i + .5) * H / 24
            tube('e6d8b8', [(s * W / 2, .012, z), (s * (W / 2 + .06 + .02 * sin(i * 3)), .006, z + .01 * sin(i * 5))], .006, 3, 0, 'pile')


def stool():
    """A turned stool with a woven seat."""
    for a in range(4):
        t = a * pi / 2 + pi / 4
        x, z = cos(t), sin(t)
        tube('6b4428', [(.13 * x, .42, .13 * z), (.15 * x, .3, .15 * z), (.2 * x, 0, .2 * z)], .019, 8, 3, 'wood')
        ball('7b5030', .152 * x, .3, .152 * z, .028, 9, .8, kind='wood')
        x2, z2 = cos(t + pi / 2), sin(t + pi / 2)
        tube('5a3820', [(.178 * x, .15, .178 * z), (.178 * x2, .15, .178 * z2)], .012, 6, 0, 'wood')
    box('6b4428', 0, .42, 0, .34, .04, .34, .012, 'wood')
    for i in range(9):
        box('d8b876' if i % 2 else 'c49f5c', -.136 + i * .034, .443, 0, .032, .012, .3, .005, 'cloth')
        box('c49f5c' if i % 2 else 'd8b876', 0, .446, -.136 + i * .034, .3, .01, .015, .004, 'cloth')


def sidetable():
    """A round table under a lace cloth: a glass of narcissus, spectacles and a book."""
    lathe('5a321f', 0, 0, 0, [(.2, 0), (.2, .03), (.08, .06), (.035, .12), (.05, .25), (.03, .35), (.05, .48), (.12, .53), (.29, .55), (.3, .575), (0, .58)], 24, 'wood')
    n = 48
    sheet('f3ecdd', lambda u, v: ((.3 * min(1, v * 1.35) + .03 * max(0, v - .74) * 4 * (.6 + .4 * cos(12 * tau * u))) * cos(tau * u), .588 - max(0, v - .74) * (.62 + .16 * cos(12 * tau * u)), (.3 * min(1, v * 1.35) + .03 * max(0, v - .74) * 4 * (.6 + .4 * cos(12 * tau * u))) * sin(tau * u)), n, 10, 'cloth', lambda u, v: 'd9cdb4' if v > .74 and int(u * 48 + v * 20) % 3 == 0 else 'f3ecdd', both=False)
    lathe(['7fb0b8', '9fc8cc', '9fc8cc', '7fb0b8'], -.1, .588, -.06, [(.03, 0), (.045, .06), (.028, .12), (.042, .17)], 14, 'gloss')
    g = fresh(6)
    for i in range(8):
        a, b = i * 2.4, g.uniform(.1, .42)
        h = g.uniform(.17, .25)
        tip = np.array((-.1 + h * sin(b) * cos(a), .72 + h * cos(b), -.06 + h * sin(b) * sin(a)))
        tube('5c8a45', [(-.1, .7, -.06), tip], .004, 4, 0, 'cloth')
        t = rot('Y', a)
        for k in range(6):
            leafy('fbf7ea', *tip, .038, rot('Y', k * tau / 6) @ rot('X', 1.1))
        ball('e8a92c', *tip, .011, 6, kind='cloth')
    box('7d2f34', .1, .602, .06, .13, .028, .19, .004, 'cloth', rot('Y', .4))
    box(paper, .103, .602, .06, .128, .02, .185, 0, 'cloth', rot('Y', .4))
    for s in (-1, 1):
        tube(brass, [(.1 + s * .03 + .022 * cos(q), .622, .06 + .022 * sin(q)) for q in np.linspace(0, tau, 11)], .0025, 4, 0, 'metal')
        tube(brass, [(.1 + s * .053, .622, .06), (.1 + s * .05, .618, -.02)], .002, 4, 0, 'metal')


def yarn():
    """A basket of wool, with a jacket half finished on its needles."""
    for j in range(7):
        r = .15 + .018 * j - .002 * j * j
        tube('b98a4e' if j % 2 else 'a3763f', [(r * cos(a) , .018 + j * .032, r * sin(a)) for a in np.linspace(0, tau, 25)], .018, 6, 0, 'cloth')
    for i in range(20):
        a = i * tau / 20
        tube('8f6636', [(.165 * cos(a), .01, .165 * sin(a)), (.2 * cos(a), .1, .2 * sin(a)), (.21 * cos(a), .225, .21 * sin(a))], .007, 4, 3, 'cloth')
    for i, (x, y, z, r, c) in enumerate(((-.07, .2, .05, .085, 'b8322c'), (.08, .19, .06, .075, 'e0b04a'), (.02, .21, -.09, .09, '2f7a6c'), (-.1, .17, -.08, .06, 'efe4d0'), (.1, .27, -.02, .06, '8a5aa0'))):
        ball(c, x, y, z, r, 12, kind='pile')
        for k in range(5):
            t = rot('Y', k * 1.3 + i) @ rot('X', k * .7)
            tube(c, [np.array(t) @ np.array((r * 1.01 * cos(a), 0, r * 1.01 * sin(a))) + (x, y, z) for a in np.linspace(0, tau, 15)], .004, 4, 0, 'pile')
    for s in (-1, 1):
        tube(steel, [(-.03 + s * .02, .2, .03), (-.12 + s * .16, .46, .02)], .005, 5, 0, 'metal')
        ball('b8322c', -.12 + s * .16, .46, .02, .012, 7, kind='gloss')
    sheet('b8322c', lambda u, v: (-.04 + (u - .5) * .3, .33 - .1 * v - .22 * max(0, v - .4) ** 1.2, .02 + .23 * v + .01 * sin(u * 40)), 24, 12, 'pile', lambda u, v: 'efe4d0' if .55 < v < .64 else 'b8322c')
    tube('b8322c', [(.11, .3, .24), (.2, .12, .28), (.32, .01, .3), (.3, .01, .42), (.42, .01, .5)], .004, 4, 6, 'pile')


def picnic():
    """The little gas stove that every family owns, and a pressure cooker on it."""
    cyl('2f6fa8', 0, .13, 0, .14, .24, 20, 'gloss')
    lathe('2f6fa8', 0, .25, 0, [(.14, 0), (.1, .04), (.03, .055), (.03, .09)], 20, 'gloss')
    ring('24527c', 0, 0, 0, .001, .001, 3)
    cyl(brass, 0, .35, 0, .035, .04, 12, 'metal')
    for a in range(4):
        t = a * pi / 2 + .4
        tube(steel, [(.02 * cos(t), .34, .02 * sin(t)), (.12 * cos(t), .36, .12 * sin(t)), (.14 * cos(t), .4, .14 * sin(t))], .007, 5, 3, 'metal')
    for a in range(10):
        lathe(['3f8fe0', '8fd0ff'], .032 * cos(a * tau / 10), .372, .032 * sin(a * tau / 10), [(.006, 0), (0, .024)], 5, 'glow')
    lathe('b9c2c7', 0, .405, 0, [(.13, 0), (.14, .015), (.14, .16), (.147, .165), (.147, .18), (.12, .205), (.03, .215), (0, .215)], 24, 'metal')
    for s in (-1, 1):
        box(rubber, s * .175, .575, 0, .08, .022, .03, .008, 'gloss')
    cyl(rubber, 0, .635, 0, .022, .035, 10, 'gloss')
    cyl(steel, .06, .635, 0, .009, .04, 8, 'metal')


def teatray():
    """Four glasses of tea on a copper tray, with sugar and saffron rock candy."""
    lathe(copper, 0, 0, 0, [(.19, 0), (.2, .006), (.225, .02), (.23, .02), (.205, .004), (0, .005)], 30, 'metal')
    for i in range(4):
        a = i * tau / 4 + .5
        x, z = .11 * cos(a), .11 * sin(a)
        lathe('e9e2cf', x, .006, z, [(.03, 0), (.052, .008), (.05, .011), (0, .007)], 16, 'gloss')
        lathe(['8a2f10', 'a83c12', '8f3410', 'b34a18', 'c9e0e4', 'c9e0e4'], x, .014, z, [(.018, 0), (.026, .02), (.017, .042), (.024, .066), (.026, .078), (.0255, .078)], 14, 'gloss')
        tube(gold, [(x + .026 * cos(q), .09, z + .026 * sin(q)) for q in np.linspace(0, tau, 13)], .0012, 4, 0, 'metal')
        tube(steel, [(x + .02, .024, z + .035), (x - .03, .03, z + .045)], .0025, 4, 0, 'metal')
    lathe(['1f6f8a', '1f6f8a', 'e9e2cf', '1f6f8a'], 0, .006, 0, [(.025, 0), (.045, .02), (.05, .035), (.045, .035)], 14, 'gloss')
    g = fresh(2)
    for i in range(12):
        box('fbf8ef', g.uniform(-.03, .03), .035 + .012 * (i // 5), g.uniform(-.03, .03), .014, .012, .014, .002, 'cloth', rot('Y', g.uniform(0, 3)))
    for i in range(3):
        tube(oak, [(.03, .04, .0), (.09, .1 + .01 * i, -.05 + .05 * i)], .002, 4, 0, 'wood')
        ball('e8a020', .09, .1 + .01 * i, -.05 + .05 * i, .014, 6, 1.6, kind='gloss')


def paperwork():
    """Files, a mug of pens, a stamp and its pad."""
    g = fresh(41)
    for i in range(9):
        box(g.choice([paper, 'e8dcc0', 'dfe6e8']), -.18, .004 + i * .005, 0, .21, .004, .29, 0, 'cloth', rot('Y', g.uniform(-.14, .14)))
    for i, c in enumerate(('35557f', '7d3b34', '2f6b52')):
        box(c, .1, .012 + i * .024, -.03, .24, .02, .31, .003, 'cloth', rot('Y', .08 - .09 * i))
        box(paper, .105, .012 + i * .024, -.025, .235, .013, .305, 0, 'cloth', rot('Y', .08 - .09 * i))
    lathe(['8c2f2a', '8c2f2a', '2a1512'], .33, 0, -.08, [(.034, 0), (.037, .09), (.033, .09)], 14, 'gloss')
    for i in range(6):
        a = i * 1.1
        tube(['e0b024', '27549b', 'b3322b', '2a2f36', 'e0b024', '2f7a4a'][i], [(.33 + .01 * cos(a), .01, -.08 + .01 * sin(a)), (.33 + .038 * cos(a), .17, -.08 + .038 * sin(a))], .004, 5, 0, 'gloss')
    box('27324a', .33, .012, .08, .1, .022, .07, .004, 'gloss')
    lathe('6b4428', .32, .024, .08, [(.022, 0), (.022, .012), (.01, .02), (.009, .045), (.018, .06), (0, .07)], 12, 'wood')
    box(rubber, .02, .085, .1, .035, .028, .12, .006, 'gloss', rot('Y', .6))
    for i in range(3):
        box(['f3d25a', 'efc0a8', 'cfe0b8'][i], -.32 + i * .012, .003 + i * .003, .13 - .02 * i, .075, .003, .075, 0, 'cloth', rot('Y', .3 * i))


def deskchair():
    """An office chair that has carried a lot of meetings."""
    for a in range(5):
        t = a * tau / 5
        tube(rubber, [(0, .1, 0), (.27 * cos(t), .075, .27 * sin(t))], .022, 6, 0, 'gloss', taper=.7)
        ball(rubber, .27 * cos(t), .035, .27 * sin(t), .034, 9, kind='gloss')
    cyl(steel, 0, .25, 0, .024, .32, 10, 'metal')
    box('ffffff', 0, .46, .02, .5, .11, .48, .045, 'tint-cloth')
    box(rubber, 0, .395, .02, .44, .03, .42, .01, 'gloss')
    sheet('ffffff', lambda u, v: ((2 * u - 1) * .235 * (1 - .18 * v ** 4), .56 + .56 * v, -.21 - .1 * v + .05 * (2 * u - 1) ** 2 + .03 * sin(pi * v)), 10, 10, 'tint-cloth')
    sheet('e4e4e4', lambda u, v: ((1 - 2 * u) * .235 * (1 - .18 * v ** 4), .56 + .56 * v, -.27 - .1 * v + .05 * (2 * u - 1) ** 2 + .03 * sin(pi * v)), 10, 10, 'tint-cloth', both=False)
    tube('ffffff', [(-.235, .56, -.19), (-.232, .85, -.22), (-.2, 1.1, -.28), (0, 1.13, -.34), (.2, 1.1, -.28), (.232, .85, -.22), (.235, .56, -.19)], .035, 8, 5, 'tint-cloth')
    box(rubber, 0, .5, -.24, .07, .22, .02, .006, 'gloss', rot('X', .2))
    for s in (-1, 1):
        tube(rubber, [(s * .25, .44, .08), (s * .3, .55, .08), (s * .3, .68, .06)], .016, 6, 4, 'gloss')
        box(rubber, s * .3, .69, .04, .065, .03, .28, .012, 'cloth')


def chair():
    """A bentwood chair of the cafes."""
    for x, z in ((-.18, .17), (.18, .17)):
        tube('5a321f', [(x, .45, z), (x * 1.12, .2, z * 1.1), (x * 1.18, 0, z * 1.18)], .017, 8, 3, 'wood')
    tube('5a321f', [(-.2, 0, -.22), (-.175, .45, -.17), (-.19, .75, -.22), (-.14, .95, -.26), (0, 1., -.27), (.14, .95, -.26), (.19, .75, -.22), (.175, .45, -.17), (.2, 0, -.22)], .017, 8, 5, 'wood')
    tube('5a321f', [(-.11, .46, -.18), (-.12, .7, -.21), (0, .87, -.24), (.12, .7, -.21), (.11, .46, -.18)], .012, 7, 5, 'wood')
    lathe('6b3f26', 0, .44, 0, [(.2, 0), (.215, .012), (.21, .03), (.19, .034), (.17, .026), (0, .024)], 26, 'wood')
    tube('5a321f', [(.17 * cos(a), .27, .17 * sin(a)) for a in np.linspace(0, tau, 21)], .009, 6, 0, 'wood')


def floorlamp():
    lathe(brass, 0, 0, 0, [(.16, 0), (.16, .015), (.1, .03), (.03, .05), (.018, .09), (.014, 1.3)], 18, 'metal')
    for y in (.4, .85):
        lathe(brass, 0, y, 0, [(.014, 0), (.03, .02), (.014, .04)], 12, 'metal')
    n = 24
    lathe(['ffc983', 'ffdba6', 'ffcf8e'], 0, 1.24, 0, [(.23, 0), (.17, .17), (.12, .28)], n, 'glow')
    for y, r in ((1.24, .232), (1.52, .122)):
        tube('8c2f2a', [(r * cos(a), y, r * sin(a)) for a in np.linspace(0, tau, n + 1)], .009, 5, 0, 'cloth')
    for i in range(24):
        a = i * tau / 24
        tube('8c2f2a', [(.232 * cos(a), 1.24, .232 * sin(a)), (.232 * cos(a), 1.195, .232 * sin(a))], .004, 4, 0, 'cloth')
    tube(brass, [(.06, 1.24, 0), (.06, 1.1, 0)], .002, 4, 0, 'metal')


def sacks():
    """Three sacks of flour, one of them open."""
    for x, z, h, t, c in ((-.3, 0, .56, .1, 'd8c9a4'), (.12, -.06, .6, -.06, 'cfbe96'), (.42, .1, .4, .2, 'dccfae')):
        sheet(c, lambda u, v: (x + (.2 + .03 * sin(3 * tau * u + v * 6)) * cos(tau * u) * sin(pi * min(.93, .13 + .8 * v)) ** .5, h * v, z - (.16 + .02 * sin(2 * tau * u + v * 5)) * sin(tau * u) * sin(pi * min(.93, .13 + .8 * v)) ** .5), 22, 12, 'cloth', lambda u, v: blue if .5 < v < .56 and not .5 < u else c, both=False)
        if h > .5:
            for k in range(7):
                a = k * tau / 7
                leafy(c, x + .01, h * .97, z, .1, rot('Y', a) @ rot('X', .5))
            tube('8f6636', [(x + .06 * cos(a), h * .985, z + .05 * sin(a)) for a in np.linspace(0, tau, 11)], .009, 5, 0, 'cloth')
        else:
            lathe('f6f1e6', x, h * .9, z, [(.13, 0), (.09, .05), (0, .075)], 14, 'cloth')
            tube(steel, [(x, h + .02, z), (x + .12, h + .16, z + .04)], .012, 6, 0, 'metal')
            for k in range(14):
                a = k * tau / 14
                leafy(c, x + .13 * cos(a), h * .88, z + .11 * sin(a), .09, rot('Y', pi / 2 - a) @ rot('X', .7))
    lathe('f6f1e6', .05, 0, .3, [(.34, 0), (.12, .008), (0, .01)], 14, 'cloth')


def breadrack():
    """Six trays of barbari and sangak on a rack with wheels."""
    for x in (-.36, .36):
        for z in (-.26, .26):
            box(steel, x, .93, z, .03, 1.7, .03, .004, 'metal')
            ball(rubber, x, .045, z, .042, 9, kind='gloss')
        for y in (.12, 1.77):
            box(steel, x, y, 0, .03, .03, .52, .004, 'metal')
    for s in (-1, 1):
        box(steel, 0, 1.77, s * .26, .72, .03, .03, .004, 'metal')
    g = fresh(5)
    for j in range(6):
        y = .24 + j * .265
        box('8d989f', 0, y, 0, .7, .014, .5, .004, 'metal')
        for s in (-1, 1):
            box('8d989f', 0, y + .02, s * .25, .7, .035, .008, 0, 'metal')
        for i in range(3):
            if (i + j * 2) % 7 == 6: continue
            x = -.22 + i * .22
            c = g.choice(['c98a3e', 'd29a4c', 'b97a34'])
            sheet(c, lambda u, v: (x + (2 * u - 1) * .085 * (1 - .5 * abs(2 * v - 1) ** 6), y + .012 + .06 * (max(0, 1 - (2 * u - 1) ** 4) * max(0, 1 - (2 * v - 1) ** 6)) ** .5 * (.75 + .25 * cos(u * 5 * tau)), (1 - 2 * v) * .22), 15, 10, 'pile', lambda u, v: 'e6bd78' if cos(u * 5 * tau) < -.4 else c, both=False)


def rolling():
    """A board of dough: balls under a cloth, a pin, a scraper and a drift of flour."""
    box('b98a5a', 0, .012, 0, .9, .024, .5, .006, 'wood')
    lathe('f8f4ea', -.12, .024, .02, [(.27, 0), (.14, .004), (0, .007)], 16, 'cloth', None, .7)
    g = fresh(7)
    for i in range(5):
        for j in range(2):
            ball('f0e2c4', .1 + i * .075, .055, -.14 + j * .085, .036, 10, .8, kind='cloth')
    lathe('f0e2c4', -.2, .026, .04, [(.15, 0), (.155, .008), (.12, .014), (0, .012)], 22, 'cloth')
    cyl('c49a62', -.05, .06, .17, .03, .4, 14, 'wood', 'x')
    for s in (-1, 1):
        cyl('a3713f', -.05 + s * .25, .06, .17, .014, .1, 10, 'wood', 'x')
    box(steel, .32, .03, .15, .13, .004, .09, 0, 'metal', rot('Y', .5))
    box(oak, .345, .035, .105, .14, .02, .025, .006, 'wood', rot('Y', .5))
    lathe(['c9d0d3', 'c9d0d3', 'c9d0d3', 'f8f4ea', 'f8f4ea'], -.36, .024, -.13, [(.05, 0), (.1, .06), (.105, .09), (.098, .08), (0, .092)], 18, 'metal')


def peels():
    """The long wooden peels of a stone oven, leaning in their corner."""
    for x, l, a, w in ((-.16, 1.9, .16, .13), (.04, 2.1, .13, .1), (.22, 1.75, .19, .15)):
        t = rot('X', -a) @ rot('Z', .03 * (x > 0) - .02)
        n0 = len(parts)
        tube('b98a5a', [(0, 0, 0), (0, l - .3, 0)], .015, 7, 0, 'wood')
        lathe('c49a62', 0, l - .15, 0, [(.02, -.012), (w, -.01), (w, .01), (.02, .012)], 18, 'wood', rot('X', pi / 2), 1.7)
        for k in range(n0, len(parts)):
            v, *rest = parts[k]
            parts[k] = (v @ np.array(t).T + (x, 0, .04 + l * sin(a)), *rest)


def ivstand():
    for a in range(5):
        t = a * tau / 5
        tube(steel, [(0, .09, 0), (.24 * cos(t), .06, .24 * sin(t))], .012, 6, 0, 'metal')
        ball(rubber, .24 * cos(t), .03, .24 * sin(t), .028, 8, kind='gloss')
    cyl(steel, 0, 1, 0, .011, 1.85, 8, 'metal')
    for s in (-1, 1):
        tube(steel, [(0, 1.9, 0), (s * .1, 1.95, 0), (s * .14, 1.91, 0), (s * .15, 1.94, 0)], .006, 5, 4, 'metal')
    sheet('cfe6ee', lambda u, v: (.14 + .065 * cos(tau * u) * sin(pi * min(.96, .08 + v * .88)) ** .5, 1.9 - .24 * v, .028 * sin(tau * u) * sin(pi * min(.96, .08 + v * .88)) ** .5), 16, 8, 'gloss', lambda u, v: 'cfe6ee' if v < .35 else 'e9d9a0', both=False)
    box(paper, .14, 1.77, .03, .07, .06, .002, 0, 'cloth')
    cyl('e8f2f4', .14, 1.6, 0, .012, .06, 8, 'gloss')
    tube('dfeef2', [(.14, 1.65, 0), (.14, 1.5, 0), (.19, 1.2, .04), (.1, .95, .09), (-.04, 1.15, .07), (.02, 1.32, .02)], .004, 5, 7, 'gloss')


def screen():
    """A folding screen of pleated cotton."""
    for k, (x, z, a) in enumerate(((-.62, .1, .28), (0, .1, -.28), (.62, .1, .28))):
        t = rot('Y', a)
        at = lambda u, y, d=0: tuple(np.array(t) @ np.array((u, 0, d)) + (x, y, z))
        for s in (-1, 1):
            tube('e4e8e8', [at(s * .31, .08), at(s * .31, 1.68)], .013, 7, 0, 'paint')
            ball(rubber, *at(s * .31, .04), .03, 8, kind='gloss')
        for y in (.24, 1.66):
            tube('e4e8e8', [at(-.31, y), at(.31, y)], .011, 6, 0, 'paint')
        sheet('a9cdd0', lambda u, v: at((2 * u - 1) * .29, 1.64 - 1.36 * v, .022 * sin(u * 11 * tau) * (.4 + .6 * v)), 44, 4, 'cloth', lambda u, v: 'a9cdd0' if int(u * 44) % 4 else '8fb9be')


def wheelchair():
    for s in (-1, 1):
        t = rot('Z', pi / 2)
        lathe(rubber, s * .29, .3, -.08, [(.27, -.014), (.295, -.014), (.3, 0), (.295, .014), (.27, .014), (.27, -.014)], 26, 'cloth', t)
        for i in range(14):
            a = i * tau / 14
            tube(steel, [(s * .29, .3, -.08), (s * .29, .3 + .27 * sin(a), -.08 + .27 * cos(a))], .003, 3, 0, 'metal')
        tube(steel, [(s * .325, .3 + .245 * sin(a), -.08 + .245 * cos(a)) for a in np.linspace(0, tau, 21)], .008, 5, 0, 'metal')
        lathe(rubber, s * .22, .08, .34, [(.05, -.014), (.08, -.012), (.08, .012), (.05, .014)], 14, 'cloth', t)
        tube(steel, [(s * .24, .95, -.36), (s * .24, .9, -.25), (s * .24, .3, -.2), (s * .24, .3, .28), (s * .24, .16, .34)], .012, 7, 4, 'metal')
        tube(steel, [(s * .24, .46, -.2), (s * .24, .46, .24), (s * .2, .14, .5)], .012, 7, 3, 'metal')
        tube(steel, [(s * .24, .46, .18), (s * .24, .68, .16), (s * .24, .68, -.2)], .011, 7, 3, 'metal')
        box(rubber, s * .24, .7, 0, .05, .025, .28, .01, 'cloth')
        cyl(rubber, s * .24, .95, -.41, .016, .1, 8, 'cloth', 'z')
        box(steel, s * .13, .12, .52, .15, .012, .13, .004, 'metal', rot('X', .3))
    box('2a3f5e', 0, .46, .02, .46, .035, .42, .015, 'cloth')
    box('2a3f5e', 0, .72, -.24, .46, .42, .03, .012, 'cloth', rot('X', .08))
    sheet('b8463c', lambda u, v: (.15 + .2 * (u - .5), .74 - .3 * abs(v - .5) - .01, -.24 + .12 * (v - .5) * 2), 6, 10, 'pile', lambda u, v: 'b8463c' if int(u * 6) % 2 else 'e6d8b8')


def medtrolley():
    for x in (-.3, .3):
        for z in (-.2, .2):
            tube(steel, [(x, .08, z), (x, .92, z)], .011, 6, 0, 'metal')
            ball(rubber, x, .04, z, .036, 8, kind='gloss')
    for y in (.28, .82):
        box('cfd6d8', 0, y, 0, .62, .014, .42, .004, 'metal')
        for s in (-1, 1):
            tube(steel, [(-.3, y + .06, s * .2), (.3, y + .06, s * .2)], .006, 5, 0, 'metal')
    lathe(['dfe6e8', 'dfe6e8', 'dfe6e8', 'c9d6da', 'c9d6da'], -.18, .828, .03, [(.05, 0), (.08, .02), (.09, .05), (.08, .045), (0, .015)], 16, 'metal')
    for i, c in enumerate(('7a4a1c', 'e9f0f0', '2f6f5a', '7a4a1c')):
        lathe([c, c, c, 'e9e2cf', 'e9e2cf'], .0 + i * .075, .828, -.1, [(.027, 0), (.027, .08), (.013, .1), (.016, .1), (.016, .122)], 12, 'gloss')
    box('efe9dc', .1, .84, .09, .18, .03, .1, .006, 'cloth')
    for i in range(4):
        tube(steel, [(-.02 + i * .03, .832, .02), (0 + i * .03, .832, .15)], .004, 4, 0, 'metal')
    for i in range(3):
        cyl('fbf7ee', -.18 + i * .13, .33, 0, .055, .09, 16, 'cloth')
        cyl('d9cdb4', -.18 + i * .13, .33, 0, .02, .092, 10, 'cloth')
    box('c4322c', .22, .36, -.02, .16, .13, .2, .012, 'gloss')
    box('fbf7ee', .22, .36, .082, .08, .024, .004, 0, 'gloss')
    box('fbf7ee', .22, .36, .082, .024, .08, .004, 0, 'gloss')


def weighing():
    """The tall scale with its sliding weights."""
    box('dfe3e2', 0, .05, .05, .4, .08, .5, .015, 'paint')
    box(rubber, 0, .094, .1, .34, .012, .34, .004, 'cloth')
    box('dfe3e2', 0, .7, -.17, .09, 1.25, .06, .012, 'paint')
    box('c9cfd1', 0, 1.36, -.16, .42, .05, .035, .008, 'metal')
    for i in range(19):
        box('2a2f36', -.18 + i * .02, 1.375, -.141, .002, .02 if i % 5 == 0 else .011, .002, 0)
    cyl(iron, .06, 1.36, -.14, .03, .05, 12, 'metal', 'z')
    tube(steel, [(0, 1.3, -.2), (0, 1.95, -.2)], .008, 6, 0, 'metal')
    box(steel, 0, 1.78, -.08, .03, .01, .26, .003, 'metal')


def toolbox():
    """A red box with its lid open, spanners and a rag beside it."""
    box('b3322b', 0, .11, 0, .52, .2, .24, .01, 'gloss')
    box('8f2620', 0, .3, -.15, .52, .02, .22, .006, 'gloss', rot('X', 1.25))
    box('8f2620', 0, .245, .15, .5, .05, .16, .006, 'gloss')
    tube(steel, [(-.12, .29, .15), (-.12, .34, .15), (.12, .34, .15), (.12, .29, .15)], .009, 6, 2, 'metal')
    g = fresh(3)
    for i in range(9):
        x = -.2 + i * .05
        tube(g.choice([steel, 'd9a62e', 'b3322b', iron]), [(x, .2, -.03), (x + g.uniform(-.03, .03), g.uniform(.28, .36), g.uniform(-.06, .05))], .011, 6, 0, 'gloss')
    for i, l in enumerate((.26, .22, .18)):
        x, z = .36 + i * .06, .02
        tube(steel, [(x, .012, z - l / 2), (x, .012, z + l / 2)], .008, 5, 0, 'metal', flat=.6)
        for s in (-1, 1):
            tube(steel, [(x + .018 * cos(a), .012, z + s * (l / 2 + .016) + .018 * sin(a)) for a in np.linspace(-1.1 if s > 0 else .5, 4.2 if s > 0 else 5.8, 9)], .006, 5, 0, 'metal')
    sheet('8a4a3a', lambda u, v: (-.5 + .3 * u, .012 + .03 * abs(sin(6 * u + 5 * v)) * (1 - abs(2 * u - 1) ** 3), .15 - .3 * v), 10, 10, 'cloth', both=False)


def engine():
    """A Paykan's engine on a stand. Oos-Javad has nearly finished with it."""
    for x in (-.34, .34):
        tube('b3322b', [(x, .06, -.36), (x, .06, .36)], .028, 8, 0, 'gloss')
        for z in (-.36, .36):
            ball(rubber, x, .045, z, .045, 9, kind='gloss')
        tube('b3322b', [(x, .06, 0), (x * .7, .5, 0)], .028, 8, 0, 'gloss')
    box('5f686d', 0, .72, 0, .62, .42, .36, .03, 'metal')
    box('78838a', 0, .98, 0, .6, .12, .24, .02, 'metal')
    box('2f6fa8', 0, 1.07, 0, .5, .07, .2, .03, 'gloss')
    cyl(iron, .14, 1.115, 0, .03, .03, 12, 'gloss')
    box('4a5358', 0, .46, 0, .5, .14, .28, .03, 'metal')
    for i in range(4):
        x = -.21 + i * .14
        tube('8a5a42', [(x, .93, .12), (x, .9, .22), (x * .7, .8, .26), (x * .4 + .05, .62, .27)], .028, 8, 4, 'metal')
        cyl('efe9dc', x, 1.03, -.13, .014, .06, 8, 'gloss')
        tube(rubber, [(x, 1.06, -.13), (x, 1.12, -.16), (x * .4 - .1, 1.04, -.22), (-.12, .92, -.24)], .008, 5, 4, 'cloth')
    cyl(rubber, -.12, .88, -.24, .05, .1, 14, 'gloss')
    t = rot('Z', pi / 2)
    for y, z, r in ((.6, 0, .11), (.86, .02, .085), (.78, .19, .055)):
        lathe(iron, -.35, y, z, [(r, -.02), (r * .85, -.008), (r * .85, .008), (r, .02)], 20, 'metal', t)
    for a in range(5):
        t2 = rot('X', a * tau / 5)
        p = np.array(t2) @ np.array((0, .13, 0))
        box('d9a62e', -.42, .86 + p[1], .02 + p[2], .012, .22, .08, .004, 'gloss', t2)
    lathe('8d989f', .08, 1.1, .02, [(.13, 0), (.14, .02), (.14, .07), (.05, .09), (0, .09)], 22, 'metal')
    lathe('14161a', .05, .0, .55, [(.2, 0), (.1, .003), (0, .004)], 14, 'gloss')


def drum():
    """An oil drum with a hand pump, and a can in front of it."""
    lathe('2f5f8f', 0, 0, 0, [(.27, 0), (.285, .01), (.28, .03), (.28, .28), (.292, .3), (.28, .32), (.28, .57), (.292, .59), (.28, .61), (.28, .86), (.287, .88), (.27, .88), (.265, .865), (0, .865)], 28, 'gloss')
    cyl(steel, .14, 1.0, 0, .02, .3, 10, 'metal')
    tube(steel, [(.14, 1.12, 0), (.24, 1.15, 0), (.33, 1.08, 0), (.34, .98, 0)], .014, 7, 4, 'metal')
    tube(iron, [(.14, 1.15, 0), (.06, 1.26, 0), (-.04, 1.24, 0)], .011, 6, 3, 'metal')
    panel('e0b024', [(-.09, .4), (.09, .4), (.09, .54), (-.09, .54)], .287, .008, 'gloss')
    box('8c9a3a', -.12, .16, .38, .22, .3, .12, .015, 'gloss')
    tube('8c9a3a', [(-.18, .31, .38), (-.16, .37, .38), (-.08, .37, .38), (-.06, .31, .38)], .01, 6, 3, 'gloss')
    cyl(brass, -.19, .33, .38, .02, .05, 10, 'metal')


def handtruck():
    """A porter's trolley with two boxes left on it."""
    for s in (-1, 1):
        tube('b3322b', [(s * .2, .1, 0), (s * .2, 1.1, -.12), (s * .2, 1.25, -.2), (s * .12, 1.27, -.27)], .015, 7, 4, 'gloss')
        lathe(rubber, s * .27, .12, -.06, [(.05, -.03), (.11, -.028), (.12, 0), (.11, .028), (.05, .03)], 18, 'cloth', rot('Z', pi / 2))
    for y in (.35, .7, 1.0):
        tube('b3322b', [(-.2, y, -.03 - .1 * y), (.2, y, -.03 - .1 * y)], .012, 6, 0, 'gloss')
    box(steel, 0, .03, .16, .46, .012, .28, .004, 'metal')
    for y, w, h, c in ((.2, .44, .32, 'b98a5a'), (.5, .4, .26, 'a8794a')):
        box(c, 0, y, .17, w, h, .3, .006, 'cloth')
        box('d9c08a', 0, y + h / 2 + .001, .17, .05, .003, .3, 0, 'gloss')
        box('d9c08a', 0, y + h / 2 - .05, .321, .05, .1, .003, 0, 'gloss')
        box(paper, .11, y - .03, .321, .12, .09, .003, 0, 'cloth')
        box('b3322b', -.12, y - .04, .321, .07, .07, .003, 0, 'cloth')


def pallet():
    """Boxes under a net, stamped by three offices."""
    for i in range(7):
        box('a3763f', -.48 + i * .16, .13, 0, .13, .022, 1, .004, 'wood')
        if i % 3 == 0:
            for z in (-.44, 0, .44):
                box('8f6636', -.48 + i * .16, .065, z, .12, .09, .12, .004, 'wood')
    g = fresh(11)
    for j in range(3):
        for i in range(3):
            for k in range(2):
                if j == 2 and i == 2 and k: continue
                c = g.choice(['b98a5a', 'a8794a', 'c49a62'])
                x, y, z = -.34 + i * .34, .3 + j * .305, -.24 + k * .48
                t = rot('Y', g.uniform(-.05, .05))
                box(c, x, y, z, .32, .295, .45, .006, 'cloth', t)
                box('d9c08a', x, y + .148, z, .045, .003, .45, 0, 'gloss', t)
                if k: box(g.choice(['b3322b', paper, blue]), x + .05, y - .03, z + .227, .1, .08, .003, 0, 'cloth', t)
    for i in range(6):
        x = -.5 + i * .2
        tube('d9a62e', [(x, .14, .5), (x, 1.0, .49), (x, 1.09 - .28 * (i > 3), .4), (x, 1.09 - .28 * (i > 3), -.4)], .005, 4, 2, 'cloth')


def pendant():
    """A tin lamp on its cable, for the places where people work."""
    tube(rubber, [(0, 0, 0), (0, -.62, 0)], .006, 5, 0, 'cloth')
    lathe(rubber, 0, -.03, 0, [(.05, 0), (.05, .02), (0, .03)], 12, 'gloss')
    lathe(['ffffff', 'ffffff', 'ffffff', 'ffffff'], 0, -.86, 0, [(.235, 0), (.2, .1), (.06, .2), (.03, .26)], 26, 'tint-gloss')
    lathe(['efe9dc', 'efe9dc'], 0, -.862, 0, [(.06, .19), (.23, .002)], 26, 'gloss')
    ball(bulb, 0, -.82, 0, .055, 12, 1.1, kind='glow')


def tube2():
    """Two tubes behind a guard, one of them tired."""
    box('dfe3e2', 0, -.035, 0, 1.36, .07, .24, .015, 'paint')
    for s in (-1, 1):
        cyl('f2fbff' if s > 0 else 'dfeef4', 0, -.09, s * .06, .02, 1.24, 10, 'glow', 'x')
        for e in (-1, 1):
            box('dfe3e2', e * .65, -.08, s * .06, .035, .06, .05, .006, 'paint')
    for i in range(9):
        x = -.6 + i * .15
        tube(steel, [(x, -.07, -.125), (x, -.14, -.08), (x, -.14, .08), (x, -.07, .125)], .004, 4, 3, 'metal')


def ducting():
    """Two metres of pipes under a ceiling: water, gas and wires."""
    for z, r, c in ((-.12, .05, 'b9c2c7'), (0, .028, yellow), (.08, .022, 'b3322b'), (.15, .018, '6f7f84')):
        cyl(c, 0, -.1, z, r, 2, 12, 'paint', 'x')
        cyl(c, .3 + z * 2, -.1, z, r * 1.25, .06, 12, 'paint', 'x')
    for x in (-.8, .2):
        box(steel, x, -.165, 0, .03, .012, .42, .003, 'metal')
        for z in (-.2, .2):
            tube(steel, [(x, 0, z), (x, -.17, z)], .005, 4, 0, 'metal')


def ladle():
    """What a bather needs: a bowl of copper, soap, a glove, a stack of red towels."""
    for i in range(4):
        box(['a83a3a', 'c9b58e', 'a83a3a', '7a2a2c'][i], -.28, .03 + i * .055, 0, .34, .052, .24, .02, 'pile')
        for k in range(3):
            box('efe4d0', -.38 + k * .1, .03 + i * .055, .121, .012, .04, .003, 0, 'cloth')
    lathe([copper, copper, copper, 'd9b48a', 'd9b48a'], .08, 0, .02, [(.05, 0), (.1, .03), (.115, .075), (.108, .075), (0, .015)], 20, 'metal')
    box('6b8f4a', .27, .02, .05, .09, .036, .06, .01, 'gloss', rot('Y', .4))
    lathe('e9e2cf', .27, 0, .05, [(.06, 0), (.075, .012), (0, .008)], 14, 'gloss')
    ball('d8b876', .38, .05, -.06, .055, 9, .8, kind='pile')
    lathe(['2f8f95', '2f8f95', 'e9e2cf', '2f8f95'], .22, 0, -.1, [(.03, 0), (.045, .05), (.015, .11), (.022, .14)], 12, 'gloss')


def clogs():
    """Wooden bath clogs, always one pair too few."""
    for i, (x, z, a) in enumerate(((-.26, 0, .1), (-.14, .02, -.06), (.08, -.02, .2), (.2, .03, .05), (.44, .05, 1.2))):
        t = rot('Y', a)
        box('a3713f', x, .045, z, .085, .024, .25, .01, 'wood', t)
        for d in (-.07, .07):
            p = np.array(t) @ np.array((0, 0, d))
            box('8f6636', x + p[0], .018, z + p[2], .08, .034, .03, .004, 'wood', t)
        p = np.array(t) @ np.array((0, 0, .05))
        tube(['b3322b', '27549b'][i // 2 % 2], [np.array(t) @ np.array((s * .044, h, .05)) + (x, .05, z) for s, h in ((-1, 0), (-.7, .045), (0, .062), (.7, .045), (1, 0))], .02, 6, 3, 'cloth', flat=.35)


def basin():
    """A tiled wash place in the wall with two brass taps."""
    box('e9e2cf', 0, .74, .2, 1.1, .1, .42, .03, 'gloss')
    box('2f8f95', 0, .36, .18, .96, .72, .34, .02, 'gloss')
    for i in range(4):
        panel('e9e2cf', star(-.36 + i * .24, .4, .1, 8, .7), .356, .01, 'gloss')
        panel('d9a62e', star(-.36 + i * .24, .4, .05, 8, .6), .362, .01, 'gloss')
    lathe(['cfdcdc', 'dfe9e8', 'dfe9e8'], 0, .792, .21, [(.21, 0), (.16, -.004), (0, -.006)], 24, 'gloss', None, .75)
    box('2f8f95', 0, 1.08, .012, 1.1, .56, .024, .006, 'gloss')
    for i in range(5):
        panel(['e9e2cf', 'd9a62e'][i % 2], star(-.4 + i * .2, 1.1, .085, 8, .72), .032, .01, 'gloss')
    for s in (-1, 1):
        tube(brass, [(s * .2, .95, .02), (s * .2, .96, .13), (s * .2, .9, .16)], .015, 8, 4, 'metal')
        cyl(brass, s * .2, .99, .08, .011, .05, 8, 'metal')
        box(brass, s * .2, 1.015, .08, .08, .014, .016, .005, 'metal')


def hanging():
    """A basket of ivy on three chains."""
    for a in range(3):
        t = a * tau / 3
        tube(steel, [(0, 0, 0), (.17 * cos(t), -.52, .17 * sin(t))], .004, 4, 0, 'metal')
    lathe('8f6636', 0, -.7, 0, [(.05, 0), (.14, .04), (.185, .18), (.175, .18), (0, .15)], 18, 'pile')
    g = fresh(17)
    for i in range(9):
        a = i * tau / 9 + g.uniform(-.2, .2)
        l = g.uniform(.25, .7)
        path = [(.12 * cos(a), -.52, .12 * sin(a)), (.22 * cos(a), -.5, .22 * sin(a)), (.26 * cos(a), -.55 - l * .4, .26 * sin(a)), (.24 * cos(a), -.55 - l, .24 * sin(a))]
        tube('5c7a3a', path, .005, 4, 4, 'cloth')
        c = curve(path, 5)
        for q in c[2:]:
            for s in (-1, 1):
                leafy(g.choice(['3f7a42', '5aa04a', '2f6a3a', '6fae55']), *q, g.uniform(.06, .1), rot('Y', a + s * 1.2) @ rot('X', g.uniform(1.2, 2.4)))


def garden():
    """A watering can, a hose, a bag of soil and a fork."""
    lathe('2f7a6c', -.2, 0, 0, [(.12, 0), (.125, .01), (.115, .2), (.09, .22), (.085, .22)], 20, 'gloss')
    tube('2f7a6c', [(-.1, .05, 0), (.04, .15, 0), (.12, .27, 0)], .018, 8, 3, 'gloss')
    lathe('2f7a6c', .12, .27, 0, [(.018, 0), (.045, .04), (0, .045)], 12, 'gloss', rot('Z', -.7))
    tube('2f7a6c', [(-.29, .05, 0), (-.39, .15, 0), (-.33, .28, 0), (-.22, .28, 0)], .012, 7, 5, 'gloss')
    for k in range(5):
        tube('4a8a3f', [((.19 + .012 * (k % 2)) * cos(a) + .42, .02 + k * .03, (.19 + .012 * (k % 2)) * sin(a) + .02) for a in np.linspace(0, tau, 23)], .016, 6, 0, 'gloss')
    tube('4a8a3f', [(.62, .14, .02), (.7, .05, .12), (.62, .018, .3), (.4, .018, .36)], .016, 6, 5, 'gloss')
    cyl(brass, .37, .018, .365, .018, .08, 10, 'metal', 'x')
    sheet('6b5a3a', lambda u, v: (-.62 + .16 * cos(tau * u) * sin(pi * min(.93, .13 + .8 * v)) ** .5, .42 * v, -.02 - .12 * sin(tau * u) * sin(pi * min(.93, .13 + .8 * v)) ** .5), 18, 9, 'cloth', lambda u, v: '5a9a4a' if .3 < v < .62 and u > .5 else '6b5a3a', both=False)
    tube(oak, [(-.82, 0, .02), (-.84, 1.05, -.12)], .014, 6, 0, 'wood')
    for i in range(4):
        tube(steel, [(-.87 + i * .034, 1.05, -.12), (-.875 + i * .037, 1.3, -.15)], .006, 5, 0, 'metal')
    tube(steel, [(-.88, 1.06, -.12), (-.76, 1.06, -.12)], .009, 5, 0, 'metal')


def reelplayer():
    """A reel tape recorder with last night's programme on it."""
    box('4a3426', 0, .19, 0, .48, .38, .2, .01, 'wood')
    box('c4c9c8', 0, .2, .101, .44, .34, .008, .004, 'metal')
    back = rot('X', pi / 2)
    for s in (-1, 1):
        lathe(['3a2418', '3a2418'], s * .11, .26, .108, [(.075, .004), (.03, .006)], 24, 'gloss', back)
        lathe(steel, s * .11, .26, .108, [(.028, 0), (.028, .016), (0, .018)], 14, 'metal', back)
        for a in range(3):
            t = a * tau / 3 + s
            tube(steel, [(s * .11, .26, .118), (s * .11 + .09 * cos(t), .26 + .09 * sin(t), .118)], .009, 5, 0, 'metal', flat=.4)
        tube(steel, [(s * .11 + .094 * cos(a), .26 + .094 * sin(a), .118) for a in np.linspace(0, tau, 25)], .005, 4, 0, 'metal')
    tube('3a2418', [(-.18, .24, .115), (-.06, .135, .115), (.06, .135, .115), (.18, .24, .115)], .003, 4, 0, 'gloss')
    box('2a2f36', 0, .135, .112, .09, .045, .02, .005, 'gloss')
    for i in range(5):
        box(['efe9dc', 'efe9dc', 'b3322b', 'efe9dc', 'efe9dc'][i], -.06 + i * .03, .07, .112, .024, .03, .018, .004, 'gloss')
    for s in (-1, 1):
        box('ffd98a', s * .15, .085, .108, .08, .045, .004, 0, 'glow')
        tube('b3322b', [(s * .15, .07, .111), (s * .15 + .018, .1, .111)], .0015, 3, 0, 'gloss')


def micstand():
    for a in range(3):
        t = a * tau / 3 + .5
        tube(iron, [(0, .1, 0), (.26 * cos(t), .015, .26 * sin(t))], .011, 6, 0, 'metal')
    cyl(iron, 0, .7, 0, .011, 1.25, 8, 'metal')
    tube(iron, [(-.18, 1.2, 0), (.42, 1.52, 0)], .009, 6, 0, 'metal')
    cyl(iron, -.2, 1.19, 0, .022, .07, 10, 'metal')
    t = rot('Z', -1.1)
    lathe([steel, steel, 'c9cfd1', 'c9cfd1'], .42, 1.52, 0, [(.02, 0), (.024, .09), (.034, .1), (.034, .17)], 14, 'metal', t)
    ball('c9cfd1', .42 + .175 * sin(1.1), 1.52 + .175 * cos(1.1), 0, .035, 12, kind='metal')
    ring(rubber, .62, 1.62, 0, .07, .004, 18, 'gloss')
    tube(rubber, [(.42, 1.5, 0), (.2, 1.33, .02), (.02, 1.1, .02), (.02, .3, .02), (.1, .01, .12), (.4, .01, .2)], .005, 5, 6, 'cloth')


def speaker():
    """A studio speaker on its shelf bracket."""
    box('3a2a20', 0, 0, .18, .3, .5, .28, .01, 'wood')
    box('14161a', 0, 0, .321, .27, .47, .008, .003, 'cloth')
    back = rot('X', pi / 2)
    for y, r in ((-.09, .1), (.13, .045)):
        lathe(['2a2f36', '2a2f36', '55504a', '55504a', '14161a'], 0, y, .324, [(r * 1.15, 0), (r * 1.12, .012), (r * .95, .01), (r * .4, -.02), (0, 0)], 24, 'gloss', back)
    for s in (-1, 1):
        tube(iron, [(s * .1, -.26, .3), (s * .1, -.27, .1), (s * .1, -.45, .005)], .01, 5, 0, 'metal')


def satchels():
    """School bags, dropped in the order in which their owners ran."""
    for x, z, a, c in ((-.3, 0, .2, 'b3322b'), (.02, .06, -.3, blue), (.34, -.03, .5, 'd98a2a')):
        t = rot('Y', a) @ rot('X', -.16)
        m = lambda q: tuple(np.array(t) @ np.array(q) + (x, 0, z))
        box(c, *m((0, .18, 0)), .3, .36, .15, .04, 'cloth', t)
        box(c, *m((0, .12, .09)), .24, .18, .06, .025, 'cloth', t)
        box('2a2f36', *m((0, .21, .118)), .2, .012, .01, 0, 'gloss', t)
        tube(c, [m((-.04, .355, 0)), m((-.03, .41, 0)), m((.03, .41, 0)), m((.04, .355, 0))], .009, 6, 4, 'cloth')
        for s in (-1, 1):
            tube(c, [m((s * .09, .34, -.07)), m((s * .1, .22, -.13)), m((s * .1, .04, -.08))], .014, 6, 4, 'cloth', flat=.5)
        ball('e0b024', *m((.09, .13, .13)), .018, 8, kind='gloss')


def abacus():
    box(oak, 0, .02, 0, .42, .04, .12, .008, 'wood')
    for s in (-1, 1):
        box(oak, s * .19, .2, 0, .025, .34, .025, .004, 'wood')
    box(oak, 0, .37, 0, .42, .025, .03, .005, 'wood')
    for j in range(5):
        y = .09 + j * .06
        tube(steel, [(-.19, y, 0), (.19, y, 0)], .003, 4, 0, 'metal')
        for i in range(8):
            x = -.165 + i * .032 + (.07 if i > 2 + (j * 3) % 5 else 0)
            ball(['b3322b', 'e0b024', '2f8f95', '2f7a4a', blue][j], x, y, 0, .021, 9, 1, 1, 'gloss')


def safe():
    box('3f4a46', 0, .5, 0, .7, .96, .6, .02, 'paint')
    box('4d5a55', 0, .5, .305, .6, .84, .03, .012, 'paint')
    box('c9a04c', 0, .84, .323, .22, .05, .006, .002, 'metal')
    back = rot('X', pi / 2)
    lathe(['c9cfd1', 'c9cfd1', '2a2f36', '2a2f36'], -.05, .58, .32, [(.075, 0), (.07, .03), (.045, .034), (0, .04)], 24, 'metal', back)
    for i in range(12):
        a = i * tau / 12
        box('2a2f36', -.05 + .06 * cos(a), .58 + .06 * sin(a), .353, .003, .012, .002, 0, 'gloss', rot('Z', a - pi / 2))
    for a in range(3):
        t = a * tau / 3 + .5
        tube(brass, [(.14, .5, .36), (.14 + .085 * cos(t), .5 + .085 * sin(t), .36)], .01, 6, 0, 'metal')
        ball(brass, .14 + .085 * cos(t), .5 + .085 * sin(t), .36, .017, 8, kind='metal')
    cyl(brass, .14, .5, .34, .02, .05, 12, 'metal', 'z')
    for y in (.22, .78):
        cyl(iron, -.32, y, .31, .02, .1, 10, 'metal')
    for x in (-.28, .28):
        for z in (-.22, .22):
            cyl(iron, x, .015, z, .04, .03, 10, 'metal')


def cooler5():
    """The water bottle where every rumour of the office starts."""
    box('e9ece8', 0, .46, 0, .32, .92, .32, .02, 'gloss')
    box('2a2f36', 0, .68, .162, .24, .2, .012, .004, 'gloss')
    for s, c in ((-1, blue), (1, 'b3322b')):
        cyl('efe9dc', s * .055, .73, .185, .014, .04, 8, 'gloss', 'z')
        box(c, s * .055, .755, .195, .022, .014, .03, .004, 'gloss')
    lathe(['7fb4d8', '7fb4d8', 'a8d0e8', '7fb4d8', '7fb4d8', '9cc8e4', '9cc8e4'], 0, .92, 0, [(.04, 0), (.06, .04), (.13, .08), (.135, .2), (.128, .22), (.135, .24), (.12, .4)], 22, 'glass')
    for i in range(5):
        lathe('f3f5f3', .2, .3 + i * .05, .02, [(.027, 0), (.034, .08), (.031, .08)], 10, 'gloss')


def goods():
    """What stands on a counter: scales, a till roll, a jar of sweets, a radio."""
    box('b3322b', -.28, .05, 0, .24, .1, .2, .02, 'gloss')
    lathe(steel, -.28, .12, 0, [(.02, 0), (.13, .02), (.135, .03), (0, .022)], 20, 'metal')
    box('fff3d6', -.28, .055, .102, .14, .05, .004, 0, 'glow')
    lathe(['c9dce0', 'c9dce0', 'c9dce0', 'c9dce0'], .02, 0, .02, [(.07, 0), (.08, .02), (.08, .13), (.06, .16)], 16, 'glass')
    g = fresh(4)
    for i in range(28):
        a, r = i * 2.4, .062 * ((i % 7 + .5) / 7) ** .5
        ball(g.choice(['b3322b', 'e0b024', '2f7a4a', 'efe9dc', 'd9628a']), .02 + 1.15 * r * cos(a), .028 + .03 * (i // 7), .02 + 1.15 * r * sin(a), .017, 6, kind='gloss')
    lathe('b3322b', .02, .16, .02, [(.064, 0), (.064, .025), (.02, .03), (0, .05)], 16, 'gloss')
    box('5a3820', .29, .09, -.02, .26, .17, .11, .02, 'wood')
    box('d8c08a', .25, .09, .037, .15, .13, .006, .003, 'cloth')
    for i in range(6):
        box('5a3820', .19 + i * .024, .09, .042, .006, .12, .004, 0, 'wood')
    for y in (.06, .12):
        cyl(brass, .375, y, .042, .018, .014, 12, 'metal', 'z')
    tube(steel, [(.36, .17, -.05), (.44, .44, -.07)], .002, 4, 0, 'metal')


def crystalbowl():
    """Pomegranates in a blue bowl: Yalda is not over yet."""
    lathe(['1f6f8a', '1f6f8a', '2f8f95', '1f6f8a', 'e9e2cf', 'e9e2cf'], 0, 0, 0, [(.06, 0), (.05, .03), (.12, .06), (.17, .12), (.162, .12), (0, .05)], 22, 'gloss')
    for x, y, z, r in ((-.06, .13, .03, .058), (.06, .13, .04, .054), (0, .13, -.06, .06), (.01, .205, .0, .055)):
        ball('a82a2c', x, y, z, r, 12, .95, kind='gloss')
        lathe(['a82a2c', 'c9774a'], x, y + r * .9, z, [(.012, 0), (.02, .025)], 6, 'gloss')
    ball('a82a2c', .24, .05, .06, .055, 12, .7, kind='gloss')
    for i in range(16):
        a = i * 2.4
        ball('c4203a', .24 + .008 * (i % 5) * cos(a), .078, .06 + .008 * (i % 5) * sin(a), .008, 5, kind='gloss')


def calendar():
    """A tear-off calendar. The page itself is written by the game."""
    box('5a321f', 0, .3, .012, .46, .036, .03, .008, 'wood')
    for s in (-1, 1):
        tube('d9c9a0', [(s * .19, .31, .014), (0, .43, .006)], .003, 4, 0, 'cloth')
        ball(brass, s * .22, .3, .02, .013, 8, kind='metal')
    ball(brass, 0, .43, .008, .012, 8, kind='metal')
    for i in range(6):
        box(['efe6d2', 'e2d6bc'][i % 2], .001 * (i % 3), -.004 + .001 * i, .004 + i * .0025, .42, .56, .0022, 0, 'cloth')
    for i in range(9):
        ring(steel, -.16 + i * .04, .284, .012, .012, .002, 8, 'metal')
    sheet('e8dcc2', lambda u, v: (.165 + .045 * u, -.28 + .04 * v * (1 - u * .1), .021 + .03 * (u + 1 - v) ** 2 * .5), 4, 4, 'cloth')


hung = {'wainscot', 'frieze', 'taghche', 'spices', 'pans', 'tarset', 'sconce', 'socket', 'pinboard', 'iranmap', 'eyechart', 'extinguisher', 'flue', 'basin', 'speaker', 'calendar'}
pieces = {f.__name__: f for f in (
    wainscot, frieze, beam, corbel, rose, taghche, spices, pans, tarset, sconce, flue, socket, pinboard, iranmap, eyechart, extinguisher, herbs,
    kilim, stool, sidetable, yarn, picnic, teatray, paperwork, deskchair, chair, floorlamp, sacks, breadrack, rolling, peels, ivstand, screen,
    wheelchair, medtrolley, weighing, toolbox, engine, drum, handtruck, pallet, pendant, tube2, ducting, ladle, clogs, basin, hanging, garden,
    reelplayer, micstand, speaker, satchels, abacus, safe, cooler5, goods, crystalbowl, calendar)}
forge('comforts.glb', pieces, walled=lambda name: name in hung, samples=24, reach=.25)
