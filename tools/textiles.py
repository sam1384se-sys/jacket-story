"""Original repeatable surfaces for Jacket or Run. Run from repo root.
Dependencies: numpy, opencv-python, pillow. Optional arguments select output names.
All dimensions are in output texels. The initial weave drawings use complex points.
"""
from pathlib import Path
from math import cos, sin, tau, pi
from cmath import phase
import sys
import cv2 as cv
import numpy as np
from PIL import Image, ImageDraw

out = Path(__file__).resolve().parents[1] / 'public' / 'surfaces'
out.mkdir(parents=True, exist_ok=True)
selected = sys.argv[1:]
def need(name): return not selected or name in selected

def save(name, pic, quality=90):
    target = out / (name + '.webp')
    Image.fromarray(np.uint8(np.clip(pic, 0, 255))).save(target, quality=quality, method=5)
    print(name, pic.shape[1], pic.shape[0], target.stat().st_size)

def grid(w, h=None):
    global X,Y,W,H
    W,H = w,h or w
    Y,X = np.indices((H,W),dtype='f')
def sample(data, x, y, interpolation=cv.INTER_CUBIC):
    return cv.remap(data, x.astype('f'), y.astype('f'), interpolation, borderMode=cv.BORDER_WRAP)
def noise(sx=1,sy=None):
    sy = sy or sx
    if sx == sy == 1: return rng.standard_normal((H,W),dtype='f')
    u,v = max(1,round(W/sx)),max(1,round(H/sy))
    return sample(rng.standard_normal((v,u),dtype='f'), X*(u/W), Y*(v/H))
def tint(base, amount, rgb):
    return base + amount[...,None]*np.array(rgb,dtype='f')

def timber(knots):
    # Growth bands flow around knot clusters. Both warp fields and samples wrap.
    u = X + noise(121,46)*3 + noise(51,11)*1.3
    v = Y + noise(190,123)*14 + noise(113,44)*4 + noise(46,27)*.62+noise(17,9)*.26
    figure = 0
    for px,py,r in knots:
        x = ((u-px+W/2)%W-W/2)*.49
        y = (v-py+H/2)%H-H/2
        d2 = (x*x+y*y)/(r*r)
        v -= y*(.60*np.exp(-d2*.09)+.31*np.exp(-d2*.59))
        figure += np.exp(-d2*.62)*(-14+10*np.cos(14*np.sqrt(d2)))-26*np.exp(-d2*4.5)
    warped = noise(232,64)*2 + noise(79,24)*.29
    r = tau*(71*v/H+warped*.32)
    rings = 1-(.5+.5*np.cos(r))**7
    g = 10*(rings-.8) - 5*(.5+.5*np.cos(r*2+.6))**5
    streak = noise(194,28)*10 + noise(158,7)*5 + noise(96,2.1)*5 + noise(35,1.3)*6
    hair = noise(12,1)*5+noise(5,1.2)*3
    fiber = sample(streak+hair, u, v)
    pore = np.maximum(0,-sample(noise(5,1),u,v)-1.12)
    return g + fiber + figure - 12*pore + noise()*3.5

if need('walnut'):
    rng = np.random.default_rng(42)
    grid(768)
    grain = timber([(121,487,15),(542,72,8),(598,66,2.8),(312,283,20)])
    save('walnut',tint([137,88,57],grain,[1.08,.94,.71]),91)
if need('parquet'):
    rng = np.random.default_rng(1447)
    grid(1536)
    grain = timber([(rng.uniform(0,W),rng.uniform(0,H),rng.uniform(7,25)) for _ in range(10)])
    # Alternating cuts ensure adjacent planks differ and both axes tile.
    p = H//12
    floor = np.empty((H,W,3),dtype='f')
    for i in range(12):
        start = rng.integers(0,W)
        length = rng.integers(530,1024)
        for offset,n in [(start,length),(start+length,W-length)]:
            x,y = rng.integers(0,W),rng.integers(0,H)
            board = grain[(np.arange(p)+y)[:,None]%H,(np.arange(n)+x)[None,:]%W]
            if rng.random()>.5: board = board[::-1]
            tone = rng.normal(0,9)
            base = [147+tone,99+tone*.8+rng.normal(0,3.8),65+tone*.6+rng.normal(0,4)]
            strip = tint(base,board,[.98,.94,.83])
            j,k = np.indices(board.shape)
            edge = np.minimum.reduce([j,p-j-1,k,n-k-1])
            strip[edge==0] *= .46
            strip[edge==1] *= .86
            strip[edge==2] *= 1.075
            floor[i*p:(i+1)*p,(np.arange(n)+offset)%W] = strip
    save('parquet',floor,89)

# Motif drawing. Each complex point is a location, each complex displacement a
# scaled local direction, so the same motifs can grow around spirals and lobes.
inky = '#251b2f'
navy = '#142742'
blue = '#204d72'
lake = '#338286'
ice = '#92c6b6'
sage = '#747844'
khaki = '#bbae6e'
milk = '#f6e3b4'
gold = '#dfaa54'
toast = '#b96d3c'
carmine = '#a21c2b'
wine = '#71132b'
blush = '#e69279'
peony = '#cb4435'

S = 2
def set_cloth(w,h,bg):
    global cloth,draw
    cloth = Image.new('RGB',(w*S,h*S),bg)
    draw = ImageDraw.Draw(cloth)
def weave():
    return cv.resize(np.asarray(cloth),None,fx=1/S,fy=1/S,interpolation=cv.INTER_AREA)
def pt(z): return (round(S*z.real),round(S*z.imag))
def lines(pts, col, width=1.5):
    draw.line([pt(z) for z in pts],col,width=max(1,round(width*S)),joint='curve')
def fill(pts,col,edge=None,width=1.4):
    draw.polygon([pt(z) for z in pts],fill=col)
    if edge: lines(pts+[pts[0]],edge,width)
def spot(z,r,col,edge=None,width=1.3):
    draw.ellipse([pt(z-r*(1+1j)),pt(z+r*(1+1j))],col,edge,width=max(1,round(S*width)))
def e(a): return complex(cos(a),sin(a))
def disc(n,tilt=0): return [e(tilt+tau*i/n) for i in range(n)]
def bez(a,b,c,d,t):
    s = 1-t
    return s**3*a+3*s*s*t*b+3*s*t*t*c+t**3*d
def points(a,b,c,d,n=16): return [bez(a,b,c,d,i/n) for i in range(n+1)]
def leaf(z,u,col,edge=inky,vein=None,bend=0,width=1):
    a,b = z+u*(.29+1j*(.32*width+bend)),z+u*(.77+1j*(.18*width+bend))
    c,d = z+u*(.76+1j*(-.28*width+bend)),z+u*(.24+1j*(-.24*width+bend))
    fill(points(z,a,b,z+u,8)+points(z+u,c,d,z,8),col,edge,1.3)
    if vein: lines(points(z,(a+d)*.5,(b+c)*.5,z+u)[:14],vein,1.25)
def bud(z,u,col,edge=inky,base=lake,inside=milk):
    # The outer calyx is mirrored around a colored center.
    for sign in (-1,1):
        a,b = z+.38*u*(1+sign*1j),z+u*(.79+.33j*sign)
        fill(points(z,z+.07j*sign*u,a,b)+points(b,z+.38*u,z+.6*u,z),base,edge,1)
    leaf(z+.30*u,.74*u,col,edge,inside,0,1.44)
def flower(z,r,col,center=gold,edge=inky,n=8,tilt=0,accent=milk):
    if r<6:
        fill([z+(r if i%2==0 else .60*r)*u for i,u in enumerate(disc(n*2,tilt))],col,edge,1)
        spot(z,.35*r,center)
        return
    for v in disc(n,tilt):
        u = r*v
        p = z+u*.14
        w = min(.52,4/n)*1j
        a,b = z+u*(.68+w),z+u*(.68-w)
        path = points(p,z+u*(.32+w*.30),a,z+u*.985,6)+points(z+.985*u,b,z+u*(.32-w*.3),p,6)
        fill(path,col,edge,1.3)
        if r>=11:
            spot(z+u*.65,.098*r,accent)
            if r>18: lines([z+.36*u,z+.59*u],accent,1.3)
    spot(z,r*.362,center,edge)
    if r>=12:
        for v in disc(n,tilt): spot(z+r*.262*v,max(1,r*.05),accent)
        spot(z,r*.145,accent,edge,1.1)

def lotus(z,r,ang,swatch=(milk,blush,carmine,gold,lake,navy)):
    # Layered palmette with two curled lower leaves and concentric lotus scales.
    outer,petals,eye,glint,calyx,edge = swatch
    v = e(ang)*r
    for i in range(-4,5):
        h = i*pi/6
        leaf(z-.13*v,v*e(h)*(1.23-.08*abs(i)),outer,edge,glint,0,1.48)
    for k in (-1,1):
        u = v*k*1j
        a,b = z+u*.93-v*.3,z+u*.47-v*.48
        hull = points(z-v*.78,z+u*.38-v*.82,z+u*.79-v*.87,z+u*.99-v*.26)
        hull += points(a,z+u*.56-v*.56,z+u*.38-v*.25,z)
        fill(hull,calyx,edge)
        lines(points(z-v*.59,z+u*.4-v*.72,z+u*.61-v*.58,z+u*.84-v*.41),glint,1.6)
        leaf(z-.69*v,.31*u-.31*v,outer,edge,None,0,1.45)
    for i in range(-3,4):
        leaf(z-.17*v,.84*v*e(i*.56),petals,edge,glint,0,1.41)
    leaf(z-.60*v,v,eye,edge,None,0,1.46)
    flower(z-.16*v,r*.28,glint,eye,edge,n=6,accent=outer)

def tendril(path,col=khaki,edge=wine,width=2.8):
    if edge: lines(path,edge,width+2.6)
    lines(path,col,width)

def vine(a,b,c,d,n=3,k=1,scale=1,wire=khaki,edge=wine,leaves=(lake,ice,sage,milk),berries=(blush,gold)):
    path = points(a,b,c,d,48)
    tendril(path,wire,edge,2.4*scale)
    for i in range(n):
        t = round((i+.5)*48/n)
        q = path[t]
        deriv = path[t+1]-path[t-1]
        if abs(deriv)<.001: continue
        u = scale*deriv/abs(deriv)
        h = k*(-1)**i
        leaf(q,u*(16+14j*h),leaves[i%2*2],inky,leaves[i%2*2+1],.36*h,.95)
        branch = u*(11-12j*h)
        lines([q,q+branch*.55],wire,1.7)
        bud(q+branch*.42,branch*.78,berries[i%2],inky,leaves[(i+2)%4],milk)
    return path

def scroll(center,r,a,k=1,scale=1,col=milk):
    def curve(t): return center+r*(1-.82*t)*e(a+k*t*tau*1.04)
    path = [curve(i/64) for i in range(65)]
    tendril(path,gold,wine,2.6)
    for i in range(6):
        t = .058+i*.144
        d = curve(t+.01)-curve(t)
        u = d/abs(d)*scale
        side = k*(-1)**i
        leaf(curve(t),u*(17+17j*side)*(1.25-t*.82),[lake,sage,blue][i%3],inky,[ice,khaki,milk][i%3],.24*side,1.15)
    flower(center,r*.25,col,carmine,n=7)

def symmetric_quarter(a):
    x = np.concatenate((a[:,::-1],a),axis=1)
    return np.concatenate((x[::-1],x))

def rug_field():
    set_cloth(600,900,carmine)
    # Quarter repeat. Connected stems orbit the medallion on a red ground.
    paths = [
        (218,371-157j,503+121j,331+147j),(331+147j,208+161j,203+296j,341+308j),
        (341+308j,513+334j,437+522j,264+459j),(264+459j,141+415j,69+497j,117+598j),
        (117+598j,165+726j,283+597j,262+492j),(262+492j,209+321j,48+271j,0+456j),
        (293+93j,339+38j,469+68j,425+197j),(425+197j,380+297j,244+209j,230+330j),
        (230+330j,210+480j,24+377j,31+505j),(31+505j,36+611j,198+505j,197+725j),
        (197+725j,189+791j,2+751j,0+677j),(0+682j,0+608j,137+601j,107+519j),
        (233+200j,298+222j,478+307j,376+400j),(376+400j,302+477j,325+584j,209+577j),
        (209+577j,90+566j,159+438j,95+387j),(180+617j,128+639j,98+709j,75+770j),
        (166+257j,220+358j,357+258j,440+271j),(410+240j,464+199j,446+127j,354+117j)]
    for i,p in enumerate(paths): vine(*p,n=5,k=(-1)**i,scale=1.08 if i<6 else .85,wire=gold if i<6 else khaki)
    for z,r,a,k,col in [(328+68j,69,1.46,1,milk),(391+198j,49,-2.36,-1,peony),
            (304+208j,52,2.64,1,milk),(387+356j,47,-2.34,1,blush),
            (173+353j,58,1.55,-1,ice),(278+396j,58,.93,-1,gold),
            (300+511j,42,-2.71,1,milk),(153+515j,54,1.62,1,blush),
            (61+577j,49,-2.2,-1,gold),(119+693j,48,1.4,1,milk),
            (196+644j,47,1.75,-1,ice),(50+702j,42,1.54,1,milk)]:
        scroll(z,r,a,k,.93,col)
    for z,r,a,sw in [(360,41,0,0),(341+146j,28,2.74,1),(255+279j,31,-1.01,0),
                     (389+285j,27,.02,1),(217+444j,33,.88,0),(88+458j,29,1,1),
                     (264+561j,26,2,0),(0+627j,38,pi/2,0),(162+729j,22,-pi/2,1)]:
        lotus(z,r,a,[(gold,blush,blue,milk,lake,inky),(milk,ice,carmine,gold,blue,inky)][sw])
    for z,r,c in [(402+84j,15,ice),(251+161j,12,blush),(284+334j,15,blush),
                  (340+419j,17,ice),(132+408j,15,milk),(44+515j,13,ice),
                  (229+502j,12,gold),(104+634j,16,ice),(43+670j,11,blush)]:
        flower(z,r,c,carmine,n=7)
    # Fill small gaps in the garden field with delicate sprigs.
    arr = weave()
    available = cv.distanceTransform(np.uint8(np.all(arr==[162,28,43],axis=2)),cv.DIST_L2,5)
    yy,xx = np.where((cv.dilate(available,np.ones((11,11),'uint8'))==available)&(available>11))
    for j,(x,y) in enumerate(zip(xx,yy)):
        if available[y,x]<11 or x>442 or y>742: continue
        r = min(available[y,x]*.72,15)
        q = x+1j*y
        flower(q,r,[ice,milk,blush,gold][j%4],wine,n=6)
        cv.circle(available,(int(x),int(y)),round(2*r+4),0,-1)

def gem(z,a,b,spandrel=False):
    # Scalloped, pointed lozenge with a triple guard and a branching flower ring.
    def point(theta,k):
        x,y = cos(theta),sin(theta)
        amp = (abs(x)**1.39+abs(y)**1.39)**(-1/1.39)
        amp *= 1+.040*cos(8*theta)+.036*cos(16*theta)+.018*cos(32*theta)+.011*cos(64*theta)
        return z+k*amp*(a*x+1j*b*y)
    def plate(k,c):
        fill([point(j*tau/960,k) for j in range(960)],c)
    if not spandrel:
        # A fine chain of outward sprouts ties the inner lozenge to the field.
        buds = [301,245+119j,181+216j,91+295j,10+366j]
        for i,(p,q) in enumerate(zip(buds,buds[1:])):
            path = points(p,p+(q-p)*.55-(13+14j),q-(q-p)*.45-(13+14j),q,32)
            tendril(path,gold,wine,2)
            for k in (6,15,24):
                u = path[k]/abs(path[k])
                leaf(path[k],(13-16j)*u,blue,inky,ice,.24)
                bud(path[k],(14+9j)*u,blush,inky,lake)
            flower(p,11,ice if i%2 else milk,gold,n=7)
    for k,c in [(1.025,inky),(1.013,gold),(1,milk),(.977,wine),(.966,lake),(.938,navy),(.927,milk if spandrel else navy)]:
        plate(k,c)
    for j in range(160):
        t = j*tau/160
        spot(point(t,.969),1.9,milk)
    if spandrel:
        edge,wire,blooms,leaves = toast,blue,(lake,peony,gold,blue),(lake,milk,sage,khaki)
    else:
        edge,wire,blooms,leaves = inky,khaki,(milk,blush,ice,gold),(blue,ice,lake,khaki)
    for j in range(16):
        t = j*tau/16
        s = t+pi/8
        vine(point(t,.81),point(t+.08,.45),point(s-.08,1.04),point(s,.81),
             n=3,k=(-1)**j,scale=.77,wire=wire,edge=edge,leaves=leaves)
        vine(point(t,.81),point(t-.13,.68),point(t+.09,.60),point(t+.18,.58),
             n=2,k=1,scale=.62,wire=wire,edge=edge,leaves=leaves)
        flower(point(t+.21,.82),9,blooms[(j+1)%4],gold,inky,7)
        flower(point(t+.19,.62),10,blooms[j%4],wine,inky,7)
        if j%2:
            flower(point(t,.793),18,blooms[(j//2)%4],carmine,n=9)
        else:
            lotus(point(t,.775),28 if spandrel else 32,t,
                  (blue,ice,carmine,gold,lake,inky) if spandrel else (gold,milk,peony,ice,lake,inky))
    for k,c in [(.576,inky),(.564,gold),(.553,peony),(.524,inky),(.509,navy if spandrel else milk),(.43,lake),(.414,inky),(.399,carmine)]:
        plate(k,c)
    for j in range(32):
        t = j*tau/32
        flower(point(t,.461),9,ice if spandrel else blue,blush,n=7)
        leaf(point(t+.04,.463),point(t+.15,.466)-point(t+.04,.463),khaki,inky)
    for j in range(16):
        t = j*tau/16
        lotus(point(t,.284),16 if j%2 else 21,t,(ice,blue,gold,milk,sage,inky))
    for r,c in [(53,inky),(50,milk),(45,navy),(42,blue)]: spot(z,r,c)
    for d in disc(12): leaf(z+d*7,d*32,milk,inky,gold,0,1.12)
    flower(z,24,peony,gold,n=9)
    flower(z,9,ice,navy,n=7)

def pendulum():
    # A vertically oriented pendant beneath the central medallion.
    for r,c in [(1,inky),(.94,milk),(.87,peony),(.8,navy)]:
        path = [r*x+1j*y for x,y in [(0,330),(27,357),(35,383),(13,412),(19,426),(43,440),
            (52,469),(47,489),(33,495),(25,517),(12,514),(0,542)]]
        fill(path+[-q.conjugate() for q in reversed(path)],c)
    lotus(473j,35,pi/2,(ice,blush,blue,milk,gold,inky))
    flower(418j,12,ice,carmine,n=8)
    flower(533j,12,gold,carmine)
    leaf(537j,27j,milk,inky,lake,0,1.27)
    for k in (-1,1):
        leaf(508j+k*28,31j+k*10,ice,inky,gold,-.3*k)
        leaf(437j+k*33,-16j+k*22,gold,inky,blush,.24*k)

def border_strips():
    bands = [(0,wine),(5,inky),(9,gold),(12,blue),(14,inky),(16,milk),(35,inky),
             (37,lake),(40,gold),(42,inky),(47,wine),(49,navy),(121,wine),(123,inky),
             (127,gold),(130,lake),(133,inky),(135,milk),(154,inky),(156,gold),(159,navy),
             (163,gold),(165,inky),(168,None)]
    for (m,c),(n,_) in zip(bands,bands[1:]):
        x,y,s = 600-m,900-m,n-m
        draw.rectangle([pt(x-s),pt(x+1j*y)],c)
        draw.rectangle([pt((y-s)*1j),pt(x+1j*y)],c)
    for m in [25,144]:
        corner = 600-m+1j*(900-m)
        for u,length in [(1,600-m),(1j,900-m)]:
            count = round(length/28)
            for i in range(count):
                q = corner-u*length*i/count
                v = -u*length/count
                lines(points(q,q+.25*v+.36j*v,q+.75*v-.36j*v,q+v),wine,2)
                leaf(q+.22*v,.49*v-.21j*v,lake,inky,None,-.17)
                leaf(q+.28*v,.55*v+.20j*v,gold,inky,None,.15)
                flower(q,8.5,peony if i%2 else blue,gold,n=6)
        flower(corner,11,peony,gold,n=8)
    for m in [10,44,125,161]:
        corner = 600-m+1j*(900-m)
        for u,length in [(1,600-m),(1j,900-m)]:
            n = round(length/9)
            for i in range(n):
                q = corner-u*length*i/n
                lines([q-u*2-1.6j*u,q+u*1.6+1.6j*u],milk,1.65)
    center = 515+815j
    for u,n,length in [(1,6,515),(1j,10,815)]:
        v = -length*u/n
        for i in range(n):
            z = center+i*v
            for sign in (-1,1):
                d = 1j*v*sign
                tendril(points(z,z+v*.20+d*.36,z+v*.76+d*.36,z+v),khaki,inky,2.4)
                leaf(z+v*.16+d*.14,v*.34+d*.19,lake,inky,ice,.24*sign)
                leaf(z+v*.81+d*.15,-v*.30+d*.17,peony,inky,gold,-.21*sign)
                flower(z+.5*v+.244*d,7,milk,carmine,n=7)
            flower(z+v*.47,12,blush,gold,n=7)
        for i in range(1,n+1):
            z = center+i*v
            if i%2: lotus(z,31,phase(v)+pi/2*(-1)**(i//2),(milk,gold,carmine,ice,lake,inky))
            else:
                for d in disc(10):
                    leaf(z+16*d,d*18,ice,inky,lake,0,1.13)
                flower(z,24,peony,gold,n=10)
                flower(z,10,milk,blue,n=6)
    lotus(center,38,pi/4,(gold,blush,blue,milk,lake,inky))

def rug():
    rug_field()
    pendulum()
    gem(0,255,339)
    gem(434+734j,212,296,True)
    border_strips()
    base = symmetric_quarter(weave())
    grid(1200,1800)
    # Knot displacement, dyed yarn, nap and drift in the handwoven rows.
    x = X + noise(44,131)*.84+noise(4,8)*.26+noise()*.31
    y = Y + noise(177,79)*.55+noise(8,3)*.23+noise()*.19
    base = sample(base,x,y,cv.INTER_LINEAR).astype('f')
    wear = np.clip(.20+noise(145)*.16+noise(51)*.08+noise(6)*.07,0,.7)
    base += (np.array([201,160,119],dtype='f')-base)*wear[...,None]*.33
    thread = noise(54,1.33)*4+noise(1,11)*3+noise(13,2.3)*3
    nap = np.cos(X*2.59+noise(13,6)*.46)*4+np.sin(Y*3.13+noise(99,28)*.78)*7
    value = noise()*7.8+thread+nap+noise(124,30)*3
    save('rug',tint(base,value,[1,.93,.87]),91)

if need('rug'):
    rng = np.random.default_rng(1884)
    rug()


def damask(z):
    mid,fade,tip,rim,deep = '#6e8371','#53746b','#84927a','#486d68','#2c4f53'
    for k in (-1,1):
        for h in (-1,1):
            # Two mirrored lobes of the ogee frame.
            u = k
            v = h*1j
            path = points(z+v*126,z+v*69+u*24,z+v*63+u*117,z+u*127,32)
            lines(path,rim,7)
            lines(path,deep,3)
            lines(path,mid,1)
            for i in range(1,32,2): spot(path[i]*.934+z*.066,1.65,fade)
            for i in range(11,23,4):
                leaf(path[i],path[i+6]-path[i],fade,None,mid,.28*h*k,.70)
            a,b,c = z+v*71,z+v*39+u*70,z+u*84+v*7
            plume = points(a,z+v*46+u*1,b,c,24)
            lines(plume,deep,5)
            lines(plume,fade,3)
            for j in range(3):
                leaf(plume[j*4+3],(30-j*4)*u+v*(15-j*2),fade,deep,rim,h*k*.23,1.06)
            curl = [z+u*(62+(22-15*i/32)*cos(5.5*i/32))+v*(7-(22-15*i/32)*sin(5.5*i/32)) for i in range(33)]
            lines(curl,deep,6)
            lines(curl,mid,3.8)
            spot(curl[-1],4,mid)
            leaf(z+v*12+u*10,34*u+26*v,mid,deep,rim,k*h*.35,1.18)
            leaf(z+u*22,27*u+v*3,fade,None,rim,-k*h*.35,.8)
            leaf(z+u*112,u*12+v*23,fade,None,None,k*h*.3,.86)
        leaf(z+k*30,29*k-18j,mid,deep,rim,.35*k,.88)
        leaf(z+21j+k*6,k*28-31j,fade,deep,tip,.45*k,1.17)
        leaf(z+5j+5*k,k*25-46j,mid,deep,fade,-.37*k,1.03)
        leaf(z+14j+11*k,11*k+30j,fade,deep,mid,-.34*k,.95)
        leaf(z+32j,17*k+21j,mid,deep,rim,-.39*k,1.2)
        leaf(z+k*90-22j,k*12+21j,rim,deep,mid,-.20*k,1.04)
    leaf(z+6j,-64j,mid,deep,deep,0,.92)
    leaf(z+8j,-49j,fade,deep,tip,0,.77)
    leaf(z+14j,55j,mid,deep,fade,0,.57)
    for i in (-1,1):
        spot(z+i*82j,5.6,mid,deep)
        spot(z+i*82j,2.1,tip)
        leaf(z+i*89j,i*18j,fade,deep,mid,0,1.1)
    flower(z+8j,12,mid,rim,deep,8,accent=tip)
    for i in (0,1):
        flower(z+(1 if i else 1j)*128,13,mid,fade,deep,8,accent=tip)

if need('wallpaper'):
    rng = np.random.default_rng(38)
    grid(768)
    set_cloth(W,H,'#375c5c')
    for j in range(-1,8):
        for i in range(-1,5): damask(256*i+128*(j%2)+128j*j)
    base = weave().astype('f')
    strength = np.clip(.77+noise(107)*.075+noise(22,18)*.081+noise(3)*.10+noise()*.135,.1,1.05)
    base = (base-[55,92,92])*strength[...,None]+[55,92,92]
    patina = 4*noise(87)+3*noise(8)+2*noise(23,76)
    flecks = noise()*4+noise(1,14)*2.65+noise(7,1)*1.5
    save('wallpaper',tint(tint(base,patina,[1.3,1,.76]),flecks,[1,1,1]),90)

def ceramic():
    cloud,lapis,pool,teal,night,sun = '#edebd7','#1b4e8d','#50bbb1','#20869b','#102f5e','#daa947'
    set_cloth(384,384,lapis)
    # Four panels form a single rosette. Smaller rosettes at grid corners share
    # their outer petals with the next panel when this repeat is tiled.
    for q,r in [(384+384j,238),(0,211)]:
        for u in disc(8):
            for k in (-1,1):
                p = q+u*.36*r
                b = q+u*(1.16+.42j*k)*r
                path = points(p,q+u*(.68+.13j*k)*r,q+u*(1.02+.11j*k)*r,b,32)
                tendril(path,cloud,night,5)
                for i in range(3):
                    leaf(path[12+i*4],u*(.21+.18j*k)*r*(.88-i*.08),pool,night,cloud,.19*k,1.12)
                for j in range(6):
                    spot(q+u*(.76+.06*j+.05j*k)*r,3,cloud)
                flower(b,.072*r,cloud,sun,night,7,accent=lapis)
            leaf(q+u*r*.53,u*r*.46,pool,night,cloud,0,.77)
            bud(q+u*r*.87,u*r*.28,cloud,night,teal,sun)
        def star(n,a,b,c,w=2):
            fill([q+(a if j%2==0 else b)*r*u for j,u in enumerate(disc(n*2))],c,night,w)
        star(8,.94,.574,cloud)
        star(8,.877,.513,teal)
        star(8,.822,.460,cloud)
        for u in disc(8):
            leaf(q+.336*r*u,u*r*.373,lapis,night,teal,0,.98)
            leaf(q+.319*r*u,u*r*.254,pool,night,cloud,0,1.10)
            spot(q+.59*r*u,.021*r,cloud)
        for u in disc(8,pi/8): leaf(q+.19*r*u,u*r*.22,sun,night,cloud,0,.93)
        star(8,.47,.29,night)
        star(8,.408,.244,pool)
        flower(q,.308*r,cloud,sun,night,8,accent=lapis)
        flower(q,.137*r,lapis,cloud,night,8,accent=cloud)
    for q in (384,384j):
        for u in disc(12):
            leaf(q+u*33,u*110,cloud,night,teal,0,.73)
            leaf(q+u*52,u*67,pool,night,lapis,0,.87)
        flower(q,82,teal,night,night,12,accent=cloud)
        flower(q,57,cloud,sun,night,12,accent=teal)
        flower(q,23,lapis,cloud,night,8,accent=cloud)
    for u in (1,1j):
        q = (216+150j)*u
        if u==1j: q=-q.conjugate()
        flower(q,31,cloud,night,night,9,accent=teal)
        flower(q,13,teal,sun,night,7,accent=lapis)

if need('tile'):
    rng = np.random.default_rng(2107)
    grid(768)
    ceramic()
    base = symmetric_quarter(weave())
    base = sample(base,X+noise(25)*1+noise(5)*.24,Y+noise(24)*1+noise(5)*.24,cv.INTER_LINEAR).astype('f')
    base = cv.GaussianBlur(base,(5,5),.68)
    d = np.minimum.reduce([X%384,Y%384,383-X%384,383-Y%384])
    bevel = d+noise(11)*.4+noise()*.3
    base += (np.exp(-((bevel-7)/3)**2)*14-20*np.exp(-((bevel-4)/2)**2))[...,None]
    grout = np.clip(4.5-bevel,0,1)
    mortar = tint([131,138,130],noise(3)*8+noise()*9,[1,1,1])
    base = base*(1-grout[...,None])+mortar*grout[...,None]
    shine = noise(34)*4.4+noise(5)*2+noise()*2.9
    save('tile',tint(base,shine,[.8,.87,1]),92)
