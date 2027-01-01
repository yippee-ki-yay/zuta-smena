"""Compile walkable blocks, shores, park boundaries, furnishings and surveyed paths.
Only partial cells contain tessellation input. Every other 32 m cell is implicitly land.
"""
from geography import *
from trams.gagarina import RESERVATION
import multiprocessing as mp
from concurrent.futures import ThreadPoolExecutor
import sys
import base64
from math import hypot
from shapely.errors import GEOSException
class Index:
    def __init__(self):
        self.geoms=[];self.data=[]
    def push(self,g,k=1):
        if g.is_empty:return
        self.geoms.append(g);self.data.append(k)
    def finish(self):
        self.tree=STRtree(self.geoms)
    def query(self,r):
        for i in self.tree.query(r,predicate='intersects'):yield self.geoms[i],self.data[i]
def lines(shape):
    if shape.is_empty:return
    if shape.geom_type=='LineString':
        if shape.length>.06:yield shape
    elif hasattr(shape,'geoms'):
        for p in shape.geoms:yield from lines(p)
def carriageways():
    roads=Index()
    names,raw,flags=load(PUBLIC/'roads.bg')
    print('rasterizing intersections',flush=True)
    for i,idx,bits,lanes,width,fw,limit,n,coords,deck,turns in raw:
        pts=[(x/10,z/10) for x,z in zip(coords[::2],coords[1::2])]
        g=LineString(pts)
        if bits&2:
            # Taper a small asphalt landing into each bridge’s abutment.
            for p in (pts[0],pts[-1]):
                roads.push(Point(*p).buffer(width*.05,quad_segs=6))
            continue
        if bits&4:
            # Cut and cover. Clip only the portals, preserving the street above.
            for pts1 in [pts,pts[::-1]]:
                n=3 if i==23672605 else 2
                roads.push(LineString(pts1[:n]).buffer(width*.05+.35,quad_segs=5))
            continue
        roads.push(g.buffer(width*.05,quad_segs=6,join_style='round'))
    # Painted islands in the flared Slavija approaches are level asphalt.
    for pts in json.loads(Path('src/slavija-aprons.json').read_bytes()):
        g=Polygon(pts)
        assert g.is_valid
        roads.push(g)
    return roads

def gather():
    global roads,paths,polys,extras,trees
    roads=carriageways();paths=Index();polys=Index();extras=Index()
    for i,p,t in source('ways'):
        k=t.get('highway');rail=t.get('railway')
        if t.get('tunnel') or t.get('area')=='yes' or num(t.get('layer'))<0 or t.get('bridge') or len(p)<2:continue
        if k in ('footway','cycleway','steps','pedestrian','path','track'):
            if t.get('access')=='private':continue
            code=1 if k=='cycleway' else (2 if k=='pedestrian' else 3 if k=='track' else 0)
            width=min(20,max(1,num(t.get('width'),5.8 if k=='pedestrian' else (2.9 if k=='track' else 1.7))))
            paths.push(LineString(p).simplify(.18),(code,round(width*10)))
        # The Jurija Gagarina rails still occupy the centre of the boulevard.
        # Cut through the raised pavement without adding them to live service.
        if rail=='disused' and i in RESERVATION:
            roads.push(LineString(p).buffer(1.48,quad_segs=5,join_style='round'))
        if rail in ('tram','light_rail','rail'):
            paths.push(LineString(p).simplify(.16),(4 if rail=='tram' else 5,14))
            # Provide continuous, level flangeways and recess the kerbs through crossings.
            if rail=='tram':roads.push(LineString(p).buffer(1.48,quad_segs=5,join_style='round'))
        # A single sculpted basin and physical wall replace the generalized barrier.
        if i!=551332158 and t.get('barrier') in ('city_wall','retaining_wall','hedge','guard_rail','wall') and t.get('highway')==None:
            typ={'city_wall':6,'retaining_wall':7,'hedge':8,'guard_rail':9,'wall':10}[t['barrier']]
            paths.push(LineString(p).simplify(.2),(typ,round(min(15,num(t.get('height'),8 if typ==6 else 1.1 if typ in (8,9) else 1.8))*10)))
        if t.get('natural')=='tree_row':
            paths.push(LineString(p).simplify(.3),(11,5))
    for i,p,h,t in source('areas'):
        # The closed footpath on the VMA lawn is already in paths.
        # Filling the ring would pave the entire field.
        if i==1009095229:continue
        typ=plant(t)
        if waterPoly(t):typ=4
        if t.get('landuse') in ('residential','retail','commercial','industrial','construction','brownfield','railway'):typ=5
        if (t.get('amenity')=='parking' or t.get('highway') in ('pedestrian','footway') or t.get('area:highway') in ('footway','pedestrian') or t.get('place')=='square' or t.get('man_made')=='pier' or t.get('surface') in ('paving_stones','paved','concrete','asphalt') and not typ) and 'building' not in t:
            typ=6 if t.get('amenity')!='parking' else 7
        if t.get('amenity')=='fountain':typ=8
        if t.get('natural')=='beach':typ=9
        if not typ or t.get('location')=='underground' or num(t.get('layer'))<0:continue
        for g in polygons(p,h):
            if g.area>2:polys.push(g.simplify(.23),typ)
    for i,x,z,t in source('nodes'):
        k=t.get('highway')
        typ=0
        if t.get('natural')=='tree':typ=1
        if k=='street_lamp':typ=2
        if k=='bus_stop' or t.get('railway')=='tram_stop':typ=3
        if t.get('amenity')=='bench':typ=4
        if t.get('amenity') in ('waste_basket','waste_disposal','recycling'):typ=5
        if t.get('barrier')=='bollard':typ=6
        if t.get('amenity')=='drinking_water':typ=7
        if t.get('shop')=='kiosk':typ=8
        if t.get('amenity')=='fuel':typ=9
        if t.get('tourism')=='artwork' or t.get('historic') in ('memorial','monument'):typ=10
        if typ:extras.push(Point(x,z),(typ,name(t)[:25] if typ in (3,8,9) else int(num(t.get('height'),0))))
    for q in (roads,paths,polys,extras):q.finish()
    print('indices ready, roads/paths/areas/extras',*[len(q.geoms) for q in (roads,paths,polys,extras)],flush=True)
def compile(tile,roads_only=False):
    tx,tz=tile
    ox=tx*TILE;oz=tz*TILE
    bounds=cell(tx,tz);pad=cell(tx,tz,8)
    street=[g.intersection(pad) for g,k in roads.query(pad)]
    cover=[];edges=[];land=[];traces=[];poi=[]
    if street:
        merged=sh.union_all(street,grid_size=.03)
        # A rounded kerb return at junctions, no criss-crossing internal walls.
        merged=merged.buffer(1.55,quad_segs=3).buffer(-1.55,quad_segs=3).simplify(.095)
        for line in lines(merged.boundary.intersection(bounds)):
            edges.append(flat(line.coords,ox,oz))
        gx,gz=np.meshgrid(ox+np.arange(0,TILE,32),oz+np.arange(0,TILE,32))
        squares=sh.box(gx.ravel(),gz.ravel(),gx.ravel()+32,gz.ravel()+32)
        sh.prepare(merged)
        touched=np.where(sh.intersects(merged,squares))[0]
        # Clip only nearby fragments, avoiding full multipolygon difference per 32 m square.
        if len(touched):
            clips=sh.intersection(squares[touched],merged)
            parts=sh.difference(squares[touched],clips,grid_size=.05)
            for idx,g in zip(touched,parts):
                if g.area>1023.99:continue
                cover.append([int(idx),*[brief(b,ox,oz) for b in pieces(g) if b.area>.12]])
    if roads_only:
        # Keep the surveyed land, paths and street furniture on non-tram tiles.
        path=PUBLIC/f's/{tx}_{tz}.bg'
        data=load(path)
        assert not any(k==4 for k,w,line in data[3]), 'Tram tiles need the full source'
        save([cover,edges,*data[2:]],path)
        return len(cover)
    for g,typ in polys.query(pad):
        for a in pieces(g.intersection(pad)):land.append([typ,brief(a,ox,oz)])
    for g,(k,w) in paths.query(pad):
        for ln in lines(g.intersection(pad if k<4 else bounds)):traces.append([k,w,flat(ln.coords,ox,oz)])
    for g,(k,n) in extras.query(bounds):
        poi.append([k,round((g.x-ox)*10),round((g.y-oz)*10),n])
    data=[cover,edges,land,traces,poi]
    save(data,PUBLIC/f's/{tx}_{tz}.bg')
    return sum(map(len,data))
if __name__=='__main__':
    start=time.time()
    if sys.argv[1:2]==['--roads-only']:
        roads=carriageways()
        roads.finish()
        for key in sys.argv[2:]:
            print(key,compile(tuple(map(int,key.split(','))),roads_only=True),'road cells')
        sys.exit()
    gather()
    (PUBLIC/'s').mkdir(exist_ok=True)
    tiles=sorted([(x,z) for x in range(X0//TILE,X1//TILE) for z in range(Z0//TILE,Z1//TILE)],key=lambda a:math.hypot(a[0]-.3,a[1]+.7))
    if sys.argv[1:]==['--slavija']:tiles=[(0,1),(1,1)]
    elif sys.argv[1:]==['--gagarina']:
        alignments=[LineString(p) for i,p,t in source('ways') if i in RESERVATION]
        tiles=[(x,z) for x,z in tiles if (PUBLIC/f's/{x}_{z}.bg').exists()
               and any(g.intersects(cell(x,z,10)) for g in alignments)]
    elif len(sys.argv)>1:tiles=tiles[:int(sys.argv[1])]
    # GEOS vector operations release the GIL.
    with ThreadPoolExecutor(max_workers=4) as pool:
        count=0
        for n,size in enumerate(pool.map(compile,tiles)):
            count+=size
            if n%120==0:print(n,'/',len(tiles),'features',count,'elapsed',round(time.time()-start,2),flush=True)
    print('tiles',len(tiles),count,'features',round(time.time()-start,2))
