"""Overhead power lines, tanks, silos and masts of the gray map.

   python scripts/gray/power.py SOURCE

Reads infrastructure.parquet (Overture Maps, from OpenStreetMap) and writes
src/gray/power.json: lines as [class, stands, points], where class is 0 for
wooden or concrete poles, 1 for 35 and 110 kV, 2 for 220 kV and 3 for 400 kV,
and stands says for every point whether a pylon has room there. Round things
are [kind, x, z, radius, height], kind 0 tank, 1 silo, 2 mast. Metres.
"""
import sys
import pyarrow.parquet as pq
from gray import *

HEIGHT = {'storage_tank': 9, 'silo': 17}

def main(source):
    rows = pq.read_table(Path(source)/'infrastructure.parquet').to_pylist()
    bands = Streets().bands(lambda w: 1.2); streets = STRtree(bands)
    have = houses(); walls = [h for _, h in have]; built = STRtree(walls)
    geom = lambda r: sh.transform(sh.from_wkb(r['geometry']), lambda a: np.column_stack(project(a[:, 0], a[:, 1])))
    lines, round_things, seen, tanks = [], [], set(), []
    for r in sorted(rows, key=lambda r: r['id']):
        tags = dict(r['source_tags'] or [])
        if r['class'] in ('power_line', 'minor_line'):
            if tags.get('location') == 'underground': continue
            volts = max([int(v) for v in tags.get('voltage', '').split(';') if v.isdigit()] or [0])
            kind = 0 if r['class'] == 'minor_line' or 0 < volts < 35000 else 3 if volts >= 400000 else 2 if volts >= 220000 else 1
            g = geom(r)
            for part in getattr(g, 'geoms', [g]):
                run = []
                for x, z in [*part.coords, (None, None)]:
                    if x is not None and gray(x, z): run.append((round(x, 1), round(z, 1))); continue
                    if len(run) > 1:
                        stands = []
                        for p in run:
                            # Two lines on one row of pylons share them.
                            key = (round(p[0]/2), round(p[1]/2)); q = Point(p).buffer((.3, 2.2, 3, 3.6)[kind])
                            ok = key not in seen and not len(streets.query(q, predicate='intersects')) and not len(built.query(q, predicate='intersects'))
                            seen.add(key); stands.append(int(ok))
                        lines.append([kind, ''.join(map(str, stands)), [c for p in run for c in p]])
                    run = []
        elif r['class'] in ('storage_tank', 'silo', 'communication_tower', 'mobile_phone_tower'):
            g = geom(r); c = g.centroid
            if not gray(c.x, c.y): continue
            mast = r['class'].endswith('tower')
            radius = 1.1 if mast else math.sqrt(g.area/math.pi) if g.area else 0
            if not mast and not 1 < radius < 45: continue
            if len(streets.query(Point(c.x, c.y).buffer(radius+.5), predicate='intersects')): continue
            if mast and len(built.query(Point(c.x, c.y).buffer(1.6), predicate='intersects')): continue
            if not mast: tanks += [have[j][0][0] for j in built.query(g, predicate='intersects') if walls[j].intersection(g).area > .5*walls[j].area]
            high = r['height'] or (38 if mast else min(HEIGHT[r['class']], radius*(1.1 if r['class'] == 'storage_tank' else 6)))
            round_things.append([2 if mast else int(r['class'] == 'silo'), round(c.x, 1), round(c.y, 1), round(radius, 1), round(high, 1)])
    (ROOT/'src/gray/power.json').write_text(json.dumps({'lines': lines, 'round': round_things, 'tanks': sorted(set(tanks))}, separators=(',', ':'))+'\n')
    print(len(lines), 'lines,', sum(l[1].count('1') for l in lines), 'pylons and poles of', sum(len(l[1]) for l in lines), 'points,', len(round_things), 'tanks, silos and masts in place of', len(set(tanks)), 'houses')

if __name__ == '__main__': main(sys.argv[1])
