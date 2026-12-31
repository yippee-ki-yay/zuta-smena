"""Add the houses OpenStreetMap does not have yet to the gray map.

   python scripts/gray/houses.py SOURCE [--dry]

Overture Maps combines OpenStreetMap with footprints read from satellite
pictures by Microsoft. Only houses outside the taxi zone are added, and only
where the map has open ground: clear of streets, paths, rails, water, sports
grounds, the airfield and every house already there. Existing houses never
change, so a second run adds nothing.
"""
import sys
from collections import Counter, defaultdict
import pyarrow.parquet as pq
from gray import *

SMALL, LARGE = 18, 20000

def blocked():
    """Everything a new house must keep off, as buffered shapes."""
    out = Streets().bands(lambda w: 1.6 if w[1] else .7)
    for p, tx, tz in tiles('s'):
        if not in_gray(tx, tz): continue
        ox, oz = tx*TILE, tz*TILE; s = load(p)
        for kind, shape in s[2]:
            if kind in (4, 7, 8, 9):
                r = [pts(q, ox, oz) for q in rings(shape) if len(q) >= 6]
                if r: out.append(Polygon(r[0], r[1:]).buffer(.6))
        for kind, width, line in s[3]:
            if kind != 11 and len(line) >= 4: out.append(LineString(pts(line, ox, oz)).buffer({5: 4.5, 4: 3}.get(kind, width/20+.4)))
    field = ROOT/'src/airport/airfield.json'
    if field.exists():
        field = json.loads(field.read_text())
        out += [Polygon(g[0]).buffer(6) for g in field['ground']]+[Polygon(field['airside'])]
    return out

def outline(g):
    """Straight walls, wound like the houses of the map, without slivers."""
    g = g.simplify(.35)
    if g.geom_type != 'Polygon' or g.is_empty or not g.is_valid: return None
    g = Polygon(g.exterior)
    box = g.minimum_rotated_rectangle
    if box.area and g.area/box.area > .9: g = box
    return sh.geometry.polygon.orient(g, 1)

def main(source, dry):
    have = houses(); solid = [h for _, h in have]; hard = blocked()
    old, off = STRtree(solid), STRtree(hard)
    streets = Streets(ground=True); used = {b[0] for b, _ in have}
    stats, added, mine = Counter(), defaultdict(list), []
    table = pq.read_table(Path(source)/'building.parquet', columns=['id', 'geometry', 'sources', 'height', 'num_floors', 'class', 'subtype']).to_pylist()
    rows = []
    for r in table:
        g = sh.transform(sh.from_wkb(r['geometry']), lambda a: np.column_stack(project(a[:, 0], a[:, 1])))
        if g.geom_type == 'MultiPolygon': g = max(g.geoms, key=lambda q: q.area)
        c = g.representative_point()
        if gray(c.x, c.y, 6): rows.append((r, g, c))
    for r, g, c in sorted(rows, key=lambda q: (-q[1].area, q[0]['id'])):
        if len(old.query(g, predicate='intersects')): stats['mapped'] += 1; continue
        g = outline(g)
        if g is None or not SMALL < g.area < LARGE: stats['size'] += 1; continue
        if len(old.query(g, predicate='dwithin', distance=.8)): stats['touches a house'] += 1; continue
        if len(off.query(g, predicate='intersects')): stats['in the way'] += 1; continue
        mine.append((r, g, c))
    # New houses can overlap each other: the largest stands.
    tree, keep = STRtree([g for _, g, _ in mine]), []
    kept = set()
    for i, (r, g, c) in enumerate(mine):
        if kept & {int(j) for j in tree.query(g, predicate='dwithin', distance=.8)}: stats['overlap'] += 1; continue
        kept.add(i); keep.append(i)
    for i in keep:
        r, g, c = mine[i]
        seed = int(r['id'].replace('-', '')[:12], 16); oid = 10**12+seed % 10**11
        while oid in used: oid += 1
        used.add(oid)
        a = g.area; x, z = c.x, c.y
        shed = a < 42 or (r['class'] or '') in ('garage', 'garages', 'shed', 'hut', 'greenhouse')
        hall = a > 420
        floors = int(r['num_floors'] or 0) or (1 if shed or hall else 1 if a < 75 else 1+(seed % 5 < 3) if a < 240 else 2)
        height = (3.2 if hall and a < 900 else 5.5) if hall else 2.7 if shed else floors*2.96+(.2 if floors == 1 else .85)
        if r['height'] and 2.4 < r['height'] < 25: height = r['height']
        style = 12 if hall else 13 if shed else (4, 4, 4, 6, 7, 4, 6, 11, 11, 11, 11)[seed % 11]
        tx, tz = math.floor(x/TILE), math.floor(z/TILE); ox, oz = tx*TILE, tz*TILE
        flat = [v for px, pz in list(g.exterior.coords)[:-1] for v in (round((px-ox)*10), round((pz-oz)*10))]
        rec = [oid, floors, round((height+.04*(seed % 3))*10), style, int(style < 12 and floors < 4), flat, '']
        if not shed:
            # The door looks at the nearest street, if there is one in reach.
            near = [k for k in streets.tree.query(g, predicate='dwithin', distance=60) if streets.ways[k][1]]
            if near:
                way = streets.lines[min(near, key=lambda k: streets.lines[k].distance(g))]
                q = list(g.exterior.coords)
                walls = [(way.distance(Point((q[e][0]+q[e+1][0])/2, (q[e][1]+q[e+1][1])/2)), e) for e in range(len(q)-1) if math.dist(q[e], q[e+1]) > 2.4]
                if walls: rec += [0, '', 0, [[min(walls)[1], 350+seed % 300, 0, '']]]
        added[tx, tz].append(rec); stats['shed' if shed else 'hall' if hall else 'house'] += 1
    print(dict(stats), sum(map(len, added.values())), 'added in', len(added), 'tiles')
    if dry: return
    for (tx, tz), new in added.items():
        p = MAP/f'b/{tx}_{tz}.bg'; save(load(p)+sorted(new, key=lambda b: b[0]), p)
    p = MAP/'buildings.json'; s = json.loads(p.read_text()); s['buildings'] += sum(map(len, added.values())); s['inferred_entries'] += sum(len(b) > 7 for v in added.values() for b in v); p.write_text(json.dumps(s, separators=(',', ':')))

if __name__ == '__main__': main(sys.argv[1], '--dry' in sys.argv)
