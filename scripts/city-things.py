"""Compile the mapped small things of the old city, with the .venv interpreter:

    python scripts/city-things.py

Reads the way and node dumps of scripts/extract.py and, for the trolleybus
lines, the relations of the Serbia extract itself. Writes streets.json (way
ids) and sites.json (places) into src/city-things. OpenStreetMap contributors,
ODbL.
"""
import gzip
import json
from math import hypot
from pathlib import Path
import osmium

CACHE=Path('.cache')
EAST=-1450  # src/novi/bloks.ts: everything west of it has its own furniture
rows=lambda name:map(json.loads,(CACHE/(name+'.ndjson')).open())
SETT={'sett':1,'cobblestone':1,'unhewn_cobblestone':2}
driven={r[0] for r in json.loads(gzip.open('public/map/roads.bg').read())[1]}

stone=[[],[]];granite=[]
for i,p,*_,t in rows('ways'):
    # Include the old river port and the climb to Gardoš. Stara uses
    # dressed paving stones between the two cobbled streets.
    zemun=-4100<p[0][0]<-3600 and -4450<p[0][1]<-3960
    if not zemun and max(q[0] for q in p)<EAST:continue
    kind=SETT.get(t.get('surface'))
    if zemun and t.get('surface')=='paving_stones' and t.get('highway')=='residential':kind=1
    if kind and i in driven:stone[kind-1].append(i)
    # The slabs of the pedestrian zone. Driven streets have their own kerbs.
    if t.get('highway')=='pedestrian' and t.get('area')!='yes' and i not in driven \
        and t.get('surface') in ('paving_stones','sett') and -800<p[0][0]<700 and -1300<p[0][1]<100:
        granite.append([round(v) for q in p for v in q])

class Lines(osmium.SimpleHandler):
    def __init__(self):
        super().__init__();self.ways=set()
    def relation(self,r):
        if r.tags.get('route')=='trolleybus':
            self.ways.update(m.ref for m in r.members if m.type=='w')
lines=Lines();lines.apply_file(str(CACHE/'serbia.osm.pbf'))

waste=[];ranks=[]
for i,x,z,t in rows('nodes'):
    if x<EAST or t.get('location')=='underground':continue
    kind=t.get('amenity')
    if kind=='waste_disposal' or kind=='recycling':waste.append((x,z,kind=='recycling'))
    elif kind=='taxi':ranks.append([round(x,1),round(z,1)])
# Some rows are mapped as one point and some as a point per container.
sites=[]
for x,z,sorted_ in waste:
    near=next((s for s in sites if hypot(s[0]-x,s[1]-z)<9),None)
    if near:near[2]+=1;near[3]|=sorted_
    else:sites.append([round(x,1),round(z,1),1,int(sorted_)])
def write(name,data):
    out=Path('src/city-things')/name
    out.write_text('{\n'+',\n'.join(json.dumps(k)+':'+json.dumps(v,separators=(',',':')) for k,v in data.items())+'\n}\n')
    print(out,out.stat().st_size,{k:len(v) for k,v in data.items()})
write('streets.json',{'setts':sorted(stone[0]),'cobbles':sorted(stone[1]),'trolley':sorted(lines.ways&driven)})
write('sites.json',{'granite':granite,'containers':sites,'ranks':ranks})
