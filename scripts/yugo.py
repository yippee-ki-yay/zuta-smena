"""Build the original Belgrade player car with Blender. Run from the project root.

blender -b --factory-startup --python-exit-code 1 -P scripts/yugo.py

Dimensions and contemporary reference photos: FIA homologation A-5244, Nov 1984,
pages 1, 2 and 13. Model units are metres. We construct the panels in vehicle
coordinates (+X right, +Y up, -Z forward) and convert to Blender once at export.
The origin is below the midpoint of the wheelbase, on the road.
"""
import math
from math import pi, sin, cos, sqrt
from pathlib import Path
from functools import lru_cache

import bpy
from mathutils import Vector, Matrix

bpy.ops.wm.read_factory_settings(use_empty=True)
OUT = Path(__file__).resolve().parent.parent / 'public' / 'yugo'
OUT.mkdir(parents=True, exist_ok=True)

X, Y, Z = (Vector(axis) for axis in ((1, 0, 0), (0, 1, 0), (0, 0, 1)))
ZERO = Vector((0, 0, 0))
WHITE = 'ffffff'
RUBBER = '212126'
BLACK = '111216'
GAP = '1d1516'
STEEL = 'b3b4ae'
SILVER = 'e1e1da'
SHADOW = '101012'
CHARCOAL = '2e2c2b'
GRAPHITE = '393734'


@lru_cache(None)
def rgb(s):
    def linear(x):
        return x / 12.92 if x < .04045 else ((x + .055) / 1.055) ** 2.4
    return tuple(linear(int(s[i:i + 2], 16) / 255) for i in (0, 2, 4))


def shade(col, value):
    return tuple(min(1, max(0, c * value)) for c in (rgb(col) if isinstance(col, str) else col))


def mix(a, b, t):
    return a + (b - a) * t


def clamp(v, a=0., b=1.):
    return max(a, min(v, b))


def curve(keys, u):
    if u <= keys[0][0]:
        return keys[0][1]
    for (a, v), (b, w) in zip(keys, keys[1:]):
        if u <= b:
            return mix(v, w, (u - a) / (b - a))
    return keys[-1][1]


def steps(n, start=0., end=1.):
    return [mix(start, end, i / n) for i in range(n + 1)]


def xyz(v):
    return v[0], -v[2], v[1]


def aligned(axis, up=None):
    axis = Vector(axis).normalized()
    if up is None:
        up = Z if abs(axis.z) < .9 else Y
    right = up.cross(axis).normalized()
    return right, axis.cross(right).normalized()


class Part:
    """One mesh per material and moving part. All fine details are batched."""
    def __init__(self, name, metal=0., rough=.52, base=WHITE, pivot=ZERO):
        self.name, self.metal, self.rough, self.base, self.pivot = name, metal, rough, base, pivot
        self.verts, self.colors, self.faces, self.smooth = [], [], [], []
        pieces.append(self)

    def vertex(self, p, col):
        self.verts.append(Vector(p))
        self.colors.append(rgb(col) if isinstance(col, str) else col)
        return len(self.verts) - 1

    def face(self, indices, normal=None, smooth=True):
        # Collapse the occasional triangle at a clipped wheel arch or window corner.
        idx = []
        for i in indices:
            if not idx or (self.verts[i] - self.verts[idx[-1]]).length_squared > 1e-16:
                idx.append(i)
        if len(idx) > 1 and (self.verts[idx[0]] - self.verts[idx[-1]]).length_squared < 1e-16:
            idx.pop()
        if len(idx) < 3:
            return
        if normal is not None:
            a, b, c = [self.verts[i] for i in idx[:3]]
            if (b - a).cross(c - a).dot(normal) < 0:
                idx.reverse()
        self.faces.append(idx)
        self.smooth.append(smooth)

    def poly(self, points, color, normal=None):
        self.face([self.vertex(p, color) for p in points], normal, False)

    def grid(self, rows, color, normal=None, smooth=True, wrap=False, loop=False):
        ids = [[self.vertex(p, color(i, j) if callable(color) else color)
                for j, p in enumerate(row)] for i, row in enumerate(rows)]
        m, n = len(ids), len(ids[0])
        for i in range(m if loop else m - 1):
            a, b = ids[i], ids[(i + 1) % m]
            for j in range(n if wrap else n - 1):
                k = (j + 1) % n
                self.face([a[j], a[k], b[k], b[j]], normal(i, j) if callable(normal) else normal, smooth)

    def refine(self,detail=False):
        """Split long panel spans so plates and door skins buckle together."""
        self.faces, old_faces = [], self.faces
        self.smooth, old_smooth = [], self.smooth
        crossings = {}
        def split(face, axis, plane):
            high, low = [], []
            for k, i in enumerate(face):
                j = face[k-1]
                a = self.verts[i][axis]-plane
                b = self.verts[j][axis]-plane
                if (a>1e-6 and b<-1e-6) or (b>1e-6 and a<-1e-6):
                    key = min(i,j), max(i,j), axis, plane
                    if key not in crossings:
                        t = a/(a-b)
                        p = self.verts[i].lerp(self.verts[j],t)
                        col = tuple(mix(u,v,t) for u,v in zip(self.colors[i],self.colors[j]))
                        crossings[key] = self.vertex(p,col)
                    high.append(crossings[key])
                    low.append(crossings[key])
                if a>=-1e-6:
                    high.append(i)
                if a<=1e-6:
                    low.append(i)
            return high, low

        for face, smooth in zip(old_faces, old_smooth):
            stack = [face]
            close = any(abs(self.verts[i].z)>1.38 or abs(self.verts[i].x)>.639 for i in face)
            if close or detail:
                cuts=((0,.036),(1,.037),(2,.039)) if detail else ((0,.069),(2,.126),(1,.131))
                for axis, step in cuts:
                    coords=[self.verts[i][axis] for i in face]
                    lo,hi=min(coords),max(coords)
                    if hi-lo < step*1.13:
                        continue
                    for g in range(math.floor(lo/step)+1,math.ceil(hi/step)):
                        plane = g*step
                        new=[]
                        for chunk in stack:
                            v=[self.verts[i][axis] for i in chunk]
                            if min(v)+1e-6<plane<max(v)-1e-6:
                                new.extend(split(chunk, axis, plane))
                            else:
                                new.append(chunk)
                        stack=new
            for chunk in stack:
                if len(chunk)>2:
                    self.faces.append(chunk)
                    self.smooth.append(smooth)

    def build(self):
        if not self.faces:
            return
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata([xyz(p - self.pivot) for p in self.verts], [], self.faces)
        mesh.polygons.foreach_set('use_smooth', self.smooth)
        tint = mesh.color_attributes.new(name="Tint", type='BYTE_COLOR', domain='POINT')
        tint.data.foreach_set("color", [v for col in self.colors for v in (*col, 1.)])
        mesh.update()
        obj = bpy.data.objects.new(self.name, mesh)
        obj.location = xyz(self.pivot)
        bpy.context.scene.collection.objects.link(obj)
        mat = bpy.data.materials.new(self.name)
        mat.use_nodes = True
        mat.use_backface_culling = True
        bsdf = mat.node_tree.nodes.get("Principled BSDF")
        bsdf.inputs["Base Color"].default_value = (*rgb(self.base), 1)
        bsdf.inputs["Metallic"].default_value = self.metal
        bsdf.inputs["Roughness"].default_value = self.rough
        if self.name in ('Glass','DoorGlass'):
            bsdf.inputs["Alpha"].default_value = .34
            mat.surface_render_method = 'BLENDED'
        if self.name in ('Lacquer','DoorLacquer'):
            bsdf.inputs['Coat Weight'].default_value = .5
            bsdf.inputs['Coat Roughness'].default_value = .145
        mesh.materials.append(mat)


pieces = []
paint = Part('Lacquer', .14, .255, 'ffbd16')
trim = Part('Rubber', .04, .53)
cabin = Part('Cabin', .01, .79)
chrome = Part('Chrome', .68, .25)
mirror = Part('Mirrors', .93, .08)
glass = Part('Glass', .18, .12, '7997a5')
stop = Part('Stop', .16, .28)
reverse = Part('Reverse', .19, .27)
head = Part('Headlamps', .23, .2)
dash = Part('Dials', .02, .6)
gearstick = Part('Gearstick', .25, .43, pivot=Vector((0,.434,-.167)))
tuning = Part('Tuning', .09, .29, pivot=Vector((.079,.451,-.367)))
volume = Part('Volume', .09, .29, pivot=Vector((-.079,.451,-.367)))
indicator = {s:Part('SignalL' if s<0 else 'SignalR', .13, .29) for s in [-1,1]}
warning = {s:Part('ArrowL' if s<0 else 'ArrowR', .05, .51) for s in [-1,1]}
dipper = Part('Dipper',.11,.57,pivot=Vector((-.615,.721,-.436)))
hazards = Part('Hazard',.08,.47,pivot=Vector((-.563,.721,-.436)))
parking = Part('Handbrake',.02,.56,pivot=Vector((0,.44,.197)))


def tube(part, path, radius, color, n=6, closed=False, flat=1.):
    points = list(map(Vector, path))
    rows, normals, a = [], [], None
    for i, p in enumerate(points):
        prev = points[i - 1] if closed or i > 0 else p
        nxt = points[(i + 1) % len(points)] if closed or i + 1 < len(points) else p
        t = (nxt - prev).normalized()
        if a is None:
            a, b = aligned(t)
        else:
            b = t.cross(a).normalized()
            a = b.cross(t).normalized()
        r = radius[i] if isinstance(radius, list) else radius
        normals.append([a * cos(2*pi*j/n) + b * (flat * sin(2*pi*j/n)) for j in range(n)])
        rows.append([p + v * r for v in normals[-1]])
    part.grid(rows, color, lambda i, j: normals[i][j], wrap=True, loop=closed)


def revolve(part, center, axis, profile, color, n=20, closed=False):
    """Lathe a profile in (axial distance, radius), optionally with a colour per ring."""
    center = Vector(center)
    axis = Vector(axis).normalized()
    a, b = aligned(axis)
    ray = [a*cos(j*2*pi/n) + b*sin(j*2*pi/n) for j in range(n)]
    rows = [[center + axis*h + v*r for v in ray] for h, r in profile]
    part.grid(rows, (lambda i, j: color[i]) if isinstance(color, list) else color,
              wrap=True, loop=closed)


def cylinder(part, center, axis, depth, radius, color, n=16, rim=0):
    h, r, c = depth/2, radius, min(rim, depth*.46, radius*.40)
    profile = [(-h, 0), (-h, r-c), (-h+c, r), (h-c, r), (h, r-c), (h, 0)]
    revolve(part, center, axis, profile, color, n)


def ring(part, center, axis, radius, thickness, color, n=24, sides=6):
    revolve(part, center, axis, [(thickness*cos(u), radius-thickness*sin(u))
            for u in steps(sides, 0, 2*pi)[:-1]], color, n, True)


def round_rect(w, h, rx=0., ry=None, nc=3, horizontal=0, vertical=0):
    """Counterclockwise rounded rectangle centred at the origin."""
    if ry is None:
        ry = rx
    points = []
    for k, (sx, sy) in enumerate([(1, 1), (-1, 1), (-1, -1), (1, -1)]):
        for t in steps(nc, k*pi/2, (k + 1)*pi/2):
            points.append(((w*.5-rx)*sx + rx*cos(t), (h*.5-ry)*sy + ry*sin(t)))
        if k in (0, 2):
            for t in steps(horizontal + 1)[1:-1]:
                points.append(((w*.5-rx)*sx*(1-2*t), h*.5*sy))
        else:
            for t in steps(vertical + 1)[1:-1]:
                points.append((w*.5*sx, (h*.5-ry)*sy*(1-2*t)))
    return points


def box(part, center, dims, color, r=0., bevel=None, rot=None, nc=2):
    c = Vector(center)
    a, b, f = (rot @ d for d in (X, Y, Z)) if rot is not None else (X, Y, Z)
    w, h, d = dims
    if r == 0:
        rear = [c + a*(u*w/2) + b*(v*h/2) - f*(d/2) for u,v in [(1,1),(-1,1),(-1,-1),(1,-1)]]
        front = [p + f*d for p in rear]
        part.poly(front, color)
        part.poly(rear[::-1], color)
        part.grid([rear, front], color, smooth=False, wrap=True)
        return
    r = min(r, w*.49, h*.49)
    q = min(r*.65 if bevel is None else bevel, r*.99, d*.48)
    rows = [[c + a*u + b*v + f*z for u,v in round_rect(w-2*s, h-2*s, r-s, nc=nc)]
            for z,s in [(-d/2,q),(-d/2+q,0),(d/2-q,0),(d/2,q)]]
    part.grid(rows, color, wrap=True)
    part.poly(rows[0][::-1], color)
    part.poly(rows[-1], color)


def axes(right, up, front):
    return Matrix((right, up, front)).transposed()


def ax(a):
    return Matrix.Rotation(a, 3, 'X')


def ay(a):
    return Matrix.Rotation(a, 3, 'Y')


def az(a):
    return Matrix.Rotation(a, 3, 'Z')


# Body in white. Shoulder and waist creases continue across the doors and wings.
A, B, C = -.648, .452, 1.586
F, R = -1.633, 1.613
AXLES = (-1.075, 1.075)

# Passenger door has its own hinge, including the inner panel, quarterlight,
# window seal, lock, door handle, mirror and exterior trim.
hinge = Vector((.730,.605,A))
shell_parts = (paint,trim,cabin,chrome,glass,mirror)
door_parts = tuple(Part('Door'+part.name,part.metal,part.rough,part.base,pivot=hinge) for part in shell_parts)
def door_group(side,enabled):
    global paint,trim,cabin,chrome,glass,mirror
    paint,trim,cabin,chrome,glass,mirror = door_parts if side==1 and enabled else shell_parts


def sill(z):
    return .224 + .016*(abs(z)/1.65)**2


def top(z):
    return .856 + .026 * ((z - A) / (C - A))


def width(y, z):
    x = curve([(.18,.695),(.25,.719),(.31,.737),(.41,.751),(.443,.753),(.452,.75),
               (.461,.754),(.652,.757),(.696,.756),(.71,.755),(.72,.753),(.88,.724),
               (1.34,.610)], y)
    return x + .007*clamp((z+.40)*.77) - .024*clamp((abs(z)-1.40)/.244)**2


def hood_bound(z):
    return curve([(F,.709),(-1.624,.752),(-1.594,.775),(-1.55,.784),
                  (-1.36,.802),(-1.10,.826),(-.843,.846),(A,.856)], z)


def flank_top(z):
    if z < A:
        return hood_bound(z)
    if z > C:
        return curve([(C,.882),(1.609,.807),(R,.756)], z)
    return top(z)


def flank(sign,y,z,offset=0):
    return Vector((sign*(width(y,z)+offset),y,z))


def arch_angle(z):
    return min(abs(z-c) for c in AXLES)


def sides(s):
    cuts = [F,-1.624,-1.594,-1.55,-1.48,-1.434,-.663,A,-.448,-.203,.008,.236,
            B,.610,.715,.738,1.458,1.543,C,1.609,R]
    base = [(z, sill(z)) for z in cuts if arch_angle(z)>.355]
    for axle in AXLES:
        base += [(axle + u*.355, sill(axle + u*.355)) for u in (-1, 1)]
        base += [(axle+.355*cos(t), .286+.355*sin(t)) for t in steps(24,0,pi)]
    base.sort()
    rows = []
    for z, h in base:
        ys = [.30,.403,.439,.445,.451,.457,.465,.615,.679,.691,.701,.708,.717,.737,.776,.813]
        rows.append([flank(s,y,z) for y in [h,*[clamp(y,h,flank_top(z)) for y in ys],flank_top(z)]])
    levels = [.45,.78,.87,.94,.97,.65,.97,1.,1.,1.,1.,1.,1.,1.,1.,1.,1.,1.]
    if s==1:
        left=next(i for i,(z,h) in enumerate(base) if z==A)
        right=next(i for i,(z,h) in enumerate(base) if z==B)
        for panels,part in [(rows[:left+1],paint),(rows[left:right+1],door_parts[0]),(rows[right:],paint)]:
            part.grid(panels, lambda i,j:shade(WHITE,levels[j]),s*X)
        for z,sign in [(A,-1),(B,1)]:
            strip=[flank(s,y,z) for y in [.231,.303,.44,.59,.743,.856]]
            door_parts[0].grid([strip,[Vector((.669,w.y,w.z)) for w in strip]],lambda i,j:shade(WHITE,.59),Z*sign)
            tube(trim,[Vector((.662,w.y,w.z)) for w in strip],.009,BLACK,6)
        box(paint,(.642,.268,-.103),(.102,.088,1.09),shade(WHITE,.77),.014,.005)
    else:
        paint.grid(rows, lambda i,j:shade(WHITE,levels[j]),s*X)
    # Folded lip, rubber liner and recessed black wheel tub for each opening.
    for axle in AXLES:
        arc = steps(24,0,pi)
        def arcrow(r, dx):
            pts = [(axle+r, sill(axle+r))]
            pts += [(axle+r*cos(t), .286+r*sin(t)) for t in arc]
            pts += [(axle-r, sill(axle-r))]
            return [flank(s,h,z,dx) for z,h in pts]
        rings = [(.355,.0),(.346,.006),(.336,.013),(.327,.014),(.321,.011),(.320,.003)]
        paint.grid([arcrow(*pair) for pair in rings],
                   lambda i,j:shade(WHITE,[1.,1.,1.,.96,.83,.48][i]),s*X)
        lip = arcrow(.320,.003)
        inner = [Vector((.49*s,p.y,p.z)) for p in arcrow(.408,0)]
        mid = [Vector((.717*s,p.y,p.z)) for p in arcrow(.373,0)]
        trim.grid([lip,mid,inner],lambda i,j: [RUBBER,SHADOW,'07070a'][i],lambda i,j:Y*(-1)+Z*(-2*cos(pi*j/26)))
        trim.poly(inner,SHADOW,s*X)
        # Visible lower wheel well edge; hanging rubber mudflap just aft of tyre.
        box(trim,(s*.646,.191,axle+.319),(.159,.167,.011),'242328',.017,.002,ax(.08))
    for low,high in [(F,-1.43),(-.72,.72),(1.43,R)]:
        rows = []
        for z in steps(4, low, high):
            y=sill(z)
            rows.append([flank(s,y,z), (s*.708,y-.024,z), (s*.656,y-.034,z),(s*.46,y-.035,z)])
        trim.grid(rows,lambda i,j:['303031','1f1f23','17181b','16171a'][j],s*X - Y)
    door_group(s,True)
    # Front door skin, separation lines, latch and lock hardware.
    for z in [A,B]:
        trace = [flank(s,y,z+.012*clamp((.38-y)/.14),.001)
                 for y in [.232,.302,.416,.442,.451,.462,.617,.684,.699,.711,.784,top(z)]]
        tube(trim,trace,.0027,GAP,5)
    tube(trim,[flank(s,sill(z)+.008,z,.001) for z in steps(8,A+.012,B+.012)],.0024,GAP,5)
    h, z = .792, B-.136
    # Local right/up/out basis for each side.
    rot = ay(s*pi/2) @ ax(-.146)
    c = flank(s,h,z,.004)
    box(trim,c,(.134,.058,.012),BLACK,.011,.004,rot)
    box(chrome,c+s*.006*X,(.124,.051,.011),STEEL,.009,.004,rot)
    box(trim,c+s*.010*X-Y*.006,(.083,.029,.010),'18181b',.009,.003,rot)
    box(chrome,c+s*.017*X+Y*.009,(.115,.020,.018),SILVER,.006,.003,rot)
    c = flank(s,.746,z+.043,.006)
    cylinder(chrome,c,s*X,.011,.011,STEEL,12,.001)
    box(trim,c+s*.006*X,(.003,.013,.003),SHADOW)
    door_group(s,False)
    # Front amber repeater, below the hood seam.
    c = flank(s,.661,-1.389,.003)
    box(trim,c,(.056,.033,.011),RUBBER,.008,.002,ay(s*pi/2))
    box(indicator[s],c+s*.007*X,(.050,.027,.011),'ed8419',.006,.004,ay(s*pi/2))
    if s==1:
        p=flank(s,.607,.633,.004)
        for dist,rad,col in [(0,.065,GAP),(.004,.059,'414143'),(.009,.052,RUBBER)]:
            cylinder(trim,p+X*dist,X,.01,rad,col,20,.002)
        box(trim,p+X*.018,(.021,.068,.017),'333337',.003)
        cylinder(chrome,p+X*.031,X,.004,.009,STEEL,12)
        box(trim,p+X*.035,(.002,.007,.002),BLACK)


for side in (-1,1):
    sides(side)

# Floorpan, engine cradle and rear transverse spring.
box(trim,(0,.226,0),(.994,.114,3.056),SHADOW,.022)
box(trim,(0,.480,-1.099),(1.058,.506,.890),SHADOW,.04)
for axle in AXLES:
    cylinder(trim,(0,.261,axle),X,1.26,.042,'252426',10)
    for s in [-1,1]:
        tube(trim,[(.295*s,.229,axle-.088),(.593*s,.208,axle),(.295*s,.229,axle+.112)],.025,'343336')
        tube(trim,[(.575*s,.295,axle),(.515*s,.675,axle)],.037,BLACK)

# Greenhouse. Window apertures, folded panels, painted edges and rubber seals
# share a curved surface rather than overlaying glass on a solid cabin block.
def upper(u,v,s=1):
    z = mix(mix(A,-.164,v), mix(C,1.187,v),u)
    y = mix(top(z),1.33+.012*sin(pi*u),v)
    return Vector((s*width(y,z),y,z))


def pillar(side,v):
    return mix(B,.412,v)


def door_uv(door, u, v, s):
    start=mix(A,-.164,v)
    end=mix(C,1.187,v)
    z=mix(start,pillar(s,v),u) if door else mix(pillar(s,v),end,u)
    return upper((z-start)/(end-start),v,s)


def screen(u,v,s):
    edge=upper(0 if s<0 else 1,v)
    k=2*u-1
    bow=1-k*k
    return Vector((k*edge.x,edge.y+bow*mix(.017,.032,v),
                   edge.z+s*bow*(mix(.064,.068,v) if s<0 else mix(.035,.037,v))))


def outer_shell(surface,normal,w,h,margins,ns=(8,6),corner=.037):
    # Geometry in metres in the uv plane, mapped onto each nonplanar pane.
    left,bottom,right,topmargin = margins
    u0,v0,w1,h1 = left,bottom,w-left-right,h-bottom-topmargin
    def outline(pad,r,depth,exterior=False):
        if exterior:
            shape = round_rect(w,h,0,nc=4,horizontal=ns[0],vertical=ns[1])
        else:
            shape = round_rect(w1-2*pad,h1-2*pad,r,nc=4,horizontal=ns[0],vertical=ns[1])
        return [surface((x+(w/2 if exterior else u0+w1/2))/w,
                        (y+(h/2 if exterior else v0+h1/2))/h) + normal*depth for x,y in shape]
    outer = outline(0,0,0,True)
    waist = outline(-.005,corner+.005,0)
    seal = outline(0,corner,-.004)
    paint.grid([outer,waist,seal], lambda i,j:shade(WHITE,[1.,.96,.69][i]),normal,wrap=True)
    cabin.grid([[p-normal*.021 for p in outer],[p-normal*.021 for p in seal]],
               '333134',-normal,wrap=True)
    layers = [(0,-.004),(.003,.0025),(.008,.004),(.018,.0025),(.024,-.004),(.025,-.012)]
    gaskets=[outline(pad,max(.009,corner-.78*pad),e) for pad,e in layers]
    trim.grid(gaskets,lambda i,j:['0e1013','27262a','353437','242328','0c1016','1a191b'][i],normal,wrap=True)
    trim.grid([gaskets[-1], [p-normal*.024 for p in seal]],BLACK, -normal,wrap=True)
    # Fill the glass with a curved grid precisely following the gasket.
    r, pad=max(.009,corner-.78*.025),.025
    rows=[]
    ys=[pad+r-r*cos(t) for t in steps(4,0,pi/2)[:-1]]
    ys+=steps(ns[1]+1,pad+r,h1-pad-r)
    ys+=[h1-pad-r+r*sin(t) for t in steps(4,0,pi/2)[1:]]
    for y in ys:
        dy=max(0,pad+r-min(y,h1-y))
        dx=sqrt(max(0,r*r-dy*dy))
        x0,x1=pad+r-dx,w1-pad-r+dx
        rows.append([surface((u0+x)/w,(v0+y)/h)-.012*normal
                     for x in [x0,*steps(ns[0]+1,pad+r,w1-pad-r),x1]])
    glass.grid(rows,lambda i,j:shade(WHITE,.84 if i<2 or i>len(ys)-3 else 1.),normal)


for s in (-1,1):
    normal = (s*X+.216*Y).normalized()
    door_group(s,True)
    outer_shell(lambda u,v:door_uv(True,u,v,s),normal,.88,.49,(.034,.009,.023,.031),corner=.027)
    door_group(s,False)
    outer_shell(lambda u,v:door_uv(False,u,v,s),normal,.956,.49,(.023,.009,.20,.03),corner=.051)
    door_group(s,True)
    tube(trim,[door_uv(True,1,v,s) + .001*normal for v in steps(6)],.0027,GAP,5)
    # Front quarterlight divider and opening latch.
    def qlight(v):
        u0=upper(0,v,s).z
        u1=upper(1,v,s).z
        return upper((-.345-u0)/(u1-u0),v,s)
    tube(trim,[qlight(t)-.006*normal for t in steps(6,.04,.55)],.012,RUBBER,7)
    tube(chrome,[qlight(t)+.005*normal for t in steps(6,.044,.540)],.0017,STEEL,4)
    box(trim,qlight(.127)-normal*.009-Z*.023,(.031,.022,.049),RUBBER,.007)
    door_group(s,False)
    for t in [.23,.726]:
        c=door_uv(False,.047,t,s)
        cylinder(trim,c,s*X,.028,.012,BLACK,10)
    tube(trim,[upper(u,1,s) for u in steps(14)],.009,'343338',6)
    tube(chrome,[upper(u,1,s)+Y*.005+X*.005*s for u in steps(14)],.0025,STEEL,5)

    windnormal=(s*Z+.94*Y).normalized()
    outer_shell(lambda u,v:screen(u,v,s),windnormal,1.35,.637,
                (.038,.019,.038,.021) if s<0 else (.056,.028,.056,.043),
                (16,9),corner=.049 if s<0 else .044)
    if s>0:
        # Rear demister conductors stop at the two bus bars inside the gasket.
        for t in steps(9,.157,.815):
            tube(trim,[screen(u,t,s)-windnormal*.0115 for u in steps(12,.066,.934)],.00062,'825036',3)
        for u in (.066,.934):
            tube(trim,[screen(u,t,s)-windnormal*.011 for t in steps(6,.15,.822)],.00155,'755046',4)
        for u in (.012,.988):
            tube(trim,[screen(u,t,s)+windnormal*.0007 for t in steps(10)],.0028,GAP,5)


def rooftop(u,v):
    k=2*u-1
    edge=upper(v,1)
    center=mix(screen(.5,1,-1),screen(.5,1,1),v)
    dome=1.-k*k
    rise=(.032+.016*sin(pi*v))*dome
    crown=.009 * (1 - abs(k)**14) * sin(pi*v)
    return Vector((edge.x*k,edge.y+rise+crown, mix(edge.z,center.z,dome)))


roof = [[rooftop(u,v) for u in steps(28)] for v in steps(16)]
paint.grid(roof,WHITE,Y)
cabin.grid([[p-.031*Y for p in row] for row in roof],'80796e',-Y)
for s in (-1,1):
    tube(cabin,[upper(t,1,s)-X*s*.019-Y*.019 for t in steps(12)],.027,'595651',6)
    tube(cabin,[upper(0,v,s)-X*s*.014-Y*.018+Z*.014 for v in steps(6)],.023,'514d4a',6)
    tube(trim,[screen(u,1,s)+Y*.0003 for u in steps(24)],.0024,RUBBER,5)


# Slightly crowned, ribbed bonnet with a rolled front lip.
def bonnet(u,z):
    f=clamp((z-F)/(A-F))
    k=2*u-1
    crease=-.008*clamp((abs(k)-.64)/.036)*clamp((.95-abs(k))/.08)*sin(pi*f)**.33
    y=hood_bound(z)
    x=width(y,z)
    return Vector((k*x,y+.017*(1-k*k)+crease,z-(1-k*k)*mix(.020,.064,f)))


zs=[F,-1.624,-1.594,-1.55,-1.48,-1.36,-1.24,-1.10,-.956,-.843,-.78,-.713,A]
us=[(k+1)/2 for k in [-1,-.955,-.90,-.815,-.746,-.69,-.665,-.644,-.618,-.448,
                       -.325,-.16,0,.16,.325,.448,.618,.644,.665,.69,.746,.815,.90,.955,1]]
paint.grid([[bonnet(u,z) for u in us] for z in zs], WHITE, Y-Z*.29)
for s in (-1,1):
    tube(trim,[bonnet(.5+s*.373,z)+.0006*Y for z in zs],.0023,GAP,5)
    cylinder(trim,bonnet(.5+s*.212,-.822)+.002*Y,Y,.008,.008,BLACK,8)
tube(trim,[bonnet(u,-.738)+Y*.0008 for u in us],.0026,GAP,5)
# Cowl air intake.
c=bonnet(.62,-.942)
box(trim,c+Y*.008,(.269,.024,.14),RUBBER,.01,.006,ax(-.063))
for i in range(9):
    p=c+Y*.021+Vector((0,i*.00095,(i-4)*.014))
    box(trim,p,(.219,.008,.006),'4d4d4e')
# Windshield wipers. The rear arm pivots beneath the glass.
for index,(s,base,tip,end) in enumerate([(-1,.352,.232,.092),(-1,.806,.674,.525),(1,.381,.572,.751)]):
    norm=(s*Z+.94*Y).normalized()
    anchor=screen(base,.017,s)+norm*.012
    middle=screen(tip,.158,s)+norm*.025
    cylinder(trim,anchor,norm,.024,.017,'1b191b',12,.002)
    cylinder(chrome,anchor+norm*.016,norm,.008,.008,STEEL,6)
    arm=Part('Wiper'+str(index),.15,.49,pivot=anchor)
    tube(arm,[anchor+norm*.009,anchor*.67+middle*.33+norm*.008,middle],.009,RUBBER,6)
    w=abs(end-tip)
    path=[screen(tip+x,.148-.09*x,s)+norm*.004 for x in steps(14,-w,w)]
    for k in (0,1):
        tube(arm,[p+norm*(.012*k) for p in path],.0058,'131417' if k==0 else '2c2b2e',5)
    tube(arm,[path[i]+norm*t for i,t in [(1,.011),(4,.021),(7,.026),(10,.021),(13,.011)]],.0055,RUBBER,5)
    box(arm,middle,(.064,.018,.023),'222327',.006)


# Side mirrors on stalks, one rear-facing reflective plate per housing.
for s in (-1,1):
    door_group(s,True)
    base=door_uv(True,.084,.084,s)
    box(trim,base,(.036,.053,.074),RUBBER,.013,.005,ax(.14))
    dest=Vector((s*.865,.945,-.494))
    tube(trim,[base,base+X*s*.047-Y*.009,dest-Y*.034-X*s*.029],.0175,'232225',8)
    rot=ay(-s*.28)
    box(trim,dest,(.151,.099,.069),'262527',.021,.016,rot,nc=4)
    box(trim,dest+rot@Z*.034,(.150,.097,.009),'141519',.021,.003,rot,nc=4)
    box(mirror,dest+rot@Z*.039,(.136,.082,.004),'a1b1b8',.015,.001,rot,nc=4)


    door_group(s,False)

# Wraparound bumpers. The red insert between the two PVC ribs follows the
# paint, including both curved ends.
def bumper(s):
    h=.391 if s<0 else .411
    z=-1.763 if s<0 else 1.727
    path=[]
    for q in steps(4,.301,.092)[:-1]:
        path.append((Vector((-.764,h,z-q*s)),-X))
    for a in steps(6,-pi/2,0):
        d=Vector((sin(a),0,s*cos(a)))
        path.append((Vector((-.672,h,z-.092*s))+.092*d,d))
    for x in steps(16,-.672,.672)[1:-1]:
        path.append((Vector((x,h,z)),s*Z))
    for a in steps(6,0,pi/2):
        d=Vector((sin(a),0,s*cos(a)))
        path.append((Vector((.672,h,z-.092*s))+.092*d,d))
    for q in steps(4,.092,.301)[1:]:
        path.append((Vector((.764,h,z-q*s)),X))
    profile=[(-.080,-.059,'16171a'),(-.013,-.059,'212125'),(-.004,-.054,'28292d'),
             (0,-.043,'323236'),(0,-.009,'2d2e32'),(-.004,-.006,'1b1c20'),
             (-.004,.008,'1b1c20'),(0,.011,'2d2e32'),(0,.046,'333438'),
             (-.009,.060,'37373b'),(-.027,.066,'3c3c3d'),(-.095,.064,'212225')]
    rows=[[p+n*off+Y*y for off,y,col in profile] for p,n in path]
    trim.grid(rows,lambda i,j:profile[j][2],lambda i,j:path[i][1]+Y*(profile[j][1]*4))
    for i,d in [(0,-Z*s),(-1,-Z*s)]:
        trim.poly(rows[i],'242326',d)
    paint.grid([[p-n*.002+Y*y for y in (-.004,.006)] for p,n in path],WHITE,lambda i,j:path[i][1])
    for x in [-.491,.491]:
        cylinder(trim,(x,h-.022,z),s*Z,.004,.007,BLACK,9)
    return z


zf,zr=bumper(-1),bumper(1)
# Nose and tail aprons.
for s,z in [(-1,F),(1,R)]:
    ys=[sill(z),.284,.323,.449,.482,.518,.64,.683,.708]
    rows=[]
    for h in ys:
        q=curve([(.22,-.116),(.319,-.045),(.442,-.018),(.557,-.010),(.708,0)],h)
        rows.append([Vector((k*width(h,z),h,z+s*q*(1-k**4))) for k in steps(16,-1,1)])
    paint.grid(rows,lambda i,j:shade(WHITE, [.5,.64,.88,.58,.65,.77,.82,.8,.91][i]),s*Z)
    trim.grid([rows[0],[(p.x*.686,.18,p.z*.811) for p in rows[0]]],SHADOW,-Y)
    for x in [-1,1]:
        trim.grid([[p for p in row] for row in
                   [[flank(x,y,z),flank(x,y,z)-s*.128*Z-.08*x*X] for y in ys]],SHADOW,s*Z)

# Grille frame, slats and periodic vertical supports.
box(trim,(0,.577,-1.634),(1.426,.252,.030),'17191b',.026,.009,ax(-.064))
box(trim,(0,.576,-1.648),(.978,.229,.017),'090b0f',.012,.004,ax(-.064))
for x in steps(13,-.464,.464):
    box(trim,(x,.572,-1.663),(.005,.21,.012),'28292a',rot=ax(-.064))
for h in steps(11,.475,.678):
    box(trim,(0,h,-1.668-.064*(h-.578)),(.940,.008,.019),'343438',rot=ax(-.064))
box(trim,(0,.698,-1.664),(1.387,.017,.020),RUBBER,.005)
box(chrome,(0,.703,-1.676),(1.328,.003,.002),STEEL)
# Front air intake beneath the bumper.
box(trim,(0,.303,-1.586),(.824,.072,.025),BLACK,.011)
for x in steps(22,-.389,.389):
    box(trim,(x,.302,-1.603),(.006,.062,.015),'343337')
for s in [-1,1]:
    # Pressed plated reflector and ridged halogen glass.
    p=Vector((.577*s,.573,-1.655))
    box(trim,p,(.222,.193,.022),'343435',.018,.008)
    box(trim,p-Z*.009,(.210,.175,.016),BLACK,.014,.005)
    box(chrome,p-Z*.015,(.196,.158,.022),'b3b5b3',.013,.006)
    box(head,p-Z*.027,(.181,.142,.012),'b5b2a0',.009,.004)
    rows=[]
    for v in steps(8,-1,1):
        rows.append([p+Vector((u*.088,.067*v,-.035-.003*(1-u*u)-.005*(1-v*v)))
                     for u in steps(16,-1,1)])
    head.grid(rows,lambda i,j:shade('eeeddf',(.52+.48*sin(i*pi/8))*(.83 if j%3 else 1.)), -Z)
    for x in steps(14,-.081,.081):
        box(head,p+Vector((x,0,-.044)),(.0014,.127,.0021),'d7d1c6')
    box(trim,(s*.565,.391,-1.752),(.204,.094,.028),BLACK,.011,.005)
    box(indicator[s],(s*.565,.391,-1.764),(.188,.078,.015),'c66113',.009,.005)
    for x in steps(13,-.082,.082):
        box(indicator[s],(s*.565+x,.391,-1.773),(.004,.064,.003),'eb831d')

# Tailgate is a separate folded panel. Its upper edge and seams meet the glass.
def hatch(u,h):
    k=2*u-1
    t=screen(u,0,1)
    if h>.808:
        p=Vector((k*width(.808,1.609),.808,1.609+.047*(1-k*k)))
        return p.lerp(t,(h-.808)/(.882-.808))
    profile=curve([(.708,.003),(.720,.027),(.731,.038),(.783,.043),(.808,.047)],h)
    z=curve([(.708,R),(.763,R),(.808,1.609)],h)
    return Vector((k*width(h,z),h,z+profile*(1-k*k)))


hatchheights=[.708,.720,.731,.771,.797,.808,.822,.846,.882]
paint.grid([[hatch(u,y) for u in steps(28)] for y in hatchheights],WHITE,Z+Y*.3)
tube(trim,[hatch(u,.714)+Z*.001 for u in steps(28)],.0055,BLACK,6)
for u in [.012,.988]:
    tube(trim,[hatch(u,y)+Z*.001 for y in hatchheights],.0028,GAP,5)
for q,r,color in [(0,.022,BLACK),(.005,.017,STEEL),(.009,.013,'282a29')]:
    cylinder(chrome,hatch(.5,.768)+Z*q,Z,.013,r,color,14)
box(chrome,(0,.767,1.672),(.003,.017,.004),'747475')
# Resolve the gap between the folded lower edge of the bonnet and grille.
trim.grid([[bonnet(u,F)+Z*.006-Y*.0005 for u in us],
           [Vector((bonnet(u,F).x,.665,F+.002)) for u in us]],BLACK,-Z)
# Tapered mounts behind the bumpers cover the aperture at each return.
for sign,z in [(-1,-1.651),(1,1.622)]:
    box(trim,(0,.401 if sign<0 else .42,z),(1.455,.105,.151),RUBBER,.019,.013)
# Hatch surround and two plate lamps flanking the registration.
box(trim,(0,.595,1.611),(.961,.201,.019),'4b4542',.022,.007)
box(paint,(0,.597,1.620),(.946,.187,.013),shade(WHITE,.6),.019,.005)
for s in [-1,1]:
    box(trim,(s*.347,.597,1.644),(.068,.144,.073),'1a191c',.011,.008)
    box(trim,(s*.347,.603,1.678),(.061,.129,.012),'242327',.008,.004)
    box(chrome,(s*.312,.601,1.657),(.003,.086,.032),'d7d7c8')
    for dy in [-.045,.045]:
        cylinder(chrome,(s*.347,.597+dy,1.684),Z,.002,.0036,'939188',8)
    # Black lamp gasket, folded stainless internal rim, fluted lenses.
    x=s*.602
    box(trim,(x,.596,1.621),(.242,.207,.037),BLACK,.012,.004)
    box(chrome,(x,.596,1.641),(.228,.191,.007),'898888',.008,.002)
    box(trim,(x,.596,1.646),(.223,.187,.004),'141416',.007,.001)
    for part,cx,cy,w,h,tint in [
          (indicator[s],x+s*.048,.645,.123,.082,'ff8e0a'),
          (reverse,x-s*.063,.645,.091,.082,'e1decf'),
          (stop,x,.552,.215,.087,'ed1110')]:
        box(part,(cx,cy,1.652),(w,h,.013),shade(tint,.54),.005,.003)
        nx=round(w/.008)
        rows=[]
        for v in steps(5,-1,1):
            rows.append([Vector((cx+u*(w*.5-.002),cy+v*(h*.5-.002),
                                 1.658+.003*(1-u*u)+.002*(1-v*v)+.001*(j%2)))
                         for j,u in enumerate(steps(nx,-1,1))])
        part.grid(rows,lambda i,j:shade(tint,(.55+.29*(j%2)+.11*(i%2))*(.68 if i==0 else 1)),Z)
        for dy in [-.32,0,.32]:
            box(part,(cx,cy+dy*h,1.664),(w-.006,.0014,.0013),shade(tint,1.15))
    for dx in [-.088,.088]:
        cylinder(chrome,(x+dx,.599,1.665),Z,.006,.0043,'c0b8b4',8)
    box(trim,(s*.423,.292,1.598),(.122,.082,.072),BLACK,.01,.005)
    box(chrome,(s*.423,.292,1.638),(.107,.063,.016),'a00505' if s<0 else 'c4c3ba',.006,.003)
# Exhaust muffler, pipe, heat-darkened tip.
tube(trim,[(-.206,.17,.376),(-.244,.158,.814),(-.337,.172,1.175),
           (-.327,.174,1.486),(-.321,.187,1.64)],.029,'454342',12)
box(trim,(-.312,.168,1.32),(.219,.097,.329),'68625d',.041,.027)
revolve(chrome,(-.322,.184,1.526),Z,
        [(0,.027),(.131,.029),(.163,.029),(.166,.027),(.166,.023),(.035,.022),(.035,0)],
        ['554e49','685f59','898782','c2c1bd','676668','19191a','090709'],18)

# A tiny, hand-drawn monoline alphabet for stamped metal, badges and dials.
# Coordinates are eighths of nominal letter height, six wide and eight tall.
GLYPHS={
 '0':['105061675818070110'], '1':['06283830','1050'],
 '2':['0607185867650160'], '3':['07185867655424','546361501001'],
 '4':['580262','5850'], '5':['680804546361501001'], '6':['67581807011050635414'],
 '7':['086820'], '8':['105061635414030110','145465675818070514'],
 '9':['145465675818070514','6561501001'],
 'Y':['083468','3430'], 'U':['080110506168'], 'G':['67581807011050616434'],
 'O':['105061675818070110'], 'B':['00085867655404','5463615000'],
 'A':['00284860','1454'], 'Z':['08680060'], 'K':['0800','680460'],
 'S':['675818070514546361501001'], 'R':['00085867655404','3460'],
 'T':['0868','3830'], 'V':['08204068'], 'E':['68080060','0454'], 'M':['0008346860'],
 'P':['00085867655404'], 'H':['0800','6860','0464'], 'F':['000868','0454'],
 '-':['1464'], '/':['0068'], ' ':[]}


def lettering(part, msg, center, right, up, w, h, stroke, color, advance=1.34):
    right=Vector(right).normalized()
    up=Vector(up).normalized()
    normal=right.cross(up)
    for i,ch in enumerate(msg):
        c=Vector(center)+right*((i-(len(msg)-1)*.5)*w*advance)
        for chars in GLYPHS[ch]:
            path=[c+right*((int(x)/6-.5)*w)+up*((int(y)/8-.5)*h) for x,y in zip(chars[::2],chars[1::2])]
            for p,q in zip(path,path[1:]):
                diff=(q-p).normalized()
                side=normal.cross(diff)*stroke*.5
                p=p-diff*stroke*.30
                q=q+diff*stroke*.30
                part.poly([p-side,q-side,q+side,p+side],color,normal)


for s,y,z in [(1,.598,1.639),(-1,.385,-1.768)]:
    # Serbian BG plate with a fictional registration and a two-colour crest.
    c=Vector((0,y,z))
    def plaque(dx,dy,dz):
        return c+s*X*dx+Y*dy+s*Z*dz
    box(trim,c,(.543,.137,.018),BLACK,.010,.003)
    box(trim,plaque(0,0,.011),(.528,.113,.006),'f5f5ef',.007,.002)
    box(trim,plaque(-.240,0,.015),(.043,.107,.0013),'13419e',.002,.0003)
    lettering(trim,'SRB',plaque(-.240,-.029,.016),s*X,Y,.0073,.012,.0023,WHITE,1.52)
    lettering(trim,'BG',plaque(-.162,0,.016),s*X,Y,.035,.065,.010,'0e1012',1.47)
    lettering(trim,'045-YU',plaque(.094,0,.016),s*X,Y,.037,.066,.009,'0e1012',1.39)
    # Cross, shield and simplified four firesteels.
    crest=[(-.104,.033),(-.071,.033),(-.071,.005),(-.076,-.005),(-.087,-.012),(-.099,-.005),(-.104,.005)]
    trim.poly([plaque(px,py,.016) for px,py in crest],'d4171b',s*Z)
    for w,h in [(.032,.005),(.005,.042)]:
        box(trim,plaque(-.0875,.011,.0165),(w,h,.0005),WHITE)
    for dx in [-.009,.009]:
        for dy in [-.008,.009]:
            box(trim,plaque(-.0875+dx,.012+dy,.0166),(.006,.004,.0005),WHITE)
    lettering(trim,'BG',plaque(-.0875,-.029,.016),s*X,Y,.009,.013,.003,'262328',1.49)
    for px in [-.207,.246]:
        cylinder(chrome,plaque(px,.011,.015),s*Z,.004,.0048,STEEL,8)
    box(trim,plaque(0,-.061,.012),(.265,.007,.0013),'272528')

# Injection-moulded silver emblems, black pressed backplates and lock.
for caption,xc,w in [('YUGO',-.545,.212),('45',.562,.104)]:
    q=math.copysign(1.,xc)
    center=hatch(.5+xc/1.481,.782)
    rot=ay(q*.086)@ax(-.078)
    box(trim,center+Z*.005,(w,.046,.012),BLACK,.004,.001,rot)
    lettering(chrome,caption,center+Z*.012,rot@X,rot@Y,.034,.029,.0067,SILVER,1.38)
# The first-series Zastava emblem above the grille.
crestrot=ax(-.52)@ay(pi)
c=Vector((0,.746,-1.65))
box(trim,c,(.079,.043,.010),RUBBER,.004,.002,crestrot)
box(chrome,c+crestrot@Z*.006,(.073,.038,.004),'c7c3bb',.003,.001,crestrot)
box(trim,c+crestrot@Z*.009,(.065,.029,.004),'20232b',.002,.001,crestrot)
lettering(chrome,'Z',c+crestrot@Z*.012,-X,crestrot@Y,.034,.018,.0045,SILVER)

# One reusable 13-inch stamped wheel, including sidewall beads, a grooved
# 145-section tyre, ten vents, four nuts and a dark centre cap.
w0=Vector((.66,.275,-1.075))
wheel=Part('WheelFR',.18,.46,pivot=w0)
tyre=[(-.069,.158),(-.073,.189),(-.077,.221),(-.074,.25),(-.066,.267),
      (-.052,.275),(-.026,.275),(-.024,.267),(-.020,.267),(-.018,.275),
      (.018,.275),(.020,.267),(.024,.267),(.026,.275),(.052,.275),(.066,.267),
      (.074,.25),(.077,.221),(.074,.195),(.073,.184),(.060,.158)]
revolve(wheel,w0,X,tyre,
        ['101012','1d1d1f','252527','28292b','2c2b2d','303132','333232',
         '141416','141416','313133','313133','141416','141416','333232','343436',
         '302f2f','262628','212123','272729','1a1b1d','121315'],36)
# Raised pair of concentric ribs and angled tread grooves on the outer shoulder.
for rad in [.243,.196]:
    ring(wheel,w0+X*.074,X,rad,.0018,'353438',36,4)
for i in range(48):
    ang=i*2*pi/48
    def tread(a,x,r):
        return w0+X*x+r*(Y*cos(ang+a)+Z*sin(ang+a))
    wheel.poly([tread(0,.030,.2754),tread(.012,.030,.2754),tread(.047,.054,.2754),tread(.031,.054,.2754)],BLACK,
               Y*cos(ang)+Z*sin(ang))
steel=[(-.069,0),(-.069,.166),(-.061,.176),(.074,.176),(.078,.174),
       (.078,.170),(.068,.167),(.047,.167),(.034,.155),(.033,.144),(.042,.137),
       (.057,.123),(.063,.101),(.063,.087),(.053,.072),(.052,.061),(.065,.052),(.065,0)]
revolve(wheel,w0,X,steel,
        ['212124','2b2c2e','585857','a9aaa8','dad9d5','e4e3dd','aaa9a4','96938c',
         '5c5b58','666665','afada5','deddd8','c6c5be','afada6','868580','52504b','252426','222224'],32)
for i in range(10):
    a=(i+.5)*pi/5
    # Recessed dark pockets with a fine reflected bevel at the inner edge.
    def slot(t,u,offset):
        r=.141+t
        ang=a+u/.145
        x=curve([(.130,.052),(.137,.042),(.144,.033),(.155,.034)],r)+offset
        return w0+X*x+r*(Y*cos(ang)+Z*sin(ang))
    rows=[[slot(v,u,off) for u,v in round_rect(.041*m,.0128*m,.004*m,nc=2)]
          for m,off in [(1.1,.0014),(1.,.002),(.78,.0015)]]
    wheel.grid(rows,lambda j,k:['e3e2de','353538','161617'][j],X,wrap=True)
    wheel.poly(rows[-1],'161617',X)
for i in range(4):
    a=(i+.5)*pi/2
    q=w0+.0488*(Y*cos(a)+Z*sin(a))
    cylinder(wheel,q+.066*X,X,.011,.0135,'212122',8)
    cylinder(wheel,q+.073*X,X,.013,.0092,'b4b4b1',6,.0022)
revolve(wheel,w0,X,[(.069,.037),(.074,.036),(.082,.033),(.086,.028),(.086,0)],
        ['17181b','434447','242426','39393a','19191a'],20)
lettering(wheel,'Z',w0+X*.087,-Z,Y,.022,.018,.004,'c5c5c2')
cylinder(wheel,w0+X*.058+Y*.153,X,.045,.005,'121315',6)


def duplicate_wheels():
    source=bpy.data.objects['WheelFR']
    for label,x,z in [('FL',-.66,-1.075),('RL',-.66,1.075),('RR',.66,1.075)]:
        obj=source.copy()
        obj.name='Wheel'+label
        obj.location=xyz((x,.275,z))
        obj.rotation_euler.z=pi if x<0 else 0
        bpy.context.scene.collection.objects.link(obj)

# Cabin floor and kick panels.
box(cabin,(0,.278,.391),(1.092,.096,1.879),'201e21',.019)
box(cabin,(0,.332,0),(.174,.122,1.394),'2e2c2d',.033,.012)
box(cabin,(0,.559,-.621),(1.363,.118,.22),'28272a',.023)
box(cabin,(0,.575,1.307),(1.225,.453,.439),'39363a',.026)
box(cabin,(0,.806,1.308),(1.385,.023,.497),'4b4746',.010)
box(cabin,(0,.724,1.507),(1.406,.183,.118),'2b2b2c',.028)
for z in [1.211,1.25,1.291]:
    box(cabin,(0,.818,z),(1.044,.005,.011),'322f30')
for s in (-1,1):
    rot=ay(s*pi/2)
    box(cabin,(s*.686,.715,1.034),(.064,.147,1.15),'6b6861',.014)
    box(cabin,(s*.592,.478,1.059),(.119,.338,.787),'73706a',.014)
    box(cabin,(s*.695,.813,1.028),(.073,.069,1.139),'54534e',.014,.012,ax(-.012))
    box(cabin,(s*.701,.852,1.03),(.043,.018,1.14),RUBBER,.005,.005,ax(-.012))
    door_group(s,True)
    # Exposed enamel along the waist of the door and a moulded fabric panel.
    box(paint,(s*.691,.788,-.098),(.064,.132,1.084),shade(WHITE,.82),.012,.007,ax(-.006))
    box(cabin,(s*.701,.852,-.098),(.043,.018,1.093),RUBBER,.005,.005,ax(-.006))
    box(cabin,(s*.687,.55,-.098),(.063,.514,1.085),'86837e',.021)
    box(cabin,(s*.660,.547,-.098),(1.03,.478,.018),'aaa69e',.048,.006,rot,4)
    box(cabin,(s*.65,.671,-.114),(.895,.159,.009),'8f8a84',.037,.003,rot,4)
    box(cabin,(s*.646,.668,-.114),(.873,.146,.01),'a6a29a',.032,.003,rot,4)
    box(cabin,(s*.641,.548,.043),(.042,.093,.367),'807d77',.015,.006)
    box(cabin,(s*.615,.583,.047),(.082,.039,.39),'65625e',.014,.008)
    for z in [-.125,.219]:
        cylinder(cabin,(s*.574,.577,z),X,.008,.007,SHADOW,10)
        cylinder(chrome,(s*.569,.577,z),X,.003,.004,STEEL,10)
    box(cabin,(s*.642,.681,-.111),(.025,.051,.143),'625f5c',.006)
    box(cabin,(s*.628,.681,-.111),(.009,.043,.134),'17171b',.004)
    tube(chrome,[(s*.623,.68,-.079),(s*.614,.688,-.107),(s*.607,.69,-.163)],.009,STEEL,10)
    # Window crank, hub, round carpeted speaker grille and lock stem.
    cylinder(cabin,(s*.626,.649,-.327),X,.039,.032,'69655e',24,.005)
    tube(cabin,[(s*.611,.649,-.327),(s*.609,.692,-.401)],.011,'65625c')
    cylinder(cabin,(s*.59,.692,-.401),X,.041,.017,'57554e',18,.004)
    cylinder(cabin,(s*.643,.446,-.343),X,.046,.087,'656461',28,.006)
    cylinder(cabin,(s*.617,.446,-.343),X,.011,.078,'242425',28,.004)
    for i in range(-10,11):
        w=sqrt(.074**2-(i*.007)**2)
        box(cabin,(s*.611,.446+i*.007,-.343),(.006,.003,2*w),'615e5a')
    cylinder(cabin,(s*.679,.857,.388),Y,.057,.005,'201f20',10,.002)
    cylinder(cabin,(s*.679,.889,.388),Y,.015,.008,'15171a',10,.002)
    door_group(s,False)
    # Belt webbing lies just inside the central pillar.
    box(cabin,(s*.624,.794,.423),(.015,.868,.041),'242225',.004,.002,ax(-.079))
    box(cabin,(s*.628,1.069,.412),(.044,.050,.063),BLACK,.009)
    # Sun visor above the windshield.
    box(cabin,(s*.352,1.297,-.168),(.402,.070,.018),'69645e',.014,.004,ax(.701))
    box(cabin,(s*.344,.399,.052),(.453,.124,.499),'232123',.035,.017,ax(.063))


cloth=Part('Seatcloth',0.,.92)
def upholstery(xc,yc,zc,w,h,d,rot,col):
    """Padded bolsters with sewn contrasting piping and a pleated centre."""
    cabin=cloth
    center=Vector((xc,yc,zc))
    factor=[.58,.70,.92,1.,.94]
    rows=[]
    for along,extent in [(-.5,.85),(-.41,.99),(.275,1),(.441,.951),(.5,.844)]:
        rows.append([center+rot@Vector((u,v,d*along)) for u,v in round_rect(
            w*extent,h*extent,min(w,h)*.118,nc=3)])
    cabin.grid(rows,lambda i,j:shade(col,factor[i]),wrap=True)
    cabin.poly(rows[0][::-1],shade(col,.66))
    cabin.poly(rows[-1],shade(col,.88))
    tube(cabin,rows[-2],.0029,'4d4b49',4,True)
    for side in [-1,1]:
        p=center+rot@Vector((w*.399*side,0,-.428*d))
        box(cabin,p,(w*.17,h*.932,d*.44),shade(col,.958),.032,.019,rot,3)
    zone=center+rot@Vector((0,0,-.511*d))
    box(cabin,zone,(w*.639,h*.829,.014),shade(col,1.19),.006,.004,rot)
    for i in [-2,2]:
        p=zone+rot@Vector((0,i*h*.090,-.007))
        box(cabin,p,(.626*w,.003,.004),shade(col,.53),rot=rot)
    for i in [-.265,.265]:
        p=zone+rot@Vector((i*w,0,-.008))
        box(cabin,p,(.007,.812*h,.005),'756c5c',rot=rot)


for s in (-1,1):
    x=s*.347
    upholstery(x,.706,.311,.463,.534,.131,ax(.182),'a5a39d')
    upholstery(x,.456,.025,.465,.473,.108,ax(1.634),'a5a39d')
    for dx in [-.070,.070]:
        cylinder(cabin,(x+dx,.997,.371),Y,.137,.008,'888581',9)
    upholstery(x,1.071,.386,.254,.163,.107,ax(.075),'92908a')
    box(cabin,(s*.095,.466,.144),(.036,.085,.049),'222226',.006)
    box(cabin,(s*.095,.509,.144),(.029,.009,.039),'a72214',.004)

upholstery(0,.681,1.032,1.184,.397,.123,ax(.225),'92908a')
upholstery(0,.425,.797,1.205,.398,.125,ax(1.615),'85827f')

# One-piece grey fascia. The passenger recess has turned-over lips, returning
# cheeks and a raised badge on the vertical rear face.
grey='969591'
box(cabin,(0,.692,-.591),(1.348,.199,.202),'8d8c89',.021,.014)
box(cabin,(.228,.789,-.587),(.896,.051,.216),grey,.009,.006)
box(cabin,(.221,.782,-.47),(.864,.022,.03),'97958f',.006,.004)
box(cabin,(.364,.718,-.486),(.502,.109,.011),'3b3b3a',.006,.003)
box(cabin,(.364,.722,-.48),(.481,.091,.011),'5e5e5b',.004,.003)
box(cabin,(.368,.666,-.45),(.502,.013,.084),'76736f',.004,.002)
box(cabin,(.37,.674,-.409),(.505,.025,.012),'aaa7a0',.003,.002)
for a in [.115,.616]:
    box(cabin,(a,.719,-.453),(.016,.112,.079),'858481',.009,.003)
box(cabin,(.484,.732,-.47),(.091,.027,.005),'343435',.004,.002)
lettering(cabin,'YUGO',Vector((.484,.732,-.466)),X,Y,.015,.015,.0034,'efefea',1.36)
box(cabin,(.216,.648,-.46),(.882,.026,.108),grey,.007,.005)
box(cabin,(.376,.596,-.474),(.455,.084,.035),'73726d',.006,.005)
box(cabin,(.376,.615,-.45),(.074,.022,.019),'272729',.005,.003)
box(chrome,(.376,.615,-.441),(.058,.009,.005),'979590',.003)
box(cabin,(.007,.621,-.429),(.179,.037,.045),'3d3b3a',.006,.004)
box(cabin,(.007,.624,-.402),(.164,.026,.009),grey,.003,.002)
for s in [-1,1]:
    x=.011+s*.051
    box(cabin,(x,.717,-.472),(.1,.105,.05),grey,.009,.005)
    box(cabin,(x,.717,-.447),(.09,.09,.011),'696961',.006,.003)
    box(cabin,(x,.717,-.441),(.083,.083,.008),SHADOW,.004,.002)
    for i in range(-3,4):
        box(cabin,(x+i*.010,.717,-.437),(.0027,.076,.005),'2b292b')
        box(cabin,(x,.717+i*.0115,-.435),(.076,.003,.009),'383738',.001,.001,ax(-.315))
    box(cabin,(x+.023*s,.717,-.43),(.006,.074,.004),'4b4c49')
    box(chrome,(x+.012*s,.718,-.428),(.018,.005,.004),'9a9892')
    box(cabin,(x+.023*s,.686,-.426),(.004,.009,.001),'55c1cf')
    box(cabin,(x+.023*s,.746,-.426),(.004,.006,.001),'e4e6d7')
# Defroster grilles and the row of vents just under the windscreen rubber.
for x in [-.336,.337]:
    box(cabin,(x,.816,-.65),(.379,.003,.029),'494846',.003,.001)
    for i in range(3):
        box(cabin,(x,.818,-.66+i*.01),(.354,.003,.005),BLACK)
    for i in range(-5,6):
        box(cabin,(x+i*.033,.82,-.65),(.004,.002,.029),'777772')
# Centre tunnel, heater, cassette radio and gearstick.
box(cabin,(0,.488,-.468),(.235,.238,.135),'86847e',.011,.006,ax(-.136))
box(cabin,(0,.539,-.403),(.209,.096,.018),'3f3c3b',.006,.003)
for j,v in enumerate((.558,.538,.518)):
    box(cabin,(0,v,-.392),(.123,.006,.006),'151519')
    for k in range(21):
        c=('508eb3' if k<10 else 'c84b39') if j==0 else 'b9bab0'
        box(cabin,(-.056+.0056*k,v+.006,-.3915),(.0047,.0014 if k%5 else .0034,.002),c)
    pos=(-.035,.021,-.014)[j]
    box(cabin,(pos,v,-.381),(.024,.011,.019),'94928e',.003)
    for k in range(-3,4):
        box(cabin,(pos+.0027*k,v,-.371),(.001,.007,.001),'605e5a')
    box(cabin,(pos,v,-.3705),(.0019,.006,.0018),'ebe9d7')
# Heat, screen demisting and fan controls.
for x in [-.081,.081]:
    ring(cabin,(x,.539,-.391),Z,.019,.00095,'b7b4a8',24,5)
    for i in range(8):
        theta=(i-3.5)*.58
        box(cabin,(x+.022*sin(theta),.539+.022*cos(theta),-.391),(.0018,.0022,.002),'e9e6d8')
for s in [-1,1]:
    cylinder(cabin,(s*.081,.539,-.390),Z,.031,.014,'2b2827',20,.002)
    box(cabin,(s*.081,.546,-.373),(.002,.009,.0016),'d2cdc5')
box(cabin,(0,.451,-.383),(.205,.053,.026),'171618',.004)
box(cabin,(0,.462,-.369),(.097,.012,.004),'485748')
ring(cabin,(.079,.451,-.370),Z,.018,.0013,'797467',28,5)
ring(cabin,(-.079,.451,-.370),Z,.018,.0013,'797467',28,5)
for i,x in enumerate(steps(5,-.052,.052)):
    box(cabin,(x,.438,-.366),(.018,.011,.008),'393737',.002)
    lettering(cabin,str(i+1),Vector((x,.438,-.3613)),X,Y,.0028,.0045,.00062,'e3e0d6',1)
for s in [-1,1]:
    cylinder(tuning if s==1 else volume,(s*.079,.451,-.367),Z,.022,.016,'343336',18,.002)
    box(tuning if s==1 else volume,(s*.079,.461,-.355),(.002,.008,.002),'fbecd3')
    knob=tuning if s==1 else volume
    for theta in steps(28,0,2*pi)[:-1]:
        off=.016*Vector((sin(theta),cos(theta),0))
        tube(knob,[Vector((s*.079,.451,z))+off for z in (-.374,-.358)],.00079,'4d4843',5)
for i in range(4):
    cylinder(cabin,(0,.395+i*.017,-.167),Y,.017,.068-.012*i,'282529',12,.004)
tube(gearstick,[(0,.434,-.167),(0,.559,-.126)],.008,'7b7a77',8)
cylinder(gearstick,(0,.564,-.126),Y,.054,.026,'29272a',16,.011)
lettering(gearstick,'13',Vector((0,.592,-.132)),X,-Z,.005,.007,.0015,SILVER,2)
lettering(gearstick,'24',Vector((0,.592,-.120)),X,-Z,.005,.007,.0015,SILVER,2)
tube(gearstick,[(-.007,.592,-.126),(.008,.592,-.126)],.00055,'c4b48e',5)
for s in [-1,1]:
    tube(gearstick,[(.006*s,.592,-.129),(.006*s,.592,-.123)],.00048,'c4b48e',5)
for i in range(3):
    box(cabin,(-.456+.091*i,.405,-.507),(.058,.061,.011),BLACK,.005,.003,ax(-.47))

# Mechanical lever and ratchet cover in the gap between the front seats.
box(cabin,(0,.427,.148),(.073,.045,.16),'161618',.009,.004)
tube(parking,[(0,.439,.201),(0,.463,.11),(0,.489,.044)],.013,'242325',10)
cylinder(parking,(0,.493,.018),Vector((0,.107,-.994)),.12,.016,'2f2e2e',14,.004)
for q in range(9):
    z=-.033+q*.011
    cylinder(parking,(0,.493-(z-.018)*.107,z),Vector((0,.107,-.994)),.003,.0162,'1e1e21',14)
cylinder(parking,(0,.5,-.046),Vector((0,.107,-.994)),.015,.007,'bdb7ab',10,.001)

# Twin gauge pod. A 0–160 km/h speedometer and a period-style accessory tach.
pod=[(-.651,.654),(-.657,.783),(-.601,.811),(-.528,.846),
     (-.153,.846),(-.100,.820),(-.061,.779),(-.061,.654)]
def profile_ring(z,scale,dy=0):
    return [Vector((-.348+(u+.348)*scale, .749+(v-.749)*scale+dy,z)) for u,v in pod]
cabin.grid([profile_ring(z,sc) for z,sc in [(-.657,.80),(-.581,.98),(-.458,1.),(-.450,.993)]],
           lambda i,j:['6b6a68','8c8a86','94938f','a3a09b'][i],
           lambda i,j:(profile_ring(-.45,1.)[j]-Vector((-.348,.735,-.45))).normalized(),False,True)
cabin.poly(profile_ring(-.449,.988),'42413f',Z)
cabin.poly(profile_ring(-.448,.934),'767571',Z)
for i in range(5):
    x=-.615+.026*i
    box(cabin,(x,.721,-.446),(.025,.044,.013),'141515',.004,.002)
    switch=dipper if i==0 else hazards if i==2 else cabin
    box(switch,(x,.721,-.436),(.021,.038,.013),'a43026' if i==2 else '373738',.004,.002,ax(-.15))
    if i==2:
        tube(switch,[(x+a,.728+b,-.4274) for a,b in [(0,.006),(.006,-.004),(-.006,-.004)]],.00091,'ffefce',5,True)
    elif i==0:
        tube(switch,[(x+a,.728+b,-.4274) for a,b in [(.001,.005),(.005,.004),(.007,0),(.005,-.004),(.001,-.005)]],.00072,'dedfd4',5,True)
        for y in [.724,.728,.732]:
            tube(switch,[(x-.006,y,-.4274),(x-.001,y,-.4274)],.00076,'dedfd4',5)
    else:
        cylinder(dash,(x,.729,-.428),Z,.002,.0032,'cac4ab',8)
    box(switch,(x,.711,-.429),(.012,.0018,.002),'68645e')
# Recessed smoked-glass add-on instrument. A segmented speed and gear
# display is fitted on the inner glass in driver/instruments.ts.
box(cabin,(-.346,.834,-.434),(.174,.045,.032),'262627',.006,.003)
box(cabin,(-.346,.834,-.418),(.169,.041,.005),'101112',.004,.001)
box(cabin,(-.346,.834,-.416),(.161,.037,.002),'1a100a',.003,.0007)
for s in [-1,1]:
    c=Vector((-.346+s*.011,.781,-.419))
    box(cabin,c,(.022,.014,.006),'171919',.003,.001)
    a=warning[s]
    box(a,c+Z*.004,(.014,.0038,.002),'14422c')
    pts=[c+Vector((u*s,v,.0055)) for u,v in [(.001,.0057),(.010,0),(.001,-.0057)]]
    a.poly(pts,'14422c',Z)
for i in range(2):
    x=-.154+.036*i
    box(cabin,(x,.717,-.447),(.033,.044,.015),'121215',.004)
    box(cabin,(x,.717,-.439),(.026,.039,.014),'373739',.004,.002)
    box(dash,(x,.726,-.431),(.013,.004,.003),'cac4ab')

for rpm in (False,True):
    c=Vector((-.273 if rpm else -.420,.754,-.442))
    box(cabin,c,(.140,.141,.015),BLACK,.007,.002)
    cylinder(cabin,c+Z*.008,Z,.011,.066,'444244',36,.002)
    cylinder(cabin,c+Z*.012,Z,.009,.062,'121215',36)
    ring(cabin,c+Z*.018,Z,.0595,.0014,'777570',36,4)
    # Working odometer and backlit scales are fitted in the game.
    pivot=c+Z*.021
    pointer=Part('Tach' if rpm else 'Speed',.01,.42,pivot=pivot)
    pointer.poly([pivot+Vector((x,y,0)) for x,y in [(-.0022,-.009),(.0022,-.009),(.0009,.052),(-.0009,.052)]],
                  'ff561d',Z)
    cylinder(cabin,pivot+Z*.0003,Z,.003,.006,'383634',12,.001)
    cylinder(chrome,pivot+Z*.0021,Z,.001,.0032,'74716e',12)

# Period two-spoke wheel on a raked column, with indicator and wiper stalks.
hub=Vector((-.344,.735,-.299))
rake=ax(-.488)
axis=rake@Z
steering=Part('Steering',.04,.64,pivot=hub)
cylinder(cabin,hub-axis*.125,axis,.236,.038,'242427',20,.009)
p=hub-axis*.088
stalk=Part('Stalk',.04,.67,pivot=p)
for s in [-1,1]:
    arm=stalk if s<0 else cabin
    tube(arm,[p,p+X*s*.074,p+X*s*.154+Y*.013],.006,'262529')
    cylinder(arm,p+X*s*.163+Y*.013,X,.057,.012,'2f2f31',10,.003)
    cylinder(arm,p+X*s*.175+Y*.013,X,.002,.0126,'85837c',10)
    for q in [.184,.188]:
        cylinder(arm,p+X*s*q+Y*.013,X,.0012,.0121,'707173',10)
ign=hub+X*.073-axis*.061
cylinder(cabin,ign-X*.016,X,.064,.022,'212123',14,.003)
cylinder(chrome,ign+X*.014,X,.006,.016,'989291',16,.002)
key=Part('Key',.255,.45,pivot=ign+X*.017)
box(key,ign+X*.028,(.023,.005,.007),'babbbd',.001)
box(key,ign+X*.049,(.037,.027,.009),'232426',.005,.003)
box(key,ign+X*.049+Z*.005,(.026,.016,.003),'3f3f44',.003,.001)
ring(key,ign+X*.067-Y*.007,Z,.009,.0012,'b6b7bb',16,5)
# Cream/basalt two-spoke wheel with a moulded, chamfered hub. Its cast
# spokes flare where they join the rim and sweep out below the gauges.
horn=Part('HornPad',.048,.584,pivot=hub)
rim_color='6f6960'
ring(steering,hub,axis,.172,.0147,rim_color,104,16)
ring(steering,hub-axis*.004,axis,.158,.00087,'4b463e',88,4)
ring(steering,hub-axis*.004,axis,.186,.00088,'5e5850',88,4)
# Smooth finger scallops on the underside of the urethane rim.
for t in steps(44,0,pi*2)[:-1]:
    d=rake@Vector((sin(t),cos(t),0))
    box(steering,hub+d*.172-axis*.012,(.017,.018,.009),'665f57',.004,.003,rake@az(-t),2)
def wheelpoint(x,y,d):
    return hub+rake@Vector((x,y,d))
for side in [-1,1]:
    rows=[]
    for x,y,t,w,z in [(0,.001,.043,.055,.005),(.044,.000,.034,.041,.004),
                       (.063,-.011,.030,.03,.002),(.077,-.026,.027,.025,.001),
                       (.116,-.053,.026,.027,.001),(.132,-.061,.029,.031,.002),
                       (.142,-.068,.040,.040,.001),(.146,-.073,.046,.043,-.001)]:
        rows.append([wheelpoint(x*side,y+j*(t if j>0 else w),z+d) for j,d in
                     [(-1,-.009),(-1,.005),(-.97,.013),(-.88,.017),(0,.019),
                      (.88,.017),(.97,.013),(1,.006),(1,-.009),(.87,-.016),(-.87,-.016)]])
    steering.grid(rows,lambda i,j:shade('95918a',[.61,.66,.85,.98,1,.91,.85,.89,.68,.57,.64][j]),
                  lambda i,j:(rake@Vector((0,[0,-1,-1,-.4,-.2,.23,.58,1,1,0,-1][j],
                    [.1,.2,.74,1,1,1,.81,.24,-.25,-1,-.6][j]))),wrap=True)
def escutcheon(part,levels,col):
    points=[(-.061,.029),(-.025,.049),(.025,.049),(.061,.029),(.064,-.015),
            (.037,-.042),(-.037,-.042),(-.064,-.015)]
    ringpoints=[]
    for i,p in enumerate(points):
        a,b=points[i-1],points[(i+1)%len(points)]
        for t in steps(4):
            ringpoints.append([.25*((a[j]-p[j])*(1-t)**2+(b[j]-p[j])*t*t)+p[j] for j in [0,1]])
    rows=[[wheelpoint(x*scale,y*scale,d) for x,y in ringpoints] for scale,d,k in levels]
    part.grid(rows,lambda i,j:shade(col,levels[i][2]),lambda i,j:rows[i][j]-hub,wrap=True)
    part.poly(rows[-1],col,axis)
escutcheon(steering,[(.87,-.023,.49),(1.1,-.006,.65),(1.105,.019,.92),
                     (1.075,.025,1),(1.035,.027,.75)],'8c887f')
escutcheon(steering,[(1.015,.023,.45),(1.018,.027,.61),(.99,.029,.84)],'272621')
escutcheon(horn,[(.968,.022,.55),(.966,.032,.72),(.94,.036,.93),(.90,.037,1)],'857969')
# Moulded horn pictogram and bright recessed fork badge, with a dark key line.
tube(horn,[wheelpoint(x,y+.032,.0375) for x,y in [
    (-.004,.0005),(-.001,.0005),(.004,.003),(.004,-.003),(-.001,-.0005),(-.004,-.0005)]],.00055,'42392f',5,True)
for i in [-1,0,1]:
    tube(horn,[wheelpoint(.0057,.032+i*.002,.0374),wheelpoint(.008,.032+i*.003,.0374)],.00042,'42392f',4)
def badge(paths):
    for path in paths:
        for a,b in zip(path,path[1:]):
            u,v=a[0]-b[0],a[1]-b[1]
            for extra,z,col in [(.002,.0377,'483f35'),(0,.0395,'dddacf')]:
                mid=wheelpoint((a[0]+b[0])*.5,(a[1]+b[1])*.5,z)
                box(horn,mid,(math.hypot(u,v)+.003+extra,.0058+extra,.0036),
                    col,.0015,.001,rake@az(math.atan2(v,u)),2)
badge([[(-.021,.012),(-.004,.002),(-.004,-.022)],[(.004,-.022),(.004,.007),(.017,.019)]])

# Rear view mirror suspended from the centre of the windshield header.
p=Vector((0,1.205,-.308))
tube(cabin,[(0,1.323,-.205),(0,1.295,-.271),(0,1.263,-.308),p],.008,BLACK,8)
rot=ay(-.214)@ax(.105)
box(cabin,p,(.204,.070,.025),'1d1d1f',.011,.005,rot,3)
box(mirror,p+rot@Z*.013,(.192,.058,.005),'a0adb2',.009,.002,rot,3)
box(cabin,p-Y*.036,(.041,.012,.022),'1d1d1f',.003)
# Cowl and firewall, tucked behind the top of the dash. Keep the corner seals
# closed even at the driver's oblique viewing angle.
cabin.grid([[screen(u,.004,-1)-Y*.011+Z*.015 for u in steps(24)],
            [Vector(((2*u-1)*.710,.805,-.633)) for u in steps(24)],
            [Vector(((2*u-1)*.710,.778,-.527)) for u in steps(24)]],
           lambda i,j:['565553','7c7b76','928f88'][i],Y+Z)
box(cabin,(0,.489,-.612),(1.381,.420,.032),CHARCOAL)
for s in [-1,1]:
    for f in [True,False]:
        door_group(s,f)
        tube(cabin,[door_uv(f,u,0,s)-X*s*.014-Y*.008 for u in steps(18)],.014,RUBBER,7)
    door_group(s,False)
    tube(cabin,[upper(1,v,s)-X*s*.041-Z*.036-Y*.011 for v in steps(10)],.011,CHARCOAL,7)
    box(cabin,(s*.662,.501,-.508),(.049,.441,.183),CHARCOAL,.004)
    box(cabin,(s*.542,.418,.999),(.076,.218,.690),CHARCOAL,.004)

# Seated driver, visible from outside. The cockpit camera looks from the
# driver's eye point, so the occupant is a separate mesh and hidden there.
driver=Part('Driver',.02,.83)
jeans=Part('Knees',.025,.91)
rider=Vector((-.344,0,.147))
def oval(part, c, profiles, cols, n=14):
    rows=[[Vector(c)+Vector((rx*sin(t), y, rz*cos(t)+offset))
           for t in steps(n,0,2*pi)[:-1]] for y,rx,rz,offset in profiles]
    part.grid(rows,lambda i,j:cols[i],wrap=True)
    part.poly(rows[0][::-1],cols[0],-Y)
    part.poly(rows[-1],cols[-1],Y)

# The driver from the opening illustration. Broad shoulders, white cotton
# undershirt, receding hair and a thick drooping moustache.
oval(driver,rider,
     [(.44,.146,.099,.031),(.54,.194,.146,-.010),(.614,.226,.178,-.037),(.738,.235,.179,-.025),
      (.836,.223,.159,-.016),(.886,.205,.124,.000),(.939,.183,.101,.010),(.966,.122,.084,.013)],
     ['282e36','272b34','ddd8c5','f0eddd','f5f3e8','e4dfd7','dedbce','d7d2c9'],24)
oval(driver,rider,
     [(.842,.084,.043,-.129),(.889,.112,.081,-.071),(.936,.124,.079,-.052),
      (.965,.099,.085,.001),(1.046,.083,.084,.014)],
     ['9d5e44','aa694e','b67751','a05d42','ac6949'],22)
for s in [-1,1]:
    oval(driver,rider+s*X*.176,[(.78,.048,.072,-.023),(.852,.081,.093,-.021),(.905,.086,.09,0),
        (.953,.076,.061,.02),(.966,.045,.045,.023)],['995133','bc7450','c77d54','cb865f','b8744e'],14)
    tube(driver,[rider+Vector((s*x,y,z)) for x,y,z in [(.0,.833,-.179),(.055,.852,-.169),
        (.098,.892,-.145),(.117,.955,-.069),(.119,.972,.012),(.12,.958,.08)]],.009,'f5f3e8',8)
    tube(driver,[rider+Vector((s*x,y,z)) for x,y,z in [(.001,.873,-.178),(.035,.884,-.162),
        (.091,.926,-.122),(.099,.957,-.06),(.099,.969,.005)]],.0021,'c89a46',7)
for s in [-1,1]:
    # Vest straps and bound seam across the clavicle.
    band=[]
    for v,z,w in [(.845,-.174,.071),(.865,-.156,.096),(.917,-.119,.122),(.953,-.065,.137),
                  (.972,.001,.138),(.965,.053,.137),(.93,.084,.138)]:
        band.append([rider+Vector((s*(w+x),v+h,z)) for x,h in
                     [(-.017,.001),(-.013,.003),(.004,.003),(.015,0)]])
    driver.grid(band,lambda i,j:shade('f4f2e5',.88 if j in (0,3) else 1.),Y*.675-Z)
    for i in [0,3]:
        tube(driver,[r[i] for r in band],.0024,'e2dfce',6)
oval(driver,rider,
     [(.971,.057,.079,.002),(1.008,.083,.098,-.002),(1.041,.091,.110,-.008),
      (1.082,.095,.106,-.004),(1.125,.086,.101,-.002),(1.156,.087,.093,.002),
      (1.204,.076,.085,.006),(1.225,.052,.065,.008),(1.236,.020,.040,.014)],
     ['99593d','ae6b4e','c47d58','cc8462','cf8f67','d6976b','d3946b','c68a62','b47c59'],36)
oval(driver,rider,
     [(1.036,.067,.033,.070),(1.075,.084,.059,.049),(1.121,.096,.071,.033),
      (1.154,.096,.089,.020),(1.185,.09,.082,.024),(1.219,.077,.076,.018),
      (1.237,.043,.056,.016),(1.241,.021,.037,.015)],
     ['342722','2b201b','302321','352822','392c28','342721','3b2f2b','392d27'],20)
oval(driver,rider,
     [(1.077,.016,.019,-.111),(1.09,.019,.023,-.117),(1.132,.009,.009,-.098)],
     ['a86142','ce8660','bb734f'],12)
for s in [-1,1]:
    p=lambda u,v,w:rider+Vector((s*u,v,w))
    tube(driver,[p(.003,1.076,-.125),p(.019,1.076,-.122),p(.041,1.069,-.117),p(.057,1.051,-.102)],.0102,'241915',10)
    for i in range(4):
        tube(driver,[p(.006,1.083-.003*i,-.134),p(.021,1.082-.003*i,-.131),
                  p(.044+i*.003,1.071-.005*i,-.124),p(.06+i*.002,1.056-.004*i,-.102)],.0023,
              ['45302a','31211e','34211d','221919'][i],5)
    tube(driver,[p(.012,1.135,-.107),p(.039,1.142,-.101),p(.061,1.137,-.082)],.005,'382b25',7)
for s in [-1,1]:
    ear=rider+X*s*.093+Y*1.103-Z*.006
    oval(driver,ear,[(-.019,.004,.009,0),(0,.010,.014,.001),(.022,.005,.011,.002)],
         ['8e4f3e','c47e59','b77452'],8)
    tube(driver,[rider+Vector((.094*s,1.125,-.003)),rider+Vector((.069*s,1.123,-.091)),
                 rider+Vector((.008*s,1.122,-.115))],.003,RUBBER,5)
    # Thin metal teardrop frame and the cool sky caught in the tint.
    focus=rider+Vector((s*.039,1.116,-.107))
    shape=ay(-s*.322)
    outline=[focus+shape@Vector((s*(.031*sin(a)+.002*cos(a)),.019*cos(a)+.0028*sin(a),-.0025))
             for a in steps(28,0,2*pi)[:-1]]
    tube(driver,outline,.0018,'8f7754',6,True)
    def lens(u,v,d):
        return focus+shape@Vector((s*u,v,d))
    lensrows=[]
    for j in range(-6,7):
        v=j/6.02
        w=.0305*sqrt(1-v*v)
        lensrows.append([lens(.002*v+w*u,.019*v+.0028*w*u/.031,-.005+.003*u*u) for u in steps(9,-1,1)])
    driver.grid(lensrows,lambda i,j:['171618','282427','413b35','47423b','414140','292a2f','242729',
                                    '25282e','2a3236','39414d','545f64','65757a','7a7874'][i],-Z)
    tube(driver,[lens(.026,.012,.0002),lens(.043,.011,.001)],.003,'9c8b64',6)
    # Ears, sideburns and the strands above the temples.
    tube(driver,[rider+Vector((s*x,y,z)) for x,y,z in
                 [(.089,1.096,-.034),(.091,1.133,-.029),(.087,1.162,-.028),(.079,1.192,-.025)]],
         [.004,.009,.012,.007],'32241f',9)
    tube(driver,[ear+Vector((s*.009,y,z)) for y,z in [(-.009,-.002),(.009,-.005),(.013,0),(.003,.006)]],
         .0025,'d38b63',6)
    for j in range(6):
        tube(driver,[rider+Vector((s*x,y-.003*j,z+.003*j)) for x,y,z in
                     [(.048,1.222,-.049),(.063,1.217,-.042),(.079,1.198,-.026),(.086,1.173,-.016)]],
             .0021,'453830' if j%3 else '6a544a',5)
    # Lower nostril and cheek line, tapering into the moustache.
    tube(driver,[rider+Vector((s*x,y,z)) for x,y,z in [(.004,1.084,-.131),(.01,1.083,-.129),(.015,1.085,-.124)]],
         .0019,'5c2e25',6)
    tube(driver,[rider+Vector((s*x,y,z)) for x,y,z in [(.021,1.085,-.112),(.035,1.077,-.111),(.049,1.064,-.102)]],
         [.001,.0012,.00055],'a65f47',5)
    # The visible forearms and articulated hands are attached by src/driver.ts.
    tube(jeans,[rider+Vector((.084*s,.469,-.034)),rider+Vector((.115*s,.531,-.39)),
                 rider+Vector((.119*s,.432,-.503))],[.093,.083,.061],'30323e',16)
    oval(jeans,rider+Vector((.115*s,.506,-.388)),
         [(-.041,.076,.076,.003),(.013,.084,.087,.002),(.067,.077,.08,0),(.102,.046,.058,.015),(.107,.014,.021,.022)],
         ['252732','333441','343641','3e4048','434552'],14)
    tube(jeans,[rider+Vector((s*x,y,z)) for x,y,z in [(.17,.493,-.057),(.184,.548,-.262),(.188,.58,-.382)]],.0014,'836b50',5)
box(driver,rider+Vector((0,1.118,-.116)),(.026,.007,.004),'2b221f')
for i in range(3):
    tube(driver,[rider+Vector((q,1.051-.0027*i-.038*abs(q),-.121+.001*i+.004*(q/.03)**2)) for q in steps(10,-.029,.029)],
         .00195,['91412f','5d3227','b36750'][i],7)
# Smile creases, lower lip and shadow below the chin.
for v in (1.158,1.169):
    tube(driver,[rider+Vector((q,v-.002*cos(q*59),-.091+(v-1.158)*.45+.016*(q/.05)**2))
                 for q in steps(16,-.047,.047)],.00077,'bd825d',5)
tube(driver,[rider+Vector((q,1.03+q*q,-.115+.009*(q/.042)**2)) for q in steps(14,-.027,.027)],
    .0011,'a16950',6)
tube(driver,[rider+Vector((q,1.085,-.098+abs(q)*.23)) for q in [-.014,0,.014]],
     .002,'8f482f',6)
tube(driver,[rider+Vector((-.194,.949,.02)),rider+Vector((-.137,.945,-.099)),rider+Vector((-.028,.829,-.185)),
             rider+Vector((.104,.685,-.202)),rider+Vector((.173,.543,-.031))],.015,'202129',6)


def export_yugo():
    import sys
    sys.path.insert(0,str(Path(__file__).resolve().parent))
    from yugo_taxi import build_taxi
    build_taxi(globals())
    for comp in pieces:
        if comp in [cabin,cloth,door_parts[2]]:
            comp.refine(detail=True)
        elif comp in [paint,trim,chrome,*door_parts[:4]]:
            comp.refine()
    import os
    if not os.environ.get('YUGO_PREVIEW'):
        from yugo_bake import occlude
        occlude(pieces)
    for comp in pieces:
        comp.build()
    duplicate_wheels()
    bpy.ops.export_scene.gltf(
        filepath=str(OUT / 'yugo45.glb'), export_format='GLB', export_yup=True,
        export_texcoords=False, export_normals=True, export_vertex_color='ACTIVE',
        export_animations=False, export_skins=False, export_morph=False, export_lights=False,
        export_cameras=False, export_tangents=False, export_meshopt_compression_enable=True,
        export_meshopt_extension='EXT_meshopt_compression')


if __name__ == '__main__':
    export_yugo()
