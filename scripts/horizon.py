"""Bake the far-field map from the same cartography used in the streamed blocks."""
from geography import *
from PIL import Image, ImageDraw
res=4096
w=X1-X0;h=Z1-Z0
def point(x,z):
    return round((x-X0)*(res-1)/w),round((z-Z0)*(res-1)/h)
def ring(points):
    return [point(x,z) for x,z in points]
def far():
    img=Image.new('RGB',(res,res),'#73805b')
    ctx=ImageDraw.Draw(img)
    green=[];water=[];district=[];beaches=[]
    roofs=[]
    for i,p,holes,t in source('areas'):
        if len(p)<3:continue
        area=t.get('landuse')
        if 'building' in t:
            if t['building'] in ('no','roof','houseboat'):continue
            roofs.append((i,ring(p),t))
        elif waterPoly(t):water.append((p,holes))
        elif t.get("natural")=="beach":beaches.append(ring(p))
        elif plant(t):green.append((ring(p),plant(t)))
        elif area in ('residential','retail','commercial','industrial','construction','brownfield','railway'):
            district.append((ring(p),area))
    for p,t in district:ctx.polygon(p,fill='#898981' if t in ('residential','commercial','retail') else '#978e7d')
    for p,t in green:ctx.polygon(p,fill=['#7d8b56','#829050','#637a44','#445836'][t])
    for p in beaches:ctx.polygon(p,fill='#c4b397')
    for p,holes in water:
        ctx.polygon(ring(p),fill=(69,109,121))
        for tmp in holes:
            if len(tmp)>2:ctx.polygon(ring(tmp),fill='#5e7040')
    for i,p,t in roofs:
        deep=t.get('building') in ('house','detached','garages')
        c=['#a16549','#aa7657','#845d50','#b07a52','#77726c'][i%5] if deep else ['#8f8b80','#9e9a91','#b5aea0','#807e74','#b1b0ab'][i%5]
        if len(p)<3:continue
        ctx.polygon([(x+1,y-1) for x,y in p],fill='#646159')
        ctx.polygon(p,fill=c)
    for i,idx,bits,lanes,width,fw,limit,n,coords,deck,turns in load(PUBLIC/'roads.bg')[1]:
        if bits&6 or idx<1:continue
        ctx.line([point(x*.1,z*.1) for x,z in zip(coords[::2],coords[1::2])],fill='#696964',width=max(1,round(width*.1*res/w)))
    img.save(PUBLIC/'terrain-far.webp',quality=85,method=5)
    print('Far field',len(roofs),'structures,',len(water),'water bodies,',len(green),'green areas')
if __name__=='__main__':far()
