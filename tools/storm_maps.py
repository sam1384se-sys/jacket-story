"""Snow of the storm, carved and photographed in Blender.

Run from anywhere with Blender 5.3 or its Python module:
    python tools/storm_maps.py [output folder] [name ...]
    field  wind-carved crust with clods, 2.4 m square, seamless
    ruts   a road after two cars: tread, berms and slush, 4.2 m square, seamless
    boot   the sole of a winter boot, pressed 4 cm deep, 0.3 x 0.48 m
    puff   four gusts of powder, as a 2 x 2 sheet
Each relief is a displaced mesh. One picture holds its slope in RG, its height in
B and the shade in its hollows in A. tools/pack-storm.py joins them.
"""
import sys
from math import pi
from pathlib import Path
import bpy
import numpy as np

root = Path(__file__).resolve().parent.parent
args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
target = Path(args[0]) if args else root / 'artifacts' / 'tmp'
only = args[1:]
target.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(18)


def grain(n, low, high, slope=1., stretch=(1., 1.)):
    """Seamless noise between two frequencies per square, from -1 to 1."""
    f = np.fft.fftfreq(n, 1 / n)
    fx, fy = np.meshgrid(f * stretch[0], f * stretch[1])
    r = np.hypot(fx, fy)
    keep = np.where((r >= low) & (r <= high), 1 / np.maximum(r, 1) ** slope, 0)
    a = np.fft.ifft2(np.fft.fft2(rng.standard_normal((n, n))) * keep).real
    return a / (np.abs(a).max() or 1)


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def clods(n, size, count, lo, hi):
    """Loose lumps, each a flattened ball with a crumbled edge."""
    h = np.zeros((n, n))
    y, x = np.mgrid[:n, :n] / n * size
    rough = grain(n, 20, 120, .6)
    for _ in range(count):
        cx, cy, r = rng.uniform(0, size), rng.uniform(0, size), rng.uniform(lo, hi) * rng.uniform(.5, 1)
        dx = (x - cx + size / 2) % size - size / 2
        dy = (y - cy + size / 2) % size - size / 2
        a = rng.uniform(0, pi)
        u, v = dx * np.cos(a) + dy * np.sin(a), (dy * np.cos(a) - dx * np.sin(a)) * rng.uniform(1, 1.7)
        d = 1 - (u * u + v * v) / r ** 2 + rough * .35
        h = np.maximum(h, r * .62 * np.sqrt(np.clip(d, 0, 1)))
    return h


def field(n=512):
    size = 2.4
    # Ridges lie across the wind, steep on the lee side.
    long = grain(n, 1, 9, 1.1, (1., 2.6))
    ridge = 1 - np.abs(long) * 2.4
    h = .02 * np.clip(ridge, -1, 1) + .012 * grain(n, 2, 24, 1.2) + .0035 * grain(n, 20, 110, .7) + .0016 * grain(n, 90, 240, .3)
    return np.maximum(h, h * .4 + clods(n, size, 46, .012, .042) - .004), size, size


def ruts(n=512):
    size = 4.2
    y, x = np.mgrid[:n, :n] / n * size
    x = x - size / 2 + .05 * grain(n, 1, 3, 1.)[:, :1] * 2
    h = .012 * grain(n, 2, 30, 1.1) + .004 * grain(n, 24, 140, .6)
    ragged = .022 * grain(n, 6, 60, .7)
    # A heavy car and, a little beside it, a lighter one.
    for c, w, deep, kind in ((-.74, .105, .042, 0), (.70, .105, .042, 0), (-.50, .085, .026, 1), (.90, .085, .026, 1), (-1.12, .08, .015, 1)):
        d = np.abs(x - c) + ragged
        inside = 1 - step(w * .82, w * 1.1, d)
        berm = np.exp(-((d - w * 1.45) / .05) ** 2)
        if kind:
            tread = np.sin(2 * pi * (y / size * 84 + np.abs(x - c) * 9)) * np.sin(2 * pi * (x - c) / .055)
        else:
            tread = np.where(((y / size * 60 + np.sign(x - c) * np.abs(x - c) * 6) % 1) < .42, 1., -.6) * step(.004, .012, np.abs(np.abs(x - c) - .045))
        h = h * (1 - .75 * inside) + berm * (deep * .55 + .012 * grain(n, 8, 70, .7)) - inside * (deep - .0065 * tread)
    # Crumbs thrown between and beside the wheels.
    return np.maximum(h, h + clods(n, size, 90, .014, .05) * step(-.03, -.005, h)), size, size


def boot(w=192, tall=320):
    sx, sy = .3, .48
    y, x = np.mgrid[:tall, :w]
    x = (x / (w - 1) - .5) * sx
    y = (y / (tall - 1) - .5) * sy
    # Toe up. The waist of the sole is narrow and bends inwards.
    t = np.clip((y + .15) / .3, 0, 1)
    half = .038 + .017 * np.exp(-((t - .74) / .24) ** 2) + .002 * np.exp(-((t - .1) / .16) ** 2)
    mid = .012 * np.sin((t - .1) * pi) - .006
    ends = np.maximum(np.maximum(-.135 - y, y - .135), 0)
    cap = np.where(y > 0, .047, .04)
    d = np.where(ends > 0, np.hypot((x - mid) / (half / cap), ends) - cap, np.abs(x - mid) - half)
    ripple = sum(a * np.sin(x * f + y * g + p) for a, f, g, p in ((.0016, 60, 25, 0), (.0012, -90, 70, 2), (.0009, 160, -130, 4), (.0006, 310, 240, 1)))
    d = d + ripple * 1.6
    inside = 1 - step(-.007, .004, d)
    lug = np.where((((y * 34) + np.abs(x - mid) * 9) % 1) < .55, 1., 0.)
    lug = np.where((t > .33) & (t < .47), .35, lug) * step(-.004, -.011, d)
    rim = np.exp(-((d - .016) / .012) ** 2) * (.013 + ripple * 2.4)
    h = rim + ripple * step(.06, .0, d) - inside * (.036 + .01 * (t > .5) - .009 * lug)
    # Nothing is left of it at the edge of the picture.
    edge = np.minimum(sx / 2 - np.abs(x), sy / 2 - np.abs(y))
    return h * step(0, .035, edge), sx, sy


bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.use_denoising = False
scene.view_settings.view_transform = 'Raw'
scene.world = bpy.data.worlds.new('none')
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
scene.collection.objects.link(cam)
scene.camera = cam


def shoot(path, w, h, samples, film=False):
    scene.render.resolution_x, scene.render.resolution_y = w, h
    scene.render.film_transparent = film
    scene.render.image_settings.file_format = 'OPEN_EXR'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.render.image_settings.color_depth = '32'
    scene.cycles.samples = samples
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)
    image = bpy.data.images.load(str(path))
    data = np.empty(w * h * 4, 'f')
    image.pixels.foreach_get(data)
    bpy.data.images.remove(image)
    Path(path).unlink()
    return data.reshape(h, w, 4)


def relief(name, h, sx, sy, wrap):
    ny, nx = h.shape
    m = nx // 8 if wrap else 2
    big = np.pad(h, m, mode='wrap' if wrap else 'edge')
    by, bx = big.shape
    y, x = np.mgrid[:by, :bx]
    v = np.stack([((x - m + .5) / nx - .5) * sx, ((y - m + .5) / ny - .5) * sy, big], -1).reshape(-1, 3)
    i = (np.arange(by - 1)[:, None] * bx + np.arange(bx - 1)[None]).ravel()
    faces = np.stack([i, i + 1, i + bx + 1, i + bx], -1)
    me = bpy.data.meshes.new(name)
    me.vertices.add(len(v))
    me.vertices.foreach_set('co', v.astype('f').ravel())
    me.loops.add(faces.size)
    me.loops.foreach_set('vertex_index', faces.ravel().astype('i'))
    me.polygons.add(len(faces))
    me.polygons.foreach_set('loop_start', (np.arange(len(faces)) * 4).astype('i'))
    me.update(calc_edges=True)
    me.polygons.foreach_set('use_smooth', np.ones(len(faces), bool))
    o = bpy.data.objects.new(name, me)
    scene.collection.objects.link(o)
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    t = mat.node_tree
    t.nodes.clear()
    geo = t.nodes.new('ShaderNodeNewGeometry')
    put = t.nodes.new('ShaderNodeVectorMath')
    put.operation = 'MULTIPLY_ADD'
    put.inputs[1].default_value = put.inputs[2].default_value = (.5, .5, .5)
    t.links.new(geo.outputs['Normal'], put.inputs[0])
    glow, out = t.nodes.new('ShaderNodeEmission'), t.nodes.new('ShaderNodeOutputMaterial')
    t.links.new(glow.outputs[0], out.inputs['Surface'])
    me.materials.append(mat)
    cam.data.type = 'ORTHO'
    cam.location = (0, 0, 2)
    cam.rotation_euler = (0, 0, 0)
    cam.data.ortho_scale = max(sx, sy)
    t.links.new(put.outputs[0], glow.inputs[0])
    slope = shoot(target / f'{name}.exr', nx, ny, 4)
    ao = t.nodes.new('ShaderNodeAmbientOcclusion')
    ao.samples = 16
    ao.inputs['Distance'].default_value = .12
    t.links.new(ao.outputs['AO'], glow.inputs[0])
    shade = shoot(target / f'{name}.exr', nx, ny, 24)
    lo, hi = np.percentile(h, [.2, 99.8])
    np.save(target / f'storm-{name}.npy', np.dstack([slope[..., 0], slope[..., 1], np.clip((h - lo) / (hi - lo), 0, 1), shade[..., 0]]).astype('f'))
    bpy.data.objects.remove(o)
    print('Pressed', name, 'height', round(lo, 4), round(hi, 4), 'shade', round(float(shade[..., 0].min()), 2), flush=True)


for name, make in dict(field=field, ruts=ruts, boot=boot).items():
    if not only or name in only:
        h, sx, sy = make()
        relief(name, h, sx, sy, name != 'boot')

if not only or 'puff' in only:
    cam.data.type = 'ORTHO'
    cam.data.ortho_scale = 1.75
    cam.location = (0, -5, 0)
    cam.rotation_euler = (pi / 2, 0, 0)
    scene.world.use_nodes = True
    scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.5, .5, .5, 1)
    scene.world.node_tree.nodes['Background'].inputs[1].default_value = .5
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
    sun.data.energy = 5
    sun.rotation_euler = (.7, .5, 0)
    scene.collection.objects.link(sun)
    scene.cycles.volume_bounces = 3
    scene.cycles.volume_step_rate = .6
    sheet = np.zeros((512, 512, 4), 'f')
    for k in range(4):
        bpy.ops.mesh.primitive_cube_add(size=2.4)
        o = bpy.context.object
        mat = bpy.data.materials.new('puff')
        mat.use_nodes = True
        t = mat.node_tree
        t.nodes.clear()
        n = t.nodes.new
        at, move, noise, fine = n('ShaderNodeNewGeometry'), n('ShaderNodeVectorMath'), n('ShaderNodeTexNoise'), n('ShaderNodeTexNoise')
        move.inputs[1].default_value = (k * 7.3, k * 3.1, k * 5.7)
        t.links.new(at.outputs['Position'], move.inputs[0])
        for q, s, d in ((noise, 1.5, 6.), (fine, 9., 4.)):
            t.links.new(move.outputs[0], q.inputs['Vector'])
            q.inputs['Scale'].default_value = s
            q.inputs['Detail'].default_value = d
            q.inputs['Roughness'].default_value = .62

        def math(op, a, b):
            m = n('ShaderNodeMath')
            m.operation = op
            for s, v in zip(m.inputs, (a, b)):
                if hasattr(v, 'links'):
                    t.links.new(v, s)
                else:
                    s.default_value = v
            return m.outputs[0]
        flat = n('ShaderNodeVectorMath')
        flat.operation = 'MULTIPLY'
        flat.inputs[1].default_value = (1.02, 1.1, [2., 1.5, 2.3, 1.3][k])
        t.links.new(at.outputs['Position'], flat.inputs[0])
        far = n('ShaderNodeVectorMath')
        far.operation = 'LENGTH'
        t.links.new(flat.outputs[0], far.inputs[0])
        body = math('SUBTRACT', math('ADD', math('MULTIPLY', noise.outputs[0], 1.9), math('MULTIPLY', fine.outputs[0], .75)), math('ADD', far.outputs['Value'], .72))
        thick = math('MULTIPLY', math('MAXIMUM', body, 0.), 8.)
        vol, out = n('ShaderNodeVolumePrincipled'), n('ShaderNodeOutputMaterial')
        vol.inputs['Color'].default_value = (.97, .98, 1, 1)
        vol.inputs['Anisotropy'].default_value = .3
        t.links.new(thick, vol.inputs['Density'])
        t.links.new(vol.outputs[0], out.inputs['Volume'])
        o.data.materials.append(mat)
        a = shoot(target / 'puff.exr', 256, 256, 40, True)
        i, j = k % 2, k // 2
        sheet[j * 256:j * 256 + 256, i * 256:i * 256 + 256] = a
        bpy.data.objects.remove(o)
        print('Blown', k, 'most', round(float(a[..., 3].max()), 2), 'full', round(float(a[..., 3].mean()), 2), flush=True)
    np.save(target / 'storm-puff.npy', sheet)
