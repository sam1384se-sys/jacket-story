"""Tailored quilted winter coat, suit trousers and hiking boots.

Executed by the character builder after defining the mesh and rig helpers.
Dimensions in metres, +Y up, +Z forward. All seam paths follow the panels.
"""

def winter_body():
    global bone, finish
    navy, blue, ink = '263750', '324865', '131D2F'
    piping, thread, slate = '435770', '728294', '334052'
    amber, wine, brass = 'F7872C', '8C3528', 'E3AE68'
    ivory, leather, sole = 'F9F6EE', '442F2D', '171B24'
    sides = ((-1,'L'), (1,'R'))

    def tape(colour, pairs):
        # A narrow shaped strip, two boundaries supplied bottom to top.
        rows = [[point(a,colour),point(b,colour)] for a,b in pairs]
        link(rows,closed=False,cap=False)

    def stitching(path, shade=thread, width=.00085):
        for a,b in zip(path,path[1:]):
            c=tuple(.35*p+.65*q for p,q in zip(a,b))
            tube(shade,[a,c],width,n=4)

    finish=0
    pivot('hips',None,0,.92,0)
    bead('303C51',0,.903,-.01,.196,.109,.137,18,8,.78)
    for s,side in sides:
        x=.097*s
        upper,lower,foot='thigh'+side,'shin'+side,'foot'+side
        pivot(upper,'hips',x,.92,0)
        pivot(lower,upper,x,.505,0)

        def trousers(X,Y,Z):
            high=ease(.421,.59,Y)
            tuck=ease(.28,.155,Y)
            waist=min(high,ease(.48,.881,Y)*(.44+.52*ease(-.06,.08,Z)))
            return {upper:high-waist,lower:1-high-tuck,'hips':waist,foot:tuck}

        def crease(X,Y,Z,a,i):
            # Diagonal folds at the ankle and the rear of the bent knee.
            f=.014*sin(a+.3)*cos(i*1.7)
            return (X,Y+f*(1-ease(.56,.71,Y)),Z)
        bone=trousers
        leg=[(.145,.055,.064,0),(.17,.064,.073,.003),(.19,.068,.071,.003),
             (.201,.066,.073,.002),(.212,.076,.084,-.006),(.225,.074,.082,-.008),
             (.241,.071,.076,-.007),(.26,.078,.081,0),(.289,.069,.077,-.002),
             (.36,.074,.086,-.013),(.41,.074,.082,-.012),(.46,.076,.083,.001),
             (.48,.079,.089,.009),(.497,.076,.09,.014),(.516,.081,.087,.014),
             (.533,.084,.093,.003),(.559,.083,.097,-.002),(.626,.092,.106,-.004),
             (.711,.095,.115,-.004),(.811,.101,.121,0),(.92,.099,.12,-.006)]
        shell(slate,leg,16,x,.88,crease,.014)
        tube('48566D',[(x+s*w,y,z-.007) for y,w,d,z in leg[4:]],.0022,5)
        tube('404F64',[(x,y,z+d) for y,w,d,z in leg[13:]],.0018,4)
        pivot(foot,lower,x,.105,0)
        finish=5
        def toe(X,Y,Z,a,i):
            return X,Y+.012*ease(.119,.202,Z),Z
        # Welt, toe protection, heel, ridged lug sole and padded leather back.
        shell(sole,[(.008,.066,.137,.052),(.017,.072,.143,.052),
                    (.032,.074,.144,.052),(.043,.071,.142,.052)],18,x,.69,toe)
        for j in range(7):
            z=-.068+.038*j
            bead('22242B',x,.008+.01*ease(.12,.2,z),z,
                 .067 if j not in (0,6) else .055,.008,.014,8,4,.34)
        shell('946146',[(.037,.072,.144,.052),(.042,.073,.145,.052),
                        (.049,.071,.142,.052)],18,x,.69,toe)
        shell(leather,[(.044,.07,.14,.052),(.062,.07,.14,.052),(.084,.068,.133,.052),
             (.097,.066,.105,.032),(.123,.063,.087,.007),(.153,.06,.076,.001),
             (.188,.065,.08,-.003),(.208,.063,.077,-.006)],18,x,.79,toe,.006)
        shell('2B2629',[(.163,.066,.079,-.002),(.178,.069,.086,-.002),
             (.199,.07,.086,-.002),(.207,.065,.08,-.002)],14,x,.82)
        tube('705041',[(x+.063*cos(a),.077+.017*sin(a),.102+.066*sin(a))
            for a in [i*pi/12 for i in range(13)]],.0035,6)
        for j in range(4):
            y=.097+j*.021
            z=[.119,.09,.077,.077][j]
            finish=1
            for d in (-1,1):
                bead('977155',x+d*.034,y,z-.004,.007,.006,.005,7,5)
            finish=0
            tube('BF8959',[(x-.035,y,z),(x,y+.01,z+.018),(x+.035,y,z)],.0037,5)

    pivot('chest','hips',0,1.02,0)
    bone=hinge('hips','chest',.86,1.22)
    finish=0
    shell(ink,[(.828,.21,.157,.004),(.844,.224,.165,.004),(.876,.222,.163,.004)],28,p=.867)

    # One continuous panel from left placket, around the back, to right
    # placket. A real V opening at the throat reveals the white shirt.
    stations=[(.848,.218,.16,.004),(.943,.227,.168,.006),
              (1.043,.222,.17,.009),(1.142,.214,.166,.008),
              (1.234,.217,.162,.007),(1.326,.229,.157,.004),
              (1.409,.236,.141,-.002),(1.465,.22,.115,-.006),
              (1.504,.135,.087,-.01)]
    def loft(y):
        j=next((k for k in range(len(stations)-1) if y<=stations[k+1][0]),len(stations)-2)
        a,b=stations[j:j+2]
        t=max(0,min(1,(y-a[0])/(b[0]-a[0])))
        q=(sin(pi*t)**.65)*(.008 if j<6 else .004)
        w,d,z=[u+t*(v-u) for u,v in zip(a[1:],b[1:])]
        return w+q,d+q,z
    def front(x,y):
        w,d,z=loft(y)
        return z+d*max(.001,1-(abs(x)/w)**2.32)**(1/2.32)
    def opening(y):
        return max(.001,min(.108,(y-1.225)*.371))
    levels=[a[0]+t*(b[0]-a[0]) for a,b in zip(stations,stations[1:]) for t in (0,.12,.43,.76,.93)]+[1.504]
    rows=[]
    for i,y in enumerate(levels):
        row=[]
        w,d,z=loft(y)
        cut=math.asin((opening(y)/w)**1.16)
        for k in range(33):
            a=cut+(tau-2*cut)*k/32
            ripple=.0025*sin(6*a+29*y)*sin(a)**2
            X=(w+ripple)*spow(sin(a),1/1.16)
            Y=y+.011*sin(a)**2*sin(y*13)-.018*sin(a)**2*ease(1.40,1.5,y)
            Z=z+(d+ripple)*spow(cos(a),1/1.16)
            tint=(.7,.92,1.08,1.02,.91)[i%5]
            row.append(point((X,Y,Z),navy if y<1.409 else blue,tint))
        rows.append(row)
    link(rows,closed=False,cap=False)
    # Insulated shoulder yoke closes the space below the raised collar.
    shoulder=[]
    for w,d,y in [(.218,.131,1.411),(.205,.118,1.448),(.163,.106,1.472),
                  (.125,.089,1.49),(.1,.078,1.49),(.084,.066,1.454)]:
        shoulder.append([point((w*sin(a),y-.019*max(0,cos(a)),d*cos(a)-.006),navy)
            for a in [.80+(tau-1.6)*k/28 for k in range(29)]])
    link(shoulder,False,False)

    bone='chest'
    # Poplin shirt and folded spread collar, set back from the jacket edges.
    def shirt_z(x,y):
        return front(x,y)-.006+.026*ease(1.369,1.494,y)
    shirt=[]
    for y in [q for q in levels if 1.21<q<1.465]+[1.468]:
        r=[]
        for j in range(13):
            x=(j/6-1)*(opening(y)+.016-.067*ease(1.379,1.468,y))
            h=y-.049*max(0,1-abs(x)/.048)*ease(1.36,1.468,y)
            z=shirt_z(x,y)+.0014*cos(140*x)
            r.append(point((x,h,z),ivory))
        shirt.append(r)
    link(shirt,closed=False,cap=False)
    # Turned shirt band with a recessed inner facing, no flat cap across the neck.
    collar=[]
    for w,d,y in [(.112,.127,1.414),(.105,.118,1.449),(.099,.105,1.483),
                   (.091,.098,1.508),(.084,.095,1.509),(.079,.086,1.487)]:
        collar.append([point((w*sin(a),y-.048*max(0,cos(a))**4,d*cos(a)+.002),ivory)
            for a in [.26+(tau-.52)*k/28 for k in range(29)]])
    link(collar,False,False)
    for y in (1.278,1.358,1.411):
        bead('D0CCC9',0,y,shirt_z(0,y)+.003,.005,.005,.0027,8,5)
    tube('DFE0DF',[(.009,y,shirt_z(.009,y)+.002) for y in levels if 1.237<y<1.41],.0018,5)
    for s,_ in sides:
        def collar_edge(a,b):
            def P(v):
                x,y,z=v
                return (x*s,y,z)
            return (P(a),P(b)) if s>0 else (P(b),P(a))
        tape('F7F9FA',[collar_edge(a,b) for a,b in [
            ((.061,1.384,.169),(.062,1.382,.168)),
            ((.016,1.423,.159),(.077,1.412,.15)),
            ((.033,1.46,.136),(.083,1.456,.117)),
            ((.056,1.489,.089),(.094,1.484,.078)),
            ((.075,1.492,.043),(.099,1.49,.044))]])
        tube('D4D9DD',[(s*x,y,z) for x,y,z in
             [(.061,1.384,.17),(.016,1.423,.16),(.033,1.46,.137),(.056,1.489,.09)]],.0018,5)

    # Curved stand collar, dark exterior, oxblood inner layer, saffron welt.
    def stand(a,t,r):
        return ((.14+r-.016*t)*sin(a),
                1.407+.027*(1-cos(a))+t*(.09-.018*cos(a)),
                (.12+r-.012*t)*cos(a)-.014)
    collarAngles=[.704+(tau-1.408)*k/32 for k in range(33)]
    for c,prof in [(navy,[(0,0),(.4,.014),(.88,.012),(1,.006)]),
                   (wine,[(1,.006),(1,-.005),(.9,-.009),(.1,-.012)])]:
        link([[point(stand(a,t,r),c) for a in collarAngles] for t,r in prof],False,False)
    tube(amber,[stand(a,.978,.007) for a in collarAngles],.0036,6)

    bone=hinge('hips','chest',.86,1.22)
    for s,_ in sides:
        # Flat reinforced zipper tape with a second line of top stitching.
        def line(k,y,d):
            x=s*(opening(y)+k)
            return x,y,front(x,y)+d
        for a,b,c,z in [(0,.028,ink,.003),(.004,.012,wine,.005)]:
            tape(c,[(line(a if s>0 else b,y,z),line(b if s>0 else a,y,z)) for y in levels[:-2]])
        end=stand(s*.704,.978,.007)
        transition=[line(.012,levels[-3],.006),(.102*s,1.493,.083),end]
        tube(navy,[(v[0],v[1]-.007,v[2]-.005) for v in transition],.0078,7)
        tube(amber,[line(.012,y,.006) for y in levels[20:-3]]+transition,.003,5)
        tube('78848C',[line(.0015,y,.007) for y in levels[:-2]]+[end],.0025,5)
        stitching([line(.024,y,.005) for y in levels[:-2]],piping)
        # Slanted handwarmer pockets.
        def welt(i,dx=0,dz=0):
            x=s*(.096+.072*i+dx)
            y=.946+.149*i
            return x,y,front(x,y)+dz
        for c,r,z in [(ink,.012,.002),(piping,.006,.01),('141D2B',.0036,.013)]:
            tube(c,[welt(k/12,0,z) for k in range(13)],r,6)
        stitching([welt(k/14,-.014,.005) for k in range(15)],'596C7E')
        finish=1
        bead(brass,*welt(.94,0,.019),.007,.014,.004,8,5,.65,r=-s*.48)
        finish=0
        tube(amber,[welt(.93,0,.022),welt(.72,.011,.029)],.0035,5)
    finish=1
    for j in range(48):
        y=.855+j*.0078
        z=front(0,y)+.009
        tube('BCC3C6',[(-.0038,y,z),(.0038,y,z)],.00125,4)
    bead('BC8A4F',0,1.23,.184,.01,.015,.006,10,6,.47)
    bead(brass,0,1.21,.19,.007,.019,.004,8,6,.49)
    bead(ink,0,1.207,.194,.003,.008,.0015,7,5,.61)
    # Enamel tricolour on a small gilt base, oriented along the chest.
    bone='chest'
    def flag(u,v,add=0):
        x,y=.112+u,1.36+v-.14*u
        return x,y,front(x,y)+.003+add+.0012*sin(140*u)
    for c,a,b,w,offset in [(brass,-.013,.013,.021,0),('CB2D35',-.0105,-.0035,.018,.001),
         ('FFFAED',-.0035,.0035,.018,.001),('169255',.0035,.0105,.018,.001)]:
        strip=[[point(flag(w*(j/4-1),v,offset),c) for j in range(9)] for v in (a,b)]
        link(strip,False,False)
    bead('BE2932',*flag(0,0,.002),.0025,.0029,.0014,7,5)

    for s,side in sides:
        arm,fore,hand='arm'+side,'fore'+side,'hand'+side
        pivot(arm,'chest',.231*s,1.438,0)
        pivot(fore,arm,.30*s,1.124,0)
        def sleeve(X,Y,Z):
            f=ease(1.207,1.038,Y)
            cap=ease(1.427,1.517,Y)*ease(.31,.17,abs(X))
            return {arm:1-f-cap,fore:f,'chest':cap}
        bone=sleeve
        finish=0
        def ax(y):
            return s*(.303-.072*ease(1.085,1.469,y))
        def fold(X,Y,Z,a,i):
            return X,Y+.009*sin(a+Y*22)+.007*cos(a*2-Y*24),Z
        rings=[]
        for i in range(6):
            for t,b in [(0,-.004),(.17,.002),(.53,.007),(.84,.004),(.95,.001)]:
                y=.881+.093*(i+t)
                w=.058+.026*ease(.897,1.361,y)+b
                rings.append((y,w,w*1.19,0,ax(y),.91+b*25))
        rings.extend([(1.44,.084,.098,0,.232*s),(1.466,.071,.086,0,.219*s),
                      (1.486,.053,.054,0,.206*s),(1.492,.023,.028,0,.198*s)])
        shell(navy,rings,16,p=.91,warp=fold,ruffle=.023)
        tube('475C72',[(x+s*w,y,z-.013) for y,w,d,z,x,*_ in rings[1:-4:2]],.00185,5)
        shell(ink,[(.841,.049,.051,0),(.848,.054,.058,0),(.883,.058,.067,0),
                    (.902,.058,.067,0)],14,.303*s,.91)
        shell('B8592C',[(.86,.055,.062,0),(.865,.056,.063,0)],14,.303*s,.91)
        pivot(hand,fore,.303*s,.851,0)
        finish=5
        x=.303*s
        bead('392C2D',x,.797,0,.036,.064,.054,14,9,.77)
        bead('503938',x+.019*s,.795,-.002,.021,.047,.049,12,7,.68)
        for j in range(4):
            z=.037-.024*j
            h=[.081,.091,.085,.065][j]
            tube('37282C',[(x+.012*s,.77,z,.016),(x+.014*s,.744,z,.015),
                (x+.008*s,.753-h*.56,z,.014),(x-.008*s,.756-h*.9,z,.013),
                (x-.019*s,.757-h,z,.011),(x-.028*s,.762-h,z,.006)],n=8)
            bead('674D47',x+.027*s,.757,z,.008,.012,.01,7,5)
            if j<3:
                tube('79544B',[(x+.04*s,.8,z-.009),(x+.039*s,.78,z-.009),
                     (x+.034*s,.757,z-.009)],.00125,4)
        tube('47322F',[(x-.009*s,.812,.038,.019),(x-.029*s,.785,.048,.019),
             (x-.042*s,.759,.044,.017),(x-.048*s,.738,.036,.014),
             (x-.044*s,.73,.027,.009)],n=8)
    bone,finish='chest',0

winter_body()
