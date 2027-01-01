"""Lay out the runways, taxiways and aprons of Aerodrom Nikola Tesla.

   python scripts/airport/airfield.py survey SOURCE   # OSM extract -> src/airport/airfield.json
   python scripts/airport/airfield.py install         # pave and level public/map

The airfield is paved like a road: level with the asphalt of the service roads
that cross it, with grass a kerb's height above it. `install` edits the finished
tiles, so it runs after strip.py and after any other pass that writes tiles or
heights. Paving twice gives the same tiles. The ground is levelled only once,
which coverage.json records.
"""
import gzip, json, math, sys
from pathlib import Path
import numpy as np
import shapely as sh
from shapely import LineString, Polygon, box
from shapely.ops import unary_union
sys.path.insert(0, str(Path(__file__).parent))
from strip import MAP, ROOT, TILE, STEP, WEST, NORTH, SOUTH, load, save

DATA = ROOT/'src/airport/airfield.json'
RUNWAY, SHOULDER, TAXIWAY = 45, 3.5, 24
AREA = (-14500, -2700, -9500, 800)

def pieces(g):
    if g.geom_type == 'Polygon':
        if g.area > .1: yield g
    else:
        for q in getattr(g, 'geoms', []): yield from pieces(q)

def lines(g):
    if g.geom_type in ('LineString', 'LinearRing'):
        if g.length > .06: yield g
    else:
        for q in getattr(g, 'geoms', []): yield from lines(q)

def survey(source):
    import osmium
    runways, taxiways, aprons, airside = [], [], [], None
    found = {}
    for file in sorted(Path(source).glob('*.osm.pbf')):
        for o in osmium.FileProcessor(str(file)).with_locations().with_filter(osmium.filter.KeyFilter('aeroway')):
            if o.is_way(): found[o.id] = ({t.k: t.v for t in o.tags}, [((n.lon-20.46)*79100, (44.81-n.lat)*111130) for n in o.nodes if n.location.valid()])
    for i, (tags, pts) in found.items():
        if i == 238163974: airside = Polygon(pts).simplify(4)
        if len(pts) < 2 or not all(AREA[0] < x < AREA[2] and AREA[1] < z < AREA[3] for x, z in pts): continue
        kind = tags['aeroway']
        if kind == 'runway':
            a, b = sorted((pts[0], pts[-1]))
            runways.append((tags['ref'], a, b, tags.get('runway') == 'displaced_threshold'))
        elif kind == 'taxiway': taxiways.append((tags.get('ref', ''), pts))
        elif kind == 'apron': aprons.append(Polygon(pts).buffer(0))
    # The part before a displaced threshold is a way of its own.
    whole = []
    for ref in sorted({r[0] for r in runways}):
        parts = sorted(r[1:] for r in runways if r[0] == ref); a, b = parts[0][0], parts[-1][1]
        shift = [round(math.dist(p[0], p[1])) if p[2] else 0 for p in (parts[0], parts[-1])]
        assert abs(sum(math.dist(p[0], p[1]) for p in parts)-math.dist(a, b)) < 2, ref
        whole.append((ref, a, b, shift))
    runways = whole
    strips = [LineString([a, b]).buffer(RUNWAY/2+SHOULDER, cap_style='flat') for _, a, b, _ in runways]
    # The ends of the runways have a paved turning pad and a blast pad.
    pads = [LineString([a, b]).buffer(RUNWAY/2+SHOULDER, cap_style='square') for _, a, b, _ in runways]
    ways = [LineString(p).buffer(TAXIWAY/2, join_style='round') for _, p in taxiways]
    field = unary_union(strips+pads+ways+aprons)
    # The aprons reach the walls of the terminal and the hangars.
    walls = unary_union([Polygon(pts).buffer(0) for tags, pts in found.values() if tags['aeroway'] in ('terminal', 'hangar') and len(pts) > 3])
    paved = unary_union(aprons)
    field = field.union(paved.union(walls).buffer(24).buffer(-24).intersection(paved.buffer(40)))
    # Wide fillets where taxiways meet, and no slivers of grass.
    field = field.buffer(9, quad_segs=5).buffer(-9, quad_segs=5).simplify(.2)
    ground = []
    for p in pieces(field):
        holes = [r for r in p.interiors if Polygon(r).area > 150]
        ground.append([[[round(x, 1), round(z, 1)] for x, z in list(r.coords)[:-1]] for r in (p.exterior, *holes)])
    r1 = lambda pts: [[round(x, 1), round(z, 1)] for x, z in pts]
    data = dict(runways=[dict(ref=ref, a=r1([a])[0], b=r1([b])[0], width=RUNWAY, shift=shift) for ref, a, b, shift in runways],
        taxiways=[dict(ref=ref, line=r1(LineString(p).simplify(.05).coords)) for ref, p in taxiways], ground=ground, airside=r1(list(airside.exterior.coords)[:-1]))
    DATA.write_text(json.dumps(data, separators=(',', ':'), ensure_ascii=False)+'\n')
    print(len(runways), 'runways,', len(taxiways), 'taxiways,', len(aprons), 'aprons,', len(ground), 'paved parts,', round(field.area/1e4), 'ha,', sum(len(r) for g in ground for r in g), 'points')

def shape():
    return sh.make_valid(unary_union([Polygon(g[0], g[1:]) for g in json.loads(DATA.read_text())['ground']]))

def pave(field):
    flat = lambda pts, ox, oz: [v for x, z in pts for v in (round((x-ox)*10), round((z-oz)*10))]
    def brief(p, ox, oz):
        loops = [flat(list(r.coords)[:-1], ox, oz) for r in (p.exterior, *p.interiors)]
        return loops[0] if len(loops) == 1 else loops
    def solid(s, ox, oz):
        loops = [s] if not isinstance(s[0], list) else s
        loops = [[(ox+r[i]/10, oz+r[i+1]/10) for i in range(0, len(r), 2)] for r in loops if len(r) >= 6]
        return sh.make_valid(Polygon(loops[0], loops[1:])) if loops else Polygon()
    x0, z0, x1, z1 = field.bounds; n = 0
    for tx in range(math.floor(x0/TILE), math.floor(x1/TILE)+1):
        for tz in range(math.floor(z0/TILE), math.floor(z1/TILE)+1):
            ox, oz = tx*TILE, tz*TILE; cell = box(ox, oz, ox+TILE, oz+TILE)
            local = field.intersection(cell)
            if local.is_empty: continue
            path = MAP/f's/{tx}_{tz}.bg'; data = load(path)
            # Paved in the control map too, so that nothing grows on it. It also
            # tells which tiles are done.
            ground = [[7, brief(p, ox, oz)] for p in pieces(field.intersection(box(ox-8, oz-8, ox+TILE+8, oz+TILE+8)))]
            if all(g in data[2] for g in ground): continue
            cover = {row[0]: [solid(s, ox, oz) for s in row[1:]] for row in data[0]}
            street = []
            for i in range(256):
                q = box(ox+i%16*32, oz+(i>>4)*32, ox+i%16*32+32, oz+(i>>4)*32+32)
                if i in cover: street.append(q.difference(unary_union(cover[i])))
                if not local.intersects(q): continue
                cut = local.intersection(q)
                if cut.area < .05: continue
                rest = [p for s in cover.get(i, [q]) for p in pieces(sh.set_precision(s.difference(cut), .05)) if p.area > .12]
                cover[i] = rest
            data[0] = [[i, *[brief(p, ox, oz) for part in cover[i] for p in pieces(part)]] for i in sorted(cover)]
            old = unary_union(street) if street else Polygon()
            # A kerb that now lies inside the paving goes. The edge of the paving
            # takes its place wherever no street runs into it.
            inner = field.buffer(-.08)
            keep = [g for e in data[1] for g in lines(LineString([(ox+e[i]/10, oz+e[i+1]/10) for i in range(0, len(e), 2)]).difference(inner)) if g.length > .15]
            rim = field.boundary.intersection(cell).difference(old.buffer(-.08))
            if keep: rim = rim.difference(unary_union(keep).buffer(.12))
            rim = sh.line_merge(rim) if rim.geom_type != 'LineString' else rim
            data[1] = [flat(g.coords, ox, oz) for g in [*keep, *(g for g in lines(rim) if g.length > .3)]]
            data[2] += ground
            # Trees and furniture of the survey do not stand on a runway.
            data[4] = [p for p in data[4] if not field.contains(sh.Point(ox+p[1]/10, oz+p[2]/10))]
            save(data, path); n += 1
    print('paved', n, 'tiles')

def level(field, stats):
    from rasterio.features import rasterize
    from rasterio import Affine
    from scipy.ndimage import gaussian_filter, distance_transform_edt
    g = stats['grid']; h = np.frombuffer(gzip.decompress((MAP/'terrain.bin').read_bytes()), '<u2').reshape(g['rows'], g['columns']).astype(float)
    x0, z0, x1, z1 = field.bounds; m = 40
    a, b = int((x0-g['west'])//STEP)-m, int((x1-g['west'])//STEP)+m; c, d = int((z0-g['north'])//STEP)-m, int((z1-g['north'])//STEP)+m
    part = h[c:d, a:b]
    at = Affine(STEP, 0, g['west']+a*STEP-STEP/2, 0, STEP, g['north']+c*STEP-STEP/2)
    paved = rasterize([field.buffer(12)], out_shape=part.shape, transform=at, all_touched=True).astype(bool)
    smooth = gaussian_filter(part, 7)
    # Along a runway the slope changes slowly, so level those once more.
    far = distance_transform_edt(~paved)*STEP
    t = np.clip(1-far/90, 0, 1); t = t*t*(3-2*t)
    new = part+(smooth-part)*t
    print('levelled: moved by up to', round(np.abs(new-part).max()), 'cm; from', round(new[paved].min()/100+60, 1), 'to', round(new[paved].max()/100+60, 1), 'm')
    h[c:d, a:b] = new
    (MAP/'terrain.bin').write_bytes(gzip.compress(np.round(h).astype('<u2').tobytes(), compresslevel=9, mtime=0))
    from PIL import Image, ImageDraw
    # The view from far off, at twice the size for clean edges.
    img = Image.open(MAP/'terrain-old.webp').convert('RGB'); n = img.width; k = 2
    kx, kz = n/(g['east']-g['west']), n/(g['south']-g['north'])
    px0, pz0, px1, pz1 = int((x0-g['west'])*kx)-2, int((z0-g['north'])*kz)-2, int((x1-g['west'])*kx)+3, int((z1-g['north'])*kz)+3
    over = img.crop((px0, pz0, px1, pz1)).resize(((px1-px0)*k, (pz1-pz0)*k), Image.BICUBIC); ctx = ImageDraw.Draw(over)
    to = lambda r: [(((x-g['west'])*kx-px0)*k, ((z-g['north'])*kz-pz0)*k) for x, z in r.coords]
    for p in pieces(field):
        mask = Image.new('L', over.size, 0); q = ImageDraw.Draw(mask); q.polygon(to(p.exterior), fill=255)
        for r in p.interiors: q.polygon(to(r), fill=0)
        over.paste('#6d6e6b', mask=mask)
    img.paste(over.resize((px1-px0, pz1-pz0), Image.LANCZOS), (px0, pz0)); img.save(MAP/'terrain-old.webp', quality=88, method=5)

def install():
    stats = json.loads((MAP/'coverage.json').read_text())
    assert stats['grid']['west'] == WEST, 'Run strip.py merge first'
    field = shape(); pave(field)
    if not stats.get('airfield'):
        level(field, stats); stats['airfield'] = round(field.area/1e6, 3)
        (MAP/'coverage.json').write_text(json.dumps(stats, separators=(',', ':')))

if __name__ == '__main__':
    what, *rest = sys.argv[1:]
    dict(survey=survey, install=install)[what](*rest)
