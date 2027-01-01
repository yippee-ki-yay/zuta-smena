"""List streets of the strip that run through a mapped house."""
import json, sys
from pathlib import Path
from shapely import LineString, Polygon, STRtree
sys.path.insert(0, str(Path(__file__).parent))
from strip import MAP, SEAM, TILE, WEST, load

def houses():
    for p in sorted((MAP/'b').glob('-*.bg')):
        tx, tz = map(int, p.stem.split('_'))
        if tx*TILE >= SEAM: continue
        for b in load(p):
            r = b[5][0] if isinstance(b[5][0], list) else b[5]
            holes = b[5][1:] if isinstance(b[5][0], list) else []
            at = lambda r: [(tx*TILE+r[i]/10, tz*TILE+r[i+1]/10) for i in range(0, len(r), 2)]
            yield b, Polygon(at(r), [at(h) for h in holes]).buffer(0), (tx, tz)

def found(margin=0):
    names, ways, _ = load(MAP/'roads.bg'); H = list(houses()); tree = STRtree([h[1] for h in H])
    for w in ways:
        if min(w[8][::2]) >= SEAM*10 or w[2] & 4: continue
        line = LineString([(w[8][i]/10, w[8][i+1]/10) for i in range(0, len(w[8]), 2)])
        band = line.buffer(w[4]/20+margin, cap_style='flat')
        for k in tree.query(band, predicate='intersects'):
            a = band.intersection(H[k][1]).area
            if a > .5: yield w, names[w[7]], H[k], a, line.intersection(H[k][1]).length

if __name__ == '__main__':
    rows = list(found())
    for w, name, (b, p, t), a, l in sorted(rows, key=lambda r: -r[3])[:60]:
        c = p.representative_point(); print(w[0], w[1], 'deck' if w[2] & 2 else '', name, 'x house', b[0], b[1], 'area', round(a, 1), 'line', round(l, 1), 'at', round(c.x), round(c.y))
    print(len(rows), 'overlaps')
