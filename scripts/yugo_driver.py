"""Seated cabbie, in millimetres from the driver's seat centre.

Positive depth runs towards the windscreen. Work in rest space so the
lip contact and shoulder joints agree with the runtime animation rig.
"""
from math import cos, sin, pi, exp, sqrt, copysign
from random import Random

from mathutils import Vector

# Per-island finish IDs packed into TEXCOORD_0.x. The second coordinate
# distinguishes rigid head details from neck and cloth at the same height.
SKIN, LENS, BRASS, HAIR, COTTON, TERRY, BELT, WOOD = range(8)
UP = Vector((0, 1, 0))
FRONT = Vector((0, 0, -1))


def bell(x):
    return exp(-x*x)


def ramp(a, b, x):
    t = min(1, max(0, (x-a)/(b-a)))
    return t*t*(3-2*t)


def blend(a, b, t):
    return tuple(u+(v-u)*t for u,v in zip(a,b))


def spline(keys, y):
    """Cubic sections through non-uniformly spaced profile landmarks."""
    for i, (a, b) in enumerate(zip(keys, keys[1:])):
        if y <= b[0]:
            p, q = keys[max(i-1,0)], keys[min(len(keys)-1,i+2)]
            dt = b[0]-a[0]
            t = max(0,(y-a[0])/dt)
            return tuple(u+(v-u)*t*t*(3-2*t)+t*(1-t)*dt*(
                (1-t)*(v-p[j])/(b[0]-p[0])-t*(q[j]-u)/(q[0]-a[0]))
                for j,(u,v) in enumerate(zip(a,b)) if j)
    return keys[-1][1:]


def angles(n):
    return [2*pi*i/n for i in range(n)]


# Height, temple/jaw half-width, depth of front and back, jaw squareness.
# The chin projects below the lips while the jaw rolls back into the neck.
skull = [
    (975,11,103,74,1), (979,30,117,45,.94), (985,48,123,6,.89),
    (998,71,124,-35,.84), (1011,81,119,-66,.83), (1026,84,113,-80,.84),
    (1048,86,114,-92,.88), (1067,90,111,-100,.95), (1089,94,105,-105,.99),
    (1109,92,100,-109,1), (1136,92,102,-110,1), (1156,93,101,-108,1),
    (1181,89,94,-102,1), (1203,80,81,-93,1), (1220,66,63,-79,1),
    (1234,44,39,-57,1), (1241,23,16,-34,1), (1243,6,-3,-16,1)
]


def features(x,y):
    """Facial relief and pigment. All folds share the skin's topology."""
    u=abs(x)
    # Zygomatic arch, cheek hollow and raised smiling cheek.
    depth=9*bell((u-53)/23)*bell((y-1089)/18)-4*bell((u-57)/21)*bell((y-1049)/26)
    depth+=6*bell((u-42)/18)*bell((y-1074+x*.06)/11)
    depth-=5*bell((u-35)/24)*bell((y-1115)/12)
    depth+=7*bell((u-34)/30)*bell((y-1140-.18*u)/10)
    # Bridge, projecting tip, septum, wings and nostril recesses.
    depth+=25*bell(x/12)*bell((y-1105)/31)
    depth+=26*bell(x/14)*bell((y-1084)/14)
    depth+=8*bell(x/7)*bell((y-1077)/6)
    wing=bell((u-15)/6.4)*bell((y-1083)/6.9)
    nostril=bell((u-10)/4.7)*bell((y-1078-.19*(u-10))/2.2)
    depth+=15*wing-5*nostril
    depth+=1.55*bell((u-5)/4)*bell((y-1065)/8)
    # Mouth seam, Cupid's bow and lower lip. Smile is higher at the window.
    m=y-1048
    lip=1-ramp(21,37,u)
    bow=bell((m-3.2-1.1*bell((u-6)/4))/3.1)
    lower=bell((m+4.6)/4.4)
    crease=bell(m/1.1)
    dimple=bell((u-35)/4)*bell(m/4.7)
    depth+=(5.3+4.2*bow+4.8*lower-1.6*crease)*lip-4*dimple
    depth-=4*bell(x/21)*bell((m+12)/4.5)
    depth+=2.6*bell((u-10)/12)*bell((y-1005)/11)-1.25*bell(x/4.4)*bell((y-1000)/7)
    # Smile folds run from the wings of the nose around the corners.
    line=u-(45-.29*(y-1048)-.010*(y-1048)**2)
    fold=bell((y-1068)/26)
    depth+=fold*(3.1*bell((line-5)/6)-1.9*bell(line/2.5))
    # Horizontal frontalis creases die away at the temples.
    wrinkle=0
    for h in (1161,1171,1182):
        wrinkle+=bell((y-h-1.8*cos(x*.093+h*.2)-.0009*x*x)/1.4)*bell(x/54)
    depth-=.52*wrinkle
    warmth=.45*wing+.42*bell(x/21)*bell((y-1084)/18)+.31*bell((u-52)/25)*bell((y-1087)/22)
    return depth,warmth,nostril,dimple,lip,bow,lower,crease,wrinkle,fold*bell(line/2.3)


class DriverModel:
    def __init__(self, part, origin, tube, rgb, shade):
        self.mesh,self.origin,self.tube,self.rgb,self.shade=part,origin,tube,rgb,shade
        self.groups=[]
        self.rng=Random(45)

    def mark(self,name,material,head=True):
        self.groups.append((len(self.mesh.verts),name,material,head))

    def finish(self,obj):
        # Keep one material and draw call, plus editable groups in Blender.
        mesh=obj.data
        uv=mesh.uv_layers.new(name='Finish and head weight')
        tags=[]
        for i,(start,name,kind,head) in enumerate(self.groups):
            end=self.groups[i+1][0] if i+1<len(self.groups) else len(mesh.vertices)
            group=obj.vertex_groups.new(name=name)
            group.add(list(range(start,end)),1.,'REPLACE')
            tags.extend([(kind/8,0. if head else 1.)]*(end-start))
        uv.data.foreach_set('uv',[c for loop in mesh.loops for c in tags[loop.vertex_index]])

    def p(self,x,y,d):
        return self.origin+Vector((x,y,-d))*.001

    def stroke(self,points,radius,col,sides=6,closed=False,flat=1):
        widths=[r*.001 for r in radius] if isinstance(radius,list) else radius*.001
        self.tube(self.mesh,points,widths,col,sides,closed,flat)

    def sculpt(self):
        self.face()
        self.ears()
        self.hair()
        self.aviators()
        self.clothes()

    def face(self):
        self.mark('Face • continuous skin',SKIN)
        # Bias loops towards the lips and nose. Warp the lip loops upwards
        # at both corners rather than intersecting the face with a cylinder.
        az=[a-.65*sin(a) for a in angles(120)]
        levels=[975,977,979,982,985]+list(range(988,1036,3))+[1037,1039,1041,1043,1045,
                1046,1047,1048,1049,1050,1051,1053,1055,1057,1060,1063,1066,1069,
                1071,1073,1075,1076,1077,1078,1079,1080,1082,1084,1086,1088,1090]
        levels+=list(range(1093,1156,3))+list(range(1156,1192,2))+list(range(1192,1235,3))+[1236,1238,1240,1241,1242,1243]
        rows,colors=[],[]
        rgb=self.rgb
        for y in levels:
            w,front,back,power=spline(skull,y)
            row,cols=[],[]
            for a in az:
                x=-w*sin(a)
                z=(front+back)/2+(front-back)*copysign(abs(cos(a))**power,cos(a))/2
                mask=ramp(.05,.53,cos(a))
                u=abs(x)
                height=y+(8*(min(1,u/37)**2)-.102*x)*bell((y-1048)/22)*bell((u-29)/30)*mask
                base=blend(rgb('a46447'),rgb('db966b'),ramp(975,1148,y))
                if mask:
                    delta,flush,nose,pit,lip,top,low,seam,lines,fold=features(x,y)
                    z+=delta*mask
                    skin=blend(base,rgb('b75139'),flush*.58)
                    skin=blend(skin,rgb('946858'),.29*(1-ramp(1029,1071,y)))
                    skin=blend(skin,rgb('b65a47'),min(1,top+low)*lip*.88)
                    skin=blend(skin,rgb('401914'),max(nose,pit*.57,seam*(1-ramp(32,37,u))))
                    base=blend(base,self.shade(skin,1-.115*lines-.175*fold),mask)
                # Clip the silver fringe directly into the scalp colour to
                # avoid coplanar shells at the receding hairline.
                side=cos(a)
                hair=ramp(.29,.07,side)*ramp(1042,1060,y)*ramp(1193+side*20,1176+side*20,y)
                base=blend(base,self.shade(rgb('84786b'),.8+.22*sin(132*a+y*.035)),hair)
                row.append(self.p(x,height,z))
                cols.append(self.shade(base,self.rng.uniform(.976,1.024)))
            rows.append(row)
            colors.append(cols)
        self.mesh.grid(rows,lambda i,j:colors[i][j],wrap=True)
        self.mesh.poly(rows[-1],colors[-1][0],UP)
        self.mesh.poly(rows[0],colors[0][0],-UP)
        self.mark('Birch toothpick',WOOD)
        self.stroke([self.p(21+60*t,1049-10*t,111+51*t) for t in (0,.12,.82,.94,1)],
                    [1.2,1.65,1.52,.92,.09],lambda i,j:self.shade('ffe1a0',.9+.1*cos(j*3)),10)

    def ears(self):
        self.mark('Ears • helix and concha',SKIN)
        for s in (-1,1):
            def ear(u,v,h):
                return self.p(s*(94+h-.25*u+.15*v),1101+v,3+u+.23*v+.35*h)
            rings=[]
            profile=[(.10,1,'8e412e'),(.32,2,'995137'),(.45,6,'c27951'),(.57,8,'cb8057'),
                     (.71,6,'aa563c'),(.83,11,'da9266'),(.94,10,'c77750'),(1,6,'ab5f44'),
                     (.96,2,'a8523c'),(.78,-5,'ab6547'),(.25,-11,'98543b')]
            for radius,h,_ in profile:
                row=[]
                for a in angles(32):
                    u,v=radius*cos(a),radius*sin(a)
                    row.append(ear(u*(16+3.8*v),v*31,h+3*bell((v+.7)/.28)))
                rings.append(row)
            self.mesh.grid(rings,lambda i,j:profile[i][2],wrap=True,
                           normal=lambda i,j:rings[i][j]-ear(0,0,-3) if i>=7 else Vector((s,0,-.3)))
            self.mesh.poly(rings[0],'723528',Vector((s,0,-.3)))
            self.stroke([ear(5,-10,6),ear(7,-4,9),ear(7,2,8),ear(8,5,6)],
                        [1,3.5,3,.6],'ce8154',9)
            self.stroke([ear(-6,3,7),ear(-5,9,8),ear(2,14,8),ear(6,14,7)],
                        [1.4,2.1,1.7,.5],'d48a5a',8)

    def hair(self):
        self.mark('Silver temples',HAIR)
        rng=self.rng
        for s in (-1,1):
            def temple(t,v):
                y=1074+v*102+t*(3+14*v)
                w,f,b,_=spline(skull,y)
                a=.425-.39*t-.12*v*v
                return self.p(s*(w+1.65)*cos(a),y,(f+b)/2+(f-b)*sin(a)/2)
            cols=['8c7865','63584d','c1b39f','ab9982','51453e']
            for j in range(32):
                u=j/31
                start=rng.uniform(-.01,.045)
                stop=rng.uniform(.83,.93)
                path=[temple(u+.018*sin(v*pi),start+(stop-start)*v) for v in (0,.17,.46,.69,.86,1)]
                self.stroke(path,[.38,1.09,1.12,1.14,.89,.12],rng.choice(cols),5)
        self.mark('Swept brows',HAIR)
        for s in (-1,1):
            for k in range(14):
                v=k/13
                pts=[]
                for i in range(11):
                    t=i/10
                    x=11+55*t+3*v
                    y=1137+10*sin(t*pi*.97)+10*v*(1-t**3)+s*1.8*t
                    w,f,b,_=spline(skull,y)
                    z=(f+b)/2+(f-b)*sqrt(1-(x/w)**2)/2+features(x,y)[0]
                    pts.append(self.p(s*x,y,z+1+sin(v*pi)*1.4))
                self.stroke(pts,[.4,1,1.1,1.1,1,1,1,.9,.8,.55,.12],
                            rng.choice(['34221a','211818','453123','544036']),5)

    def aviators(self):
        p=self.p
        gold='f8bd51'
        def lens(s,u,v):
            # Wrap each tinted meniscus around the cheek, with a flatter
            # brow and a more pronounced drop towards the outside edge.
            x=40+32*u
            y=1115+23.5*v+3.8*u+2.5*v*v
            z=118-13*u-6*u*u-4*v*v
            return p(s*x,y,z)
        self.mark('Petrol glass',LENS)
        for s in [-1,1]:
            rows=[]
            for i in range(21):
                a=(i/20-.5)*pi
                rows.append([lens(s,(j/8-1)*cos(a)*.999,sin(a)) for j in range(17)])
            def tint(i,j):
                horizon=.51+.052*cos(j*.48)
                t=(sin((i/20-.5)*pi)+1)/2
                base=blend(self.rgb('0b1716'),self.rgb('3b5a62'),t*t)
                return blend(base,self.rgb('d18c4a'),.6*bell((t-horizon-.06)/.081))
            self.mesh.grid(rows,tint,FRONT)
        self.mark('Gold wire rims and hinges',BRASS)
        for s in [-1,1]:
            self.stroke([lens(s,cos(a),sin(a)) for a in angles(56)],1.32,gold,8,True)
            self.stroke([lens(s,.96,.26),p(s*75,1126,96),p(s*82,1126,83),
                         p(s*99,1123,22),p(s*100,1121,-2),p(s*96,1108,-16)],
                        [1.8,2.1,1.65,1.46,2.4,1.8],gold,8)
            self.stroke([lens(s,.94,.24),p(s*74,1125,99)],2.6,'e7ad46',8)
            self.stroke([lens(s,-.99,-.1),p(s*11,1109,117),p(s*12,1105,114)],
                        [1,1.35,1.1],gold)
        for u,rise in [(.989,5),(.762,2)]:
            tip=lens(1,-u,sqrt(1-u*u))
            left=tip.copy()
            left.x=2*self.origin.x-tip.x
            self.stroke([left.lerp(tip,i/16)+UP*(rise*.001*sin(i*pi/16))+
                         FRONT*(.006*sin(i*pi/16)) for i in range(17)],1.36,gold,8)

    def clothes(self):
        p=self.p
        self.mark('Chest and neck',SKIN,False)
        torso=[(785,172,184,-92),(835,169,172,-95),(875,162,157,-93),
               (904,168,139,-90),(933,171,108,-87),(956,147,79,-84),
               (976,93,72,-85),(1001,83,73,-81),(1035,76,76,-71)]
        def chest(y,a):
            w,f,b=spline(torso,y)
            x=-w*sin(a)
            relief=4*bell((abs(x)-58)/41)-4*bell(x/12)
            relief+=4*bell((abs(x)-36-.29*(y-952))/11)*bell((y-968)/28)
            return p(x,y,(f+b)/2+(f-b)*cos(a)/2+relief*max(0,cos(a)))
        self.mesh.grid([[chest(y,a) for a in angles(64)] for y in range(785,1036,5)],
                       lambda i,j:self.shade('c78159',.89+.11*bell((i-19)/10)),wrap=True)
        # Each cap merges into the moving upper arm on the shoulder pivot.
        self.mark('Deltoids',SKIN,False)
        for s in [-1,1]:
            rows=[]
            for i in range(19):
                b=(i/18-.5)*3.07
                rows.append([p(s*176-84*sin(a)*cos(b),882+94*sin(b),
                               93*cos(a)*cos(b)-16*sin(b)) for a in angles(32)])
            self.mesh.grid(rows,lambda i,j:self.shade('c68765',.70+.23*sin(pi*i/20)),wrap=True)
        self.mark('Chest hair',HAIR,False)
        rng=self.rng
        for _ in range(240):
            y=rng.uniform(837,936)
            x=rng.uniform(-.37,.37)*ramp(813,902,y)
            a=rng.uniform(-.047,.047)
            self.stroke([chest(y+t*9,x+t*a)+FRONT*(.0023*sin(t*pi)-.00035)
                         for t in (0,.36,.7,1)],[.12,.17,.12,.035],rng.choice(['925839','79432c','9e684c']),4)
        self.mark('Ribbed undershirt',COTTON,False)
        body=[(440,146,67,-130),(546,196,162,-138),(620,227,214,-144),
              (738,235,204,-156),(810,229,186,-146),(872,207,163,-129),
              (925,188,108,-105),(962,145,72,-77)]
        def shirt(a,v):
            h=918-99*bell(sin(a)/.42)*max(0,cos(a))+15*sin(a)**2
            y=440+v*(h-440)
            w,f,b=spline(body,y)
            folds=bell((y-662)/94)*(4.5*sin(.092*y+4*sin(a))+2.7*cos(.17*y+6*sin(a)))
            folds+=bell((y-774)/92)*3*cos(19*a+1.5*sin(y*.038))
            return p(-(w+folds)*sin(a),y,(f+b)/2+((f-b)/2+folds)*cos(a))
        self.mesh.grid([[shirt(a,i/46) for a in angles(88)] for i in range(47)],
                       lambda i,j:self.shade('fff9e9',.87+.1*sin(j*.7+i*.12)),wrap=True)
        for v,r,col in [(1,5,'fdfbec'),(.98,1.5,'e5ddc9')]:
            self.stroke([shirt(a,v) for a in angles(128)],r,col,8,True)
        for s in (-1,1):
            rows=[]
            for y,d,x in [(846,152,95),(887,131,121),(936,85,144),(965,48,147),
                          (976,2,145),(968,-49,143),(932,-83,140),(899,-101,143)]:
                rows.append([p(s*(x+u),y-abs(u)*.14,d-u*.2) for u in range(-26,27,4)])
            self.mesh.grid(rows,'faf6e7',lambda i,j:Vector((0,sin(i*pi/7),-cos(i*pi/7))))
            self.stroke([row[-1] for row in rows],3,'eae6d7')
        self.mark('Gold chain',BRASS,False)
        chain=[chest(862+.63*abs(i),i/158)+FRONT*.0018 for i in range(-87,88,3)]
        self.stroke(chain,1.75,lambda i,j:'e2a740' if i%2 else 'ffe099')
        self.mark('Seat belt',BELT,False)
        strap=[(-194,950,-20),(-139,933,72),(-84,890,147),(-49,850,181),(-17,814,198),
               (42,748,213),(98,685,213),(142,619,182),(173,543,31)]
        rows=[[p(x+u,y+.86*u,d-.004*u*u-.21*u) for u in range(-15,16,3)] for x,y,d in strap]
        self.mesh.grid(rows,lambda i,j:'38373b' if j in (1,9) else '202129',FRONT)
        for j in (0,-1):
            self.stroke([row[j] for row in rows],1.2,'292a2e')
        self.towel()

    def towel(self):
        self.mark('Striped terrycloth',TERRY,False)
        for s in [-1,1]:
            hem=756 if s<0 else 773
            # Follow the surface of the chest. Unequal ends and folds with
            # changing phase keep the towel from looking like two straps.
            path=[(0,112+s*9,hem,201,51),(62,118+s*6,hem+58,193,53),
                  (121,121,862,166,51),(177,129,914,129,48),
                  (224,132,952,91,47),(272,132,979,50,49),
                  (316,126,991,9,47),(361,113,991,-34,43),
                  (406,92,981,-77,41),(445,59,974,-106,38),(502,0,971,-113,37)]
            rows=[]
            levels=[0,2,5,12,14,21,23,31,33,40,42,49]+list(range(58,500,12))+[502]
            for v in levels:
                x,y,d,w=spline(path,v)
                _,y0,d0,_=spline(path,v-1)
                _,y1,d1,_=spline(path,v+1)
                tangent=Vector((0,y1-y0,d0-d1)).normalized()
                normal=Vector((0,tangent.z,-tangent.y))
                row=[]
                for a in angles(48):
                    u=cos(a)
                    h=copysign(abs(sin(a))**.6,sin(a))
                    fold=5*sin(7.6*u+s*.008*v)+2.9*cos(13*u+v*.017)+1.35*sin(17*u-v*.032)
                    roll=fold+19*h+1.8*sin(v*.053+u*3)
                    q=self.p(s*(x+w*u),y+6*s*u+2*sin(6*u),d-21*u)+normal*(roll*.001)
                    row.append(q)
                rows.append(row if s>0 else row[::-1])
            def color(i,j):
                yarn='ffe9bd' if i in (4,5,8,9) else '287986'
                return self.shade(yarn,self.rng.uniform(.81,1.11))
            self.mesh.grid(rows,color,wrap=True)
            self.mesh.poly(rows[0],'19525c',-UP)
            self.stroke(rows[1],1.7,'286974',6,True)
            for j in (0,24):
                self.stroke([row[j] for row in rows],1.4,'357884')
