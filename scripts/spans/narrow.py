"""Fit the side streets of the improved part of the old map between the houses.

Most side streets have no mapped width and get 5.9 m, two lanes. Around
Medaković many of them are narrower, so houses stood in a lane. Moves the axis
up to MOVE metres away from a house, and turns a street that is still too
tight into a single lane as wide as the gap. The widths are estimates from
the mapped footprints. Then compiles the surface of the tiles it touched.

  .venv/bin/python scripts/spans/narrow.py

Run it once after a new build of the road graph, and scripts/spans/levels.mjs
after it. A second run finds the streets already narrow.
"""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from geography import *
import tiles
FREE=1.5            # metres wanted from the axis to a wall
MOVE=1.1
STEP=1
def houses(area):
    out=[]
    x0,z0,x1,z1=(int(v//TILE) for v in area.bounds)
    for tx in range(x0,x1+1):
        for tz in range(z0,z1+1):
            for b in load(PUBLIC/f'b/{tx}_{tz}.bg'):
                if b[4]&4:continue      # canopies
                r=b[5][0] if isinstance(b[5][0],list) else b[5]
                if len(r)>5:out.append(make_valid(Polygon([(tx*TILE+x*.1,tz*TILE+z*.1) for x,z in zip(r[::2],r[1::2])])))
    return STRtree([g.boundary for g in out]),[g.boundary for g in out]
def main():
    spec=json.loads(Path('src/area.json').read_text())
    area=Polygon(spec['next']);zone=Polygon(spec['ring'])
    tree,walls=houses(area.buffer(30))
    def sides(p,u,v):
        """Free width to the left and the right of the axis, up to 6 m."""
        free=[6.,6.]
        for i in tree.query(Point(p).buffer(6)):
            q=walls[i].interpolate(walls[i].project(Point(p)))
            dx,dz=q.x-p[0],q.y-p[1];k=int(dx*-v+dz*u>0)
            free[k]=min(free[k],math.hypot(dx,dz))
        return free
    file=PUBLIC/'roads.bg'
    names,raw,flags=load(file)
    uses=defaultdict(int)
    for r in raw:
        for k in zip(r[8][::2],r[8][1::2]):uses[k]+=1
    touched=[];moved=0
    for r in raw:
        if r[1] not in (2,3) or r[2]&14 or r[9]:continue
        pts=[(x*.1,z*.1) for x,z in zip(r[8][::2],r[8][1::2])]
        line=LineString(pts)
        # Streets of the taxi zone are left alone, but for the ends of a few which cross its border.
        if line.intersection(area).length<.4*line.length or line.intersection(zone).length>.25*line.length:continue
        def survey(ps):
            rows=[]
            for a,b in zip(ps,ps[1:]):
                l=math.dist(a,b)
                if l<.05:continue
                u,v=(b[0]-a[0])/l,(b[1]-a[1])/l;n=max(1,round(l/STEP))
                for j in range(n):
                    p=(a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n)
                    rows.append([p,(u,v),j==0,sides(p,u,v)])
            rows.append([ps[-1],(u,v),True,sides(ps[-1],u,v)])
            return rows
        rows=survey(pts)
        if min(min(q[3]) for q in rows)>=2.45 or r[3]==1 and r[4]<45:continue
        off=[]
        for p,d,node,(a,b) in rows:
            o=0
            if min(a,b)<FREE:o=(1 if a<b else -1)*min(MOVE,FREE-min(a,b),abs(a-b)/2)
            off.append(o)
        fixed=[node and uses[(round(p[0]*10),round(p[1]*10))]>1 or i in (0,len(rows)-1) for i,(p,_,node,_) in enumerate(rows)]
        # Spread each shift over the neighbours, so that the kerb stays smooth.
        for _ in range(9):
            off=[0 if fixed[i] else max((off[j]*(1 if i==j else .82) for j in range(max(0,i-1),min(len(off),i+2))),key=abs) for i in range(len(off))]
        new=[]
        for (p,(u,v),node,_),o in zip(rows,off):
            if node or abs(o)>.12:new.append((p[0]-v*o,p[1]+u*o))
        old=(list(r[8]),r[3],r[4])
        if any(abs(o)>.12 for o in off):
            r[8]=[round(c*10) for p in new for c in p];moved+=1
            pts=[(x*.1,z*.1) for x,z in zip(r[8][::2],r[8][1::2])]
        gap=min(min(q[3]) for q in survey(pts))
        # Two lanes that do not fit, or one lane whose right half does not.
        if gap<2.45 and r[3]==2 or gap<2 and r[3]==1 and not r[2]&1:
            r[3]=1;r[4]=min(45 if r[2]&1 else 48,max(30,round(20*gap)-3))
            if r[5]>1:r[5]=1
            if len(r)>10 and r[10]:r[10]=''
        if (r[8],r[3],r[4])!=old:
            touched+=[line.buffer(old[2]*.05+2),LineString(pts).buffer(3)]
            print(r[0],names[r[7]],'gap',round(gap,2),'width',old[2]/10,'to',r[4]/10)
    if not touched:print('the streets are narrow already');return
    save([names,raw,flags],file)
    tiles.gather()
    todo=sorted({(x,z) for g in touched for x in range(int(g.bounds[0]//TILE),int(g.bounds[2]//TILE)+1)
        for z in range(int(g.bounds[1]//TILE),int(g.bounds[3]//TILE)+1) if g.intersects(cell(x,z,8))})
    for t in todo:tiles.compile(t)
    print(len(touched)//2,'streets,',moved,'moved; tiles',*(f'{x}_{z}' for x,z in todo))
if __name__=='__main__':main()
