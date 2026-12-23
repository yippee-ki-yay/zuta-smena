"""Attach public entrances and infer plausible address frontages where only a number is mapped.

Coordinates are local metres. Each result is [outer edge, fraction * 1000,
evidence, number]. Evidence 2 = near a mapped doorway, 1 = address node
on that wall, 0 = estimated from the street. The plate always uses OSM.
"""
from math import ceil, hypot
from collections import defaultdict
from scipy.spatial import cKDTree
import numpy as np
import shapely as sh
from shapely.geometry import Point
from geography import source,inside,name,transliterate,num,CACHE

skip={'garage','garages','shed','greenhouse','houseboat','hut','service','roof','barn','hangar','ruins','auxiliary','kiosk'}

def number(s):
    return str(s or '').strip()[:9]

def frontages():
    marks=[]
    streets=[]
    for _,p,t in source('ways'):
        road=t.get('highway')
        if not road or road in ('steps','motorway','track','path','motorway_link','construction','platform','cycleway'):continue
        if t.get('tunnel')=='yes' or t.get('bridge')=='yes':continue
        text=name(t).lower()
        if not text and road in ('footway','service'):continue
        for (x,y),(u,v) in zip(p,p[1:]):
            if not inside(x,y,170):continue
            parts=max(1,ceil(hypot(u-x,v-y)/9.5))
            if parts>500:continue
            for i in range(parts):
                marks.append((x+(u-x)*(i+.5)/parts,y+(v-y)*(i+.5)/parts))
                streets.append(text)
    return np.array(marks),streets

def entries(geoms,tree,centres,tags,stats):
    records=defaultdict(list)
    candidates=defaultdict(list)
    used={}
    eligible=[k for k,t in enumerate(tags) if t['building'] not in skip and
              num(t.get('min_height'))<1 and num(t.get('building:min_level'))<1]
    permitted=set(eligible)
    if not (CACHE/'entrances.ndjson').exists():
        raise FileNotFoundError('Run scripts/entrance-nodes.py before building addresses')
    # First associate actual tagged nodes to their containing or nearest
    # footprint. A main entrance can sit on a shared vertex or step.
    for _,x,z,kind,plate,street in source('entrances'):
        if not inside(x,z):continue
        pt=Point(x,z)
        nearby=tree.query(pt,predicate='dwithin',distance=1.67 if kind else .82)
        scored=[]
        for j in nearby:
            if j not in permitted:continue
            t=tags[j]
            current=t.get('addr:housenumber')
            gap=geoms[j].exterior.distance(pt)
            score=gap if kind else geoms[j].distance(pt)*4
            if kind and gap>1.68:continue
            if plate and current:score+=0 if plate==current else 5
            if t.get('addr:street')==street:score-=.15
            if geoms[j].contains(pt):score-=.13
            scored.append((score,int(j),gap))
        if not scored:continue
        _,j,gap=min(scored)
        if plate and j not in used:used[j]=(number(plate),street)
        if kind or gap<=.75:
            candidates[j].append((2 if kind else 1,x,z,number(plate)))
    jobs=[j for j in eligible if j in used or j in candidates or tags[j].get('addr:housenumber')]
    print('Matching entrance frontages',len(jobs),'buildings,',len(candidates),'with edge candidates',flush=True)
    samples,streets=frontages()
    tree_road=cKDTree(samples)
    by_street=defaultdict(list)
    for i,key in enumerate(streets):
        if key:by_street[key].append(i)
    by_street={n:np.array(rows) for n,rows in by_street.items()}
    index={n:cKDTree(samples[group]) for n,group in by_street.items() if len(group)>7}
    coords=np.array(centres)
    default_dist,default_idx=tree_road.query(coords)
    estimates=[]
    for j in jobs:
        tag=tags[j]
        no,street=used.get(j,('',''))
        no=number(tag.get('addr:housenumber')) or no
        street=transliterate(tag.get('addr:street') or street).lower()
        x,z=coords[j]
        best=default_idx[j]
        if street in by_street:
            rows=by_street[street]
            if street in index:distance,i=index[street].query(coords[j])
            else:
                d=np.linalg.norm(samples[rows]-coords[j],axis=1)
                i=np.argmin(d)
                distance=d[i]
            if distance<max(112,default_dist[j]+48):best=rows[i]
        sx,sz=samples[best]
        outline=list(geoms[j].exterior.coords)
        edges=[]
        for k,((x1,z1),(x2,z2)) in enumerate(zip(outline,outline[1:])):
            u,v=x2-x1,z2-z1
            length=hypot(u,v)
            if length<1.57:continue
            edges.append((k,x1,z1,u/length,v/length,length))
        if not edges:continue
        nodes=sorted(candidates.get(j,[]),reverse=True)
        if not nodes and no:nodes=[(0,sx,sz,no)]
        elif no and not any(p[3] for p in nodes):
            nodes[0]=(*nodes[0][:3],no)
        seen=set()
        for kind,qx,qz,label in nodes:
            if label and label in seen and not kind:continue
            options=[]
            for k,a,b,u,v,l in edges:
                along=(qx-a)*u+(qz-b)*v
                facing=(qx-a)*v-(qz-b)*u
                guard=min(l/2,.94)
                offset=max(guard,min(l-guard,along))
                if not kind:
                    if facing<.12:continue
                    offset=l*.28+offset*.44
                px=a+offset*u
                pz=b+offset*v
                score=hypot(qx-px,qz-pz)
                if kind:
                    if score>(2.15 if kind==2 else 1.31):continue
                else:
                    if score>99:continue
                    score+=max(0,4-l)*2+4*(1-facing/max(.01,score))
                options.append((score,k,round(1000*offset/l),px+v*.64,pz-u*.64))
            if not options:continue
            options.sort()
            seen.add(label)
            estimates.append((j,kind,label,options[:3]))
    # Bulk check the outward normals against the original spatial index.
    # This suppresses entrances on a party wall shared by two footprints.
    tests=np.array([p[-2:] for _,_,_,options in estimates for p in options])
    blocked=np.zeros(len(tests),bool)
    if len(tests):blocked[tree.query(sh.points(tests),predicate='within')[0]]=True
    advance=0
    positions=defaultdict(list)
    for j,kind,label,options in estimates:
        start=advance
        advance+=len(options)
        best=next((p for i,p in enumerate(options) if not blocked[start+i]),None)
        if best is None:continue
        score,k,f,x,z=best
        if any(hypot(x-u,z-v)<1.59 for u,v in positions[j]):continue
        if len(positions[j])>=15:continue
        if not kind and positions[j]:continue
        positions[j].append((x,z))
        records[j].append([k,f,kind,label])
        stats[('inferred_entries','address_nodes','entrance_nodes')[kind]]+=1
        if label:stats['numbered_entries']+=1
    return records
