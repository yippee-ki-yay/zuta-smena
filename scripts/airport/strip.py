"""Carry the gray map west to Aerodrom Nikola Tesla and Surčin.

   python scripts/airport/strip.py compile SOURCE STAGE   # OSM extract + DEM -> STAGE
   python scripts/airport/strip.py check STAGE            # compare the overlap with public/map
   python scripts/airport/strip.py merge STAGE            # install into public/map

SOURCE holds serbia.osm.pbf and dem.tif. The strip goes through the same
compilers as the rest of the map (extract, network, tiles, buildings, places).
It overlaps the old west edge by 1 km. That part is never installed: `check`
uses it to prove that both halves come from the same rules. Existing streets,
houses and heights always win, so merging twice changes nothing, and the pass
can run again on any newer build of public/map.
"""
import gzip, json, math, os, sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
WEST, SEAM, OVERLAP = -15360, -12288, 1024
NORTH, SOUTH, TILE, STEP = -8192, 12288, 512, 16
MAP = ROOT/'public/map'
# Place nodes are not in a cut-out of ways. These two are OSM node 1531134087
# and the middle of the airport's own streets.
LABELS = [['Surčin', -15016, 2107, 'town'], ['Aerodrom Nikola Tesla', -13420, -1010, 'quarter']]

def load(p): return json.loads(gzip.decompress(Path(p).read_bytes()))
def save(data, p):
    text = json.dumps(data, separators=(',', ':'), ensure_ascii=False, allow_nan=False)
    p = Path(p)
    if p.exists() and gzip.decompress(p.read_bytes()).decode() == text: return
    p.write_bytes(gzip.compress(text.encode(), compresslevel=9, mtime=0))

def compile(source, stage):
    stage = Path(stage).resolve(); source = Path(source).resolve()
    (stage/'.cache').mkdir(parents=True, exist_ok=True)
    (stage/'public/map').mkdir(parents=True, exist_ok=True)
    for name in ('serbia.osm.pbf', 'dem.tif'):
        if not (stage/'.cache'/name).exists(): os.symlink(source/name, stage/'.cache'/name)
    if not (stage/'src').exists(): os.symlink(ROOT/'src', stage/'src')
    os.chdir(stage); sys.path.insert(0, str(ROOT/'scripts')); sys.argv = sys.argv[:1]
    import extract
    extract.X0, extract.X1, extract.Z0, extract.Z1 = WEST, SEAM+OVERLAP, NORTH, SOUTH
    extract.within = lambda p: p.valid() and 20.262 < p.lon < 20.319 and 44.692 < p.lat < 44.890
    import geography, importlib
    extract.main()
    importlib.import_module('entrance-nodes').within = extract.within
    importlib.import_module('entrance-nodes').main()
    import network
    network.prepare(network.topography())
    import buildings; buildings.build()
    import places; places.gazetteer(places.turn_rules())
    import tiles
    tiles.gather(); (geography.PUBLIC/'s').mkdir(exist_ok=True)
    n = 0
    for tx in range(WEST//TILE, (SEAM+OVERLAP)//TILE):
        for tz in range(NORTH//TILE, SOUTH//TILE): n += tiles.compile((tx, tz))
    print('surface features', n)
    import horizon
    horizon.res = 1024; horizon.w = SEAM+OVERLAP-WEST
    # Square metres per pixel must match both ways, so draw into a tall image.
    draw(horizon)

def draw(horizon):
    """horizon.far() for a strip that is not square."""
    from PIL import Image
    scale = 4096/(10240-WEST)          # pixels per metre, east to west, of the new image
    w, h = SEAM+OVERLAP-WEST, SOUTH-NORTH
    size = (round(w*scale)*2, round(h*scale)*2)
    new = Image.new
    horizon.point = lambda x, z: (round((x-WEST)*(size[0]-1)/w), round((z-NORTH)*(size[1]-1)/h))
    horizon.res, horizon.w = size[0], w
    Image.new = lambda mode, _, fill: new(mode, size, fill)
    try: horizon.far()
    finally: Image.new = new

def terrain(p, columns):
    import numpy as np
    return np.frombuffer(gzip.decompress(Path(p).read_bytes()), '<u2').reshape(-1, columns)

def check(stage):
    import numpy as np
    stage = Path(stage)/'public/map'
    area = json.loads((MAP/'coverage.json').read_text())['grid']
    ours, theirs = terrain(stage/'terrain.bin', (SEAM+OVERLAP-WEST)//STEP+1), terrain(MAP/'terrain.bin', area['columns'])
    a = (SEAM-WEST)//STEP; b = (SEAM-area['west'])//STEP
    for n in (1, 16, 32):
        d = np.abs(ours[:, a:a+n].astype(int)-theirs[:, b:b+n])
        print(f'terrain, first {n} columns at the seam: median {np.median(d)} cm, 99% {np.percentile(d, 99):.0f} cm, worst {d.max()} cm')
    names, ways, signs = load(stage/'roads.bg'); names0, ways0, signs0 = load(MAP/'roads.bg')
    old = {w[0]: w for w in ways0}; tally = Counter()
    for w in ways:
        inner = [x for x in w[8][::2] if SEAM*10+200 < x < (SEAM+OVERLAP)*10-200]
        if not inner: continue
        o = old.get(w[0])
        if not o: tally['new'] += 1; continue
        same = [k for k, (p, q) in enumerate(zip(w[:7], o[:7])) if p != q]+[8]*(w[8] != o[8])+[7]*(names[w[7]] != names0[o[7]])
        tally['same' if not same else f'differs {same}'] += 1
    here = {w[0] for w in ways}
    tally['lost'] = sum(1 for i, w in old.items() if i not in here and all(SEAM*10+200 < x < (SEAM+OVERLAP)*10-200 for x in w[8][::2]))
    print('ways', dict(tally))
    tally = Counter()
    for f in sorted((stage/'b').iterdir()):
        if int(f.name.split('_')[0])*TILE < SEAM: continue
        o = {b[0]: b for b in load(MAP/'b'/f.name)}
        n = {b[0]: b for b in load(f)}
        tally['houses'] += len(o); tally['same outline'] += sum(i in n and n[i][5] == b[5] for i, b in o.items())
        tally['missing'] += len(o.keys()-n.keys()); tally['new'] += len(n.keys()-o.keys())
        s, t = load(stage/'s'/f.name), load(MAP/'s'/f.name)
        for k, what in enumerate(('squares', 'kerbs', 'areas', 'paths', 'points')): tally[what+' old'] += len(t[k]); tally[what+' ours'] += len(s[k])
    print('tiles', dict(tally))

def merge(stage):
    stage = Path(stage)/'public/map'
    stats = json.loads((MAP/'coverage.json').read_text())
    fresh = stats['grid']['west'] != WEST
    assert not fresh or stats['grid']['west'] == SEAM, stats['grid']
    # Streets. A way that already crosses the seam is there in full.
    names, ways, signs = load(MAP/'roads.bg'); names1, ways1, signs1 = load(stage/'roads.bg')
    index = {n: i for i, n in reversed(list(enumerate(names)))}
    known = {w[0] for w in ways}; added = 0
    for w in ways1:
        if w[0] in known or not any(x < SEAM*10 for x in w[8][::2]): continue
        label = names1[w[7]]
        if label not in index: index[label] = len(names); names.append(label)
        w[7] = index[label]; ways.append(w); added += 1
    nodes = {p for w in ways for p in zip(w[8][::2], w[8][1::2])}
    lit = {tuple(s[:2]) for s in signs}
    signs += [s for s in signs1 if s[0] < SEAM*10 and tuple(s[:2]) not in lit and tuple(s[:2]) in nodes]
    save([names, ways, signs], MAP/'roads.bg')
    ids = {w[0] for w in ways}
    rules = load(MAP/'turns.bg'); seen = {tuple(r) for r in rules}
    rules += [r for r in load(stage/'turns.bg') if r[1] < SEAM*10 and tuple(r) not in seen and tuple(r[1:3]) in nodes and {r[0], r[3]} <= ids]
    save(rules, MAP/'turns.bg')
    # Tiles
    houses = 0
    for tx in range(WEST//TILE, SEAM//TILE):
        for tz in range(NORTH//TILE, SOUTH//TILE):
            for kind in 'bs':
                p = f'{kind}/{tx}_{tz}.bg'
                data = load(stage/p); save(data, MAP/p)
                if kind == 'b': houses += len(data)
    # Records and outlines
    def extend(name, keep, key=json.dumps):
        old = load(MAP/name); have = {key(a) for a in old}
        new = [a for a in load(stage/name) if keep(a) and key(a) not in have]
        save(old+new, MAP/name); return len(old)+len(new)
    old = load(MAP/'places-old.bg'); have = {json.dumps(a, ensure_ascii=False) for a in old}
    found = [*load(stage/'places.bg'), *([name, 'District', x, z] for name, x, z, _ in LABELS)]
    old += [p for p in found if WEST < p[2] < SEAM and NORTH < p[3] < SOUTH and json.dumps(p, ensure_ascii=False) not in have]
    save(old, MAP/'places-old.bg'); places = len(old)
    labels = load(MAP/'districts.bg'); have = {d[0] for d in labels}
    labels += [d for d in [*load(stage/'districts.bg'), *LABELS] if d[1] < SEAM and d[0] not in have]; save(labels, MAP/'districts.bg')
    extend('horizon.bg', lambda t: sum(t[2][::2])/len(t[2][::2]) < SEAM, key=lambda t: str(t[0]))
    outline = load(MAP/'outline.bg'); mine = load(stage/'outline.bg')
    if fresh:
        from shapely import Polygon, box, make_valid
        zone = box(WEST, NORTH, SEAM, SOUTH)
        for kind in outline:
            for loops in mine.get(kind, []):
                rings = [list(zip(r[::2], r[1::2])) for r in loops if len(r) >= 6]
                if not rings: continue
                p = make_valid(Polygon([(x/10, z/10) for x, z in rings[0]], [[(x/10, z/10) for x, z in r] for r in rings[1:]])).intersection(zone)
                for g in getattr(p, 'geoms', [p]):
                    if g.geom_type != 'Polygon' or g.area < 1: continue
                    outline[kind].append([[round(v*10) for q in list(r.coords)[:-1] for v in q] for r in (g.exterior, *g.interiors)])
        save(outline, MAP/'outline.bg')
        heights(stage, stats['grid']); ground(stage)
    # Totals
    stats['grid'] = dict(west=WEST, east=stats['grid']['east'], north=NORTH, south=SOUTH, columns=(stats['grid']['east']-WEST)//STEP+1, rows=(SOUTH-NORTH)//STEP+1)
    tiles = sorted((MAP/'b').glob('*.bg'))
    count = sum(len(load(p)) for p in tiles)
    stats.update(ways=len(ways), intersections=len(signs), turnRules=len(rules), tilePairs=len(tiles), allBuildings=count, oldPlaces=places)
    (MAP/'coverage.json').write_text(json.dumps(stats, separators=(',', ':')))
    if fresh:
        totals = json.loads((MAP/'buildings.json').read_text()); totals['buildings'] += houses
        (MAP/'buildings.json').write_text(json.dumps(totals, separators=(',', ':')))
    setback(ways)
    area = ROOT/'src/area.json'; text = area.read_text()
    area.write_text(text.replace(f'"whole": {{"west": {SEAM},', f'"whole": {{"west": {WEST},'))
    print(f'{added} streets, {houses} houses, {len(ways)} ways, {places} old places, {len(tiles)} tiles')

def setback(ways):
    """Houses drawn over a street of the strip step back, like those in the city."""
    import subprocess
    strips = []
    for w in ways:
        if min(w[8][::2]) >= SEAM*10 or w[2] & 4: continue
        p = [(x/10, z/10) for x, z in zip(w[8][::2], w[8][1::2])]
        strips += [[*a, *b, w[4]/20+.35] for a, b in zip(p, p[1:]) if min(a[0], b[0]) < SEAM]
    (ROOT/'.cache').mkdir(exist_ok=True)
    (ROOT/'.cache/setbacks.json').write_text(json.dumps(dict(keep=[], strips=strips)))
    subprocess.run([sys.executable, ROOT/'scripts/setbacks.py'], check=True)

def heights(stage, area):
    """Old samples stay. The strip meets them over 480 m, without a step."""
    import numpy as np
    theirs = terrain(MAP/'terrain.bin', area['columns']); ours = terrain(stage/'terrain.bin', (SEAM+OVERLAP-WEST)//STEP+1)
    n = (SEAM-WEST)//STEP
    left = ours[:, :n].astype(float)
    step = theirs[:, 0].astype(float)-ours[:, n]
    t = np.clip((np.arange(n)-(n-30))/30, 0, 1); left += step[:, None]*(t*t*(3-2*t))
    whole = np.hstack([np.round(left).astype('<u2'), theirs]).astype('<u2')
    (MAP/'terrain.bin').write_bytes(gzip.compress(whole.tobytes(), compresslevel=9, mtime=0))

def ground(stage):
    """terrain-old.webp covers the whole map, so it has to be laid out again."""
    from PIL import Image
    n = 4096; east = 10240; scale = n/(east-WEST)
    old = Image.open(MAP/'terrain-old.webp').convert('RGB'); add = Image.open(stage/'terrain-far.webp').convert('RGB')
    seam = round((SEAM-WEST)*scale)
    out = Image.new('RGB', (n, n))
    w = (SEAM+OVERLAP-WEST)*scale
    out.paste(add.resize((round(w), n), Image.LANCZOS), (0, 0))
    k = (east-SEAM)/n     # metres per pixel of the old image
    part = old.transform((n-seam, n), Image.AFFINE, ((1/scale)/k, 0, (seam/scale+WEST-SEAM)/k, 0, 1, 0), Image.BICUBIC)
    out.paste(part, (seam, 0))
    out.save(MAP/'terrain-old.webp', quality=85, method=5)

if __name__ == '__main__':
    what, *rest = sys.argv[1:]
    dict(compile=compile, check=check, merge=merge)[what](*rest)
