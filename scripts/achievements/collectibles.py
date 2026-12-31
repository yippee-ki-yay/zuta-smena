"""Build each Žuta Smena collectible as editable geometry in its own collection.
From the project root: blender -b -t 6 --factory-startup -P scripts/achievements/collectibles.py -- 512 24 all
For previews replace 'all' with one or more 1-based numbers, e.g. 1 5 8.
"""
import bpy as b, math, sys, json
from pathlib import Path
from math import pi, sin, cos, radians as rad
from mathutils import Vector
root=Path(__file__).resolve().parents[2]
out=root/'artifacts/achievements'
out.mkdir(exist_ok=True, parents=True)
goals=json.loads(Path(__file__).with_name('goals.json').read_text())
size,samples,*pick=sys.argv[sys.argv.index('--')+1:]
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
s.render.engine='CYCLES'
s.cycles.samples=int(samples)
s.cycles.use_denoising=True
s.cycles.max_bounces=5
s.render.resolution_x=s.render.resolution_y=int(size)
s.render.resolution_percentage=100
s.render.image_settings.file_format='PNG'
s.render.image_settings.color_mode='RGBA'
s.render.film_transparent=True
s.view_settings.view_transform='Khronos PBR Neutral'
s.world=b.data.worlds.new('Studio')
s.world.color=(.33,.39,.53)
s.render.threads_mode='FIXED'
s.render.threads=6
def color(hex):
    return tuple(((int(hex[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4))
def mat(name,hex,m=0,r=.34,glow=0):
    a=b.data.materials.new(name)
    a.diffuse_color=(*color(hex),1)
    a.use_nodes=True
    k=a.node_tree.nodes.get('Principled BSDF').inputs
    for key,v in [('Base Color',a.diffuse_color),('Metallic',m),('Roughness',r),('Coat Weight',.19),('Emission Color',a.diffuse_color),('Emission Strength',glow)]:
        k[key].default_value=v
    return a
Y=mat('Taxi yellow','FFB400',.09,.26)
G=mat('Gilt','FFAD17',.67,.23)
L=mat('Butter','FFDB45',.26,.24)
D=mat('Charcoal','182339',.1)
K=mat('Tire rubber','101226',0,.57)
M=mat('Wheel chrome','C2D6E2',.66,.23)
W=mat('Vanilla','FFF4DC')
I=mat('Warm lights','FFF0B9',0,.24,.55)
O=mat('Tangerine','FF620A')
R=mat('Cherry','EF233E',.08,.26)
B=mat('Danube blue','1955D5',.23,.22)
A=mat('Lagoon','16CDDC',.12,.28)
T=mat('Pine','099C71')
N=mat('Mint','6DEDA5')
J=mat('Dusk windows','133556',.32,.231)
P=mat('Raspberry','F82372')
H=mat('Rose','FF89AC')
V=mat('Violet','7739D4',.16)
F=mat('Lilac','CCA8FF')
U=mat('Cognac','AE4621')
X=mat('Coffee','582335')
C=mat('Caramel','E78032')
E=mat('Dipped beams','FFFFDC',0,.18,1.25)
CY=mat('Neon','00E9FF',.08,.24,1.6)
Z=(0,0,0)
def put(o,p=Z,a=None,rot=Z,parent=None):
    if o.name not in col.objects: col.objects.link(o)
    for c in list(o.users_collection):
        if c!=col:c.objects.unlink(o)
    o.parent=parent
    o.location=p
    o.rotation_euler=[rad(q) for q in rot]
    if a:o.data.materials.append(a);o.name=a.name
    return o
def group(p=Z,rot=Z,parent=None):
    return put(b.data.objects.new('Group',None),p,None,rot,parent)
def smooth(o,bev=0,norm=True):
    for f in o.data.polygons:f.use_smooth=True
    if bev:
        v=o.modifiers.new('Rolled edges','BEVEL');v.width=bev;v.segments=5;v.harden_normals=True
    if norm:o.modifiers.new('Normals','WEIGHTED_NORMAL')
    return o
def box(p,d,a,r=.04,rot=Z,g=None):
    b.ops.mesh.primitive_cube_add(size=1)
    o=b.context.object
    for v in o.data.vertices:v.co=Vector([v.co[i]*d[i] for i in range(3)])
    return smooth(put(o,p,a,rot,g),r)
def ball(p,d,a,g=None,rot=Z):
    b.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=20)
    o=put(b.context.object,p,a,rot,g)
    o.scale=(d,d,d) if type(d) in [float,int] else d
    return smooth(o,0,False)
def disc(p,r,h,a,g=None,rot=(90,0,0),bev=.02):
    b.ops.mesh.primitive_cylinder_add(vertices=64,radius=r,depth=h)
    return smooth(put(b.context.object,p,a,rot,g),bev)
def ring(p,r,t,a,g=None,rot=(90,0,0)):
    b.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=t,major_segments=64,minor_segments=16)
    return smooth(put(b.context.object,p,a,rot,g),0,False)
def wire(points,r,a,g=None):
    data=b.data.curves.new('Piping','CURVE');data.dimensions='3D';data.bevel_depth=r;data.bevel_resolution=4;data.use_fill_caps=True
    path=data.splines.new('BEZIER');path.bezier_points.add(len(points)-1)
    for q,p in zip(path.bezier_points,points):
        q.co=p;q.handle_left_type=q.handle_right_type='AUTO'
    return put(b.data.objects.new('Piping',data),Z,a,Z,g)
def poly(p,pts,t,a,r=.035,rot=Z,g=None):
    mesh=b.data.meshes.new('Enamel')
    n=len(pts)
    if sum(x*v-y*u for (x,y),(u,v) in zip(pts,pts[1:]+pts[:1]))<0:pts=pts[::-1]
    mesh.from_pydata([(x,y,z) for y in [-t/2,t/2] for x,z in pts],[],[list(range(n)),list(reversed(range(n,n*2)))]+[ (i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)])
    mesh.update()
    return smooth(put(b.data.objects.new('Charm',mesh),p,a,rot,g),r)
def star(p,r,a=G,n=5,turn=0,g=None):
    pts=[]
    for i in range(2*n):
        t=i*pi/n;d=r*((.54 if n==5 else .32) if i%2 else 1)
        pts.append((d*sin(t),d*cos(t)))
    return poly(p,pts,r*.48,a,r*.18,(0,turn,0),g)
def glint(x,z,r=.2,y=-.5,a=L,g=None):
    o=star((x,y,z),r,a,4,0,g);o.scale=(.76,1,1.14)
def heart(p,r,a=R,turn=0,g=None):
    pts=[(0,-.92),(-.82,-.12),(-.97,.22),(-.93,.55),(-.7,.8),(-.34,.82),(0,.58),(.34,.82),(.7,.8),(.93,.55),(.97,.22),(.82,-.12)]
    return poly(p,[(x*r,z*r) for x,z in pts],r*.64,a,r*.21,(0,turn,0),g)
def check(p,width,n,g=None,hue=D,rot=Z):
    h=group(p,rot,g);u=width/n
    for i in range(n):box(((i-(n-1)/2)*u,0,(-.5 if i%2 else .5)*u),(u*1.01,.018,u),hue,.005,g=h)
def lamp(p,q,g):
    h=group(p,Z,g);h.scale=(q,)*3
    box((0,0,.035),(1.16,.43,.13),D,.06,g=h)
    poly((0,0,.08),[(-.55,0),(-.4,.34),(.4,.34),(.55,0)],.37,I,.064,g=h)
    check((0,-.188,.24),.72,8,h)
    check((0,.188,.24),.72,8,h)
def car(mode):
    gold=mode==2;tuned=mode==1
    paint=G if gold else B if tuned else Y
    c=group((0,0,-.8), (0,0,137 if tuned else -39 if not gold else -22))
    box((0,0,.62),(1.76,2.39,.79),paint,.21,g=c)
    box((0,-.76,.935),(1.64,.82,.18),paint,.09,g=c)
    cab=poly((0,.13,.935),[(-1.01,0),(-.46,.745),(.72,.745),(.99,0)],1.575,J,.117,(0,0,90),c)
    box((0,.25,1.657),(1.55,1.29,.145),paint,.095,g=c)
    for j in (-1,1):
        box((.764*j,-.462,1.324),(.092,.095,.846),paint,.043,(-35,0,0),c)
        box((.759*j,.981,1.305),(.11,.12,.8),paint,.048,(19,0,0),c)
        box((.783*j,.31,1.31),(.052,.09,.66),D,.024,g=c)
        box((.899*j,-.43,1.103),(.254,.17,.159),D,.06,g=c)
        box((.885*j,.19,.937),(.031,.21,.047),D,.015,g=c)
        check((.882*j,0,.85),1.926,26,c,W if tuned else D,(0,0,90*j))
        disc((j*.888,-.04,.596),.145,.025,D,c,(0,90,0))
        disc((j*.908,-.04,.596),.106,.024,W,c,(0,90,0))
        star((j*.926,-.04,.596),.086,G,g=c).rotation_euler.z=rad(90*j)
        for k in (-1,1):
            x,z=.827*j,.374
            for off,r,h,a in [(0,.4,.316,K),(.15,.261,.052,G if gold else M),(.176,.2,.057,D),(.20,.11,.065,G if gold or tuned else M)]:
                disc((x+j*off,k*.765,z),r,h,a,c,(0,90,0),.074 if r>.35 else .016)
            if tuned:
                ring((x+j*.207,k*.765,z),.219,.023,CY,c,(0,90,0))
                for i in range(5):box((x+j*.21,k*.765,z),(.035,.037,.415),M,.012,(i*36,0,0),c)
        box((j*.548,-1.165,.737),(.484,.147,.302),D,.065,g=c)
        box((j*.52,-1.217,.739),(.346,.088,.216),E,.045,g=c)
        box((j*.746,-1.195,.739),(.094,.11,.198),O,.03,g=c)
        box((j*.55,1.181,.686),(.474,.138,.29),D,.047,g=c)
        box((j*.55,1.23,.703),(.406,.1,.177),R,.039,g=c)
        box((j*.69,1.244,.701),(.102,.093,.17),O,.024,g=c)
        box((0,j*1.176,.434),(1.76,.22,.213),D,.078,g=c)
        box((0,j*1.29,.45),(.495,.026,.131),W,.013,g=c)
        box((-.196,j*1.308,.45),(.055,.014,.112),B,.005,g=c)
    box((0,-1.191,.735),(.679,.137,.327),K,.05,g=c)
    for i in range(3):box((0,-1.27,.661+i*.075),(.604,.03,.022),D,.008,g=c)
    box((0,-1.288,.739),(.096,.019,.11),G if gold else M,.009,g=c)
    if tuned:
        for j in [-1,1]:
            box((j*.455,1.115,1.418),(.091,.127,.53),K,.025,(13,0,0),c)
            box((j*.89,1.207,1.709),(.07,.395,.207),V,.035,g=c)
            box((j*.88,0,.244),(.078,1.58,.092),CY,.032,g=c)
            disc((j*.555,1.258,.266),.101,.188,M,c)
            disc((j*.555,1.358,.266),.077,.043,K,c)
        box((0,1.204,1.694),(1.84,.328,.104),D,.045,g=c)
        box((0,1.368,1.698),(1.72,.026,.056),P,.012,g=c)
        box((0,1.179,.306),(1.47,.197,.082),CY,.025,g=c)
    if not gold:lamp((0,.17,1.716),.875,c)
    else:
        h=group((0,0,.972),(0,-9,10))
        poly(Z,[(-.65,.01),(-.82,.617),(-.39,.378),(0,.825),(.39,.378),(.82,.617),(.65,.01)],.41,G,.085,g=h)
        box((0,-.018,.062),(1.374,.48,.157),L,.07,g=h)
        for x in [-1,0,1]:ball((.79*x,0,.81-.204*abs(x)),.103,L,h)
        heart((0,-.224,.347),.2,R,0,h)
        glint(-1.04,1.05,.224);glint(1.13,.843,.157)
    if mode==0:glint(-1.188,.51,.161)
def stars():
    h=group(Z,(0,-7,-8))
    lamp((0,0,-.855),1.82,h)
    for j in [-1,1]:
        star((j*.99,0,.075),.288,L,turn=22*j,g=h)
        star((j*.69,-.05,.547),.397,G,turn=14*j,g=h)
    star((0,-.161,.736),.643,L,g=h)
def honk():
    h=group((0,0,-.135),(0,-10,-16))
    ring(Z,.88,.157,D,h)
    ring((0,-.126,0),.91,.027,M,h)
    for a in [76,-76,180]:
        q=group(Z,(0,a,0),h)
        box((0,0,.566),(.237,.18,.596),M,.067,g=q)
        box((0,-.081,.601),(.093,.066,.212),K,.033,g=q)
    disc((0,-.087,0),.49,.36,K,h,bev=.078)
    disc((0,-.237,0),.413,.238,Y,h,bev=.086)
    check((0,-.358,0),.58,6,h)
    for j in [-1,0,1]:
        q=group(Z,(0,24*j,0),h)
        box((0,0,1.342),(.165,.19,.44 if not j else .338),L if not j else O,.079,g=q)
def workshop():
    h=group((-.18,0,.04),(0,6,-23))
    disc(Z,.957,.563,K,h,bev=.147)
    ring((0,-.25,0),.749,.046,D,h)
    ring((0,-.282,0),.624,.063,M,h)
    disc((0,-.26,0),.575,.076,D,h)
    for a in range(0,360,72):
        q=group(Z,(0,a,0),h)
        box((0,-.341,.32),(.166,.108,.611),M,.049,g=q)
    disc((0,-.414,0),.21,.114,M,h)
    disc((0,-.49,0),.133,.078,R,h)
    q=group((.368,-.71,-.145),(0,38,0))
    box((0,0,-.147),(.316,.211,1.487),Y,.098,g=q)
    box((0,-.109,-.147),(.099,.028,.85),O,.013,g=q)
    disc((0,0,-.82),.206,.216,Y,q)
    disc((0,-.104,-.82),.101,.048,D,q)
    poly((0,0,.634),[(-.165,-.292),(-.389,-.06),(-.367,.256),(-.18,.393),(-.18,.037),(0,-.067),(.18,.037),(.18,.393),(.367,.256),(.389,-.06),(.165,-.292)],.249,M,.051,g=q)
    glint(-.938,.829,.196)
def rush():
    h=group((.13,0,-.11),(0,12,-13))
    disc(Z,.929,.425,R,h,bev=.127)
    disc((0,-.202,0),.807,.13,D,h,bev=.051)
    ring((0,-.265,0),.79,.037,G,h)
    for a in range(-120,121,24):
        q=group(Z,(0,a,0),h)
        box((0,-.284,.627),(.078,.046,.168),R if a>62 else W,.021,g=q)
    q=group(Z,(0,58,0),h)
    poly((0,-.346,0),[(-.082,-.209),(0,.708),(.082,-.209)],.068,O,.017,g=q)
    disc((0,-.391,0),.143,.122,G,h)
    check((0,-.285,-.458),.51,6,h,W)
    for a in [0,45,-45]:
        q=group(Z,(0,a,0),h)
        disc((0,0,.947),.113,.239,M,q,Z)
        disc((0,0,1.086),.226 if not a else .164,.134,Y if not a else D,q,Z,.04)
    for j in [-1,0,1]:box((-.94,.17,.27*j),(.79-.23*abs(j),.128,.13),Y if j else O,.061,(0,-6,0))
def pine(p,scale,turn,g):
    # Simplified silhouette of the cabin's jelkica from src/garage/kit.ts.
    q=group(p,(0,turn,0),g);q.scale=(scale,)*3
    half=[(0,.85),(.32,.39),(.18,.39),(.46,-.009),(.271,-.009),(.581,-.493),(.151,-.493),(.151,-.78)]
    poly(Z,half+[(-x,z) for x,z in half[:0:-1]],.226,T,.054,g=q)
    box((0,-.123,-.257),(.55,.035,.146),W,.013,g=q)
def seats():
    q=group((0,0,-.084),(0,0,-27))
    for x in [-.323,.323]:disc((x,.259,.745),.052,.405,M,q,Z)
    box((0,.261,1.027),(1.098,.413,.473),X,.166,g=q)
    box((0,.048,1.034),(.882,.131,.324),C,.064,g=q)
    box((0,.177,.103),(1.404,.551,1.461),X,.253,(-9,0,0),q)
    box((0,-.054,.113),(1.09,.32,1.244),C,.158,(-9,0,0),q)
    for j in [-1,1]:box((.619*j,-.047,.062),(.312,.465,1.321),U,.149,(-9,0,0),q)
    box((0,-.434,-.671),(1.608,1.401,.468),X,.209,g=q)
    box((0,-.55,-.472),(1.25,1.16,.234),C,.115,g=q)
    for j in [-1,1]:box((j*.652,-.592,-.528),(.326,1.19,.403),U,.145,g=q)
    for i in range(4):
        for j in range(3):
            x=j*.31-.314+.063*(-1)**i;z=i*.26-.268
            ball((x,-.24+.16*z,z),(.115,.028,.077),X,q,(0,i*52+j*62,0))
            ball((x+.036*(-1)**j,-.266+.16*z,z+.013),(.061,.013,.042),C,q)
    for i in range(3):
        for j in range(3):ball((.314*(i-1),-.579+.279*(j-1),-.358),(.083,.097,.023),X,q)
    wire([(.53,.11,1.132),(.874,-.33,1.077),(.899,-.66,.561)],.021,W)
    pine((.848,-.653,.257),.486,9,None)
    glint(-.82,.747,.236);glint(.585,-.534,.158,-1.3)
def honest():
    q=group((0,0,-.196),(0,-6,-16))
    box(Z,(2,.937,1.414),Y,.235,g=q)
    box((0,-.436,.158),(1.736,.236,.853),D,.117,g=q)
    box((0,-.553,.16),(1.522,.057,.653),K,.026,g=q)
    heart((0,-.623,.145),.316,R,-7,q)
    for j in [-1,1]:
        for i in range(2):box((j*.505,-.598,.09+i*.153),(.21,.052,.066),N,.022,g=q)
    for j,a in enumerate([R,D,D,T]):
        box(((j-1.5)*.389,-.489,-.452),(.285,.144,.169),a,.049,g=q)
    check((1.002,0,0),.602,4,q,D,(0,0,90))
    ring((0,0,1.083),.647,.093,G,q,(14,0,0))
    glint(.89,.971,.223);glint(-.917,.727,.159)
def flower(p,r,a,g):
    for i in range(5):
        t=i*pi*.4
        ball((p[0]+r*.56*cos(t),p[1],p[2]+r*.56*sin(t)),(.463*r,.32*r,.463*r),a,g)
    ball((p[0],p[1]-.227*r,p[2]),.336*r,L,g)
def wedding():
    q=group(Z,(0,-14,-13))
    ring((0,0,-.216),.732,.148,G,q)
    # Cushion-cut stone on a taxi-yellow band, with the bridal bouquet tucked in.
    b.ops.mesh.primitive_cone_add(vertices=8,radius1=.103,radius2=.61,depth=.465)
    smooth(put(b.context.object,(0,0,.709),A,Z,q),.028)
    b.ops.mesh.primitive_cone_add(vertices=8,radius1=.616,radius2=.394,depth=.284)
    smooth(put(b.context.object,(0,0,1.066),CY,Z,q),.034)
    for j in [-1,1]:
        ball((.442*j,0,.699),(.08,.1,.237),G,q,(0,30*j,0))
    for x,z,a in [(-.844,-.109,-58),(-.222,-.924,62),(-.88,-.761,51)]:
        ball((x,-.106,z),(.133,.089,.321),T,q,(0,a,0))
    flower((-.783,-.183,-.284),.279,W,q)
    flower((-.375,-.199,-.775),.244,H,q)
    flower((-.68,-.283,-.61),.306,P,q)
    glint(.53,1.00,.213);glint(-.963,.389,.135)
def stream():
    q=group((-.127,0,0),(0,-15,-16))
    box(Z,(1.274,.32,2.21),V,.158,g=q)
    box((0,-.073,0),(1.211,.245,2.138),D,.12,g=q)
    box((0,-.168,0),(1.077,.096,1.938),J,.047,g=q)
    box((0,-.228,.881),(.394,.054,.095),K,.026,g=q)
    check((-.304,-.227,.715),.304,4,q,Y)
    box((0,-.201,-.819),(.399,.075,.071),W,.032,g=q)
    box((0,-.246,-.55),(.887,.105,.225),Y,.052,g=q)
    heart((0,-.293,.047),.48,R,9,q)
    heart((.664,-.244,.749),.396,P,16)
    heart((.863,-.283,.032),.208,H,-11)
    heart((-.883,-.294,-.358),.242,P,-17)
    glint(.33,-.864,.137)
def booties():
    for j in [-1,1]:
        q=group((j*.521,0,-.15),(0,-j*11,j*14-23))
        a,h=(A,B) if j==-1 else (H,P)
        box((0,-.071,-.371),(.895,1.456,.251),W,.12,g=q)
        box((0,-.076,-.158),(.89,1.451,.495),a,.212,g=q)
        box((0,.213,.043),(.866,.918,.814),a,.287,g=q)
        ring((0,.214,.41),.355,.132,W,q,Z)
        disc((0,.214,.452),.255,.024,h,q,Z,.009)
        disc((0,.214,.473),.208,.019,X,q,Z,.007)
        for i in [0,1]:
            box((0,-.409+.132*i,.102+.089*i),(.437,.123,.068),W,.033,(25,0,0),q)
        heart((0,-.796,-.161),.152,h,0,q)
    heart((0,.051,.962),.367,R,9)
    glint(-.682,.763,.161,-.146);glint(.686,.844,.119,-.146)
def ratluk():
    disc((0,0,-.491),1.138,.181,M,rot=Z,bev=.081)
    disc((0,0,-.402),1.014,.069,W,rot=Z)
    ring((0,0,-.394),1.07,.045,G,rot=Z)
    ring((0,0,-.357),.859,.022,A,rot=Z)
    for i,(x,y,z,r,a) in enumerate([(-.386,-.244,-.059,-15,H),(.351,-.227,-.059,16,O),(0,.361,-.06,11,P),(0,.058,.556,-8,P)]):
        q=group((x,y,z),(0,0,r))
        box(Z,(.636,.611,.593),a,.112,g=q)
        box((0,0,.252),(.606,.591,.114),W,.056,g=q)
        for k in range(8):
            ball((.237*sin(7.48*k),-.301,.153+.069*cos(k*5)),.016+.012*(k%3),W,q)
        if i==3:
            for n in range(3):ball((.141*sin(n*2.1),.117*cos(n*2.1),.319),(.056,.114,.044),T if n else N,q,(0,0,43*n))
    glint(-.694,.654,.171);glint(.655,.497,.129)
def keys():
    q=group((-.159,0,.24),(0,36,-14))
    poly((0,0,-.728),[(-.166,.271),(.179,.27),(.179,-.674),(.047,-.853),(-.166,-.837),(-.166,-.664),(-.055,-.569),(-.166,-.487),(-.08,-.384),(-.166,-.301)],.178,M,.029,g=q)
    box((.066,-.094,-.888),(.042,.022,.797),D,.011,g=q)
    box(Z,(1.003,.396,1.107),D,.173,g=q)
    box((0,-.162,-.11),(.855,.165,.699),Y,.082,g=q)
    check((0,-.248,-.117),.68,6,q)
    disc((0,-.2,.348),.119,.045,M,q)
    disc((0,-.227,.348),.074,.02,K,q)
    ring((.05,.025,.899),.387,.067,M,rot=(4,0,49))
    wire([(.035,-.231,.514),(.033,-.326,.63),(.037,-.244,.833),(.061,.108,.833),(.06,.139,.673)],.041,M)
    for j,(x,y,z) in enumerate([(.678,.112,.024),(.216,-.233,-.609)]):
        wire([(.342,0,.728),(x,-.127,.536),(x,y,z+.276)],.034,G)
        h=group((x,y,z),(9,-14+32*j,(-1)**j*31))
        box(Z,(.648,)*3,R,.107,g=h)
        for u in [-.144,.144]:
            for v in [-.158,0,.158]:
                ball((u,-.322,v),.049,W,h)
                for k in [-1,1]:ball((k*.323,u,v),.049,W,h)
        ball((0,0,.322),.071,W,h)
def money():
    q=group(Z,(0,-7,-18))
    for i in range(3):
        h=group((.126*(i-1),.173-.128*i,.306),(0,(i-1)*18,0),q)
        box(Z,(1.136,.123,1.443),[T,A,N][i],.045,g=h)
        box((0,-.066,0),(.959,.026,1.297),[N,N,T][i],.012,g=h)
        disc((0,-.091,.339),.253,.047,N,h)
        for j in [-1,1]:
            disc((j*.383,-.088,.548),.057,.027,T if i!=2 else N,h)
    box((0,.212,-.223),(2.102,.283,1.373),X,.135,g=q)
    box((0,-.249,-.223),(2.113,.374,1.381),U,.179,g=q)
    box((0,-.434,-.223),(1.911,.054,1.194),C,.026,g=q)
    box((0,-.463,-.223),(1.841,.051,1.129),U,.024,g=q)
    check((-.375,-.495,.086),.77,8,q,G)
    box((.703,-.496,-.233),(.871,.149,.545),X,.073,g=q)
    disc((.542,-.592,-.233),.176,.101,G,q)
    for x,z,y in [(-.836,-.616,-.603),(-.349,-.788,-.729)]:
        disc((x,y,z),.314,.153,G,q,bev=.045)
        disc((x,y-.081,z),.232,.033,L,q)
        star((x,y-.121,z),.173,G,g=q)
    glint(.852,.631,.168);glint(-1.086,.566,.142)
def studio():
    global col
    col=s.collection
    for p,power,width,tint in [((-3,-4,6),590,4.2,(1,.91,.8)),((4,-3,2),315,3.5,(.68,.85,1)),((1,3,4),730,3,(1,.79,.54)),((-3,1,1),120,2,(.49,.76,1))]:
        b.ops.object.light_add(type='AREA',location=p)
        o=b.context.object;o.data.energy=power;o.data.shape='DISK';o.data.size=width;o.data.color=tint
        o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
    b.ops.object.camera_add()
    s.camera=b.context.object;s.camera.data.type='ORTHO'
def frame(i):
    cam=s.camera
    elev=rad({1:19,13:19,15:14,11:33,10:26}.get(i,10))
    cam.location=(0,-10*cos(elev),10*sin(elev))
    cam.rotation_euler=(pi/2-elev,0,0)
    b.context.view_layer.update()
    inv=cam.matrix_world.inverted()
    coords=[]
    for obj in col.objects:
        if obj.type=='EMPTY':continue
        tr=inv@obj.matrix_world
        if obj.type=='MESH':coords.extend(tr@v.co for v in obj.data.vertices)
        else:coords.extend(tr@Vector(v) for v in obj.bound_box)
    bounds=[(min(c[i] for c in coords),max(c[i] for c in coords)) for i in (0,1)]
    cam.data.ortho_scale=1.096*max(v-u for u,v in bounds)
    cam.location+=cam.rotation_euler.to_matrix()@Vector([sum(z)/2 for z in bounds]+[0])
    for field in ('rotation_euler','location'):cam.keyframe_insert(field,frame=i)
    cam.data.keyframe_insert('ortho_scale',frame=i)
studio()
actions={2:stars,3:honk,4:workshop,5:rush,6:seats,7:honest,8:wedding,9:stream,10:booties,11:ratluk,12:keys,14:money,1:lambda:car(0),13:lambda:car(1),15:lambda:car(2)}
for i,goal in enumerate(goals,1):
    if 'all' not in pick and 'source' not in pick and str(i) not in pick:continue
    s.frame_set(i)
    col=b.data.collections.new(goal[1]);s.collection.children.link(col)
    actions[i]()
    frame(i)
    s.render.filepath=str(out/(goal[0]+'.png'))
    if 'source' not in pick:b.ops.render.render(write_still=True)
    col.hide_render=True
if 'all' in pick or 'source' in pick:
    s.frame_end=len(goals)
    for index,coll in enumerate(s.collection.children,1):
        coll.hide_render=False
        for ob in coll.objects:
            for f in (index-1,index,index+1):
                ob.hide_render=ob.hide_viewport=f!=index
                for key in ['hide_render','hide_viewport']: ob.keyframe_insert(key,frame=f)
    s.frame_set(1);s.render.filepath='//renders/icon-'
    for area in b.context.screen.areas:
        if area.type=='VIEW_3D':
            area.spaces.active.region_3d.view_perspective='CAMERA'
            area.spaces.active.overlay.show_overlays=False
            area.spaces.active.shading.color_type='MATERIAL'
    b.ops.wm.save_as_mainfile(filepath=str(out/'Zuta-Smena.blend'),compress=True)
