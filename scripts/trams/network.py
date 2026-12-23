"""Bake active Belgrade tram routes and physical track polylines for the game."""
from collections import defaultdict
import gzip
import heapq
import json
import math
from pathlib import Path

import osmium
from gagarina import add_reservation
from shapely.geometry import LineString, Point

cache, out = Path('.cache'), Path('public/trams')
out.mkdir(parents=True,exist_ok=True)

def parse():
    # Bebelova permits public transport (psv=yes) even when access=no
    # prohibits a private motorist from driving its embedded rail corridor.
    tracks = {uid:(p,t) for uid,p,t in map(json.loads,open(cache/'ways.ndjson'))
              if t.get('railway')=='tram' and len(p)>1}
    stops = {uid:(x,z,t) for uid,x,z,t in map(json.loads,open(cache/'nodes.ndjson'))
             if t.get('railway')=='tram_stop' or t.get('public_transport') in ('platform','stop_position')}
    routes=[]
    for rel in osmium.FileProcessor(str(cache/'serbia.osm.pbf'),osmium.osm.RELATION).with_filter(osmium.filter.TagFilter(('route','tram'))):
        ways = [m.ref for m in rel.members if m.type=='w' and not m.role]
        if not ways or not all(w in tracks for w in ways):
            # Suspended lines use disused and under-construction infrastructure.
            continue
        stations = [(m.ref,m.role) for m in rel.members if m.type=='n' and m.role and m.ref in stops]
        if not stations: continue
        routes.append((rel.id,dict(rel.tags),ways,stations))
    return tracks,stops,routes

def separate_parallel_tracks(tracks):
    # Two long pairs have centerlines closer than the body width of an
    # actual tram. Keep both alignments and the midpoint of the reservation,
    # moving each line outward by half of the missing clearance. These are
    # parallel runs on Beogradska and Bulevar oslobođenja, clear of switches.
    for a,b in [(38909990,391677810),(97973023,104862656)]:
        if a not in tracks or b not in tracks: continue
        # Always reference the original opposite polyline.
        originals={k:LineString(tracks[k][0]) for k in (a,b)}
        for i,j in [(a,b),(b,a)]:
            line,other=originals[i],originals[j]
            pos,tags=tracks[i]
            marks=[0.]
            for u,v in zip(pos,pos[1:]): marks.append(marks[-1]+math.dist(u,v))
            for k in range(0,int(line.length),5):
                if other.distance(line.interpolate(k))>3.37:continue
                if min(abs(s-k) for s in marks)>1.91:marks.append(float(k))
            def shift(t):
                p=line.interpolate(t)
                q=other.interpolate(other.project(p))
                d=max(.1,p.distance(q))
                r=min(.86,max(0,(3.04-d)/2))/d
                return r*(p.x-q.x),r*(p.y-q.y)
            path=[pos[0]]
            for d in sorted(marks)[1:-1]:
                p=line.interpolate(d)
                offsets=[shift(max(0,d+u)) for u in (-4,-2,0,2,4)]
                taper=min(1,d/12,(line.length-d)/12)
                dx,dz=(sum(vals)*taper/5 for vals in zip(*offsets))
                path.append([p.x+dx,p.y+dz])
            path.append(pos[-1])
            tracks[i]=(path,tags)

def junctions(tracks):
    adj=defaultdict(list)
    for uid,(p,t) in tracks.items():
        cost=LineString(p).length
        adj[tuple(p[0])].append((uid,tuple(p[-1]),cost))
        if t.get('oneway')!='yes':adj[tuple(p[-1])].append((-uid,tuple(p[0]),cost))
    return adj

def route_points(tracks,ways):
    p=[]
    for w in ways:
        line=tracks[abs(w)][0][::1 if w>0 else -1]
        if p and p[-1]!=line[0]:
            raise ValueError((w,p[-1],line[0]))
        p.extend(line[int(bool(p)):])
    return p

def link(adj,start,goal):
    """Find one-way turning loops between inbound and outbound route relations."""
    q=[(0.,tuple(start),[])]
    seen=set()
    while q:
        d,pt,way=heapq.heappop(q)
        if pt==tuple(goal):return way
        if pt in seen:continue
        seen.add(pt)
        if d>800:break
        for w,end,cost in adj[pt]:
            heapq.heappush(q,(d+cost,end,way+[w]))
    raise ValueError(('Missing terminal turn',start,goal))

def normalize(tracks,ways):
    p=[]
    for w in ways:
        if p and tracks[abs(p[-1])][0][-1 if p[-1]>0 else 0]!=tracks[w][0][0]:
            if tracks[w][1].get('oneway')=='yes':raise ValueError('discontinuous one-way')
            w=-w
        p.append(w)
    return p

def main():
    tracks,stops,routes=parse()
    separate_parallel_tracks(tracks)
    adj=junctions(tracks)
    links={uid:i+1 for i,uid in enumerate(tracks)}
    route_list=[]
    platforms={}
    active=set()
    for uid,tags,ways,stations in routes:
        signed=normalize(tracks,ways)
        path=route_points(tracks,signed)
        active.update(ways)
        route=LineString(path)
        ref=tags['ref']
        direction=tags['to'].replace('Kaлемегдан','Калемегдан')
        counterpart=next(u for u,t,*rest in routes if t['ref']==ref and u!=uid)
        nxt=next(w for u,t,w,s in routes if u==counterpart)
        turn=link(adj,path[-1],tracks[nxt[0]][0][0])
        active.update(abs(i) for i in turn)
        ids=[links[abs(i)]*(1 if i>0 else -1) for i in signed+turn]
        # Associate stop_positions and stop platforms with the same halt. The
        # tram dwells nose-forward from the platform centre, door-side right.
        ordered=[]
        for k,role in stations:
            x,z,t=stops[k]
            p=Point(x,z)
            if p.distance(route)>25:continue
            d=route.project(p)
            name=t.get('name:sr-Latn') or t.get('name') or 'GSP'
            score=1 if role=='stop' else 2
            ordered.append((d,name,score,k))
            if score==2:
                if k not in platforms: platforms[k]=[round(100*x),round(100*z),name,t.get('ref',''),[]]
                if ref not in platforms[k][4]: platforms[k][4].append(ref)
        halt=[]
        for d,n,score,k in sorted(ordered):
            if halt and d-halt[-1][0]<76:
                if score>halt[-1][2]:halt[-1]=(d,n,score,k)
            else: halt.append((d,n,score,k))
        marks=[]
        for d,n,score,k in halt:
            pt=route.interpolate(d)
            marks.append([round(100*pt.x),round(100*pt.y),n])
        route_list.append([uid,ref,direction,ids,marks,counterpart])
        print('line',ref,direction,uid,round(route.length),'m',len(marks),'halts','turn',turn)
    polylines=[]
    for uid,(line,t) in tracks.items():
        flags=int('bridge' in t)|(2 if uid in active else 0)|(4 if t.get('service') else 0)
        polylines.append([uid,flags,[round(100*v) for p in line for v in p]])
    data=[polylines,route_list,list(platforms.values())]
    add_reservation(data)
    raw=json.dumps(data,ensure_ascii=False,separators=(',',':')).encode('utf8')
    encoded=gzip.compress(raw,mtime=0)
    (out/'network.bg').write_bytes(encoded)
    print(len(polylines),'tramways,',len(active),'with full routes,',len(platforms),'platforms,',len(encoded),'bytes')

if __name__=='__main__':
    main()
