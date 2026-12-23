"""Short-range occlusion for the Yugo, sampled with Blender's geometry BVH."""
import math
from mathutils import Vector, geometry
from mathutils.bvhtree import BVHTree

def occlude(parts):
    translucent={'DoorGlass','Glass','Mirrors','DoorMirrors','Headlamps','TaxiLamp','Reverse','Stop','Dials'}
    chosen=[p for p in parts if p.faces and p.name not in translucent]
    vertices,faces=[],[]
    for part in chosen:
        n=len(vertices)
        vertices.extend(part.verts)
        faces.extend(tuple(k+n for k in face) for face in part.faces)
    tree=BVHTree.FromPolygons(vertices,faces)
    # Cosine-weighted Fibonacci hemisphere. Avoid baking a shadow from
    # anything more than a few decimetres away into the moving controls.
    samples=48
    disk=[]
    for j in range(samples):
        f=(j+.5)/samples
        a=j*2.39996323
        disk.append(Vector((math.sqrt(f)*math.sin(a),math.sqrt(f)*math.cos(a),math.sqrt(1.-f))))
    local={'Cabin','Seatcloth','DoorCabin','Knees','Driver','Gearstick','Tuning','Volume',
           'Steering','HornPad','Dipper','Hazard','Handbrake','Stalk','Key'}
    enamel={'Lacquer','DoorLacquer','Rubber','DoorRubber','Chrome','DoorChrome','WheelFR'}
    for part in chosen:
        indoor=part.name in local
        if not indoor and part.name not in enamel: continue
        reach=.284 if indoor else .169
        normals=[Vector((0,0,0)) for p in part.verts]
        for face in part.faces:
            if len(face)<3:continue
            normal=geometry.normal([part.verts[k] for k in face])
            for k in face:normals[k]+=normal
        cache={}
        intensity=.79 if indoor else .66
        for k,(pos,normal) in enumerate(zip(part.verts,normals)):
            if not normal.length_squared:continue
            normal.normalize()
            key=tuple(round(v*1000) for v in (*pos,*normal))
            if key in cache:
                factor=cache[key]
            else:
                q=normal.to_track_quat('Z','Y')
                start=pos+normal*.0012
                occlusion=0
                for vec in disk:
                    hit=tree.ray_cast(start,q@vec,reach)
                    if hit[3] is not None:
                        occlusion+=(1.-hit[3]/reach)**1.5
                factor=1.-intensity*occlusion/samples
                if indoor:
                    factor*=min(.99,.47+max(.0,pos.y-.324)*.884)
                    if part.name=='Knees':factor*=.79
                    if part.name=='Seatcloth':factor*=.87
                cache[key]=factor
            part.colors[k]=tuple(c*factor for c in part.colors[k])
        print('Ambient shading',part.name,len(cache),flush=True)
