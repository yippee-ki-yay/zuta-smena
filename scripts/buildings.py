"""Preserve address-level footprints, floors and roof forms; attach POIs to outward-facing bays."""
from geography import *
from scipy.spatial import cKDTree
from shapely.geometry.polygon import orient
from math import hypot
import gzip
import sys
FOOD=['bakery','pastry','confectionery','ice_cream']
MEDICAL=['chemist','pharmacy','optician','medical_supply']
CAFE=['cafe','pub','bar','biergarten']
GROCER=['greengrocer','convenience','supermarket','butcher','deli','marketplace','kiosk','alcohol','wine','beverages','newsagent','general']
REST=['restaurant','fast_food','food_court','bistro']
BOOK=['books','stationery','library','copyshop']
SERVICE=['bank','bureau_de_change','post_office','cinema','theatre','arts_centre','hotel','car_rental','dentist','doctors','clinic','veterinary','travel_agency','casino','nightclub','bookmaker','gambling','hospital']
def trade(t):
    return (t.get('shop') or t.get('amenity') or t.get('tourism') or '')[:40]
def category(t):
    k=t.get('shop') or t.get('amenity') or t.get('tourism')
    if k in FOOD:return 0
    if k in MEDICAL:return 1
    if k in CAFE:return 2 if k!='cafe' or 'kafana' in name(t).lower() else 7
    if k in GROCER:return 3
    if k in REST:return 5
    if k in BOOK:return 6
    if k in SERVICE:return 8
    if 'shop' in t and k not in ('vacant','no','mall','erotic','closed'):return 4
    return -1
def shop_pois():
    for i,x,z,t in source('nodes'):
        if not inside(x,z):continue
        c=category(t)
        if c==-1 or num(t.get('level'),0)!=0:continue
        if not name(t):continue
        yield i,x,z,t,c
def group(t,a):
    b=t['building']
    if b in ('house','bungalow','detached','terrace','semidetached_house','houseboat','hut','cabin','shed','garages','garage','auxiliary') or (b=='yes' and a<130):return 0
    if b in ('industrial','warehouse','hangar','train_station','transportation','sports_hall','roof','service','parking','farm_auxiliary','barn','supermarket','stadium'):return 1
    if b in ('commercial','office','retail','hotel','hospital'):return 2
    if b in ('government','school','civic','townhall','church','public','university','theatre','cathedral','museum','chapel','religious'):return 3
    return 4
def streetClass(t,x,z,k,l,a,seed):
    # Material classes match the facade section table used in the renderer.
    s=seed%100; year=num(t.get('start_date'),0)
    center=-930<x<2400 and -1610<z<2380
    historic=(center and z<x*.35+750) or (-5880<x<-3460 and -5000<z<-2450)
    block= x< -1260 and -3300<z<2210
    waterfront=(-1400<x<-300 and z>0 and z<1200 and z<(-x*1.35-170))
    mat=t.get('building:material')
    if t['building'] in ('garage','garages','auxiliary','service','shed','kiosk','hut','roof') or a<25 and not l>1:return 13
    if t['building'] in ('church','chapel','religious'):return 14
    if k==1:return 12
    if mat=='glass':return 8
    if mat in ('brick','bricks'):return 6
    if (year>2003 or waterfront) and l>3:return 10 if k==4 else 8
    if year and year<1945:return (0,3,1,2,3)[seed%5]
    if k==3:
        if historic and l<7:return 0 if s<45 else 3
        return 9 if l>4 else 4
    if k==0:return (4,4,4,6,7,4,6,11,11,11,11)[seed%11]
    if l>=12 and k==2:return 8 if s<60 else 9
    if l>=10 or block:
        if k==2:return 8 if s<60 else 9
        return 5 if s<54 else (9 if s<69 else (7 if s<87 else 10))
    if k==2 and (a>1040 or not historic):return 9 if s<49 else 8
    if (l<=5 and historic and not year) or (k==3 and historic):
        return (0,0,1,2,3,3,3,4,4,4,7,4)[seed%12]
    if center:
        return (4,4,4,3,7,7,5,9,7,3,4,10)[seed%12]
    return (4,4,5,5,6,6,7,7,7,9,10,11)[seed%12]
def build():
    stat=Counter()
    tags=[];geoms=[];centers=[];ids=[];info=[];clazz=[]
    trees=[[],[],[],[],[]];ground=[]
    for oid,p,holes,t in source('areas'):
        if 'building' not in t or t.get('building') in ('no','ruins','underground') or t.get('location')=='underground' or num(t.get('layer'))<0:continue
        if not inside(*p[0],250):continue
        for raw in polygons(p,holes):
            if raw.area<5:continue
            g=orient(raw.simplify(.14),sign=1)
            if g.geom_type!='Polygon' or g.is_empty:continue
            x,z=g.centroid.coords[0]
            if not inside(x,z):continue
            level=int(num(t.get('building:levels'),0));height=num(t.get('height'))
            if level>65:level=0
            if not 2.1<=height<=230:height=0
            if level:stat['mapped_floors']+=1
            if height:stat['mapped_heights']+=1
            if not level and height:level=max(1,round(height/3.25))
            k=group(t,g.area)
            if level and level<32:trees[k].append([x,z,level])
            info.append([level,height]);clazz.append(k)
            ids.append(oid);geoms.append(g);centers.append([x,z]);tags.append(t)
    print(len(geoms),'building footprints',stat,flush=True)
    # Prefer nearby comparable footprints for missing floors.
    inferred=np.empty(len(ids),dtype=int)
    for k,refs in enumerate(trees):
        if len(refs)<6:continue
        a=np.array(refs);b=np.where(np.array(clazz)==k)[0]
        d,n=cKDTree(a[:,:2]).query(np.array(centers)[b,:],k=5)
        levels=np.clip(np.round(np.median(a[n,2],axis=1)),1,20)
        inferred[b]=np.where(d[:,0]<450,levels,0)
    floorplan=STRtree(geoms)
    import atlas_height
    if '--evaluate' in sys.argv or '--apply-height' in sys.argv or atlas_height.FILE.exists() and '--no-atlas' not in sys.argv:
        measures=atlas_height.sample(geoms,floorplan,centers,ids,tags,clazz,info)
        if '--evaluate' in sys.argv:
            atlas_height.fit(measures,True)
            return
        atlas=atlas_height.fit(measures)
    else:
        atlas=np.zeros(len(ids),dtype=int)
    from building_entries import entries
    doors=entries(geoms,floorplan,centers,tags,stat)
    signage=defaultdict(list)
    names=set()
    for pid,x,z,t,c in shop_pois():
        pt=Point(x,z)
        # Prefer a containing footprint or a nearby building with a matching address.
        nearby=floorplan.query(pt,predicate='dwithin',distance=12)
        if not len(nearby):continue
        def match(j):
            cost=geoms[j].distance(pt)
            if tags[j].get('addr:street') and tags[j].get('addr:street')==t.get('addr:street'):cost-=1
            if tags[j].get('addr:housenumber') and tags[j].get('addr:housenumber')==t.get('addr:housenumber'):cost-=.7
            if t.get('shop')=='kiosk' and tags[j].get('building')=='kiosk':cost-=3
            return cost
        j=min(nearby,key=match)
        g=geoms[j]
        if g.area>24000 and g.distance(pt)>1:continue
        nm=name(t).split(' - ')[0].strip()[:48]
        choices=[]
        coords=list(g.exterior.coords)
        for e,((x1,z1),(x2,z2)) in enumerate(zip(coords,coords[1:])):
            dx,dz=x2-x1,z2-z1
            l=hypot(dx,dz)
            if l<1.65:continue
            f=max(.1,min(.9,((x-x1)*dx+(z-z1)*dz)/(l*l)))
            u=x1+f*dx;v=z1+f*dz
            score=hypot(x-u,z-v)+max(0,5-l)*.85
            choices.append((score,e,f,u+dz/l*1.4,v-dx/l*1.4))
        if not choices:continue
        choices.sort()
        pick=choices[0]
        for choice in choices:
            if choice[0]>pick[0]+7:break
            if not len(floorplan.query(Point(choice[3],choice[4]),predicate='within')):
                pick=choice;break
        key=(j,nm)
        if key in names:continue
        names.add(key)
        signage[j].append([pick[1],round(pick[2]*1000),c,nm,trade(t)])
        stat['poi_names']+=1
    print('assigned',stat,flush=True)
    tiles=defaultdict(list);high=[];report=[]
    for j,(oid,g,t,(x,z),(l,h),k) in enumerate(zip(ids,geoms,tags,centers,info,clazz)):
        seed=(abs(oid)*2654435761)%4294967296
        measured=l>0
        if not l:
            l=int(inferred[j]) or [2,1,3,3,4][k]
            if k==0:l=1 if g.area<68 else min(l,3)
            elif k==1:l=min(3,l)
            elif k==2:l=max(1,min(7,l))
            else:
                if g.area<85:l=min(2,l)
                elif g.area<150:l=min(4,l)
                elif g.area<350:l=min(6,l)
                if l>3 and seed%3:l+=1-seed%3
            if g.area<35 or t['building'] in ('houseboat','garage','garages','kiosk','shed','roof','hut'):l=1
            if atlas[j]:
                stat['atlas_estimates']+=1
                if l!=atlas[j]:stat['atlas_changed']+=1
                l=int(atlas[j])
        style=streetClass(t,x,z,k,l,g.area,seed)
        if not h:
            floorHeight=3.55 if style<4 else (3.55 if style in (8,9) else 2.96)
            if k==3:floorHeight+=.5
            if k==1:floorHeight=5.5
            h=round(l*floorHeight+(.2 if l==1 else .85)+.12*(seed%3),2)
            if style==14:h=max(h,10)
        roof=t.get('roof:shape')
        pitched=roof in ('gabled','hipped','mansard','pyramidal','half-hipped','skillion') if roof else style in (0,1,2,3,4,6,11,14) and l<8
        houseNo=t.get('addr:housenumber','')[:8]
        tx,tz=tile((x,z));ox=tx*TILE;oz=tz*TILE
        shape=brief(g,ox,oz)
        shop=signage.get(j) or []
        if not shop and name(t) and category(t)>=0 and g.area<7000:
            q=list(g.exterior.coords);e=max(range(len(q)-1),key=lambda a:math.dist(q[a],q[a+1]))
            shop=[[e,500,category(t),name(t)[:48],trade(t)]]
            stat['poi_areas']+=1
        flags=int(pitched)+2*int(measured)+4*int(t['building']=='roof')+8*int(t['building']=='houseboat')
        rec=[oid,l,round(h*10),style,flags,shape,houseNo]
        entrances=doors.get(j)
        base=max(0,num(t.get('min_height'),num(t.get('building:min_level'))*3.1))
        if base:
            if h<base+1.8:
                h=base+3.1
                rec[2]=round(h*10)
            stat['raised_buildings']+=1
        if shop or t.get('building:colour') or base or entrances:
            rec.append(shop or 0)
        if t.get('building:colour') or base or entrances:
            rec.append(t.get('building:colour',''))
            if base or entrances:rec.append(round(base*10))
        if entrances:rec.append(entrances)
        tiles[tx,tz].append(rec)
        if h>=27 or g.area>1300 and h>10:
            high.append([oid,round(h*10),flat(list(g.simplify(2.8).exterior.coords)[:-1],0,0,1)])
        if -1650<x<1650 and -1540<z<1860:
            report.append([oid,round(x),round(z),name(t),transliterate(t.get('addr:street','')),houseNo,l,round(h,2),style,[row[:4]for row in shop]])
    print('total',stat,'tiles',len(tiles),'skyline',len(high),flush=True)
    save(report,CACHE/'building-report.json',False)
    save(high,PUBLIC/'horizon.bg')
    (PUBLIC/'b').mkdir(exist_ok=True)
    for tx in range(X0//TILE,X1//TILE):
        for tz in range(Z0//TILE,Z1//TILE):
            save(tiles[tx,tz],PUBLIC/f'b/{tx}_{tz}.bg')
    save(dict(stat,buildings=len(ids),towers=len(high)),PUBLIC/'buildings.json',False)
if __name__=='__main__':build()
