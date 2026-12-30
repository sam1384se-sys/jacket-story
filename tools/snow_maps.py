"""Seeded material bakes for the courtyard. No input images.

Run python tools/snow_maps.py with NumPy and Pillow. Horizontal UV on the
sky covers a full turn. The ground is an 8 m x 6 m plan viewed from above.
"""
import math
import random
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = Path(__file__).resolve().parents[1] / 'public' / 'surfaces'
gen = np.random.default_rng(1284)
random.seed(1284)
R = random.uniform


def save(name, m, q=85):
    p = OUT / f'snow-{name}.webp'
    if not isinstance(m, Image.Image):
        m = Image.fromarray(np.clip(m, 0, 255).astype('uint8'))
    m.save(p, quality=q, method=5)
    print(p.name, p.stat().st_size)


def field(w,h,cols,rows,levels=5):
    a = np.zeros((h,w), 'f')
    for k in range(levels):
        cells = gen.standard_normal((rows,cols),dtype='f')
        cells[:,-1]=cells[:,0]
        cells[-1]=cells[0]
        a+=np.asarray(Image.fromarray(cells).resize((w,h),Image.Resampling.BICUBIC))*.55**k
        cols,rows=cols*2,rows*2
    return a


def mix(a,b,x):
    t=np.clip(x,0,1)[...,None]
    return a*(1-t)+b*t


def sky():
    w,h=4096,1024
    y,x=np.mgrid[:h,:w].astype('f')
    elevation=70-y*90/h
    high=np.array([4,11,30],dtype='f')
    low=np.array([98,157,196],dtype='f')
    bg=mix(high,low,np.exp(-np.maximum(0,elevation-1)/13))
    clouds=field(w,h,19,23,7)
    glow=np.exp(-((elevation-10)**2)/110)
    bg+=np.clip(clouds-.1,0,2)[...,None]*(.23+glow*.58)[...,None]*[12,16,17]
    for _ in range(2600):
        i,j=int(R(0,w)),int(R(0,h*.65))
        bg[j:j+1,i:i+1]+=R(29,162)
    dx=(x-w*.872)*.95
    dy=y-h*(70-19.5)/90
    d=np.hypot(dx,dy)
    bg+=(np.exp(-d/176)*.68+np.exp(-d/49))[...,None]*[69,118,146]
    # Moon with shadowed maria, a soft aureole and drifting thin cloud.
    albedo=np.clip(clouds*.24+field(w,h,233,62,3)*.65-.1,0,1)
    disk=np.array([245,251,255])-albedo[...,None]*[39,24,16]
    bg=mix(bg,disk,(39-d)*1.5)
    bg-=np.clip(clouds-.78,0,1)[...,None]*np.exp(-d/220)[...,None]*[32,32,28]
    # The Alborz. Each ridge has windward snow on one side and deep gullies.
    for k in range(2):
        ridge=field(w,1,39,2,7)[0]
        a=(10-4*k)+ridge*2.35+np.cos(x[0]*math.tau*9/w)*1.65
        a-=np.exp(-(dx[0]/153)**2)*3
        drift=field(w,h,110,13,6)
        edge=np.clip((a-elevation)*11,0,1)
        rock=np.array([[45,75,107],[22,44,74]][k])
        frosty=np.array([[126,171,205],[61,102,142]][k])
        lit=drift*.51+.22*np.roll(np.gradient(a),1)-.14*(a-elevation)+.77
        band=mix(rock,frosty,lit)
        bg=mix(bg,band,edge)
    out=Image.fromarray(np.clip(bg,0,255).astype('uint8'))
    draw=ImageDraw.Draw(out)
    # Rooftop tanks, aerials and scattered apartment windows in two layers.
    for k in range(2):
        i=0
        while i<w:
            top=int(R(695,766))+k*32
            width=int(R(22,70))*(k+1)
            shade=random.choice(['#203651','#233c5d','#2d4463'] if not k else ['#15243b','#101f32','#182c40'])
            draw.rectangle((i,top,i+width,h),shade)
            draw.line((i,top,i+width,top),'#5a7fa0',2)
            if R(0,1)<.27:
                draw.rectangle((i+3,top-11,i+14,top),shade)
                draw.line((i+5,top-14,i+7,top-33),shade,1)
                draw.line((i,top-31,i+16,top-31),shade,1)
            for col in range(5,width-3,8+4*k):
                for j in range(4):
                    if R(0,1)<.72: continue
                    u,v=i+col,top+6+j*(9+6*k)
                    draw.rectangle((u,v,u+3+k,v+3+k),random.choice(['#d0a570','#ffda96','#5b8aac']))
            i+=width
    save('sky',out,92)


def snow():
    w,h=1536,1152
    j,i=np.mgrid[:h,:w].astype('f')
    x,z=i/192-5,j/192-10
    n=field(w,h,13,17,7)
    fine=gen.standard_normal((h,w),dtype='f')
    # Wind-scoured hollows, fine sparkling grain and pooled lamp light.
    n2=field(w,h,63,82,5)
    tone=211+n*9+n2*6+fine*6
    base=tone[...,None]*[.90,.96,1.05]
    edge=np.minimum.reduce([x+4.9,2.9-x,z+9.9,-4-z])
    pool=np.hypot(np.maximum(abs(x+1.38)-1.59,0),np.maximum(abs(z+7.2)-.84,0))
    trees=np.minimum(np.hypot(x-2.37,z+9.24),np.hypot(x+4.25,z+5.15))
    shadow=np.exp(-pool*6)*.68+np.exp(-trees**2)*.47+np.exp(-edge*4)*.59
    base*=np.clip(1-shadow[...,None],.21,1)
    spots=[(-3.67,-9.41,1.2),(1.05,-9.81,1.27),(-4.77,-6.27,.91)]
    for a,b,r in spots:
        light=np.exp(-((x-a)**2+(z-b)**2)/r**2)
        base=mix(base,base*[1.21,.86,.63]+[34,3,0],light)
    # Alternating boot presses from the house, arcing around the reflecting pool.
    path=[(1.98,-4.05),(1.75,-4.95),(1.33,-5.7),(.96,-6.45),(.83,-7.39),
          (.62,-8.13),(.23,-8.76),(-.59,-8.91),(-1.45,-8.93),(-2.39,-8.78),
          (-3.19,-8.91),(-3.66,-9.57)]
    for n,(a,b) in enumerate(zip(path,path[1:])):
        for u in (0,.5):
            theta=math.atan2(b[1]-a[1],b[0]-a[0])+R(-.12,.12)
            c,s=math.cos(theta),math.sin(theta)
            d=(1 if u else -1)*R(.076,.124)
            X=(a[0]+u*(b[0]-a[0])-d*s+5)*192
            Z=(a[1]+u*(b[1]-a[1])+d*c+10)*192
            where=np.s_[max(0,int(Z)-39):int(Z)+40,max(0,int(X)-39):int(X)+40]
            dx=i[where]-X
            dz=j[where]-Z
            f=dx*c+dz*s+fine[where]*.72
            l=-dx*s+dz*c
            q=np.minimum(np.hypot((f-9)/15,l/10.5),np.hypot((f+16)/9,l/9.3))
            mark=np.clip((1.12-q)*4,0,1)*(56+8*np.sin(f+abs(l)*.46))
            mark+=np.exp(-((q-1)*9)**2)*15
            mark-=np.exp(-((q-1.22)*6)**2)*20
            base[where]-=mark[...,None]*[1.16,.85,.58]*R(.65,1.24)
    save('path',base,79)


def wall():
    w,h=1024,1024
    y,x=np.mgrid[:h,:w].astype('f')
    grain=gen.standard_normal((h,w),dtype='f')
    n=field(w,h,13,21,6)
    p=field(w,h,123,128,4)
    y+=1.2*p+.84*n
    x+=1.1*p-.94*n
    row=np.floor(y/32).astype(int)%32
    x+=(row%2)*51.2
    col=np.floor(x/102.4).astype(int)%10
    y%=32
    x%=102.4
    edge=np.minimum.reduce([x,102.4-x,y,32-y])
    pigment=gen.uniform(.68,1.25,(32,10))[row,col]
    shade=gen.uniform(-1,1,(32,10))[row,col]
    tone=grain*11+p*12+n*6+np.clip((edge-4)*6,-13,0)
    stone=pigment[...,None]*[163,109,84]+tone[...,None]+shade[...,None]*[13,6,-6]
    grout=np.array([99,87,82])+grain[...,None]*11
    wall=mix(grout,stone,(edge-1.3)*.9)
    wall+=np.exp(-((y-3.1)/1.8)**2)[...,None]*np.clip(p+n*.4+.77,0,2)[...,None]*[26,32,41]
    wall-=np.exp(-((y-30)/1.4)**2)[...,None]*29
    save('masonry',wall,83)


def ice():
    w,h=1024,512
    y,x=np.mgrid[:h,:w].astype('f')
    n=field(w,h,11,6,6)
    p=field(w,h,73,28,5)
    edge=np.minimum.reduce([x,w-x,y,h-y])
    center=np.exp(-((x-334)/178)**2-((y-178)/126)**2)
    frost=np.exp(-edge/55)*np.maximum(0,.69+p*.48+n*.24)
    base=np.array([43,102,133])+(n*11+p*6)[...,None]+center[...,None]*[41,62,69]
    out=Image.fromarray(np.clip(mix(base,[209,230,242],frost),0,255).astype('uint8'))
    draw=ImageDraw.Draw(out,'RGBA')
    def crack(u,v,angle,steps,thickness):
        for k in range(steps):
            r=R(5,18)
            angle+=R(-.4,.4)
            a,b=u+r*math.cos(angle),v+r*math.sin(angle)
            draw.line((u,v+2,a,b+2),(6,34,67,48),thickness+1)
            draw.line((u,v,a,b),(201,240,255,int(R(41,143))),thickness)
            if thickness>1 and R(0,1)<.19:
                crack(a,b,angle+R(.59,1.63),random.randrange(3,10),1)
            u,v=a,b
    for _ in range(8):
        u,v=R(0,w),R(0,h)
        for k in range(3): crack(u,v,k*2+R(-.5,.5),random.randrange(9,24),2)
    for _ in range(2050):
        u,v=R(0,w),R(0,h)
        r=R(.28,1.42)
        draw.ellipse((u-r,v-r,u+r,v+r),(201,240,255,int(R(16,87))))
    save('ice',out,87)


def bough():
    # A single real-scale spruce spray, branch root at bottom. Several
    # intersecting sprays create a 3D whorl, no camera-facing trees.
    w,h=512,768
    out=Image.new('RGBA',(w,h))
    draw=ImageDraw.Draw(out)
    draw.line((256,766,249,249,257,17),'#4c3a2a',10)
    for i in range(42):
        t=i/42
        v=747-665*t
        s=1 if i%2 else -1
        du=R(.52,1)*190*s*(1-t**1.8)
        dv=-R(97,161)*(1-t*.54)
        u=254+R(-7,7)
        for k in range(39):
            f=k/39
            x=u+f*du
            y=v+f*dv-math.sin(math.pi*f)*R(0,14)
            for j in (-1,1):
                a=math.atan2(dv,du)+j*R(.12,1.25)
                L=R(14,48)
                tone=random.choice(['#123b38','#275348','#2f6551','#50776a','#144941'])
                draw.line((x,y,x+math.cos(a)*L,y+math.sin(a)*L),tone,random.randrange(2,5))
        if R(0,1)>.25:
            for k in range(23):
                f=R(.01,.94)
                x=u+f*du
                y=v+f*dv-11
                r=R(7,24)
                draw.ellipse((x-r,y-r*.63,x+r,y+r*.73),'#6b8dab')
                draw.ellipse((x-r,y-r,x+r,y+r*.28),random.choice(['#c6daec','#a9c7dc','#d6e5f2']))
    save('spray',out,81)


if __name__=='__main__':
    for f in (sky,snow,wall,ice,bough):
        f()
