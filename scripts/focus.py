"""Compile the smaller driving area from the wide, locally cached OSM edition.

   .venv/bin/python scripts/focus.py .cache/focus/wide .cache/focus/stage
   Retain the old map directory outside public/ when installing the staged one.
   Then run scripts/old-map.mjs to put the old, wider map back around it.
   Re-run scripts/taxi/stops.mjs after changing the boundary.
"""
import argparse, gzip, json, math, re, shutil
from pathlib import Path
from collections import Counter
import numpy as np
from shapely import Point, Polygon, LineString, box, contains_xy, prepare, make_valid
from geography import pieces, polygon, save, load, X0, X1, Z0, Z1, TILE

spec = json.loads(Path("src/area.json").read_text())
bounds = spec["grid"]
west, east, north, south = (bounds[k] for k in ("west", "east", "north", "south"))
zone = Polygon(spec["ring"])
grid = box(west, north, east, south)
columns, rows = 1+(east-west)//16, 1+(south-north)//16
assert all(v % TILE == 0 for v in bounds.values())
assert zone.is_valid and grid.contains(zone.buffer(680))

def clip_polygons(groups):
    """Gzip vectors in world decimetres with optional islands and holes."""
    result = []
    for loops in groups:
        rings = [np.array(loop).reshape(-1, 2)*.1 for loop in loops if len(loop)>=6]
        if not rings:
            continue
        p = Polygon(rings[0], rings[1:])
        for q in pieces(p if p.is_valid else make_valid(p)):
            for r in pieces(q.intersection(grid)):
                result.append(polygon(r, 0, 0))
    return result

def road_network(wide, out):
    # Keep an apron for approaching cars and sight lines at the edge. Navigation
    # uses the exact playable polygon, including on the over-river visual span.
    visible = zone.buffer(200)
    prepare(visible)
    old_names, ways, signals = load(wide/'roads.bg')
    ways_new, labels, names, nodes = [], {"":0}, [""], set()
    km = gates = 0
    for way in ways:
        way_id, kind, flags, _, _, _, _, label, coords, height, _ = way
        # Ada Mall's customer parking ramp and rooftop aisle are a storey
        # above the street. They cannot be followed at terrain height.
        if way_id in (692594457,692594459):
            continue
        pts = list(zip(coords[0::2], coords[1::2]))
        line = LineString([(x*.1,z*.1) for x,z in pts])
        if not visible.intersects(line) and way_id not in (23428571,23428586,919864847,919864848):
            continue
        if not grid.contains(line):
            # The entire vertical profile stays intact along every retained edge.
            ids = [j for j,(x,z) in enumerate(pts) if west*10<x<east*10 and north*10<z<south*10]
            assert len(ids)>1 and ids[-1]-ids[0]+1==len(ids),way_id
            way[8] = coords[2*ids[0]:2*ids[-1]+2]
            if height:
                way[9] = height[ids[0]:ids[-1]+1]
            pts = pts[ids[0]:ids[-1]+1]
        name = old_names[label]
        if name not in labels:
            labels[name] = len(names)
            names.append(name)
        way[7] = labels[name]
        nodes.update(pts)
        ways_new.append(way)
        if zone.contains(line):
            km += line.length
        else:
            km += zone.intersection(line).length
            if kind>=2 and line.crosses(zone):
                gates+=1
    ids = {w[0] for w in ways_new}
    signs = [s for s in signals if tuple(s[:2]) in nodes]
    rules = [s for s in load(wide/'turns.bg') if tuple(s[1:3]) in nodes and s[0] in ids and s[3] in ids]
    save([names, ways_new, signs],out/'roads.bg')
    save(rules,out/'turns.bg')
    return dict(ways=len(ways_new),intersections=len(signs),turnRules=len(rules),
                roadKm=round(km/1000,2),outboundWays=gates)

def place_index(wide,out):
    area = zone.buffer(-32)
    prepare(area)
    data = load(wide/'places.bg')
    pts = np.asarray([v[2:4] for v in data])
    ok = contains_xy(area,pts[:,0],pts[:,1])
    places = [a for a,keep in zip(data,ok) if keep]
    save(places,out/'places.bg')
    # At city scale, place the labels over the represented section. Keep OSM
    # place points untouched in the search index. Add the block names at the
    # actual turnaround and shopping centre, missing in the neighbourhood layer.
    city = [
        ["Novi Beograd",-3410,-670,"suburb"],["Dorćol",375,-1540,"suburb"],
        ["Stari grad",-420,-660,"suburb"],["Banovo brdo",-3590,3650,"suburb"],
        ["Karaburma",3570,-640,"suburb"],["Vračar",1280,1150,"suburb"],
        ["Voždovac",1300,3280,"suburb"],["Savski venac",-500,1440,"suburb"],
        ["Palilula",1470,-390,"suburb"],["Blok 45",-6870,1810,"quarter"],
        ["Blok 70",-5450,1020,"quarter"],["Ada Ciganlija",-4945,2270,"quarter"],
        ["Bogoslovija",2480,-615,"quarter"],["Beograd na vodi",-864,617,"quarter"],
        ["Ušće",-2030,-1130,"quarter"],["Slavija",500,825,"quarter"],
        ["Autokomanda",502,2260,"quarter"],["Topčider",-1940,3500,"quarter"]
    ]
    used = {p[0] for p in city}|{"Beograd","Beograd (Stari grad)","Čukarica"}
    for item in load(wide/'districts.bg'):
        name,x,z,kind = item
        if name in used or not contains_xy(area,x,z):
            continue
        used.add(name)
        city.append(item)
    assert all(contains_xy(zone,x,z) for _,x,z,_ in city)
    save(city,out/'districts.bg')
    return dict(places=len(places),districts=len(city))

def blocks(wide,out):
    for key in ('s','b'):
        (out/key).mkdir(exist_ok=True)
    tiles = 0
    entries = Counter()
    shells = shops = playable = 0
    visible = zone.buffer(435)
    prepare(visible)
    for tz in range(north//TILE,south//TILE):
        for tx in range(west//TILE,east//TILE):
            # Same circle as hasTile() in src/area.ts. The margin includes the
            # diagonal half-tile, the 560 m streaming radius and a safety band.
            if zone.distance(Point((tx+.5)*TILE,(tz+.5)*TILE))>975:
                continue
            fname=f'{tx}_{tz}.bg'
            tiles+=1
            shutil.copyfile(wide/'s'/fname,out/'s'/fname)
            src = load(wide/'b'/fname)
            buildings = []
            for b in src:
                r = b[5][0] if isinstance(b[5][0],list) else b[5]
                x = tx*TILE + sum(r[::2])/(5*len(r))
                z = tz*TILE + sum(r[1::2])/(5*len(r))
                if not contains_xy(visible,x,z):
                    continue
                buildings.append(b)
                shells+=1
                playable+=int(contains_xy(zone,x,z))
                if len(b)>7 and b[7]:
                    shops+=len(b[7])
                for edge,offset,kind,plate in (b[10] if len(b)>10 else []):
                    entries[kind]+=1
                    entries['numbered']+=int(bool(plate))
            save(buildings,out/'b'/fname)
    horizon = [h for h in load(wide/'horizon.bg') if contains_xy(grid,*h[2][:2])]
    save(horizon,out/'horizon.bg')
    stats = dict(inferred_entries=entries[0],address_nodes=entries[1],entrance_nodes=entries[2],
                 numbered_entries=entries['numbered'],poi_names=shops,buildings=shells,
                 in_zone=playable,towers=len(horizon))
    save(stats,out/'buildings.json',False)
    return dict(tilePairs=tiles,buildings=playable,scenicBuildings=shells-playable,shopsWithBuffer=shops)

def cook(wide,out):
    assert wide.resolve()!=out.resolve() and not (wide/'coverage.json').exists()
    out.mkdir(parents=True,exist_ok=True)
    assert not (out/'b').exists(), 'Use a new staging directory'
    heights = np.frombuffer(gzip.decompress((wide/'terrain.bin').read_bytes()),dtype='<u2')
    heights = heights.reshape((1+(Z1-Z0)//16,1+(X1-X0)//16))
    trimmed = heights[(north-Z0)//16:1+(south-Z0)//16,(west-X0)//16:1+(east-X0)//16]
    assert trimmed.shape==(rows,columns)
    (out/'terrain.bin').write_bytes(gzip.compress(trimmed.tobytes(),mtime=0))
    save({k:clip_polygons(v) for k,v in load(wide/'outline.bg').items()},out/'outline.bg')
    prepare(zone)
    stats=dict(ring=spec['ring'],grid=dict(**bounds,columns=columns,rows=rows),areaKm2=round(zone.area*1e-6,5))
    for process in (road_network,place_index,blocks):
        result=process(wide,out)
        stats.update(result)
        print(result,flush=True)
    save(stats,out/'coverage.json',False)
    notice=(wide/'README.txt').read_text()
    notice=re.sub(r'Tile names are X_Z\.bg.*?each side\.',
        'Tile names are X_Z.bg. Tiles measure 512 m on each side.\n'
        'coverage.json gives the exact service perimeter in projected metres and\n'
        'the bounds of the scenery grid. Only tiles near that zone are stored.\n'
        'A strip of scenery and roads continues past the playable boundary so\n'
        'that landmarks and moving traffic stay visible in the distance.',notice,flags=re.S)
    notice=notice.replace('1409 columns and 1281 rows',f'{columns} columns and {rows} rows')
    if '../landmarks/credits.txt' not in notice:
        notice=notice.replace('Additional art and sound\n\n',
            'Additional art and sound\n\n'
            'Modelled streets in central Belgrade, Dorćol and Novi Beograd follow the\n'
            'same OpenStreetMap survey. Visual references include public KartaView and\n'
            'Panoramax photographs. For details, see ../landmarks/credits.txt.\n\n')
    (out/'README.txt').write_text(notice)
    print(f'Playable polygon {zone.area/1e6:.2f} km². Terrain {columns} × {rows}.',flush=True)
    # Repaint from the source vectors at a finer ground resolution to keep
    # distant buildings, the shoreline and the generated road grid registered.
    import horizon
    horizon.X0,horizon.Z0,horizon.w,horizon.h=west,north,east-west,south-north
    horizon.PUBLIC=out
    # Keep roughly the original ground resolution as the city grows east.
    horizon.res=4096
    horizon.far()

if __name__=='__main__':
    args=argparse.ArgumentParser(description=__doc__)
    args.add_argument('wide',type=Path)
    args.add_argument('output',type=Path)
    opts=args.parse_args()
    cook(opts.wide,opts.output)
