"""Parametric portrait sculpt in millimetres above the point of the chin.
Horizontal sections are (height, half width, anterior, lateral, posterior).
The front, three-quarter smile and lectern photographs inform the drawn
landmarks. No camera projection or photograph is used in the material.
"""
from functools import lru_cache
from math import exp,asin,atan2
H=1.527
R=random.Random(857)
def unit(x,y,z): return (x*.001,H+y*.001,z*.001)
def g(t): return exp(-t*t)
def ga(x,y,w,h): return g(x/w)*g(y/h)
def bound(t): return max(0,min(1,t))
def lerp(a,b,t):return a+(b-a)*t
def shade(a,b,t):return tuple(lerp(u,v,bound(t)) for u,v in zip(a,b))
def tone(a,t):return tuple(bound(v*t) for v in a)
def vertex(v,c):
    index=point(unit(*v),'FFFFFF' if isinstance(c,tuple) else c)
    if isinstance(c,tuple): colors[index]=c
    return index
def stroke(col,path,r=0.5,n=5):
    tube(col,[(*unit(*q[:3]),(q[3] if len(q)>3 else r)*.001) for q in path],n=n)
def oval(col,x,y,z,w,h,d,n=16,m=11,r=0):
    bead(col,*unit(x,y,z),w*.001,h*.001,d*.001,n,m,1,r)

def curve(rows,y):
    # Cubic Hermite with shape-preserving slopes at local extrema.
    if y<=rows[0][0]:return rows[0][1:]
    if y>=rows[-1][0]:return rows[-1][1:]
    j=1
    while y>rows[j][0]:j+=1
    a,b,c,d=rows[max(0,j-2)],rows[j-1],rows[j],rows[min(len(rows)-1,j+1)]
    delta=c[0]-b[0]
    t=(y-b[0])/delta
    def slope(a,b,c,k):
        if a==b:return (c[k]-b[k])/(c[0]-b[0])
        if c==b:return (b[k]-a[k])/(b[0]-a[0])
        v=(b[k]-a[k])/(b[0]-a[0])
        w=(c[k]-b[k])/(c[0]-b[0])
        return (2*v*w/(v+w)) if v*w>0 else 0
    return tuple(lerp(b[k],c[k],t*t*(3-2*t))+delta*t*(1-t)*((1-t)*slope(a,b,c,k)-t*slope(b,c,d,k)) for k in range(1,len(a)))
sections=[
 (0,10,117,105,95),(4,33,133,91,54),(11,54,145,73,9),
 (23,69,151,51,-24),(40,86,150,29,-48),(60,96,149,19,-72),
 (79,102,148,15,-91),(105,106,145,11,-104),(130,110,141,7,-111),
 (151,111,136,4,-117),(166,108,135,2,-119),(186,106,141,1,-120),
 (208,108,139,0,-118),(236,108,135,0,-109),(259,103,126,0,-99),
 (279,95,111,0,-87),(294,81,92,0,-70),(305,61,72,0,-51),
 (311,39,49,1,-32),(314,15,21,2,-13),(314.6,3,7,3,0)]
nose=[
 (90,0,9,0),(95,6,9,1),(100,23,13,5),(104,34,16,12),
 (110,43,19,17),(118,43,18.75,14),(126,37,16,6),(136,30,15,1),
 (156,19,14,0),(174,10,15,0),(190,3,15,0),(207,0,18,0)]
section=lru_cache(None)(lambda y:curve(sections,y))
nasal=lru_cache(None)(lambda y:curve(nose,y))
def line(u):return 77.3+10.9*(u/46)**2.1-.85*g(u/6)
def lid(u,s):
    t=(u-43.25)/20.6
    f=bound(1-t*t)
    y=160.5+1.15*s+.65*t+.63*sin(t*3.1)
    return y+4.75*f**.79-.93*t*f,y-3.45*f**.83+.35*t*f
def smilex(y):return 28+24*ease(124,67,y)
def skin(x,y):
    u=abs(x)
    w,f,m,_=section(y)
    q=bound(u/w)
    # Frontal planes flatten at midface, leaving distinct vertical temples.
    z=m+(f-m)*(max(0,1-q**2.25))**(.5-.105*ga(y-143,0,113,1))
    fade=1-ease(.81,1,q)
    s=-1 if x<0 else 1
    i=y-1.15*s
    # Orbit, cheek pads, canthus, supraorbital ridges and glabella.
    a=-11.8*ga(u-44,i-162,29,17)-3.2*ga(u-86,y-177,14,25)
    a+=16.65*ga(u-52,i-130,30,21)+5.2*ga(u-72,i-104,22,32)
    a+=8.15*ga(u-42,i-177-4*sin(.068*(u-21)),32,9)+2.5*ga(u,y-180,13,16)
    a+=5.5*ga(u-42,i-150,22,6)-2.4*ga(u-40,i-143,24,3.7)
    a-=2.1*ga(u-7.5,y-191,2.4,11)
    # Broad bridge, rounded tip, lobule and alar folds.
    d,width,wing=nasal(y)
    a+=d*g(u/width)+wing*g((u-22)/8.5)
    a-=2.2*ga(u-29,y-110,2.8,8)
    a+=2.7*ga(u,y-107,10,9)-4.5*ga(u-15,y-103,6,3.2)
    a+=1.56*ga(u-6,y-92,3.7,7)-1.1*ga(u,y-93,2.9,6)
    # Perioral mound, philtrum, smile trough and chin pad.
    t=y-line(u)
    a+=4*ga(u-20,y-87,25,17)+3.6*ga(u,t-6.1,30,4.4)
    a+=5.8*ga(u,t+6.3,28,5.1)-2.5*ga(u,t,41,2.5)
    a-=4.8*ga(u-44,y-85,7,6)+2.8*ga(u,y-56,26,6)
    a+=4.4*ga(u,y-32,32,14)
    dx=u-smilex(y)
    a+=(-2.9*g(dx/3.5)+4.2*g((dx-7)/10))*g((y-98)/22)
    a-=3.5*ga(u-88,y-77,17,34)
    for k in range(3):
        curveY=210+13.3*k+6*(u/75)**2+1.6*sin(.105*x+1.4*k)
        a-=.48*ga(x,y-curveY,65,1.8)
    return z+fade*a
baseCol=rgb('D6A27D')
def pigment(x,y):
    u=abs(x)
    t=y-line(u)
    v=shade(baseCol,rgb('E3AF7F'),.32*g((y-214)/72)+.14*g(u/24))
    v=shade(v,rgb('B77B61'),.62*ga(u-54,y-127,27,19)+.68*ga(u,y-113,28,15))
    v=shade(v,rgb('966048'),.72*ga(u-43,y-160,28,21))
    v=shade(v,rgb('A45542'),.56*ga(u,t,37,8))
    # Salt-and-pepper shadow, denser below the chin and along the jaw.
    density=bound(.94*ease(71,23,y)+.63*ease(51,95,u)*ease(130,61,y)+.54*ga(u-21,y-92,22,6))
    v=shade(v,rgb('948579'),density*.86)
    v=tone(v,1-.28*ga(u-smilex(y),y-92,3,23)-.19*ga(u-42,y-142,22,3)-.19*ga(u,y-57,26,5))
    return tone(v,.987+.041*R.random()+.014*sin(x*1.1)*cos(y*.54))
def expression(x,y,z):
    x*=1000;y=(y-H)*1000
    u=abs(x)
    s='R' if x>0 else 'L'
    lip=.77*ga(u-39,y-83,16,12) if z>.089 else 0
    jaw=.88*ease(82,60,y)*ease(.065,.115,z)
    brow=.48*ga(u-42,y-181,26,8)*ease(.065,.115,z)
    return {'head':1-jaw-lip-brow,'jaw':jaw,'corner'+s:lip,'brow'+s:brow}
# Skin across the nape, the jaw hinge and the collar.
finish=2
pivot('head','chest',0,1.519,.012)
bone=hinge('chest','head',1.469,1.569)
shell('BC8061',[(1.36,.063,.065,.007),(1.43,.070,.076,.01),(1.49,.077,.081,.013),
    (1.526,.076,.084,.013),(1.562,.078,.092,.012),(1.617,.082,.095,0),(1.655,.076,.071,-.001)],36)
pivot('jaw','head',*unit(0,75,126))
for s,side in [(-1,'L'),(1,'R')]:
    pivot('corner'+side,'head',*unit(42*s,84,138))
    pivot('eye'+side,'head',*unit(43*s,160.5+1.15*s,124))
    pivot('brow'+side,'head',*unit(44*s,181,137))
bone=expression
# Concentrate sampling at nose, eyelids and mouth, away from the back.
heights=[0,1.5,4,7]+list(range(10,59,3))+list(range(59,95,2))+list(range(95,129))+list(range(129,191,2))+list(range(191,300,4))+[302,305,308,311,313,314,314.6]
rows=[]
for y in heights:
    w,f,m,b=section(y)
    row=[]
    for j in range(128):
        a=(j-48)*pi/96 if j<96 else pi/2+(j-96)*pi/32
        # Slight concentration of meridians towards the centre of the face.
        if j<96:a*=.72+.28*(a/(pi/2))**2
        x=w*sin(a)
        z=skin(x,y) if j<96 else m+(m-b)*cos(a)
        c=pigment(x,y) if j<96 else baseCol
        row.append(vertex((x,y,z),c))
    rows.append(row)
link(rows)
# Curves lie on the sculpt, with tapered ends and a narrow highlight next to
# the crease. All dimensions below are millimetres.
def wrinkle(path,col,rad,depth=.32,n=5):
    stroke(col,[(x,y,skin(x,y)+depth,max(.04,rad*(sin(pi*j/(len(path)-1))**.45))) for j,(x,y) in enumerate(path)],n=n)
def strip(fn,items,levels,c):
    rows=[]
    for j in range(levels+1):
        row=[]
        for i in range(items+1):
            t=i/items
            v=fn(t,j/levels)
            row.append(vertex(v,c(t,j/levels) if callable(c) else c))
        rows.append(row)
    link(rows,False,False)
def samples(n):return [i/(n-1) for i in range(n)]
# Nasal vestibules, asymmetric folds from the bridge to the tip.
bone='head'
for s in [-1,1]:
    def nostril(t,v):
        x=s*(9+14*t)
        y=102.6+3.1*sin(pi*t)-1.4*t+4.4*(v-.5)*sin(pi*t)**.64
        return (x,y,skin(x,y)+1.08)
    strip(lambda t,v:nostril(t if s==1 else 1-t,v),12,3,lambda t,v:shade(rgb('341E1A'),rgb('744033'),v*.66))
    for sign,cc,rr in [(-1,'A76751',.49),(1,'DB9977',.49)]:
        path=[(s*(8+16*t),102.1+3.13*sin(t*pi)-t+sign*2.7*sin(pi*t)) for t in samples(12)]
        wrinkle(path,cc,rr,.76)
    wrinkle([(s*(24+5.1*sin(pi*t)),102+t*16) for t in samples(13)],'915643',.6,.68)
    wrinkle([(s*(29+2.7*t),112+5*t) for t in samples(6)],'AC6D59',.32)
# Smile. A darker, recessed ribbon separates the lips. Shape and small
# incisor highlights follow the curve, with the corners attached to cheeks.
def lips(t,v,part):
    r=t*2-1; x=45.4*r; u=abs(r); h=(1-r*r)**.85
    gap=6.7*h
    base=line(abs(x))+.85*r
    if part==0:
        y=base+gap*(v-.5)
    elif part==1:
        y=base+.5*gap+(7.1-1.6*g(x/6))*h*v
    elif part==2:
        y=base-.5*gap-9.2*h*(1-v)
    else:
        y=base+gap*(.5-(1-v)*.68)
    d=skin(x,y)
    zz=skin(x,base)+4.2*h
    if part==0: z=zz+.94
    elif part==1: z=lerp(zz+1.6,d+.32,v)+1.55*sin(pi*v)*h
    elif part==2: z=lerp(d+.35,zz+1.55,v)+1.85*sin(pi*v)*h
    else:z=zz+1.5
    return (x,y,z)
bone=expression
strip(lambda t,v:lips(t,v,0),42,4,'48241D')
strip(lambda t,v:lips(t,v,1),44,5,lambda t,v:shade(rgb('884734'),rgb('C58669'),v))
strip(lambda t,v:lips(t,v,2),44,5,lambda t,v:shade(rgb('E5957E'),rgb('984E41'),v*v))
for i in range(8):
    a=[.105,.178,.27,.39,.5,.61,.73,.822,.895]
    strip(lambda t,v:lips(lerp(a[i]+.002,a[i+1]-.002,t),v+.08*(1-v)*abs(t*2-1)**3,3),5,2,
      lambda t,v:shade(rgb('ECD9BD'),rgb('AB8069'),.54*v+.25*abs(2*t-1)+.46*(abs(i-3.5)/4)**2))
for s in [-1,1]:
    wrinkle([(s*(42.2+3.5*t),88-8*t) for t in samples(8)],'783F33',.84,.85)
    wrinkle([(s*(smilex(118-49*t)+.25*sin(8*t)),118-49*t) for t in samples(22)],'955B47',.52,.62)
    wrinkle([(s*(smilex(110-52*t)+4),110-52*t) for t in samples(17)],'D99878',.40,.75)
    wrinkle([(s*(49+9*sin(2*t)),92-39*t) for t in samples(12)],'AC7259',.33,.53)
# The corneas follow the canthi in depth. Separate iris, wetline, lashes
# and lids avoid the spherical toy-eye silhouette.
for s,side in [(-1,'L'),(1,'R')]:
    bone='eye'+side
    def cornea(u,y):
        upper,lower=lid(u,s)
        f=bound(1-((u-43.25)/20.6)**2)
        return skin(s*u,y)+1.08+5.3*f*bound(1-((y-161-s)/15)**2)
    def orbit(t,v):
        x=s*43.25+(t*2-1)*20.6
        upper,lower=lid(abs(x),s)
        y=lerp(lower,upper,v)
        return (x,y,cornea(abs(x),y))
    finish=4
    strip(orbit,28,8,lambda t,v:shade(rgb('DAC6AE'),rgb('8F5949'),.76*(2*t-1)**4+.44*v*v))
    for radius,depth,col in [(8.15,.33,'311F1B'),(6.91,.53,'674129'),(4,.78,'160F10')]:
        def iris(t,v):
            x=s*42.1+(t*2-1)*radius
            u=abs(x); upper,lower=lid(u,s)
            y0=161.7+s*1.15
            extent=radius*sqrt(bound(1-(2*t-1)**2))
            y=lerp(max(y0-extent,lower),min(y0+extent,upper),v)
            return (x,y,cornea(u,y)+depth)
        strip(iris,19,6,lambda t,v:tone(rgb(col),1.25-.64*v+.10*sin(t*92)))
    u=42.1-s*2
    oval('FFFAE3',s*u,164+s,cornea(u,164+s)+.95,1.19,1.05,.48,9,6)
    u=42.1+s*2.6
    oval('FFEFD8',s*u,159+s,cornea(u,159+s)+.90,.6,.54,.39,7,5)
    finish=2
    for upper in (True,False):
        def rim(t,v):
            x=s*43.25+(t*2-1)*20.6
            u=abs(x);a,b=lid(u,s)
            f=sin(pi*t)**.62
            edge=a if upper else b
            h=v if upper else 1-v
            y=edge+h*(5.65 if upper else -5.35)*f
            z=lerp(cornea(u,edge)+.69,skin(x,y)+.32,h)+1.29*f*sin(pi*h)
            return x,y,z
        strip(rim,24,4,lambda t,v:shade(rgb('915541'),rgb('D69776'),sin(pi*v)*.81))
        stroke('48291F' if upper else '9B5E4B',[(x,y,z+.30,.19+(.81 if upper else .24)*sin(pi*t)**.44)
           for t in samples(25) for x,y,z in [rim(t,0 if upper else 1)]],n=5)
    bone='head'
    wrinkle([(s*(20+47*t),161+s+10.55*sin(pi*t)**.78+1.7*t) for t in samples(19)],'814936',.66,.47)
    wrinkle([(s*(23+43*t),153+s-6.02*sin(pi*t)+3.27*t) for t in samples(19)],'965641',.56,.52)
    wrinkle([(s*(23+45*t),149+s-6.2*sin(pi*t)+2.71*t) for t in samples(19)],'A8684D',.44,.43)
    wrinkle([(s*(21+27*t),155+s-17*t+1.3*sin(7*t)) for t in samples(12)],'B17254',.38)
    for k in range(5):
        path=[(s*(59+4*abs(k-2)+(22+5*sin(k))*t),153+s+3.4*k+(k-1.8)*4*t+2*sin(5*t+k)) for t in samples(12)]
        wrinkle(path,'9E664F',.38,.53)
        wrinkle([(x,y-1.07) for x,y in path],'E2AB82',.34,.66)
    # Brow hairs, denser at the inner ends, fading into the temples.
    bone='brow'+side
    finish=3
    def brow(t):return 171.1+1.17*s+6.5*sin(pi*t)-1.35*t-3.7*t**3+.52*sin(16*t)
    for k in range(9):
        col=['78675C','463933','584C44','70594B','392E29','4C403C','4B3E38','68584B','9E9581'][k]
        path=[]
        for t in samples(17):
            x=s*(10+66*t+2.66*sin(k*2))
            y=brow(t)+(k-4)*.98*(1-t*t)+.83*cos(k+9*t)
            path.append((x,y,skin(x,y)+1.68+.51*sin(k*2.1),.13+.97*(1-t**3)*(.27+.73*ease(0,.14,t))))
        stroke(col,path,n=5)
    for k in range(69):
        t=R.uniform(0,.92)
        x=s*(10+64*t)
        y=brow(t)-3.78*(1-t)+R.uniform(-2.2,3.6)
        path=[]
        for h in samples(4):
            xx=x+s*h*(4+6*t)
            yy=y+(.82+7.3*(1-t))*h-3.9*t*t*h+1.7*sin(pi*h)
            path.append((xx,yy,skin(xx,yy)+3.0,.38*(1-.91*h)))
        stroke(R.choice(['41372F','615047','A39888','C3B7A7','423932','473F3B']),path,n=3)

bone='head'
finish=2
for k in range(4):
    path=[(x,210+13.3*k+6*(x/75)**2+1.6*sin(.105*x+1.4*k)+.33*sin(.41*x+k))
       for x in range(-72+k*7,74-k*4,4)]
    wrinkle(path,'BB836B',.31,.37)
    wrinkle([(x,y-1) for x,y in path],'E9AE86',.23,.45)
for s in [-1,1]:
    wrinkle([(s*(6.27+4*t+1.12*sin(6*t)),178+26*t) for t in samples(12)],'B07156',.46,.58)
    wrinkle([(s*(12.5+8*t),178+19*t) for t in samples(8)],'AD7454',.43,.57)
    for j in range(3):
        wrinkle([(s*(71+15*t),126+j*4+8*t+2*sin(4*t+j)) for t in samples(8)],'BD8161',.33,.71)
    # Helix, concha, antihelix, lobe and tragus.
    oval('CD8968',s*109,133,18,17,40,15,19,15,-s*.134)
    oval('A05D4B',s*113,135,28,10,26,6,15,10,-s*.154)
    stroke('E1A07B',[(s*x,y,z,r) for x,y,z,r in [(102,144,31,3),(101,158,30,4),(106,168,28,4.2),(116,170,26,4.1),(122,164,26,3.8),(125,152,25,3.6),(124,137,24,3.5),(120,118,22,3),(115,108,25,2.2)]],n=8)
    stroke('D18D6C',[(s*x,y,z,r) for x,y,z,r in [(109,147,32,1),(116,154,33,3),(117,144,34,2),(113,137,35,3.6),(116,120,31,2.3),(110,108,32,2.9)]],n=7)
    oval('DA9771',s*105,125,34,5,9,5,13,9)
    oval('CF8B6B',s*107,101,21,10,11,11,14,9)
# Hair follows the dome in curved tapering locks. Receded temples, swept
# forelock, pale sideburns, dark roots and brighter strands over the parting.
bone='head'
finish=3
def hairline(a):
    a=atan2(sin(a),cos(a))
    edge=curve([(0,283),(.28,285),(.55,278),(.78,265),(.96,243),(1.11,198),
      (1.18,169),(1.27,141),(1.37,164),(1.48,171),(1.61,150),(1.92,101),(2.3,87),(3.15,78)],abs(a))[0]
    return edge+9.6*sin(a*3.86)*g(a/.93)+1.33*sin(23*a)+1.64*cos(16*a)+.8*cos(36*a)
def scalp(a,t,extra=0):
    a=atan2(sin(a),cos(a))
    y=lerp(hairline(a),314.59,sin(pi*.5*t))
    w,f,m,b=section(y)
    x=w*sin(a)
    z=skin(x,y) if cos(a)>0 else m+(m-b)*cos(a)
    v=ease(220,320,y)
    taper=ease(-.04,.26,t)
    amp=extra+taper*(5.1+2.3*v+1.6*cos(a*3+2*t)+.56*sin(14*a-3*t))
    return (x+sin(a)*amp*sqrt(1-v),y+amp*v,z+cos(a)*amp*sqrt(1-v))
def haircolor(a,t):
    # Interspersed ash, pewter and silver, lighter at the temples.
    mix=.16+.11*abs(sin(a))+.075*(1-t)+.18*R.random()
    return shade(rgb('383D45'),rgb('A6A39C'),mix)
rows=[]
for i in range(19):
    t=i/18
    rows.append([vertex(scalp(a,t,-.2 if i==0 else .2),haircolor(a,t)) for a in [tau*j/86 for j in range(86)]])
link(rows,True,False)
face(*rows[-1])
def lock(coords,col,sides=3):
    rings=[]
    for j,(a,t,wide,loft) in enumerate(coords):
        row=[]
        for k in range(sides):
            u=k*2/(sides-1)-1
            q=scalp(a+wide*u,t,loft+(.71 if sides==3 else .22)*(1-u*u))
            row.append(vertex(q,tone(rgb(col),.83+.24*(1-u*u)+.07*sin(j*.7))))
        rings.append(row)
    link(rings,False,False)
pal=['A6A39C','898A86','606064','4D5052','777875','92938D','A9ADA6','6E7271','B5B4AA']
for k in range(292):
    a=k*2.4
    a=atan2(sin(a),cos(a))
    start=R.uniform(-.063,.008) if k<182 else R.uniform(.14,.68)
    end=min(.99,start+R.uniform(.22,.62))
    swept=abs(a)<1.02
    delta=(.85+.22*sin(a*3)) if swept else (-1 if a>0 else 1)*R.uniform(.059,.19)
    if a>.60 and a<1.03:delta*=.12
    if a< -1.05: delta=-.11
    wide=R.uniform(.009,.032)
    coords=[]
    for u in samples(9):
        t=lerp(start,end,u)
        q=a+delta*u*(.68+.54*u)+.011*sin(8*u+k)
        coords.append((q,t,wide*(.035+sin(pi*u)**.73),.15+1.16*sin(pi*u)))
    lock(coords,R.choice(pal))
# Long, fine separated strands over the hairline, with a descending sweep.
for k in range(168):
    a=R.uniform(-1.48,1.52)
    t0=R.uniform(-.106,.094)
    delta=R.uniform(.30,.87) if abs(a)<.89 else -math.copysign(.13,a)
    coords=[]
    end=R.uniform(.3,.63)
    for u in samples(8):
        t=lerp(t0,end,u)
        q=a+u*delta*(.66+.48*u)+.012*sin(k+6*u)
        coords.append((q,t,.0031+.0081*sin(pi*u),.6+2.49*sin(pi*u)))
    lock(coords,R.choice(['C7C4B9','AAA69E','807D78','E6E0CF','555658','989890']),2)
# Tapered silver stubble picks out the cheeks, upper lip, jaw and chin.
# Each strand is a small triangle following the normal of the curved face.
bone=expression
def fleck(x,y,col,width,dx,dy):
    q=sqrt(dx*dx+dy*dy)
    w=width*dy/q
    h=-width*dx/q
    a,b,c=[vertex((u,v,skin(u,v)+d),col) for u,v,d in [(x-w,y-h,.7),(x+w,y+h,.7),(x+dx,y+dy,1.04)]]
    face(a,b,c)
for j in range(6400):
    x=R.uniform(-104,104)
    u=abs(x)
    y=R.uniform(4.5,141)
    if u>section(y)[0]*.987:continue
    hair=bound(.98*ease(63,32,y)+.84*ease(43,96,u)*ease(131,61,y)+.92*ga(u,y-91,36,6.6))
    if abs(y-line(u))<9.5 and u<43: continue
    if R.random()>.87*hair:continue
    col=R.choice(['53504B','685949','877766','B2A28E','B5AB9D','C7B79E','ADA497','BDAC97'])
    fleck(x,y,col,R.uniform(.13,.25),-.005*x+R.uniform(-.8,.8),-R.uniform(.72,2.1))
for k in range(226):
    x=R.uniform(-36,36)
    y=R.uniform(88.7,96.2)+1.7*g(x/10)
    if y<line(abs(x))+7.5:continue
    fleck(x,y,R.choice(['74645B','625A53','BBAF9B','E0CEB3','C7B6A3']),R.uniform(.14,.28),x*.034,-R.uniform(1,2.73))
