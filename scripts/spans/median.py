"""Give the motorway through Novi Beograd its real median.

OpenStreetMap keeps the centre line of a carriageway in place where a lane is
added, so a third lane drawn half to each side closed the four or five metres
of grass between the directions. The extra lane lies on the outside. Moves
those stretches outward, tapered into the two-lane parts and into the bridges,
and compiles the surface of the tiles they touch. Safe to run again.
"""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from geography import *
import tiles
MEDIAN=4.6          # metres between the edges of the lanes
TAPER=.045          # metres aside per metre along
WEST,EAST=-7560,-2090
def main():
    file=PUBLIC/'roads.bg'
    names,raw,flags=load(file)
    ways=[r for r in raw if r[1]==10 and r[2]&1 and not r[2]&6]
    fixed={k for r in raw if r[1]>=10 and r[2]&6 for k in zip(r[8][::2],r[8][1::2])}
    spans=[]
    for r in ways:
        p=list(zip(r[8][::2],r[8][1::2]))
        for a,b in zip(p,p[1:]):
            l=math.dist(a,b)
            if l:spans.append((a,b,(b[0]-a[0])/l,(b[1]-a[1])/l,r[4]*.1,r[3],l*.1))
    tree=STRtree([LineString([a,b]) for a,b,*_ in spans])
    at=defaultdict(list)
    for s in spans:at[s[0]].append(s);at[s[1]].append(s)
    want={};side={}
    for k,links in at.items():
        x,z=k
        if not WEST*10<x<EAST*10:continue
        dx=sum(s[2] for s in links);dz=sum(s[3] for s in links);l=math.hypot(dx,dz)
        if l<.2:continue
        dx/=l;dz/=l;side[k]=(-dz,dx)   # to the right, away from the median
        wide=max(s[4] for s in links);extra=max(0,(wide-7.9)/2)
        best=None
        for i in tree.query(Point(x,z).buffer(330)):
            a,b,u,v,w,n,_=spans[i]
            if u*dx+v*dz>-.8:continue
            d=LineString([a,b]).distance(Point(x,z))*.1
            if best is None or d-w/2<best[0]:best=(d-w/2,max(0,(w-7.9)/2))
        if best is None:continue
        gap=best[0]-wide/2;lack=MEDIAN-gap
        want[k]=max(0,min(extra,lack*extra/(extra+best[1]) if extra else 0))
    # Tapers are added to what is there, so do nothing once the lanes stand apart.
    wide=[w for k,w in want.items() if max(s[4] for s in at[k])>8]
    if np.median(wide)<.3:print('median is in place');return
    # Hold a full shift through the wide part and taper outside it.
    shift=dict(want)
    for _ in range(60):
        for a,b,*_,l in spans:
            for p,q in ((a,b),(b,a)):
                if p in shift and q in shift:shift[p]=max(shift[p],shift[q]-TAPER*l)
    for k in shift:
        if k in fixed:shift[k]=0
    for _ in range(60):
        for a,b,*_,l in spans:
            for p,q in ((a,b),(b,a)):
                if p in shift:shift[p]=min(shift[p],shift.get(q,0)+TAPER*l)
    move={k:(round(k[0]+side[k][0]*s*10),round(k[1]+side[k][1]*s*10)) for k,s in shift.items() if s>.12}
    moved=[]
    for r in raw:
        p=list(zip(r[8][::2],r[8][1::2]))
        if not any(k in move for k in p):continue
        q=[move.get(k,k) for k in p]
        moved+=[LineString([(x*.1,z*.1) for x,z in v]) for v in (p,q)]
        r[8]=[c for k in q for c in k]
    for f in flags:
        k=move.get((f[0],f[1]))
        if k:f[0],f[1]=k
    print('nodes moved',len(move),'largest',round(max(shift.values()),2),'m')
    if not move:return
    save([names,raw,flags],file)
    tiles.gather()
    todo=sorted({(x,z) for g in moved for x in range(int(g.bounds[0]//TILE)-1,int(g.bounds[2]//TILE)+2)
        for z in range(int(g.bounds[1]//TILE)-1,int(g.bounds[3]//TILE)+2)
        if (PUBLIC/f's/{x}_{z}.bg').exists() and g.intersects(cell(x,z,16))})
    for t in todo:tiles.compile(t)
    print('tiles',*(f'{x}_{z}' for x,z in todo))
if __name__=='__main__':main()
