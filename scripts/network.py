"""Build the common surface, grade-separated center lines, signs and intersections."""
from geography import *
import rasterio
from rasterio.features import rasterize
from scipy.ndimage import gaussian_filter, grey_opening, map_coordinates, distance_transform_edt
import heapq
STEP = 16
def topography():
    # WorldDEM is a *surface* model. Reject isolated rooftop/tree returns before interpolating.
    data=rasterio.open(CACHE/'dem.tif')
    q=data.read(1)[400:1300,900:2400]
    floor=grey_opening(q,size=(5,7))
    floor=np.minimum(floor+1.7,0.23*q+0.77*floor)
    smooth=gaussian_filter(floor,(1.75,2.38))
    zs,xs=np.mgrid[Z0:Z1+1:STEP,X0:X1+1:STEP]
    h=map_coordinates(smooth,[(45-ORIGIN[1]+zs/DZ)*3600-400,(ORIGIN[0]-20+xs/DX)*3600-900],order=3)
    water=[]; green=[]; beaches=[]
    for i,p,holes,t in source('areas'):
        if t.get('natural')=='beach':
            beaches.extend(polygons(p,holes))
        if waterPoly(t) or plant(t):
            for k in polygons(p,holes):
                if not RECT.intersects(k):continue
                if waterPoly(t) and k.area>4000:water.append(k)
                elif plant(t) and k.area>6500:green.append(k)
    print('water polygons',len(water),flush=True)
    mask=rasterize(water,out_shape=h.shape,transform=rasterio.Affine(STEP,0,X0-STEP/2,0,STEP,Z0-STEP/2),fill=0,default_value=1)
    dist=distance_transform_edt(1-mask)*STEP
    # Gently tie riverside embankments to a consistent level. Water planes are cut by OSM shorelines.
    near=np.clip((dist-10)/115,0,1)
    h=np.maximum(WATER+1.7,np.minimum(h,WATER+2.6+dist*.24))
    h[mask==1]=WATER+1.8
    h=gaussian_filter(h,(1.75,1.75))
    # Level plinths at major surveyed civic monuments. Blend out into the sloping neighbourhood.
    for x,z,w,l,a in [(462,-181,56,41,-.82),(727,1329,48,48,0),(710,-53,32,38,0),(499,836,27,27,0)]:
        if not inside(x,z):continue
        c,s=math.cos(a),math.sin(a)
        u=(xs-x)*c-(zs-z)*s
        v=(xs-x)*s+(zs-z)*c
        f=1-np.clip(np.maximum(np.abs(u)-w,np.abs(v)-l)/56,0,1)
        a0=h[round((z-Z0)/STEP),round((x-X0)/STEP)]
        h+=f*(a0-h)
    h=gaussian_filter(h,1)
    # centimetres above 60 m, unsigned little endian
    h=np.maximum(0,np.round((h-60)*100)).astype('<u2')
    (PUBLIC/'terrain.bin').write_bytes(gzip.compress(h.tobytes(),mtime=0))
    np.save(CACHE/'heights.npy',h)
    def outline(parts,tol):return [polygon(poly,0,0) for g in parts for poly in pieces(g.simplify(tol).intersection(RECT))]
    save(dict(water=outline(water,2.2),green=outline(green,5),beaches=outline(beaches,.6)),PUBLIC/'outline.bg')
    return h
def make_sample(h):
    def sample(x,z):
        x=min(h.shape[1]-1.00001,max(0,(x-X0)/STEP))
        z=min(h.shape[0]-1.00001,max(0,(z-Z0)/STEP))
        i=int(x);j=int(z);x-=i;z-=j
        return 60+((1-x)*((1-z)*h[j,i]+z*h[j+1,i])+x*((1-z)*h[j,i+1]+z*h[j+1,i+1]))*.01
    return sample
TYPES='service living_street residential unclassified tertiary tertiary_link secondary secondary_link primary primary_link trunk trunk_link motorway motorway_link'.split()
def profile(p,t,oid):
    kind=t.get('highway')
    if kind not in TYPES or t.get('area')=='yes':return
    if t.get('service') in ('drive-through','parking_aisle','driveway') and t.get('access')=='private' and len(p)<3:return
    if t.get('location')=='underground' or t.get('motor_vehicle')=='no' or t.get('access')=='no':return
    if t.get('tunnel')=='building_passage' and kind=='service':return
    idx=TYPES.index(kind)
    link=kind.endswith('_link')
    major=idx>=4
    junction=t.get('junction') in ('roundabout','circular')
    one=t.get('oneway') in ('yes','-1','1','true') or (t.get('oneway')!='no' and (junction or kind.startswith('motorway')))
    lanes=max(1,min(7,int(num(t.get('lanes'),(1 if idx<=1 or one else 2)))))
    fast=idx>=10
    laneW=(3.5 if fast else 3.15 if idx>=6 else 3 if major else 2.85)
    width=num(t.get('width'),0)
    if width<2 or width>28:
        width=lanes*laneW+(.9 if fast else .36 if major else .24)
        if lanes==1:width=4.0 if idx==0 else 4.5 if one else 4.75
        if not one and idx==0 and t.get('service')=='parking_aisle':width=4.65
    speed=int(num(t.get('maxspeed'),90 if fast and not link else 50 if major else 40 if idx>1 else 20))
    b=t.get('bridge','no') not in ('no','low_water_crossing')
    tun=t.get('tunnel') in ('yes','avalanche_protector') and (kind!='service' or t.get('name'))
    if tun and kind=='service':return
    if t.get('layer') and num(t['layer']) < 0 and not tun and t.get('covered')=='yes' and kind=='service': return
    # Label bridge decks where the name is carried by an outline rather than individual carriageways.
    label=name(t)
    if oid in [23650408,1360181825,1360181826,676108741,705363890,822320893]:label='Brankov most'
    if oid in [593948550,593948551,724298010]:label='Most na Adi'
    bits=int(one)+int(b)*2+int(bool(tun))*4+int(junction)*8+(16 if t.get('surface') in ('paving_stones','cobblestone','sett') else 0)
    for side,flag in [('right',32),('left',64)]:
        k=t.get('parking:'+side,t.get('parking:both'))
        if k in ('yes','street_side','lane','on_kerb','half_on_kerb','separate'):bits|=flag
        elif k in ('no','no_stopping','no_parking'):bits|=128
    forward=min(lanes,max(1,int(num(t.get('lanes:forward'),lanes if one else (lanes+1)//2))))
    return idx,bits,lanes,round(width*10),forward,speed,label
def point_key(p):return (round(p[0]*10),round(p[1]*10))
def prepare(h):
    sample=make_sample(h)
    flags={}
    for i,x,z,t in source('nodes'):
        if not inside(x,z,40):continue
        k=t.get('highway')
        if k not in ('stop','crossing','traffic_signals','give_way','mini_roundabout'):continue
        bits=(1 if k=='traffic_signals' or t.get('crossing')=='traffic_signals' else 0) + (2 if k=='crossing' or 'crossing' in t else 0) + (4 if k=='stop' else 0)+(8 if k=='give_way' else 0)
        if bits:flags[point_key((x,z))]=(bits,-1 if t.get('direction')=='backward' else 1 if t.get('direction')=='forward' else 0)
    ways=[];ground=set(); elevated=defaultdict(list);bridges={};type_counts=Counter()
    names=[''];labels={'':0}
    for i,p,t in source('ways'):
        config=profile(p,t,i)
        if not config:continue
        idx,bits,lanes,width,forward,speed,label=config
        if not (inside(*p[0],20) or any(inside(*v,20) for v in p)):continue
        if t.get('oneway')=='-1':p.reverse()
        if label not in labels:labels[label]=len(names);names.append(label)
        if bits&6:p=breakLine(p,13)
        seq=[]
        for v in p:
            key=point_key(v)
            if not seq or key!=seq[-1]:seq.append(key)
        if len(seq)<2:continue
        ways.append([i,idx,bits,lanes,width,forward,speed,labels[label],seq,t.get('turn:lanes') or ''])
        for k in seq:
            if not bits&6:ground.add(k)
            else:bridges[k]=(bits,label,num(t.get('layer'),1))
        if bits&6:
            for a,b in zip(seq,seq[1:]):
                d=math.dist(a,b)*.1
                elevated[a].append((b,d))
                elevated[b].append((a,d))
        type_counts[TYPES[idx]]+=1
    # Distances across connected spans, including any on/off ramps and pieced-together bridges.
    anchors = {k for k in elevated if k in ground or len(elevated[k])==1}
    length={k:0.0 for k in anchors}; origin={k:k for k in anchors}
    queue=[(0.0,k) for k in anchors];heapq.heapify(queue)
    while queue:
        d,node=heapq.heappop(queue)
        if d>length[node]:continue
        for other,l in elevated[node]:
            if d+l<length.get(other,1e10):
                length[other]=d+l;origin[other]=origin[node]
                heapq.heappush(queue,(d+l,other))
    floor={k:sample(k[0]/10,k[1]/10) for k in bridges}
    alt={}
    for k,(bits,label,layer) in bridges.items():
        x,z=k[0]*.1,k[1]*.1
        d=length.get(k,0)
        ramp=floor.get(origin.get(k),floor[k])
        if bits&4:
            alt[k]=max(floor[k]-10, ramp-min(4,d*.040))
        else:
            target=floor[k]+5.8*max(1,layer)
            if label=='Brankov most': target=89.3+(x+1346)*.007
            if label=='Most Gazela':target=93.4
            if label=='Most na Adi':target=95
            if label=='Pančevački most':target=91
            alt[k]=min(target,ramp+min(19,.071*d))
        if k in anchors:alt[k]=floor[k]
    # Limit the rate at which an elevated span can rise from any one of its abutments.
    for it in range(40):
        revised={}
        for k,links in elevated.items():
            if k in anchors:continue
            ww=sum(1/max(1,l) for v,l in links)
            avg=sum(alt[v]/max(1,l) for v,l in links)/ww
            revised[k]=max(max(alt[v]-.11*l for v,l in links),min(min(alt[v]+.11*l for v,l in links),alt[k]*.36+avg*.64))
        alt.update(revised)
    # Smooth residual sharp crests and apply a gradient envelope.
    for it in range(8):
        for k in (elevated if it%2 else reversed(elevated)):
            if k in anchors:continue
            for v,l in elevated[k]:
                if abs(alt[k]-alt[v])>.12*l:
                    sign=1 if alt[k]>alt[v] else -1
                    diff=(abs(alt[k]-alt[v])-.12*l)/(1 if v in anchors else 2)
                    alt[k]-=sign*diff
                    if v not in anchors:alt[v]+=sign*diff
    rows=[];signs=[];used=set();total=0;maxgrade=0;nb=0
    for i,idx,bits,lanes,width,forward,speed,label,p,turns in ways:
        xy=[v for pair in p for v in pair]
        deck=[round(alt[k]*100) for k in p] if bits&6 else None
        for k in p:
            if k in flags and k not in used:signs.append([*k,*flags[k]]);used.add(k)
        for a,b in zip(p,p[1:]):
            d=math.dist(a,b)*.1
            total+=d
            if bits&6:
                slope=abs(alt[a]-alt[b])/max(.01,d)
                maxgrade=max(slope,maxgrade);nb+=int(slope>.125)
        rows.append([i,idx,bits,lanes,width,forward,speed,label,xy,deck,turns])
    print(len(rows),'ways',len(signs),'traffic controls',round(total/1000,2),'km','worst deck grade',maxgrade,'outliers',nb,type_counts)
    save([names,rows,signs],PUBLIC/'roads.bg')
    return rows
if __name__=='__main__':
    h=topography()
    sample=make_sample(h)
    for x,z in [(400,-144),(462,-180),(700,1329),(-90,-459),(178,-491),(-1337,-517),(-688,-561)]:
        print((x,z),sample(x,z))
    prepare(h)
