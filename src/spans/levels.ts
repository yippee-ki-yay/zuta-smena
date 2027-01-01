import {inService} from '../area'
import {closestT,d2Seg,keyed,onSeg,type Road,type RoadNode,type Roads,type Segment,type Shore} from '../geo'

/** Solved decks and fine corrections around bridges and hillside streets. */
export interface LevelData {
  /** Road id to rows of [segment, start, end], in millimetres. */
  decks:Record<string,[number,number,number][]>
  /** Way id to the height of each point of a tram track, in centimetres. */
  trams?:Record<string,number[]>
  cells:[number,number][]
  /** Delta-coded rows on disk, decoded heights when sent to tile workers. */
  data:number[][]|Int16Array
  /** Metre-grid tiles [cell index, flat pairs of vertex index and relief units]. */
  fine?:[number,number[]][]
}
export const RELIEF_STEP=2,RELIEF_CELL=32,RELIEF_UNIT=.005
const N=RELIEF_CELL/RELIEF_STEP+1

export class Relief {
  private index:Uint16Array
  private data:Int16Array
  private rough:Uint8Array
  private fine:(Int16Array|undefined)[]=[]
  private i0=0
  private j0=0
  private w=0
  private h=0
  readonly source:LevelData
  constructor(source:LevelData){
    const {cells,data}=source
    const xs=cells.map(c=>c[0]),zs=cells.map(c=>c[1])
    if(cells.length){
      this.i0=Math.min(...xs);this.j0=Math.min(...zs)
      this.w=Math.max(...xs)-this.i0+1;this.h=Math.max(...zs)-this.j0+1
    }
    this.index=new Uint16Array(this.w*this.h)
    // Keep only the compact samples. Otherwise each worker clones millions
    // of JS numbers and decodes the same deltas again.
    this.data=data instanceof Int16Array?data:new Int16Array(cells.length*N*N)
    this.source={...source,data:this.data}
    this.rough=new Uint8Array(cells.length+1)
    cells.forEach(([i,j],k)=>{
      this.index[(j-this.j0)*this.w+i-this.i0]=k+1
      const offset=k*N*N
      let last=0
      for(let n=0;n<N*N;n++){
        const v=data instanceof Int16Array?data[offset+n]:(this.data[offset+n]=last+data[k][n])
        // Banks steeper than about one in three between two samples.
        if(n%N&&Math.abs(v-last)>130||n>=N&&Math.abs(v-this.data[offset+n-N])>130)this.rough[k+1]=1
        last=v
      }
      // Whether the 4 m and 8 m ground meshes would miss the correction.
      for(const [bit,m] of [[2,2],[4,4]])if(!this.follows(k*N*N,m))this.rough[k+1]|=bit
    })
    for(const [k,pairs] of source.fine??[]){
      // Some bends need just a finer triangulation, without a height offset.
      this.rough[k+1]=7
      if(!pairs.length)continue
      const samples=this.fine[k+1]=new Int16Array((RELIEF_CELL+1)**2)
      for(let n=0;n<pairs.length;n+=2)samples[pairs[n]]=pairs[n+1]
    }
  }
  private follows(o:number,m:number){
    const d=this.data
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){
      const a=Math.min(N-1-m,i-i%m),b=Math.min(N-1-m,j-j%m),s=(i-a)/m,t=(j-b)/m,q=o+b*N+a
      const y=(d[q]*(1-s)+d[q+m]*s)*(1-t)+(d[q+m*N]*(1-s)+d[q+m*N+m]*s)*t
      if(Math.abs(y-d[o+j*N+i])>5)return false
    }
    return true
  }
  private cell(x:number,z:number){
    const i=Math.floor(x/RELIEF_CELL)-this.i0,j=Math.floor(z/RELIEF_CELL)-this.j0
    return i<0||j<0||i>=this.w||j>=this.h?0:this.index[j*this.w+i]
  }
  at(x:number,z:number){
    const k=this.cell(x,z)
    if(!k)return 0
    const u=(x-Math.floor(x/RELIEF_CELL)*RELIEF_CELL)/RELIEF_STEP,v=(z-Math.floor(z/RELIEF_CELL)*RELIEF_CELL)/RELIEF_STEP
    const a=Math.min(N-2,u|0),b=Math.min(N-2,v|0),s=u-a,t=v-b,o=(k-1)*N*N+b*N+a,d=this.data
    const base=RELIEF_UNIT*((d[o]*(1-s)+d[o+1]*s)*(1-t)+(d[o+N]*(1-s)+d[o+N+1]*s)*t)
    const fine=this.fine[k]
    if(!fine)return base
    const X=u*RELIEF_STEP,Z=v*RELIEF_STEP,i=Math.min(RELIEF_CELL-1,X|0),j=Math.min(RELIEF_CELL-1,Z|0),f=X-i,g=Z-j,m=RELIEF_CELL+1,p=j*m+i
    return base+RELIEF_UNIT*((fine[p]*(1-f)+fine[p+1]*f)*(1-g)+(fine[p+m]*(1-f)+fine[p+m+1]*f)*g)
  }
  /** Whether this square has a bank that needs the finest grid. */
  steep(x:number,z:number){return !!(this.rough[this.cell(x+1,z+1)]&1)}
  uneven(x:number,z:number,road:boolean){return !!(this.rough[this.cell(x+1,z+1)]&(road?2:4))}
}

function split(roads:Roads,road:Road,s:Segment,n:number){
  const {grid}=roads,margin=road.width*.5+4.1,nodes:RoadNode[]=[s.a]
  for(let i=1;i<n;i++){
    const {x,z}=onSeg(s,i/n),key=keyed(x,z)
    if(roads.nodes.has(key))return [s]
    nodes.push({x,z,key,zoned:s.a.zoned,service:inService(x,z,20),signal:0,direction:0,links:[]})
  }
  nodes.push(s.b)
  grid.remove(s)
  const parts=nodes.slice(1).map((b,i):Segment=>({...s,a:nodes[i],b,i:s.i+i/n,along:s.along+s.length*i/n,length:s.length/n}))
  for(const q of parts){
    for(const node of [q.a,q.b]){
      const k=node.links.indexOf(s)
      if(k<0)node.links.push(q);else node.links[k]=q
    }
    if(q.a!==s.a)roads.nodes.set(q.a.key,q.a)
    grid.insert(q,q.a.x,q.a.z,q.b.x,q.b.z,margin)
  }
  road.segments.splice(road.segments.indexOf(s),1,...parts)
  road.points=[road.segments[0].a,...road.segments.map(q=>q.b)]
  return parts
}
// Streets drawn on the ground in the map although another passes beneath them:
// there the mapped bridge starts a few metres late. [lower street, upper ones]
export const late:[number,number[]][]=[
  [198424200,[10505762,135178636,195144026,714147749]],
  [198723963,[444460184]],
  [698078060,[1349078862,50071772,41311954,697889723,606131085,23893387,41234378,38922658]],
  [974683016,[41311229]],
  [257942565,[914681003,255071888]],
  [23815180,[196715509,200356446]],
  [23815084,[701310166,701310195]],
  [23714556,[627370446,701335610]],
  [440013479,[685068782,685068779]],
  [382198097,[23152072]],
  [41171641,[1101578888]],
  // On the old map around the taxi zone.
  [23152028,[240849424,240849402]],
  [166474863,[166474870]],
  [1376968867,[1118762853,1118762854]],
  [680561404,[466186117]],
  [53208240,[672713936,1546989680]],
  [1079889032,[1079889036]],
  [1376392925,[855394287]],
  [303984574,[23927027]],
  [10504232,[681075512]],
  [10503608,[356576953]],
  [1314448763,[1066139954]]
]
// Streets over an underpass that the map shows with no bridge at all.
const whole=new Set([606131085,23893387,41234378,38922658])
const ROOM=5.2
/** Carry the deck on across the whole width of the street below, with room
 * for the bank beside it. */
export function extendDecks(roads:Roads){
  // Twice, since one listed street can carry on from another.
  for(const [below,ids] of [...late,...late]){
    const lower=roads.byId.get(below)
    if(!lower)continue
    const over=(s:Segment,pad:number)=>{
      for(let i=0;i<=8;i++)for(const k of [-1,0,1]){
        const p=onSeg(s,i/8,k*s.road.width/2)
        for(const q of lower.segments){
          const t=closestT(q,p.x,p.z)
          if(d2Seg(q,p.x,p.z,t)<(lower.width/2+pad)**2)return true
        }
      }
      return false
    }
    for(const id of ids){
      const road=roads.byId.get(id)
      if(!road)continue
      // Only on from the end of a deck: the same two streets may meet again
      // on the ground further along.
      const joined=(q:Segment)=>whole.has(id)||[q.a,q.b].some(n=>n.links.some(e=>e.elevated&&!e.road.tunnel))
      const parts=road.segments.filter(s=>!s.elevated&&joined(s)&&over(s,ROOM))
        .flatMap(s=>s.length>7?split(roads,road,s,Math.ceil(s.length/6)):[s])
        .concat(road.segments.filter(s=>!s.elevated&&!joined(s)&&s.length<=7))
      for(let more=true;more;){
        more=false
        for(const q of parts){
          if(q.elevated||!joined(q)||!over(q,ROOM))continue
          q.elevated=more=true;q.ya=roads.land.at(q.a.x,q.a.z);q.yb=roads.land.at(q.b.x,q.b.z)
        }
      }
    }
  }
}

/** Put the decks at their solved heights. Runs after the graded profiles. */
export function applyLevels(roads:Roads,data:LevelData){
  for(const [id,rows] of Object.entries(data.decks)){
    const road=roads.byId.get(+id)
    if(!road)continue
    for(const [i,a,b] of rows){
      const s=road.segments.find(q=>Math.abs(q.i-i)<1e-4)
      if(s?.elevated){s.ya=a/1000;s.yb=b/1000}
    }
  }
}

/** The segment that carries on from s beyond one of its ends. */
export const follows=(s:Segment,q:Segment)=>{
  for(const n of [s.a,s.b])if(q.a===n||q.b===n){
    const k=(s.a===n)===(q.a===n)?1:-1
    if(k*(s.dx*q.dx+s.dz*q.dz)<-.8)return true
  }
  return false
}
/** Where a lane ends on a bridge, its rail closes in over some metres instead
 * of standing across that lane. */
export function flares(roads:Roads,buried:(s:Segment)=>boolean){
  for(const r of roads.roads)for(const s of r.segments){
    if(!s.elevated||buried(s))continue
    const extra=(n:RoadNode)=>Math.min(2.7,Math.max(0,...n.links.filter(q=>q!==s&&follows(s,q)).map(q=>(q.road.width-r.width)/2)))
    const a=extra(s.a),b=extra(s.b)
    if(Math.max(a,b)>.12)s.flare=[a,b,Math.min(s.length,Math.max(6,Math.max(a,b)*9))]
  }
}
/** Mark the ends of decks where a street on the ground carries on. The round
 * end of a piece reaches some way past the next one, so where the last piece
 * is short the ones behind it stop at the same line. */
export function landfalls(roads:Roads){
  for(const r of roads.roads)for(const s of r.segments){
    if(!s.elevated)continue
    for(const k of [-1,1] as const){
      const n=k<0?s.a:s.b
      if(!n.links.some(q=>!q.elevated)||Math.abs(roads.land.at(n.x,n.z)-(k<0?s.ya:s.yb))>=.4)continue
      const shore:Shore=[n.x,n.z,s.dx*k,s.dz*k]
      let q=s,from=n,left=r.width/2+1.2
      for(;;){
        // The street a piece comes down to itself always counts first.
        if(q.a===from)q.shoreA=q===s?shore:q.shoreA??shore
        else q.shoreB=q===s?shore:q.shoreB??shore
        left-=q.length
        const at:RoadNode=q.a===from?q.b:q.a
        const next:Segment|undefined=at.links.find(e=>e!==q&&e.elevated&&Math.abs(e.dx*s.dx+e.dz*s.dz)>.9)
        if(left<=0||!next)break
        from=at;q=next
      }
    }
  }
}
