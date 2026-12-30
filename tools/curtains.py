"""What hangs and stands behind the windows of the closed houses.

    python tools/curtains.py [folder] [name ...]
The folder must hold houses.glb from tools/houses.py. Each picture is one
window wide and high, with light from the room behind and a clear background.
"""
import sys
from math import pi, sin, cos, exp
from pathlib import Path
import bpy
import numpy as np

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
folder, only = Path(args[0]), args[1:]
W, H = 1.1, 1.35


def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [*(v / 12.92 if v < .04045 else ((v + .055) / 1.055) ** 2.4 for v in c), 1]


def cloth(colour, sheer=.0, weave=0.):
    m = bpy.data.materials.new('cloth')
    m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    out = t.nodes.new('ShaderNodeOutputMaterial')
    d, l, a, b, e = (t.nodes.new('ShaderNode' + k) for k in ('BsdfDiffuse', 'BsdfTranslucent', 'MixShader', 'MixShader', 'BsdfTransparent'))
    for n in (d, l):
        n.inputs[0].default_value = lin(colour)
    a.inputs[0].default_value = .6
    t.links.new(d.outputs[0], a.inputs[1])
    t.links.new(l.outputs[0], a.inputs[2])
    b.inputs[0].default_value = sheer
    if weave:
        # Lace: rows of small flowers left open in the thread.
        q = t.nodes.new('ShaderNodeTexCoord')
        v = t.nodes.new('ShaderNodeTexVoronoi')
        v.inputs['Scale'].default_value = weave
        v.inputs['Randomness'].default_value = .25
        r = t.nodes.new('ShaderNodeMapRange')
        r.inputs[1].default_value, r.inputs[2].default_value = .12, .5
        r.inputs[3].default_value, r.inputs[4].default_value = .02, .75
        t.links.new(q.outputs['UV'], v.inputs[0])
        t.links.new(v.outputs[0], r.inputs[0])
        t.links.new(r.outputs[0], b.inputs[0])
    t.links.new(a.outputs[0], b.inputs[1])
    t.links.new(e.outputs[0], b.inputs[2])
    t.links.new(b.outputs[0], out.inputs[0])
    return m


def paint(colour, rough=.5, vertex=False):
    m = bpy.data.materials.new('paint')
    m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = lin(colour)
    p.inputs['Roughness'].default_value = rough
    if vertex:
        n = m.node_tree.nodes.new('ShaderNodeVertexColor')
        m.node_tree.links.new(n.outputs[0], p.inputs['Base Color'])
    return m


def sheet(mat, fn, nu=160, nv=70):
    v, uv = [], []
    for j in range(nv + 1):
        for i in range(nu + 1):
            v.append(fn(i / nu, j / nv))
            uv.append((i / nu, j / nv))
    f = [(j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i) for j in range(nv) for i in range(nu)]
    me = bpy.data.meshes.new('cloth')
    me.from_pydata(v, [], f)
    l = me.uv_layers.new()
    for p in me.polygons:
        p.use_smooth = True
        for k in p.loop_indices:
            l.data[k].uv = uv[me.loops[k].vertex_index]
    me.materials.append(mat)
    o = bpy.data.objects.new('cloth', me)
    scene.collection.objects.link(o)


def blob(mat, x, y, z, rx, ry, rz, turn=0.):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=32, ring_count=20, location=(x, y, z), rotation=(0, turn, 0))
    o = bpy.context.object
    o.scale = (rx, ry, rz)
    for p in o.data.polygons:
        p.use_smooth = True
    o.data.materials.append(mat)
    return o


def rod(z=H - .05):
    bpy.ops.mesh.primitive_cylinder_add(radius=.013, depth=W * 1.2, location=(0, .02, z), rotation=(0, pi / 2, 0))
    bpy.context.object.data.materials.append(paint('c79a44', .3))


def kit(name, x, y, z, k=1., turn=0.):
    src = pieces[name]
    o = src.copy()
    o.data = src.data.copy()
    scene.collection.objects.link(o)
    o.hide_render = False
    o.rotation_mode = 'XYZ'
    o.location, o.rotation_euler, o.scale = (x, y, z), (0, 0, turn), (k, k, k)
    for i in range(len(o.data.materials)):
        o.data.materials[i] = paint('ffffff', .5, True)


def drape(mat, tie=.5, reach=.5, folds=9, bottom=0.):
    """Two halves held back by a cord at the height `tie`."""
    for s in (-1, 1):
        def fn(u, v):
            z = H - .04 - v * (H - .04 - bottom)
            pull = exp(-((z - tie) / .26) ** 2) if tie else 0
            wide = reach * (1 - .55 * pull) * (1 + .1 * v)
            a = u * folds * 2 * pi
            return (s * (W / 2 + .06 - wide * u), -.02 + (.03 - .012 * pull) * cos(a) + .008 * sin(3.1 * a + 9 * v), z + .01 * sin(a) * (v > .97))
        sheet(mat, fn)
        if tie:
            bpy.ops.mesh.primitive_torus_add(major_radius=.1, minor_radius=.013, location=(s * (W / 2 - .04), -.02, tie), rotation=(.2, .15 * s, 0))
            o = bpy.context.object
            o.scale = (1.15, .55, 1)
            o.data.materials.append(paint('d8a441', .4))


def tied():
    rod()
    drape(cloth('fff4e6'), .55, .52)
    sheet(cloth('fff4e6'), lambda u, v: (W * 1.15 * (u - .5), -.07 + .022 * cos(u * 26 * pi), H - v * (.17 + .06 * abs(sin(u * 4 * pi)))), 260, 14)
    kit('plant', .02, .0, .0, .34)


def lace():
    rod()
    rod(.74)
    # A half curtain of lace on a brass rod, and a frill above.
    sheet(cloth('ffffff', weave=26), lambda u, v: (W * 1.1 * (u - .5), -.03 + .022 * cos(u * 30 * pi) + .006 * sin(u * 71), .73 - .7 * v), 300, 50)
    sheet(cloth('ffffff', weave=20), lambda u, v: (W * 1.1 * (u - .5), -.03 + .022 * cos(u * 24 * pi), H - .04 - v * (.26 + .035 * abs(sin(u * 8 * pi)))), 300, 20)


def straight():
    rod()
    drape(cloth('fff6ea', .06), 0, .4, 8)
    kit('pots', .1, .06, .0, .55)


def cat():
    slat = paint('f2e6cf', .6)
    for i in range(11):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(0, -.01, H - .05 - i * .048), rotation=(.75, 0, 0))
        o = bpy.context.object
        o.scale = (W * 1.02, .046, .004)
        o.data.materials.append(slat)
    for s in (-1, 1):
        bpy.ops.mesh.primitive_cylinder_add(radius=.003, depth=.56, location=(s * .33, -.03, H - .3))
        bpy.context.object.data.materials.append(slat)
    # Somebody waits for somebody.
    fur, pale, eye, nose = paint('d9812f', .9), paint('f6e7d2', .9), paint('1a1208', .1), paint('c8605a', .5)
    x = -.12
    blob(fur, x, .02, .15, .125, .1, .17)
    blob(pale, x, -.055, .15, .065, .05, .11)
    blob(fur, x, -.02, .36, .098, .085, .085)
    blob(pale, x, -.09, .335, .042, .03, .03)
    blob(nose, x, -.12, .35, .01, .008, .008)
    for s in (-1, 1):
        bpy.ops.mesh.primitive_cone_add(radius1=.038, radius2=.002, depth=.075, location=(x + s * .058, -.02, .45), rotation=(0, s * .28, 0), vertices=20)
        bpy.context.object.data.materials.append(fur)
        blob(eye, x + s * .037, -.097, .375, .013, .01, .016)
        blob(pale, x + s * .045, -.08, .03, .035, .05, .03)
    p = [(x + .1 + .2 * sin(t * 1.9), -.03 + .03 * sin(3 * t), .03 + .05 * t * t) for t in np.linspace(0, 1.2, 24)]
    for i, q in enumerate(p):
        blob(pale if i > 19 else fur, *q, .024, .024, .024)
    kit('pots', .36, .05, .0, .42)


for name, build in dict(tied=tied, lace=lace, straight=straight, cat=cat).items():
    if only and name not in only:
        continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    bpy.ops.import_scene.gltf(filepath=str(folder / 'houses.glb'))
    pieces = {o.name: o for o in bpy.data.objects if o.type == 'MESH'}
    for o in pieces.values():
        o.hide_render = True
    build()
    c = bpy.data.objects.new('c', bpy.data.cameras.new('c'))
    c.location, c.rotation_euler = (0, -4, H / 2), (pi / 2, 0, 0)
    c.data.type = 'ORTHO'
    c.data.sensor_fit = 'VERTICAL'
    c.data.ortho_scale = H
    scene.collection.objects.link(c)
    scene.camera = c

    def lamp(x, y, z, power, colour, size):
        l = bpy.data.lights.new('l', 'AREA')
        l.energy, l.color, l.size = power, lin(colour)[:3], size
        o = bpy.data.objects.new('l', l)
        o.location = (x, y, z)
        d = np.array((0, 0, .7)) - (x, y, z)
        from mathutils import Vector
        o.rotation_euler = Vector(d).to_track_quat('-Z', 'Y').to_euler()
        o.visible_camera = False
        scene.collection.objects.link(o)
    lamp(.3, 1.7, 1.6, 62, 'ffd29a', .9)
    lamp(-.6, -2.4, 1.8, 26, 'ffe0bc', 1.2)
    scene.world = bpy.data.worlds.new('w')
    scene.world.use_nodes = True
    scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.2, .16, .13, 1)
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = 48
    scene.cycles.use_denoising = True
    scene.cycles.transparent_max_bounces = 12
    scene.render.film_transparent = True
    scene.render.image_settings.color_mode = 'RGBA'
    scene.render.resolution_x, scene.render.resolution_y = 440, 540
    scene.view_settings.view_transform = 'Standard'
    scene.render.filepath = str(folder / f'curtain-{name}.png')
    bpy.ops.render.render(write_still=True)
    print('Rendered', name, flush=True)
