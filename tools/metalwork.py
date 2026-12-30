"""One-off winter house metalwork. Run in Blender 5.3 from the project root.
Geometry is in metres with Y up, Z facing the room before Blender axis conversion.
"""
import bpy
import math, random
from math import cos,sin,pi,tau,sqrt
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from pathlib import Path
import numpy as np
root=Path(__file__).resolve().parents[1]
folder=root/'artifacts'/'winter-studio'
folder.mkdir(exist_ok=True,parents=True)

def build():
    scene=bpy.data.scenes.new('Shab-e Yalda | household objects')
    scene['winter_objects']=str(root)
    win=bpy.context.window
    win.scene=scene
    rng=random.Random(3107)
    def obj(name,data):
        o=bpy.data.objects.new(name,data)
        scene.collection.objects.link(o)
        return o

    materials=[]
    for name,r,m in [('Worked brass and copper',.31,.76),('Fired glaze',.23,.085),('Patinated iron and wood',.54,.21),('Pressed glass',.135,.19)]:
        mat=bpy.data.materials.new(name)
        mat.use_nodes=True
        graph=mat.node_tree
        p=next(n for n in graph.nodes if n.type=='BSDF_PRINCIPLED')
        p.inputs['Roughness'].default_value=r
        p.inputs['Metallic'].default_value=m
        paint=graph.nodes.new('ShaderNodeVertexColor')
        paint.layer_name='Patina'
        if len(materials)==3:p.inputs['Alpha'].default_value=.33
        graph.links.new(paint.outputs['Color'],p.inputs['Base Color'])
        materials.append(mat)
    gold=(0,'E1A251')
    rim=(0,'FED690')
    copper=(0,'CB7040')
    bronze=(0,'9D562B')
    tin=(0,'D9D0BD')
    midnight=(1,'124B54')
    deep=(1,'122D39')
    shell=(1,'F7DEB4')
    blue=(1,'168999')
    red=(1,'A73625')
    liquor=(1,'8A260B')
    iron=(2,'302327')
    coal=(2,'201A1B')
    cherry=(2,'7E3A25')
    glass=(3,'B9ECEE')
    origin=(0,0,0)
    angle=0
    verts,faces,indices,cols=[],[],[],[]
    def place(x,y,z,a=0):
        nonlocal origin,angle
        origin=(x,y,z)
        angle=a
    def vert(v,mat,dim=1):
        x,y,z=v
        verts.append((x*cos(angle)+z*sin(angle)+origin[0],x*sin(angle)-z*cos(angle)-origin[2],y+origin[1]))
        col=tuple((int(mat[1][k:k+2],16)/255)**2.2 * dim for k in (0,2,4))
        cols.append(col)
        return len(verts)-1
    def face(m,vs):
        faces.append(vs)
        indices.append(m[0])
    def strip(m,prev,row):
        for j in range(len(row)):
            face(m,(prev[j-1],prev[j],row[j],row[j-1]))
    def lathe(m,x,y,z,profile,n=24,ribs=0):
        prev=None
        for radius,h in profile:
            row=[]
            for j in range(n):
                t=tau*j/n
                r=max(.00005,radius)*(1+ribs*cos(t*n/3))
                row.append(vert((x+sin(t)*r,y+h,z+cos(t)*r),m,1+.03*sin(t*3)))
            if prev:strip(m,prev,row)
            prev=row
    def ring(m,x,y,z,r,w=.004,n=24):
        lathe(m,x,y,z,[(r+w*cos(k*tau/5),w*sin(k*tau/5)) for k in range(6)],n)
    def dot(m,x,y,z,rx,ry,rz,n=8):
        prev=None
        for i in range(5):
            phi=pi*(i/4-.5)*.995
            row=[vert((x+rx*cos(phi)*sin(tau*j/n),y+ry*sin(phi),z+rz*cos(phi)*cos(tau*j/n)),m) for j in range(n)]
            if prev:strip(m,prev,row)
            prev=row
    def tube(m,r,points,n=8):
        prev=None
        ref=Vector((0,0,1))
        vs=[Vector(p[:3]) for p in points]
        for k,pos in enumerate(vs):
            d=(vs[min(k+1,len(vs)-1)]-vs[max(0,k-1)]).normalized()
            if abs(d.dot(ref))>.989:ref=Vector((1,0,0))
            b=d.cross(ref).normalized()
            ref=b.cross(d).normalized()
            rad=points[k][3] if len(points[k])>3 else r
            row=[vert(pos+rad*(cos(tau*j/n)*ref+sin(tau*j/n)*b),m) for j in range(n)]
            if prev:strip(m,prev,row)
            else: face(m,tuple(reversed(row)))
            prev=row
        face(m,row)
    def part(name):
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata(verts,[],faces)
        mesh.update()
        for mat in materials:mesh.materials.append(mat)
        mesh.polygons.foreach_set('material_index',np.array(indices,dtype='i'))
        mesh.polygons.foreach_set('use_smooth',np.ones(len(faces),dtype=bool))
        tree=BVHTree.FromPolygons(verts,faces)
        # 12 cosine-weighted rays per vertex for cavity and contact occlusion
        rays=[Vector((cos(i*2.39996)*sqrt((i+.5)/12),sin(i*2.39996)*sqrt((i+.5)/12),sqrt(1-(i+.5)/12))) for i in range(12)]
        rgba=[]
        for i,v in enumerate(mesh.vertices):
            q=v.normal.to_track_quat('Z','Y')
            start=v.co+v.normal*.00085
            occ=0
            for ray in rays:
                hit=tree.ray_cast(start,q@ray,.095)[3]
                if hit is not None:occ+=1-hit/.095
            value=(1-.81*occ/12)*rng.uniform(.974,1.022)
            rgba.extend([min(1,a*value) for a in cols[i]]+[1])
        layer=mesh.color_attributes.new(name='Patina',type='BYTE_COLOR',domain='POINT')
        layer.data.foreach_set('color',np.asarray(rgba,dtype='f'))
        obj(name,mesh)
        print(name,len(verts),len(faces))
        verts.clear()
        faces.clear()
        indices.clear()
        cols.clear()

    # Petrol enamel kettle, rolled lips, cream bands and hand-applied petals.
    place(-3.164,1.109,-3.52)
    lathe(midnight,0,0,0,[(0,0),(.129,0),(.146,.008),(.149,.018),(.158,.027),(.179,.073),(.18,.131),(.175,.158),(.154,.187),(.112,.209),(.108,.224),(0,.224)],40)
    for h,r,w,m in [(.012,.148,.005,tin),(.042,.169,.004,rim),(.152,.178,.003,rim),(.164,.172,.003,gold),(.222,.113,.006,rim)]:
        ring(m,0,h,0,r,w,32)
    lathe(blue,0,.224,0,[(.114,0),(.119,.006),(.113,.012),(.087,.025),(.039,.032),(.027,.038),(0,.038)],32)
    lathe(iron,0,.26,0,[(.015,0),(.019,.011),(.032,.024),(.032,.038),(.018,.045),(0,.045)],16)
    ring(gold,0,.267,0,.02)
    for j in range(12):
        t=tau*j/12
        for k in range(6):
            a=tau*k/6
            r=.181 if sin(a)<.8 else .18
            dot(shell if j%2==0 else blue,sin(t+.084*cos(a))*r,.105+.021*sin(a),cos(t+.084*cos(a))*r,.009,.012,.009,5)
        dot(gold,.181*sin(t),.105,.181*cos(t),.011,.011,.011,5)
    for s in [-1,1]:
        tube(tin,.01,[(s*.128,.168,0),(s*.166,.197,0),(s*.166,.244,0)])
        dot(gold,s*.166,.239,0,.018,.018,.018)
    tube(iron,.013,[(.166*cos(t),.239+.171*sin(t),0) for t in (j*pi/20 for j in range(21))])
    tube(cherry,.022,[(.166*cos(t),.239+.171*sin(t),0,.017+.005*sin(pi*j/10)) for j in range(11) for t in [.825+j*.148]])
    spout=[(.13,.092,.03,.067),(.18,.108,.042,.053),(.211,.13,.057,.044),(.237,.18,.069,.032),(.257,.203,.074,.029),(.29,.215,.082,.033),(.306,.221,.086,.036)]
    tube(blue,.033,spout,16)
    tube(rim,.036,[spout[-1][:3],(.313,.224,.088)],16)
    # Rolled lip and recessed, charcoal-coloured throat
    d=Vector((.007,.003,.002)).normalized()
    b=d.cross(Vector((0,0,1))).normalized()
    a=b.cross(d).normalized()
    tip=Vector((.313,.224,.088))
    prev=None
    for radius,depth,metal in [(.036,0,rim),(.036,.004,rim),(.033,.007,rim),(.029,.006,rim),(.027,.001,bronze)]:
        row=[vert(tip+d*depth+radius*(cos(tau*j/16)*a+sin(tau*j/16)*b),metal) for j in range(16)]
        if prev:strip(metal,prev,row)
        prev=row
    face(iron,row)
    # Riveted guard rails and temperature selector with engraved ticks
    place(-3.42,0,-3.55)
    for s in [-1,1]:
        tube(gold,.009,[(s*.544,.31,.324),(s*.56,.393,.365),(s*.56,.821,.365),(s*.544,.924,.324)])
        for h in [.205,.355,.88,1.022]:
            dot(tin,s*.63,h,.301,.014,.014,.008)
        for i in range(11):
            h=.397+i*.039
            tube(iron,.006,[(s*.674,h,.292),(s*.622,h,.293)],5)
    for j in range(-9,10):
        x=j*.052
        tube(bronze,.003,[(x,.393,.364),(x,.607,.373),(x,.84,.364)],5)
    for i in range(11):
        t=.2+i*.272
        tube(rim,.004,[(.447+r*cos(t),.948+r*sin(t),.324) for r in [.069,.083]],5)
    for x in [-.432,-.37,-.308]:
        dot(gold,x,.954,.31,.012,.012,.005)
    for h in [.203,.972,1.071]:
        tube(bronze,.005,[(-.695,h,.32),(.695,h,.32)],5)
    part('Kettle and stove metalwork')

    # A chased samovar with a small porcelain pot balanced on its crown.
    place(9.475,.937,-2.588,-1.13)
    lathe(gold,0,0,0,[(0,0),(.171,.003),(.19,.012),(.19,.019),(.148,.033),(.105,.062),(.089,.104),(.103,.116),(.103,.13),(.082,.14),(.081,.174),(.095,.191),(.155,.204),(.178,.255),(.183,.358),(.178,.449),(.155,.495),(.127,.51),(.127,.525),(.156,.535),(.15,.55),(.072,.553),(.069,.599),(0,.601)],36,.034)
    for h,r,m in [(.024,.177,bronze),(.098,.096,rim),(.128,.104,bronze),(.177,.093,rim),(.247,.177,copper),(.26,.182,rim),(.441,.184,rim),(.466,.18,copper),(.526,.145,rim),(.542,.152,tin),(.594,.082,copper)]:
        ring(m,0,h,0,r,.005)
    for j in range(24):
        t=tau*j/24
        dot(bronze,sin(t)*.184,.39,cos(t)*.184,.006,.034,.006,5)
    for s in [-1,1]:
        tube(copper,.015,[(s*.157,.43,0),(s*.208,.438,0),(s*.251,.42,0),(s*.254,.341,0),(s*.215,.323,0),(s*.163,.323,0)])
        tube(iron,.024,[(s*.254,.34,0),(s*.253,.425,0)])
        dot(coal,s*.119,.563,0,.022,.023,.022)
    tube(gold,.016,[(0,.287,.167),(0,.287,.23),(0,.283,.255),(0,.27,.272),(0,.223,.272)])
    tube(bronze,.013,[(0,.26,.25),(0,.359,.25)])
    tube(iron,.013,[(-.048,.362,.25),(.048,.362,.25)])
    lathe(shell,0,.6,0,[(0,0),(.073,0),(.083,.012),(.111,.036),(.114,.077),(.091,.118),(.074,.131),(.083,.143),(0,.165)])
    ring(blue,0,.746,0,.082,.006)
    ring(red,0,.623,0,.1,.004)
    dot(gold,0,.773,0,.02,.018,.02)
    tube(shell,.02,[(.087,.655,0,.037),(.13,.667,0,.032),(.164,.716,0,.02),(.193,.731,0,.019)])
    tube(shell,.013,[(-.075,.721,0),(-.143,.73,0),(-.168,.711,0),(-.16,.672,0),(-.122,.64,0),(-.084,.638,0)])
    for i in range(9):
        a=tau*i/9
        dot(blue,sin(a)*.11,.672,cos(a)*.11,.013,.024,.013,6)
    part('Samovar with porcelain teapot')
    # Cast oval salver and two tea glasses in flared holders by the sink.
    place(8.842,.936,-3.514,.045)
    lathe(copper,0,0,0,[(0,0),(.211,0),(.255,.02),(.258,.034),(.246,.031),(.213,.014),(0,.012)],32)
    ring(rim,0,.034,0,.255)
    for x,z in [(-.09,.025),(.08,-.067)]:
        lathe(shell,x,.013,z,[(0,0),(.048,0),(.087,.009),(.086,.015),(.064,.013),(0,.006)],18)
        ring(blue,x,.026,z,.079,.003,16)
        lathe(glass,x,.024,z,[(0,0),(.042,0),(.044,.014),(.033,.039),(.04,.085),(.047,.143),(.05,.152),(.046,.152),(.035,.082),(.029,.044),(.023,.016),(0,.016)],16)
        lathe(liquor,x,.024,z,[(0,.015),(.033,.018),(.029,.043),(.038,.103),(.041,.122),(0,.123)],16)
        for h,r in [(.047,.04),(.101,.04),(.173,.05)]:
            ring(gold,x,h,z,r,.003,16)
        for j in range(8):
            a=tau*j/8
            tube(gold,.002,[(x+.039*sin(a),.047,z+.039*cos(a)),(x+.035*sin(a+.32),.072,z+.035*cos(a+.32)),(x+.039*sin(a),.101,z+.039*cos(a))],4)
        tube(gold,.005,[(x+.038,.102,z),(x+.065,.12,z),(x+.082,.11,z),(x+.08,.078,z),(x+.04,.05,z)])
    lathe(blue,.085,.014,.111,[(0,0),(.047,0),(.055,.014),(.063,.066),(.068,.076),(.065,.084),(.021,.107),(0,.107)],16)
    dot(rim,.085,.129,.111,.011,.012,.011)
    part('Tea glasses on a copper tray')

    # Hanging hand-hammered copperware above the east worktop
    place(9.734,1.97,-1.435,-pi/2)
    tube(bronze,.017,[(-1.28,0,0),(1.2,0,0)])
    for x in [-1.23,1.15]:
        tube(gold,.023,[(x,0,-.116),(x,0,.015)])
    for i,(x,r) in enumerate([(-.799,.122),(-.529,.103),(-.15,.202),(.326,.157),(.756,.14)]):
        h=-.28-r+.028*(i%2)
        tube(gold,.009,[(x,-.086,.034),(x,.0,.035),(x,.033,.016),(x,.02,-.023),(x,-.038,-.023)])
        tube(iron,.016,[(x,-.05,.03),(x,h+r,.035)])
        # Shallow bowls seen from their ringed bases
        def dish(m,profile):
            prev=None
            for radius,z in profile:
                row=[vert((x+radius*cos(a),h+radius*sin(a),z),m) for a in [tau*j/24 for j in range(24)]]
                if prev:strip(m,prev,row)
                prev=row
        dish(copper if i%2==0 else tin,[(r,.012),(r,.026),(r*.89,.038),(r*.77,.106),(r*.71,.119),(.001,.12)])
        dish(gold,[(r+.005,.012),(r+.005,.027),(r-.002,.027)])
        dish(bronze,[(r*.61,.12),(r*.61,.127),(r*.56,.127),(r*.56,.12)])
    part('Hanging copperware')
    meshes=list(scene.objects)
    with bpy.context.temp_override(scene=scene,view_layer=scene.view_layers[0]):
        bpy.ops.object.select_all(action='SELECT')
        bpy.ops.export_scene.gltf(filepath=str(folder/'objects.glb'),use_active_scene=True,use_selection=True,export_vertex_color='ACTIVE',export_animations=False,export_yup=True)
    for name,p,target in [('Kettle',(-2.87,1.47,-2.48),(-3.1,1.305,-3.47)),('Copper',(7.46,1.61,-2.31),(9.35,1.36,-2.51))]:
        camera=obj(name,bpy.data.cameras.new(name))
        def locate(o,p,target):
            o.location=Vector((p[0],-p[2],p[1]))
            o.rotation_euler=(Vector((target[0],-target[2],target[1]))-o.location).to_track_quat('-Z','Y').to_euler()
        locate(camera,p,target)
        camera.data.lens=48
        if name=='Kettle':scene.camera=camera
        for i,col in enumerate([(1,.78,.58),(.6,.81,1)]):
            light=obj('Studio',bpy.data.lights.new('Softbox','AREA'))
            locate(light,(target[0]+(-.8 if i else .3),target[1]+.55,target[2]+(-.5 if i else .64)),target)
            light.data.energy=19 if i else 24
            light.data.color=col
            light.data.size=.86
    scene.world=bpy.data.worlds.new('Slate')
    scene.world.color=(.115,.115,.115)
    scene.render.engine='CYCLES'
    scene.cycles.samples=6
    scene.render.resolution_x=720
    scene.render.resolution_y=480
    scene.render.resolution_percentage=100
    for o in scene.objects:o['winter_prop']=True
    bpy.data.libraries.write(str(folder/'metalwork.blend'),{scene},fake_user=True,compress=True)
    print('Saved winter metalwork',scene.name)
    return scene
win=bpy.context.window
prev=win.scene
old=[s for s in bpy.data.scenes if s.get('winter_objects')==str(root)]
try:
    build()
    for s in old:
        if s!=prev and all(o.get('winter_prop') for o in s.objects):
            owned=list(s.objects)
            bpy.data.scenes.remove(s)
            for o in owned:
                if not o.users:bpy.data.objects.remove(o)
finally:
    win.scene=prev


