"""Four furnished rooms, path traced for the windows of the closed houses.

Run from anywhere with Blender 5.3 or its Python module:
    python tools/rooms.py [folder] [room ...]
The folder must hold houses.glb from tools/houses.py and PNG copies of the
surfaces loom-rug, wallpaper, parquet, tile and walnut.
A camera at twice the depth of the room sees exactly its open front, so the
shader in src/story/panes.ts can walk a ray through the picture.
"""
import sys
from math import pi, atan
from pathlib import Path
import bpy
import numpy as np

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
folder = Path(args[0])
only = args[1:]
W, H, D = 3.6, 2.7, 3.4


def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [*(v / 12.92 if v < .04045 else ((v + .055) / 1.055) ** 2.4 for v in c), 1]


def material(name, colour='ffffff', rough=.6, metal=0., image=None, scale=1., glow=0., vertex=False, tint=None):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    t = m.node_tree
    p = t.nodes['Principled BSDF']
    p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal
    p.inputs['Base Color'].default_value = lin(colour)
    out = None
    if image:
        n = t.nodes.new('ShaderNodeTexImage')
        n.image = bpy.data.images.load(str(folder / f'{image}.png'), check_existing=True)
        q = t.nodes.new('ShaderNodeTexCoord')
        s = t.nodes.new('ShaderNodeMapping')
        s.inputs['Scale'].default_value = (scale, scale, scale)
        t.links.new(q.outputs['UV'], s.inputs['Vector'])
        t.links.new(s.outputs[0], n.inputs[0])
        out = n.outputs[0]
    if vertex:
        n = t.nodes.new('ShaderNodeVertexColor')
        out = n.outputs[0]
    if tint:
        x = t.nodes.new('ShaderNodeMix')
        x.data_type = 'RGBA'
        x.blend_type = 'MULTIPLY'
        x.inputs[0].default_value = 1
        x.inputs[7].default_value = lin(tint)
        t.links.new(out, x.inputs[6])
        out = x.outputs[2]
    if out:
        t.links.new(out, p.inputs['Base Color'])
    if glow:
        p.inputs['Emission Strength'].default_value = glow
        if out:
            t.links.new(out, p.inputs['Emission Color'])
        else:
            p.inputs['Emission Color'].default_value = lin(colour)
    return m


def quad(mat, pts, uv=(1, 1)):
    me = bpy.data.meshes.new('quad')
    me.from_pydata(pts, [], [(0, 1, 2, 3)])
    l = me.uv_layers.new()
    for i, q in enumerate(((0, 0), (uv[0], 0), uv, (0, uv[1]))):
        l.data[i].uv = q
    me.materials.append(mat)
    o = bpy.data.objects.new('quad', me)
    scene.collection.objects.link(o)
    return o


def box(mat, x, y, z, w, d, h, bevel=.012, turn=0.):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z))
    o = bpy.context.object
    o.scale = (w, d, h)
    o.rotation_euler.z = turn
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        b = o.modifiers.new('b', 'BEVEL')
        b.width = min(bevel, .3 * min(w, d, h))
        b.segments = 3
        for f in o.data.polygons:
            f.use_smooth = True
    o.data.materials.append(mat)
    return o


def cushion(mat, x, y, z, w, d, h, turn=0.):
    o = box(mat, x, y, z, w, d, h, 0, turn)
    o.modifiers.new('s', 'SUBSURF').render_levels = 3
    for f in o.data.polygons:
        f.use_smooth = True
    for e in ('crease_edge',):
        a = o.data.attributes.new(e, 'FLOAT', 'EDGE')
        a.data.foreach_set('value', [.62] * len(o.data.edges))
    return o


def kit(name, x, y, z, turn=0., k=1., tint='ffffff'):
    """A piece from the houses of the town. Its front looks at the window."""
    src = pieces[name]
    o = src.copy()
    o.data = src.data.copy()
    scene.collection.objects.link(o)
    o.rotation_mode = 'XYZ'
    o.location, o.rotation_euler, o.scale = (x, y, z), (0, 0, turn), (k, k, k)
    o.hide_render = False
    for i, m in enumerate(o.data.materials):
        n = m.name.split('.')[0]
        kind = n.replace('tint-', '')
        key = f'{n}|{tint}'
        if key not in made:
            made[key] = material(key, rough=dict(metal=.3, gloss=.22, glass=.08, wood=.4).get(kind, .75), metal=.85 if kind == 'metal' else 0., vertex=True, tint=tint if n.startswith('tint-') else None, glow=7. if kind == 'glow' else 0.)
        o.data.materials[i] = made[key]
    return o


def shell(paper, floor, tone=None, floor_scale=2.):
    wall = material('wall', image=paper, rough=.85, tint=tone) if paper else material('wall', tone, .85)
    skirt = material('skirt', 'efe6d6', .45)
    a, b = -W / 2, W / 2
    n = 1.6
    quad(wall, [(a, D, 0), (b, D, 0), (b, D, H), (a, D, H)], (W / n, H / n))
    quad(wall, [(a, 0, 0), (a, D, 0), (a, D, H), (a, 0, H)], (D / n, H / n))
    quad(wall, [(b, D, 0), (b, 0, 0), (b, 0, H), (b, D, H)], (D / n, H / n))
    quad(material('floor', image=floor, rough=.35), [(a, 0, 0), (b, 0, 0), (b, D, 0), (a, D, 0)], (W / floor_scale, D / floor_scale))
    quad(material('ceiling', 'f3ead9', .9), [(a, D, H), (b, D, H), (b, 0, H), (a, 0, H)])
    box(skirt, 0, D - .012, .06, W, .03, .12)
    box(skirt, 0, D - .03, H - .05, W, .07, .1)
    for s in (-1, 1):
        box(skirt, s * (W / 2 - .012), D / 2 - .2, .06, .03, D + .4, .12)
        box(skirt, s * (W / 2 - .03), D / 2 - .2, H - .05, .07, D + .4, .1)


def rug(x, y, w, d, turn=0.):
    o = quad(material('rug', image='loom-rug', rough=.95), [(-w / 2, -d / 2, .012), (w / 2, -d / 2, .012), (w / 2, d / 2, .012), (-w / 2, d / 2, .012)])
    o.location = (x, y, 0)
    o.rotation_euler.z = turn


def light(x, y, z, power, colour='ffcf96', size=.12):
    l = bpy.data.lights.new('l', 'POINT')
    l.energy, l.color, l.shadow_soft_size = power, lin(colour)[:3], size
    o = bpy.data.objects.new('l', l)
    o.location = (x, y, z)
    scene.collection.objects.link(o)


def picture(x, z, w, h, colours, y=None):
    box(material('frame', 'b98a3c', .35, .6), x, D - .02, z, w + .1, .04, h + .1)
    box(material('mat', 'f0e8d6', .8), x, D - .036, z, w, .02, h, 0)
    for i, c in enumerate(colours):
        box(material('art', c, .8), x, D - .047, z - h * .3 + i * h * .6 / len(colours), w * .74, .004, h * .6 / len(colours) - .004, 0)


def shelf(x, z, w, n, seed=1, side=0):
    """A shelf full of books and one plant."""
    g = np.random.default_rng(seed)
    wood = material('shelf', image='walnut', rough=.45)
    box(wood, x, D - .14, z, w, .26, .035)
    p = x - w / 2 + .05
    while p < x + w / 2 - .06:
        t, h = g.uniform(.022, .05), g.uniform(.17, .26)
        c = ['9b3a34', '2f6b62', 'c99a3f', '35557f', '6d4a7a', 'd8cbb0', '3a2f2a'][g.integers(7)]
        if g.random() < .1:
            p += .1
        box(material('book', c, .7), p, D - .13, z + .018 + h / 2, t, .17, h, .004, 0)
        p += t + .004


def living():
    shell('wallpaper', 'parquet')
    rug(0, 1.75, 2.9, 2.0)
    red, gold = material('sofa', '7d2430', .8), material('gold', 'c79a44', .6)
    box(red, -.25, 2.86, .27, 1.9, .82, .34, .05)
    cushion(red, -.25, 3.12, .72, 1.9, .3, .72)
    for s in (-1, 1):
        cushion(red, -.25 + s * .98, 2.84, .45, .26, .86, .66)
        cushion(red, -.25 + s * .46, 2.74, .52, .86, .72, .24)
        cushion([gold, material('teal', '2f6b72', .8)][s > 0], -.25 + s * .6, 2.88, .78, .4, .18, .38, s * .2)
    wood = material('wood', image='walnut', rough=.35)
    box(wood, 0, 1.75, .4, 1.1, .6, .05)
    for i in (-1, 1):
        for j in (-1, 1):
            box(wood, i * .48, 1.75 + j * .24, .2, .05, .05, .38)
    kit('fruit', -.2, 1.75, .43)
    kit('glasses', .25, 1.72, .43)
    kit('tv', 1.35, 2.75, .62, -.75)
    box(wood, 1.4, 2.82, .3, .62, .5, .6)
    kit('plant', -1.5, 3.05, .0, k=1.35)
    picture(-.7, 1.72, .6, .42, ['2f5f8f', '6f9fc0', 'e8c98a'])
    picture(.05, 1.8, .36, .5, ['3f6b45', '7fa06a', 'd9d2b0'])
    kit('pendulum', .75, D - .03, 1.72)
    kit('chandelier', 0, 1.6, H - .02, k=.9)
    kit('coats', -W / 2 + .02, 1.2, 1.6, pi / 2, .9, 'a8602f')
    light(0, 1.6, 1.95, 75)
    light(1.2, 2.3, .95, 5, '9fc4ff')


def kitchen():
    shell(None, 'tile', 'cfe0d8', .9)
    tile = material('splash', image='tile', rough=.25)
    quad(tile, [(-W / 2, D - .006, .88), (W / 2, D - .006, .88), (W / 2, D - .006, 1.5), (-W / 2, D - .006, 1.5)], (4, .7))
    green, top, knob = material('door', '4f8a78', .4), material('top', 'e8e2d4', .25), material('knob', 'c79a44', .3, .8)
    for i in range(5):
        x = -1.5 + i * .6
        if i == 3:
            continue
        box(green, x, D - .28, .43, .57, .54, .82, .01)
        box(green, x, D - .555, .43, .46, .02, .7, .01)
        box(knob, x + .19, D - .58, .6, .02, .03, .1)
        box(green, x, D - .17, 1.88, .57, .32, .68, .01)
        box(green, x, D - .335, 1.88, .46, .02, .56, .01)
        box(knob, x + .19, D - .36, 1.7, .02, .03, .1)
    box(top, -.6, D - .29, .87, 2.4, .6, .05)
    stove = material('stove', 'f2f0ea', .25)
    box(stove, .3, D - .29, .44, .58, .58, .88)
    box(material('oven', '191a1e', .12), .3, D - .585, .42, .42, .02, .36)
    for i in (-1, 1):
        for j in (-1, 1):
            bpy.ops.mesh.primitive_torus_add(major_radius=.075, minor_radius=.012, location=(.3 + i * .13, D - .29 + j * .13, .9))
            bpy.context.object.data.materials.append(material('iron', '1d232b', .5, .8))
    kit('samovar', .3, D - .3, .9, k=.95)
    fridge = material('fridge', 'dfe7e6', .22)
    box(fridge, 1.42, D - .35, .92, .68, .66, 1.84, .05)
    box(knob, 1.15, D - .7, 1.15, .03, .04, .4)
    wood = material('wood', image='walnut', rough=.4)
    box(wood, -.35, 1.5, .72, 1.3, .8, .05)
    cloth = material('cloth', 'c8484a', .9)
    box(cloth, -.35, 1.5, .748, 1.36, .5, .01, 0)
    for i in (-1, 1):
        for j in (-1, 1):
            box(wood, -.35 + i * .58, 1.5 + j * .33, .35, .06, .06, .7)
    for x, y, t in ((-1.25, 1.45, .4), (.6, 1.6, -.3)):
        box(wood, x, y, .44, .42, .42, .04, .01, t)
        for i in (-1, 1):
            for j in (-1, 1):
                box(wood, x + i * .17, y + j * .17, .21, .04, .04, .42, .005, t)
        box(wood, x + (-.19 if x < 0 else .19), y, .72, .04, .4, .5, .01, t)
    kit('fruit', -.35, 1.5, .76)
    kit('bread', -.8, D - .3, .9)
    kit('plates', -.3, D - .02, 1.25, k=.8)
    kit('plant', -1.45, D - .3, .9, k=.45)
    bpy.ops.mesh.primitive_cone_add(radius1=.24, radius2=.05, depth=.2, location=(-.35, 1.5, 1.95))
    bpy.context.object.data.materials.append(material('shade', 'c8583a', .4))
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.06, location=(-.35, 1.5, 1.86))
    bpy.context.object.data.materials.append(material('bulb', 'ffd9a0', glow=30))
    light(-.35, 1.5, 1.78, 52)
    light(.6, 2.2, 2.4, 26, 'ffe8c8', .3)


def study():
    shell('wallpaper', 'parquet', 'e8b8a0')
    rug(.2, 1.7, 2.2, 1.5, .12)
    for i, z in enumerate((.35, .78, 1.2, 1.62, 2.04)):
        shelf(-.75, z, 1.9, 0, 4 + i)
    wood = material('case', image='walnut', rough=.4)
    for x in (-1.72, .22):
        box(wood, x, D - .14, 1.2, .04, .28, 2.3)
    box(wood, -.75, D - .14, 2.36, 1.98, .3, .05)
    # A bed with a heavy quilt along the right wall.
    box(wood, 1.25, 2.3, .22, .98, 2.0, .3)
    box(wood, 1.25, D - .05, .6, .98, .06, .9)
    quilt, sheet_ = material('quilt', '8f3b46', .9), material('sheet', 'f0ebe0', .85)
    cushion(quilt, 1.25, 2.05, .48, 1.06, 1.6, .3)
    cushion(sheet_, 1.25, 3.02, .55, .8, .42, .2)
    for i in range(5):
        cushion(material('stripe', ['c99a44', '2f6b72'][i % 2], .9), 1.25, 1.45 + i * .26, .52, 1.075, .07, .27)
    box(wood, -1.35, 1.25, .73, .7, 1.2, .05)
    box(wood, -1.35, .75, .35, .6, .05, .7)
    box(wood, -1.35, 1.75, .35, .6, .05, .7)
    kit('lamp', -1.5, 1.55, .755, pi / 2, 1.15)
    kit('books', -1.35, 1.05, .76, .3)
    kit('typewriter', -1.25, 1.3, .755, pi / 2)
    kit('globe', -.75, D - .15, 2.39, k=.8)
    kit('chandelier', .1, 1.5, H - .02, k=.7)
    picture(1.2, 1.75, .7, .5, ['8a4b35', 'd08a4a', 'f0d8a0'])
    light(.1, 1.5, 2.0, 46)
    light(-1.3, 1.5, 1.15, 12, 'ffd08a', .05)


def guest():
    shell(None, 'parquet', 'd9b48c')
    rug(0, 1.7, 3.2, 2.7)
    plaster, dark = material('niche', 'e9d2b0', .9), material('deep', 'b98a5c', .9)
    # Three arched niches with treasures, as grandmothers keep them.
    for i, x in enumerate((-1.1, 0, 1.1)):
        box(plaster, x, D - .02, 1.62, .86, .05, 1.1, .02)
        box(dark, x, D - .05, 1.55, .66, .02, .84, 0)
        bpy.ops.mesh.primitive_cylinder_add(radius=.33, depth=.024, location=(x, D - .052, 1.97), rotation=(pi / 2, 0, 0), vertices=48)
        bpy.context.object.data.materials.append(dark)
        box(plaster, x, D - .1, 1.12, .8, .2, .05)
    kit('gramophone', -1.1, D - .14, 1.15, k=.8)
    kit('samovar', 0, D - .14, 1.15, k=1.05)
    kit('plates', 1.1, D - .06, 1.5, k=.62)
    kit('pendulum', .55, D - .03, 1.75, k=.62)
    for i, x in enumerate((-1.2, -.4, .4, 1.2)):
        kit('poshti', x, D - .06, .03, 0, 1.05, ['b03a3f', '2f5f8f'][i % 2])
    for i, y in enumerate((1.3, 2.2)):
        kit('poshti', -W / 2 + .06, y, .03, pi / 2, 1.05, ['2f7a6c', 'b03a3f'][i % 2])
    # The korsi: a low table under a quilt, with everybody's tea on it.
    quilt = material('korsi', 'c4453f', .95)
    cushion(quilt, .35, 1.6, .26, 1.7, 1.4, .56)
    wood = material('tray', image='walnut', rough=.35)
    box(wood, .35, 1.6, .56, .92, .72, .04)
    kit('glasses', .2, 1.55, .58)
    kit('fruit', .55, 1.68, .58)
    kit('hookah', 1.35, 2.35, .03)
    kit('bedding', -1.42, .75, .03, pi / 2, 1., '8f3b62')
    kit('chandelier', 0, 1.6, H - .02, k=.8)
    light(0, 1.6, 2.0, 62, 'ffc27e')
    light(-.6, 2.7, .6, 6, 'ff9a50')


rooms = dict(living=living, kitchen=kitchen, study=study, guest=guest)
for name, build in rooms.items():
    if only and name not in only:
        continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    bpy.ops.import_scene.gltf(filepath=str(folder / 'houses.glb'))
    pieces = {o.name: o for o in bpy.data.objects if o.type == 'MESH'}
    for o in pieces.values():
        o.hide_render = True
    made = {}
    build()
    c = bpy.data.objects.new('c', bpy.data.cameras.new('c'))
    c.location, c.rotation_euler = (0, -2 * D, H / 2), (pi / 2, 0, 0)
    c.data.sensor_fit = 'HORIZONTAL'
    c.data.angle = 2 * atan(W / 2 / (2 * D))
    c.data.clip_start = 2 * D - .001
    scene.collection.objects.link(c)
    scene.camera = c
    scene.world = bpy.data.worlds.new('w')
    scene.world.use_nodes = True
    scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.02, .035, .07, 1)
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = 72
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 6
    scene.render.resolution_x, scene.render.resolution_y = 1024, 768
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
    scene.view_settings.exposure = .2
    scene.render.filepath = str(folder / f'room-{name}.png')
    try:
        bpy.ops.render.render(write_still=True)
    except RuntimeError as e:
        print(e)
        scene.cycles.use_denoising = False
        scene.cycles.samples = 200
        bpy.ops.render.render(write_still=True)
    print('Rendered', name, flush=True)
