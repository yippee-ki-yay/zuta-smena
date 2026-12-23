"""Keep public building entrances, address labels and street name tags from the same OSM extract."""
from collections import Counter
import osmium as osm
import json
from extract import CACHE, within, project

def main():
    f=CACHE/'serbia.osm.pbf'
    counts=Counter()
    nodes=osm.FileProcessor(str(f),osm.osm.NODE).with_filter(osm.filter.KeyFilter('entrance','addr:housenumber','door'))
    with (CACHE/'entrances.ndjson').open('w') as out:
        for o in nodes:
            if not within(o.location):continue
            tags=o.tags
            k=tags.get('entrance','')
            if k in ('no','emergency','exit','garage','staircase','service','home','back') or tags.get('access')=='no':continue
            if tags.get('indoor') or tags.get('level','0') not in ('','0','G'):continue
            if not k and tags.get('door') not in (None,'no') and tags.get('barrier')!='gate':k='door'
            num=tags.get('addr:housenumber','')[:9]
            if not k and not num:continue
            counts[k or 'address']+=1
            out.write(json.dumps([o.id,*project(o.location),k,num,tags.get('addr:street','')],ensure_ascii=False,separators=(',',':'))+'\n')
    print(counts)

if __name__=='__main__':main()
