"""Shop signs and search entries for the gray map.

   python scripts/gray/shops.py SOURCE [--dry]

Takes named shops, cafés and services from the points of OpenStreetMap and,
where that has none, from the places of Overture Maps with a confidence of at
least .7. Each goes on the wall of the nearest house within 12 m (Overture:
14 m), as in scripts/buildings.py. A house with a sign keeps the signs it has,
and a name that already hangs within 150 m is not put up twice.
"""
import re, sys, unicodedata
from collections import Counter, defaultdict
import pyarrow.parquet as pq
from gray import *

ZIP = dict(zip('АБВГДЂЕЖЗИЈКЛЉМНЊОПРСТЋУФХЦЧЏШабвгдђежзијклљмнњопрстћуфхцчџш', 'A B V G D Đ E Ž Z I J K L Lj M N Nj O P R S T Ć U F H C Č Dž Š a b v g d đ e ž z i j k l lj m n nj o p r s t ć u f h c č dž š'.split()))
latin = lambda t: t.translate(str.maketrans(ZIP))
# As in scripts/buildings.py: 0 bakery, 1 pharmacy, 2 bar, 3 grocer, 4 shop, 5 food, 6 books, 7 café, 8 services
TRADES = [(0, 'bakery pastry confectionery ice_cream'), (1, 'chemist pharmacy optician medical_supply'), (2, 'pub bar biergarten'), (7, 'cafe'),
          (3, 'greengrocer convenience supermarket butcher deli marketplace kiosk alcohol wine beverages newsagent general'),
          (5, 'restaurant fast_food food_court bistro'), (6, 'books stationery library copyshop'),
          (8, 'bank bureau_de_change post_office cinema theatre arts_centre hotel car_rental dentist doctors clinic veterinary travel_agency casino nightclub bookmaker gambling hospital')]
KIND = {k: c for c, ks in TRADES for k in ks.split()}
OVERTURE = {'restaurant': 'restaurant', 'casual_eatery': 'restaurant', 'fast_food_restaurant': 'fast_food', 'cafe': 'cafe', 'coffee_shop': 'cafe', 'bar': 'bar', 'lounge': 'bar',
            'automotive_service': 'car_repair', 'vehicle_service': 'car_repair', 'vehicle_parts_store': 'car_parts', 'auto_dealer': 'car', 'personal_or_beauty_service': 'beauty', 'personal_care_and_beauty_store': 'cosmetics',
            'hardware_home_and_garden_store': 'doityourself', 'fashion_and_apparel_store': 'clothes', 'food_and_beverage_store': 'convenience', 'convenience_store': 'convenience', 'warehouse_club_store': 'supermarket',
            'hotel': 'hotel', 'pharmacy_and_drug_store': 'pharmacy', 'dental_clinic': 'dentist', 'sporting_goods_store': 'sports', 'flowers_and_gifts_store': 'florist', 'electronics_store': 'electronics',
            'toys_and_games_store': 'toys', 'books_music_and_video_store': 'books', 'animal_and_pet_store': 'pet', 'bank_or_credit_union': 'bank', 'farmers_market': 'marketplace'}

def plain(t):
    t = unicodedata.normalize('NFD', latin(t).lower().replace('đ', 'dj'))
    return re.sub('[^a-z0-9]', '', t)
def alike(a, b): return a == b or len(min(a, b, key=len)) > 3 and (a in b or b in a)

def candidates(source):
    for r in pq.read_table(Path(source)/'nodes.parquet').to_pylist():
        t = dict(r['tags']); k = t.get('shop') or t.get('amenity') or t.get('tourism')
        name = t.get('name:sr-Latn') or latin(t.get('name', ''))
        try: level = float(t.get('level') or 0)
        except ValueError: level = 0
        if not k or not name or level: continue
        c = KIND.get(k, 4 if 'shop' in t and k not in ('vacant', 'no', 'mall', 'erotic', 'closed') else -1)
        x, z = project(r['min_lon'], r['min_lat'])
        if c >= 0 and gray(x, z): yield 'osm', x, z, name, c, k, 12
    for r in sorted(pq.read_table(Path(source)/'place.parquet', columns=['id', 'geometry', 'confidence', 'names', 'basic_category', 'operating_status']).to_pylist(), key=lambda r: (-r['confidence'], r['id'])):
        k = OVERTURE.get(r['basic_category'])
        if not k or r['confidence'] < .7 or r['operating_status'] not in (None, 'open') or not r['names']: continue
        g = sh.from_wkb(r['geometry']); x, z = project(g.x, g.y)
        name = re.split(r'\s[-–|•]\s|,', latin(r['names']['primary']))[0].strip()
        # Signs carry a short name in the Latin alphabet.
        if gray(x, z) and 2 < len(name) <= 30 and re.fullmatch(r"[\w\s.&'’!+-]+", name) and not re.search(r'\d{4}|\bwww|\.(com|rs)', name): yield 'overture', x, z, name, KIND.get(k, 4), k, 14

def main(source, dry):
    have = houses(); solid = [h for _, h in have]; tree = STRtree(solid); streets = Streets(ground=True)
    signs = defaultdict(list)
    for b, g in have:
        if len(b) > 7 and b[7]:
            for s in b[7]: signs[math.floor(g.centroid.x/150), math.floor(g.centroid.y/150)].append((g.centroid.x, g.centroid.y, plain(s[3])))
    stats, new, listed = Counter(), defaultdict(list), []
    for src, x, z, name, c, trade, reach in candidates(source):
        pt = Point(x, z); key = plain(name); i, j = math.floor(x/150), math.floor(z/150)
        if any(alike(key, n) and math.hypot(u-x, v-z) < 150 for a in (-1, 0, 1) for b in (-1, 0, 1) for u, v, n in signs[i+a, j+b]): stats[src, 'known'] += 1; continue
        near = [k for k in tree.query(pt, predicate='dwithin', distance=reach) if solid[k].area > 28 and solid[k].area < 24000 and not (have[k][0][4] & 12)]
        if not near: stats[src, 'no house'] += 1; continue
        k = min(near, key=lambda k: solid[k].distance(pt)); b, g = have[k]
        if len(b) > 7 and b[7] or len(new[k]) > 1: stats[src, 'taken'] += 1; continue
        ring = [q for q in pts(rings(b[5])[0], math.floor(g.centroid.x/TILE)*TILE, math.floor(g.centroid.y/TILE)*TILE)]
        best = None
        for e, (p, q) in enumerate(zip(ring, ring[1:]+ring[:1])):
            l = math.dist(p, q)
            if l < 3: continue
            m = ((p[0]+q[0])/2, (p[1]+q[1])/2); out = Point(m[0]+(q[1]-p[1])/l*1.4, m[1]-(q[0]-p[0])/l*1.4)
            if len(tree.query(out, predicate='within')) or any(s[0] == e for s in new[k]): continue
            # The wall by the street, or else the one by the mapped point.
            road = streets.tree.query_nearest(out, max_distance=45, return_distance=True)[1]
            score = (road[0] if len(road) else 45)+LineString([p, q]).distance(pt)*.5-min(l, 9)*.4
            if best is None or score < best[0]: best = (score, e)
        if not best: stats[src, 'no wall'] += 1; continue
        new[k].append([best[1], 500, c, name[:48], trade[:40]]); signs[i, j].append((x, z, key)); stats[src, 'new'] += 1
        listed.append([name[:48], trade.replace('_', ' ').capitalize(), round(x), round(z)])
    print(dict(stats))
    if dry: print([(n[3], n[4]) for v in new.values() for n in v][::11]); return
    ids = {have[k][0][0]: v for k, v in new.items() if v}
    for p, tx, tz in tiles('b'):
        data = load(p); hit = False
        for b in data:
            if b[0] not in ids: continue
            hit = True
            while len(b) < 10: b.append([0, '', 0][len(b)-7])
            b[7] = ids[b[0]]
        if hit: save(data, p)
    old = load(MAP/'places-old.bg'); known = {(n.casefold(), round(x/65), round(z/65)) for n, _, x, z in old}
    old += [q for q in listed if (q[0].casefold(), round(q[2]/65), round(q[3]/65)) not in known]
    save(old, MAP/'places-old.bg')

if __name__ == '__main__': main(sys.argv[1], '--dry' in sys.argv)
