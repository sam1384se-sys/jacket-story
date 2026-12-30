"""Isolated rig, embedded fabric map, GLB and studio cameras. Loaded by inspector.py."""
from collections import defaultdict
import numpy as np
from array import array

def twill():
    # Small repeating, broken diagonal twill, with raised crossing threads.
    n=128
    y,x=np.mgrid[:n,:n]
    weft=(x//4+(y//4)*np.where((x//32)%2==0,-1,1))%4<2
    stitch=np.where(weft,np.cos(x*pi*.5),np.cos(y*pi*.5))
    lum=np.clip(.885+.057*weft+.051*stitch+np.random.default_rng(814).normal(0,.026,(n,n)),.54,1)
    rgba=np.stack((lum,lum,lum,np.ones_like(lum)),axis=-1).astype('f')
    tex=bpy.data.images.new('Brushed herringbone • repeat',width=n,height=n,alpha=False)
    tex.pixels.foreach_set(rgba.ravel())
    tex.update()
    tex.pack()
    return tex

def complexion():
    # Draw a local albedo map in sculpt space. Fine pores, sun spots and
    # peppered follicles. Only hand-built masks and seeded noise are sampled.
    h,w=768,512
    y,x=np.mgrid[:h,:w].astype('f')
    y=y*.5-36
    x=x*.5-128
    u=abs(x)
    rng=np.random.default_rng(1284)
    def soft(a,b):
        q=np.clip((a-b[0])/(b[1]-b[0]),0,1)
        return q*q*(3-2*q)
    def G(x,y,a,b):return np.exp(-((x/a)**2+(y/b)**2))
    def grain(size):
        f=np.fft.fft2(rng.normal(size=(h,w)))
        blur=np.exp(-size*size*(np.fft.fftfreq(h)[:,None]**2+np.fft.fftfreq(w)[None,:]**2))
        pattern=np.real(np.fft.ifft2(f*blur))
        return pattern/np.std(pattern)
    mottled=grain(26)
    fine=grain(4)
    seed=grain(1)
    sun=soft(fine+.57*mottled,(2.0,3.0))
    density=np.clip(.75*soft(y,(73,30))+.61*soft(u,(41,98))*soft(y,(149,70))+.78*G(u-16,y-92,21,6),0,1)
    density*=soft(y,(2,11))
    density*=1-G(u,y-79,39,7)
    undertone=G(u-54,y-127,27,17)+G(u,y-118,23,20)
    # Mottled variation fades out below the jaw.
    tone=.952+.021*mottled+.016*fine+.021*seed-.103*sun
    tone-=density*(.078+.19*soft(seed+.35*fine,(.29,1.94)))
    tone+=density*.043*seed
    tone-=.08*G(u-35,y-152,30,10)
    r=tone+.017*undertone
    b=tone+.022*density-.043*undertone-.013*mottled
    rgba=np.stack((r,tone-.021*undertone,b,np.ones_like(tone)),axis=-1).astype('f')
    tex=bpy.data.images.new('Complexion • follicles and pores',width=w,height=h,alpha=False)
    tex.pixels.foreach_set(np.clip(rgba,0,1).ravel())
    tex.update()
    tex.pack()
    return tex

def materials(mesh):
    for i,(label,r,m) in enumerate([('Brushed winter twill',.74,0),('Brass and steel',.29,.68),
        ('Warm skin',.53,0),('Silver and charcoal hair',.69,0),('Eye and enamel',.23,0),('Oiled leather',.43,.02)]):
        mat=bpy.data.materials.new(label)
        mat.use_nodes=True
        tree=mat.node_tree
        shader=next(n for n in tree.nodes if n.type=='BSDF_PRINCIPLED')
        shader.inputs['Roughness'].default_value=r
        shader.inputs['Metallic'].default_value=m
        col=tree.nodes.new('ShaderNodeVertexColor')
        col.layer_name='Paint'
        col.location=(-740,120)
        out=col.outputs['Color']
        if i in (0,2):
            node=tree.nodes.new('ShaderNodeTexImage')
            node.image=twill() if i==0 else complexion()
            node.location=(-760,-120)
            mix=tree.nodes.new('ShaderNodeMixRGB')
            mix.blend_type='MULTIPLY'
            mix.inputs[0].default_value=1
            mix.location=(-410,20)
            tree.links.new(out,mix.inputs[1])
            tree.links.new(node.outputs['Color'],mix.inputs[2])
            out=mix.outputs[0]
        if i==2:
            shader.inputs['Subsurface Weight'].default_value=.045
            shader.inputs['Subsurface Scale'].default_value=.005
            shader.inputs['Specular IOR Level'].default_value=.28
        tree.links.new(out,shader.inputs['Base Color'])
        mesh.materials.append(mat)

def studio(scene, obj):
    scene.world=bpy.data.worlds.new('Slate studio')
    scene.world.color=(.061,.079,.119)
    for name,pos,power,size,tint in [('Softbox',(-1.3,-1.7,3.1),94,1.12,(1,.895,.80)),
            ('Bounce',(1.72,-1.62,1.74),49,1.89,(.76,.86,1)),
            ('Silk edge',(1.05,1.3,2.4),106,1.18,(.79,.925,1)),
            ('Collar',(-1.05,.72,.84),34,1.09,(1,.68,.45))]:
        lamp=obj(name,bpy.data.lights.new(name,'AREA'))
        lamp.location=pos
        lamp.rotation_euler=(Vector((0,0,1.54))-lamp.location).to_track_quat('-Z','Y').to_euler()
        lamp.data.energy=power
        lamp.data.size=size
        lamp.data.color=tint
    for name,azi,height,distance,look,lens in [('Full figure',18,1.31,4.52,.962,72),
      ('Portrait',-4,1.718,1.132,1.682,82),('Three quarter',38,1.718,1.142,1.688,83),
      ('Opposite',-46,1.741,1.133,1.689,83),('Profile',82,1.71,1.16,1.684,83)]:
        cam=obj(name,bpy.data.cameras.new(name))
        cam['shot']=name
        cam.location=(sin(math.radians(azi))*distance,-cos(math.radians(azi))*distance+.0,height)
        cam.rotation_euler=(Vector((0,-.026,look))-cam.location).to_track_quat('-Z','Y').to_euler()
        cam.data.lens=lens
        if name=='Portrait': scene.camera=cam
    try: scene.render.engine='CYCLES'
    except TypeError as e: print(e)
    scene.cycles.samples=6
    scene.cycles.use_denoising=True
    scene.cycles.max_bounces=3
    scene.render.resolution_x=scene.render.resolution_y=720
    scene.render.resolution_percentage=100
    scene.render.filepath=str(root/'artifacts'/'character'/'studio.png')
    scene.render.film_transparent=False

def make(scene):
    def obj(name,data):
        o=bpy.data.objects.new(name,data)
        o['jacket_study']=True
        scene.collection.objects.link(o)
        return o
    rig=obj('Winter inspector • armature',bpy.data.armatures.new('Inspector joints'))
    bpy.context.view_layer.objects.active=rig
    rig.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    names={}
    for name,(parent,location) in bones.items():
        b=rig.data.edit_bones.new(name)
        b.head=location
        b.tail=b.head+Vector((0,0,.026 if parent=='head' else .066))
        if parent: b.parent=names[parent]
        names[name]=b
    bpy.ops.object.mode_set(mode='OBJECT')
    mesh=bpy.data.meshes.new('Portrait and tailored winter coat')
    mesh.from_pydata(pts,[],polys)
    mesh.update()
    model=obj('Inspector • skinned surface',mesh)
    model.parent=rig
    model.modifiers.new('Bind','ARMATURE').object=rig
    for n in bones:
        group_=model.vertex_groups.new(name=n)
        sets=defaultdict(list)
        for j,w in enumerate(weights):
            f=round(w.get(n,0),4)
            if f>.0001: sets[f].append(j)
        for f,indices in sets.items(): group_.add(indices,f,'REPLACE')
    materials(mesh)
    mesh.polygons.foreach_set('use_smooth',np.ones(len(polys),dtype=bool))
    mesh.polygons.foreach_set('material_index',np.array(coats,dtype='i'))
    mesh.update()
    # Rest-position mapping, fine enough to keep the weave on the deformed cloth.
    uv=mesh.uv_layers.new(name='Weave')
    indices=np.empty(len(mesh.loops),dtype='i')
    mesh.loops.foreach_get('vertex_index',indices)
    P=np.asarray(pts)
    coords=np.stack(((P[:,0]+.59*P[:,1])*6.6,(P[:,2]+.16*P[:,1])*6.6),axis=1)
    # Face uses millimetre landmarks. Keep the neck inside the texture border.
    coords[mark:,0]=P[mark:,0]/.256+.5
    skinY=P[mark:,2]-H
    coords[mark:,1]=np.where(skinY<0,.09+.073*np.sin(skinY*24), (skinY+.036)/.384)
    uv.data.foreach_set('uv',np.asarray(coords[indices],dtype='f').ravel())
    paint=mesh.color_attributes.new(name='Paint', type='BYTE_COLOR',domain='POINT')
    ao=np.ones((len(pts),1))
    if globals().get('AO',True):
        bvh=BVHTree.FromPolygons(pts,polys)
        samples=12
        rays=[Vector((sqrt(1-y*y)*cos(j*2.39996),sqrt(1-y*y)*sin(j*2.39996),y))
                for j in range(samples) for y in [2*(j+.5)/samples-1]]
        for i,v in enumerate(mesh.vertices):
            n=v.normal
            orig=v.co+n*.00055
            occ=0.
            limit=.025 if i>=mark else .068
            for ray in rays:
                cost=n.dot(ray)
                if cost<.015: continue
                dist=bvh.ray_cast(orig,ray,limit)[-1]
                if dist is not None: occ+=cost*(1-dist/limit)
            ao[i]=max(.33,1-(.50 if i>=mark else .69)*occ/(samples*.25))
    rgba=np.column_stack((np.clip(np.asarray(colors)*ao,.0004,1),np.ones(len(pts))))
    paint.data.foreach_set('color',rgba.astype('f').ravel())
    mesh.update()
    bpy.context.view_layer.update()
    model.select_set(True)
    mesh.calc_loop_triangles()
    print('Verts, tris, bones:',len(pts),len(mesh.loop_triangles),len(bones))
    if globals().get('EXPORT',True):
        out=root/'artifacts'/'tmp'/'sculpt.glb'
        out.parent.mkdir(exist_ok=True,parents=True)
        bpy.ops.export_scene.gltf(filepath=str(out),use_active_scene=True,use_selection=True,
            export_vertex_color='ACTIVE',export_skins=True,export_animations=False,export_yup=True)
        print(out,out.stat().st_size)
    studio(scene,obj)
    folder=root/'artifacts'/'character'
    folder.mkdir(exist_ok=True,parents=True)
    target=folder/globals().get('DEST','inspector.blend')
    bpy.data.libraries.write(str(target),{scene},fake_user=True,compress=True)
    print('Written',target,scene.name)

def build():
    win=bpy.context.window
    orig=win.scene
    prev=[s for s in bpy.data.scenes if s.get('jacket_portrait_study')==str(root)]
    scene=bpy.data.scenes.new('Winter inspector • study')
    scene['jacket_portrait_study']=str(root)
    win.scene=scene
    try:
        make(scene)
        for old in prev:
            if old==orig or any(not o.get('jacket_study') for o in old.objects): continue
            owned=list(old.objects)
            bpy.data.scenes.remove(old)
            for o in owned:
                if not o.users:
                    data=o.data
                    bpy.data.objects.remove(o)
                    if data and not data.users: bpy.data.batch_remove(ids=[data])
    finally:
        win.scene=orig
build()



