"""Shared by the passes that fill in the gray map around the taxi zone.

SOURCE is a folder with parquet files of the map's box. building.parquet and
place.parquet come from Overture Maps, nodes.parquet holds the tagged points
of OpenStreetMap. See README.md. Needs pyarrow.
"""
import gzip, json, math
from pathlib import Path
import numpy as np
import shapely as sh
from shapely import LineString, Point, Polygon, STRtree

ROOT = Path(__file__).resolve().parents[2]
MAP, TILE = ROOT/'public/map', 512
area = json.loads((ROOT/'src/area.json').read_text())
W = area['whole']; ZONE = Polygon(area['ring']); sh.prepare(ZONE)

def load(p): return json.loads(gzip.decompress(Path(p).read_bytes()))
def save(data, p):
    text = json.dumps(data, separators=(',', ':'), ensure_ascii=False, allow_nan=False)
    if Path(p).exists() and gzip.decompress(Path(p).read_bytes()).decode() == text: return False
    Path(p).write_bytes(gzip.compress(text.encode(), compresslevel=9, mtime=0)); return True
def project(lon, lat): return (lon-20.46)*79100, (44.81-lat)*111130
def gray(x, z, pad=0): return W['west'] < x < W['east'] and W['north'] < z < W['south'] and not (ZONE.contains(Point(x, z)) if not pad else ZONE.dwithin(Point(x, z), pad))
def rings(s): return s if isinstance(s[0], list) else [s]
def pts(r, ox=0, oz=0): return [(ox+r[i]/10, oz+r[i+1]/10) for i in range(0, len(r), 2)]
def tiles(kind):
    for p in sorted((MAP/kind).glob('*.bg')):
        tx, tz = map(int, p.stem.split('_')); yield p, tx, tz
def in_gray(tx, tz): return not ZONE.contains(sh.box(tx*TILE, tz*TILE, tx*TILE+TILE, tz*TILE+TILE))

class Streets:
    """Carriageways of the map with their true width, bridges and tunnels left out on request."""
    def __init__(self, ground=False):
        self.names, ways, _ = load(MAP/'roads.bg'); self.ways, self.lines = [], []
        for w in ways:
            if ground and w[2] & 4: continue
            self.ways.append(w); self.lines.append(LineString(pts(w[8])))
        self.tree = STRtree(self.lines)
    def bands(self, extra):
        return [l.buffer(w[4]/20+extra(w)) for w, l in zip(self.ways, self.lines)]

def houses():
    out = []
    for p, tx, tz in tiles('b'):
        for b in load(p):
            r = [pts(q, tx*TILE, tz*TILE) for q in rings(b[5]) if len(q) >= 6]
            if r: out.append((b, Polygon(r[0], r[1:]).buffer(0)))
    return out
