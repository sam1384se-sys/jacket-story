"""Surfaces of the town, built and photographed in Blender.

Run from anywhere with Blender 5.3 or its Python module:
    python tools/town_surfaces.py [output folder] [name ...]
Every brick is a mesh of its own. The other surfaces are carved by seamless
noise. An orthographic camera then takes three pictures of each square: its
paint, its normals and how deep it lies. tools/pack-surfaces.py joins them into
the WebP files of the game, with normals in RGB and roughness in alpha.
"""
import sys
from math import pi
from pathlib import Path
import bpy
import bmesh
import numpy as np
from mathutils import Matrix, Euler

root = Path(__file__).resolve().parent.parent
args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
target = Path(args[0]) if args else root / 'artifacts' / 'tmp'
only = args[1:]
target.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(61)


def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [v / 12.92 if v < .04045 else ((v + .055) / 1.055) ** 2.4 for v in c]


class Nodes:
    """A few words for writing shader trees."""
    def __init__(self, mat):
        mat.use_nodes = True
        self.t = mat.node_tree
        self.t.nodes.clear()

    def new(self, kind, **inputs):
        n = self.t.nodes.new('ShaderNode' + kind)
        for k, v in inputs.items():
            if k.startswith('_'):
                setattr(n, k[1:], v)
                continue
            s = n.inputs[int(k[1:])] if k[0] == 'i' and k[1:].isdigit() else n.inputs[k.replace('_', ' ')]
            if hasattr(v, 'links'):
                self.t.links.new(v, s)
            else:
                s.default_value = v
        return n

    def math(self, op, a, b=0., c=0.):
        return self.new('Math', _operation=op, i0=a, i1=b, i2=c).outputs[0]

    def torus(self, size):
        """Coordinates that close on themselves after one square."""
        p = self.new('SeparateXYZ', Vector=self.new('NewGeometry').outputs['Position'])
        r = size / (2 * pi)
        a, b = (self.math('DIVIDE', p.outputs[i], r) for i in (0, 1))
        v = self.new('CombineXYZ', X=self.math('MULTIPLY', self.math('COSINE', a), r), Y=self.math('MULTIPLY', self.math('SINE', a), r), Z=self.math('MULTIPLY', self.math('COSINE', b), r))
        return v.outputs[0], self.math('MULTIPLY', self.math('SINE', b), r)

    def noise(self, at, scale, detail=6., rough=.6, warp=0.):
        return self.new('TexNoise', _noise_dimensions='4D', Vector=at[0], W=at[1], Scale=scale, Detail=detail, Roughness=rough, Distortion=warp).outputs[0]

    def cells(self, at, scale, feature='F1', jitter=1.):
        return self.new('TexVoronoi', _voronoi_dimensions='4D', _feature=feature, Vector=at[0], W=at[1], Scale=scale, Randomness=jitter).outputs['Distance']

    def ramp(self, x, a, b, lo=0., hi=1.):
        return self.new('MapRange', _interpolation_type='SMOOTHSTEP', Value=x, From_Min=a, From_Max=b, To_Min=lo, To_Max=hi).outputs[0]

    def mix(self, f, a, b):
        n = self.new('Mix', _data_type='RGBA')
        for s, v in ((n.inputs[0], f), (n.inputs[6], a), (n.inputs[7], b)):
            if hasattr(v, 'links'):
                self.t.links.new(v, s)
            else:
                s.default_value = (*v, 1)[:4] if isinstance(v, (list, tuple)) else v
        return n.outputs[2]


# --- Carved by noise: a height, how rough it is, and its paint --------------
def stone(n, at):
    """Limestone dressed with a bush hammer: pits, and chips off the high spots."""
    pits = n.ramp(n.cells(at, 26.), .02, .3)
    big = n.noise(at, 3.2, 7., .62)
    chips = n.ramp(n.cells(at, 5.5, 'SMOOTH_F1'), .1, .55)
    h = n.math('ADD', n.math('MULTIPLY', pits, .34), n.math('ADD', n.math('MULTIPLY', big, .8), n.math('MULTIPLY', chips, .3)))
    return h, .024, n.ramp(h, .3, 1.2, .95, .74)


def plaster(n, at):
    """Hand-laid gypsum with trowel sweeps, and hairlines where the wall has moved."""
    sweep = n.noise(at, 2.1, 3., .5, 2.4)
    fine = n.noise(at, 38., 4., .6)
    crack = n.ramp(n.cells(at, 1.3, 'DISTANCE_TO_EDGE'), .0, .016)
    keep = n.ramp(n.noise(at, 1.1, 2.), .5, .56)
    crack = n.math('MAXIMUM', crack, keep)
    h = n.math('ADD', n.math('MULTIPLY', sweep, .9), n.math('ADD', n.math('MULTIPLY', fine, .1), n.math('MULTIPLY', crack, .16)))
    return h, .02, n.ramp(sweep, .3, .7, .62, .86)


def snow(n, at):
    """A crust that thawed at noon and froze again, with ripples from the wind."""
    ripple = n.noise(at, 2.6, 5., .55, 1.2)
    grain = n.noise(at, 60., 3., .8)
    h = n.math('ADD', ripple, n.math('MULTIPLY', grain, .13))
    return h, .03, n.ramp(grain, .3, .7, .5, .92)


def paint(n, at):
    """Oil paint over older oil paint. It has let go in a few places."""
    p = n.new('SeparateXYZ', Vector=at[0])
    brush = n.noise((n.new('CombineXYZ', X=p.outputs[0], Y=p.outputs[1], Z=n.math('MULTIPLY', p.outputs[2], .12)).outputs[0], n.math('MULTIPLY', at[1], .12)), 40., 3., .6)
    sag = n.noise(at, 5., 4., .5)
    hole = n.ramp(n.noise(at, 6.5, 8., .68), .62, .635)
    h = n.math('ADD', n.math('MULTIPLY', brush, .22), n.math('SUBTRACT', n.math('MULTIPLY', sag, .3), n.math('MULTIPLY', hole, .34)))
    return h, .012, n.math('ADD', n.ramp(brush, .3, .7, .4, .56), n.math('MULTIPLY', hole, .4))


def metal(n, at):
    """Sheet that has been hammered, scratched and rained on."""
    dent = n.ramp(n.cells(at, 9., 'SMOOTH_F1'), 0., .6)
    p = n.new('SeparateXYZ', Vector=at[0])
    draw = n.noise((n.new('CombineXYZ', X=n.math('MULTIPLY', p.outputs[0], .04), Y=n.math('MULTIPLY', p.outputs[1], .04), Z=p.outputs[2]).outputs[0], at[1]), 70., 2., .6)
    rust = n.ramp(n.noise(at, 4., 8., .7), .6, .72)
    h = n.math('ADD', n.math('MULTIPLY', dent, .5), n.math('ADD', n.math('MULTIPLY', draw, .07), n.math('MULTIPLY', rust, .12)))
    return h, .012, n.math('ADD', n.ramp(draw, .3, .7, .26, .44), n.math('MULTIPLY', rust, .42))


carved = dict(stone=(stone, .7), plaster=(plaster, 1.6), snow=(snow, 1.5), paint=(paint, .8), metal=(metal, .9))

# --- Laid by hand ----------------------------------------------------------
SIZE, ROWS, COLS = 2.4, 32, 10
clay = ['8f4a33', '9c5539', '83402d', 'a8623f', '7a3b2c', '94503a', 'b0704a', '6a3529', '5b3029', 'a35a3c']


def bricks():
    """Four square metres of old Tehran brick. No two of them agree."""
    m = bmesh.new()
    tone = m.verts.layers.float_color.new('tone')
    dy, dx = SIZE / ROWS, SIZE / COLS
    for r in range(ROWS):
        for c in range(COLS):
            x, y = (c + .5 + .5 * (r % 2)) * dx % SIZE, (r + .5) * dy
            w, h = dx - .012 - rng.uniform(0, .004), dy - .013 - rng.uniform(0, .003)
            out = rng.normal(0, .0018) - (.0035 if rng.random() < .05 else 0)
            colour = np.array(lin(clay[rng.integers(len(clay))])) * rng.uniform(.8, 1.18)
            turn = Euler((rng.normal(0, .014), rng.normal(0, .005), rng.normal(0, .006))).to_matrix().to_4x4()
            for ox in (-SIZE, 0, SIZE):
                for oy in (-SIZE, 0, SIZE):
                    if not (-.2 < x + ox < SIZE + .2 and -.1 < y + oy < SIZE + .1):
                        continue
                    b = bmesh.new()
                    bmesh.ops.create_cube(b, size=1, matrix=Matrix.Diagonal((w, h, .05, 1)))
                    bmesh.ops.bevel(b, geom=list(b.edges), offset=.0045, segments=3, profile=.6, affect='EDGES')
                    b.transform(Matrix.Translation((x + ox - SIZE / 2, y + oy - SIZE / 2, out - .025)) @ turn)
                    at = {v: m.verts.new(v.co) for v in b.verts}
                    for v in at.values():
                        v[tone] = (*colour, 1)
                    for f in b.faces:
                        m.faces.new([at[v] for v in f.verts]).smooth = True
                    b.free()
    me = bpy.data.meshes.new('bricks')
    m.to_mesh(me)
    m.free()
    o = bpy.data.objects.new('bricks', me)
    scene.collection.objects.link(o)
    return o


bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.use_denoising = False
scene.view_settings.view_transform = 'Raw'
scene.render.image_settings.file_format = 'OPEN_EXR'
scene.render.image_settings.color_depth = '16'
scene.world = bpy.data.worlds.new('none')
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
cam.data.type = 'ORTHO'
cam.location.z = 2
scene.collection.objects.link(cam)
scene.camera = cam


def shoot(name, what, samples):
    scene.cycles.samples = samples
    scene.render.filepath = str(target / f'{name}-{what}.exr')
    bpy.ops.render.render(write_still=True)
    # Plain arrays travel to the packer. Rows run upwards, as in Blender.
    image = bpy.data.images.load(scene.render.filepath)
    w, h = image.size
    data = np.empty(w * h * 4, 'f')
    image.pixels.foreach_get(data)
    np.save(target / f'{name}-{what}.npy', data.reshape(h, w, 4)[:, :, :3])
    bpy.data.images.remove(image)
    Path(scene.render.filepath).unlink()


def emit(n, colour):
    out = n.new('OutputMaterial', Surface=n.new('Emission', Color=colour).outputs[0])
    n.t.nodes.active = out


def picture(n, normal):
    v = n.new('VectorMath', _operation='MULTIPLY_ADD', i0=normal, i1=(.5, .5, .5), i2=(.5, .5, .5))
    return v.outputs[0]


for name, (make, size) in carved.items():
    if only and name not in only:
        continue
    cam.data.ortho_scale = size
    scene.render.resolution_x = scene.render.resolution_y = 512
    bpy.ops.mesh.primitive_plane_add(size=size * 1.2)
    o = bpy.context.object
    for what in ('normal', 'rough'):
        mat = bpy.data.materials.new(name + what)
        n = Nodes(mat)
        at = n.torus(size)
        h, depth, rough = make(n, at)
        if what == 'normal':
            emit(n, picture(n, n.new('Bump', Strength=1., Distance=depth, Height=h).outputs[0]))
        else:
            # Height travels beside the roughness, for the shade in the pits.
            emit(n, n.new('CombineXYZ', X=rough, Y=n.ramp(h, 0., 1.4), Z=0.).outputs[0])
        o.data.materials.clear()
        o.data.materials.append(mat)
        shoot(name, what, 6)
    bpy.data.objects.remove(o)
    print('Carved', name, flush=True)

if not only or 'brick' in only:
    cam.data.ortho_scale = SIZE
    scene.render.resolution_x = scene.render.resolution_y = 1024
    wall = bricks()
    bpy.ops.mesh.primitive_plane_add(size=SIZE * 1.3, location=(0, 0, -.0095))
    joint = bpy.context.object
    for what in ('normal', 'paint', 'rough'):
        for o, laid in ((wall, True), (joint, False)):
            mat = bpy.data.materials.new('brick' + what)
            n = Nodes(mat)
            at = n.torus(SIZE)
            fine, coarse = n.noise(at, 95., 5., .7), n.noise(at, 17., 6., .65)
            pits = n.ramp(n.cells(at, 34.), .05, .22)
            h = n.math('ADD', n.math('MULTIPLY', fine, .35), n.math('ADD', n.math('MULTIPLY', coarse, .8), n.math('MULTIPLY', pits, .3 if laid else .1)))
            normal = n.new('Bump', Strength=1., Distance=.006 if laid else .008, Height=h).outputs[0]
            if what == 'normal':
                emit(n, picture(n, normal))
            elif what == 'rough':
                emit(n, n.new('CombineXYZ', X=n.ramp(h, .3, 1.2, .95, .7), Y=h, Z=0.).outputs[0])
            else:
                base = n.new('Attribute', _attribute_name='tone').outputs['Color'] if laid else (*lin('9a8d7d'), 1)
                # Soot from below, lime that bled out of the joints, frost on every ledge.
                stain = n.ramp(n.noise(at, 2.3, 6., .6), .34, .68)
                c = n.mix(n.math('MULTIPLY', stain, .42), base, lin('3d2a26'))
                c = n.mix(n.math('MULTIPLY', n.ramp(n.noise(at, 5.1, 7., .7), .57, .72), .4), c, lin('c9b9a4'))
                c = n.mix(n.ramp(coarse, .36, .66, .28, 0.), c, lin('45241c'))
                up = n.new('SeparateXYZ', Vector=normal).outputs[1]
                c = n.mix(n.math('MULTIPLY', n.ramp(up, .42, .8), .55), c, lin('dbe6f2'))
                shade = n.new('AmbientOcclusion', _samples=8, Distance=.03).outputs['AO']
                emit(n, n.mix(n.ramp(shade, .25, 1., .75, 0.), c, lin('1a1413')))
            o.data.materials.clear()
            o.data.materials.append(mat)
        shoot('brick', what, 12 if what == 'paint' else 6)
    print('Laid', len(wall.data.vertices), 'vertices of brick', flush=True)
