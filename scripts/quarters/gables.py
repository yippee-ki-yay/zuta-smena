"""Find the long gables of Medaković III.

The map draws every stairwell of a block as its own house with eight floors.
In photographs of 2021 the stairwells which stand in line share one gable: the
roof climbs about a third of a metre for each metre towards the middle, with
flats up to the edge. Writes src/quarters/gables.json, one row per house:

  id: [x, z of the peak, direction of the wall, half length, rise], in metres

The outlines are from OpenStreetMap. Slope and rise are estimates.

  .venv/bin/python scripts/quarters/gables.py
"""
import gzip,json,math
from pathlib import Path
from shapely import Polygon
SLOPE=.33;MOST=9.6
def main():
    houses={}
    for tx in range(5,9):
        for tz in range(6,10):
            for b in json.loads(gzip.decompress(Path(f'public/map/b/{tx}_{tz}.bg').read_bytes())):
                r=b[5][0] if isinstance(b[5][0],list) else b[5]
                if len(r)<8:continue
                g=Polygon([(tx*512+r[i]/10,tz*512+r[i+1]/10) for i in range(0,len(r),2)]).buffer(0);c=g.centroid
                if 7<=b[1]<=9 and 250<g.area<560 and 3270<c.x<4270 and 3800<c.y<4300:houses[b[0]]=g
    near={i:[j for j in houses if j!=i and houses[i].distance(houses[j])<.5] for i in houses}
    out={};seen=set()
    for i in houses:
        if i in seen:continue
        block=[];todo=[i]
        while todo:
            k=todo.pop()
            if k in seen:continue
            seen.add(k);block.append(k);todo+=near[k]
        if len(block)<2:continue            # single houses are flat
        # The wall direction which most of the outline follows.
        def edges(k):
            p=list(houses[k].exterior.coords)
            return [(math.atan2(d-b,c-a)%math.pi,math.dist((a,b),(c,d))) for (a,b),(c,d) in zip(p,p[1:])]
        every=[e for k in block for e in edges(k)]
        def along(t):return sum(l for a,l in every if abs((a-t+math.pi/2)%math.pi-math.pi/2)<.09)
        t=max((a for a,l in every if l>8),key=along)
        u=(math.cos(t),math.sin(t))
        place={k:(houses[k].centroid.x*u[0]+houses[k].centroid.y*u[1],houses[k].centroid.y*u[0]-houses[k].centroid.x*u[1]) for k in block}
        def lines(w):
            left=set(block);runs=[]
            while left:
                run=[left.pop()]
                for k in run:
                    for j in [j for j in near[k] if j in left and abs(place[j][w]-place[k][w])<6]:left.discard(j);run.append(j)
                runs.append(run)
            return runs
        a,b=lines(1),lines(0)
        w=0 if max(map(len,a))>=max(map(len,b)) else 1
        if w:u=(-u[1],u[0])
        for run in (b if w else a):
            s=[x*u[0]+z*u[1] for k in run for x,z in houses[k].exterior.coords]
            v=[z*u[0]-x*u[1] for k in run for x,z in houses[k].exterior.coords]
            m,n,h=(min(s)+max(s))/2,(min(v)+max(v))/2,(max(s)-min(s))/2
            for k in run:out[k]=[round(m*u[0]-n*u[1],1),round(m*u[1]+n*u[0],1),round(math.atan2(u[1],u[0]),4),round(h,1),round(min(MOST,h*SLOPE),1)]
        print(len(block),'houses, gables of',*sorted(map(len,b if w else a),reverse=True))
    Path('src/quarters/gables.json').write_text('{\n'+',\n'.join(f'"{k}":{json.dumps(v,separators=(",",":"))}' for k,v in sorted(out.items()))+'\n}\n')
    print(len(out),'houses')
if __name__=='__main__':main()
