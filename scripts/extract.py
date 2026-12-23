"""Read the unrestricted Geofabrik Serbia extract. Keep coordinates in metres throughout."""
import osmium as osm
import json, time
from pathlib import Path
from collections import Counter

CACHE = Path('.cache')
ORIGIN = (20.46, 44.81)
DX, DZ = 79100,111130
X0, X1, Z0, Z1 = -12288,10240,-8192,12288
def project(loc):
    return round((loc.lon - ORIGIN[0])*DX,2), round((ORIGIN[1] - loc.lat)*DZ,2)
def within(loc):
    return loc.valid() and 20.29 < loc.lon < 20.605 and 44.685 < loc.lat < 44.895
def strip(tags):
    return {t.k:t.v for t in tags if t.k in keys or t.k.startswith(('roof:', 'building:', 'addr:', 'lanes:', 'parking:', 'sidewalk:', 'turn:'))}
keys = ('highway railway landuse leisure natural surface water waterway building building:part amenity man_made aeroway area:highway tourism shop office craft historic emergency place barrier power route public_transport aeroway bridge tunnel'.split())
extras = ('name name:sr name:en name:sr-Latn name:sr_Latn short_name ref junction lit maxspeed oneway access motor_vehicle vehicle area width lanes layer levels height est_height min_height material colour color leaf_type diameter_crown elevation ele traffic_sign traffic_signals crossing service sidewalk foot bicycle cycleway covered location operator direction religion denomination sport trees type start_date heritage'.split())
def main():
    start=time.time()
    reader=osm.FileProcessor(str(CACHE/'serbia.osm.pbf')).with_locations('sparse_mem_array').with_areas().with_filter(osm.filter.KeyFilter(*keys))
    keys.extend(extras)
    count=Counter()
    print('OSM snapshot', reader.header.get("osmosis_replication_timestamp"), flush=True)
    with open(CACHE/'nodes.ndjson','w') as nodes,open(CACHE/'ways.ndjson','w') as ways,open(CACHE/'areas.ndjson','w') as areas,open(CACHE/'landmark-data.json','w') as places:
        places.write('[')
        first=True
        def write(out, obj):
            out.write(json.dumps(obj, ensure_ascii=False, separators=(',',':'))+'\n')
        for o in reader:
            if o.is_node():
                if within(o.location):
                    p=project(o.location)
                    write(nodes,[o.id,*p,strip(o.tags)])
                    count['node']+=1
            elif o.is_way():
                if len(o.nodes)<2 or not (within(o.nodes[0].location) or within(o.nodes[-1].location) or (len(o.nodes)>2 and within(o.nodes[len(o.nodes)//2].location))):
                    continue
                if not any(k in o.tags for k in ('highway','waterway','railway','barrier','bridge','tunnel','power','aeroway','natural','man_made','route')):
                    continue
                p=[project(n.location) for n in o.nodes if n.location.valid()]
                write(ways,[o.id,p,strip(o.tags)])
                count['way']+=1
            elif o.is_area():
                for ring in o.outer_rings():
                    if not len(ring) or not (within(ring[0].location) or (len(ring)>15 and any(within(n.location) for n in ring))):
                        continue
                    p=[project(n.location) for n in ring]
                    holes=[[project(n.location) for n in hole] for hole in o.inner_rings(ring)]
                    oid=o.orig_id() * (1 if o.from_way() else -1)
                    tags=strip(o.tags)
                    write(areas,[oid,p,holes,tags])
                    count['area']+=1
                    if (('building' in tags or 'building:part' in tags or 'historic' in tags or 'amenity' in tags or 'man_made' in tags) and -6100<p[0][0]<2500 and -3000<p[0][1]<3500):
                        if not first: places.write(',')
                        first=False
                        write(places,dict(id=oid,p=p,tags=tags))
        places.write(']')
    print(count,'elapsed',time.time()-start,flush=True)
if __name__=='__main__': main()
