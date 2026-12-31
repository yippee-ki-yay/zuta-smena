"""Build the boulevard to the airport into public/map.

   python scripts/airport/boulevard.py

OpenStreetMap maps the new road from the motorway link to Vojvođanska as
`highway=construction`, which the compilers leave out. boulevard.json holds
those ways as [x, z, ...] in decimetres (OSM, 31 December 2026, ODbL). The map
shows the road finished: two lanes each way with a green strip between them,
and a roundabout at both ends. The old road becomes the way to the airport.

Streets are only changed once, so a second run leaves every file alone. Kerbs
need no other pass, as scripts/kerbs.mjs works inside the taxi zone only. Run
scripts/gray/power.py afterwards, so that no pole stands in the new lanes, and
scripts/setbacks.mjs --box -12300,-1700,-8000,1500 for the houses.
"""
import json, math, sys
from collections import defaultdict
from pathlib import Path
import shapely as sh
from shapely import LineString, Point, Polygon, STRtree, box
sys.path.insert(0, str(Path(__file__).parent))
from strip import MAP, load, save

TILE, CELL, ROUND = 512, 32, 1.55
PRIMARY, TERTIARY, ONE, CIRCLE = 8, 4, 1, 8
NAME = 'Aerodrom Beograd'
WIDE = 67        # two lanes, as network.py draws a primary road
LIMIT = 50
new = {int(k): [(a, b) for a, b in zip(v[::2], v[1::2])] for k, v in json.loads(Path(__file__).with_name('boulevard.json').read_text()).items()}

# The old road between the terminals and Vojvođanska, all of it drawn from west
# to east. From here on it carries the traffic to the airport.
WESTBOUND = [677667298, 677667299, 931018644, 834546031, 931018647, 848301089, 848301088, 1073232603, 1281082727,
             1305388046, 1281082725, 1305388048, 1281082726, 1305388047, 667631479]
# Lanes that the roundabouts replace: the straight links past the circle at the
# motorway end, and the fork at Vojvođanska.
GONE = [835654625, 1339599049, 892836160, 848301090, 677920604, 677920602, 714421216, 680922098, 1524825285]
RING, FORK = 1489506033, 1545055104

def pairs(c): return list(zip(c[::2], c[1::2]))
def flat(p): return [v for q in p for v in q]
def line(p): return LineString([(x/10, z/10) for x, z in p])
def band(w): return line(pairs(w[8])).buffer(w[4]/20, cap_style='flat', join_style='round', quad_segs=6)

def streets(names, ways, signs):
    """Change the street list. Returns the ids of all changed ways, and what was there."""
    by = {w[0]: w for w in ways}; before = {}
    label = names.index(NAME)
    def points(i): return pairs(by[i][8])
    def draw(i, p, **k):
        if i in by: before[i] = [*by[i]]
        else: by[i] = [i, 0, 0, 2, WIDE, 2, LIMIT, 0, [], None, '']; ways.append(by[i]); before[i] = None
        w = by[i]
        for key, v in k.items(): w[dict(idx=1, bits=2, lanes=3, width=4, forward=5, speed=6, name=7, turns=10)[key]] = v
        w[8] = flat(p)
    lane = dict(idx=PRIMARY, bits=ONE, lanes=2, width=WIDE, forward=2, speed=LIMIT, name=label, turns='')
    two = dict(idx=TERTIARY, bits=0, lanes=2, width=64, forward=1, speed=LIMIT, name=label, turns='')

    # Motorway end. Everything goes round the circle.
    draw(RING, new[RING], **{**lane, 'bits': ONE | CIRCLE, 'name': 0})
    for i in (1489506031, 1489506032, 1525826333, 1547319307, 1547319308, 1547319309, 1548130276, 1548130277): draw(i, new[i], **{**lane, 'name': 0})
    p = points(677724930); draw(677724930, p[p.index(new[1548130276][-1]):])
    p = points(356605311); draw(356605311, p[:p.index(new[1548130277][0])+1])

    # Away from the airport: past the terminals, round the circle at the old gate, to Vojvođanska.
    draw(1489506034, new[1489506034], **lane)
    draw(1505842267, new[1505842267], **lane)
    # To the airport. The first point of the new part lies on the old bend.
    for i in WESTBOUND: draw(i, points(i)[::-1], **lane)
    # In the bend the mapped lanes come within a kerb's width of each other.
    bend = [(x+18, z-6) if -9000 < z < -7300 else (x, z) for x, z in new[398706809][1:]]
    draw(398706809, [points(677667298)[-1], *bend], **lane)
    draw(892836159, points(892836159), **lane)
    draw(848301091, points(848301091), **lane)

    # The circle at Vojvođanska is mapped clockwise. Traffic goes the other way.
    ring = new[FORK][::-1]; near = lambda x, z: min(ring, key=lambda p: math.dist(p, (x*10, z*10)))
    draw(FORK, ring, **{**lane, 'bits': ONE | CIRCLE, 'name': 0})
    # The mapped lanes meet here without a divider. Move the old side 3 m over.
    out = [(x+30, z-10) for x, z in points(714421217)[1:]]; draw(714421217, [near(-11016, 1240), *out], **lane)
    p = points(667631479); draw(667631479, [out[-1], (p[1][0]+22, p[1][1]-8), (p[2][0]+15, p[2][1]-5), *p[5:]])
    main = points(677991042); draw(677991042, [*main[:-1], near(-11032.3, 1258.2)])
    draw(679846963, [near(-11004.1, 1255.3), points(679846963)[-1]])
    # Two streets end on the circle now. They keep their line between the houses.
    for i, x, z in ((258851113, -11028.1, 1264.8), (473656804, -11006.9, 1262.7)):
        a, b, *rest = points(i); t = 140/math.dist(a, b)
        draw(i, [near(x, z), (round(a[0]+(b[0]-a[0])*t), round(a[1]+(b[1]-a[1])*t)), b, *rest])

    # Between the terminals and the boulevard. The old road ends across the
    # green strip, so that both directions can be reached from it.
    draw(1568044813, new[1568044813], **two); draw(1568044812, new[1568044812], **two)
    old = points(833714463); far = line(new[1489506034]); q = far.interpolate(far.project(Point(old[-1][0]/10, old[-1][1]/10)))
    draw(833714463, [*old, (round(q.x*10), round(q.y*10))])

    for i in GONE: before.setdefault(i, by[i])
    ways[:] = [w for w in ways if w[0] not in GONE]
    cross(ways, [w for w in ways if w[0] in (398706809, 1489506034, 1505842267, 1568044812, 1568044813, 833714463)], before)
    nodes = {p for w in ways for p in pairs(w[8])}
    signs[:] = [s for s in signs if tuple(s[:2]) in nodes]
    # Give way six metres before each circle.
    for i in (1489506031, 1548130277, 398706809, 1489506034, 1505842267):
        w = next(w for w in ways if w[0] == i); p = pairs(w[8]); l = math.dist(p[-1], p[-2]); t = 60/l
        if l < 80: at = p[-2]
        else: at = tuple(round(a+(b-a)*t) for a, b in zip(p[-1], p[-2])); w[8] = flat([*p[:-1], at, p[-1]])
        signs.append([*at, 8, 1])
    return before

def cross(ways, mine, before):
    """A street that crosses one of the new roads gets a node in common with it."""
    ids = {w[0] for w in mine}
    for w in mine:
        for v in ways:
            if v is w or v[2] & 6 or w[2] & 6 or v[0] in ids and v[0] < w[0]: continue
            p, q = pairs(w[8]), pairs(v[8])
            if not line(p).intersects(line(q)): continue
            hit = line(p).intersection(line(q))
            for g in getattr(hit, 'geoms', [hit]):
                if g.geom_type != 'Point': raise ValueError((w[0], v[0], g.wkt))
                c = (round(g.x*10), round(g.y*10))
                at = min([a for a in {*p, *q}], key=lambda a: math.dist(a, c))
                if math.dist(at, c) < 15: c = at
                for r in (w, v):
                    k = pairs(r[8])
                    if c in k: continue
                    if r is v and r[0] not in before: before[r[0]] = [*r]
                    # Between the two points where it bends the way least.
                    n = min(range(len(k)-1), key=lambda n: math.dist(k[n], c)+math.dist(c, k[n+1])-math.dist(k[n], k[n+1]))
                    r[8] = flat([*k[:n+1], c, *k[n+1:]])

def parts(g, kind='Polygon'):
    if g.geom_type == kind: yield g
    for p in getattr(g, 'geoms', []): yield from parts(p, kind)
def ringsof(s): return s if isinstance(s[0], list) else [s]
def pts(c, x, z): return [(x+a/10, z+b/10) for a, b in pairs(c)]
def short(c, ox, oz): return [n for x, z in c for n in (round((x-ox)*10), round((z-oz)*10))]
def brief(p, ox, oz):
    a = [short(list(r.coords)[:-1], ox, oz) for r in (p.exterior, *p.interiors)]; a = [r for r in a if len(r) >= 6]
    return a[0] if len(a) == 1 else a

def surface(ways, before):
    """Draw the asphalt and the kerbs again where a street came, went or grew."""
    now = {w[0]: w for w in ways}
    fill = sh.union_all([band(now[i]) for i in before if i in now])
    was = sh.union_all([band(w) for w in before.values() if w])
    bands = [band(w) for w in ways if not w[2] & 6]; tree = STRtree(bands)
    # Narrow gaps between old lanes were paved over, so they go as well.
    past = was.buffer(1.6).buffer(-1.6).buffer(.4)
    cut = past.difference(sh.union_all([bands[k] for k in tree.query(past, predicate='intersects')]))
    # Only where the old and the new asphalt differ.
    change = sh.union_all([fill.difference(was.buffer(-.1)), was.difference(fill)]).buffer(-.05).buffer(6)
    # The green strip stays open where it is narrow, too.
    strip = sh.union_all([band(now[i]).buffer(3, cap_style='flat').intersection(band(now[j]).buffer(3, cap_style='flat'))
                          for i, j in [(1489506034, 398706809), *((1505842267, k) for k in (*WESTBOUND, 714421217))]])
    strip = strip.difference(sh.union_all([bands[k] for k in tree.query(strip, predicate='intersects')]))
    strip = strip.buffer(-.55).buffer(.55)
    tiles, cells = {}, {}
    def tile(key):
        if key not in tiles:
            p = MAP/f's/{key[0]}_{key[1]}.bg'; tiles[key] = load(p) if p.exists() else None
        return tiles[key]
    def asphalt(i, j):
        t = tile((i//16, j//16))
        if t is None: return Polygon()
        square = box(i*CELL, j*CELL, (i+1)*CELL, (j+1)*CELL); ox, oz = i//16*TILE, j//16*TILE
        for row in t[0]:
            if row[0] == (j % 16)*16+i % 16:
                land = [Polygon(pts(r[0], ox, oz), [pts(h, ox, oz) for h in r[1:]]).buffer(0) for r in map(ringsof, row[1:])]
                return square.difference(sh.union_all(land)) if land else square
        return Polygon()
    lines, wins = [], []
    for win in parts(sh.union_all([change])):
        pad = win.buffer(10); x0, z0, x1, z1 = pad.bounds
        old = sh.union_all([g for i in range(int(x0//CELL), int(x1//CELL)+1) for j in range(int(z0//CELL), int(z1//CELL)+1)
                            if pad.intersects(box(i*CELL, j*CELL, i*CELL+CELL, j*CELL+CELL)) and not (g := cells[i, j] if (i, j) in cells else asphalt(i, j)).is_empty], grid_size=.01).buffer(.03).buffer(-.03)
        rest = old.intersection(pad).difference(cut)
        road = rest.buffer(-1).buffer(1.05).intersection(rest).union(fill.intersection(pad))
        road = road.buffer(ROUND, quad_segs=3).buffer(-ROUND, quad_segs=3).buffer(-.3).buffer(.3, join_style='mitre').difference(strip).simplify(.08)
        # No islands too small to stand on.
        road = sh.union_all([Polygon(p.exterior, [h for h in p.interiors if Polygon(h).area > 14]) for p in parts(road)])
        whole = old.difference(win).union(road.intersection(win), grid_size=.01)
        wins.append(win); lines.append(road.boundary.intersection(win))
        x0, z0, x1, z1 = win.bounds
        for i in range(int(x0//CELL), int(x1//CELL)+1):
            for j in range(int(z0//CELL), int(z1//CELL)+1):
                square = box(i*CELL, j*CELL, i*CELL+CELL, j*CELL+CELL)
                if square.intersects(win) and tile((i//16, j//16)) is not None: cells[i, j] = whole.intersection(square)
    look = STRtree(wins); area = sh.union_all(wins)
    changed = defaultdict(list)
    for (i, j), g in cells.items(): changed[i//16, j//16].append((i, j, g))
    for key, squares in changed.items():
        data = tile(key); ox, oz = key[0]*TILE, key[1]*TILE; bounds = box(ox, oz, ox+TILE, oz+TILE)
        cover = {row[0]: row for row in data[0]}
        for i, j, g in squares:
            idx = (j % 16)*16+i % 16; land = box(i*CELL, j*CELL, i*CELL+CELL, j*CELL+CELL).difference(sh.union_all(list(parts(g))), grid_size=.05)
            if land.area > 1023.99: cover.pop(idx, None)
            else: cover[idx] = [idx, *[brief(p, ox, oz) for p in parts(land) if p.area > .12]]
        edges, loose = [], [q for k in look.query(bounds, predicate='intersects') for q in parts(lines[k].intersection(bounds), 'LineString')]
        for e in data[1]:
            l = LineString(pts(e, ox, oz))
            if not l.intersects(area): edges.append(e)
            else: loose += parts(l.difference(area), 'LineString')
        loose = sh.set_precision(sh.union_all([sh.set_precision(p, .1) for p in loose]), .1)
        for p in parts(sh.line_merge(loose) if loose.geom_type != 'LineString' else loose, 'LineString'):
            if p.length > .06: edges.append(short(p.coords, ox, oz))
        data[0], data[1] = [cover[k] for k in sorted(cover)], edges
        # Old footpaths and hedges end at the new kerb, but a crossing stays one.
        kept = []
        road = fill.difference(was); disc = Polygon([(x/10, z/10) for x, z in new[RING]]).buffer(5)
        for kind, width, c in data[3]:
            l = LineString(pts(c, ox, oz))
            # The field paths of old do not run through the big circle.
            if kind < 4 and l.intersects(disc): kept += [[kind, width, short(q.coords, ox, oz)] for q in parts(l.difference(disc), 'LineString')]; continue
            if kind < 6 or not l.intersects(road): kept.append([kind, width, c]); continue
            kept += [[kind, width, short(q.coords, ox, oz)] for q in parts(l.difference(road.buffer(.6)), 'LineString') if q.length > 1]
        data[3] = kept
        clear = fill.buffer(.7)
        data[4] = [p for p in data[4] if not clear.contains(Point(ox+p[1]/10, oz+p[2]/10))]
        save(data, MAP/f's/{key[0]}_{key[1]}.bg')
    print(len(changed), 'tiles,', len(cells), 'squares,', round(fill.difference(was).area), 'm2 of new road,', round(was.difference(fill).area), 'm2 gone')

def main():
    names, ways, signs = load(MAP/'roads.bg')
    if any(w[0] == RING for w in ways): print('The boulevard is there already'); return
    before = streets(names, ways, signs)
    surface(ways, before)
    save([names, ways, signs], MAP/'roads.bg')
    stats = json.loads((MAP/'coverage.json').read_text()); stats.update(ways=len(ways), intersections=len(signs))
    (MAP/'coverage.json').write_text(json.dumps(stats, separators=(',', ':')))
    left = {w[0] for w in ways}; rules = load(MAP/'turns.bg')
    assert all({r[0], r[3]} <= left for r in rules if {r[0], r[3]} & {*GONE}), 'turn rules'
    print(sum(i not in GONE for i in before), 'ways changed,', len(GONE), 'gone')

if __name__ == '__main__': main()
