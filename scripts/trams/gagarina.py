"""Restore the reserved tramway from Novi Beograd station to Blok 45.

The snapshot marks the rails disused. Active lines are compiled first, with
unchanged path indices. Only the infrastructure is added here. OSM-derived
geometry is distributed in network.bg with the rest of the tram database.
"""
import gzip
import json
import math
from pathlib import Path

from shapely import LineString, Point, Polygon, STRtree

RESERVATION = {
    390699794, 669457598, 1527835023, 1527835024,  # both running lines
    390699793, 599310894, 986886553,  # Blok 45 loop and turnback
    203424533, 390919905, 390919909, 390919910, 390919912, 390919913,  # depot junction
}
# Paired *platform* lines give a better stopping position than the nodes
# (often placed at the front of the tram rather than the middle).
PLATFORMS = {
    126:709706698, 127:709706696, 128:709706700, 129:709706699,
    1935:1004091546, 1936:709706701, 130:709706711, 131:709706710,
    132:709706713, 133:709706712, 134:709706715, 135:709706714,
    136:709706717, 137:709706716, 138:709706720, 139:709706718,
    140:709706722, 141:709706721, 142:None, 143:709706723,
    144:None, 145:958884518,
}


def road_edges():
    raw = json.loads(gzip.decompress(Path('public/map/roads.bg').read_bytes()))[1]
    return STRtree([
        LineString([(a/10, b/10) for a,b in zip(coords[::2],coords[1::2])]).buffer(w/20)
        for _,_,bits,_,w,_,_,_,coords,*_ in raw if not bits&6 and -79000<coords[0]<-20000
    ])


def add_reservation(data):
    cache = Path('.cache')
    ids = RESERVATION | set(PLATFORMS.values())
    ways = {i:(LineString(p),t) for i,p,t in map(json.loads,open(cache/'ways.ndjson')) if i in ids}
    tracks, _, stops = data
    assert not RESERVATION.intersection(w[0] for w in tracks)
    rails = []
    for i in sorted(RESERVATION):
        line,t = ways[i]
        assert t.get('railway')=='disused'
        rails.append(line)
        flags = 8 | (4 if t.get('service') else 0)
        tracks.append([i, flags, [round(100*v) for p in line.coords for v in p]])
    road = road_edges()
    rail = STRtree(rails)
    nodes = {int(t['ref']):(Point(x,z),t) for _,x,z,t in map(json.loads,open(cache/'nodes.ndjson'))
             if -7500<x<-3150 and 260<z<1910 and t.get('railway')=='tram_stop' and t.get('ref','').isdigit()}
    for code, key in PLATFORMS.items():
        pt,t = nodes[code]
        platform = ways[key][0] if key else None
        if platform is not None:
            assert pt.distance(platform)<9, (code, pt, platform)
        anchor = platform.centroid if platform else pt
        # Stop 145 is just beyond the end of the eastbound line.
        line = ways[390699793][0] if code==145 else rails[rail.nearest(anchor)]
        u = line.project(anchor)
        length = min(51,platform.length) if platform else 35
        # Search near the surveyed centre for the longest clear strip on
        # the door side. Shrink the shelter at narrow margins and curves.
        best = None
        for shift in (0,-3,3,-6,6,-10,10):
            d = min(line.length-5, max(5,u+shift))
            for length_try in (length-2, 32,24,16,10,6):
                span = min(length_try, 2*min(d,line.length-d))
                a = line.interpolate(d-span/2)
                b = line.interpolate(d+span/2)
                yaw = math.atan2(b.y-a.y,b.x-a.x)
                c,s = math.cos(yaw),math.sin(yaw)
                x,z = (a.x+b.x)/2, (a.y+b.y)/2
                def pos(along,side):
                    return (x+c*along-s*side,z+s*along+c*side)
                for depth in (3.15,2.65,2.22,1.86,1.52,1.29,1.02,.75,.48):
                    start = 1.52
                    strip = Polygon([pos(i,j) for i,j in [(-span/2,start), (span/2,start),
                                      (span/2,start+depth), (-span/2,start+depth)]])
                    if rail.query(strip,predicate='dwithin',distance=1.34).size:break
                    if road.query(strip,predicate='dwithin',distance=.245).size:continue
                    score = span + min(2.22, depth)*11 - abs(shift)*.9
                    if not best or score>best[0]:
                        best = score,pos(0,start+depth/2),[t['name'],round(yaw,6),round(span,2),depth]
                    break
        if not best:
            print('No clear platform at',code)
            continue
        _,(x,z),details = best
        stops.append([round(100*x),round(100*z),t.get('name:sr-Latn',t['name']),str(code),[],details])


if __name__=='__main__':
    target = Path('public/trams/network.bg')
    data = json.loads(gzip.decompress(target.read_bytes()))
    data[0] = [w for w in data[0] if not w[1]&8]
    data[2] = [p for p in data[2] if len(p)==5]
    add_reservation(data)
    for x,z,name,code,refs,*extras in data[2]:
        if extras:print(code,name,x/100,z/100,*extras[0][2:])
    raw = json.dumps(data,ensure_ascii=False,separators=(',',':')).encode('utf8')
    target.write_bytes(gzip.compress(raw,mtime=0))
