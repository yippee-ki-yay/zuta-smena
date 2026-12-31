"""Compile the plots and the stepped masses of Beograd na vodi and the Dorcol riverside.

Reads the cached OpenStreetMap extract and the road graph of the game and
writes src/waterfront/plan.json:
  ground  kind -> outlines in metres of the plots which the map only tags as
          residential, construction or industrial land. Building plots end
          behind the footways of the streets around them.
  fences  hoardings round the plots which photographs show closed
  trees   [x, z, height] of the young trees beside the paths of the lawns
  beds    [x, z, angle] of the flower beds behind the footways of the boulevards
  trails  gravel walk and running track of Linijski park
  masses  building id -> [floors, outline] of every part. Where the survey has
          building:part outlines they give the floors. Towers mapped as one
          outline are cut where photographs show a step in the roof.
"""
import gzip
import json
from math import atan2, cos, hypot, pi, sin
from pathlib import Path
from shapely.geometry import LineString, Point, Polygon
from shapely.geometry.polygon import orient
from shapely.ops import split, unary_union
from shapely.strtree import STRtree

ROOT = Path(__file__).resolve().parents[2]
GROUND = {
    'lawn': [1177950012, -15925594, 1455211189, 1539195637, 1539198005, 1559363764, 1559363766, 1559363767,
             1559363768, 1561315347, 621812915, 1591542353, 1414043329, 678842495, 1537190398],
    # Victoria and the bridge, the Loziona corner, the land behind the station, marina and park extension.
    'site': [1370835634, 1370835633, 428249380, 1177950016, 1317535153, 1475413911, 1523740813, 1573401332,
             1573402215, 1435693177, 1537143419],
}
FENCED = [1370835634, 1370835633, 428249380, 1475413911, 1435693177]
PARK, CYCLEWAY = 1414043329, 1537143218
BRISTOL = 23680923
# The former bus station occupies two adjoining plots. There is no fence
# between them. Keep a public walk along the south edge of the park.
STATION = (1573401332, 1523740813)
WALKS = [
    [(-544, -257), (-542, -230), (-535, -174), (-527, -132), (-510, -105)],
    [(-606, -172), (-580, -170), (-535, -174), (-508, -181), (-490, -185)],
    [(-542, -230), (-520, -209), (-508, -181), (-490, -156), (-484, -141),
     (-486, -133), (-494, -127), (-527, -119), (-541, -115), (-553, -123),
     (-580, -170), (-560, -204), (-542, -230)],
    [(-559, -104), (-541, -115), (-527, -132), (-490, -156), (-474, -160)],
]
# Roofs, play places and kiosks of the park in src/waterfront/scenery.ts: x, z, radius.
BOULEVARDS = ('Bulevar Vudroa Vilsona', 'Hercegovačka', 'Nikolaja Kravcova')
OPEN = [(-272, -2124, 15), (187, -2055, 15), (158, -2062, 11), (-85, -2113, 7), (101, -2056, 7), (-212, -2113, 5), (32, -2072, 5)]
# host -> parts, when the outline is split into building:part with floors
PARTS = {
    792924604: [1238949163, 1238949164, 1238949165], 792924605: [1238949166, 1238949167, 1238949168],
    1320110601: [1423274392, 1423274393, 1423274391], 1320110600: [1423274388, 1423274390, 1423274389],
    1290425114: [1320110597, 1320110598, 1320110599], 1320110602: [1320110594, 1320110595, 1320110596],
    1507560693: [1284485024], 1507560700: [1284485025], 777469775: [1418749814], 769134711: [1320184255],
    1284485026: [1348500063, 1348500061, 1348500062], 1284485027: [1314234418, 1314234419],
    1120767024: [1298872986, 1298872984, 1298872985], 1198786569: [1298872989, 1298872987, 1298872988],
    1198786568: [1299958397, 1299958396], 1198786567: [1299958395, 1299958394],
    1198786566: [1314270691, 1314270689, 1314270690], 1274626416: [1314270694, 1314270692, 1314270693],
    1274626417: [1314270696, 1314270695], 1089718596: [1285773825, 1285773826, 1285773827],
    1064826231: [1285773828, 1285773829], 1064826230: [1285773830, 1285773832, 1285773833, 1285773831],
    1418757261: [1570653989, 1570653988, 1570653987], 1304513018: [877291860, 1304513021, 1304513020, 1154510080, 1304513019, 1154518413],
    1039198985: [1281821560, 1281821561], 640639582: [1421006997, 1421006998],
}
# host -> cuts, then floors in the order of a point inside each piece
CUTS = {
    708474050: ([((13,), (0,))], [((-803, 446), 24), ((-795, 477), 23)]),
    708474051: ([((7,), (26,))], [((-733, 428), 23), ((-713, 462), 24)]),
    971199267: ([(-764.5, 540, -738, 556)], [((-740, 537), 24), ((-762, 572), 23)]),
    971199268: ([((4,), (0,))], [((-840, 552), 25), ((-828, 583), 24)]),
    585508426: ([((31,), (18,))], [((-701, 315), 23), ((-712, 345), 22)]),
    585508425: ([((8,), (29,))], [((-745, 229), 22), ((-764, 262), 23)]),
    609544187: ([(-820, 107, -780, 107)], [((-804, 80), 20), ((-802, 130), 19)]),
    945758810: ([], [((-720, -35), 18)]), 945758809: ([], [((-730, 30), 17)]),
    1120767023: ([], [((-484, 406), 7)]),
    997745081: ([], [((-460, -1940), 9)]), 687649306: ([], [((-425, -1986), 9)]),
    1435994879: ([], [((-412, -2030), 11)]), 1435994880: ([], [((-407, -2010), 10)]), 1154526061: ([], [((-467, -2003), 9)]),
    877291861: ([], [((-546, -1980), 5)]), 1475122601: ([], [((-502, 424), 5)]),
    624079750: ([], [((704, -1967), 4)]), 624079752: ([], [((772, -2043), 3)]),
    1435677582: ([], [((-1090, 1229), 8)]), 1532608938: ([], [((-1184, 1126), 5)]),
}
# Block B of the Residences drops two floors at a time towards the boulevard.
STEPS = [(-845, 20), (-840, 18), (-835, 16), (-830, 14), (-825, 12), (-820, 11), (-815, 9), (-810, 8), (-790, 6)]
CUTS[609544186] = ([(x, 150, x, 200) for x, _ in STEPS[:-1]],
                   [(((STEPS[i - 1][0] if i else -886) / 2 + (x if i < len(STEPS) - 1 else -801) / 2, 175), n) for i, (x, n) in enumerate(STEPS)])


def around(shapes):
    """Everything near the plots that a fence or tree has to keep clear of."""
    reach = STRtree(list(shapes))
    near = lambda g: len(reach.query(g, predicate='dwithin', distance=30)) > 0
    streets, decks, paths, bodies, wide = [], [], [], [], []
    names, raw, _ = json.loads(gzip.decompress((ROOT / 'public/map/roads.bg').read_bytes()))
    for _, _, bits, _, width, _, _, name, coords, _, _ in raw:
        line = LineString([(x / 10, z / 10) for x, z in zip(coords[::2], coords[1::2])])
        if bits & 2 and near(line):
            decks.append(line.buffer(width * .05 + .8))
        if not bits & 6 and near(line):
            streets.append(line.buffer(width * .05))
            if names[name] in BOULEVARDS:
                wide.append(streets[-1])
    with open(ROOT / '.cache/ways.ndjson') as source:
        for line in source:
            i, p, t = json.loads(line)
            if len(p) < 2 or t.get('tunnel') or t.get('bridge'):
                continue
            if t.get('highway') in ('footway', 'cycleway', 'steps', 'pedestrian', 'path', 'track') or t.get('railway') in ('rail', 'tram'):
                g = LineString(p)
                if near(g):
                    paths.append((i, g, float(t.get('width', 0) or 0) or (3 if t.get('railway') else 1.7)))
    with open(ROOT / '.cache/areas.ndjson') as source:
        for line in source:
            _, p, _, t = json.loads(line)
            if len(p) > 3 and ('building' in t or t.get('natural') == 'water'):
                g = Polygon(p).buffer(0)
                if near(g):
                    bodies.append(g)
    return unary_union(streets), unary_union(decks), paths, unary_union(bodies), unary_union(wide)


def closed(shape, streets, paths, bodies):
    """The part of a plot behind the footways, without its loose ends."""
    # Houses inside the plot belong to the building site.
    others = unary_union([g for g in getattr(bodies, 'geoms', [bodies]) if not shape.contains(g.centroid)])
    keep = unary_union([streets.buffer(4.4), others.buffer(1.4)] + [g.buffer(w / 2 + 1.2) for _, g, w in paths])
    inner = shape.buffer(-.5).difference(keep).buffer(-4).buffer(4, join_style='mitre')
    return [Polygon(g.exterior) for g in getattr(inner, 'geoms', [inner]) if g.area > 900]


def wavy(line, area, swing, length, phase=0):
    """A path which winds from one side of a line to the other."""
    out, n = [], int(line.length / 4)
    for i in range(n + 1):
        s = line.length * i / n
        a, b = line.interpolate(max(0, s - 1)), line.interpolate(min(line.length, s + 1))
        l, p = hypot(b.x - a.x, b.y - a.y), line.interpolate(s)
        d = swing * sin(2 * pi * s / length + phase)
        out.append((p.x - (b.y - a.y) / l * d, p.y + (b.x - a.x) / l * d))
    inner = LineString(out).intersection(area.buffer(-3))
    return [g for g in getattr(inner, 'geoms', [inner]) if g.length > 30]


def borders(wide, lawns, paths, streets, bodies):
    """A bed every 12 m along the inner edge of the footways."""
    keep = unary_union([streets.buffer(5.4), bodies.buffer(3.4)] + [g.buffer(w / 2 + 1.7) for _, g, w in paths])
    room, out = unary_union(lawns).buffer(-1).difference(keep), []
    for off in (6.4, 8, 9.5, 11, 12.5, 14):
        line = wide.buffer(off).boundary
        for ring in getattr(line, 'geoms', [line]):
            for i in range(int(ring.length / 12)):
                a, p, b = (ring.interpolate(i * 12 + d) for d in (4.5, 6, 7.5))
                if room.contains(LineString([a, b])) and all(hypot(p.x - x, p.y - z) > 11 for x, z, _ in out):
                    out.append([round(p.x, 1), round(p.y, 1), round(atan2(b.y - a.y, b.x - a.x), 3)])
    return out


def rows(area, paths, streets, bodies, step, seed, height):
    """Trees along both sides of the paths, set back from walls and kerbs."""
    keep = unary_union([streets.buffer(3.2), bodies.buffer(6.5)] + [Point(x, z).buffer(r + 1.5) for x, z, r in OPEN] + [g.buffer(w / 2 + 1.5) for _, g, w in paths])
    room, out = area.buffer(-2).difference(keep), []
    for _, line, w in paths:
        if line.is_ring or not line.intersects(area):
            continue
        n = int(line.length / step)
        for i in range(n + 1):
            for side in (-1, 1):
                s = min(line.length, i * step + (step / 2 if side > 0 else 0))
                a, b = line.interpolate(max(0, s - .5)), line.interpolate(min(line.length, s + .5))
                l, p, d = hypot(b.x - a.x, b.y - a.y) or 1, line.interpolate(s), side * (w / 2 + 2.6)
                q = Point(p.x - (b.y - a.y) / l * d, p.y + (b.x - a.x) / l * d)
                if room.contains(q) and all(hypot(q.x - x, q.y - z) > step * .72 for x, z, _ in out):
                    out.append([round(q.x, 1), round(q.y, 1), round(height + 1.2 * sin(q.x * seed) * cos(q.y * 3.1), 1)])
    return out


def flat(shape, tolerance):
    ring = orient(shape.simplify(tolerance), sign=1).exterior.coords[:-1]
    return [round(v, 2) for p in ring for v in p]


def main():
    want = {i for ids in GROUND.values() for i in ids} | {p for ids in PARTS.values() for p in ids} | set(CUTS)
    want.add(BRISTOL)
    shapes, floors = {}, {}
    with open(ROOT / '.cache/areas.ndjson') as source:
        for line in source:
            row = json.loads(line)
            if row[0] in want and len(row[1]) > 3:
                shapes[row[0]] = Polygon(row[1]).buffer(0)
                floors[row[0]] = int(float(row[-1].get('building:levels', 0)))
    missing = want - set(shapes)
    if missing:
        raise SystemExit(f'not in the extract: {sorted(missing)}')
    masses = {host: [[floors[p], flat(shapes[p], .12)] for p in parts] for host, parts in PARTS.items()}
    for host, (cuts, heights) in CUTS.items():
        pieces, corner = [shapes[host]], list(shapes[host].exterior.coords)
        for cut in cuts:
            a, b = (corner[cut[0][0]], corner[cut[1][0]]) if isinstance(cut[0], tuple) else (cut[:2], cut[2:])
            dx, dz = (b[0] - a[0]) * .05, (b[1] - a[1]) * .05
            line = LineString([(a[0] - dx, a[1] - dz), (b[0] + dx, b[1] + dz)])
            pieces = [g for p in pieces for g in split(p, line).geoms]
        masses[host] = []
        for g in pieces:
            if g.area < 25:
                continue
            _, n = min(heights, key=lambda h: g.distance(Point(h[0])))
            masses[host].append([n, flat(g, .12)])
    streets, decks, paths, bodies, wide = around([shapes[i] for ids in GROUND.values() for i in ids])
    fenced = {i: closed(shapes[i], streets, paths, bodies) for i in FENCED}
    # A ramp of the Gazela comes down through the southern plot.
    hoarded = [g for i in FENCED for g in closed(shapes[i], unary_union([streets, decks]), paths, bodies)]
    sites = [g for i in GROUND['site'] if i not in STATION for g in fenced.get(i, [shapes[i]])]
    station = unary_union([shapes[i] for i in STATION]).difference(shapes[BRISTOL].buffer(3))
    boundary, = closed(station, streets, paths, bodies)
    park = shapes[PARK]
    cycle = next(g for i, g, _ in paths if i == CYCLEWAY)
    gravel = wavy(cycle, park, 8, 118, .6) + wavy(cycle, park, 15, 190, 2.6)
    box = park.bounds
    north = LineString([(x, park.intersection(LineString([(x, box[1] - 1), (x, box[3] + 1)])).bounds[1] + 5.5)
                        for x in range(int(box[0]) + 14, int(box[2]) - 26, 6)])
    track = north.simplify(1).intersection(park.buffer(-3.5).difference(cycle.buffer(4)))
    track = max(getattr(track, 'geoms', [track]), key=lambda g: g.length)
    paths += [(0, g, 3.4) for g in gravel] + [(0, track, 2.5)]
    beds = borders(wide, [shapes[i] for i in GROUND['lawn']], paths, streets, bodies)
    paths += [(0, Point(x, z).buffer(1.5).exterior, 1) for x, z, _ in beds]
    trees = []
    for k, i in enumerate(GROUND['lawn']):
        trees += rows(shapes[i], paths, streets, bodies, 12 if i == PARK else 10, 1.7 + k, 5.2 if i == PARK else 6.6)
    walks = [(0, LineString(p), 4 if i < 2 else 2.8) for i, p in enumerate(WALKS)]
    bristol = shapes[BRISTOL]
    # Mature trees along the perimeter and both sides of the walks, with
    # a clearing at their meeting point and space for the benches.
    planting = bristol.difference(Point(-535, -174).buffer(10))
    rim = (0, LineString(bristol.buffer(-2).exterior.coords[:-1]), 1)
    trees += rows(planting, [rim, *walks], streets, bodies, 10, 8.1, 12)
    open_line = lambda g: [round(v, 1) for p in g.simplify(.15).coords for v in p]
    out = {'ground': {'lawn': [flat(shapes[i], .4) for i in GROUND['lawn']], 'site': [flat(g, .4) for g in sites]},
           'fences': [flat(g.buffer(-.4, join_style='mitre'), .4) for g in hoarded],
           'trees': trees, 'beds': beds, 'trails': {'gravel': [open_line(g) for g in gravel], 'track': [open_line(track)], 'cycle': [open_line(cycle.intersection(park))]},
           'masses': {str(k): v for k, v in sorted(masses.items())}}
    out['ground']['lawn'].append(flat(bristol, .4))
    out['bristol'] = [[width, *open_line(line)] for _, line, width in walks]
    out['station'] = flat(boundary, .35)
    path = ROOT / 'src/waterfront/plan.json'
    path.write_text(json.dumps(out, separators=(',', ':')) + '\n')
    for k, v in sorted(masses.items()):
        print(k, [(n, len(r) // 2) for n, r in v])
    print(len(out['fences']), 'fences', len(trees), 'trees', len(beds), 'beds', [round(g.length) for g in (cycle, *gravel, track)])
    print(path.stat().st_size, 'bytes')


main()
