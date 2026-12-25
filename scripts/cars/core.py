"""Mesh tools for the taxis Žika sells. Shared by body.py, cabin.py and wheels.py.

Everything a Part receives is in cabin coordinates: +X right, +Y up, -Z forward,
metres, with the driver, steering wheel and pedals exactly where the Yugo has
them. That way the arms, the phone, the passengers and the camera fit each car.
"""
import math
from contextlib import contextmanager
from functools import lru_cache
from math import pi, sin, cos, sqrt

import bpy
from mathutils import Vector, Matrix
from mathutils.geometry import delaunay_2d_cdt

X, Y, Z = (Vector(axis) for axis in ((1, 0, 0), (0, 1, 0), (0, 0, 1)))
ZERO = Vector((0, 0, 0))
WHITE, RUBBER, BLACK, GAP = 'ffffff', '212126', '111216', '0d0c0e'
STEEL, SILVER, SHADOW, GLOSS = 'b3b4ae', 'e1e1da', '0c0c0e', '0b0c0f'
# What a surface is made of, where one mesh has several. src/cars/finish.ts
# and src/driver/interior.ts read the number back from the first UV component.
PLAIN, PIANO, METAL, LEATHER, FABRIC, WOOD, PERFORATED, SUEDE = range(8)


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


def smooth(a, b, v):
    t = clamp((v - a) / (b - a))
    return t * t * (3 - 2 * t)


def steps(n, start=0., end=1.):
    return [mix(start, end, i / n) for i in range(n + 1)]


def curve(keys, u):
    if u <= keys[0][0]:
        return keys[0][1]
    for (a, v), (b, w) in zip(keys, keys[1:]):
        if u <= b:
            return mix(v, w, (u - a) / (b - a))
    return keys[-1][1]


def slopes(xs, ys):
    """Monotone tangents, so a table never overshoots the values in it."""
    n = len(xs)
    d = [(ys[i+1]-ys[i])/(xs[i+1]-xs[i]) for i in range(n-1)]
    if n == 2:
        return [d[0], d[0]]
    m = [d[0]]
    for i in range(1, n-1):
        if d[i-1]*d[i] <= 0:
            m.append(0.)
        else:
            a, b = xs[i]-xs[i-1], xs[i+1]-xs[i]
            w1, w2 = 2*b+a, b+2*a
            m.append((w1+w2)/(w1/d[i-1]+w2/d[i]))
    return m + [d[-1]]


def hermite(x0, x1, y0, y1, m0, m1, x):
    h = x1-x0
    t = (x-x0)/h
    return (y0*(1+2*t)*(1-t)**2 + m0*h*t*(1-t)**2 + y1*t*t*(3-2*t) + m1*h*t*t*(t-1))


class Table:
    """A smooth function through a few keys."""
    def __init__(self, keys):
        self.x, self.y = [k[0] for k in keys], [k[1] for k in keys]
        self.m = slopes(self.x, self.y) if len(keys) > 1 else [0.]

    def __call__(self, u):
        x = self.x
        if u <= x[0]:
            return self.y[0]
        if u >= x[-1]:
            return self.y[-1]
        i = next(i for i in range(len(x)-1) if u <= x[i+1])
        return hermite(x[i], x[i+1], self.y[i], self.y[i+1], self.m[i], self.m[i+1], u)


def spline(points, n=10, closed=False):
    """Centripetal Catmull-Rom through 2D or 3D points."""
    p = [Vector(q) for q in points]
    if len(p) == 2 and not closed:
        return [tuple(p[0].lerp(p[1], t)) for t in steps(n)]
    out = []
    m = len(p)
    for i in range(m if closed else m-1):
        b, c = p[i], p[(i+1) % m]
        a = p[i-1] if closed or i else b*2-c
        d = p[(i+2) % m] if closed or i+2 < m else c*2-b
        t0 = 0.
        t1 = t0+max(1e-6, (b-a).length**.5)
        t2 = t1+max(1e-6, (c-b).length**.5)
        t3 = t2+max(1e-6, (d-c).length**.5)
        for k in range(n):
            t = mix(t1, t2, k/n)
            u, v, w = a.lerp(b, (t-t0)/(t1-t0)), b.lerp(c, (t-t1)/(t2-t1)), c.lerp(d, (t-t2)/(t3-t2))
            q, r = u.lerp(v, (t-t0)/(t2-t0)), v.lerp(w, (t-t1)/(t3-t1))
            out.append(tuple(q.lerp(r, (t-t1)/(t2-t1))))
    if not closed:
        out.append(tuple(p[-1]))
    return out


def xyz(v):
    return v[0], -v[2], v[1]


def aligned(axis, up=None):
    axis = Vector(axis).normalized()
    if up is None:
        up = Z if abs(axis.z) < .9 else Y
    right = up.cross(axis).normalized()
    return right, axis.cross(right).normalized()


pieces = {}


class Part:
    """One mesh per material and moving part. Normals may be given exactly."""
    def __init__(self, name, metal=0., rough=.52, base=WHITE, pivot=ZERO):
        self.name, self.metal, self.rough, self.base, self.pivot = name, metal, rough, base, Vector(pivot)
        self.verts, self.colors, self.normals, self.uvs = [], [], [], []
        self.faces, self.smooth = [], []
        self.finish = PLAIN
        pieces[name] = self

    @contextmanager
    def made_of(self, finish):
        old, self.finish = self.finish, finish
        yield self
        self.finish = old

    def vertex(self, p, col, normal=None, uv=None):
        if uv is None:
            uv = (self.finish/8, 0.)
        self.verts.append(Vector(p))
        self.colors.append(rgb(col) if isinstance(col, str) else col)
        self.normals.append(normal)
        self.uvs.append(uv)
        return len(self.verts)-1

    def face(self, indices, normal=None, smooth=True):
        idx = []
        for i in indices:
            if not idx or (self.verts[i]-self.verts[idx[-1]]).length_squared > 1e-14:
                idx.append(i)
        if len(idx) > 1 and (self.verts[idx[0]]-self.verts[idx[-1]]).length_squared < 1e-14:
            idx.pop()
        if len(idx) < 3:
            return
        if normal is not None:
            a, b, c = [self.verts[i] for i in idx[:3]]
            if (b-a).cross(c-a).dot(normal) < 0:
                idx.reverse()
        self.faces.append(idx)
        self.smooth.append(smooth)

    def poly(self, points, color, normal=None):
        self.face([self.vertex(p, color) for p in points], normal, False)

    def grid(self, rows, color, normal=None, smooth=True, wrap=False, loop=False):
        ids = [[self.vertex(p, color(i, j) if callable(color) else color)
                for j, p in enumerate(row)] for i, row in enumerate(rows)]
        m, n = len(ids), len(ids[0])
        for i in range(m if loop else m-1):
            a, b = ids[i], ids[(i+1) % m]
            for j in range(n if wrap else n-1):
                k = (j+1) % n
                self.face([a[j], a[k], b[k], b[j]], normal(i, j) if callable(normal) else normal, smooth)

    def refine(self, cuts):
        """Split long spans so plates, trim and skins buckle together."""
        old_faces, self.faces = self.faces, []
        old_smooth, self.smooth = self.smooth, []
        crossings = {}

        def split(face, axis, plane):
            high, low = [], []
            for k, i in enumerate(face):
                j = face[k-1]
                a, b = self.verts[i][axis]-plane, self.verts[j][axis]-plane
                if (a > 1e-6 and b < -1e-6) or (b > 1e-6 and a < -1e-6):
                    key = min(i, j), max(i, j), axis, plane
                    if key not in crossings:
                        t = a/(a-b)
                        ni, nj = self.normals[i], self.normals[j]
                        crossings[key] = self.vertex(
                            self.verts[i].lerp(self.verts[j], t),
                            tuple(mix(u, v, t) for u, v in zip(self.colors[i], self.colors[j])),
                            ni.lerp(nj, t).normalized() if ni and nj else None,
                            tuple(mix(u, v, t) for u, v in zip(self.uvs[i], self.uvs[j])))
                    high.append(crossings[key])
                    low.append(crossings[key])
                if a >= -1e-6:
                    high.append(i)
                if a <= 1e-6:
                    low.append(i)
            return high, low

        for face, smooth_ in zip(old_faces, old_smooth):
            stack = [face]
            for axis, step in cuts:
                coords = [self.verts[i][axis] for i in face]
                lo, hi = min(coords), max(coords)
                if hi-lo < step*1.3:
                    continue
                for g in range(math.floor(lo/step)+1, math.ceil(hi/step)):
                    new = []
                    for chunk in stack:
                        v = [self.verts[i][axis] for i in chunk]
                        if min(v)+1e-6 < g*step < max(v)-1e-6:
                            new.extend(split(chunk, axis, g*step))
                        else:
                            new.append(chunk)
                    stack = new
            for chunk in stack:
                if len(chunk) > 2:
                    self.faces.append(chunk)
                    self.smooth.append(smooth_)

    def build(self):
        if not self.faces:
            return None
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata([xyz(p-self.pivot) for p in self.verts], [], self.faces)
        mesh.polygons.foreach_set('use_smooth', self.smooth)
        tint = mesh.color_attributes.new(name='Tint', type='BYTE_COLOR', domain='POINT')
        tint.data.foreach_set('color', [v for col in self.colors for v in (*col, 1.)])
        mesh.update()
        # Average the smooth faces around a vertex unless its normal is known.
        average = [Vector() for _ in self.verts]
        flat = [p.normal.copy() for p in mesh.polygons]
        for poly, is_smooth in zip(mesh.polygons, self.smooth):
            if is_smooth:
                for i in poly.vertices:
                    average[i] += flat[poly.index]*max(poly.area, 1e-9)
        custom = []
        for poly, is_smooth in zip(mesh.polygons, self.smooth):
            for i in poly.vertices:
                own = self.normals[i]
                n = Vector(xyz(own)) if own is not None else average[i] if is_smooth else flat[poly.index]
                custom.append(n.normalized() if n.length_squared > 1e-16 else flat[poly.index])
        mesh.normals_split_custom_set(custom)
        if any(uv != (0., 0.) for uv in self.uvs):
            layer = mesh.uv_layers.new(name='UVMap')
            # glTF counts v from the top.
            layer.uv.foreach_set('vector', [c for poly in mesh.polygons for i in poly.vertices
                                            for c in (self.uvs[i][0], 1-self.uvs[i][1])])
        obj = bpy.data.objects.new(self.name, mesh)
        obj.location = xyz(self.pivot)
        bpy.context.scene.collection.objects.link(obj)
        mat = bpy.data.materials.new(self.name)
        mat.use_nodes = True
        mat.use_backface_culling = True
        bsdf = mat.node_tree.nodes.get('Principled BSDF')
        bsdf.inputs['Base Color'].default_value = (*rgb(self.base), 1)
        bsdf.inputs['Metallic'].default_value = self.metal
        bsdf.inputs['Roughness'].default_value = self.rough
        if self.name in ('Glass', 'DoorGlass', 'Lens'):
            bsdf.inputs['Alpha'].default_value = .14 if self.name == 'Lens' else .34
            mat.surface_render_method = 'BLENDED'
        if self.name in ('Lacquer', 'DoorLacquer', 'LipLacquer'):
            bsdf.inputs['Coat Weight'].default_value = .5
            bsdf.inputs['Coat Roughness'].default_value = .145
        mesh.materials.append(mat)
        return obj


# --- Solids -----------------------------------------------------------------

def tube(part, path, radius, color, n=6, closed=False, flat=1.):
    points = list(map(Vector, path))
    rows, normals, a = [], [], None
    for i, p in enumerate(points):
        prev = points[i-1] if closed or i > 0 else p
        nxt = points[(i+1) % len(points)] if closed or i+1 < len(points) else p
        t = (nxt-prev).normalized()
        if a is None:
            a, b = aligned(t)
        else:
            b = t.cross(a).normalized()
            a = b.cross(t).normalized()
        r = radius[i] if isinstance(radius, list) else radius
        normals.append([a*cos(2*pi*j/n)+b*(flat*sin(2*pi*j/n)) for j in range(n)])
        rows.append([p+v*r for v in normals[-1]])
    part.grid(rows, color, lambda i, j: normals[i][j], wrap=True, loop=closed)


def revolve(part, center, axis, profile, color, n=20, closed=False):
    center, axis = Vector(center), Vector(axis).normalized()
    a, b = aligned(axis)
    ray = [a*cos(j*2*pi/n)+b*sin(j*2*pi/n) for j in range(n)]
    rows = [[center+axis*h+v*r for v in ray] for h, r in profile]
    part.grid(rows, (lambda i, j: color[i]) if isinstance(color, list) else color, wrap=True, loop=closed)


def cylinder(part, center, axis, depth, radius, color, n=16, rim=0):
    h, r, c = depth/2, radius, min(rim, depth*.46, radius*.40)
    revolve(part, center, axis, [(-h, 0), (-h, r-c), (-h+c, r), (h-c, r), (h, r-c), (h, 0)], color, n)


def ring(part, center, axis, radius, thickness, color, n=24, sides=6):
    revolve(part, center, axis, [(thickness*cos(u), radius-thickness*sin(u))
                                 for u in steps(sides, 0, 2*pi)[:-1]], color, n, True)


def round_rect(w, h, rx=0., ry=None, nc=3, horizontal=0, vertical=0):
    if ry is None:
        ry = rx
    points = []
    for k, (sx, sy) in enumerate([(1, 1), (-1, 1), (-1, -1), (1, -1)]):
        for t in steps(nc, k*pi/2, (k+1)*pi/2):
            points.append(((w*.5-rx)*sx+rx*cos(t), (h*.5-ry)*sy+ry*sin(t)))
        if k in (0, 2):
            for t in steps(horizontal+1)[1:-1]:
                points.append(((w*.5-rx)*sx*(1-2*t), h*.5*sy))
        else:
            for t in steps(vertical+1)[1:-1]:
                points.append((w*.5*sx, (h*.5-ry)*sy*(1-2*t)))
    return points


def box(part, center, dims, color, r=0., bevel=None, rot=None, nc=2):
    c = Vector(center)
    a, b, f = (rot @ d for d in (X, Y, Z)) if rot is not None else (X, Y, Z)
    w, h, d = dims
    if r == 0:
        rear = [c+a*(u*w/2)+b*(v*h/2)-f*(d/2) for u, v in [(1, 1), (-1, 1), (-1, -1), (1, -1)]]
        front = [p+f*d for p in rear]
        part.poly(front, color)
        part.poly(rear[::-1], color)
        part.grid([rear, front], color, smooth=False, wrap=True)
        return
    r = min(r, w*.49, h*.49)
    q = min(r*.65 if bevel is None else bevel, r*.99, d*.48)
    rows = [[c+a*u+b*v+f*z for u, v in round_rect(w-2*s, h-2*s, r-s, nc=nc)]
            for z, s in [(-d/2, q), (-d/2+q, 0), (d/2-q, 0), (d/2, q)]]
    part.grid(rows, color, wrap=True)
    part.poly(rows[0][::-1], color)
    part.poly(rows[-1], color)


def pod(part, center, dims, color, rot=None, nu=22, nv=12, square=2.6, back=1., tint=None):
    """A superellipsoid. `back` flattens the half that faces the rear."""
    c, r = Vector(center), rot or Matrix.Identity(3)
    w, h, d = (v/2 for v in dims)

    def power(v):
        return math.copysign(abs(v)**(2/square), v)
    rows = []
    for t in steps(nv, -pi/2, pi/2):
        row = []
        for a in steps(nu, 0, 2*pi)[:-1]:
            q = Vector((w*power(cos(t))*power(cos(a)), h*power(cos(t))*power(sin(a)), d*power(sin(t))))
            if q.z > 0:
                q.z *= back
            row.append(c+r@q)
        rows.append(row)
    part.grid(rows, tint or color, lambda i, j: rows[i][j]-c, wrap=True)


def axes(right, up, front):
    return Matrix((right, up, front)).transposed()


def ax(a):
    return Matrix.Rotation(a, 3, 'X')


def ay(a):
    return Matrix.Rotation(a, 3, 'Y')


def az(a):
    return Matrix.Rotation(a, 3, 'Z')


# --- Outlines in the two parameters of a surface ----------------------------

def area(poly):
    return .5*sum(a[0]*b[1]-b[0]*a[1] for a, b in zip(poly, poly[1:]+poly[:1]))


def inside(poly, x, y):
    hit = False
    x1, y1 = poly[-1]
    for x2, y2 in poly:
        if (y1 > y) != (y2 > y) and x < (x2-x1)*(y-y1)/(y2-y1)+x1:
            hit = not hit
        x1, y1 = x2, y2
    return hit


def edge_distance(poly, x, y):
    best = 1e9
    x1, y1 = poly[-1]
    for x2, y2 in poly:
        dx, dy = x2-x1, y2-y1
        t = clamp(((x-x1)*dx+(y-y1)*dy)/max(1e-12, dx*dx+dy*dy))
        best = min(best, (x-x1-t*dx)**2+(y-y1-t*dy)**2)
        x1, y1 = x2, y2
    return sqrt(best)


def tidy(poly, eps=1e-4):
    out = []
    for p in poly:
        if not out or math.dist(p, out[-1]) > eps:
            out.append(tuple(p))
    while len(out) > 1 and math.dist(out[0], out[-1]) < eps:
        out.pop()
    return out


def soften(poly, r, n=4, least=.32):
    """Round every real corner and leave the points along a curve alone."""
    poly = tidy(poly)
    out = []
    m = len(poly)
    for i, q in enumerate(poly):
        p, s = poly[i-1], poly[(i+1) % m]
        a, b = math.dist(p, q), math.dist(q, s)
        turn = abs((math.atan2(s[1]-q[1], s[0]-q[0])-math.atan2(q[1]-p[1], q[0]-p[0])+pi) % (2*pi)-pi)
        if turn < least:
            out.append(q)
            continue
        d1, d2 = min(r, a*.48), min(r, b*.48)
        e = [q[k]+(p[k]-q[k])*d1/a for k in (0, 1)]
        f = [q[k]+(s[k]-q[k])*d2/b for k in (0, 1)]
        for t in steps(n):
            out.append(tuple((1-t)**2*e[k]+2*t*(1-t)*q[k]+t*t*f[k] for k in (0, 1)))
    return tidy(out)


def densify(poly, step, closed=True):
    out = []
    m = len(poly)
    for i in range(m if closed else m-1):
        a, b = poly[i], poly[(i+1) % m]
        k = max(1, math.ceil(math.dist(a, b)/step-1e-6))
        out += [(mix(a[0], b[0], j/k), mix(a[1], b[1], j/k)) for j in range(k)]
    if not closed:
        out.append(tuple(poly[-1]))
    return out


def inset(poly, d):
    """Move an outline inwards by d (outwards if negative)."""
    poly = tidy(poly)
    sgn = 1 if area(poly) > 0 else -1
    out = []
    m = len(poly)
    for i, q in enumerate(poly):
        p, s = poly[i-1], poly[(i+1) % m]
        a, b = Vector((q[0]-p[0], q[1]-p[1])).normalized(), Vector((s[0]-q[0], s[1]-q[1])).normalized()
        n1, n2 = Vector((-a.y, a.x))*sgn, Vector((-b.y, b.x))*sgn
        bis = n1+n2
        if bis.length < 1e-5:
            bis = n1
        bis.normalize()
        k = d/max(.45, bis.dot(n1))
        out.append((q[0]+bis.x*k, q[1]+bis.y*k))
    return out


def clip(poly, a, b, c):
    """Keep the side where a*x+b*y<=c."""
    out = []
    for p, q in zip(poly, poly[1:]+poly[:1]):
        u, v = a*p[0]+b*p[1]-c, a*q[0]+b*q[1]-c
        if u <= 0:
            out.append(p)
        if u*v < 0:
            t = u/(u-v)
            out.append((mix(p[0], q[0], t), mix(p[1], q[1], t)))
    return tidy(out)


def spans(poly, p, q):
    """The pieces of the segment pq that lie inside an outline."""
    cuts = [0., 1.]
    dx, dy = q[0]-p[0], q[1]-p[1]
    for a, b in zip(poly, poly[1:]+poly[:1]):
        ex, ey = b[0]-a[0], b[1]-a[1]
        det = dx*ey-dy*ex
        if abs(det) < 1e-12:
            continue
        t = ((a[0]-p[0])*ey-(a[1]-p[1])*ex)/det
        u = ((a[0]-p[0])*dy-(a[1]-p[1])*dx)/det
        if 0 <= u <= 1 and 0 < t < 1:
            cuts.append(t)
    cuts.sort()
    out = []
    for a, b in zip(cuts, cuts[1:]):
        m = (a+b)/2
        if b-a > 1e-4 and inside(poly, p[0]+dx*m, p[1]+dy*m):
            out.append(((p[0]+dx*a, p[1]+dy*a), (p[0]+dx*b, p[1]+dy*b)))
    return out


# --- Panels laid on a surface -----------------------------------------------

class Surface:
    """at(a, b) is a point and normal(a, b) the outward direction there."""
    def __init__(self, at, out, normal=None, eps=.004):
        self.at, self.out, self.eps = at, out, eps
        if normal:
            self.normal = normal

    def normal(self, a, b):
        e = self.eps
        u, v = self.at(a+e, b)-self.at(a-e, b), self.at(a, b+e)-self.at(a, b-e)
        n = u.cross(v)
        o = self.out(a, b) if callable(self.out) else self.out
        if n.length_squared < 1e-18:
            return o.normalized()
        n.normalize()
        return -n if n.dot(o) < 0 else n


def flipped(v, side):
    return Vector((v.x*side, v.y, v.z))


def patch(part, surf, outer, holes=(), step=.06, color=WHITE, lift=0., rim=0., rimcolor=None,
          side=1, lines=(), uv=None, back=False, rims='oh', flatten=False):
    """Triangulate an outline with holes on a surface. `rim` folds its edges inwards."""
    loops = [densify(tidy(outer), step)]+[densify(tidy(h), step) for h in holes]
    loops[0] = loops[0] if area(loops[0]) > 0 else loops[0][::-1]
    loops[1:] = [h[::-1] if area(h) > 0 else h for h in loops[1:]]
    pts, edges = [], []
    for loop in loops:
        k = len(pts)
        pts += loop
        edges += [(k+i, k+(i+1) % len(loop)) for i in range(len(loop))]
    x0, x1 = min(p[0] for p in loops[0]), max(p[0] for p in loops[0])
    y0, y1 = min(p[1] for p in loops[0]), max(p[1] for p in loops[0])

    def add(x, y, gap):
        if not inside(loops[0], x, y) or any(inside(h, x, y) for h in loops[1:]):
            return
        if min(edge_distance(loop, x, y) for loop in loops) > gap:
            pts.append((x, y))
    for line in lines:
        for x, y in densify(line, step*.7, False):
            if x0 < x < x1 and y0 < y < y1:
                add(x, y, step*.12)
    taken = pts[:]
    for i in range(math.ceil(x0/step), math.floor(x1/step)+1):
        for j in range(math.ceil(y0/step), math.floor(y1/step)+1):
            x, y = i*step, j*step
            if not lines or all(abs(x-p[0])+abs(y-p[1]) > step*.4 for p in taken):
                add(x, y, step*.36)
    verts, _, faces, *_ = delaunay_2d_cdt([Vector(p) for p in pts], edges, [], 1, 1e-6)
    ids, places, normals = [], [], []
    for v in verts:
        p, n = surf.at(v.x, v.y), surf.normal(v.x, v.y)
        p = p+n*lift
        if side < 0:
            p, n = flipped(p, -1), flipped(n, -1)
        if back:
            n = -n
        places.append(p)
        normals.append(n)
        ids.append(part.vertex(p, color(v.x, v.y) if callable(color) else color, None if flatten else n,
                               uv(v.x, v.y) if uv else None))
    for f in faces:
        cx, cy = sum(verts[i].x for i in f)/3, sum(verts[i].y for i in f)/3
        if not inside(loops[0], cx, cy) or any(inside(h, cx, cy) for h in loops[1:]):
            continue
        a, b, c = (places[i] for i in f)
        g = (b-a).cross(c-a)
        if g.length_squared < 1e-18:
            continue
        if g.dot(normals[f[0]]+normals[f[1]]+normals[f[2]]) < 0:
            f = f[::-1]
        part.face([ids[i] for i in f], None, not flatten)
    if rim:
        col = rimcolor or shade(color if not callable(color) else WHITE, .35)
        for k, loop in enumerate(loops):
            if ('h' if k else 'o') not in rims:
                continue
            top, low, ns = [], [], []
            for a, b in loop:
                p, n = surf.at(a, b), surf.normal(a, b)
                top.append(flipped(p+n*lift, side))
                low.append(flipped(p+n*(lift-rim), side))
                ns.append(flipped(n, side))
            m = len(loop)
            wall = []
            for i in range(m):
                t = top[(i+1) % m]-top[i-1]
                w = t.cross(ns[i])
                wall.append(w.normalized() if w.length > 1e-9 else X)
            # The wall looks away from the panel: at the hole, or past its edge.
            probe = _away(surf, loop, side)
            if probe.dot(wall[0]) < 0:
                wall = [-w for w in wall]
            a = [part.vertex(top[i], col, wall[i]) for i in range(m)]
            b = [part.vertex(low[i], shade(col, .55), wall[i]) for i in range(m)]
            for i in range(m):
                j = (i+1) % m
                part.face([a[i], a[j], b[j], b[i]], wall[i]+wall[j])


def _away(surf, loop, side):
    """Direction off the panel at the first point of a boundary loop."""
    a, b = loop[0], loop[1]
    d = math.dist(a, b)
    # Loops run with the panel on their left.
    out = ((b[1]-a[1])/d, -(b[0]-a[0])/d)
    p = surf.at(*a)
    q = surf.at(a[0]+out[0]*.004, a[1]+out[1]*.004)
    return flipped(q-p, side)


def bead(part, surf, path, width, height, color, side=1, closed=False, lift=0., profile=None):
    """A raised strip that follows a line on a surface."""
    pts = [surf.at(*p) for p in path]
    ns = [surf.normal(*p) for p in path]
    shape = profile or [(-1, 0), (-.72, .8), (0, 1), (.72, .8), (1, 0)]
    rows, normals = [], []
    m = len(pts)
    for i, (p, n) in enumerate(zip(pts, ns)):
        a = pts[i-1] if closed or i else p
        b = pts[(i+1) % m] if closed or i+1 < m else p
        t = (b-a).normalized()
        s = n.cross(t).normalized()
        w = width[i] if isinstance(width, list) else width
        rows.append([flipped(p+n*(lift+height*v)+s*(w*.5*u), side) for u, v in shape])
        normals.append([flipped((n*(1-.75*abs(u))+s*u).normalized(), side) for u, v in shape])
    ids = [[part.vertex(p, color, n) for p, n in zip(r, k)] for r, k in zip(rows, normals)]
    for i in range(m if closed else m-1):
        j = (i+1) % m
        for k in range(len(shape)-1):
            part.face([ids[i][k], ids[i][k+1], ids[j][k+1], ids[j][k]], normals[i][k]+normals[i][k+1])


def along(p, q, step=.05):
    return densify([p, q], step, False)


GLYPHS = {
    '0': ['105061675818070110'], '1': ['06283830', '1050'],
    '2': ['0607185867650160'], '3': ['07185867655424', '546361501001'],
    '4': ['580262', '5850'], '5': ['680804546361501001'], '6': ['67581807011050635414'],
    '7': ['086820'], '8': ['105061635414030110', '145465675818070514'],
    '9': ['145465675818070514', '6561501001'],
    'Y': ['083468', '3430'], 'U': ['080110506168'], 'G': ['67581807011050616434'],
    'O': ['105061675818070110'], 'B': ['00085867655404', '5463615000'],
    'A': ['00284860', '1454'], 'Z': ['08680060'], 'K': ['0800', '680460'],
    'S': ['675818070514546361501001'], 'R': ['00085867655404', '3460'],
    'T': ['0868', '3830'], 'V': ['08204068'], 'E': ['68080060', '0454'], 'M': ['0008346860'],
    'P': ['00085867655404'], 'H': ['0800', '6860', '0464'], 'F': ['000868', '0454'],
    'C': ['675818070110506163'], 'D': ['0008486662400000'], 'I': ['3038'], 'L': ['080060'],
    'N': ['00086068'], 'X': ['0068', '0860'], 'W': ['0810345068'], 'Q': ['105061675818070110', '3260'],
    'J': ['686150100102'],
    '-': ['1464'], '/': ['0068'], '.': ['3031'], ' ': []}


def lettering(part, msg, center, right, up, w, h, stroke, color, advance=1.34):
    right, up = Vector(right).normalized(), Vector(up).normalized()
    normal = right.cross(up)
    for i, ch in enumerate(msg):
        c = Vector(center)+right*((i-(len(msg)-1)*.5)*w*advance)
        for chars in GLYPHS[ch]:
            path = [c+right*((int(x)/6-.5)*w)+up*((int(y)/8-.5)*h) for x, y in zip(chars[::2], chars[1::2])]
            for p, q in zip(path, path[1:]):
                diff = (q-p).normalized()
                lean = normal.cross(diff)*stroke*.5
                p, q = p-diff*stroke*.30, q+diff*stroke*.30
                part.poly([p-lean, q-lean, q+lean, p+lean], color, normal)
