import {CURB,clamp,d2Seg,mix,onSeg,random,type Roads,type Segment} from '../geo'
import {apron} from '../apron'
import {overrun} from '../city-things/turns'
import {clearGarden} from '../gardens'
import {customTrees} from '../landmarks/streets'
import {oldTownBushes,oldTownPlants} from '../landmarks/old-town.sites'
import {clearing,swell} from '../novi/trees'
import {BUSH,type Plant} from '../novi/trees-mesh'
import {saplings,tended} from '../waterfront/ground'
import type {Block,City} from '../city'
import type {Collider} from '../physics'
import {lampPlaces} from './lamps'
import {chance,lined,offset,rowsAt,stretch} from './rows'
import {pick,plain,type Kind} from './species'
import {yards} from '../gray/yards'
import {PIT,WIDE,meadow,parks,singles,walks,wood,type Park,type Row} from './streets'

// Plants a tile east of the Sava: the trees of the survey first, then the rows
// of each street, the avenues of the parks and at last their loose groves.

export type CityTree=Plant&{pit?:boolean;bed?:'none'|'grass'|'pit';bedScale?:number;angle?:number}

/** Paved forecourts and crossings of the centre that are open today. */
function open(x:number,z:number){
  // The two crossings on Vase Čarapića, and the university side of Studentski trg.
  if(x<36&&x>-154&&z>-950&&z< -748&&Math.abs(z-1.083*x+774)<15.8)return true
  if(x< -137&&x> -311&&z-.934*x+795> -11&&z-.934*x+795<24)return true
  // Uzun Mirkova with the apron of the Ethnographic Museum, and the upper Kralja Petra.
  if(x< -282&&x> -449&&Math.abs(z-.954*x+792.5)<16.5)return true
  if(x< -257&&x> -289&&Math.abs(z+x+1358)<16.7&&z-x> -825)return true
  if(x> -356&&x< -283&&Math.abs(z+x+1486)<19.6)return true
  // Trg Nikole Pašića, Slavija, Trg republike and the steps of Sveti Marko.
  return (x-451)**2+(z+173)**2<96**2||Math.hypot(x-498,z-836)<44||(x+17)**2+(z+692)**2<71**2||Math.abs(x-582)<85&&Math.abs(z+70)<68
}
/** Room that street furniture needs around it: lamps, stops, benches, bins, posts, kiosks. */
const room:Record<number,number>={2:1.7,3:5.2,4:1.9,5:1.3,6:1.1,8:3.2}

export function plantCity(block:Block,roads:Roads,tram?:City['trams']){
  const {ox,oz}=block,list:CityTree[]=[],rng=random(751+ox*389+oz*37)
  const {lawn,lawnAround,stand,...site}=clearing(block,roads,tram)
  /** Also off the asphalt between two carriageways that have no bed. */
  const free:typeof site.free=(x,z,...room)=>site.free(x,z,...room)&&!block.tarmac(x,z)&&!overrun(x,z)
  const inside=(x:number,z:number)=>x>=ox&&x<ox+512&&z>=oz&&z<oz+512
  /** Distance to the nearest facade within `r` metres, and the way to it. */
  const facade=(x:number,z:number,r:number)=>{
    let best=r,to=0
    for(const w of block.walls.within(x,z,r))if(w.kind==='wall'&&w.height>3){
      const dx=w.x2-w.x1,dz=w.z2-w.z1,t=clamp(((x-w.x1)*dx+(z-w.z1)*dz)/(dx*dx+dz*dz||1))
      const a=w.x1+t*dx-x,b=w.z1+t*dz-z,d=Math.hypot(a,b)
      if(d<best){best=d;to=Math.atan2(a,-b)}
    }
    return {best,to}
  }
  const add=(x:number,z:number,kind:Kind,h:number,seed:number,{sink=0,kerb=9,angle=0,lean=0,to=0,bed=true}={})=>{
    const sort=plain(kind),pine=kind==='pine'||kind==='spruce'||kind==='cone'
    const hue=sort.hues[Math.floor(chance(seed,1,1)*sort.hues.length)],light=.92+chance(seed,2,1)*.15
    let w=h*sort.wide*mix(.9,1.1,chance(seed,3,1))
    // A crown gives way to the house behind it, and grows out over the road.
    const wall=facade(x,z,w*.5),cramped=wall.best<w*.5?wall.best:9
    if(wall.best<w*.5){
      lean=Math.max(lean,Math.min(.09,(w*.5-wall.best)*.035));to=wall.to+Math.PI
      w=Math.max(h*.34,Math.min(w,2*(wall.best+1.2)))
    }
    const t:CityTree={x,z,y:roads.land.at(x,z)+CURB-sink,h,w,novi:sort.model,turn:chance(seed,4,1)*6.283,
      hue:[hue[0]*light,hue[1]*light,hue[2]*light],bed:'none'}
    if(lean){t.lean=lean;t.to=to}
    list.push(stand(t))
    // A cramped footway keeps a passage beside a slim stem.
    const radius=clamp(h*(sort.stem??.017),.07,kerb<1?.2:kind==='giant'?1.2:.36)
    const post:Collider&{kind:'pole'}={kind:'pole',id:'city-tree'+ox+'_'+oz+':'+list.length,x,y:t.y,z,radius,height:h*.5}
    block.addWall(post)
    if(!bed||sink)return
    if(block.sample(x,z)===1){
      // The bed leaves people a way past the house.
      const scale=clamp(Math.min(kerb-.28,cramped-.7)/.7,0,h>14.5?1.25:1)
      if(scale<.5)return
      t.pit=true;t.bed='pit';t.bedScale=scale;t.angle=angle;post.bed=.7*scale
    }else if(!pine&&chance(seed,5,1)<.3){t.bed='grass';t.bedScale=kerb<2?.5:.8}
  }
  /** The nearest street with its kerb, for a tree the survey has put somewhere. */
  const beside=(x:number,z:number,reach:number)=>{
    let near:Segment|undefined,gap=reach
    for(const s of roads.grid.within(x,z,reach+4)){
      if(s.elevated||s.road.tunnel||s.road.idx<1)continue
      const d=Math.sqrt(d2Seg(s,x,z))-s.road.width*.5
      if(d<gap){gap=d;near=s}
    }
    if(!near)return
    const side=(x-near.a.x)*-near.dz+(z-near.a.z)*near.dx>0?1:-1
    return {s:near,gap,side}
  }
  const parkAt=(x:number,z:number)=>parks.find(({at})=>x>at[0]&&x<at[2]&&z>at[1]&&z<at[3])
  const height=([a,b]:[number,number],r:Row|undefined,seed:number)=>{
    const [share,tall]=r?.old??[0,0]
    if(chance(seed,6,1)<share)return tall*mix(.94,1.08,chance(seed,7,1))
    // One in eight is a young tree set in the place of a lost one.
    return mix(a,b,chance(seed,7,1))*(r&&!share&&a>6.5&&chance(seed,8,1)<.125?.6:1)
  }

  // Trees surveyed one by one around the landmarks take their places first.
  for(const [x,z,h,dy] of customTrees)if(inside(x,z)){
    const near=beside(x,z,7),row=near&&lined(near.s)?rowsAt(roads,near.s,near.side).rows[0]:undefined,seed=Math.round(x*10)*8191+Math.round(z*10)
    add(x,z,row?pick(row.kinds,chance(seed,0,1)):h<5?'upright':pick(parkAt(x,z)?.kinds??meadow.kinds,chance(seed,0,1)),h,seed,
      {sink:-(dy||0),kerb:near?.gap,angle:near?-Math.atan2(near.s.dz,near.s.dx):0})
  }
  for(const [x,z,kind,h] of oldTownPlants)if(inside(x,z))add(x,z,kind,h,Math.round(x*7+z*13),{bed:false})
  for(const [x,z,w,h,red] of oldTownBushes)if(inside(x,z))list.push({x,z,y:roads.land.at(x,z)+CURB-.05,h,w,novi:BUSH,turn:x,hue:red?[1.35,.42,1.1]:[.9,1.05,.85],bed:'none'})
  for(const [x,z,kind,h] of [...singles,...saplings])if(inside(x,z)&&free(x,z,h,.6,1.6,3))add(x,z,kind,h,Math.round(x*7+z*13))
  // The trees around Parliament and Trg Nikole Pašića, placed after photographs.
  for(const [x,z,h] of [[247.06,47.52,10],[253.96,44.75,9],[260.98,41.94,11],[268.03,39.11,10],[275.05,36.3,9],[281.95,33.53,11],[395,-205,12],[403,-184,8],[461,-120,9.5],[483,-101,11],[500,-112,13],[491,-125,9],[379,-230,13],[379,-215,9],[363,-209,14],[350,-241,8],[314,-163,11],[357,-139,14],[375,-124,16],[392,-108,13],[411,-91,15],[424,-76,12],[440,-63,14],[444,-81,11],[454,-61,12]])
    if(inside(x,z)&&!clearGarden(x,z)&&free(x,z,h,.6,1.6,3))add(x,z,pick((parkAt(x,z)??meadow).kinds,chance(Math.round(x*7+z),0,1)),h,Math.round(x*7+z*13))

  // Single trees of the map keep their place and take the species of their street.
  const seeds:typeof block.props.trees=[]
  for(const t of block.props.trees){
    if(!t.mapped){seeds.push(t);continue}
    let {x,z}=t
    if(clearGarden(x,z)||apron(x,z,.46))continue
    const near=beside(x,z,9),seed=Math.round(x*10)*8191+Math.round(z*10)
    // A point drawn on the kerb line moves back onto the footway.
    if(near&&near.gap<.7){
      if(near.gap< -1.2)continue
      const out=near.side*(PIT-near.gap);x-=near.s.dz*out;z+=near.s.dx*out
    }
    const rows=near&&near.gap<7&&lined(near.s)?rowsAt(roads,near.s,near.side).rows:[],row=rows[0]
    const area=parkAt(x,z)??(block.sample(x,z)===5?wood:meadow)
    // The great plane beside the residence of Prince Miloš.
    const kind=Math.hypot(t.x+1405,t.z-3252)<3?'giant':row?pick(row.kinds,chance(seed,0,1)):pick(area.kinds,swell(x,z,31,4)*.7+chance(seed,0,1)*.3)
    const h=kind==='giant'?t.size:t.size>14?Math.min(t.size,25):row?height(row.h,row,seed):mix(area.h[0],area.h[1],chance(seed,7,1))*.85
    if(free(x,z,h,.6,1.5,2.6))add(x,z,kind,h,seed,{kerb:near?Math.max(near.gap,PIT):9,angle:near?-Math.atan2(near.s.dz,near.s.dx):0,lean:row?.lean,to:near?Math.atan2(near.side*near.s.dz,near.side*near.s.dx):0})
  }

  const things=block.props.street.filter(p=>room[p.kind])
  const clearOfThings=(x:number,z:number)=>{
    for(const p of things)if(Math.abs(p.x-x)<6&&Math.abs(p.z-z)<6&&(p.x-x)**2+(p.z-z)**2<room[p.kind]**2)return false
    return true
  }
  const segments=[...roads.grid.within(ox+256,oz+256,300)]
  for(const s of segments){
    if(!lined(s))continue
    const r=s.road,[from,to]=stretch(s)
    if(to-from<1)continue
    // Where cars stand along the kerb, the trees stand between them.
    const bays=s.length>=17&&r.idx<=6&&!(r.bits&14)&&r.width<=10.7&&(r.idx<=3||!!(r.bits&96))
    const lamps=lampPlaces(s),angle=-Math.atan2(s.dz,s.dx)
    for(const side of [-1,1]){
      const {rows,between}=rowsAt(roads,s,side)
      if(between&&s.dx+s.dz*.01<0)continue
      rows.forEach((row,line)=>{
        if(row.mapped)return
        const off=between?between*.5:offset(row),gap=bays&&!row.behind?6.7*Math.max(1,Math.round(row.gap/6.7)):row.gap
        const first=bays&&!row.behind?2.65:(((r.id%97)*.37+line*3-s.along)%gap+gap)%gap
        for(let d=first;d<to;d+=gap){
          const index=Math.round((s.along+d)/gap)+side*5000+line*20000,seed=r.id%1000003*17+index
          if(d<from||chance(seed,0,2)<(row.holes??.15))continue
          let at=d+(row.behind?(chance(seed,1,2)-.5)*3:0)
          for(const [l,k] of lamps)if(k===side&&off<2&&Math.abs(l-at)<1.7)at=l+(at<l?-1.7:1.7)
          const {x,z}=onSeg(s,clamp(at/s.length),side*(r.width*.5+off+(row.behind?chance(seed,2,2)*2.5:0)))
          if(!inside(x,z)||open(x,z)||clearGarden(x,z)||apron(x,z,.46)||tended(x,z)&&!row.grass)continue
          if(row.behind&&!lawn(x,z)||!clearOfThings(x,z))continue
          // Another street, a yard entrance or its curb lies too near.
          if(roads.grid.at(x,z).some(q=>q.road!==r&&!q.elevated&&q.road.name!==r.name&&d2Seg(q,x,z)<(q.road.width*.5+2.1)**2))continue
          const kind=pick(row.kinds,chance(seed,3,2)),h=height(row.h,row,seed)
          if(!free(x,z,h,Math.min(.6,off-.1),off>WIDE-.1||row.behind?2.2:1.55,Math.min(5,row.gap*.72)))continue
          add(x,z,kind,h,seed,{kerb:off,angle,lean:row.lean,to:Math.atan2(side*s.dz,side*s.dx)})
        }
      })
    }
  }

  yards(block,{lawnAround,free},(x,z,kind,h,seed)=>{
    if(kind==='bush')list.push({x,z,y:roads.land.at(x,z)+CURB-.05,h,w:h*1.5,novi:BUSH,turn:chance(seed,4,1)*6.283,hue:[.95,1,.88],bed:'none'})
    else add(x,z,kind==='walnut'?'oak':kind,h,seed,{bed:false})
  })
  // Avenues of the parks.
  for(const walk of walks)for(const shift of walk.rows){
    let along=walk.gap/2
    for(let i=2;i<walk.line.length;i+=2){
      const [ax,az,bx,bz]=walk.line.slice(i-2,i+2),l=Math.hypot(bx-ax,bz-az)
      for(;along<l;along+=walk.gap){
        const x=mix(ax,bx,along/l)-(bz-az)/l*shift,z=mix(az,bz,along/l)+(bx-ax)/l*shift,seed=Math.round(x*10)*8191+Math.round(z*10)
        if(inside(x,z)&&block.sample(x,z)!==4&&free(x,z,walk.h[0],.8,2,walk.gap*.6))add(x,z,walk.kind,mix(...walk.h,chance(seed,7,1)),seed,{bed:false})
      }
      along-=l
    }
  }
  // Groves: neighbours of one species stand together, as they were once planted.
  const grove=(x:number,z:number,area:Park,size=0)=>{
    const seed=Math.round(x*10)*8191+Math.round(z*10)
    const kind=pick(area.kinds,clamp((swell(x,z,31,4)-.14)*1.38)*.75+chance(seed,0,1)*.25)
    const h=mix(area.h[0],area.h[1],size||chance(seed,7,1))*(kind==='birch'||kind==='pagoda'?.8:1)
    if(!clearGarden(x,z)&&!apron(x,z,.46)&&free(x,z,h,2.2,3.2,area===wood?4:5))add(x,z,kind,h,seed)
  }
  for(const t of seeds)grove(t.x,t.z,parkAt(t.x,t.z)??(block.sample(t.x,t.z)===5?wood:meadow),clamp((t.size-5)/13,.02,1))
  for(const area of parks){
    if(!area.more||area.at[2]<ox||area.at[0]>ox+512||area.at[3]<oz||area.at[1]>oz+512)continue
    for(let x=Math.max(ox,area.at[0])+4;x<Math.min(ox+512,area.at[2]);x+=8)for(let z=Math.max(oz,area.at[1])+4;z<Math.min(oz+512,area.at[3]);z+=8){
      const u=x+(rng()-.5)*6,v=z+(rng()-.5)*6
      if(rng()<area.more*clamp(swell(u,v,60,1)*2.6-.4,0,1.5)&&parkAt(u,v)===area&&lawnAround(u,v,1.4)&&clearOfThings(u,v))grove(u,v,area)
    }
    // Shrubs gather under the trees.
    for(let x=Math.max(ox,area.at[0])+6;x<Math.min(ox+512,area.at[2]);x+=12)for(let z=Math.max(oz,area.at[1])+6;z<Math.min(oz+512,area.at[3]);z+=12){
      const u=x+(rng()-.5)*9,v=z+(rng()-.5)*9,size=1.7+rng()*1.6,tone=rng()
      if(tone<.3*clamp((swell(u,v,24,6)-.4)*4)&&parkAt(u,v)===area&&lawnAround(u,v,1.6)&&!clearGarden(u,v)&&free(u,v,2,3,2,1.5))
        list.push({x:u,z:v,y:roads.land.at(u,v)+CURB-.05,h:size*.6,w:size,novi:BUSH,turn:tone*20,hue:[.95,1,.88],bed:'none'})
    }
  }
  return list
}
