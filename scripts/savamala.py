"""Reopen the three links closed for construction in the December extract.

Run once after old-map.mjs and the normal kerb pass. Work on the installed
map so we retain its other local edits and all existing road indices.
"""
import gzip
import json
import subprocess
import sys
from pathlib import Path
from shapely import LineString

ROOT = Path(__file__).resolve().parents[1]
MAP = ROOT / 'public/map'
CACHE = ROOT / '.cache'


def read(name):
    return json.loads(gzip.decompress((MAP / name).read_bytes()))


def save(name, data):
    body = json.dumps(data, separators=(',', ':'), ensure_ascii=False).encode()
    (MAP / name).write_bytes(gzip.compress(body, mtime=0))


def extract(file, ids):
    with (CACHE / file).open() as source:
        for line in source:
            if int(line[1:line.index(',')]) in ids:
                yield json.loads(line)


names, ways, signals = read('roads.bg')
by_id = {w[0]: w for w in ways}
# The west fork takes traffic into Braće Krsmanović. The narrow east
# fork remains exit-only. Allow both directions on the shared two lanes.
links = {706050479: (2, 59, 30), 23066628: (6, 64, 40), 725884940: (6, 64, 40)}
if links.keys() & by_id.keys():
    sys.exit('Savamala links already present. Start with the unpatched map.')
for oid in (390542489, 393447979):  # Braće Krsmanović and Milorada Ekmečića
    road = by_id[oid]
    assert road[3] == 2
    road[2] &= ~1
    road[5] = 1
sites = []


def add(oid, label, coords, kind, width, speed, one=False):
    flags = 128 + int(one)
    ways.append([oid, kind, flags, 1 if one else 2, width, 1, speed, names.index(label), coords, None, ''])
    line = LineString([(x / 10, z / 10) for x, z in zip(coords[::2], coords[1::2])])
    sites.append(dict(road=oid, fill=list(line.buffer(width / 20, quad_segs=6).exterior.coords), cut=None))
    return line.length


length = 0
for oid, points, tags in extract('ways.ndjson', links):
    coords = [round(v * 10) for p in points for v in p]
    label = tags['name:sr-Latn']
    if oid == 725884940:
        # The surveyed exit is tangential to the roundabout. A separate
        # entrance joins the circulating lane downstream of that exit.
        assert coords[6:8] == [-6272, -3982]
        assert not {2000000001, 2000000002} & by_id.keys()
        length += add(2000000001, label, coords[:8], 6, 45, 30, True)
        length += add(2000000002, label, [-6272, -3982, -6238, -3941, -6215, -3898, -6184, -3842], 6, 45, 30, True)
        coords = coords[6:]
    length += add(oid, label, coords, *links[oid])
assert len(sites) == len(links) + 2
# Combine the crossing and the separate stop bar 3.4 m away at Crnogorska.
signals.extend([[-6998, -5096, 3, 0], [-6398, -4082, 2, 0]])
outline = read('outline.bg')
park, = extract('areas.ndjson', {23680923})
outline['green'].append([[round(v * 10) for p in park[1][:-1] for v in p]])
stats = json.loads((MAP / 'coverage.json').read_bytes())
stats.update(ways=len(ways), intersections=len(signals), roadKm=round(stats['roadKm'] + length / 1000, 2))

# Cut only the new mouths and their connecting asphalt into the two tiles.
path = CACHE / 'savamala-kerbs.json'
path.write_text(json.dumps(sites))
subprocess.run([sys.executable, ROOT / 'scripts/kerbs.py', '--sites', path], check=True)
save('roads.bg', [names, ways, signals])
save('outline.bg', outline)
(MAP / 'coverage.json').write_text(json.dumps(stats, separators=(',', ':')))
