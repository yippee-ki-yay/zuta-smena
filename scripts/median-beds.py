"""Restore a divider when kerb smoothing closed a long, planted gap.

Uses only the shipped road graph and surface tiles (OpenStreetMap, ODbL).
A gap has to be between opposite one-way lanes, left of both and on the
same named street. Never pave over an existing island, crossing, tram or
the footprint used for wheel collisions. Distances are in metres.
"""
from collections import defaultdict
from pathlib import Path
import gzip
import json
import math
import shapely as sh
from shapely import box, LineString, Point, Polygon, STRtree

ROOT = Path(__file__).resolve().parents[1]
MAP = ROOT / 'public/map'
TILE = 512


def read(path):
    return json.loads(gzip.decompress(path.read_bytes()))


def pts(line, x=0, z=0):
    return [(a/10+x, b/10+z) for a, b in zip(line[::2], line[1::2])]


def parts(g):
    if g.is_empty:
        return
    if g.geom_type == 'Polygon':
        yield g
    elif hasattr(g, 'geoms'):
        for p in g.geoms:
            yield from parts(p)


def flatten(line, ox, oz):
    return [n for x,z in line.coords for n in (round(10*(x-ox)),round(10*(z-oz)))]


def contours(g, ox, oz):
    if g.is_empty:
        return
    if g.geom_type=='LineString' and g.length>.1:
        yield flatten(g, ox, oz)
    elif hasattr(g,'geoms'):
        for p in g.geoms:
            yield from contours(p, ox, oz)


def pairs(raw):
    by_street=defaultdict(list)
    reserved=[]
    for _,kind,bits,lanes,width,_,_,name,coords,*_ in raw:
        points=pts(coords)
        half=width*.05
        reserved.append(LineString(points).buffer(half+.21,quad_segs=16))
        if bits&15!=1 or kind<4 or kind>9 or not name:
            continue
        for a,b in zip(points,points[1:]):
            l=math.dist(a,b)
            if l>=2:
                by_street[name].append((LineString([a,b]),half,(b[0]-a[0])/l,(b[1]-a[1])/l))
    hits=[]
    for name,segments in by_street.items():
        if len(segments)<2:
            continue
        idx=STRtree([s[0] for s in segments])
        for i,(g,hw,x,z) in enumerate(segments):
            for j in idx.query(g,predicate='dwithin',distance=hw+14):
                if j<=i:
                    continue
                other,r,u,v=segments[j]
                if u*x+v*z>-.993 or g.distance(other)>hw+r+3.14:
                    continue
                ax,az=g.coords[0]
                bx,bz=other.coords[1]
                if (bz-az)*x-(bx-ax)*z>=0:
                    continue
                parallel=g.buffer(hw+3.1,quad_segs=5).intersection(other.buffer(r+3.1,quad_segs=5))
                if parallel.area>3:
                    hits.append(parallel)
    return sh.union_all(hits,grid_size=.02),reserved


def main():
    names,raw,signals=read(MAP/'roads.bg')
    candidates,reserved=pairs(raw)
    reserved.extend(Point(x*.1,z*.1).buffer(3.1,quad_segs=6) for x,z,flag,_ in signals if flag&3)
    # Match the existing road/land cut exactly, including across tile seams.
    tiles={}
    streets=[]
    for path in sorted((MAP/'s').glob('*.bg')):
        tx,tz=map(int,path.stem.split('_'))
        x,z=tx*TILE,tz*TILE
        area=box(x,z,x+TILE,z+TILE)
        if not candidates.intersects(area): continue
        tiles[path.stem]=(area,x,z)
        cover,edges,_,paths,_=read(path)
        for kind,width,coords in paths:
            if kind in [4,5]:
                reserved.append(LineString(pts(coords,x,z)).buffer(1.6))
        for i,*land in cover:
            a=x+i%16*32;b=z+i//16*32
            road=box(a,b,a+32,b+32)
            if not candidates.intersects(road):
                continue
            for shape in land:
                rings=shape if isinstance(shape[0],list) else [shape]
                polygon=Polygon(pts(rings[0],x,z),[pts(h,x,z) for h in rings[1:]]).buffer(0)
                road=road.difference(polygon)
            if not road.is_empty:
                streets.append(road)
    footprint=sh.union_all(streets,grid_size=.04)
    occupied=STRtree(reserved)
    islands=[]
    for site in parts(candidates):
        avoid=sh.union_all([reserved[i] for i in occupied.query(site,predicate='intersects')])
        open_ground=site.difference(avoid).intersection(footprint)
        # Rounded planted ends keep a visual and physical gap to turning cars.
        for p in parts(open_ground.buffer(-.59).buffer(.59,quad_segs=4)):
            if p.area<17 or p.length<32 or p.interiors:
                continue
            geom=p.buffer(-.055).simplify(.024)
            assert geom.is_valid and geom.disjoint(avoid), (geom.bounds,geom.intersection(avoid).area)
            islands.append(geom)
    result={}
    for key,(bounds,x,z) in tiles.items():
        ground=[];curbs=[]
        for g in islands:
            if g.disjoint(bounds):continue
            for p in parts(g.intersection(bounds)):
                # Keep terrain triangles local without creating artificial
                # kerb seams between neighbouring pieces of the same bed.
                a,b,u,v=p.bounds
                for i in range(math.floor(a/32),math.ceil(u/32)):
                    for j in range(math.floor(b/32),math.ceil(v/32)):
                        for part in parts(p.intersection(box(i*32,j*32,i*32+32,j*32+32))):
                            if part.area>.06:
                                ground.append(flatten(part.exterior,x,z)[:-2])
            curbs.extend(contours(g.boundary.intersection(bounds),x,z))
        if ground:
            result[key]=[ground,curbs]
    out=ROOT/'src/median-beds.json'
    out.write_text(json.dumps(result,separators=(',',':'))+'\n')
    print(len(islands),'islands in',len(result),'tiles,',round(sum(g.area for g in islands)),'square metres,',out.stat().st_size,'bytes')
    print('Bulevar Nikole Tesle',[(k,len(result.get(k,[[]])[0])) for k in ['-4_-2','-5_-3','-4_-3']])

if __name__=='__main__':
    main()
