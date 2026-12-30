"""Second loom for Jacket or Run. Run python tools/loom.py from the repo.
Regenerates only loom-*.webp. Uses the original tools/textiles.py primitives.
Dependencies: Pillow, NumPy, OpenCV. No service or source photographs needed.
"""
from pathlib import Path
from math import cos, sin, tau, pi
import sys
import cv2 as cv
import numpy as np
from PIL import Image

# textiles.py has a CLI, so tell it not to rebuild its own five source maps.
args = sys.argv
sys.argv = [args[0], 'library']
sys.dont_write_bytecode = True
import textiles as t
sys.argv = args

out = Path(__file__).resolve().parents[1] / 'public' / 'surfaces'
rng = np.random.default_rng(5489)
ink, indigo, petrol, emerald = '#1f1b30','#182642','#154859','#20817b'
red, damson, saffron, silk = '#a22b36','#701931','#dfa44c','#f0daa4'
celadon, linen, rose = '#82bab2','#f8eaca','#dd8564'

def star(pos, rx, ry):
    """The central sun and the four quarter medallions share a 12-fold vault."""
    def radial(a,k=1):
        return pos+k*complex(rx*cos(a),ry*sin(a))
    def lobe(a,k):
        r = (1+.036*cos(a*4)+.034*cos(a*12)+.027*cos(24*a)+.007*cos(48*a))
        return radial(a,k*r)
    def plate(k,c):
        t.fill([lobe(i*tau/864,k) for i in range(864)],c)
    for k,c in [(1.025,ink),(1.01,saffron),(.99,petrol),(.962,silk),(.95,indigo)]:
        plate(k,c)
    for i in range(168): t.spot(lobe(i*tau/168,.972),1.75,linen)
    # A twelve-point ivory vault. Fill each arch with mirrored spray motifs.
    for i in range(12):
        a=i*pi/6
        u=t.e(a)
        for side in (-1,1):
            b=a+side*pi/12
            arc=t.points(radial(a,.36),radial(a+.155*side,.62),radial(a-.08*side,.81),lobe(a,.93),24)
            t.tendril(arc,celadon,petrol,2.5)
            t.leaf(arc[16],complex(17,18*side)*u,emerald,ink,silk,.32*side,1.3)
            t.leaf(arc[12],complex(25,11*side)*u,rose,ink,saffron,.31*side,1.3)
            t.leaf(arc[8],complex(15,18*side)*u,emerald,ink,silk,.28*side,1.3)
            path=t.points(lobe(a,.93),lobe(b,.84),radial(b,.87),radial(b,.70),24)
            t.tendril(path,saffron,ink,2.3)
            for j in (6,12,18): t.spot(path[j],3.7,silk,ink)
        t.lotus(radial(a,.79),rx*.118,a,(silk,saffron,red,linen,emerald,ink))
        t.flower(radial(a,.586),15,rose,indigo,ink,8,accent=linen)
        t.flower(radial(a+.2618,.718),21,celadon,red,ink,10,accent=linen)
        t.flower(radial(a+.2618,.807),9,saffron,indigo,ink,6)
    for k,c in [(.554,ink),(.543,silk),(.529,saffron),(.51,ink),(.50,emerald),(.45,silk)]:
        t.fill([radial(tau*j/24,(k if j%2==0 else .693*k)) for j in range(24)],c,ink)
    for i,u in enumerate(t.disc(12)):
        a=i*pi/6
        v=radial(a,1)-pos
        t.leaf(pos+v*.17,v*.258,damson,ink,saffron,0,1.24)
        t.leaf(pos+v*.178,v*.185,red,ink,linen,0,.92)
        t.flower(radial(a+.2618,.252),11,petrol,rose,ink,8,accent=linen)
        t.spot(radial(a,.46),4,linen,ink)
    for scale,c in [(.21,ink),(.197,saffron),(.182,indigo)]: t.spot(pos,rx*scale,c)
    t.flower(pos,rx*.181,silk,red,ink,12,accent=emerald)
    t.flower(pos,rx*.089,saffron,indigo,ink,8,accent=linen)

def make_rug():
    # Keep the rose-garden drawing and carpet guards, replace the pendants,
    # center and corner motifs and shift the dyes toward madder and indigo.
    t.rug_field()
    for j in (45,192,365):
        t.flower(j+703j,12,celadon,damson,ink,7)
    for k,c in [(1,ink),(.95,silk),(.90,emerald),(.84,indigo)]:
        border=[complex(x*k,y) for x,y in [(0,234),(72,271),(47,319),(16,327),(15,351),
            (38,368),(42,387),(57,406),(44,429),(17,439),(0,477)]]
        t.fill(border+[-v.conjugate() for v in reversed(border)],c)
    for p,r in [(318j,18),(353j,12),(452j,11)]:t.flower(p,r,rose,emerald,ink,9)
    t.lotus(401j,34,pi/2,(silk,celadon,red,saffron,rose,ink))
    for j in range(4):
        t.leaf(22+453j+(5+13j)*j,17-19j,emerald,ink,silk,.32)
        t.leaf(19+454j+(5+13j)*j,-12+13j,saffron,ink,red,-.23)
    t.flower(497j,18,silk,red,ink,10)
    star(0,227,283)
    t.gem(443+745j,227,285,True)
    t.border_strips()
    base=t.symmetric_quarter(t.weave())
    t.grid(1200,1800)
    t.rng=rng
    x,y=t.X,t.Y
    # Comb the warp and model different weft tension and dye lots across rows.
    x=x+t.noise(37,130)*.87+t.noise(137,337)*.64+t.noise(3,8)*.16
    y=y+t.noise(180,63)*.81+t.noise(38,11)*.19+t.noise(5,2)*.13
    base=t.sample(base,x,y,cv.INTER_LINEAR).astype('f')
    redArea=np.clip((base[...,0]-base[...,1]-29)/81,0,1)*np.clip((160-base[...,1])/105,0,1)
    base+=redArea[...,None]*np.array([-18,-4,7],dtype='f')
    texture=t.noise(4)*.03+t.noise(25)*.052+t.noise(152)*.046
    worn=np.clip(.09+texture+t.noise(500,8)*.028,0,.38)
    base+=(np.array([192,145,98],dtype='f')-base)*worn[...,None]
    warp=np.sin(tau*x/2.26+t.noise(3,9)*.34)
    weft=np.cos(tau*y/2.81+t.noise(9,3)*.51)
    knots=warp*5+weft*6.2+warp*weft*5.2+t.noise()*5+t.noise(9,1)*4
    pile=2.7*t.noise(1,6)+2.4*t.noise(10,2)+2.4*t.noise(109,27)
    t.save('loom-rug',t.tint(base,knots+pile,[1,.94,.87]),85)
    return cv.resize(cv.cvtColor(base,cv.COLOR_RGB2GRAY),(600,900),interpolation=cv.INTER_AREA)

def soften(h,r):
    n=int(3*r)+1
    return cv.GaussianBlur(np.pad(h,n,mode='wrap'),(2*n+1,2*n+1),r)[n:-n,n:-n]

def surface(name, height, roughness, quality=87):
    """Tangent-space RGB normal, absolute linear perceptual roughness in A."""
    x=.5*(np.roll(height,1,1)-np.roll(height,-1,1))
    y=.5*(np.roll(height,-1,0)-np.roll(height,1,0))
    norm=127.5/np.sqrt(1+x*x+y*y)
    # Quantize only the finish; alpha is stored losslessly in WebP.
    micro=np.clip(np.round(roughness*31),4,31)*(255/31)
    pixels=np.stack((127.5+x*norm,127.5+y*norm,127.5+norm,micro),axis=-1)
    t.save('loom-'+name,np.rint(pixels),quality)

def aligned(name,size):
    source=cv.imread(str(out/(name+'.webp')),cv.IMREAD_GRAYSCALE)
    t.grid(size)
    return cv.resize(source,(size,size),interpolation=cv.INTER_AREA).astype('f')

def carpets():
    dye=make_rug()
    t.grid(600,900)
    high=(dye-soften(dye,4))/90
    yarn=t.noise(1,2)*.088+t.noise(5,1)*.067+t.noise()*.089
    pile=.33*high+.061*t.noise(6,7)+yarn
    surface('pile',pile,.87+.022*t.noise(46,8)-.051*soften(high,1.4),84)

def parquet():
    # Recover joint positions from the actual board courses. Each row has
    # two cuts and wraps across the texture edges.
    a=aligned('parquet',768)
    y=t.Y
    gaps=np.zeros_like(a)
    for r in range(12):
        course=a[64*r+3:64*(r+1)-3].mean(axis=0)
        diff=(np.roll(course,2)+np.roll(course,-2))/2-course
        for _ in range(2):
            cut=int(np.argmax(diff))
            gaps[64*r:64*(r+1),cut]=1
            diff[np.arange(cut-7,cut+8)%768]=-200
    gaps=np.maximum(gaps,(y%64==0)*.77+(y%64==63)*.77)
    seam=soften(gaps,.66)
    pores=(a-soften(a,1.65))/52
    scratch=np.maximum(0,-t.noise(22,1)-1.44)
    h=.40*pores-.62*seam-.11*scratch+.09*t.noise(41,8)+.055*t.noise(9,1)
    finish=.418+.043*t.noise(81,11)+.017*t.noise(46,2)+.066*scratch+.34*seam-.15*soften(pores,.74)
    surface('parquet',h,finish,92)

def wood():
    a=aligned('walnut',512)
    pores=(a-soften(a,1.1))/30
    grain=(a-soften(a,6.3))/37
    scratch=np.maximum(-t.noise(24,1)-1.26,0)
    surface('walnut',.18*pores+.21*grain+.064*t.noise(36,3)-.14*scratch,
        .423-.084*soften(grain,.8)+.048*t.noise(44,13)+.061*scratch,89)

def ceramic():
    a=aligned('tile',512)
    dx=np.minimum(t.X%256,255-t.X%256)
    dy=np.minimum(t.Y%256,255-t.Y%256)
    dist=np.minimum(dx,dy)+.23*t.noise(13)
    rim=np.clip((dist-1.6)/4.3,0,1)
    grout=1-rim*rim*(3-2*rim)
    paint=(a-soften(a,5))/136
    ripple=.077*t.noise(11)+.06*t.noise(5)+.018*t.noise(2)
    glaze=paint*.072-1.05*grout+ripple+grout*.064*t.noise()
    surface('glaze',glaze,.26+.41*grout-.043*soften(paint,1.2)+.023*t.noise(34),90)

def wall():
    a=aligned('wallpaper',512)
    leaf=soften((a-soften(a,6))/29,.63)
    texture=.11*t.noise(3)+.048*t.noise(1,5)+.053*t.noise()
    surface('damask',.34*leaf+texture,.806-.094*leaf+.032*t.noise(24),88)

def knitwear():
    t.grid(256)
    warp=np.cos(tau*t.X/6.4)
    stitch=np.sin(tau*t.Y/8+warp*2.35)
    thread=.13*warp+.108*stitch+.063*t.noise()+.081*t.noise(5)
    surface('twill',thread,.841+.033*t.noise(13)+.035*soften(stitch,1),90)

if __name__=='__main__':
    carpets()
    parquet()
    wood()
    ceramic()
    wall()
    knitwear()
