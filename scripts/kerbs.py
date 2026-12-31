"""Cut the surface tiles to the tapers that scripts/kerbs.mjs has drawn.

Works in world metres on the 32 m squares of public/map/s. Only the kerb close
to a taper is drawn again. The rest of each tile keeps its bytes.
"""
import gzip, json, sys, time
from collections import defaultdict
from pathlib import Path
import shapely as sh
from shapely import LineString, Polygon, STRtree, box

ROOT = Path(__file__).resolve().parents[1]
MAP = ROOT / 'public/map'
TILE, CELL = 512, 32
ROUND = 1.55
start = time.time()

def read(path): return json.loads(gzip.decompress(path.read_bytes()))
def pts(line, x=0, z=0): return [(a/10+x, b/10+z) for a, b in zip(line[::2], line[1::2])]
def rings(s): return s if isinstance(s[0], list) else [s]
def solid(points):
    p = Polygon(points)
    return p if p.is_valid else sh.make_valid(p).buffer(0)
def parts(g, kind):
    if g.is_empty: return
    if g.geom_type == kind: yield g
    elif hasattr(g, 'geoms'):
        for p in g.geoms: yield from parts(p, kind)
def flat(coords, ox, oz): return [n for x, z in coords for n in (round((x-ox)*10), round((z-oz)*10))]
def brief(p, ox, oz):
    a = [flat(list(r.coords)[:-1], ox, oz) for r in (p.exterior, *p.interiors)]
    a = [r for r in a if len(r) >= 6]
    return a[0] if len(a) == 1 else a

source = Path(sys.argv[sys.argv.index('--sites') + 1]) if '--sites' in sys.argv else ROOT/'.cache/kerbs.json'
sites = json.loads(source.read_text())
raw = read(MAP/'roads.bg')[1]
ids, ways = [], []
for i, kind, bits, lanes, width, fw, limit, n, coords, deck, turns in raw:
    ids.append(i)
    ways.append(LineString(pts(coords)).buffer(width*.05, cap_style='flat', join_style='round', quad_segs=6))
index = STRtree(ways)

tiles = {}
def tile(key):
    if key not in tiles:
        path = MAP/f's/{key[0]}_{key[1]}.bg'
        tiles[key] = read(path) if path.exists() else None
    return tiles[key]
def asphalt(i, j):
    """The carriageway in one square of the map."""
    t = tile((i//16, j//16))
    if t is None: return None
    square = box(i*CELL, j*CELL, (i+1)*CELL, (j+1)*CELL)
    for row in t[0]:
        if row[0] == (j%16)*16+i%16:
            ox, oz = i//16*TILE, j//16*TILE
            land = [Polygon(pts(r[0], ox, oz), [pts(h, ox, oz) for h in r[1:]]).buffer(0) for r in map(rings, row[1:])]
            return square.difference(sh.union_all(land)) if land else square
    return Polygon()

# The union of all tapers of a junction is cut in one piece.
shapes = []
houses = {}
def built(area):
    """Houses near a taper, which keep their footway."""
    found = []
    x0, z0, x1, z1 = area.bounds
    for tx in range(int(x0//TILE), int(x1//TILE)+1):
        for tz in range(int(z0//TILE), int(z1//TILE)+1):
            if (tx, tz) not in houses:
                path = MAP/f'b/{tx}_{tz}.bg'
                g = [solid(pts(rings(b[5])[0], tx*TILE, tz*TILE)) for b in (read(path) if path.exists() else []) if len(rings(b[5])[0]) >= 6]
                houses[tx, tz] = (g, STRtree(g))
            g, tree = houses[tx, tz]
            found += [g[k] for k in tree.query(area, predicate='intersects')]
    return found
for s in sites:
    fill = solid(s['fill']) if s['fill'] else Polygon()
    cut = solid(s['cut']) if s['cut'] else Polygon()
    if not cut.is_empty:
        others = [ways[k] for k in index.query(cut, predicate='intersects') if ids[k] not in (s['road'], s['with'])]
        cut = cut.difference(sh.union_all(others))
    shapes.append((fill, cut))
zones = [sh.union_all([f, c]).buffer(2.2) for f, c in shapes]
merged = list(parts(sh.union_all(zones), 'Polygon'))
near = STRtree(zones)

cells, curbs = {}, defaultdict(list)
windows = []
added = removed = 0
for win in merged:
    mine = near.query(win, predicate='intersects')
    x0, z0, x1, z1 = win.buffer(8).bounds
    old = []
    for i in range(int(x0//CELL), int(x1//CELL)+1):
        for j in range(int(z0//CELL), int(z1//CELL)+1):
            g = cells[i, j] if (i, j) in cells else asphalt(i, j)
            if g is not None and not g.is_empty: old.append(g)
    old = sh.union_all(old, grid_size=.01).buffer(.03).buffer(-.03)
    rails = []
    for tx in range(int(x0//TILE), int(x1//TILE)+1):
        for tz in range(int(z0//TILE), int(z1//TILE)+1):
            for kind, w, line in (tile((tx, tz)) or [0]*4)[3] or []:
                if kind == 4: rails.append(LineString(pts(line, tx*TILE, tz*TILE)).buffer(1.48))
    cut = sh.union_all([shapes[k][1] for k in mine]).difference(sh.union_all(rails))
    fill = sh.union_all([shapes[k][0] for k in mine])
    pad = win.buffer(8)
    road = old.intersection(pad).difference(cut).union(fill)
    road = road.buffer(ROUND, quad_segs=3).buffer(-ROUND, quad_segs=3)
    # No crumbs of kerb narrower than a foot.
    road = road.buffer(-.2).buffer(.2, join_style='mitre').simplify(.05)
    # Footways thinner than the paint of a line are asphalt.
    fresh = road.intersection(win)
    before = old.intersection(win)
    added += fresh.difference(before).area; removed += before.difference(fresh).area
    whole = old.difference(win).union(fresh, grid_size=.01)
    line = road.boundary.intersection(win)
    windows.append((win, line))
    grown = fresh.difference(before)
    wall = sum(grown.intersection(b).area for b in built(grown)) if not grown.is_empty else 0
    if wall > .2: print('  asphalt inside a house', round(wall, 1), 'm2 at', *[round(v) for v in win.centroid.coords[0]], sorted({sites[k]['road'] for k in mine}))
    x0, z0, x1, z1 = win.bounds
    for i in range(int(x0//CELL), int(x1//CELL)+1):
        for j in range(int(z0//CELL), int(z1//CELL)+1):
            square = box(i*CELL, j*CELL, (i+1)*CELL, (j+1)*CELL)
            if tile((i//16, j//16)) is not None and square.intersects(win):
                cells[i, j] = sh.union_all(list(parts(whole.intersection(square), 'Polygon')))
print(len(merged), 'windows,', len(cells), 'squares, asphalt added', round(added), 'm2, removed', round(removed), 'm2,', round(time.time()-start, 1), 's', flush=True)

changed = defaultdict(list)
for (i, j), g in cells.items(): changed[i//16, j//16].append((i, j, g))
wins = STRtree([w for w, _ in windows])
total = 0
for key, squares in sorted(changed.items()):
    data = tile(key)
    ox, oz = key[0]*TILE, key[1]*TILE
    bounds = box(ox, oz, ox+TILE, oz+TILE)
    cover = {row[0]: row for row in data[0]}
    for i, j, g in squares:
        idx, square = (j%16)*16+i%16, box(i*CELL, j*CELL, (i+1)*CELL, (j+1)*CELL)
        land = square.difference(g, grid_size=.05)
        if land.area > 1023.99: cover.pop(idx, None); continue
        cover[idx] = [idx, *[brief(p, ox, oz) for p in parts(land, 'Polygon') if p.area > .12]]
    hit = [windows[k] for k in wins.query(bounds, predicate='intersects')]
    area = sh.union_all([w for w, _ in hit])
    edges = []
    for e in data[1]:
        line = LineString(pts(e, ox, oz))
        if not line.intersects(area): edges.append(e); continue
        for p in parts(line.difference(area), 'LineString'): curbs[key].append(p)
    for _, line in hit:
        for p in parts(line.intersection(bounds), 'LineString'): curbs[key].append(p)
    loose = sh.set_precision(sh.union_all([sh.set_precision(p, .1) for p in curbs[key]]), .1)
    for p in parts(sh.line_merge(loose) if loose.geom_type != 'LineString' else loose, 'LineString'):
        if p.length > .06: edges.append(flat(p.coords, ox, oz))
    data[0], data[1] = [cover[k] for k in sorted(cover)], edges
    if '--dry' in sys.argv: continue
    path = MAP/f's/{key[0]}_{key[1]}.bg'
    body = json.dumps(data, separators=(',', ':'), ensure_ascii=False, allow_nan=False).encode()
    path.write_bytes(gzip.compress(body, compresslevel=9, mtime=0)); total += 1
print(total, 'tiles written,', round(time.time()-start, 1), 's')
