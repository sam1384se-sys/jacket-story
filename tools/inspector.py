"""Blender construction script. Game coordinates are metres, Y up, +Z forward.
Execute in Blender, or run blender --background --python tools/inspector.py.
The only files read to build the model are the Python sources in tools/.
"""
import bpy, math, random
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from math import sin, cos, pi, tau, sqrt
from pathlib import Path

root = Path(__file__).resolve().parents[1]
rng = random.Random(217)
pts, polys, colors, coats, weights, bones = [], [], [], [], [], {}
bone, finish = "hips", 0

def pivot(name, parent, x, y, z):
    global bone
    bones[name] = (parent, (x, -z, y))
    bone = name

def rgb(code):
    return tuple(((int(code[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4))

def point(v, c, k=1):
    x,y,z = v
    pts.append((x, -z, y))
    colors.append(tuple(a*k for a in rgb(c)))
    weights.append(bone(*v) if callable(bone) else {bone:1})
    return len(pts)-1

def face(*f):
    polys.append(f)
    coats.append(finish)

def link(rings, closed=True, cap=True):
    n = len(rings[0])
    for lo,hi in zip(rings,rings[1:]):
        for i in range(n if closed else n-1):
            j=(i+1)%n
            face(lo[i], lo[j], hi[j], hi[i])
    if cap:
        face(*rings[0][::-1])
        face(*rings[-1])

def spow(t,p):
    return math.copysign(abs(t)**p,t)

def shell(c, profile, n=18, center=0, p=1, warp=None, ruffle=0):
    """Horizontal rings. Heights, widths, depths and forward offsets in metres."""
    rings=[]
    for i,rec in enumerate(profile):
        y, w, d, z = rec[:4]
        x = rec[4] if len(rec)>4 else center
        shade = rec[5] if len(rec)>5 else 1
        row=[]
        for j in range(n):
            a=tau*j/n
            k=1+ruffle*(sin(a*5+y*19)+.65*cos(8*a-y*39))
            v=(x+w*k*spow(sin(a),p), y, z+d*k*spow(cos(a),p))
            row.append(point(warp(*v,a,i) if warp else v,c,shade))
        rings.append(row)
    link(rings)

def bead(c,x,y,z,w,h,d,n=10,m=7,p=1,r=0):
    rings=[]
    for i in range(m):
        a=((i+.08)/(m-.84)-.5)*pi
        row=[]
        for j in range(n):
            b=tau*j/n
            u=w*spow(sin(b)*cos(a),p)
            v=h*spow(sin(a),p)
            row.append(point((x+cos(r)*u-sin(r)*v, y+sin(r)*u+cos(r)*v,z+d*spow(cos(b)*cos(a),p)),c))
        rings.append(row)
    link(rings)

def tube(c,path,r=.005,n=7):
    """Parallel-transport a bevel along a path with optional width profile."""
    rows=[]
    centers=[Vector(o[:3]) for o in path]
    for i,P in enumerate(centers):
        t=(centers[min(i+1,len(path)-1)]-centers[max(0,i-1)]).normalized()
        if i==0: u=t.orthogonal()
        v=t.cross(u).normalized()
        u=v.cross(t).normalized()
        radius=path[i][3] if len(path[i])>3 else r
        rows.append([point(P+radius*(cos(tau*j/n)*u+sin(tau*j/n)*v), c) for j in range(n)])
    link(rows)

def ease(a,b,x):
    t=max(0,min(1,(x-a)/(b-a)))
    return t*t*(3-2*t)

def hinge(parent, child, a, b):
    def blend(x,y,z):
        t=ease(a,b,y)
        return {parent:1-t, child:t}
    return blend


def include(name):
    path=root/'tools'/name
    exec(compile(path.read_text(encoding='utf-8-sig'), str(path),'exec'),globals())

if globals().get("BUST_ONLY",False):
    pivot('hips',None,0,.92,0)
    pivot('chest','hips',0,1.02,0)
else:
    include('winter_body.py')
mark=len(pts)
include("portrait.py")
print('Body and head vertex counts:',mark,len(pts)-mark)
include("atelier.py")

