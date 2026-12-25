"""Short-range shade in corners, stored in the vertex colours."""
from core import *
from mathutils import geometry
from mathutils.bvhtree import BVHTree

CLEAR = {'DoorGlass', 'Glass', 'Lens', 'Mirrors', 'DoorMirrors', 'Headlamps', 'TaxiLamp', 'Reverse', 'Stop', 'Dials', 'Ambient', 'SignalL', 'SignalR'}
INDOORS = {'Cabin', 'Seatcloth', 'DoorCabin', 'Gearstick', 'Tuning', 'Volume', 'Steering', 'HornPad', 'Dipper', 'Hazard',
           'Handbrake', 'Stalk', 'Key'}
OUTDOORS = {'Lacquer', 'DoorLacquer', 'Rubber', 'DoorRubber', 'Chrome', 'DoorChrome', 'WheelFR'}


def occlude(parts):
    solid = [p for p in parts if p.faces and p.name not in CLEAR]
    vertices, faces = [], []
    for part in solid:
        n = len(vertices)
        vertices.extend(part.verts)
        faces.extend(tuple(k+n for k in f) for f in part.faces)
    tree = BVHTree.FromPolygons(vertices, faces)
    samples = 40
    disk = []
    for j in range(samples):
        f, a = (j+.5)/samples, j*2.39996323
        disk.append(Vector((sqrt(f)*sin(a), sqrt(f)*cos(a), sqrt(1.-f))))
    for part in solid:
        indoor = part.name in INDOORS
        if not indoor and part.name not in OUTDOORS:
            continue
        reach = .24 if indoor else .15
        normals = [Vector() for _ in part.verts]
        for f in part.faces:
            if len(f) > 2:
                n = geometry.normal([part.verts[k] for k in f])
                for k in f:
                    normals[k] += n
        strength = .62
        cache = {}
        for k, (pos, n) in enumerate(zip(part.verts, normals)):
            n = part.normals[k] or n
            if not n.length_squared:
                continue
            n = n.normalized()
            key = tuple(round(v*600) for v in (*pos, *n))
            if key not in cache:
                q = n.to_track_quat('Z', 'Y')
                # Tape, badges and gaps lie on the paint and must not shade it.
                start = pos+n*(.0070 if part.name.endswith('Lacquer') else .0015)
                hit = 0
                for v in disk:
                    r = tree.ray_cast(start, q@v, reach)
                    if r[3] is not None:
                        hit += (1.-r[3]/reach)**1.5
                f = 1.-strength*hit/samples
                if indoor:
                    f *= min(1., .62+max(0., pos.y-.324)*.95)
                cache[key] = f
            part.colors[k] = tuple(c*cache[key] for c in part.colors[k])
