"""The shared bench of the Blender scripts that build the town's newer pieces.

Everything is modelled in the game's own frame: x right, y up, z out of the wall,
in metres. forge(...) bakes the contact shade of each piece into its colours and
writes one GLB. The names of the materials match src/story/relief.ts.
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
scene = bpy.context.scene

iron, brass, copper, stone, white, dark = '1d232b', 'c08a3e', 'b0643a', 'cdb998', 'efe9dc', '1b1f26'
wood, walnut, galv, clay, leaf, red = '8a5530', '5a321f', '98a4ac', 'a8593a', '3f7a42', 'a33a36'
turquoise, cream, glass = '2f8f95', 'e8dcc0', '20344a'
PLAIN = ('paint', 'cloth', 'metal', 'stone', 'gloss', 'snow', 'pile', 'glass')
KINDS = (*PLAIN, 'wood', 'glow', *('tint-' + k for k in PLAIN))
STUFF = {iron: 'metal', brass: 'metal', copper: 'metal', galv: 'metal', stone: 'stone', clay: 'stone', white: 'gloss', turquoise: 'gloss', glass: 'glass'}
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


def arc(cx, cy, z, r, a0, a1, n=12, ry=None):
    """Points along a circle, for tubes and rims."""
    return [(cx + r * cos(a), cy + (ry or r) * sin(a), z) for a in np.linspace(a0, a1, n)]


def panel(c, points, z, depth=.02, kind='plain', smooth=False):
    """A flat shape cut from a board. Points run anticlockwise, seen from outside."""
    n = len(points)
    v = [(x, y, z) for x, y in points] + [(x, y, z - depth) for x, y in points]
    f = [tuple(range(n))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
    add(v, f, c, kind, smooth)


def ring(c, x, y, z, r, thick=.02, n=24, kind='plain', a0=0., a1=tau):
    tube(c, arc(x, y, z, r, a0, a1, n + 1), thick, 6, 0, kind)


def star(x, y, r, n=8, k=.55, a0=0.):
    """The outline of a star of the girih patterns."""
    return [(x + (r if i % 2 == 0 else r * k) * cos(a0 + pi * i / n), y + (r if i % 2 == 0 else r * k) * sin(a0 + pi * i / n)) for i in range(2 * n)]


# Letters from the game's own font are cut on the page, not here: signs stay
# legible that way. A sun, a flame or a star is modelled.


def forge(file, pieces, cloth={}, walled=lambda name: True, samples=48, reach=.22):
    """Bake and export. Pieces are functions by name."""
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    world = bpy.data.worlds.new('sky')
    scene.world = world
    mats = {}
    for k in KINDS:
        mats[k] = bpy.data.materials.new(k)
        mats[k].use_nodes = True
        mats[k].use_backface_culling = True
    bpy.ops.mesh.primitive_plane_add(size=9)
    wall = bpy.context.object
    wall.name = 'wall'
    wall.rotation_euler = (pi / 2, 0, 0)
    scene.cycles.samples = samples
    world.light_settings.distance = reach
    keep = []
    total = 0
    for name, piece in pieces.items():
        if only and name not in only:
            continue
        parts.clear()
        piece()
        verts, faces, tones, kinds, smooth, least = [], [], [], [], [], []
        dyed, rest = cloth.get(name, (None, None))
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
        wall.hide_render = not walled(name)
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
    bpy.ops.export_scene.gltf(filepath=str(target / file), export_format='GLB', export_yup=True, export_apply=True, export_texcoords=False, export_normals=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_materials='EXPORT', export_animations=False, export_skins=False, export_morph=False, use_selection=True)
    print('Written', target / file, total, 'triangles')
