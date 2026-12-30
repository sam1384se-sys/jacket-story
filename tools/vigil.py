"""Original stationary group for the alley. Execute in Blender 5 with root set
to the project folder. Author in metres, Y up, facing +Z. No scene edits."""
import bpy, math, random
from math import sin, cos, pi, exp, sqrt
from mathutils import Vector as V, Euler
from pathlib import Path
root=Path(globals().get('root',Path.cwd()))
folder=root/'artifacts/alley'
folder.mkdir(parents=True, exist_ok=True)
(root / 'artifacts/tmp').mkdir(parents=True, exist_ok=True)
rng=random.Random(924)
verts=[]; colors=[]; faces=[]; slots=[]
def soft(a,b,x):
    t=max(0,min(1,(x-a)/(b-a)))
    return t*t*(3-2*t)
def ramp(rows,t):
    for a,b in zip(rows,rows[1:]):
        if t<=b[0]:
            q=max(0,(t-a[0])/(b[0]-a[0]))
            return [x+(y-x)*q for x,y in zip(a[1:],b[1:])]
    return rows[-1][1:]
def srgb(col,g=1):
    return tuple(min(1,((col>>n&255)/255)**2.2*g) for n in (16,8,0))+(1,)
def panel(n,m,fn,col,slot=0,wrap=False,rev=False):
    start=len(verts)
    count=n if wrap else n+1
    for j in range(m+1):
        for i in range(count):
            u=i/n;v=j/m
            x,y,z=fn(u,v)
            verts.append((x,-z,y))
            colors.append(col(u,v) if callable(col) else srgb(col))
    for j in range(m):
        for i in range(n):
            a=start+count*j+i;b=start+count*j+(i+1)%count
            f=(a,b,b+count,a+count)
            faces.append(f[::-1] if rev else f);slots.append(slot)
def oval(p,r,col,slot=0,T=lambda p:p,n=16,m=10):
    def coord(u,v):
        a=u*2*pi;b=(v-.5)*(pi-.0008)
        return T((p[0]+r[0]*sin(a)*cos(b),p[1]+r[1]*sin(b),p[2]+r[2]*cos(a)*cos(b)))
    panel(n,m,coord,col,slot,True)
def cord(points,r,col,slot=0,n=7):
    pts=[V(p) for p in points]
    normals=[]
    for i,p in enumerate(pts):
        axis=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized()
        normal=axis.orthogonal().normalized() if i==0 else (normal-normal.dot(axis)*axis).normalized()
        normals.append((normal,axis.cross(normal)))
    def point(u,v):
        i=round(v*(len(pts)-1))
        a,b=normals[i];s=r[i] if isinstance(r,list) else r
        return pts[i]+s*(a*sin(2*pi*u)+b*cos(2*pi*u))
    panel(n,len(pts)-1,point,col,slot,True)
def stroke(fn,r,col,slot=0,n=12):
    cord([fn(i/n) for i in range(n+1)],[r*(.14+.86*abs(sin(pi*i/n))**.55) for i in range(n+1)],col,slot)
# The eyes are lowered, with the inner ends of the brows lifted.
head=Euler((.186,-.155,.081)).to_matrix()
def H(p):return V((0,1.495,.095))+head@V((p[0],p[1]-.105,p[2]))
profile=[(0,.011,.039),(.006,.028,.059),(.018,.043,.069),(.032,.055,.073),(.054,.065,.076),(.078,.073,.078),(.092,.075,.077),(.11,.076,.077),(.136,.077,.08),(.162,.075,.079),(.19,.069,.067),(.212,.051,.051),(.228,.005,.004)]
def gaussian(x,y):return exp(-x*x-y*y)
def depth(x,y):
    w,d=ramp(profile,y)
    a=abs(x)
    z=d*sqrt(max(.00001,1-(x/w)**2))
    z+=.012*gaussian((a-.044)/.026,(y-.081)/.025)
    z+=.006*gaussian((a-.031)/.024,(y-.127)/.009)
    z-=.007*gaussian((a-.032)/.019,(y-.105)/.011)
    z+=.004*gaussian((a-.03)/.019,(y-.104)/.006)
    z+=.007*gaussian(x/.026,(y-.039)/.017)
    z+=.008*gaussian(x/.017,(y-.016)/.008)
    z+=.016*gaussian(x/.010,(y-.094)/.031)+.018*gaussian(x/.011,(y-.074)/.012)
    z+=.012*gaussian((a-.012)/.008,(y-.069)/.007)
    return z
def skin(u,v):
    y=.228*v
    a=2*pi*u
    x=sin(a)*ramp(profile,y)[0]
    return H((x,y,depth(x,y) if cos(a)>0 else cos(a)*ramp(profile,y)[1]))
def faceTint(u,v):
    y=.228*v;x=abs(sin(u*2*pi))*ramp(profile,y)[0]
    flush=gaussian((x-.045)/.022,(y-.079)/.015)+gaussian(x/.014,(y-.071)/.009)
    hue=srgb(0xc99680,1-.26*gaussian((x-.031)/.023,(y-.097)/.009)-.27*soft(.049,.073,x))
    return (hue[0],hue[1]*(1-.29*flush),hue[2]*(1-.13*flush),1)
panel(104,82,skin,faceTint,1,True)
def feature(x,y,d):return H((x,y,depth(x,y)+d))
for s in [-1,1]:
    oval((s*.009,.066,.089),(.0042,.00165,.0022),0x603e39,1,H)
    # prominent brow and eyelid arcs, under-eye rims and catchlight on tears
    stroke(lambda t:feature(s*(.012+.046*t),.129-.012*t+.002*sin(5*t),.0011),.00275,0x36252a,1)
    stroke(lambda t:feature(s*(.014+.037*t),.105-.0038*sin(pi*t)+.001*t,.0007),.00215,0xab7569,1)
    stroke(lambda t:feature(s*(.014+.039*t),.101-.0035*sin(pi*t)+.001*t,.0021),.00119,0x34222b,1)
    stroke(lambda t:feature(s*(.017+.034*t),.096-.004*sin(pi*t),.0003),.00076,0x986864,1)
    stroke(lambda t:feature(s*(.015+.008*t),.067-.028*t,.00025),.00061,0xb67d6f,1)
    if s<0:
        stroke(lambda t:feature(s*(.041-.003*t+.0008*cos(9*t)),.098-.043*t,.0013),.00093,0xe4b8ad,2)
        oval(feature(-.038,.055,.001),(.00138,.00253,.0014),0xcaa59b,2)
# drawn, slightly parted mouth
for y,c,r in [(.043,0x985862,.00236),(.038,0xb76f78,.00248),(.0405,0x582e39,.00096)]:
    stroke(lambda t:feature(.044*(t-.5),y-.004*(2*t-1)**2-.00094*exp(-((t-.5)/.078)**2),.0019),r,c,1,26)
# Smooth inner headscarf frame
def rim(a,b):
    k=2*pi*a
    return H(((.072+.046*b)*sin(k)*(.92+.13*cos(k)),.102+(.097+.056*b)*cos(k),.045+.018*cos(k)+.025*sin(b*pi)-.08*b**3))
panel(72,10,rim,lambda u,v:srgb(0x3c3941,.49+.59*sin(pi*v)+.15*sin(15*pi*v)),0,True)
cord([rim(i/80,.06) for i in range(81)],.0021,0x655d62)
# The mantle hangs in pleats below the cradle, narrowing to a hood above.
drape=[(0,.31,.221,0,0),(.18,.286,.196,0,0),(.61,.245,.166,0,0),(.93,.25,.191,.016,0),(1.11,.293,.19,.029,0),(1.235,.308,.179,.031,0),(1.303,.28,.181,.025,0),(1.35,.212,.164,.021,0),(1.383,.174,.163,.034,.09),(1.427,.151,.163,.045,.49),(1.49,.134,.149,.058,.764),(1.562,.129,.144,.066,.705),(1.594,.121,.14,.072,.41),(1.613,.113,.131,.063,.03),(1.641,.082,.092,.058,0),(1.657,.046,.062,.056,0),(1.665,.002,.003,.055,0)]
def mantle(u,v):
    y=.023+1.642*v
    w,d,z,cut=ramp(drape,y)
    a=cut+u*(2*pi-2*cut)
    wave=.016*sin(a*13+y*2.2)+.008*sin(25*a-y*5)+.009*cos(8*a+2*y)
    r=wave*(1-.74*soft(.95,1.54,y))*(1-soft(1.535,1.66,y))
    hem=(1-soft(.02,.19,y))*(.021*cos(8*a)+.007*sin(25*a))
    return (.017*sin(y*4)+sin(a)*(w+r),y+hem,z+(d+r)*cos(a))
def dye(u,v):
    y=.023+1.642*v
    w,d,z,cut=ramp(drape,y)
    a=cut+u*(2*pi-2*cut)
    light=.91+.21*sin(13*a+2.2*y)+.11*cos(25*a-5*y)+.07*rng.random()
    light*=.52+.48*soft(0,.19,y)
    return srgb(0x292937,light*(1-.51*gaussian((y-.87)/.23,sin(a)/.8)))
panel(98,65,mantle,dye)
for k in [0,1]:
    cord([mantle(k,i/110) for i in range(110)],.0046,0x38394a)
    cord([mantle(.004 if k==0 else .996,i/110) for i in range(110)],.0023,0x504858)
for k in [.015,.024]:
    cord([mantle(i/140,k) for i in range(141)],.003,0x514955)
for s in [-1,1]:
    oval((s*.112,.05,.118),(.088,.052,.161),0x282127)
    # shoulders to elbows, then underneath the blanket
    pts=[(.17,1.248,.008),(.238,1.187,.061),(.279,1.086,.115),(.285,.994,.168),(.252,.969,.22),(.193,.97,.293),(.126,1.012,.344)]
    cord([(s*x,y-.041*s,z) for x,y,z in pts],[.081,.089,.084,.082,.079,.075,.064],0x282837,0,22)
    for j in range(5):
        t=j/6
        stroke(lambda u:(s*(.112+.185*u),1.065+.215*u-.04*s-t*.18-.068*sin(pi*u),.199-.094*u+.013*sin(pi*u)),.009,0x303041)
    for j in range(4):
        stroke(lambda u:(s*(.11+.132*u),.978-.04*s+.027*sin(2*pi*u)-.013*j,.375-.124*u-.014*j),.008,0x373645)
# The child is still, swaddled in layers. Frost gathers on the knitted edge.
wrap=Euler((-.29,.035,-.345)).to_matrix()
def B(p):return V((-.005,1.115,.302))+wrap@V(p)
def swaddle(u,v):
    a=2*pi*u
    x=-.157+.442*v
    w=ramp([(0,.099),(.12,.119),(.48,.118),(.735,.102),(.87,.089),(.964,.066),(1,.003)],v)[0]
    w+=.004*sin(31*v+4*cos(a))+.004*sin(11*pi*v+3*sin(a))+.002*cos(9*a)
    return B((x,w*sin(a),w*cos(a)))
panel(56,44,swaddle,lambda u,v:srgb(0xa5bec9,.8+.13*sin(31*v+4*cos(2*pi*u))+.06*rng.random()),0,True)
for k in range(4):
    def edge(t):
        a=pi*(t-.5)
        return swaddle(a/(2*pi),.124+.198*k+(.084 if k%2 else -.085)*sin(a))
    stroke(edge,.009,0xcad3d7,0,32)
    stroke(lambda t:V(edge(t))+V((.009,.0,.002)),.0033,0x708b9d,0,32)
oval((-.182,.004,0),(.139,.113,.119),0x95acb8,0,B,32,18)
oval((-.192,.008,.054),(.079,.079,.079),0xceb6ad,1,B,34,20)
# A small, pale profile with closed eyelids under a gathered, turned-out cap.
for s in [-1,1]:
    stroke(lambda t:B((-.201+.003*sin(pi*t),.008+s*(.009+.027*t),.134-s*.001-.008*t**1.5)),.00164,0x594c56,1)
oval((-.188,.007,.131),(.009,.009,.008),0xcfb7ad,1,B)
stroke(lambda t:B((-.170+.001*cos(7*t),-.006+.026*t,.1305-.001*cos(6*t))),.00165,0x9c7479,1)
def hat(u,v):
    t=(u-.5)*pi*1.16
    w=.096+.0018*cos(17*t)
    return B((-.233-.049*v,(w-.015*v)*sin(t),.027+(w-.019*v)*cos(t)))
panel(60,11,hat,0xb1b3b1)
cord([hat(i/65,.02) for i in range(66)],.007,0xb3b7b5,0,9)
# blanket rim around the profile and over the chin
def fold(t):
    a=t*pi*2
    return B((-.196-.082*cos(a),.085*sin(a),.104-.017*sin(a)**2))
cord([fold(i/64) for i in range(65)],.016,0xd2dce1,0,12)
cord([B((-.147+.015*sin(pi*t/32),.094-t*.0055,.078+.057*sin(t*pi/32))) for t in range(33)],.019,0xa9bfc8,0,10)
for i in range(80):
    x,y,z=fold(rng.uniform(.58,.92))
    oval((x,y+.021,z+.003*rng.random()),(.003,.0019,.002),0xe5edf4,n=5,m=3)
# Hands have a thenar mass, separately bent fingers and a contrasting cuff.
for side in [-1,1]:
    anchor=B((.123*side,-.083,.049))
    def hand(p):return anchor+V((p[0]*side-side*p[1]*.32,p[1]+p[0]*.36,p[2]-.016*p[0]))
    oval((0,0,0),(.071,.052,.045),0x37404e,0,hand)
    oval((-.015,.022,.029),(.046,.04,.029),0xaf776d,1,hand)
    for i in range(4):
        k=(i-1.5)*.018
        l=[.069,.086,.092,.086][i]
        cord([hand((k-.019-.023*t,.020+l*t,.034+.027*sin(t*1.97)-.003*t**4)) for t in [0,.23,.48,.71,.91,1]],[.011,.011,.010,.009,.008,.003],0xb97f75,1,10)
        oval((k-.040,.011+l,.059),(.005,.007,.002),0xce978a,1,hand,n=9,m=5)
    cord([hand((.029,.031,.011)),hand((.032,.064,.028)),hand((.019,.085,.042)),hand((.009,.093,.043))],[.021,.018,.013,.006],0xc58b78,1,10)
# Small uneven snow deposits stay off the face.
for i in range(132):
    u=rng.uniform(.15,.85)
    x,y,z=mantle(u,rng.choice([rng.uniform(.783,.816),rng.uniform(.981,.999)]))
    r=rng.uniform(.0008,.0042)
    oval((x,y+.001,z),(r*1.7,r,r),0xb9d0e5,0,n=5,m=3)

# Remove only earlier iterations tagged by this script, never a user's scene.
for old in list(bpy.data.scenes):
    if old.get("project_vigil") and old!=bpy.context.scene and old.name.startswith("The alley | vigil"):
        bpy.data.scenes.remove(old)
scene=bpy.data.scenes.new('The alley | vigil')
scene['project_vigil']=True
mesh=bpy.data.meshes.new('Vigil | swaddling and pleats')
mesh.from_pydata(verts,[],faces)
mesh.update()
data=mesh.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
data.data.foreach_set('color',[v for rgba in colors for v in rgba])
for name,rough in [('Wool',.89),('Complexion',.62),('Dew',.16)]:
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    nodes=mat.node_tree.nodes
    shader=next(n for n in nodes if n.type=='BSDF_PRINCIPLED')
    shader.inputs['Roughness'].default_value=rough
    paint=nodes.new('ShaderNodeVertexColor')
    paint.layer_name='Color'
    mat.node_tree.links.new(paint.outputs[0],shader.inputs['Base Color'])
    mesh.materials.append(mat)
for face,idx in zip(mesh.polygons,slots):
    face.use_smooth=True
    face.material_index=idx
obj=bpy.data.objects.new('The mother | vigil',mesh)
scene.collection.objects.link(obj)
win=bpy.context.window
previous=win.scene
try:
    win.scene=scene
    with bpy.context.temp_override(scene=scene,view_layer=scene.view_layers[0]):
        obj.select_set(True)
        bpy.context.view_layer.objects.active=obj
        bpy.ops.export_scene.gltf(filepath=str(root/'artifacts/tmp/vigil.glb'),use_active_scene=True,use_selection=True,export_vertex_color='ACTIVE',export_animations=False,export_yup=True)
    bpy.data.libraries.write(str(folder/'vigil.blend'),{scene},fake_user=True,compress=True)
    print('Vigil exported',len(verts),len(faces),scene.name)
finally:
    win.scene=previous
