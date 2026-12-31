// Turns a square of the taxi map into the sections of an Underground 2 track:
// plain meshes with the light of a night baked in, and what the cars drive on
// and run into. The map has z to the south, the track has y to the north.
import type * as T from 'three'
import earcut from 'earcut'
import medians from '../../src/median-beds.json'
import {landmarks} from '../../src/landmarks'
import {skylineArchive} from '../../src/landmarks/runtime'
import {extents} from '../../src/spans/decks'
import {branko} from '../../src/spans/sava'
import {preparePiers} from '../../src/spans/model'
import type {Batch} from '../../src/mesh'
import {Buckets,CURB,SEA,TILE,closestT,d2Seg,rings,type Segment,type Shape} from '../../src/geo'
import {BACKSTOP,LAYERED,SURFACE,WALL,snapped,type Poly,type Section,type Solid,type V3} from './format'
import {trapezoids,type Region} from './trapezoids'
import type {CityMap} from './map'

export const AREA={west:-1024,east:768,north:-768,south:1024}
const BLOCK=256,CELL=32,STEP=8
type RGB=[number,number,number]
const inArea=(x:number,z:number,m=0)=>x>=AREA.west-m&&x<=AREA.east+m&&z>=AREA.north-m&&z<=AREA.south+m

/** Meshes of one block, one for each kind of thing, parted by texture. */
class Mesh {
  pos:number[]=[];uv:number[]=[];rgb:number[]=[]
  faces=new Map<string,number[]>()
  vert(p:V3,u:number,v:number,c:RGB){
    this.pos.push(...p);this.uv.push(u,v);this.rgb.push(...c.map(n=>Math.max(0,Math.min(255,Math.round(n)))))
    return this.pos.length/3-1
  }
  face(texture:string,...i:number[]){
    let list=this.faces.get(texture)
    if(!list)this.faces.set(texture,list=[])
    for(let k=2;k<i.length;k++)list.push(i[0],i[k-1],i[k])
  }
}
/** Pieces small enough for 16-bit indices. */
function split(name:string,m:Mesh):Solid[]{
  const out:Solid[]=[]
  let s!:Solid,seen!:Map<number,number>
  const start=()=>{s={name:name+'_'+String(out.length).padStart(2,'0'),pos:[],uv:[],rgb:[],parts:[]};seen=new Map();out.push(s)}
  start()
  for(const [texture,index] of [...m.faces].sort(([a],[b])=>a<b?-1:1)){
    let part={texture,index:[] as number[]}
    for(let i=0;i<index.length;i+=3){
      if(s.pos.length/3>16000){if(part.index.length)s.parts.push(part);start();part={texture,index:[]}}
      for(let k=0;k<3;k++){
        const v=index[i+k]
        let n=seen.get(v)
        if(n===undefined){
          seen.set(v,n=s.pos.length/3)
          s.pos.push(...m.pos.slice(v*3,v*3+3));s.uv.push(...m.uv.slice(v*2,v*2+2));s.rgb.push(...m.rgb.slice(v*3,v*3+3))
        }
        part.index.push(n)
      }
    }
    if(part.index.length)s.parts.push(part)
  }
  return out.filter(s=>s.parts.length)
}
class Block {
  ground=new Mesh();walls=new Mesh();things=new Mesh()
  polys:Poly[]=[]
  constructor(readonly column:number,readonly row:number,readonly number:number){}
}
interface Lamp {x:number;y:number;z:number;dx:number;dz:number}
const lampHeight=7.6
export interface Baked {sections:Section[];lamps:number;walls:{x:number;z:number;u:number;v:number;lo:number;hi:number}[]}

export function bake(map:CityMap):Baked{
  const {roads}=map,land=roads.land
  const columns=(AREA.east-AREA.west)/BLOCK,rows=(AREA.south-AREA.north)/BLOCK
  const blocks=Array.from({length:columns*rows},(_,i)=>new Block(i%columns,Math.floor(i/columns),100*(1+Math.floor(i/19))+1+i%19))
  const blockAt=(x:number,z:number)=>{
    const c=Math.max(0,Math.min(columns-1,Math.floor((x-AREA.west)/BLOCK))),r=Math.max(0,Math.min(rows-1,Math.floor((z-AREA.north)/BLOCK)))
    return blocks[r*columns+c]
  }
  const solids:Baked['walls']=[]
  /** Collision goes to every block within reach of a car in it. */
  const solid=(p:Poly)=>{
    const xs=p.v.map(v=>v[0]),zs=p.v.map(v=>-v[1]),reach=16
    const at=(v:number,o:number,n:number)=>Math.max(0,Math.min(n-1,Math.floor((v-o)/BLOCK)))
    for(let r=at(Math.min(...zs)-reach,AREA.north,rows);r<=at(Math.max(...zs)+reach,AREA.north,rows);r++)
      for(let c=at(Math.min(...xs)-reach,AREA.west,columns);c<=at(Math.max(...xs)+reach,AREA.west,columns);c++)blocks[r*columns+c].polys.push(p)
  }
  /** A flat piece of ground, its corners anticlockwise from above. */
  const floor=(v:V3[],flags:number,surface:number)=>{
    const q=v.map(([x,y,z]):V3=>[snapped(x),snapped(y),z])
    const loop=q.filter((p,i)=>{const n=q[(i+1)%q.length];return p[0]!==n[0]||p[1]!==n[1]})
    const turn=(a:V3,b:V3,c:V3)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
    const add=(...t:V3[])=>{if(turn(t[0],t[1],t[2])>0)solid({v:t,flags,surface})}
    if(loop.length===3)return add(...loop)
    if(loop.length!==4)return
    const [a,b,c,d]=loop,s=turn(a,b,c)
    const convex=s>0&&turn(b,c,d)>0&&turn(c,d,a)>0&&turn(d,a,b)>0
    if(convex){
      // The game takes the plane of three corners. Keep four only if they agree.
      const u=b.map((n,k)=>n-a[k]),w=c.map((n,k)=>n-a[k])
      const n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]]
      if(Math.abs(((d[0]-a[0])*n[0]+(d[1]-a[1])*n[1])/n[2]+d[2]-a[2])<.01)return add(a,b,c,d)
    }
    if(turn(a,b,c)>=0&&turn(a,c,d)>=0){add(a,b,c);add(a,c,d)}
    else{add(b,c,d);add(b,d,a)}
  }
  const barrier=(x:number,z:number,u:number,v:number,lo:number,hi:number)=>{
    x=snapped(x);z=snapped(z);u=snapped(u);v=snapped(v)
    if(x===u&&z===v)return
    solids.push({x,z,u,v,lo,hi})
    solid({v:[[x,-z,lo],[u,-v,lo],[u,-v,hi],[x,-z,hi]],flags:WALL,surface:SURFACE.wall})
  }

  // Decks: the bridge and its ramps. The Terazije tunnel is left out.
  const decks=roads.roads.filter(r=>!r.tunnel).flatMap(r=>r.segments.filter(s=>s.elevated&&(inArea(s.a.x,s.a.z)||inArea(s.b.x,s.b.z))))
  const deckAt=(x:number,z:number,margin=0,not?:Segment)=>{
    let best:number|undefined
    for(const s of roads.grid.at(x,z)){
      if(!s.elevated||s.road.tunnel||s===not)continue
      const t=closestT(s,x,z)
      if(d2Seg(s,x,z,t)<(s.road.width*.5+margin)**2){const h=roads.height(s,t);if(best===undefined||h>best)best=h}
    }
    return best
  }

  // Street lamps, and the light they throw.
  const lamps:Lamp[]=[],glow=new Buckets<Lamp>(32)
  for(const r of roads.roads){
    if(r.tunnel||r.idx<2||r.width<4)continue
    const gap=r.width>8?26:34
    for(let d=gap/2,k=0;d<r.length;d+=gap,k++){
      const s=r.segments.find(s=>s.along+s.length>=d)
      if(!s)break
      const t=(d-s.along)/s.length,side=r.one&&r.width<8||k%2?1:-1,off=side*(r.width*.5+.9)
      const x=s.a.x+s.dx*(d-s.along)-s.dz*off,z=s.a.z+s.dz*(d-s.along)+s.dx*off
      if(!inArea(x,z,-2)||!s.elevated&&roads.ground(x,z,land.at(x,z)).surface==='road')continue
      const l={x,y:(s.elevated?roads.height(s,t):land.at(x,z))+CURB,z,dx:s.dz*side,dz:-s.dx*side}
      if(glow.within(x,z,12).size&&[...glow.within(x,z,12)].some(q=>Math.hypot(q.x-x,q.z-z)<12))continue
      lamps.push(l);glow.insert(l,x,z,x,z,34)
    }
  }
  const light=(x:number,y:number,z:number,facing=1):RGB=>{
    let warm=0
    for(const l of glow.at(x,z)){
      const d2=(x-l.x-l.dx*1.4)**2+(z-l.z-l.dz*1.4)**2+(y-l.y-lampHeight)**2*.6
      warm+=26/(26+d2)
    }
    warm=Math.min(1.35,warm*1.5)
    return [(52+168*warm)*facing,(56+134*warm)*facing,(78+72*warm)*facing]
  }
  const times=(c:RGB,k:RGB):RGB=>[c[0]*k[0],c[1]*k[1],c[2]*k[2]]

  // Ground. Every spot is road, footway, lawn or water, never two of them.
  const metres={ASPHALT:6,PAVING:4,GRASS:5,WATER:16} as Record<string,number>
  const strip=(p:V3[],texture:string,surface:number,mesh:Mesh)=>{
    const m=metres[texture]
    const i=p.map(([x,y,z])=>mesh.vert([x,y,z],x/m,y/m,light(x,z,-y)))
    mesh.face(texture,...i)
    if(texture!=='WATER')floor(p,LAYERED,surface)
  }
  const keys:string[]=[]
  for(let tz=Math.floor(AREA.north/TILE);tz*TILE<AREA.south;tz++)for(let tx=Math.floor(AREA.west/TILE);tx*TILE<AREA.east;tx++)keys.push(tx+'_'+tz)
  const buildings:ReturnType<CityMap['buildings']>=[],origin:[number,number][]=[]
  for(const key of keys){
    const [ox,oz]=key.split('_').map(n=>+n*TILE),data=map.surface(key)
    for(const b of map.buildings(key)){buildings.push(b);origin.push([ox,oz])}
    const world=(s:Shape)=>rings(s).map(r=>r.map((v,i)=>v*.1+(i%2?oz:ox)))
    const island=(medians as unknown as Record<string,number[][][]>)[key]
    const kinds:{kind:string;region:Region;box:number[]}[]=[]
    const add=(kind:string,s:Shape)=>{
      const region={rings:world(s)},xs=region.rings.flatMap(r=>r.filter((_,i)=>!(i%2))),zs=region.rings.flatMap(r=>r.filter((_,i)=>i%2))
      kinds.push({kind,region,box:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]})
    }
    for(const s of island?.[0]??[])add('lot',s)
    for(const [type,s] of data[2])if(type===4)add('water',s);else if(type===1||type===2||type===3||type===5)add('green',s);else if(type===6||type===7)add('paved',s)
    const cut=new Map(data[0].map(([i,...s])=>[i,s]))
    for(let i=0;i<256;i++){
      const x=ox+i%16*CELL,z=oz+(i>>4)*CELL
      if(!inArea(x+1,z+1)||!inArea(x+CELL-1,z+CELL-1))continue
      // The ground is steep where a bridge comes ashore.
      const shore=[...roads.grid.within(x+CELL/2,z+CELL/2,CELL)].some(s=>s.elevated&&!s.road.tunnel)
      let steep=false
      if(shore)for(let v=0;v<CELL;v+=4)for(let u=0;u<CELL;u+=4){
        const h=[[u,v],[u+4,v],[u,v+4],[u+4,v+4]].map(([a,b])=>land.at(x+a,z+b))
        if(Math.max(...h)-Math.min(...h)>1.5)steep=true
      }
      // The coarse grid can span an entire bank beside a graded street.
      const step=steep||land.relief?.uneven(x,z,true)?2:STEP
      const near=kinds.filter(k=>k.box[0]<x+CELL&&k.box[2]>x&&k.box[1]<z+CELL&&k.box[3]>z)
      const parts=cut.get(i),all=[...near,...(parts??[]).map(s=>({kind:'lot',region:{rings:world(s)}}))]
      for(const t of trapezoids(x,z,x+CELL,z+CELL,all.map(k=>k.region))){
        const has=(kind:string)=>t.inside.some(n=>all[n].kind===kind)
        const lot=!parts||has('lot'),texture=!lot?'ASPHALT':has('water')?'WATER':has('green')&&!has('paved')?'GRASS':'PAVING'
        const down=Math.max(1,Math.ceil((t.y1-t.y0)/step)),across=Math.max(1,Math.ceil(Math.max(t.b0-t.a0,t.b1-t.a1)/step))
        const point=(u:number,v:number):[number,number]=>{
          const a=t.a0+(t.a1-t.a0)*v,b=t.b0+(t.b1-t.b0)*v
          return [a+(b-a)*u,t.y0+(t.y1-t.y0)*v]
        }
        for(let r=0;r<down;r++)for(let c=0;c<across;c++){
          const q=[point(c/across,(r+1)/down),point((c+1)/across,(r+1)/down),point((c+1)/across,r/down),point(c/across,r/down)]
          const mx=(q[0][0]+q[2][0])/2,mz=(q[0][1]+q[2][1])/2,h=land.at(mx,mz),deck=deckAt(mx,mz)
          // A ramp rises out of the street here. Its own surface takes over.
          if(deck!==undefined&&deck-h<1.2&&deck-h>-.6)continue
          strip(q.map(([x,z]):V3=>[x,-z,texture==='WATER'?Math.max(SEA,land.at(x,z)-2.12):land.at(x,z)+(lot?CURB:0)]),
            texture,texture==='GRASS'?SURFACE.grass:lot?SURFACE.paving:SURFACE.road,blockAt(x,z).ground)
        }
      }
      // A second floor just below catches a wheel over a hairline gap.
      for(let v=0;v<CELL;v+=step)for(let u=0;u<CELL;u+=step){
        const q:[number,number][]=[[x+u,z+v+step],[x+u+step,z+v+step],[x+u+step,z+v],[x+u,z+v]]
        floor(q.map(([x,z]):V3=>[x,-z,land.at(x,z)-.03]),LAYERED|BACKSTOP,SURFACE.road)
        // Asphalt under the seams, or the sky would shine through them.
        const g=blockAt(x+u+1,z+v+1).ground
        if(!roads.isWater(x+u+step/2,z+v+step/2))g.face('ASPHALT',...q.map(([x,z])=>g.vert([x,-z,land.at(x,z)-.2],x/6,-z/6,light(x,land.at(x,z),z))))
      }
    }
    // Kerb faces, seen from both sides.
    for(const line of [...data[1],...(island?.[1]??[])])for(let j=2;j<line.length;j+=2){
      const a=[ox+line[j-2]*.1,oz+line[j-1]*.1],b=[ox+line[j]*.1,oz+line[j+1]*.1],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(l/STEP)
      for(let k=0;k<n;k++){
        const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n,u=a[0]+(b[0]-a[0])*(k+1)/n,v=a[1]+(b[1]-a[1])*(k+1)/n
        if(!inArea(x,z)||!inArea(u,v))continue
        const g=blockAt((x+u)/2,(z+v)/2).ground,c=times(light(x,land.at(x,z),z),[1.1,1.1,1.1])
        const p=[[x,z,0],[u,v,0],[u,v,CURB],[x,z,CURB]].map(([x,z,h],i)=>g.vert([x,-z,land.at(x,z)+h],(i===1||i===2?l/n:0)/4,h/4,c))
        g.face('PAVING',p[0],p[1],p[2],p[3]);g.face('PAVING',p[3],p[2],p[1],p[0])
      }
    }
    // The quays of the Sava stop a car.
    for(const k of kinds)if(k.kind==='water')for(const r of k.region.rings)for(let i=0,j=r.length-2;i<r.length;j=i,i+=2){
      if(!inArea(r[i],r[i+1])||!inArea(r[j],r[j+1]))continue
      const n=Math.ceil(Math.hypot(r[i]-r[j],r[i+1]-r[j+1])/24)
      for(let q=0;q<n;q++){
        const at=(t:number)=>[r[j]+(r[i]-r[j])*t,r[j+1]+(r[i+1]-r[j+1])*t],a=at(q/n),b=at((q+1)/n),h=Math.min(land.at(a[0],a[1]),land.at(b[0],b[1]))
        barrier(a[0],a[1],b[0],b[1],h-4,h+3)
      }
    }
  }

  // Dashes between the lanes.
  for(const r of roads.roads){
    if(r.tunnel||r.idx<4||r.lanes<2||r.bits&16)continue
    for(const s of r.segments)for(let lane=1;lane<r.lanes;lane++){
      const off=(lane/r.lanes-.5)*r.width
      for(let d=6-s.along%6;d+3<s.length;d+=6){
        const at=(d:number,o:number):V3=>{
          const x=s.a.x+s.dx*d-s.dz*o,z=s.a.z+s.dz*d+s.dx*o
          return [x,-z,roads.height(s,d/s.length)+.025]
        }
        const p=[at(d,off+.07),at(d+3,off+.07),at(d+3,off-.07),at(d,off-.07)],[x,y]=p[0]
        if(!inArea(x,-y,-4)||!s.elevated&&roads.ground(x,-y,land.at(x,-y)).surface!=='road')continue
        const g=blockAt(x,-y).ground
        const i=p.map(v=>g.vert(v,.5,.5,times(light(v[0],v[2],-v[1]),[1.15,1.15,1.15])))
        g.face('MARKING',...i)
      }
    }
  }

  // Bridge decks with their walkways and railings.
  for(const s of decks){
    const {left,right}=extents(s),half=s.road.width/2,n=Math.max(1,Math.ceil(s.length/STEP)),over=.3
    const at=(d:number,o:number,h=0):V3=>[s.a.x+s.dx*d-s.dz*o,-(s.a.z+s.dz*d+s.dx*o),roads.height(s,Math.max(0,Math.min(1,d/s.length)))+h]
    for(let k=0;k<n;k++){
      const d=k?s.length*k/n:-over,e=k===n-1?s.length+over:s.length*(k+1)/n,mid=at((d+e)/2,0)
      if(!inArea(mid[0],-mid[1]))continue
      const block=blockAt(mid[0],-mid[1])
      strip([at(d,half),at(e,half),at(e,-half),at(d,-half)],'ASPHALT',SURFACE.road,block.ground)
      for(const [side,width] of [[1,right],[-1,left]]){
        const edge=side*half,out=side*(half+width),p=at((d+e)/2,out),rise=p[2]-land.at(p[0],-p[1])
        const beside=deckAt(p[0]-side*s.dz*.6,-p[1]+side*s.dx*.6,.6,s)
        const open=beside!==undefined&&Math.abs(beside-p[2])<1
        const rim=open?side*(half+width+.4):out
        const w=side>0?[at(d,rim,CURB),at(e,rim,CURB),at(e,edge,CURB),at(d,edge,CURB)]:[at(d,edge,CURB),at(e,edge,CURB),at(e,rim,CURB),at(d,rim,CURB)]
        if(rise>.4||open)strip(w,'PAVING',SURFACE.paving,block.ground)
        if(open||rise<.6)continue
        const a=at(d,out),b=at(e,out)
        barrier(a[0],-a[1],b[0],-b[1],Math.min(a[2],b[2])-1,Math.max(a[2],b[2])+3)
        const c=light(a[0],a[2],-a[1]),i=[a,b,[b[0],b[1],b[2]+1.05] as V3,[a[0],a[1],a[2]+1.05] as V3].map((v,i)=>block.walls.vert(v,(i===1||i===2?e-d:0)/4,i>1?.25:0,c))
        block.walls.face('PLAIN',...i);block.walls.face('PLAIN',i[3],i[2],i[1],i[0])
      }
    }
  }
  const srgb=(v:number)=>{v/=255;return 255*(v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055)}
  // Colours of the game's own models are linear, and the light is baked in.
  const model=(pos:ArrayLike<number>,norm:ArrayLike<number>,color:ArrayLike<number>,index:ArrayLike<number>,x:number,y:number,z:number,clip=false,into?:Block,glass=false)=>{
    const made=new Map<string,number>()
    for(let i=0;i<index.length;i+=3){
      const v=[0,1,2].map(k=>index[i+k])
      const cx=x+(pos[v[0]*3]+pos[v[1]*3]+pos[v[2]*3])/3,cz=z+(pos[v[0]*3+2]+pos[v[1]*3+2]+pos[v[2]*3+2])/3
      if(clip&&!inArea(cx,cz))continue
      const block=into??blockAt(cx,cz),f=v.map(n=>{
        const key=block.number+' '+n
        let q=made.get(key)
        if(q===undefined){
          const a=x+pos[n*3],b=y+pos[n*3+1],c=z+pos[n*3+2],nx=norm[n*3]/127,ny=norm[n*3+1]/127,nz=norm[n*3+2]/127
          const l=light(a,b,c,.82+.14*nx+.1*ny-.08*nz),flat=Math.abs(ny)>.7
          q=block.things.vert([a,-c,b],(flat?a:Math.abs(nx)>.7?c:a)/(glass?12:4),(flat?c:-b)/(glass?12:4),glass?[150,150,158]:times([srgb(color[n*3]),srgb(color[n*3+1]),srgb(color[n*3+2])],l.map(v=>v/200) as RGB))
          made.set(key,q)
        }
        return q
      })
      // Glass that lies flat is a pool or a skylight.
      block.things.face(!glass?'PLAIN':v.every(n=>norm[n*3+1]>89)?'WATER':'GLASS',...f)
    }
  }
  preparePiers(roads)
  const span=branko(roads)
  for(const b of [span.body,span.detail].map(b=>b.finish()) as Batch[])model(b.pos,b.norm,b.color,b.index,0,0,0,true)

  // The city's own landmarks, in the simpler shape they have from afar.
  const omit=new Set<number>(),archive=skylineArchive(map.skyline())
  for(const l of landmarks){
    for(const id of l.remove)omit.add(id)
    if(!inArea(l.x,l.z))continue
    const y=land.at(l.x,l.z)+.115,block=blockAt(l.x,l.z)
    archive(l.id)?.traverse((o:T.Object3D)=>{
      const g=(o as T.Mesh).geometry
      if(!g?.index)return
      model(g.attributes.position.array,g.attributes.normal.array,g.attributes.color.array,g.index.array,l.x,y,l.z,false,block,!!g.attributes.windowData)
    })
  }

  // Buildings: walls with a floor of doors or shops below rows of windows.
  buildings.forEach((b,n)=>{
    const [id,levels,height,style,flags,shape,,shops]=b,[ox,oz]=origin[n]
    if(flags&4||b[9])return
    const loops=rings(shape).filter(r=>r.length>5).map((r,k)=>{
      const p:[number,number][]=[]
      for(let i=0;i<r.length;i+=2)p.push([ox+r[i]*.1,-(oz+r[i+1]*.1)])
      const area=p.reduce((s,a,i)=>{const c=p[(i+1)%p.length];return s+a[0]*c[1]-c[0]*a[1]},0)
      return area>0===!k?p:p.reverse()
    })
    const outer=loops[0]
    if(!outer||!outer.every(([x,y])=>inArea(x,-y)))return
    const ground=outer.map(([x,y])=>land.at(x,-y)),low=Math.min(...ground),floors=Math.max(1,levels)
    const base=(low+Math.max(...ground))/2+CURB,top=base+Math.max(2.4,height*.1),storey=(top-base)/floors
    const block=blockAt(outer[0][0],-outer[0][1]),m=block.walls,seed=Math.abs(id)%6
    for(let i=0;i<outer.length;i++){const a=outer[i],c=outer[(i+1)%outer.length];barrier(a[0],-a[1],c[0],-c[1],low-1.5,Math.min(top,low+60))}
    if(omit.has(id))return
    const front=shops&&shops.length?'SHOPS':'GROUND',upper=style>=8&&style<=10?'OFFICE':'FACADE'+seed
    for(const p of loops)for(let i=0;i<p.length;i++){
      const a=p[i],c=p[(i+1)%p.length],l=Math.hypot(c[0]-a[0],c[1]-a[1])
      if(l<.05)continue
      const bays=Math.max(1,Math.round(l/3.2)),parts=Math.max(1,Math.round(l/10)),shade=.86+.14*(c[1]-a[1])/l
      const band=(texture:string,lo:number,hi:number,v0:number,v1:number)=>{
        for(let k=0;k<parts;k++){
          const q=[[k,lo,v0],[k+1,lo,v0],[k+1,hi,v1],[k,hi,v1]].map(([t,h,v])=>{
            const x=a[0]+(c[0]-a[0])*t/parts,y=a[1]+(c[1]-a[1])*t/parts
            // Pictures start at their top row.
            return m.vert([x,y,h],bays*t/parts/4,-v,light(x,h,-y,shade))
          })
          m.face(texture,...q)
        }
      }
      // Below the first floor the wall goes down to the lowest pavement.
      if(low<base)band('PLAIN',low-.3,base,0,(base-low+.3)/4)
      band(front,base,base+storey,0,1)
      if(floors>1)band(upper,base+storey,top,0,(floors-1)/4)
    }
    const flat=loops.flat(),holes:number[]=[]
    let count=0
    for(const p of loops.slice(0,-1)){count+=p.length;holes.push(count)}
    const faces=earcut(flat.flat(),holes),dim:RGB=[66,68,84]
    const roof=flat.map(([x,y])=>m.vert([x,y,top],x/4,y/4,dim))
    for(let i=0;i<faces.length;i+=3){
      const [a,c,d]=[flat[faces[i]],flat[faces[i+1]],flat[faces[i+2]]]
      const up=(c[0]-a[0])*(d[1]-a[1])-(c[1]-a[1])*(d[0]-a[0])>0
      m.face(flags&1?'TILES':'PLAIN',roof[faces[i]],roof[faces[i+(up?1:2)]],roof[faces[i+(up?2:1)]])
    }
  })

  // Lamp posts.
  for(const l of lamps){
    const m=blockAt(l.x,l.z).things
    const box=(x:number,z:number,w:number,d:number,lo:number,hi:number,c:RGB,texture:string)=>{
      const p=[[x-w,z+d],[x+w,z+d],[x+w,z-d],[x-w,z-d]],i=[lo,hi].flatMap(h=>p.map(([x,z])=>m.vert([x,-z,h],.5,.5,c)))
      for(let k=0;k<4;k++){const n=(k+1)%4;m.face(texture,i[k],i[n],i[n+4],i[k+4])}
      m.face(texture,i[4],i[5],i[6],i[7]);m.face(texture,i[3],i[2],i[1],i[0])
    }
    box(l.x,l.z,.07,.07,l.y-.3,l.y+lampHeight,[70,72,78],'PLAIN')
    box(l.x+l.dx*.8,l.z+l.dz*.8,.05+Math.abs(l.dx)*.75,.05+Math.abs(l.dz)*.75,l.y+lampHeight-.1,l.y+lampHeight,[70,72,78],'PLAIN')
    box(l.x+l.dx*1.4,l.z+l.dz*1.4,.28,.28,l.y+lampHeight-.24,l.y+lampHeight-.1,[255,214,150],'MARKING')
  }

  // The edge of the pilot.
  const corner:[number,number][]=[[AREA.west,AREA.north],[AREA.east,AREA.north],[AREA.east,AREA.south],[AREA.west,AREA.south]]
  corner.forEach(([x,z],i)=>{
    const [u,v]=corner[(i+1)%4],n=Math.hypot(u-x,v-z)/16,inX=i===3?1:i===1?-1:0,inZ=i===0?1:i===2?-1:0
    for(let k=0;k<n;k++){
      const a=[x+(u-x)*k/n+inX,z+(v-z)*k/n+inZ],c=[x+(u-x)*(k+1)/n+inX,z+(v-z)*(k+1)/n+inZ]
      const h=[a,c].map(([x,z])=>deckAt(x,z,4)??land.at(x,z)),lo=Math.min(land.at(a[0],a[1]),land.at(c[0],c[1]))
      barrier(a[0],a[1],c[0],c[1],lo-3,Math.max(...h)+12)
      if(roads.isWater(a[0],a[1])&&h[0]-land.at(a[0],a[1])<1)continue
      const m=blockAt((a[0]+c[0])/2,(a[1]+c[1])/2).walls
      const p=([[a,h[0],0],[c,h[1],0],[c,h[1]+2.4,1],[a,h[0]+2.4,1]] as [number[],number,number][]).map(([q,h,t],i)=>m.vert([q[0],-q[1],h],i===1||i===2?4:0,-t,light(q[0],h,q[1])))
      m.face('BARRIER',...p);m.face('BARRIER',p[3],p[2],p[1],p[0])
    }
  })

  const sections=blocks.map((b):Section=>{
    const x=AREA.west+b.column*BLOCK,y=-(AREA.north+b.row*BLOCK),tag=String(b.number)
    return {number:b.number,outline:[[x,y-BLOCK],[x+BLOCK,y-BLOCK],[x+BLOCK,y],[x,y]],
      solids:[...split('TRN_ROADA_BG'+tag,b.ground),...split('XB_BEOGRAD'+tag,b.walls),...split('XO_BEOGRAD'+tag,b.things)],
      // The search takes the first piece that is not above the car, and gives
      // up at the first wall.
      polys:[...b.polys].sort((p,q)=>rank(p)-rank(q)||top(q)-top(p))}
  })
  return {sections,lamps:lamps.length,walls:solids}
}
const rank=(p:Poly)=>p.flags&WALL?2:p.flags&BACKSTOP?1:0
const top=(p:Poly)=>Math.max(...p.v.map(v=>v[2]))
