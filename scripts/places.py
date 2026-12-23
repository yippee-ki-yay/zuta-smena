"""Compile a searchable gazetteer and node-based motorcar turn restrictions."""
from geography import *

def turn_rules():
    names,raw,signals=load(PUBLIC/'roads.bg')
    included={r[0] for r in raw}
    candidates=[]
    source_file=str(CACHE/'serbia.osm.pbf')
    nodes={}
    for relation in osm.FileProcessor(source_file,osm.osm.RELATION).with_filter(osm.filter.TagFilter(('type','restriction'))):
        typ=relation.tags.get('restriction:motorcar',relation.tags.get('restriction',''))
        if not typ.startswith(('no_','only_')):continue
        if 'motorcar' in relation.tags.get('except',''):continue
        start=[m.ref for m in relation.members if m.role=='from' and m.type=='w' and m.ref in included]
        end=[m.ref for m in relation.members if m.role=='to' and m.type=='w' and m.ref in included]
        via=[m.ref for m in relation.members if m.role=='via' and m.type=='n']
        if not start or not end or len(via)!=1: continue
        for a in start:
            for b in end:
                if a==b:continue  # U-turns are handled by the path follower.
                candidates.append((a,via[0],b,int(typ.startswith('only_'))))
                nodes[via[0]]=None
    addresses=[]
    for node in osm.FileProcessor(source_file,osm.osm.NODE):
        if node.id in nodes:
            x,z=project(node.location)
            nodes[node.id]=[round(x*10),round(z*10)]
        if 'addr:housenumber' in node.tags and 'addr:street' in node.tags and within(node.location):
            x,z=project(node.location)
            if inside(x,z,-15):
                addresses.append([transliterate(node.tags['addr:street']),transliterate(node.tags['addr:housenumber']),round(x),round(z)])
    rules=[[a,*nodes[n],b,t] for a,n,b,t in candidates if nodes[n]]
    save(rules,PUBLIC/'turns.bg')
    print(len(rules),'turn restrictions,',len(addresses),'address nodes',flush=True)
    return addresses

def gazetteer(addresses):
    lookup={}
    def add_address(street,hno,x,z):
        if not (street and hno):return
        address=transliterate(street).strip()+' '+transliterate(hno).strip()
        key=(address.casefold(),round(x/70),round(z/70))
        if key not in lookup:lookup[key]=(address,'Address',int(round(x)),int(round(z)))
    for a in addresses:add_address(*a)
    districts=[]
    def add(x,z,t):
        if not inside(x,z,-19):return
        add_address(t.get('addr:street'),t.get('addr:housenumber'),x,z)
        title=name(t).strip()
        if not title or len(title)>89:return
        field=next((k for k in ('place','historic','tourism','amenity','shop','leisure','office','railway','public_transport','building') if k in t),None)
        if field is None:return
        code=t[field]
        if field=='place' and code in ('suburb','quarter','neighbourhood','village','town','city'):
            districts.append([title,round(x),round(z),code])
        if field=='railway' and code not in ('halt','station','tram_stop'):return
        if code in ('bench','waste_basket','parking','parking_space','parking_entrance','telephone','atm','parking_aisle','information','vending_machine','advertising','recycling','waste_disposal'):return
        kind='District' if field=='place' else field.capitalize() if code=='yes' else code.replace('_',' ').capitalize()
        key=(title.casefold(),round(x/65),round(z/65))
        if key in lookup:return
        lookup[key]=(title,kind,round(x),round(z))
    for i,x,z,t in source('nodes'):add(x,z,t)
    for i,p,h,t in source('areas'):
        if not p or not ('addr:housenumber' in t or 'name' in t):continue
        x=sum(a[0] for a in p)/len(p);z=sum(a[1] for a in p)/len(p)
        add(x,z,t)
    places=sorted(lookup.values())
    save(places,PUBLIC/'places.bg')
    save(districts,PUBLIC/'districts.bg')
    print(len(places),'total search entries,',sum(a[1]=='Address' for a in places),'addresses and',len(districts),'district labels',flush=True)
if __name__=='__main__':
    gazetteer(turn_rules())

