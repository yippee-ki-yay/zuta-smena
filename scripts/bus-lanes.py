"""Read directional transit lanes on the clipped street network.
The output is a bit mask per way, left-to-right looking along the way.
Conditional lanes have permanent road paint, so include them here too.
"""
from pathlib import Path
import json, gzip
import osmium as osm

roads = json.loads(gzip.decompress(Path('public/map/roads.bg').read_bytes()))
by_id = {a[0]:a for a in roads[1]}
lanes = {}
for w in osm.FileProcessor('.cache/serbia.osm.pbf',osm.osm.WAY):
    if w.id not in by_id: continue
    t = dict(w.tags)
    _,idx,bits,n,width,forward = by_id[w.id][:6]
    if idx<2: continue
    back = n-forward
    mask = 0
    for reverse, length in [(False,forward),(True,back)]:
        if not length: continue
        direction = ':backward' if reverse else ':forward'
        offsets = range(length-1,-1,-1) if reverse else range(back,n)
        def value(key):
            if key+direction in t: return t[key+direction]
            return '' if reverse else t.get(key,'')
        positions = (value('psv:lanes') or value('bus:lanes')).split('|')
        if len(positions)==length and 'designated' in positions:
            for k,part in zip(offsets,positions):
                if part=='designated': mask |= 1<<k
            continue
        count = value('lanes:psv') or value('lanes:bus') or value('lanes:psv:conditional')
        if count and count[0] in '1234567':
            for k in list(offsets)[-int(count[0]):]:
                mask |= 1<<k
    if mask: lanes[w.id]=mask
Path('src/busways.json').write_text(json.dumps(lanes,separators=(',',':'))+'\n')
print('Ways with a transit lane:',len(lanes))
