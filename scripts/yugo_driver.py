"""The cabbie from the title illustration, seated, in millimetres.

Coordinates are (x, y, d) from the driver's seat centre: x to the car's
right, y up and d towards the windscreen. The lips stay at (0, 1048, 123)
and the shoulders at (+-176, 907, -17) for the animation in src/driver.

Skin and singlet are signed distance fields, so the jaw, neck and shoulders
run into each other. They are meshed, thinned out where they are flat and
snapped back to the field. The same field places every texel of the painted
skin in public/yugo/driver.webp.
"""
import os
from math import pi

import bpy
import numpy as np
from mathutils import Vector

# Finish of each piece, in eighths in TEXCOORD_0.x. The second coordinate is
# how far the vertex follows the head. TEXCOORD_1 depends on the finish: the
# painted skin, or millimetres across and along the cloth, lens and hair.
SKIN, LENS, BRASS, HAIR, COTTON, TERRY, BELT, WOOD = range(8)
ATLAS = 1024, 1536
rng = np.random.default_rng(45)


def vec(*p):
    return np.array(p, float)


def ramp(a, b, x):
    t = np.clip((x-a)/(b-a), 0, 1)
    return t*t*(3-2*t)


def bell(x):
    return np.exp(-x*x)


def srgb(s):
    return np.array([int(s[i:i+2], 16)/255 for i in (0, 2, 4)])


def linear(c):
    c = np.asarray(c, float)
    return np.where(c < .04045, c/12.92, ((c+.055)/1.055)**2.4)


def through(points, n):
    """n samples along a Catmull-Rom curve."""
    p = np.asarray(points, float)
    p = np.vstack([2*p[0]-p[1], p, 2*p[-1]-p[-2]])
    t = np.linspace(0, len(p)-3-1e-9, n)
    i = t.astype(int)
    t = (t-i)[:, None]
    a, b, c, d = p[i], p[i+1], p[i+2], p[i+3]
    return .5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3)


# ---- Distance fields ------------------------------------------------------
def ellipsoid(p, c, r):
    q = (p-vec(*c))/vec(*r)
    k = np.sqrt((q*q).sum(-1))+1e-9
    g = np.sqrt(((q/vec(*r))**2).sum(-1))+1e-9
    return k*(k-1)/g


def limb(p, *joints):
    """Tapered capsules through (x, y, d, radius)."""
    best = None
    for a, b in zip(joints, joints[1:]):
        a, b = vec(*a), vec(*b)
        ab = b[:3]-a[:3]
        t = np.clip(((p-a[:3])@ab)/(ab@ab), 0, 1)
        e = np.linalg.norm(p-a[:3]-t[..., None]*ab, axis=-1)-(a[3]+(b[3]-a[3])*t)
        best = e if best is None else np.minimum(best, e)
    return best


def join(a, b, k):
    h = np.maximum(k-np.abs(a-b), 0)/k
    return np.minimum(a, b)-h*h*k*.25


def carve(a, b, k):
    return -join(-a, b, k)


def noise(p, size, seed=0):
    """Smooth value noise, -1 to 1."""
    q = np.asarray(p)/size
    i = np.floor(q).astype(np.int64)
    f = q-i
    f = f*f*(3-2*f)
    out = 0
    for c in range(1 << q.shape[-1]):
        w, h = 1., np.full(q.shape[:-1], seed*7919+13, np.int64)
        for a in range(q.shape[-1]):
            bit = c >> a & 1
            w = w*(f[..., a] if bit else 1-f[..., a])
            h = (h*73856093 ^ (i[..., a]+bit)*(19349663, 83492791, 50331653)[a]) & 0x7fffffff
        h = (h ^ h >> 13)*1274126177 & 0x7fffffff
        out = out+w*((h ^ h >> 16) % 65536/32767.5-1)
    return out


def smirk(p):
    """Lift of the mouth: up at both corners, more so on the window side."""
    x, y = p[..., 0], p[..., 1]
    u = np.abs(x)
    up = 8*np.minimum(1.2, u/38)**2-.12*x
    return up*bell((y-1048)/24)*(1-ramp(46, 78, u))


def head(p):
    x, y, d = np.moveaxis(p, -1, 0)
    u = np.abs(x)
    m = np.stack([u, y, d], -1)
    f = ellipsoid(m, (0, 1151, -8), (90, 93, 104))
    f = join(f, ellipsoid(m, (0, 1158, 26), (75, 68, 76)), 30)
    f = join(f, ellipsoid(m, (0, 1086, 10), (84, 66, 88)), 34)
    # Heavy square jaw, full at the masseter.
    f = join(f, limb(m, (68, 1082, -14, 21), (69, 1030, 0, 25), (50, 1007, 46, 23), (20, 1001, 84, 21)), 24)
    f = join(f, ellipsoid(m, (0, 1030, 44), (62, 40, 66)), 26)
    f = join(f, ellipsoid(m, (76, 1046, 14), (17, 34, 27)), 16)
    f = join(f, ellipsoid(m, (13, 1002, 95), (22, 21, 21)), 12)
    f = join(f, ellipsoid(m, (54, 1093, 62), (31, 18, 31)), 18)
    f = join(f, ellipsoid(m, (0, 1058, 62), (45, 34, 55)), 20)
    # Brow, raised at the window.
    lift = np.where(x < 0, 4, 0)*ramp(12, 45, u)
    b = np.stack([u, y-lift, d], -1)
    f = join(f, limb(b, (9, 1132, 98, 11), (34, 1140, 93, 12), (60, 1135, 71, 10)), 14)
    f = carve(f, ellipsoid(m, (36, 1112, 112), (21, 13, 19)), 14)
    f = join(f, ellipsoid(m, (36, 1112, 84), (19, 13, 14)), 5)
    # Long, fleshy nose with a drooping tip.
    f = join(f, limb(m, (0, 1131, 102, 9), (0, 1113, 121, 10), (0, 1096, 135, 12)), 13)
    f = join(f, ellipsoid(m, (0, 1084, 137), (15.5, 15.5, 17)), 9)
    f = join(f, ellipsoid(m, (17, 1082.5, 121), (9.6, 10, 14.5)), 7)
    f = carve(f, ellipsoid(m, (9, 1070.5, 128), (5, 6, 8.5)), 4)
    # Mouth, in coordinates that follow the smirk.
    q = np.stack([u, y-smirk(p), d], -1)
    f = carve(f, limb(q, (4.5, 1069, 121, 2), (5.5, 1060, 123, 2.4)), 6)
    lip = limb(q, (0, 1053, 113.5, 5.2), (8, 1054.4, 113, 5.4), (23, 1051.6, 106, 4.2), (40, 1049, 90, 1.8))
    f = join(f, lip, 5)
    f = join(f, limb(q, (0, 1041.6, 112.5, 7.4), (15, 1042.2, 109.5, 6.7), (39, 1048, 90, 1.8)), 5)
    f = carve(f, limb(q, (0, 1047.7, 122.5, 1.5), (16, 1048, 117.5, 1.5), (41, 1050.4, 94, 1.9)), 3)
    f = carve(f, ellipsoid(q, (45, 1052, 92), (4.4, 6.5, 6)), 7)
    f = carve(f, ellipsoid(m, (0, 1025, 119), (25, 6, 8)), 12)
    # Smile folds and the raised cheeks above them.
    f = join(f, ellipsoid(m, (43, 1079, 83), (18, 15, 17)), 12)
    f = carve(f, limb(m, (25, 1090, 111, 2), (39, 1075, 105, 2.8), (52, 1056, 90, 2.8), (53, 1038, 82, 1.2)), 9)
    f = carve(f, limb(m, (64, 1070, 80, .5), (67, 1050, 73, .8), (62, 1032, 74, .5)), 9)
    # Cleft chin.
    f = carve(f, limb(m, (0, 1011, 118, 1.2), (0, 999, 119, 2.6), (0, 986, 110, 1.4)), 10)
    # Silver fringe, thickest at the sideburns.
    f = f-2.4*fringe(p)
    face = ramp(20, 60, d)
    crease = sum(bell((y-h-.0012*x*x-1.6*np.cos(x*.08+h))/1.5)*bell(x/w) for h, w in
                 ((1160, 58), (1169.5, 52), (1180, 46), (1191, 36)))
    f = f+.75*crease*face
    f = f+1.1*face*bell((u-6.5+(y-1132)*.08)/1.7)*bell((y-1139)/9)
    return f-.45*noise(p, 17, 3)-.25*noise(p, 7, 4)


def fringe(p):
    """Hair left at the temples and round the back."""
    x, y, d = np.moveaxis(p, -1, 0)
    top = 1171-.32*np.clip(-d, 0, 100)+3*np.sin(d*.21)+2*np.sin(d*.47)
    front = 43-.24*np.abs(y-1141)-.0042*(y-1141)**2+2.4*np.sin(y*.33)
    front = np.where(y < 1120, np.minimum(front, 30+(y-1066)*.06), front)
    low = np.where(d > 0, 1064+.15*d, 1064-.38*np.clip(-d, 0, 90)-0*d)
    return ramp(-3, 5, top-y)*ramp(-2, 4, front-d)*ramp(-3, 5, y-low)*ramp(48, 66, np.abs(x)+np.clip(-d, 0, 60))


def ear(p, s):
    a, b = p[..., 2]+7, p[..., 1]-1104
    o = (s*p[..., 0]-91+.42*a)/1.085
    q = np.stack([a-.12*b, b, o], -1)
    f = ellipsoid(q, (-3, 1, 1), (18, 30, 5.5))
    f = join(f, limb(q, (9, 3, 0, 4), (12, 17, 3, 3.6), (4, 30, 6, 4.4), (-11, 29, 9, 4.6), (-21, 14, 10, 4.4),
                     (-20, -4, 9, 4), (-11, -20, 6, 4)), 3)
    f = join(f, ellipsoid(q, (0, -27, 4), (10, 11, 5)), 5)
    f = join(f, limb(q, (-3, 21, 6, 3), (-10, 8, 8, 3.6), (-9, -8, 7, 3.4), (-1, -17, 5, 3)), 3)
    f = carve(f, ellipsoid(q, (1, 0, 7), (8, 13, 6.5)), 3)
    f = carve(f, limb(q, (-2, 26, 9, 1.4), (-15, 17, 13, 1.8), (-15, 0, 12, 1.4)), 3)
    f = join(f, ellipsoid(q, (10, -4, 4), (4.4, 7, 5)), 3)
    return join(f, limb(q, (4, 14, -10, 9), (4, -14, -10, 8)), 6)


def trunk(p):
    """Ribs, chest and belly, without the shoulders."""
    m = np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1)
    f = ellipsoid(m, (0, 840, -8), (176, 135, 118))
    f = join(f, ellipsoid(m, (74, 888, 48), (88, 60, 74)), 34)
    f = join(f, ellipsoid(m, (0, 690, 26), (226, 178, 182)), 60)
    return join(f, ellipsoid(m, (0, 520, -10), (205, 120, 130)), 60)


def bust(p):
    """Neck, trapezius, chest and shoulder caps. The moving arms start here."""
    x, y, d = np.moveaxis(p, -1, 0)
    m = np.stack([np.abs(x), y, d], -1)
    f = trunk(p)
    f = join(f, limb(m, (0, 1058, -34, 67), (0, 985, -32, 70), (0, 925, -28, 82)), 26)
    f = join(f, limb(m, (30, 1035, -62, 30), (92, 968, -50, 36), (160, 925, -28, 40)), 30)
    f = join(f, ellipsoid(m, (177, 884, -4), (88, 91, 90)), 22)
    f = join(f, limb(m, (13, 945, 56, 8), (70, 951, 49, 7), (145, 955, 16, 8)), 14)
    f = join(f, limb(m, (68, 1058, -22, 13), (42, 1000, 20, 12), (14, 948, 52, 9)), 11)
    f = join(f, ellipsoid(m, (0, 1000, 38), (9, 13, 12)), 10)
    f = carve(f, ellipsoid(m, (0, 948, 71), (9, 9, 10)), 16)
    f = carve(f, limb(m, (0, 925, 118, 1), (0, 850, 138, 3)), 22)
    f = carve(f, limb(m, (112, 935, 72, 2), (126, 880, 104, 3), (118, 830, 118, 2)), 26)
    # Rolls under the chin.
    f = join(f, ellipsoid(m, (0, 1003, 30), (52, 17, 40)), 14)
    return f+.8*bell((y-985-.006*x*x)/2.2)*ramp(0, 30, d)+.7*bell((y-972-.004*x*x)/2)*ramp(0, 30, d)


def skin(p):
    return join(head(p), bust(p), 9)


def fabric(p):
    """Distance into the singlet from its neckline and armholes."""
    x, y, d = np.abs(p[..., 0]), p[..., 1], p[..., 2]
    floor = np.where(d > -10, 862, 930)
    drop = np.minimum(0, (y-945)/(945-floor))
    neck = (np.sqrt((x/70)**2+drop**2)-1)*70
    under = np.minimum(0, (y-925)/128)
    arm = (np.sqrt(((226-x)/92)**2+under**2)-1)*92
    arm = np.where(x > 226, np.where(y > 797, -9, 9), arm)
    return np.minimum(neck, arm)


def cotton(p):
    x, y, d = np.moveaxis(p, -1, 0)
    k = fabric(p)
    f = join(trunk(p), limb(np.stack([np.abs(x), y, d], -1), (92, 968, -50, 34), (150, 925, -28, 38)), 34)
    f = np.minimum(f, bust(p)+1.2)
    f = f-3.6-1.5*(1-ramp(8, 10, k))
    # Slack over the belly.
    a = np.arctan2(x, d+10)
    for i, (h, w) in enumerate(((792, 1.), (757, 1.4), (719, 1.5), (676, 1.7), (630, 1.6))):
        f = f-2.6*w*bell((y-h-13*np.sin(a*1.7+i*2.1)-6*np.sin(a*4+i))/(9+2*w))*(.6+.4*np.sin(a*3+i*4))
    return f-.6*noise(p, 31, 9)


# ---- Meshing --------------------------------------------------------------
def gradient(f, p, e=.35):
    g = np.stack([f(p+v)-f(p-v) for v in np.eye(3)*e], -1)
    return g/(np.linalg.norm(g, axis=-1, keepdims=True)+1e-12)


def settle(f, p, rounds=3):
    for _ in range(rounds):
        p = p-(np.clip(f(p), -3, 3)*.9)[:, None]*gradient(f, p)
    return p


def nets(f, lo, hi, h):
    """Naive surface nets over a box, wound outwards."""
    axes = [np.arange(a, b+h, h) for a, b in zip(lo, hi)]
    # Look closely only where a coarse pass finds the surface nearby.
    k = 4
    rough = np.stack(np.meshgrid(*[a[::k] for a in axes], indexing='ij'), -1)
    near = f(rough.reshape(-1, 3)).reshape(rough.shape[:3])
    v = near.repeat(k, 0).repeat(k, 1).repeat(k, 2)[tuple(slice(len(a)) for a in axes)]
    band = np.argwhere(np.abs(v) < h*k*2.2)
    v[tuple(band.T)] = f(np.stack([a[band[:, i]] for i, a in enumerate(axes)], -1))
    inside = v < 0
    n = np.array(v.shape)-1
    total, count = np.zeros((*n, 3)), np.zeros(n)
    corner = [np.array([i >> 2 & 1, i >> 1 & 1, i & 1]) for i in range(8)]
    at = lambda g, c: g[c[0]:c[0]+n[0], c[1]:c[1]+n[1], c[2]:c[2]+n[2]]
    for a in corner:
        for axis in range(3):
            if a[axis]:
                continue
            b = a.copy()
            b[axis] = 1
            cross = at(inside, a) != at(inside, b)
            va, vb = at(v, a), at(v, b)
            t = np.where(cross, va/np.where(cross, va-vb, 1), 0)
            for k in range(3):
                total[..., k] += cross*(a[k]+(t if k == axis else 0))
            count += cross
    cells = count > 0
    ids = np.full(n, -1)
    ids[cells] = np.arange(cells.sum())
    verts = (np.argwhere(cells)+total[cells]/count[cells][:, None])*h+[a[0] for a in axes]
    faces = []
    for axis in range(3):
        u, w = (axis+1) % 3, (axis+2) % 3
        lower, upper = [slice(None)]*3, [slice(None)]*3
        lower[axis], upper[axis] = slice(0, -1), slice(1, None)
        a, b = inside[tuple(lower)], inside[tuple(upper)]
        e = np.argwhere(a != b)
        e = e[(e[:, u] > 0) & (e[:, w] > 0) & (e[:, u] < n[u]) & (e[:, w] < n[w])]
        q = []
        for du, dw in ((1, 1), (0, 1), (0, 0), (1, 0)):
            c = e.copy()
            c[:, u] -= du
            c[:, w] -= dw
            q.append(ids[tuple(c.T)])
        q = np.stack(q, 1)
        out = a[tuple(e.T)]
        faces.append(np.where(out[:, None], q, q[:, ::-1]))
    return verts, np.concatenate(faces)


def thin(verts, faces, triangles):
    mesh = bpy.data.meshes.new('thin')
    mesh.from_pydata(verts.tolist(), [], faces.tolist())
    mesh.validate()
    obj = bpy.data.objects.new('thin', mesh)
    bpy.context.scene.collection.objects.link(obj)
    count = sum(len(f.vertices)-2 for f in mesh.polygons)
    mod = obj.modifiers.new('thin', 'DECIMATE')
    mod.ratio = min(1, triangles/count)
    mod.use_collapse_triangulate = True
    made = obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    v = np.array([p.co for p in made.vertices])
    f = np.array([p.vertices for p in made.polygons])
    bpy.data.objects.remove(obj)
    return v, f


def keep(verts, faces, mask):
    faces = faces[mask]
    used, index = np.unique(faces, return_inverse=True)
    return verts[used], index.reshape(faces.shape)


def clip(verts, faces, value):
    """Cut triangles where the value falls below zero. Also returns the new
    edge as pairs of vertices."""
    verts, out, seam, made = list(verts), [], [], {}

    def cut(a, b):
        key = min(a, b), max(a, b)
        if key not in made:
            t = value[a]/(value[a]-value[b])
            made[key] = len(verts)
            verts.append(verts[a]+(verts[b]-verts[a])*t)
        return made[key]
    inside = value >= 0
    for f in faces.tolist():
        k = [inside[i] for i in f]
        if all(k):
            out.append(f)
        elif any(k):
            one = k.index(sum(k) == 1)
            a, b, c = f[one], f[(one+1) % 3], f[(one+2) % 3]
            p, q = cut(a, b), cut(a, c)
            if inside[a]:
                out.append([a, p, q])
                seam += [q, p]
            else:
                out += [[p, b, c], [p, c, q]]
                seam += [p, q]
    used, index = np.unique(np.array(out), return_inverse=True)
    place = np.full(len(verts), -1)
    place[used] = np.arange(len(used))
    return np.array(verts)[used], index.reshape(-1, 3), place[np.array(seam)]


def order(p, faces):
    """Neighbouring triangles next to each other, which packs far tighter."""
    q = p[faces].mean(1)
    q = ((q-q.min(0))/np.ptp(q, axis=0).max()*1023).astype(np.int64)
    key = sum((q[:, a] >> b & 1) << 3*b+a for a in range(3) for b in range(10))
    faces = faces[np.argsort(key, kind='stable')]
    _, first = np.unique(faces, return_index=True)
    used = faces.ravel()[np.sort(first)]
    place = np.empty(len(p), int)
    place[used] = np.arange(len(used))
    return used, place[faces]


def march(f, start, way, reach):
    shape = start.shape
    start, way = start.reshape(-1, 3), np.broadcast_to(way, shape).reshape(-1, 3)
    t, left = np.zeros(len(start)), np.arange(len(start))
    for _ in range(60):
        gap = f(start[left]+t[left, None]*way[left])
        t[left] = np.minimum(t[left]+.85*gap, reach)
        left = left[(np.abs(gap) > .02) & (t[left] < reach)]
        if not len(left):
            break
    return (start+t[:, None]*way).reshape(shape)


def enlarge(a, k):
    """Bilinear, from samples at the centres of k-pixel cells."""
    for axis in (0, 1):
        n = a.shape[axis]
        at = np.clip((np.arange(n*k)+.5)/k-.5, 0, n-1)
        i = np.minimum(at.astype(int), n-2)
        f = (at-i).reshape([-1 if b == axis else 1 for b in range(a.ndim)])
        a = np.take(a, i, axis)*(1-f)+np.take(a, i+1, axis)*f
    return a


# ---- Painted skin ---------------------------------------------------------
# Three charts: round the head, across the chest and one for each shoulder.
W, H = ATLAS
HEAD, CHEST, CAP = (0, 704), (704, 1024), (1024, 1536)
cap_axis = vec(.94, .33, .09)
cap_axis /= np.linalg.norm(cap_axis)
cap_up = vec(0, 1, 0)-cap_axis[1]*cap_axis
cap_up /= np.linalg.norm(cap_up)
cap_side = np.cross(cap_axis, cap_up)
cap_centre = vec(177, 884, -4)


def head_uv(p):
    s = np.arctan2(p[..., 0], p[..., 2]+10)/pi
    return np.stack([(.5+.5*(1.3*s-.3*s**3))*W, (1246-p[..., 1])/268*704], -1)


def chest_uv(p):
    return np.stack([(p[..., 0]/400+.5)*W, 1020-(.75*p[..., 1]-.65*p[..., 2]-478)*1.12], -1)


def cap_uv(p):
    s = np.sign(p[..., :1])
    q = p*np.concatenate([s, np.ones_like(s), np.ones_like(s)], -1)-cap_centre
    q = q/np.linalg.norm(q, axis=-1, keepdims=True)
    a, b, c = q@cap_side, q@cap_up, q@cap_axis
    r = np.arccos(np.clip(c, -1, 1))/(np.hypot(a, b)+1e-9)*118
    return np.stack([256+256*(s[..., 0] > 0)*2+a*r, 1280-b*r], -1)


class Canvas:
    def __init__(self):
        self.rgb = np.zeros((H, W, 3))

    def ink(self, xy, radius, strength, color, rows, wrap=False):
        """Soft dots. Overlapping ones saturate instead of piling up."""
        layer = np.zeros((H, W))
        r = np.broadcast_to(radius, len(xy))
        s = np.broadcast_to(strength, len(xy))
        n = int(np.ceil(r.max()*2))
        i0 = np.floor(xy).astype(int)
        for dy in range(-n, n+1):
            for dx in range(-n, n+1):
                i, j = i0[:, 0]+dx, i0[:, 1]+dy
                w = s*np.exp(-(((i+.5-xy[:, 0])**2+(j+.5-xy[:, 1])**2)/(r*r)))
                if wrap:
                    i = i % W
                ok = (i >= 0) & (i < W) & (j >= rows[0]) & (j < rows[1]) & (w > .002)
                np.add.at(layer, (j[ok], i[ok]), w[ok])
        a = (1-np.exp(-layer))[..., None]
        self.rgb = self.rgb*(1-a)+srgb(color)*a

    def hairs(self, xy, angle, length, width, strength, color, rows, curl=0., wrap=False):
        k = 14
        t = np.linspace(0, 1, k)
        a = np.asarray(angle)[:, None]+np.broadcast_to(curl, len(xy))[:, None]*t
        step = np.broadcast_to(length, len(xy))[:, None]/k
        x = xy[:, :1]+np.cumsum(np.cos(a)*step, 1)
        y = xy[:, 1:]+np.cumsum(np.sin(a)*step, 1)
        fade = np.broadcast_to(strength, len(xy))[:, None]*(1-t**3)
        wide = np.broadcast_to(width, len(xy))[:, None]*(1-.5*t)
        self.ink(np.stack([x.ravel(), y.ravel()], -1), wide.ravel(), fade.ravel(), color, rows, wrap)


def paint():
    c = Canvas()
    # Where every texel lies on the skin.
    k = 4
    j, i = (np.mgrid[0:704//k, 0:W//k]+.5)*k
    s = np.linspace(-1, 1, 4001)
    a = np.interp(i/W, .5+.5*(1.3*s-.3*s**3), s*pi)
    y = 1246-j/704*268
    way = np.stack([-np.sin(a), 0*a, -np.cos(a)], -1)
    start = np.stack([0*a, y, 0*a-10], -1)-190*way
    face = march(skin, start, way, 190)
    j, i = (np.mgrid[704//k:1024//k, 0:W//k]+.5)*k
    x = (i/W-.5)*400
    w = (1020-j)/1.12+478
    # Look along the slope, from in front and above.
    way = np.broadcast_to(vec(0, -.65, -.75), (*x.shape, 3))
    n = vec(0, .75, -.65)
    start = np.stack([x, 0*x, 0*x], -1)+n*(w/(n@n))[..., None]-way*700
    front = march(lambda p: np.minimum(bust(p), 900), start+way*150, way, 900)
    j, i = (np.mgrid[1024//k:1536//k, 0:W//k]+.5)*k
    side = np.where(i < 512, -1, 1)
    a, b = (i % 512-256), 1280-j
    r = np.hypot(a, b)+1e-9
    t = np.minimum(r/118, 3)
    q = (cap_side*(a/r*np.sin(t))[..., None]+cap_up*(b/r*np.sin(t))[..., None]+cap_axis*np.cos(t)[..., None])
    caps = cap_centre+q*90
    caps[..., 0] *= side
    caps = np.concatenate([enlarge(half, k) for half in np.split(caps, 2, 1)], 1)
    p = np.concatenate([enlarge(face, k), enlarge(front, k), caps])

    x, y, d = np.moveaxis(p, -1, 0)
    u = np.abs(x)
    top = np.zeros((H, W))
    top[:704] = 1
    base = srgb('d08a60')*np.ones((H, W, 1))

    def tint(color, amount):
        nonlocal base
        base = base*(1-np.clip(amount, 0, 1)[..., None])+srgb(color)*np.clip(amount, 0, 1)[..., None]
    tint('d99a70', top*ramp(1128, 1190, y)*.75)
    tint('c0674a', top*.62*bell(u/24)*bell((y-1088)/20)*ramp(105, 125, d))
    tint('c0674a', top*.42*bell((u-55)/24)*bell((y-1086)/20)*ramp(20, 60, d))
    tint('b9694c', top*.5*ramp(82, 92, u)*bell((y-1100)/40)*bell((d+5)/40))
    tint('bd7455', (1-top)*.28*bell(x/120)*ramp(840, 930, y)*bell((d-95)/80))
    # Darker beard area, with a clear edge on the cheek.
    line = 1062+.0065*np.clip(u-26, 0, 80)**2*ramp(20, 60, u)-.0*d
    beard = top*ramp(3, -7, y-line)*ramp(-4, 14, d)*ramp(975, 992, y+.35*np.clip(d-30, 0, 60))
    beard = np.maximum(beard, top*bell(u/34)**.5*ramp(1050, 1055, y)*ramp(1077, 1071, y)*ramp(80, 105, d))
    lipy = y-1048-smirk(p)
    lips = top*(1-ramp(30, 43, u))*ramp(80, 95, d)*ramp(-13.5, -10.5, lipy+.0036*u*u)*ramp(10.5-.0042*u*u, 7.5-.0042*u*u, lipy)
    beard = beard*(1-lips)
    tint('a9745a', .55*beard)
    tint('b8604a', .72*lips)
    tint('6a2c22', .85*top*bell(lipy/1.25)*(1-ramp(38, 47, u))*ramp(75, 90, d))
    # Colour in the creases.
    fold = lambda pts, width: bell(np.minimum(limb(np.stack([u, y, d], -1), *[(*q, 0) for q in pts]), 30)/width)
    tint('8d4a35', top*.55*fold(((25, 1091, 116), (39, 1076, 108), (52, 1057, 93), (53, 1040, 84)), 5))
    tint('97513a', top*.26*fold(((64, 1070, 76), (67, 1050, 70), (62, 1032, 71)), 4))
    tint('8a4835', top*.5*fold(((0, 1010, 119), (0, 999, 120), (0, 988, 112)), 4.5))
    tint('5a231b', top*.8*bell((u-9.5)/5)*bell((y-1072)/4.4)*ramp(112, 122, d))
    tint('9a553d', top*.5*bell(np.hypot((u-29)/1., (y-1083)*.62)/4)*ramp(90, 105, d)*(u > 22))
    crease = sum(bell((y-h-.0012*x*x-1.6*np.cos(x*.08+h))/1.15)*bell(x/w)*.9 for h, w in
                 ((1160, 58), (1169.5, 52), (1180, 46), (1191, 36)))
    tint('97553c', top*.55*crease*ramp(40, 70, d))
    tint('8f4e38', top*.55*bell((u-6.5+(y-1132)*.08)/1.3)*bell((y-1139)/9)*ramp(80, 95, d))
    # Crow's feet beyond the lenses.
    for k, rise in enumerate((.42, .12, -.2, -.5)):
        line = y-1113-4*k*0-rise*(u-66)
        tint('965239', top*.5*bell(line/1.05)*ramp(68, 72, u)*ramp(89, 80, u)*ramp(5, 30, d))
    tint('b06a4d', .22*np.clip(noise(p, 26, 1), 0, 1)+.2*np.clip(noise(p, 9, 2), 0, 1))
    tint('e0a87c', .16*np.clip(noise(p, 19, 5), 0, 1))
    hair = fringe(p)*top
    tint('8f867c', .93*ramp(.25, .75, hair))
    grain = 1+.035*noise(np.stack(np.meshgrid(np.arange(W), np.arange(H)), -1).astype(float), 1.7, 6)
    c.rgb = base*grain[..., None]

    def scatter(count, rows, weight):
        xy = np.stack([rng.uniform(0, W, count), rng.uniform(*rows, count)], -1)
        w = weight[xy[:, 1].astype(int), xy[:, 0].astype(int)]
        return xy[rng.random(count) < w]
    # Pores and sun spots.
    spots = scatter(5200, (0, H), np.ones((H, W))*(1-hair))
    c.ink(spots, .55+rng.random(len(spots))**5*1.6, .1+.3*rng.random(len(spots))**3, '7c4230', (0, H))
    # Stubble, dark with some grey.
    xy = scatter(30000, HEAD, beard*.62)
    c.hairs(xy, pi/2+.5*rng.normal(size=len(xy)), rng.uniform(1.5, 4, len(xy)), .62, .34, '33211b', HEAD)
    xy = scatter(6000, HEAD, beard*.5)
    c.hairs(xy, pi/2+.5*rng.normal(size=len(xy)), rng.uniform(1.5, 4, len(xy)), .55, .3, 'c9b8a8', HEAD)
    # Silver hair, combed back above the ear and down in front of it.
    for color, count, power in (('4a423c', 4200, .4), ('a39a90', 4200, .5), ('e6dfd3', 9000, .6), ('fffaf0', 5200, .65)):
        xy = scatter(count*4, HEAD, ramp(.3, .8, hair))
        q = p[xy[:, 1].astype(int), xy[:, 0].astype(int)]
        down = ramp(1146, 1100, q[:, 1])*ramp(-2, 14, q[:, 2])
        back = np.where(q[:, 0] < 0, pi, 0)
        way = np.where(q[:, 0] < 0, pi/2+(1-down)*1.05, pi/2-(1-down)*1.05)+.2*rng.normal(size=len(xy))
        c.hairs(xy, way, rng.uniform(14, 34, len(xy)), .8, power, color, HEAD, rng.normal(size=len(xy))*.25, True)
    # Brows, under the modelled strands.
    for s in (-1, 1):
        t, v = rng.random(900), rng.random(900)
        q = brow(s, t, v)
        q[:, 2] = depth(q[:, 0], q[:, 1])
        way = np.where(s < 0, pi, 0)+(-1 if s > 0 else 1)*(.9*(1-t)-.15)+.18*rng.normal(size=900)
        c.hairs(head_uv(q), way, rng.uniform(8, 20, 900), .85, .42, '2a201d', HEAD)
    # Chest hair fans out and up from the breastbone.
    chest = np.zeros((H, W))
    chest[704:1024] = (bell(x/88)*ramp(975, 925, y)*ramp(30, 70, d))[704:1024]
    xy = scatter(13000, CHEST, chest*.8)
    away = (xy[:, 0]-W/2)/W
    c.hairs(xy, -pi/2+away*5+.75*rng.normal(size=len(xy)), rng.uniform(12, 34, len(xy)), .8, .3, '3a211a', CHEST,
            rng.normal(size=len(xy))*1.1)
    # Finer hair on the shoulders, lying down the arm.
    xy = scatter(5200, CAP, np.ones((H, W))*.6)
    c.hairs(xy, pi/2+.5*np.sin(xy[:, 0]*.021)+.4*rng.normal(size=len(xy)), rng.uniform(9, 24, len(xy)), .6, .2,
            '43261d', CAP, rng.normal(size=len(xy))*.8)
    return np.clip(c.rgb, 0, 1)


def brow(s, t, v):
    """Point t along the brow from the nose and v up its width."""
    u = 11+57*t
    rise = 5 if s < 0 else 0
    y = 1134+(15+rise)*np.sin(np.minimum(t*1.32, 1.9)*pi/2)*1-9*ramp(.7, 1, t)+rise*.5*t
    y = y+(v-.5)*(13-9*t**2)
    return np.stack([s*u, y, 0*u], -1)


def depth(x, y):
    """Distance of the front of the face at (x, y)."""
    p = np.stack([x, y, 0*x+190.], -1)
    return march(skin, p, vec(0, 0, -1), 260)[..., 2]


def follow(p):
    """How far the skin turns with the head."""
    y, d = p[:, 1], p[:, 2]
    return ramp(984, 1030, y+1.3*np.clip(d-42, 0, 60))*ramp(960, 976, y)


class DriverModel:
    def __init__(self, part, origin, folder):
        self.mesh, self.origin, self.folder = part, np.array(origin), folder
        self.groups, self.uv, self.paint, self.normals = [], [], [], []

    def add(self, name, kind, p, faces, color, uv, head=1., normals=None):
        faces = np.asarray(faces)
        if faces.shape[1] == 3:
            used, faces = order(p, faces)
            p, uv, head = (np.broadcast_to(a, (len(p), *np.shape(a)[1:]) if np.ndim(a) else len(p))[used]
                           if np.shape(a)[:1] == (len(p),) or not np.ndim(a) else a for a in (p, uv, head))
            normals = normals[used]
        uv = np.round(np.asarray(uv)*4096)/4096
        start = len(self.mesh.verts)
        self.groups.append((start, start+len(p), name))
        world = self.origin+np.stack([p[:, 0], p[:, 1], -p[:, 2]], -1)*.001
        self.mesh.verts.extend(map(Vector, world.tolist()))
        color = np.broadcast_to(linear(srgb(color) if isinstance(color, str) else color), (len(p), 3))
        self.mesh.colors.extend(map(tuple, color.tolist()))
        # Depth points the other way from the car's z axis, which turns faces over.
        faces = faces[:, ::-1]
        self.mesh.faces.extend((faces+start).tolist())
        self.mesh.smooth.extend([True]*len(faces))
        self.uv.append(np.stack([np.full(len(p), kind/8), np.broadcast_to(head, len(p))], -1))
        self.paint.append(np.broadcast_to(uv, (len(p), 2)))
        self.normals.append(np.zeros((len(p), 3)) if normals is None else normals)

    def finish(self, obj):
        """One material and draw call, plus editable groups in Blender."""
        mesh = obj.data
        for start, end, name in self.groups:
            group = obj.vertex_groups.get(name) or obj.vertex_groups.new(name=name)
            group.add(list(range(start, end)), 1., 'REPLACE')
        corner = np.array([loop.vertex_index for loop in mesh.loops])
        paint = np.concatenate(self.paint)
        finish = np.concatenate(self.uv)
        # The glTF exporter turns V over, so both channels are stored upside down.
        for name, data in (('Finish and head weight', np.stack([finish[:, 0], 1-finish[:, 1]], -1)),
                           ('Paint', np.stack([paint[:, 0], 1-paint[:, 1]], -1))):
            mesh.uv_layers.new(name=name).data.foreach_set('uv', data[corner].ravel())
        # Skin keeps the normals of the sculpture. (x, y, d) is (x, -(-d), y) in Blender.
        n = np.concatenate(self.normals)
        own = np.array([v.normal for v in mesh.vertices])
        sculpted = np.abs(n).sum(-1) > 0
        own[sculpted] = np.stack([n[:, 0], n[:, 2], n[:, 1]], -1)[sculpted]
        mesh.normals_split_custom_set_from_vertices(own.tolist())

    def sculpt(self):
        self.skin()
        self.hair()
        self.aviators()
        self.singlet()
        self.towel()

    # ---- Skin ----
    def skin(self):
        v, f = nets(skin, (-104, 976, -124), (104, 1250, 160), 2.)
        w, g = nets(lambda p: bust(p), (-272, 770, -110), (272, 1000, 150), 5.)
        # One surface: the fine head stops where the coarse bust takes over.
        v, f = thin(settle(skin, v), f, 21000)
        w, g = thin(settle(bust, w), g, 9000)
        c = w[g].mean(1)
        hidden = (cotton(c) < -3) & (fabric(c) > 31) | (c[:, 1] > 984) | (c[:, 1] < 778)
        w, g = keep(w, g, ~hidden)
        c = v[f].mean(1)
        v, f = keep(v, f, c[:, 1] > 978)
        for name, field, v, f in (('Head and neck', skin, v, f), ('Chest and shoulders', bust, w, g)):
            v = settle(field, v, 2)
            c = v[f].mean(1)
            if field is skin:
                chart = np.zeros(len(f), int)
                az = np.arctan2(v[:, 0], v[:, 2]+10)[f]
                chart[np.ptp(az, axis=1) > pi] = 1
            else:
                chart = np.where((np.abs(c[:, 0]) > 150) & (c[:, 1] < 1000), 3, 2)
            key, index = np.unique(np.stack([f.ravel(), np.repeat(chart, 3)], -1), axis=0, return_inverse=True)
            p, k = v[key[:, 0]], key[:, 1]
            uv = np.where((k < 2)[:, None], head_uv(p), np.where((k == 2)[:, None], chest_uv(p), cap_uv(p)))
            uv[(k == 1) & (uv[:, 0] < W/2), 0] += W
            self.add(name, SKIN, p, index.reshape(-1, 3), np.ones(3), uv/[W, H], follow(p), gradient(field, p, .6))
        for s in (-1, 1):
            lo, hi = sorted((s*76, s*124))
            f = lambda p: ear(p, s)
            v, q = nets(f, (lo, 1062, -42), (hi, 1146, 22), 1.5)
            v, q = thin(settle(f, v), q, 1900)
            v = settle(f, v, 2)
            v, q = keep(v, q, head(v[q].mean(1)) > -3)
            # The ears share the texels of the cheekbone. Their colour is their own.
            out = np.clip(-ear(v+gradient(f, v)*5, s)/5, 0, 1)
            col = srgb('e8b49a')*(1-.0*out[:, None])
            warm = np.abs(v[:, 1:2]-1104)/40
            col = srgb('f2c4ac')*(1-warm)+srgb('ffe2cc')*warm
            spot = np.array([[.31 if s < 0 else .69, .5]])
            uv = head_uv(np.array([[s*70., 1096, 52]]))/[W, H]+(v[:, [2, 1]]-[-10, 1104])*[2e-4, -2e-4]
            self.add('Ears', SKIN, v, q, col, uv, 1., gradient(f, v, .5))
        if os.environ.get('DRIVER_UNPAINTED'):
            return
        img = bpy.data.images.new('driver', W, H)
        px = np.ones((H, W, 4), np.float32)
        px[..., :3] = paint()[::-1]
        img.pixels.foreach_set(px.ravel())
        img.file_format = 'WEBP'
        img.save(filepath=str(self.folder/'driver.webp'), quality=88)

    # ---- Hair ----
    def strands(self, name, kind, paths, radius, colors, sides=3, head=1.):
        """Tapered prisms along paths of the same length."""
        paths = np.asarray(paths, float)
        n, k, _ = paths.shape
        t = np.gradient(paths, axis=1)
        t /= np.linalg.norm(t, axis=-1, keepdims=True)+1e-9
        a = np.cross(t, vec(.31, .2, .93))
        a /= np.linalg.norm(a, axis=-1, keepdims=True)+1e-9
        b = np.cross(t, a)
        ang = np.arange(sides)*2*pi/sides
        ring = a[:, :, None]*np.cos(ang)[:, None]+b[:, :, None]*np.sin(ang)[:, None]
        p = paths[:, :, None]+ring*np.broadcast_to(radius, (n, k))[..., None, None]
        base = np.arange(n)[:, None, None]*k*sides+np.arange(k-1)[None, :, None]*sides
        i = np.arange(sides)
        q = np.stack([base+i, base+(i+1) % sides, base+sides+(i+1) % sides, base+sides+i], -1).reshape(-1, 4)
        col = np.repeat(np.asarray(colors)[:, None], k*sides, 1).reshape(-1, 3)
        along = np.broadcast_to(np.linspace(0, 1, k)[None, :, None], (n, k, sides)).ravel()
        self.add(name, kind, p.reshape(-1, 3), q, col, np.stack([along, 0*along], -1), head)

    def lay(self, p, lift):
        """Rest points on the skin."""
        shape = p.shape
        q = settle(skin, p.reshape(-1, 3), 4)
        return (q+gradient(skin, q)*np.broadcast_to(lift, shape[:-1]).reshape(-1, 1)).reshape(shape)

    def hair(self):
        tones = np.array([srgb(c) for c in ('5a514b', 'b4ab9f', 'e4dccf', 'f7f1e5', 'fffaf0')])
        k = 6
        paths = []
        for s in (-1, 1):
            n = 150
            y = rng.uniform(1076, 1168, n)
            d = rng.uniform(4, 40, n)
            x = s*np.full(n, 92.)
            root = np.stack([x, y, d], -1)
            root = root[fringe(settle(skin, root)) > .55]
            down = ramp(1150, 1110, root[:, 1])
            way = np.stack([0*down, -.35-.65*down, -.9+.72*down], -1)
            length = rng.uniform(13, 23, len(root))
            t = np.linspace(0, 1, k)
            paths.append(root[:, None]+way[:, None]*(length[:, None]*t)[..., None])
        paths = np.concatenate(paths)
        lift = np.array([-.4, .9, 1.4, 1.5, 1.2, .3])
        self.strands('Silver temples', HAIR, self.lay(paths, lift), np.array([.55, .8, .85, .75, .5, .08]),
                     tones[rng.choice(5, len(paths), p=[.14, .2, .26, .24, .16])])
        paths = []
        for s in (-1, 1):
            n = 95
            t, v = np.linspace(0, .97, n), rng.random(n)
            root = brow(s, t, v)
            step = np.linspace(0, 1, k)
            length = rng.uniform(9, 17, n)*(1-.3*t)
            angle = 1.0*(1-t)**1.5+.05+(.5-v)*.5
            x = root[:, :1]+s*np.cos(angle)[:, None]*length[:, None]*step
            y = root[:, 1:2]+(np.sin(angle)[:, None]*step-.24*step**2)*length[:, None]
            paths.append(np.stack([x, y, depth(x, y)], -1))
        paths = np.concatenate(paths)
        paths[..., 2] += np.array([-.5, 1.4, 2.5, 2.8, 2.4, 1.2])
        tones = np.array([srgb(c) for c in ('2e231c', '43342a', '5f4f42', '9a8c7d')])
        self.strands('Brows', HAIR, paths, np.array([.6, .95, 1., .85, .55, .08]),
                     tones[rng.choice(4, len(paths), p=[.38, .34, .18, .1])])
        t = np.linspace(0, 1, 6)[:, None]
        pick = vec(17, 1048, 112)+t*vec(68, -9, 57)
        self.strands('Toothpick', WOOD, [pick], np.array([1.7, 1.9, 1.9, 1.75, 1.3, .15]), [srgb('f6e2b4')], 8)

    # ---- Glasses ----
    def tube(self, name, kind, path, radius, color, sides=8, head=1., closed=False):
        path = np.asarray(path, float)
        n = len(path)
        t = np.roll(path, -1, 0)-np.roll(path, 1, 0) if closed else np.gradient(path, axis=0)
        t /= np.linalg.norm(t, axis=1, keepdims=True)
        a = np.cross(t, vec(0, .2, 1) if abs(t[:, 2]).mean() < .7 else vec(0, 1, 0))
        a /= np.linalg.norm(a, axis=1, keepdims=True)
        b = np.cross(t, a)
        ang = np.arange(sides)*2*pi/sides
        p = path[:, None]+(a[:, None]*np.cos(ang)[:, None]+b[:, None]*np.sin(ang)[:, None])*np.broadcast_to(
            np.asarray(radius, float).reshape(-1, 1, 1), (n, 1, 1))
        i, j = np.meshgrid(np.arange(n if closed else n-1), np.arange(sides), indexing='ij')
        k, m = (i+1) % n, (j+1) % sides
        q = np.stack([i*sides+j, i*sides+m, k*sides+m, k*sides+j], -1).reshape(-1, 4)
        self.add(name, kind, p.reshape(-1, 3), q, color, np.zeros(2), head)

    def aviators(self):
        # Outline of the window-side lens from the nose, clockwise. Teardrops,
        # flat along the brow and full towards the cheek.
        edge = [(-25, 17), (-12, 23.5), (6, 25), (22, 20.5), (31, 9), (31.5, -6), (24, -20), (10, -28.5), (-5, -28),
                (-17, -19), (-25, -5), (-28, 8)]
        loop = through(edge+edge[:3], 14*6+1)[6:-7+1]
        loop = loop[:72]*1.07

        def seat(s, q):
            u = 40+q[..., 0]
            y = 1111+q[..., 1]
            d = 124-.0016*u*u-.06*u+.13*(y-1111)-.0022*(y-1111)**2*.6
            return np.stack([s*u, y, d], -1)
        gold = 'f0b64a'
        for s in (-1, 1):
            rings = np.linspace(0, 1, 6)
            flat = loop[None]*rings[:, None, None]
            p = seat(s, flat)
            p[..., 2] += 2.2*(1-rings[:, None]**2)
            n = len(loop)
            i, j = np.meshgrid(np.arange(5), np.arange(n), indexing='ij')
            m = (j+1) % n
            q = np.stack([i*n+j, i*n+n+j, i*n+n+m, i*n+m], -1).reshape(-1, 4)
            uv = np.stack([s*flat[..., 0]/32, flat[..., 1]/28], -1).reshape(-1, 2)*.5+.5
            self.add('Lenses', LENS, p.reshape(-1, 3), q if s < 0 else q[:, ::-1], 'ffffff', uv)
            self.tube('Gold frame', BRASS, seat(s, loop*1.015), 1.35, gold, 7, closed=True)
            hinge = seat(s, vec(31.5, 10))
            arm = np.array([hinge, hinge+[s*4, .5, -5], (s*83, 1122.5, 66), (s*91, 1124, 32), (s*97, 1125, 4),
                            (s*99, 1121, -12), (s*98, 1108, -22)])
            arm = through(arm, 26)
            for _ in range(4):
                gap = 2.4-np.minimum(skin(arm), 9)
                arm += np.where(gap > 0, gap, 0)[:, None]*vec(s, 0, 0)
            self.tube('Gold frame', BRASS, arm, np.interp(np.linspace(0, 1, 26), [0, .1, .2, 1], [2, 2, 1.25, 1.35]),
                      gold, 7)
            pad = [seat(s, vec(-24, 2)), (s*13, 1111, 117), (s*12, 1104, 119)]
            self.tube('Gold frame', BRASS, through(pad, 6), [.8, .8, .9, 1.9, 2.4, 1.2], gold, 6)
        for q, rise, ahead in ((vec(-13, 24), 1.5, 2), (vec(-27.4, 6), 6, 3)):
            a, b = seat(-1, q), seat(1, q)
            t = np.linspace(0, 1, 15)[:, None]
            self.tube('Gold frame', BRASS, a+(b-a)*t+np.sin(t*pi)*vec(0, rise, ahead), 1.35, gold, 7)

    # ---- Clothes ----
    def singlet(self):
        solid = lambda p: np.maximum(cotton(p), 560-p[..., 1])
        v, f = nets(solid, (-240, 550, -150), (240, 1000, 225), 5.)
        v, f = thin(v, f, 11500)
        v = settle(cotton, v, 1)
        f = f[v[f][..., 1].mean(1) > 566]
        # Cut along the neckline and armholes, then fold the edge under.
        v, f, seam = clip(v, f, fabric(v))
        q = v[seam]-gradient(cotton, v[seam], 1.5)*5
        n = len(v)
        i, j = np.arange(0, len(seam), 2), np.arange(1, len(seam), 2)
        fold = np.concatenate([np.stack([seam[i], seam[j], n+j], -1), np.stack([seam[i], n+j, n+i], -1)])
        v, f = np.concatenate([v, q]), np.concatenate([f, fold])
        k = np.maximum(fabric(v), 0)
        k[n:] = 0
        around = np.arctan2(v[:, 0], v[:, 2]+20)*172
        n = gradient(cotton, v, 1.5)
        self.add('Ribbed singlet', COTTON, v, f, 'f1eadc', np.stack([around, np.clip(k, -5, 60)], -1)/100, 0., n)

    def towel(self):
        """Hung round the neck and pressed onto whatever is below it."""
        body = lambda p: join(join(bust(p), head(p), 9), cotton(p)-1, 30)
        # Centre line and half width, from the hem on the window side.
        keys = [((-128, 812, 165), (52, 6, -5)), ((-125, 858, 150), (50, 4, -5)), ((-118, 903, 128), (47, 5, 2)),
                ((-111, 945, 82), (42, 9, 8)), ((-107, 976, 25), (38, 17, 5)), ((-99, 987, -28), (31, 24, -3)), ((-88, 992, -66), (24, 28, -12)),
                ((-64, 996, -94), (14, 32, -9)), ((-32, 998, -111), (4, 34, -3)), ((0, 998, -118), (0, 34, 2))]
        c = [k[0] for k in keys]
        w = [k[1] for k in keys]
        other = [(-x*1.02, y+(-13 if i == 0 else 0), d) for i, (x, y, d) in enumerate(c)][-2::-1]
        c = c+other
        w = w+[(-x, y, d) for x, y, d in w][-2::-1]
        rows, cols = 116, 26
        c, w = through(c, rows), through(w, rows)
        along = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))])
        total = along[-1]
        u = np.linspace(-1, 1, cols)
        q = c[:, None]+w[:, None]*u[:, None]
        hem = np.minimum(along, total-along)[:, None]
        # Gathered cloth narrows and hangs a little unevenly.
        q[..., 1] += (3.5*np.sin(u*4.1+.6)+2*np.sin(u*9))*(1-ramp(0, 60, hem))
        s = q.reshape(-1, 3)
        for _ in range(8):
            s = s-(np.clip(body(s), -12, 12)*.85)[:, None]*gradient(body, s, 2.)
        n = gradient(body, s, 9.).reshape(rows, cols, 3)
        s = s.reshape(rows, cols, 3)

        def relax(a, rounds):
            for _ in range(rounds):
                b = np.pad(a, ((1, 1), (1, 1), (0, 0)), 'reflect', reflect_type='odd')
                a = .25*(b[2:, 1:-1]+b[:-2, 1:-1]+b[1:-1, 2:]+b[1:-1, :-2])
            return a
        s, n = relax(s, 14), relax(n, 30)
        n /= np.linalg.norm(n, axis=-1, keepdims=True)
        phase = .5*np.sin(along/83)[:, None]+.2*np.sin(along/31)[:, None]
        ridge = .5+.5*np.cos(2*pi*1.3*(u+.1)+phase*1.3)
        fine = .5+.5*np.cos(2*pi*2.9*u+phase*3+1)
        thick = (9+20*ridge**1.2+3.5*fine)*(1-np.abs(u)**6)**.6+1.5
        thick = thick*(.74+.26*ramp(0, 26, hem))+1.3*noise(s, 9, 21)+.5*rng.uniform(-1, 1, thick.shape)
        # Pressed flatter where it turns behind the neck.
        thick *= 1-.4*bell((s[..., 2]+48)/40)
        p = s+n*thick[..., None]
        # Turn the hems and both edges in to the body.
        p = np.concatenate([(s[:1]+n[:1]*-3), p, s[-1:]+n[-1:]*-3])
        length = np.concatenate([[-4], along, [total+4]])
        length = np.minimum(length, total-length)
        r = rows+2
        i, j = np.meshgrid(np.arange(r-1), np.arange(cols-1), indexing='ij')
        f = np.stack([i*cols+j, i*cols+j+1, (i+1)*cols+j+1, (i+1)*cols+j], -1).reshape(-1, 4)
        a, b, d = (p.reshape(-1, 3)[f[len(f)//5]][k] for k in (0, 1, 2))
        if np.cross(b-a, d-a)@n[rows//5, cols//2] < 0:
            f = f[:, ::-1]
        uv = np.stack(np.broadcast_arrays(u*45, length[:, None]), -1).reshape(-1, 2)/100
        self.add('Terry towel', TERRY, p.reshape(-1, 3), f, 'ffffff', uv, 0.)
