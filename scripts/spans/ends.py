"""Take the lanes that scripts/spans/ends.mjs has drawn out of the pavement.

Only squares and kerbs that touch them are drawn again. The rest of each tile
keeps its bytes.
"""
import gzip, json, sys
from pathlib import Path
import shapely as sh
from shapely import LineString, Polygon, STRtree, box

ROOT = Path(__file__).resolve().parents[2]
TILE, CELL = 512, 32
def pts(line, x, z): return [(a/10+x, b/10+z) for a, b in zip(line[::2], line[1::2])]
def rings(s): return s if isinstance(s[0], list) else [s]
def parts(g, kind):
    if g.is_empty: return
    if g.geom_type == kind: yield g
    elif hasattr(g, 'geoms'):
        for p in g.geoms: yield from parts(p, kind)
def flat(coords, ox, oz):
    out = []
    for x, z in coords:
        p = [round((x-ox)*10), round((z-oz)*10)]
        if out[-2:] != p: out += p
    return out
def brief(p, ox, oz):
    a = [flat(list(r.coords)[:-1], ox, oz) for r in (p.exterior, *p.interiors)]
    a = [r for r in a if len(r) >= 6]
    return a[0] if len(a) == 1 else a

lanes, mute = [], []
for s in json.loads((ROOT/'.cache/ends.json').read_text()):
    # Strip by strip, as a sharp bend may fold the outline over itself.
    quads = [Polygon([a, b, c, d]).convex_hull for a, b, c, d in zip(s['left'], s['left'][1:], s['right'][1:], s['right'])]
    lane = sh.union_all([q for q in quads if q.area > 1e-6]).simplify(.02)
    lanes.append(lane.buffer(.06, join_style='mitre'))
    # Kerbs right along the edge too, where the deck draws its own.
    mute.append(lane.buffer(.3, join_style='mitre'))
index = STRtree(lanes)
written = cut = gone = 0
for path in sorted((ROOT/'public/map/s').glob('*.bg')):
    ox, oz = (int(v)*TILE for v in path.stem.split('_'))
    hit = index.query(box(ox-1, oz-1, ox+TILE+1, oz+TILE+1), predicate='intersects')
    if not len(hit): continue
    data = json.loads(gzip.decompress(path.read_bytes()))
    lane, quiet = sh.union_all([lanes[i] for i in hit]), sh.union_all([mute[i] for i in hit])
    changed = False
    cover = {row[0]: row for row in data[0]}
    for idx in range(256):
        x, z = ox+idx % 16*CELL, oz+idx//16*CELL
        square = box(x, z, x+CELL, z+CELL)
        if not square.intersects(lane): continue
        row = cover.get(idx)
        land = sh.union_all([Polygon(q[0], q[1:]).buffer(0) for q in ([pts(r, ox, oz) for r in rings(s)] for s in row[1:])]) if row and len(row) > 1 else Polygon() if row else square
        lost = land.intersection(lane)
        # The tiles are kept in steps of 10 cm, which leaves threads along the edge.
        if lost.buffer(-.08).area < .02: continue
        rest = land.difference(lane)
        # No slivers of pavement between two decks or beside a street.
        near = lane.buffer(1.2)
        slim = rest.difference(rest.buffer(-.18).buffer(.2, join_style='mitre')).intersection(near)
        rest = rest.difference(slim)
        cover[idx] = [idx, *[brief(p, ox, oz) for p in parts(rest, 'Polygon') if p.area > .12]]
        cut += lost.area; changed = True
    edges = []
    for e in data[1]:
        line = LineString(pts(e, ox, oz))
        if not line.intersects(quiet) or line.intersection(quiet).length < .15: edges.append(e); continue
        gone += line.intersection(quiet).length; changed = True
        edges += [flat(p.coords, ox, oz) for p in parts(line.difference(quiet), 'LineString') if p.length > .25]
    if not changed: continue
    written += 1
    data[0], data[1] = [cover[k] for k in sorted(cover)], [e for e in edges if len(e) >= 4]
    if '--dry' in sys.argv: continue
    body = json.dumps(data, separators=(',', ':'), ensure_ascii=False, allow_nan=False).encode()
    path.write_bytes(gzip.compress(body, compresslevel=9, mtime=0))
print(written, 'tiles,', round(cut), 'm2 of pavement below lanes and', round(gone), 'm of kerb taken out')
