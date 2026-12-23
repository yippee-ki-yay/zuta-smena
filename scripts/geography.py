"""Offline geospatial compiler shared by road, terrain and building passes."""
from extract import *
from pathlib import Path
import os, struct, gzip, re, math
import numpy as np
from shapely import Polygon, LineString, Point, box, STRtree, make_valid, get_parts
import shapely as sh
from collections import defaultdict
import random
PUBLIC = Path('public/map')
PUBLIC.mkdir(parents=True,exist_ok=True)
TILE = 512
DXT,DZT=(X1-X0)//TILE,(Z1-Z0)//TILE
RECT=box(X0,Z0,X1,Z1)
WATER = 71.3
def save(data,file,zip=True):
    b=json.dumps(data,separators=(',',':'),ensure_ascii=False,allow_nan=False).encode()
    Path(file).write_bytes(gzip.compress(b,compresslevel=6,mtime=0) if zip else b)
def load(file):
    return json.loads(gzip.decompress(Path(file).read_bytes()))
def source(name):
    with open(CACHE/(name+'.ndjson')) as f:yield from map(json.loads,f)
def num(s,default=0):
    if s==None:return default
    m=re.search(r'-?\d+[\.,]?\d*',str(s))
    return float(m[0].replace(',','.')) if m else default
def inside(x,z,extra=0):return X0-extra<=x<X1+extra and Z0-extra<=z<Z1+extra
def tile(p):return math.floor(p[0]/TILE),math.floor(p[1]/TILE)
def cell(tx,tz,border=0):
    return box(tx*TILE-border,tz*TILE-border,(tx+1)*TILE+border,(tz+1)*TILE+border)
def pieces(geom):
    if geom.is_empty:return
    if geom.geom_type=='Polygon':
        if geom.area>0.015: yield geom
    elif hasattr(geom,'geoms'):
        for child in geom.geoms:yield from pieces(child)
def polygons(p,holes=[]):
    if len(p)<3:return
    g=Polygon(p,holes)
    if g.is_valid:yield g
    else:yield from pieces(g.buffer(0))
def flat(p,ox=0,oz=0,u=10):
    return [i for x,z in p for i in (round((x-ox)*u),round((z-oz)*u))]
def ring(r,ox,oz):return flat(list(r.coords)[:-1],ox,oz)
def polygon(p,ox,oz):return [ring(p.exterior,ox,oz)]+[ring(r,ox,oz) for r in p.interiors]
def brief(p,ox,oz):
    a=polygon(p,ox,oz)
    return a[0] if len(a)==1 else a
def transliterate(t):
    return t.translate(str.maketrans(dict(zip('АБВГДЂЕЖЗИЈКЛЉМНЊОПРСТЋУФХЦЧЏШабвгдђежзијклљмнњопрстћуфхцчџш','A B V G D Đ E Ž Z I J K L Lj M N Nj O P R S T Ć U F H C Č Dž Š a b v g d đ e ž z i j k l lj m n nj o p r s t ć u f h c č dž š'.split()))))
def name(t):return t.get('name:sr-Latn') or transliterate(t.get('name',''))
def waterPoly(t):return t.get('natural') in ('water','bay') or t.get('waterway')=='riverbank' or t.get('landuse') in ('basin','reservoir')
def plant(t):
    if t.get('natural') in ('wood','scrub') or t.get('landuse')=='forest':return 3
    if t.get('leisure') in ('park','garden','dog_park','nature_reserve') or t.get('landuse') in ('recreation_ground','village_green','cemetery','orchard'):return 2
    if t.get('natural') in ('grassland','heath','wetland','fell') or t.get('landuse') in ('grass','greenfield','farmland','meadow','allotments','plant_nursery') or t.get('leisure') in ('pitch','golf_course'):return 1
    return 0
def breakLine(p,step):
    ps=[p[0]]
    for (x,z),(u,v) in zip(p,p[1:]):
        n=max(1,math.ceil(math.hypot(x-u,z-v)/step))
        ps.extend([[round(x+(u-x)*j/n,2),round(z+(v-z)*j/n,2)] for j in range(1,n+1)])
    return ps

