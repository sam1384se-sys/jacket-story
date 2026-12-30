"""The rooms worth finding: three with a gramophone, and one with a red floor.

Run from anywhere with Blender 5.3 or its Python module:
    python tools/hideouts.py [output folder] [name ...]
Furniture stands on the ground and faces +z. x is right and y is up, in metres.
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import forge as _f
from forge import *

steel, shine, blue, yellow = '8d989f', 'b9c3c8', '5cc8f5', 'e8c02c'


def horn(x, y, z, k=1., lean=.62):
    """The flower of the machine: ten petals of beaten brass."""
    prof = ((.022, 0), (.03, .16), (.05, .34), (.09, .5), (.16, .62), (.27, .71), (.36, .74), (.385, .735))
    n = 40
    t = rot('X', lean) @ np.eye(3)
    for lining in (False, True):
        v, tones = [], []
        for i, (r, h) in enumerate(prof):
            for a in range(n):
                p = abs(sin(5 * tau * a / n / 2))
                q = r * (1 + (.13 * p - .05) * (i / 7) ** 2)
                v.append((k * q * cos(tau * a / n), k * (h - (.035 * (1 - p) * (i / 7) ** 3)), k * q * sin(tau * a / n)))
                c = ('6e1d22', '8f2a2a') if lining and i < 7 else ('c08a3e', 'e2b660')
                tones.append(c[1] if p > .45 else c[0])
        f = [(i * n + a, (i + 1) * n + a, (i + 1) * n + (a + 1) % n, i * n + (a + 1) % n) for i in range(len(prof) - 1) for a in range(n)]
        if lining:
            f = [tuple(reversed(q)) for q in f]
            v = [(p[0] * .985, p[1] + .004, p[2] * .985) for p in v]
        add(v, f, tones, 'metal' if not lining else 'gloss', True, (x, y, z), t)


def candle(x, y, z, h, lit=True):
    lathe(['efe3c4', 'efe3c4', 'f7edd2', 'd8b887', 'd8b887'], x, y, z, [(.026, 0), (.024, h * .6), (.023, h - .01), (.017, h), (0, h - .008)], 10, 'gloss')
    for k in range(3):
        a = k * 2.3 + x * 9
        tube('efe3c4', [(x + .022 * cos(a), y + h, z + .022 * sin(a)), (x + .027 * cos(a), y + h * (.75 - .2 * k), z + .027 * sin(a))], .005, 5, 0, 'gloss')
    if lit:
        lathe(['ff9a3a', 'ffd27a', 'fff2c4', 'ffe09a'], x, y + h + .004, z, [(.003, 0), (.011, .014), (.008, .032), (0, .056)], 8, 'glow')


def gramotable():
    """An oval-legged cabinet, a lace cloth, and the machine that remembers."""
    W, D, H = 1.42, .72, .82
    box(walnut, 0, H - .03, 0, W, .06, D, .02, 'wood')
    box('6a3c26', 0, H - .19, 0, W - .1, .26, D - .1, .015, 'wood')
    for s in (-1, 1):
        box(walnut, s * .34, H - .19, D / 2 - .045, .6, .19, .02, .01, 'wood')
        ball(brass, s * .34, H - .19, D / 2 - .025, .018, 10)
        for q in (-1, 1):
            tube(walnut, [(s * (W / 2 - .1), H - .3, q * (D / 2 - .1)), (s * (W / 2 - .05), .46, q * (D / 2 - .06)), (s * (W / 2 - .13), .2, q * (D / 2 - .12)), (s * (W / 2 - .06), .015, q * (D / 2 - .05))], .036, 8, 6, 'wood', taper=.6)
            ball(walnut, s * (W / 2 - .06), .025, q * (D / 2 - .05), .036, 8, .7, kind='wood')
    box(walnut, 0, .2, 0, W - .3, .03, D - .28, .01, 'wood')
    # Lace with a scalloped hem, hanging over the front.
    n = 60
    pts = [((W * .47) * np.sign(cos(a)) * abs(cos(a)) ** .55, (D * .49) * np.sign(sin(a)) * abs(sin(a)) ** .55) for a in np.linspace(0, tau, n + 1)[:-1]]
    v = [(0, H + .004, 0)] + [(x, H + .004, z) for x, z in pts] + [(x * (1.03 + .02 * (k % 2)), H - (.0 if z < 0 else .1 + .03 * (k % 2)) - (.02 if z < 0 else 0), z * (1.03 + .015 * (k % 2))) for k, (x, z) in enumerate(pts)]
    f = [(0, 1 + (k + 1) % n, 1 + k) for k in range(n)] + [(1 + k, 1 + (k + 1) % n, 1 + n + (k + 1) % n, 1 + n + k) for k in range(n)]
    add(v, f, ['f3ead4'] * (n + 1) + ['e3d6b8', 'f7f0df'] * (n // 2), 'cloth', True)
    y = H + .006
    # The keeper's book, a pen, candles and a pile of sleeves.
    box('7d1f2b', -.5, y + .018, .12, .26, .032, .34, .006, 'cloth', rot('Y', .18))
    box('f1e6c8', -.5, y + .037, .12, .24, .008, .32, .002, 'cloth', rot('Y', .18))
    for k in range(7):
        box('6b5a48', -.5 + (.008 * k - .02) * .18, y + .042, .0 + .035 * k, .17, .001, .004, 0, 'cloth', rot('Y', .18))
    tube('1b1f26', [(-.42, y + .05, .22), (-.36, y + .06, .06)], .006, 6, 0, 'gloss')
    for x, z, h in ((-.6, -.2, .17), (-.47, -.24, .1), (.6, .2, .12)):
        lathe(brass, x, y, z, [(.055, 0), (.06, .008), (.03, .014), (.03, .02)], 14)
        candle(x, y + .014, z, h)
    tones = ['b5662f', '2f5f8f', 'e8dcc0', '2f7a6c', '8f3b62', 'd9a94e']
    for k in range(6):
        box(tones[k], .5 + .008 * (k % 3), y + .006 + .011 * k, -.12, .29, .01, .29, 0, 'cloth', rot('Y', .1 * ((k * 5) % 4) - .15))



# The machine itself comes in pieces, each about its own pivot: the plate
# turns, the arm swings, the horn trembles and the crank winds down.
def gramchest():
    box('4b2716', 0, .02, 0, .52, .04, .52, .012, 'wood')
    box('7a4526', 0, .115, 0, .45, .15, .45, .012, 'wood')
    box('4b2716', 0, .205, 0, .5, .035, .5, .014, 'wood')
    for s in (-1, 1):
        for q in (-1, 1):
            lathe(brass, s * .22, .04, q * .22, [(.024, 0), (.024, .012), (.015, .024), (.017, .075), (.015, .125), (.024, .138), (.024, .15)], 10)
    panel(brass, star(0, .115, .052, 8, .62), .232, .008)
    ball('8f2a2a', 0, .115, .235, .017, 10, 1, .5, 'gloss')
    for s in (-1, 1):
        tube(brass, [(s * .07, .115, .229), (s * .12, .145, .231), (s * .165, .115, .229), (s * .12, .085, .231), (s * .07, .115, .229)], .004, 5, 5)
    cyl(brass, 0, .228, .01, .012, .02, 10)
    # The rest for the arm and the post behind the plate.
    tube(brass, [(.2, .222, .06), (.2, .262, .06)], .008, 6, 0)
    lathe(brass, 0, .222, -.215, [(.045, 0), (.045, .01), (.03, .02), (.026, .1)], 14)


def gramdisc():
    lathe(['3a2a24', '3a2a24', '15161a', '15161a', '26282e', '15161a', '26282e', '15161a', '8f2a2a', 'b8443a', 'd9b25c', 'd9b25c'], 0, 0, 0, [(.205, -.006), (.205, 0), (.2, .002), (.198, .006), (.172, .0065), (.15, .006), (.12, .0065), (.085, .006), (.062, .007), (.03, .0075), (.012, .009), (0, .016)], 40, 'gloss')
    # Two bright wedges, as light lies on a real record, and a half label.
    for a0 in (0, pi):
        for r0, r1 in ((.07, .115), (.123, .147), (.153, .193)):
            a = np.linspace(a0 - .22, a0 + .22, 7)
            v = [(r0 * cos(q), .0075, r0 * sin(q)) for q in a] + [(r1 * cos(q), .0075, r1 * sin(q)) for q in a]
            add(v, [(k, k + 1, 8 + k, 7 + k) for k in range(6)], '6a6e78', 'gloss')
    a = np.linspace(0, pi, 11)
    add([(0, .0085, 0)] + [(.056 * cos(q), .0085, .056 * sin(q)) for q in a], [(0, k + 1 + 1, k + 1) for k in range(10)], 'efe3c4', 'cloth')
    for k in range(3):
        box('7d1f2b', 0, .0092, .018 + .012 * k, .05 - .012 * k, .0008, .004, 0, 'cloth')


def gramarm():
    # Rests along +z from the post. It turns about y to reach the record.
    tube(brass, [(0, 0, 0), (.0, .012, .06), (.012, .01, .14), (.012, -.012, .2), (0, -.03, .225)], .011, 8, 5)
    cyl(shine, 0, -.034, .235, .025, .015, 16, 'metal', 'z')
    cyl('8f2a2a', 0, -.034, .244, .012, .006, 12, 'gloss', 'z')
    tube(steel, [(0, -.055, .232), (0, -.075, .228)], .003, 5, 0, 'metal')
    ball(brass, 0, 0, 0, .02, 10)


def gramhorn():
    tube(brass, [(0, 0, 0), (0, .1, -.03), (0, .2, -.045), (0, .26, -.02)], .02, 9, 5)
    horn(0, .235, -.025, 1.02, .66)


def gramcrank():
    tube(iron, [(0, 0, 0), (.08, 0, 0), (.095, -.01, 0), (.095, -.09, 0)], .009, 6, 3)
    cyl('4b2716', .12, -.09, 0, .014, .06, 8, 'wood', 'x')


def armchair():
    """A velvet wing chair with buttons, worn where the elbows go."""
    c, w = '7a2430', '9c3a42'
    box(c, 0, .3, .02, .72, .2, .74, .05, 'pile')
    box(w, 0, .45, .06, .56, .14, .62, .06, 'pile')
    back = lambda u, v: ((2 * u - 1) * (.34 + .05 * v), .46 + .72 * v + .04 * sin(pi * u), -.3 - .13 * v + .05 * (2 * abs(u - .5)) ** 2 + .028 * cos(6 * pi * u) * cos(5 * pi * v) * sin(pi * v) ** .5)
    sheet(w, back, 24, 16, 'pile', both=False)
    sheet(c, lambda u, v: (-(2 * u - 1) * (.37 + .05 * v), .3 + .9 * v + .04 * sin(pi * u), -.4 - .13 * v), 6, 6, 'pile', both=False)
    tube(c, [(-.38, .3, -.36), (-.4, .75, -.4), (-.4, 1.16, -.47), (0, 1.23, -.49), (.4, 1.16, -.47), (.4, .75, -.4), (.38, .3, -.36)], .055, 8, 5, 'pile')
    for j in range(3):
        for i in range(3 + j % 2):
            ball(brass, (i - 1 - .5 * (j % 2)) * .2, .64 + j * .17, -.3 - .13 * (.25 + j * .235) + .022, .013, 6)
    for s in (-1, 1):
        box(c, s * .37, .42, .02, .13, .4, .7, .05, 'pile')
        cyl(w, s * .37, .63, .04, .085, .7, 14, 'pile', 'z')
        ball(brass, s * .37, .63, .392, .02, 8, 1, .5)
        tube(w, [(s * .4, 1.1, -.44), (s * .42, 1.02, -.27), (s * .4, .74, -.16)], .05, 7, 5, 'pile')
        for q in (-.28, .32):
            lathe(walnut, s * .29, 0, q, [(.018, 0), (.024, .03), (.035, .16), (.04, .2)], 10, 'wood')
    # A crocheted blanket thrown over one arm.
    tones = ['e8dcc0', '2f7a6c', 'd9a94e', 'b03a3f']
    sheet('ffffff', lambda u, v: (.37 + (.13 * sin(pi * (v - .5))), .73 - .38 * abs(2 * v - 1) ** 1.6 - .01 * sin(9 * u), -.02 + .3 * u + .015 * sin(12 * v)), 8, 16, 'cloth', lambda u, v: tones[int(v * 15.9) % 4])


def recordshelf():
    """Two metres of sleeves, the best ones turned to face the room."""
    W, H, D = 2.1, 1.78, .4
    g = np.random.default_rng(5)
    for y in (.06, .5, .94, 1.38, H):
        box(walnut, 0, y, 0, W, .04, D, .008, 'wood')
    for x in (-W / 2, -W / 6, W / 6, W / 2):
        box('6a3c26', x, H / 2 + .03, 0, .04, H - .06, D, .006, 'wood')
    box('4b2716', 0, H / 2, -D / 2 + .01, W, H - .06, .015, 0, 'wood')
    box(walnut, 0, H + .05, .0, W + .1, .06, D + .06, .02, 'wood')
    tones = ['b5662f', '2f5f8f', 'e8dcc0', '2f7a6c', '8f3b62', 'd9a94e', '1d232b', 'a33a36', '54456f', 'c9d2d0', '3f7a42']
    for row in range(4):
        for col in range(3):
            x0, x1, y = -W / 2 + .03 + col * W / 3, -W / 2 + (col + 1) * W / 3 - .03, .08 + .44 * row
            if (row * 3 + col) % 5 == 2:
                # One sleeve on show, with a sun or a record on it.
                c = tones[(row * 4 + col) % 11]
                m = (x0 + x1) / 2
                t = rot('X', -.14)
                box(c, m, y + .17, .06, .33, .33, .012, .002, 'cloth', t)
                d = 'e8dcc0' if c != 'e8dcc0' else 'a33a36'
                lathe(d, m, y + .17, .068, [(.11, 0), (.11, .004)], 24, 'cloth', t @ rot('X', pi / 2))
                lathe('1d232b', m, y + .17, .073, [(.05, 0), (.05, .003)], 18, 'cloth', t @ rot('X', pi / 2))
                continue
            x = x0
            while x < x1 - .02:
                w = g.uniform(.007, .02)
                if g.random() < .06:
                    x += .05
                    continue
                h = g.uniform(.3, .335)
                box(tones[g.integers(11)], x + w / 2, y + h / 2, .02 + g.uniform(-.02, .02), w * .9, h, .32, 0, 'cloth', rot('Z', g.uniform(-.02, .02)))
                x += w
    # On top: a radio that stopped at some old song, and a small lamp.
    box('8a5530', -.6, H + .2, 0, .46, .26, .22, .03, 'wood')
    box('d9b98a', -.67, H + .21, .112, .25, .17, .008, .004, 'cloth')
    box('ffcf85', -.46, H + .25, .112, .11, .06, .008, .002, 'glow')
    for s in (-1, 1):
        cyl(brass, -.46 + s * .035, H + .14, .118, .018, .02, 12, 'metal', 'z')
    lathe([brass, brass, brass, brass], .62, H + .08, 0, [(.08, 0), (.05, .02), (.015, .05), (.012, .22)], 14)
    lathe(['d9a05a', 'ffd79a', 'ffd79a', 'd9a05a'], .62, H + .26, 0, [(.15, 0), (.13, .06), (.09, .15), (.08, .16)], 18, 'glow')
    for k in range(3):
        lathe(['c9a25a', 'e8dcc0'], .1 + .16 * k, H + .08, .02, [(.05, 0), (.03, .11 + .03 * k)], 10, 'gloss')


def discwall():
    """Records worth framing."""
    for x, y, r, c in ((-.62, .1, .19, 'a33a36'), (0, .22, .24, 'd9b25c'), (.62, .06, .19, '2f7a6c'), (-.31, -.36, .15, '2f5f8f'), (.33, -.38, .15, 'd9a94e')):
        w = 2 * r + .14
        box('2a1610', x, y, .012, w, w, .02, .004, 'wood')
        for s in (-1, 1):
            box(brass, x + s * w / 2, y, .02, .025, w + .025, .035, .006)
            box(brass, x, y + s * w / 2, .02, w, .025, .035, .006)
        gold = c == 'd9b25c'
        a, b = ('d9b25c', 'b98a36') if gold else ('15161a', '2a2c33')
        lathe([a, a, b, a, b, a, c if not gold else '7d1f2b', c if not gold else '7d1f2b', dark], x, y, .024, [(r, 0), (r, .005), (r * .9, .006), (r * .8, .005), (r * .65, .006), (r * .5, .005), (r * .35, .007), (.02, .007), (0, .006)], 32, 'gloss', rot('X', pi / 2))


def roomrug():
    """A small Mashhad carpet: a medallion, corners and two borders."""
    W, D = 2.7, 1.9

    def tone(u, v):
        x, z = (2 * u - 1) * W / 2, (2 * v - 1) * D / 2
        e = min(W / 2 - abs(x), D / 2 - abs(z))
        if e < .05: return 'e8dcc0'
        if e < .13: return '1f3550' if int((x + z + 9) * 16) % 3 else 'd9a94e'
        if e < .19: return 'e0cda0'
        if e < .33: return '7d1f2b' if (int((x + 9) * 9) + int((z + 9) * 9)) % 3 else '2f7a6c'
        if e < .38: return 'e0cda0'
        r = (x / .62) ** 2 + (z / .42) ** 2
        w = .1 * cos(8 * np.arctan2(z / .42, x / .62))
        if r < .1: return 'e0cda0'
        if r < .45 + w: return 'a33a36'
        if r < .62 + w: return 'd9a94e'
        if r < 1.0 + w: return '1f3550'
        q = ((abs(x) - W / 2 + .38) / .5) ** 2 + ((abs(z) - D / 2 + .38) / .36) ** 2
        if q < .8: return '1f3550'
        if q < 1.05: return 'd9a94e'
        return 'c44a42' if (int((x + 9) * 11) + int((z + 9) * 11)) % 5 == 0 else '8f2530'
    sheet('8f2530', lambda u, v: ((2 * u - 1) * W / 2, .012 + .003 * sin(9 * u + 5 * v), -(2 * v - 1) * D / 2), 108, 76, 'pile', tone, both=False)
    for s in (-1, 1):
        for i in range(46):
            z = -D / 2 + D * (i + .5) / 46
            box('e8dcc0', s * (W / 2 + .035), .006, z, .07, .005, .014, 0, 'cloth', rot('Y', .2 * sin(i * 3)))


# --- The laboratory --------------------------------------------------------
def flask(x, y, z, r, c, fill=.5, neck=.12):
    """A round flask, some of it full."""
    k = [(r * sin(a), r - r * cos(a)) for a in np.linspace(.25, 2.7, 9)]
    lathe([c if h < 2 * r * fill else 'b9d4dc' for _, h in k] + ['cfe3e8'] * 3, x, y, z, k + [(r * .28, 2 * r + neck * .5), (r * .28, 2 * r + neck), (r * .36, 2 * r + neck + .01)], 16, 'glass')


def cone(x, y, z, r, h, c, fill=.45):
    prof = [(r, 0), (r, .015), (r - (r - .02) * fill * .85, h * .75 * fill), (.026, h * .75), (.024, h), (.034, h + .008)]
    lathe([c, c, c, 'b9d4dc', 'cfe3e8', 'cfe3e8'], x, y, z, prof, 16, 'glass')


def crystals(x, y, z, r, n, seed=1, c=blue):
    g = np.random.default_rng(seed)
    for _ in range(n):
        a, q = g.uniform(0, tau), r * g.random() ** .5
        s = g.uniform(.018, .045)
        t = rot('Y', g.uniform(0, tau)) @ rot('X', g.uniform(-.8, .8)) @ rot('Z', g.uniform(-.8, .8))
        lathe([c, c, 'b8ecff', 'e6fbff'], x + q * cos(a), y, z + q * sin(a), [(s * .5, 0), (s * .62, s * .5), (s * .4, s * 1.1), (0, s * 1.5)], 5, 'glass' if g.random() < .7 else 'glow', t)


def labbench():
    W, D, H = 3.5, .92, .9
    box(shine, 0, H, 0, W, .045, D, .012, 'metal')
    box(steel, 0, .24, 0, W - .16, .025, D - .16, .005, 'metal')
    for x in (-W / 2 + .07, -.6, .6, W / 2 - .07):
        for z in (-D / 2 + .07, D / 2 - .07):
            cyl(steel, x, H / 2, z, .022, H, 10, 'metal')
    y = H + .023
    # A still of glass: burner, flask, a coil in its jacket, and a slow drip.
    x = -1.1
    lathe(steel, x, y, .02, [(.07, 0), (.07, .012), (.02, .02), (.018, .11), (.024, .112)], 14, 'metal')
    lathe(['2f6fff', '58a8ff', 'c9ecff', 'ffffff'], x, y + .115, .02, [(.018, 0), (.02, .02), (.012, .055), (0, .085)], 10, 'glow')
    ring(steel, x, 0, 0, .001, .001)
    box(iron, x - .24, y + .012, -.12, .22, .024, .3, .006)
    cyl(iron, x - .24, y + .46, -.2, .01, .9, 8)
    for h in (.19, .62):
        tube(iron, [(x - .24, y + h, -.2), (x - .05, y + h, -.06)], .007, 6, 0)
    ring_ = [(x + .085 * cos(a), y + .2, .02 + .085 * sin(a)) for a in np.linspace(0, tau, 21)]
    tube(iron, ring_, .007, 6, 0)
    flask(x, y + .2, .02, .12, 'd8842f', .5, .14)
    tube('cfe3e8', [(x, y + .58, .02), (x + .02, y + .7, .02), (x + .14, y + .72, .0), (x + .3, y + .6, .0)], .016, 9, 5, 'glass')
    tube('cfe3e8', [(x + .26, y + .64, 0), (x + .72, y + .32, 0)], .045, 12, 0, 'glass')
    helix = [(x + .28 + .42 * t + .026 * sin(t * 60) * .55, y + .62 - .29 * t + .026 * sin(t * 60) * .83, .026 * cos(t * 60) * 1.05) for t in np.linspace(0, 1, 110)]
    tube('8fd8ff', helix, .008, 5, 0, 'glow')
    tube('b84a3a', [(x + .32, y + .66, .03), (x + .3, y + .86, .1), (x + .05, y + .9, -.2), (x - .3, y + .3, -.36), (x - .34, y + .02, -.4)], .012, 6, 6, 'gloss')
    tube('b84a3a', [(x + .66, y + .31, -.02), (x + .72, y + .2, -.2), (x + .5, y + .03, -.38), (x + .1, y + .02, -.42)], .012, 6, 6, 'gloss')
    cone(x + .78, y, 0, .085, .24, '7fd4f5', .6)
    # Glass of every shape, and none of it for tea.
    for px, pz, r, h, c, fl in ((.05, .16, .07, .2, 'e8d24a', .5), (.2, -.12, .09, .26, '63c46a', .35), (.42, .14, .06, .17, 'd9584a', .6), (.36, -.24, .07, .2, 'cfe3e8', .1), (1.52, .22, .08, .23, blue, .5)):
        cone(px, y, pz, r, h, c, fl)
    for k in range(5):
        lathe(['9fdcf5' if k % 2 else 'e8a04a', '9fdcf5' if k % 2 else 'e8a04a', 'cfe3e8', 'cfe3e8'], .66 + .055 * k, y + .05, -.2, [(.012, 0), (.014, .02), (.014, .1), (.016, .15)], 8, 'glass')
    for q in (-1, 1):
        box('a9764a', .77, y + .07 + q * .035, -.2, .32, .012, .07, .003, 'wood')
    for s in (-1, 1):
        box('a9764a', .77 + s * .155, y + .06, -.2, .012, .12, .07, .003, 'wood')
    # A balance, a mask, gloves, a coffee-stained page and a green note book.
    box('dfe3e0', .82, y + .03, .18, .24, .06, .26, .012, 'gloss')
    cyl(shine, .82, y + .068, .14, .09, .012, 20, 'metal')
    box('9dff9a', .82, y + .035, .312, .1, .026, .004, 0, 'glow')
    crystals(.82, y + .074, .14, .05, 5, 3)
    box('f3efe2', 1.2, y + .003, .16, .22, .003, .3, 0, 'cloth', rot('Y', .25))
    for k in range(8):
        box('59606b', 1.2, y + .006, .06 + .028 * k, .14 - .04 * (k % 3), .001, .005, 0, 'cloth', rot('Y', .25))
    # Benzene, drawn by hand.
    tube('59606b', [(1.2 + .035 * cos(a), y + .007, .25 + .035 * sin(a)) for a in np.linspace(0, tau, 7)], .002, 4, 0, 'cloth')
    lathe(['e9e4d6', 'e9e4d6', 'e9e4d6', '3a241a'], 1.32, y, -.2, [(.035, 0), (.042, .02), (.042, .1), (.036, .096)], 16, 'gloss')
    ring_ = [(1.362 + .028 * sin(a), y + .055 + .03 * cos(a), -.2) for a in np.linspace(0, pi, 9)]
    tube('e9e4d6', ring_, .006, 6, 0, 'gloss')
    # A bucket of fried chicken. Someone had better things to do than to cook.
    lathe(['e9e4d6', 'c8452f', 'e9e4d6', 'c8452f', 'e9e4d6'], 1.0, y, -.24, [(.075, 0), (.082, .05), (.09, .1), (.097, .15), (.1, .16)], 20, 'gloss')
    for k in range(6):
        ball('b8742f', 1.0 + .05 * cos(k * 1.1), y + .17 + .015 * (k % 2), -.24 + .05 * sin(k * 1.1), .036, 8, .8, 1.2)
    for k, (bx, c) in enumerate(((-1.45, 'e8e6dc'), (-1.2, '3f6fb0'), (-.9, 'e8e6dc'), (.0, 'b9c3c8'), (.3, 'c8582f'), (1.05, 'e8e6dc'), (1.35, '3f6fb0'))):
        lathe([c] * 5 + ['b03a3f', 'b03a3f'], bx, .253, .02, [(.12, 0), (.125, .02), (.125, .3), (.1, .36), (.045, .39), (.045, .43), (.04, .44)], 16, 'gloss')
        box('f3efe2', bx, .42, .147, .13, .13, .004, 0, 'cloth')


def vat():
    """Three hundred litres of stainless steel and one honest gauge."""
    R = .74
    for k in range(4):
        a = pi / 4 + k * pi / 2
        cyl(steel, .56 * cos(a), .25, .56 * sin(a), .045, .5, 10, 'metal')
        cyl(iron, .56 * cos(a), .012, .56 * sin(a), .08, .024, 12)
    lathe([steel, shine, shine, steel, shine, shine, steel, shine, shine, shine, steel, steel], 0, .34, 0, [(.12, 0), (.5, .08), (R, .28), (R + .012, .3), (R, .32), (R, .92), (R + .014, .95), (R, .98), (R, 1.5), (.62, 1.68), (.3, 1.78), (0, 1.8)], 44, 'metal')
    # A manhole with its clamps, a tall pipe and a red wheel.
    cyl(steel, 0, 2.16, .22, .25, .09, 26, 'metal')
    cyl(shine, 0, 2.215, .22, .22, .03, 26, 'metal')
    for k in range(6):
        a = k * tau / 6
        box(iron, .24 * cos(a), 2.2, .22 + .24 * sin(a), .035, .06, .035, .006)
    tube(shine, [(0, 2.1, -.3), (0, 2.42, -.3), (.1, 2.52, -.3), (.6, 2.52, -.3), (.78, 2.4, -.3), (.8, 1.3, -.3), (.8, .4, -.3), (.6, .16, -.2), (.1, .14, 0), (0, .36, 0)], .045, 12, 6, 'metal')
    cyl(iron, .8, 1.35, -.3, .075, .1, 14)
    ring('b8261f', .8, 1.35, -.14, .1, .012, 22, 'gloss')
    for k in range(3):
        a = k * tau / 6
        tube('b8261f', [(.8 - .1 * cos(a), 1.35 - .1 * sin(a), -.14), (.8 + .1 * cos(a), 1.35 + .1 * sin(a), -.14)], .007, 5, 0, 'gloss')
    cyl(steel, .8, 1.35, -.19, .014, .1, 8, 'metal', 'z')
    # Gauge, sight glass, ladder rungs and a warning diamond.
    cyl(steel, 0, 1.52, R + .02, .11, .05, 26, 'metal', 'z')
    cyl('f7f3e4', 0, 1.52, R + .048, .092, .006, 26, 'glow', 'z')
    tube('b8261f', [(0, 1.52, R + .054), (.045, 1.575, R + .054)], .005, 5, 0, 'gloss')
    for k in range(9):
        a = -.6 + k * (pi + 1.2) / 8
        tube(dark, [(.068 * cos(a), 1.52 + .068 * sin(a), R + .053), (.084 * cos(a), 1.52 + .084 * sin(a), R + .053)], .003, 4, 0)
    box(steel, -.3, 1.1, R - .03, .1, .62, .06, .01, 'metal')
    box(blue, -.3, 1.02, R + .003, .035, .4, .012, 0, 'glow')
    box('28343c', -.3, 1.3, R + .003, .035, .16, .012, 0, 'glass')
    panel(yellow, [(.32, .86), (.47, 1.01), (.32, 1.16), (.17, 1.01)], R + .0, .02, 'gloss')
    panel(dark, [(.27, .95), (.37, .95), (.32, 1.04)], R + .005, .004)
    for k in range(5):
        tube(iron, [(-.62 - .03, .5 + .32 * k, .44), (-.62, .5 + .32 * k, .56), (-.42, .5 + .32 * k, .66), (-.38, .5 + .32 * k, .6)], .014, 6, 0)


def crystaltable():
    """Trays of blue rock candy, a hammer, and paper bags with ribbons."""
    W, D, H = 3.3, .92, .88
    box(shine, 0, H, 0, W, .04, D, .01, 'metal')
    for x in (-W / 2 + .07, 0, W / 2 - .07):
        for z in (-D / 2 + .07, D / 2 - .07):
            cyl(steel, x, H / 2, z, .022, H, 10, 'metal')
    y = H + .02
    for k, x in enumerate((-1.1, -.2, .7)):
        w, d = .78, .62
        box(steel, x, y + .006, 0, w, .012, d, .003, 'metal')
        for s in (-1, 1):
            box(shine, x + s * w / 2, y + .025, 0, .012, .05, d, .003, 'metal')
            box(shine, x, y + .025, s * d / 2, w, .05, .012, .003, 'metal')
        g = np.random.default_rng(k)
        v = g.uniform(0, 1, (9, 7))
        if k < 2:
            # A cracked sheet, straight from the tray.
            for i in range(6):
                for j in range(5):
                    if v[i, j] < .12 * k + .05: continue
                    px, pz = x - w / 2 + .07 + .128 * i + .02 * v[j, i], -d / 2 + .07 + .12 * j
                    n = 5
                    pts = [(.075 * cos(a) * (.8 + .3 * v[i, (j + q) % 7]), .07 * sin(a) * (.8 + .3 * v[(i + q) % 9, j])) for q, a in enumerate(np.linspace(0, tau, n + 1)[:-1])]
                    h = .016 + .022 * v[i, j]
                    vv = [(px + a, y + .012, pz - b) for a, b in pts] + [(px + a * .9, y + .012 + h, pz - b * .9) for a, b in pts]
                    ff = [tuple(range(n, 2 * n))] + [(q, (q + 1) % n, n + (q + 1) % n, n + q) for q in range(n)]
                    add(vv, ff, ['3fa8dd'] * n + ['b5ecff' if v[j, i % 7] > .5 else '7fd8fb'] * n, 'glow' if (i + j) % 4 == 0 else 'glass', False)
        else:
            crystals(x, y + .012, 0, .27, 70, 9)
    tube('a9764a', [(-.62, y + .06, .36), (-.35, y + .075, .1)], .014, 7, 0, 'wood')
    box(iron, -.34, y + .075, .09, .13, .045, .045, .008, 'plain', rot('Y', .8))
    for k in range(5):
        x, z = 1.3 + .14 * (k % 2), -.32 + .15 * k
        box('f1e6c8', x, y + .075, z, .11, .15, .08, .01, 'cloth')
        box('8fdcf8', x, y + .06, z + .042, .06, .06, .004, 0, 'glow')
        tube('b03a3f', [(x - .05, y + .16, z), (x - .02, y + .148, z + .02), (x, y + .15, z + .02), (x + .02, y + .148, z + .02), (x + .05, y + .165, z)], .007, 5, 4, 'cloth')
    for k in range(3):
        lathe(['3f6fb0'] * 4 + ['e8e6dc'], -1.2 + .7 * k, 0, 0, [(.19, 0), (.2, .02), (.2, .5), (.19, .52), (.1, .52)], 20, 'gloss')


def labshelf():
    """Steel racking: jugs, masks, boxes, and a barrel nobody asks about."""
    W, H, D = 2.8, 1.96, .55
    for x in (-W / 2, 0, W / 2):
        for z in (-D / 2, D / 2):
            box(steel, x, H / 2, z, .04, H, .04, .004, 'metal')
    for y in (.42, .92, 1.42, H - .03):
        box(steel, 0, y, 0, W, .03, D, .004, 'metal')
    g = np.random.default_rng(12)
    for y, items in ((.435, 6), (.935, 7), (1.435, 6)):
        for k in range(items):
            x = -W / 2 + .24 + k * (W - .42) / (items - 1)
            kind = (k * 7 + int(y * 10)) % 4
            if kind == 0:
                c = ['e8e6dc', '3f6fb0', yellow][k % 3]
                box(c, x, y + .13, 0, .24, .26, .3, .04, 'gloss')
                cyl('b03a3f', x + .05, y + .28, .06, .03, .04, 12, 'gloss')
                tube(c, [(x - .08, y + .26, 0), (x - .06, y + .31, 0), (x, y + .31, 0), (x + .02, y + .26, 0)], .013, 6, 4, 'gloss')
                box('f3efe2', x, y + .13, .152, .14, .11, .003, 0, 'cloth')
            elif kind == 1:
                box('b98a55', x, y + .14, 0, .33, .28, .36, .006, 'cloth')
                box('d8c08a', x, y + .281, 0, .06, .004, .36, 0, 'cloth')
            elif kind == 2:
                for q in (-1, 1):
                    lathe(['7a3f1c'] * 5 + [dark, dark], x + q * .075, y, .04 * q, [(.055, 0), (.058, .02), (.058, .16), (.03, .2), (.024, .22), (.03, .222), (.03, .25)], 12, 'glass')
            else:
                gasmask(x, y + .13, .08)
    # Under the lowest shelf: bundles of notes in a blue barrel, and a spare one.
    for x, full in ((-.9, True), (-.25, False)):
        lathe(['27538a'] * 6, x, 0, .02, [(.2, 0), (.21, .02), (.21, .12), (.2, .14), (.21, .16), (.21, .33)], 22, 'gloss')
        if full:
            for k in range(9):
                t = rot('Y', k * 1.3)
                box('7fa06a', x + .09 * cos(k * 2.4) * (k > 0), .335 + .012 * (k % 3), .02 + .09 * sin(k * 2.4) * (k > 0), .13, .03, .065, .004, 'cloth', t)
                box('f1e6c8', x + .09 * cos(k * 2.4) * (k > 0), .336 + .012 * (k % 3), .02 + .09 * sin(k * 2.4) * (k > 0), .03, .032, .067, .002, 'cloth', t)
        else:
            cyl('1f4270', x, .34, .02, .2, .02, 22, 'gloss')


def gasmask(x, y, z):
    ball('30353b', x, y, z, .1, 14, 1.15, .9, 'plain')
    for s in (-1, 1):
        cyl('30353b', x + s * .045, y + .035, z + .085, .036, .02, 14, 'plain', 'z')
        cyl('9fc3c9', x + s * .045, y + .035, z + .097, .029, .006, 14, 'glass', 'z')
        cyl('d86a9a', x + s * .085, y - .055, z + .07, .042, .045, 14, 'gloss', 'z')
        cyl('4a4f55', x + s * .085, y - .055, z + .095, .032, .008, 14, 'plain', 'z')
    cyl('4a4f55', x, y - .045, z + .1, .03, .03, 12, 'plain', 'z')


def suits():
    """Two yellow suits on a rail, a hat that is not theirs, and two masks."""
    cyl(steel, 0, .35, .12, .014, 1.7, 8, 'metal', 'x')
    for s in (-1, 1):
        tube(steel, [(s * .8, .35, .0), (s * .8, .35, .12)], .012, 6, 0, 'metal')
        x = s * .42
        tube(iron, [(x - .2, .16, .12), (x, .27, .12), (x + .2, .16, .12)], .008, 5, 0)
        tube(iron, [(x, .27, .12), (x, .34, .12), (x + .02, .37, .12)], .005, 5, 0)
        sheet(yellow, lambda u, v: (x + (2 * u - 1) * (.23 + .03 * v - .03 * sin(pi * v)) * (.75 + .25 * min(1, 4 * v)), .2 - .98 * v, .12 + (.085 + .02 * sin(9 * v)) * sin(pi * u) + .01 * sin(u * 20 + v * 5)), 18, 16, 'cloth')
        box('b8921f', x, -.2, .214, .012, .72, .01, .002, 'metal')
        for q in (-1, 1):
            tube(yellow, [(x + q * .2, .1, .12), (x + q * .29, -.18, .14), (x + q * .29, -.52, .15)], .062, 9, 5, 'cloth', taper=.8)
            tube('2f6fa8', [(x + q * .29, -.5, .15), (x + q * .3, -.68, .15)], .046, 8, 3, 'gloss', taper=.75)
            tube(yellow, [(x + q * .1, -.74, .13), (x + q * .115, -1.05, .14), (x + q * .11, -1.36, .13)], .092, 9, 5, 'cloth', taper=.8)
            box('e8e6dc', x + q * .11, -1.42, .17, .11, .09, .25, .03, 'gloss')
        sheet(yellow, lambda u, v: (x + .12 * cos(pi * u) * sin(pi * (.15 + .7 * v)), .2 + .16 * v - .04 * sin(pi * u), .1 + .1 * sin(pi * u) * sin(pi * (.1 + .8 * v))), 10, 8, 'cloth')
    # The black hat hangs alone, as a matter of principle.
    lathe('15151a', 0, .12, .1, [(.17, 0), (.176, .012), (.1, .022), (.1, .1), (.088, .118), (.05, .1), (0, .104)], 26, 'cloth', rot('X', .7))
    lathe('3c3c46', 0, .12, .1, [(.103, .024), (.104, .05), (.1, .052)], 26, 'cloth', rot('X', .7))


def duct():
    """Two metres of silver pipe under the ceiling, with a yellow hose."""
    cyl(shine, 0, 0, 0, .19, 2, 22, 'metal', 'x')
    for k in range(9):
        cyl(steel, -.9 + k * .225, 0, 0, .2, .02, 22, 'metal', 'x')
    for s in (-1, 1):
        tube(iron, [(s * .6, .3, 0), (s * .6, .1, .19), (s * .6, -.2, 0), (s * .6, .1, -.19), (s * .6, .3, 0)], .008, 5, 5)
    box('28343c', 0, -.19, 0, .5, .03, .22, .006)
    for k in range(6):
        box(steel, -.2 + k * .08, -.21, 0, .02, .02, .22, 0, 'metal', rot('Z', .5))


def newsprint():
    """Old papers taped across a shop window, from the inside."""
    g = np.random.default_rng(3)
    for i in range(4):
        for j in range(3):
            x, y = -.87 + i * .58 + g.uniform(-.04, .04), -.5 + j * .5 + g.uniform(-.03, .03)
            t = rot('Z', g.uniform(-.06, .06))
            z = .002 + .003 * ((i + j) % 3)
            c = ['d8cba4', 'cdbf96', 'e0d4b0'][(i * 2 + j) % 3]
            box(c, x, y, z, .64, .56, .002, 0, 'cloth', t)
            for s in (1, -1):
                box('4a443a', x, y + .2, z + s * .002, .46, .05, .001, 0, 'cloth', t)
                for k in range(7):
                    for q in (-1, 1):
                        box('8d846c', x + q * .14, y + .12 - .05 * k, z + s * .002, .22 - .05 * (k % 3 == 2), .018, .001, 0, 'cloth', t)
            if (i + j) % 3 == 0:
                box('6d6656', x - .12, y - .06, z + .003, .24, .2, .001, 0, 'cloth', t)


def pizza():
    """It landed there in one throw."""
    lathe(['c98a3f', 'd9a050', 'c98a3f', 'e8b84a', 'e8b84a', 'e0a83f'], 0, 0, 0, [(.26, 0), (.285, .012), (.26, .032), (.235, .02), (.12, .022), (0, .02)], 30, 'cloth')
    for k in range(11):
        a, r = k * 2.4, .19 * ((k + 1) / 11) ** .5
        cyl('a8322a', r * cos(a), .024, r * sin(a), .03, .008, 12, 'cloth')
    for k in range(9):
        box('3f7a42', .16 * cos(k * 1.7 + 1), .026, .14 * sin(k * 2.9), .03, .004, .012, 0, 'cloth', rot('Y', k))


def camper():
    """A beige motor home from a warmer desert, with a hole or two in its door."""
    L, W = 5.9, 2.1
    body, trim, stripe = 'd8c9a3', 'bfae86', '8a5a34'
    # Sections along the length: x, floor, roof, half width.
    secs = [(-2.95, .62, 2.72, .96), (-2.86, .5, 2.84, 1.03), (-1.5, .46, 2.88, 1.05), (.9, .46, 2.88, 1.05), (1.72, .46, 2.86, 1.05), (2.2, .5, 2.72, 1.02), (2.52, .52, 2.42, .99), (2.72, .52, 1.72, .97), (2.92, .54, 1.34, .92), (2.98, .6, 1.2, .88)]
    rings = 22
    v, tones = [], []
    for x, y0, y1, w in secs:
        for k in range(rings):
            a = tau * (k + .5) / rings
            c, s = cos(a), sin(a)
            r = (abs(c) ** 7 + abs(s) ** 7) ** (-1 / 7)
            v.append((x, (y0 + y1) / 2 + (y1 - y0) / 2 * r * s, w * r * c))
            tones.append(body)
    f = [(i * rings + k, i * rings + (k + 1) % rings, (i + 1) * rings + (k + 1) % rings, (i + 1) * rings + k) for i in range(len(secs) - 1) for k in range(rings)]
    f += [tuple(range(rings - 1, -1, -1)), tuple((len(secs) - 1) * rings + k for k in range(rings))]
    v = np.array(v)
    n0 = np.cross(v[f[3][1]] - v[f[3][0]], v[f[3][2]] - v[f[3][0]])
    mid = v[list(f[3])].mean(0) - (0, 1.6, 0)
    if n0[1] * mid[1] + n0[2] * mid[2] < 0:
        f = [tuple(reversed(q)) for q in f]
    add(v, f, tones, 'gloss', True)
    for s in (-1, 1):
        z = s * 1.052
        # Two brown stripes with a slope, the way every camper had them.
        for y, h, c in ((1.33, .15, stripe), (1.18, .05, 'c8782f')):
            box(c, -1.0, y, z, 3.7, h, .012, 0, 'gloss')
            pts = [(.85, y - h / 2), (1.45, y - h / 2 + .42), (1.45, y + h / 2 + .42), (.85, y + h / 2)]
            if s > 0:
                panel(c, pts, z + .006, .012, 'gloss')
                panel(c, [(1.45, y - h / 2 + .42), (2.12, y - h / 2 + .42), (2.12, y + h / 2 + .42), (1.45, y + h / 2 + .42)], z + .006, .012, 'gloss')
            else:
                box(c, 1.15, y + .21, z, .73, h, .012, 0, 'gloss', rot('Z', .61))
                box(c, 1.78, y + .42, z, .68, h, .012, 0, 'gloss')
        for x, w in ((-2.2, .8), (-.95, .9) if s < 0 else (-1.05, .7), (1.62, .56)):
            y, h = 2.0, .52
            box(galv, x, y, z, w + .08, h + .08, .03, .01, 'metal')
            box('26384a' if x > 1 or s < 0 else 'e8a45a', x, y, z + s * .012, w, h, .02, 0, 'glass' if x > 1 or s < 0 else 'glow')
            box(galv, x, y, z + s * .024, .025, h, .012, 0, 'metal')
            if x < 1:
                for k in range(5):
                    box('b0563a' if k % 2 else 'd8b06a', x - w / 2 + .05 + k * (w - .1) / 4, y + h / 2 - .09, z + s * .018, w / 5, .16, .01, 0, 'cloth')
        for x in (-1.75, 1.85):
            tube(dark, arc(x, .46, s * 1.045, .43, 0, pi, 15), .03, 6, 0)
            for q in ((0,) if x > 0 else (0, 1)):
                cyl('15161a', x, .37, s * (.95 - .22 * q), .37, .22, 24, 'plain', 'z')
                cyl('d9d3c0', x, .37, s * (1.062 - .22 * q), .2, .02, 20, 'gloss', 'z')
                cyl(galv, x, .37, s * (1.075 - .22 * q), .08, .03, 14, 'metal', 'z')
        tube(galv, [(2.3, 1.55, s * 1.0), (2.42, 1.62, s * 1.22), (2.42, 1.95, s * 1.24)], .014, 6, 0, 'metal')
        box(iron, 2.42, 1.8, s * 1.25, .06, .36, .2, .02)
    # The door on the near side, patched where three bullets went in.
    x, z = .28, 1.058
    box(trim, x, 1.46, z, .74, 1.94, .02, .01, 'gloss')
    box(body, x, 1.46, z + .012, .66, 1.86, .02, .01, 'gloss')
    box('26384a', x, 2.02, z + .024, .34, .42, .014, .004, 'glass')
    box(galv, x + .26, 1.42, z + .04, .05, .14, .03, .008, 'metal')
    for px, py in ((.1, 1.62), (.27, 1.78), (.19, 1.32)):
        cyl(shine, px, py, z + .024, .03, .006, 12, 'metal', 'z')
        cyl('0a0b0e', px, py, z + .028, .015, .006, 10, 'plain', 'z')
    box(iron, x, .4, z + .12, .66, .04, .3, .008)
    # Windscreen in two halves, a grille, four round lamps and a bumper.
    for s in (-1, 1):
        quad = [(2.735, 1.68, s * .05), (2.735, 1.68, s * .86), (2.535, 2.36, s * .84), (2.535, 2.36, s * .05)]
        quad = quad if s < 0 else quad[::-1]
        add([(p[0] + .012, p[1] + .004, p[2]) for p in quad], [(0, 1, 2, 3)], '2a3f52', 'glass')
        for a, b in zip(quad, quad[1:] + quad[:1]):
            tube(iron, [(a[0] + .012, a[1], a[2]), (b[0] + .012, b[1], b[2])], .016, 5, 0)
        for q in (.5, .7):
            cyl(galv, 2.97, .92, s * q, .1, .05, 18, 'metal', 'x')
            cyl('e6e2cf', 3.0, .92, s * q, .078, .03, 18, 'gloss', 'x')
        box('d9822b', 2.965, 1.1, s * .72, .04, .06, .16, .01, 'glass')
        tube(iron, [(2.72, 1.7, s * .5), (2.66, 1.98, s * .28)], .008, 5, 0)
        box('9e241f', -2.97, 1.0, s * .8, .03, .24, .14, .01, 'glass')
    box('2a2622', 2.985, .92, 0, .03, .26, .72, .01)
    for k in range(6):
        box(galv, 3.0, .82 + .04 * k, 0, .014, .012, .7, 0, 'metal')
    for sx in (3.05, -3.02):
        box(galv, sx, .52, 0, .09, .16, 2.04, .03, 'metal')
    box('e9e4d6', 3.1, .55, 0, .012, .12, .42, .003, 'gloss')
    # A ladder, a spare wheel, a vent that still smokes, and the snow.
    for s in (-1, 1):
        tube(galv, [(-3.05, .75, .55 + s * .17), (-3.05, 2.9, .55 + s * .17), (-2.8, 3.0, .55 + s * .17)], .014, 6, 0, 'metal')
    for k in range(7):
        tube(galv, [(-3.05, .85 + .3 * k, .38), (-3.05, .85 + .3 * k, .72)], .011, 5, 0, 'metal')
    cyl('15161a', -3.04, 1.45, -.4, .34, .16, 24, 'plain', 'x')
    cyl('d9d3c0', -3.125, 1.45, -.4, .19, .02, 20, 'gloss', 'x')
    box('d9d3c0', -.4, 2.98, -.1, .8, .22, .7, .05, 'gloss')
    cyl(galv, -1.8, 3.0, .3, .09, .3, 14, 'metal')
    lathe(galv, -1.8, 3.16, .3, [(.16, 0), (.05, .07), (0, .08)], 14, 'metal')
    snow(-1.05, 2.86, 0, 3.7, 1.8, .12)
    snow(1.35, 2.85, 0, 1.3, 1.7, .1)
    snow(-.4, 3.08, -.1, .84, .74, .09)
    # A drift against the wheels says it has not moved for years.
    snow(-.2, 0, 1.05, 2.4, .5, .16)
    snow(-.5, 0, -1.05, 4.2, .5, .2)


def jacket():
    """A puffer jacket somebody left lying open on the snow."""
    turn = rot('X', -pi / 2)
    n0 = len(parts)
    quilt = lambda v: abs(sin(pi * v * 6)) ** .6
    for s in (-1, 1):
        # Two front panels, slightly apart, over the lining.
        sheet('ffffff', lambda u, v: (s * (.02 + .03 * v + (.25 + .02 * sin(pi * v)) * u), .34 - .68 * v, .05 + .055 * sin(pi * min(1, u * 1.05)) ** .6 * (.45 + .55 * quilt(v)) - .05 * u ** 4), 12, 48, 'tint', lambda u, v: 'ffffff' if quilt(v) > .35 else 'b4b4b4')
        tube('ffffff', [(s * .2, .28, .05), (s * .36, .12, .05), (s * .43, -.1, .05), (s * .4, -.3, .055)], .075, 10, 6, 'tint', taper=.8, flat=.7)
        for k, (x, y, a) in enumerate(((.27, .22, .8), (.345, .12, .9), (.4, .01, 1.2), (.425, -.1, 1.45), (.42, -.2, 1.65))):
            tube('b4b4b4', [(s * (x - .075 * sin(a)), y - .075 * cos(a), .05), (s * x, y, .105 - .004 * k), (s * (x + .075 * sin(a)), y + .075 * cos(a), .05)], .008, 5, 5, 'tint')
        cyl('2a2d33', s * .398, -.33, .055, .055, .05, 12, 'cloth')
        tube('e9c46a', [(s * .13, .02, .112), (s * .19, -.12, .108)], .007, 5, 0, 'metal')
        tube('d9b25c', [(s * .022, .33, .055), (s * .034, 0, .06), (s * .05, -.33, .055)], .008, 5, 4, 'metal')
    box('8a2f2a', 0, .0, .02, .12, .62, .02, .008, 'cloth')
    # A hood with fur along its edge.
    sheet('ffffff', lambda u, v: ((2 * u - 1) * .17 * sin(pi * (.2 + .6 * v)), .3 + .27 * v, .03 + .12 * sin(pi * u) * sin(pi * (.1 + .8 * v))), 14, 10, 'tint')
    g = np.random.default_rng(4)
    for k in range(34):
        a = pi * k / 33
        ball(['e8dcc0', 'cdbb95', 'f4ecd8'][k % 3], .17 * cos(a), .31 + .05 * sin(a) + g.uniform(-.01, .01), .1 + .05 * sin(a), g.uniform(.02, .032), 6, kind='pile')
    for i in range(n0, len(parts)):
        v, *rest = parts[i]
        parts[i] = (v @ np.array(turn).T, *rest)


places = (jacket, gramotable, gramchest, gramdisc, gramarm, gramhorn, gramcrank, armchair, recordshelf, discwall, roomrug, labbench, vat, crystaltable, labshelf, suits, duct, newsprint, pizza, camper)
hung = ('discwall', 'suits')
forge('hideouts.glb', {f.__name__: f for f in places}, cloth=dict(jacket=('gloss', None)), walled=lambda name: name in hung, samples=32, reach=.3)
