"""Bake Belgrade bus relations from the same OSM extract as the playable roads."""
import gzip
import json
import math
from collections import defaultdict
from pathlib import Path

import osmium

# Both directions. Pin the actual relations so variants and night services
# with the same ref cannot accidentally replace a regular service.
pairs = {
    '16': (269734, 2625734), '18': (2626208, 2626209),
    '23': (2630994, 2630995), '25': (2631225, 2631226),
    '26': (2631227, 2631228), '31': (2631236, 2631237),
    '37': (2667741, 2667742), '46': (2668876, 2668877),
    '74': (2648172, 2648173), '83': (2684328, 2684329),
    '88': (2682271, 2682272), '94': (2684330, 2684331),
    '95': (2655312, 2655313),
    '28': (2627540, 2627541),  # trolleybus, last two displays on the sheet
}
_, raw, flags = json.load(gzip.open('public/map/roads.bg'))
roads = {r[0]: r for r in raw if r[1]}
busways = json.loads(Path('src/busways.json').read_text())
platforms = {i: (x, z) for i, x, z, _ in map(json.loads, open('.cache/nodes.ndjson'))}
arms = defaultdict(list)
for road in roads.values():
    coords = road[8]
    for i in range(0, len(coords), 2):
        arms[tuple(coords[i:i+2])].extend([road[4]/20] * (1 if i in (0, len(coords)-2) else 2))
signals = {(x, z) for x, z, *_ in flags}


def path(ways):
    # Some terminus loops use depot/service ways outside the traffic graph.
    while ways[0] not in roads:
        ways.pop(0)
    while ways[-1] not in roads:
        ways.pop()
    signed, segments, keep_clear = [], [], []
    distance = 0
    for j, key in enumerate(ways):
        _, _, bits, lanes, width, forward, _, _, coords, *_ = roads[key]
        points = list(zip(coords[::2], coords[1::2]))
        if j == 0:
            nxt = roads[ways[1]][8]
            reverse = points[-1] not in (tuple(nxt[:2]), tuple(nxt[-2:]))
        else:
            reverse = points[0] != end
        if reverse:
            points.reverse()
            # Despota Stefana has a marked backward PSV lane on a one-way road.
            assert not bits & 1 or (forward < lanes and busways.get(str(key), 0) & 1), key
        assert not j or end == points[0], key
        assert bits & 1 or width >= 50, key
        end = points[-1]
        signed.append(-key if reverse else key)
        for a, b in zip(points, points[1:]):
            if len(arms[a]) >= 3 or a in signals:
                keep_clear.append((distance, 8 + max(arms[a])))
            length = math.dist(a, b)/10
            if length:
                segments.append((distance, length, a[0]/10, a[1]/10,
                                 (b[0]-a[0])/10, (b[1]-a[1])/10, j))
                distance += length
    return signed, segments, keep_clear, distance


def stops(ids, segments, keep_clear, total):
    result = []
    last = -100
    for key in ids:
        if key not in platforms:
            continue
        x, z = platforms[key]
        best = 26
        along = None
        for s, length, ax, az, dx, dz, _ in segments:
            t = max(0, min(1, ((x-ax)*dx+(z-az)*dz)/length**2))
            gap = math.hypot(x-ax-t*dx, z-az-t*dz)
            side = (dx*(z-az)-dz*(x-ax))/length
            if gap < best and side >= -1 and s+t*length > last+60:
                best, along = gap, s+t*length
        if along is None:
            continue
        # Put the front door at the pole. Shift by at most one bus length
        # to keep both ends clear of crossings, otherwise skip this stop.
        center = along-4.6
        safe = next((center+d for i in range(13) for d in (-i, i)
                     if 9 < center+d < total-9 and
                     all(abs(center+d-s) >= radius for s, radius in keep_clear)), None)
        if safe is None:
            continue
        j = next(p[6] for p in segments if p[0]+p[1] >= safe)
        start = next(p[0] for p in segments if p[6] == j)
        result.append([j, round(safe-start, 2)])
        last = along
    return result


services = {}
for r in osmium.FileProcessor('.cache/serbia.osm.pbf', osmium.osm.RELATION).with_filter(
        osmium.filter.TagFilter(('route', 'bus'), ('route', 'trolleybus'))):
    ref = r.tags.get('ref')
    if r.id not in pairs.get(ref, ()):
        continue
    ways = [m.ref for m in r.members if m.type == 'w' and m.role in ('', 'forward', 'backward')]
    ids = [m.ref for m in r.members if m.type == 'n' and m.role.startswith('platform')]
    signed, segments, clear, total = path(ways)
    calls = stops(ids, segments, clear, total)
    target = r.tags['to'].rstrip('/').split('/')[-1].replace('Насеље ', '').split(' (')[0]
    print(ref, target, round(total), 'm', len(calls), '/', len(ids))
    assert len(calls) >= len(ids)*.65
    services[r.id] = dict(ref=ref, to=target.upper(), ways=signed, stops=calls)
    if r.tags['route'] == 'trolleybus':
        services[r.id]['trolley'] = True
rows = [json.dumps(services[i], ensure_ascii=False, separators=(',', ':'))
        for pair in pairs.values() for i in pair]
Path('src/traffic/bus-routes.json').write_text('[\n'+',\n'.join(rows)+'\n]\n')
