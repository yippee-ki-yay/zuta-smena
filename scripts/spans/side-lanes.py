"""Move four yard lanes out of the side of the bridges beside them.

The map draws the car park lane 732611222 under the edge of the ramp 41311953
and the lane 1541249122 under that of Vojvodjanska (1525707066), about 3.4 m
from the middle of each. The body of the ramp stood in the lane. Both have open
ground on their other side. The lanes 1541249121 and 236292414 only brushed the edge
of Vojvodjanska and of Bulevar vojvode Misica (914680983). The new courses are
estimates.

  .venv/bin/python scripts/spans/side-lanes.py

Run once after the normal kerb pass, and portals.mjs after it.
"""
import gzip, json, subprocess, sys
from pathlib import Path
from shapely import LineString

ROOT = Path(__file__).resolve().parents[2]
MAP = ROOT / 'public/map'
# Decimetres, like the map.
MOVED = {
    732611222: [-7672, 12910, -7690, 12948, -7689, 12980, -7679, 12999, -7666, 13010, -7253, 13307, -7232, 13314, -7209, 13314, -7186, 13309, -7152, 13291],
    1541249121: [-115195, 13666, -115366, 13672, -115485, 13681, -115560, 13682, -115785, 13722, -116211, 13808, -116398, 13845],
    236292414: [-19527, 28346, -19626, 28222, -19724, 28133, -20052, 27891, -20558, 27587, -20826, 27424, -20997, 27325, -21182, 27219, -21281, 27164, -21482, 27048, -21568, 27003, -21769, 26900, -21793, 26888],
    1541249122: [-117829, 14199, -117632, 14130, -117561, 14111, -117458, 14085, -117282, 14038, -117166, 13994, -117027, 13964, -116662, 13893],
}
# The side streets that start at the lanes by Vojvodjanska begin at their new places.
JOINED = {
    475553753: ([-117022, 13989], [-117027, 13964]),
    475553754: ([-116209, 13818], [-116211, 13808]),
    475553755: ([-115784, 13730], [-115785, 13722]),
}

names, ways, signals = json.loads(gzip.decompress((MAP / 'roads.bg').read_bytes()))
by_id = {w[0]: w for w in ways}
if all(by_id[i][8] == line for i, line in MOVED.items()):
    sys.exit('The lanes are already moved.')
strip = lambda line, width: list(LineString([(x / 10, z / 10) for x, z in zip(line[::2], line[1::2])]).buffer(width / 20, quad_segs=6).exterior.coords)
sites = []
for oid, line in MOVED.items():
    way = by_id[oid]
    assert way[8][:2] == line[:2] and not way[9]
    sites.append({'road': oid, 'with': None, 'fill': strip(line, way[4]), 'cut': strip(way[8], way[4])})
    way[8] = line
for oid, (old, new) in JOINED.items():
    way = by_id[oid]
    at = 0 if way[8][:2] == old else -2
    assert way[8][at:][:2] == old
    way[8][at:at + 2 or None] = new
path = ROOT / '.cache/side-lanes.json'
path.write_text(json.dumps(sites))
body = json.dumps([names, ways, signals], separators=(',', ':'), ensure_ascii=False).encode()
(MAP / 'roads.bg').write_bytes(gzip.compress(body, mtime=0))
subprocess.run([sys.executable, ROOT / 'scripts/kerbs.py', '--sites', path], check=True)
