"""Package the isolated scene library with an editable default Blender workspace."""
import bpy
import sys
from pathlib import Path

if not bpy.app.background:
    raise RuntimeError('Run in a fresh background Blender process.')
folder = Path(__file__).resolve().parents[1] / 'artifacts'
source = Path(sys.argv[sys.argv.index('--') + 1]) if '--' in sys.argv else folder / 'character' / 'inspector.blend'
bpy.ops.wm.read_factory_settings(use_empty=True)
empty = bpy.context.scene
with bpy.data.libraries.load(str(source.resolve()), link=False) as (available, loaded):
    loaded.scenes = [name for name in available.scenes if name.startswith('Winter inspector')]
scene, = loaded.scenes
bpy.context.window.scene = scene
bpy.data.scenes.remove(empty)
scene.name = 'Winter inspector'
mesh, = [o for o in scene.objects if o.type == 'MESH']
bpy.ops.object.select_all(action='DESELECT')
bpy.context.view_layer.objects.active = mesh
mesh.select_set(True)
assert len(mesh.find_armature().data.bones) == 22
assert len([i for i in bpy.data.images if i.packed_file]) == 2
for area in bpy.context.screen.areas:
    if area.type == 'VIEW_3D':
        space = area.spaces.active
        space.shading.type = 'SOLID'
        space.shading.color_type = 'VERTEX'
        space.overlay.show_overlays = False
        space.region_3d.view_perspective = 'CAMERA'
        space.region_3d.view_camera_zoom = 7
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(folder / 'inspector.blend'),compress=True)
