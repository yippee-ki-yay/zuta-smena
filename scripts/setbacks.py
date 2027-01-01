"""Cut the houses of public/map/b back to the strips of scripts/setbacks.mjs."""
import gzip, json, math, sys
from pathlib import Path
import shapely as sh
from shapely import LineString, Polygon, STRtree

ROOT = Path(__file__).resolve().parents[1]
TILE = 512
# An overlap thinner than this is a matter of drawing, not of driving.
TOUCH = .2
# Clear height of a passage below a house, in decimetres.
ARCH = 42

job = json.loads((ROOT/'.cache/setbacks.json').read_text())
keep = set(job['keep'])
strips = [LineString([s[:2], s[2:4]]).buffer(s[4], quad_segs=3) for s in job['strips']]
strips.extend(LineString([s[:2], s[2:4]]).buffer(s[4], cap_style='flat') for s in job.get('corners', []))
# Half a car and its mirrors, with a little air at the corner.
strips.extend(LineString(t).buffer(1.2, cap_style='flat') for t in job.get('turns', []))
tree = STRtree(strips)

def rings(s): return s if isinstance(s[0], list) else [s]
def pts(r, x, z): return [(a*.1+x, b*.1+z) for a, b in zip(r[::2], r[1::2])]
def turn(c): return sum(a[0]*b[1]-b[0]*a[1] for a, b in zip(c, c[1:]+c[:1]))
def parts(g): return [p for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon' and not p.is_empty]

def ring(coords, old):
    """In tile units, wound like the outline before and starting at its corner."""
    c = [tuple(p) for p in coords][:-1]
    if (turn(c) > 0) != (turn(old) > 0): c.reverse()
    for p in old:
        near = min(range(len(c)), key=lambda i: math.dist(c[i], p))
        if math.dist(c[near], p) < .06: c = c[near:]+c[:near]; break
    return c
def shape(poly, olds, ox, oz):
    out = [ring(poly.exterior.coords, olds[0])]+[ring(h.coords, olds[0][::-1]) for h in poly.interiors]
    flat = []
    for c in out:
        r = []
        for x, z in c:
            q = [round((x-ox)*10), round((z-oz)*10)]
            if r[-2:] != q: r += q
        if len(r) >= 6: flat.append(r)
    return flat[0] if len(flat) == 1 else flat
def move(items, old, new):
    """Doors and shops stay where they were, or go to the front set back."""
    kept = []
    for e, at, *rest in items:
        a, b = old[e], old[(e+1) % len(old)]
        x, z = a[0]+(b[0]-a[0])*at/1000, a[1]+(b[1]-a[1])*at/1000
        best = None
        for i, p in enumerate(new):
            q = new[(i+1) % len(new)]
            l = math.dist(p, q)
            if l < 1.2: continue
            t = max(0, min(1, ((x-p[0])*(q[0]-p[0])+(z-p[1])*(q[1]-p[1]))/l/l))
            cos = ((b[0]-a[0])*(q[0]-p[0])+(b[1]-a[1])*(q[1]-p[1]))/l/(math.dist(a, b) or 1)
            if cos < .5: continue
            d = math.hypot(p[0]+(q[0]-p[0])*t-x, p[1]+(q[1]-p[1])*t-z)+(1-cos)
            if best is None or d < best[0]: best = d, i, t
        if best and best[0] < 7: kept.append([best[1], round(max(.02, min(.98, best[2]))*1000), *rest])
    return kept

cut = arches = lost = written = 0
doors, plates = [0, 0, 0], 0
log = []
for path in sorted((ROOT/'public/map/b').glob('*.bg')):
    ox, oz = (int(v)*TILE for v in path.stem.split('_'))
    houses, out, changed = json.loads(gzip.decompress(path.read_bytes())), [], False
    for b in houses:
        out.append(b)
        base = (b[9] if len(b) > 9 else 0) or 0
        if b[0] in keep or b[4] & 8 or base >= 16 or b[4] & 4 and b[2]*.1-.48 > 1.6: continue
        olds = [pts(r, ox, oz) for r in rings(b[5]) if len(r) >= 6]
        if not olds: continue
        house = Polygon(olds[0], olds[1:]).buffer(0)
        hit = [strips[i] for i in tree.query(house, predicate='intersects')]
        if not hit: continue
        strip = sh.union_all(hit)
        if not house.intersects(strip.buffer(-TOUCH)): continue
        rest = house.difference(strip.buffer(.1))
        # No splinters, and no walls thinner than a room.
        rest = rest.buffer(-.7, join_style='mitre').buffer(.7, join_style='mitre').intersection(house).simplify(.12)
        big = sorted((p for p in parts(rest) if p.area > 12), key=lambda p: -p.area)
        out.pop(); changed = True; cut += 1
        if not big: lost += 1; log.append(('gone', b[0], round(house.area))); continue
        for k, p in enumerate(big):
            q = list(b)
            if k: q[0] = -b[0]*10-k
            q[5] = shape(p, olds, ox, oz)
            new = pts(rings(q[5])[0], ox, oz)
            for field in (7, 10):
                if len(q) > field and q[field]:
                    # Each door belongs to the part it is closest to.
                    mine = [t for t in q[field] if min(range(len(big)), key=lambda i: big[i].distance(sh.Point(*[olds[0][t[0]][n]+(olds[0][(t[0]+1) % len(olds[0])][n]-olds[0][t[0]][n])*t[1]/1000 for n in (0, 1)]))) == k]
                    q[field] = move(mine, olds[0], new) or (0 if field == 7 else [])
            out.append(q)
        # The street runs below the house: the storeys above it stay.
        if len(big) > 1 and big[1].area > 40 and b[2] > ARCH+25:
            over = max(parts(house.difference(sh.union_all(big))), key=lambda p: p.area).simplify(.12)
            out.append([-b[0]*10, max(1, b[1]-1), b[2], b[3], b[4], shape(over, olds, ox, oz), '', 0, b[8] if len(b) > 8 else '', ARCH, []])
            arches += 1
        log.append((round(house.area-sum(p.area for p in big), 1), b[0], path.stem, len(big)))
    for q in out:
        for t in (q[10] if len(q) > 10 else None) or []: doors[t[2]] += 1; plates += bool(t[3])
    if changed:
        written += 1
        if '--dry' not in sys.argv:
            path.write_bytes(gzip.compress(json.dumps(out, separators=(',', ':'), ensure_ascii=False).encode(), compresslevel=9, mtime=0))
stats = ROOT/'public/map/buildings.json'
old = stats.read_text()
new = json.loads(old)
new['in_zone'] = json.loads((stats.parent/'coverage.json').read_text())['buildings']
new |= dict(inferred_entries=doors[0], address_nodes=doors[1], entrance_nodes=doors[2], numbered_entries=plates, buildings=new['buildings']-lost)
if new != json.loads(old) and '--dry' not in sys.argv: stats.write_text(json.dumps(new, separators=(',', ':')))
print(cut, 'houses set back,', arches, 'of them over a passage,', lost, 'gone,', written, 'tiles')
if '--log' in sys.argv:
    for row in sorted(log, key=lambda r: -(r[0] if r[0] != 'gone' else 1e9))[:60]: print(*row)
