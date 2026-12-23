"""Fetch one EPSG:3035 crop of the EEA Urban Atlas 2012 height classes.

Generated using European Union's Copernicus Land Monitoring Service information.
The raster is cropped and later used as an explanatory variable in an inferred
floor-count model. DOI https://doi.org/10.2909/42690e05-edf4-43fc-8020-33e130f62023
"""
from pathlib import Path
import rasterio
import numpy as np
from pyproj import Transformer

FILE=Path('.cache/height/urban-atlas.tif')
SOURCE='https://image.discomap.eea.europa.eu/arcgis/rest/services/UrbanAtlas/UA_BuildingHeights_2012_10m/ImageServer'
# Map envelope, grid snapped on the data source's native 10 metre cells.
A,B,W,H = 5132100,2453600,2800,2640

def download():
    import requests
    query={'size':f'{W},{H}', 'bbox':f'{A},{B},{A+W*10},{B+H*10}',
           'bboxSR':'3035','imageSR':'3035','format':'tiff','compression':'LZ77',
           'interpolation':'RSP_NearestNeighbor','f':'image'}
    r=requests.get(SOURCE+'/exportImage',params=query,timeout=120)
    r.raise_for_status()
    FILE.parent.mkdir(exist_ok=True,parents=True)
    with rasterio.MemoryFile(r.content) as m, m.open() as dataset:
        assert dataset.shape==(H,W) and dataset.count==1 and dataset.res==(10.0,10.0)
        # ESRI often spells EPSG:3035 as the equivalent IGNF:ETRS89LAEA.
        assert dataset.bounds.left==A and dataset.bounds.bottom==B
        xy=Transformer.from_crs(4326,dataset.crs,always_xy=True).transform(20.46,44.81)
        assert np.hypot(xy[0]-5146893.36,xy[1]-2468909.23)<.5
        data=dataset.read(1)
        print('height histogram',np.unique(data,return_counts=True))
    FILE.write_bytes(r.content)
    print('cached',len(r.content),'bytes')



FEATURES=FILE.with_name('floor-features.npz')

def sample(geometries,floorplan,centers,ids,tags,clazz,levels):
    """Collect every valid cell whose centre falls in a footprint.

    The Belgrade tile on the EEA service returns class IDs 1-10. Never read
    these as metres. Match local examples that have an OSM level count.
    """
    import shapely as sh
    n=len(geometries)
    with rasterio.open(FILE) as grid:
        cells=grid.read(1)
    i,j=np.nonzero((cells>0)&(cells<11))
    xf=Transformer.from_crs(3035,4326,always_xy=True)
    lon,lat=xf.transform(A+(j+.5)*10,B+(H-i-.5)*10)
    x=(lon-20.46)*79100
    z=(44.81-lat)*111130
    hist=np.zeros((n,11),dtype=np.int16)
    for start in range(0,len(x),80000):
        pts=sh.points(x[start:start+80000],z[start:start+80000])
        at,b=floorplan.query(pts,predicate='within')
        np.add.at(hist,(b,cells[i[at+start],j[at+start]]),1)
    counts=hist.sum(1)
    vote=np.argmax(np.cumsum(hist,axis=1)>counts[:,None]*.6,axis=1)
    modern=np.array([str(t.get('start_date',''))[:4] for t in tags])
    modern=np.array([int(s)>2012 if s.isnumeric() and len(s)==4 else False for s in modern])
    a=np.array(geometries)
    area=sh.area(a)
    compact=np.clip(area*16/sh.length(a)**2,.02,1.5)
    tallest=10-np.argmax(hist[:,::-1]>0,axis=1)
    sizes=np.array(centers)
    m=(sizes[:,0]>-1400)&(sizes[:,0]<-230)&(sizes[:,1]>85)&(sizes[:,1]<1770)&(sizes[:,1]<-sizes[:,0]*1.32-125)
    unsuitable=['garage','garages','shed','roof','houseboat','kiosk','hut','auxiliary','service','barn','farm_auxiliary','ruins','construction']
    ancillary=np.array([t.get('building') in unsuitable for t in tags])
    common=['apartments','residential','house','office','detached','semidetached_house','terrace','school','commercial','retail','yes','industrial','warehouse','hotel','hospital','church','public','university','sports_hall','kindergarten']
    count_type={q:i+1 for i,q in enumerate(common)}
    features=dict(ids=ids,subtype=[count_type.get(t['building'],0) for t in tags],
        facade=[bool(t.get('addr:housenumber'))for t in tags],
        roof=[int(t.get('roof:shape')=='flat')-int(t.get('roof:shape') in ('hipped','gabled','skillion')) for t in tags],
        shop=[bool(t.get('shop')or t.get('office') or t.get('amenity'))for t in tags],
        average=(hist@np.arange(11))/np.maximum(1,counts),
        commonest=np.argmax(hist,axis=1),xy=sizes,group=clazz,known=[m[0]for m in levels],area=area,compact=compact,
        good=~(ancillary|modern|m),tallest=tallest,code=vote,count=counts)
    np.savez_compressed(FEATURES,**features)
    print('Atlas match',int(sum(vote>0)), 'of',n,'buildings',flush=True)
    return {k:np.array(v)for k,v in features.items()}


def baseline(d,training,target):
    """Prior approach, five nearest buildings in the same category."""
    from scipy.spatial import cKDTree
    xy,l=d['xy'],d['known']
    near,label=cKDTree(xy[training]).query(xy[target],k=5)
    level=np.median(l[training][label],axis=1)
    return level,near[:,0]


def metrics(truth,pred):
    err=np.abs(truth-pred)
    return 'MAE %.3f   RMS %.3f   within one floor %.2f%%' % (np.mean(err),np.sqrt(np.mean(err**2)),np.mean(err<=1)*100)

def fit(d,validate=False):
    from scipy.spatial import cKDTree
    from sklearn.ensemble import HistGradientBoostingRegressor
    xy,l,code,g,a,counts=[d[k] for k in ['xy','known','code','group','area','count']]
    ok=d['good']&(code>0)&(a>54)&(counts*100>=a*.19)
    fold=(np.floor(xy[:,0]/100).astype(int)*7+np.floor(xy[:,1]/100).astype(int)*11)%5
    guess=np.zeros(len(l),dtype=np.int16)
    prior=np.zeros(len(l))
    # Neighbours here describe the physical block. Their stored floor counts
    # are deliberately left out so a held-out block cannot leak into training.
    dist,neighbours=cKDTree(xy).query(xy,k=18)
    n=neighbours[:,1:]
    xz=xy/1000
    side=np.sqrt(a)
    features=np.column_stack([xz, np.hypot(xz[:,0],xz[:,1]),side,g,code,
        d['subtype'],d['compact'],d['facade'],d['roof'],d['shop'],
        counts,np.clip(counts*100/a,0,3),d['average'],d['tallest'],d['commonest'],
        np.mean(a[n],axis=1),np.median(a[n],axis=1),np.std(code[n],axis=1),
        np.mean(code[n],axis=1),np.max(code[n],axis=1),np.mean(g[n]==4,axis=1),
        np.mean(g[n]==0,axis=1),dist[:,1],dist[:,5],dist[:,17]])
    for f in range(5 if validate else 1):
        train=((fold!=f)if validate else np.ones(len(l),dtype=bool))&(l>0)&(l<32)
        test=((fold==f)&(l>0)&(l<32) if validate else l==0)&ok
        ref=train&ok
        # Fit log floors to reduce the influence of occasional antenna/roof attributes.
        model=HistGradientBoostingRegressor(random_state=416,min_samples_leaf=12,max_iter=166,
                  learning_rate=.081,l2_regularization=.75,max_leaf_nodes=21,early_stopping=False)
        model.fit(features[ref],np.log(l[ref]+.85))
        estimate=np.exp(model.predict(features[test]))-.85
        upper=np.array([3,5,22,16,28])[g[test]]
        guess[test]=np.minimum(upper,np.maximum(1,np.rint(estimate))).astype(int)
        if validate:
            for k in range(5):
                sel=test&(g==k)
                if np.any(sel):prior[sel]=baseline(d,train&(g==k),sel)[0]
    if validate:
        for k in range(-1,5):
            valid=(guess>0)&((g==k) if k!=-1 else True)
            print('Category',k,valid.sum(),'reference buildings')
            print('  local baseline',metrics(l[valid],prior[valid]))
            print('  grid and shape',metrics(l[valid],guess[valid]))
        for y in (1,2,3,5,7,9,12,15,18,22):
            subset=(l==y)&(guess>0)
            if subset.sum():print(y,'floors',subset.sum(),np.quantile(guess[subset],[.15,.5,.85]))
    return guess

if __name__=='__main__':
    import sys
    if '--check' in sys.argv:fit(np.load(FEATURES),True)
    else:download()

