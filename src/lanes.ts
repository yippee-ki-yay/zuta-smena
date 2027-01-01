import {apron} from './apron'
import {transitLanes} from './markings'
import {kerbAt} from './kerbs'
import {closestT,d2Seg,mix,type Road,type RoadNode,type Roads,type Segment,type XZ} from './geo'

// The map cuts one street into many ways, each with its own number of lanes
// about its own centre. Painted one by one, the lines of a street jump half a
// lane wherever that number changes. Here every way learns which one carries
// it on, and the lines of the wider of the two ease over to meet the other's.
//
// Offsets are metres to the right of the centre line, looking along the way.
// Line 0 is the left edge, line `lanes` the right one.

/** Lines moved at one end of a way: by how much each, over what length. */
interface Shift {atStart:boolean;by:number[];length:number;done:number;even:boolean}
/** Lanes of a one-way half kept off those that come the other way: how far each
 * lane is moved over, every few metres from the node where the halves meet. */
interface Aside {atStart:boolean;by:number[][];done:number}
interface Join {road:Road;/** Drawn in the opposite direction. */ flip:boolean}
type Span=[from:number,to:number]
export interface Course {
  start?:Join; end?:Join
  shifts:Shift[]
  /** For traffic alone. The paint has its own way of giving out where halves overlap. */
  asides:Aside[]
  /** Where junctions and crossings interrupt every line. */
  gaps:Span[]
  /** Where a side street joins and a solid line turns into a broken one. */
  open:Span[]
  /** From a bridge to the next junction on either side, with lines along the edges. */
  rims:Span[]
  /** Position along the whole street, so that dashes keep their rhythm. */
  phase:number; dir:1|-1; street:number
}
/** From the middle of a street to the middle of the nearest car. */
const BERTH=1.4
/** What two cars need to pass each other. */
const ROOM=2.7
/** Between the middles of two cars side by side. */
const SIDE=2.3
/** How far the halves are followed, and how closely. */
const REACH=80,STEP=4
const LINKS=new Set([5,7,9,11,13])
/** From the edge of the lanes to the middle of the line along it. */
const INSET=.26
/** Between the two lines that part oncoming lanes. */
const PAIR=.28
/** A slip road gives way to the streets it joins. */
const rank=(r:Road)=>(LINKS.has(r.idx)?r.idx-2.5:r.idx)+r.lanes*.01
/** Whose lines go on where two streets overlap. A slip road, however fast,
 * gives way to the main road beside it. */
const weight=(r:Road)=>rank(r)+(r.idx>=6&&!LINKS.has(r.idx)?10:0)
const base=(r:Road,k:number)=>r.width*(k/r.lanes-.5)
const middle=(r:Road)=>r.one||r.lanes===1?0:base(r,r.lanes-r.forward)
const first=(r:Road)=>r.segments[0],last=(r:Road)=>r.segments[r.segments.length-1]
const nodeAt=(r:Road,atStart:boolean)=>atStart?first(r).a:last(r).b
const segAt=(r:Road,atStart:boolean)=>atStart?first(r):last(r)
/** Unit vector out of the node along one of its segments. */
const out=(n:RoadNode,s:Segment)=>s.a===n?1:-1
/** How far a point lies to the right of a segment's line. */
const beside=(s:Segment,p:XZ)=>(p.z-s.a.z)*s.dx-(p.x-s.a.x)*s.dz
const crosses=(s:Segment,q:Segment)=>beside(s,q.a)*beside(s,q.b)<0&&beside(q,s.a)*beside(q,s.b)<0
const opposite=(n:RoadNode,s:Segment,q:Segment)=>-(s.dx*q.dx+s.dz*q.dz)*out(n,s)*out(n,q)
/** Whether q runs into, or out of, the node at one end of its way. */
const isEnd=(n:RoadNode,q:Segment)=>q===first(q.road)&&q.a===n||q===last(q.road)&&q.b===n

export class Lanes {
  private courses=new Map<Road,Course>()
  private joins=new Map<string,Join|undefined>()
  private mitres=new Map<Segment,[number,number,number,number]>()
  private rivals=new Map<Segment,Segment[]>()
  private own=new Map<Road,{gaps:Span[];open:Span[]}>()
  private facing=new Map<Segment,Segment[]>()
  private close=new Map<Segment,Segment[]>()
  private sides=new Map<Segment,Segment[]>()
  private touching=new Map<number,Span[]>()
  constructor(readonly roads:Roads){}

  private best(r:Road,atStart:boolean):Segment|undefined{
    const n=nodeAt(r,atStart),s=segAt(r,atStart)
    let least=.2,found:Segment|undefined
    for(const q of n.links){
      const c=q.road
      if(c===r||c.idx<2||!isEnd(n,q)||c.segments.length<1||(c.bits&8)!==(r.bits&8)||c.tunnel!==r.tunnel)continue
      const flip=out(n,q)===out(n,s)
      if(r.one!==c.one||r.one&&flip)continue
      const straight=opposite(n,s,q)
      if(straight<.86)continue
      const score=1-straight+(c.name===r.name?0:.05)+Math.abs(rank(c)-rank(r))*.012
      if(score<least){least=score;found=q}
    }
    return found
  }
  /** The way that carries this one on, when each is the other's best choice. */
  join(r:Road,atStart:boolean):Join|undefined{
    const key=r.id+(atStart?'a':'b')
    if(this.joins.has(key))return this.joins.get(key)
    let result:Join|undefined
    if(r.idx>=2&&r.segments.length){
      const q=this.best(r,atStart),n=nodeAt(r,atStart)
      if(q){
        const there=first(q.road).a===n
        if(this.best(q.road,there)?.road===r)result={road:q.road,flip:there===atStart}
      }
    }
    this.joins.set(key,result)
    return result
  }
  private heightAt(s:Segment,n:RoadNode){return s.elevated?s.a===n?s.ya:s.yb:this.roads.land.at(n.x,n.z)}
  private signalled(n:RoadNode){
    return !!(n.signal&1)||n.links.some(s=>s.length<24&&s.road.idx>=2&&!!((s.a===n?s.b:s.a).signal&1))
  }
  /** What a node does to the lines of a way that reaches it on segment s. */
  private pause(n:RoadNode,s:Segment,goesOn:boolean):[gap:number,open:number]{
    let gap=n.signal&2?2.75:0,open=0
    for(const q of n.links){
      if(q===s||q.road===s.road||q.road.idx<2||Math.abs(this.heightAt(q,n)-this.heightAt(s,n))>1)continue
      if(Math.abs(q.dx*s.dx+q.dz*s.dz)>=.8)continue
      const reach=Math.min(11,q.road.width*.5/Math.max(.6,Math.abs(q.dx*s.dz-q.dz*s.dx))+1)
      if(goesOn&&rank(s.road)>rank(q.road)+.5&&(q.road.idx<6||LINKS.has(q.road.idx))&&!this.signalled(n))open=Math.max(open,reach)
      else gap=Math.max(gap,reach)
    }
    return [gap,open]
  }
  private pauses(r:Road){
    let result=this.own.get(r)
    if(result)return result
    result={gaps:[],open:[]}
    r.segments.forEach((s,i)=>{
      for(const n of i?[s.b]:[s.a,s.b]){
        const end=n===nodeAt(r,true)&&!i&&n===s.a?this.join(r,true):s===last(r)&&n===s.b?this.join(r,false):true
        const [gap,open]=this.pause(n,s,!!end),d=n===s.a?s.along:s.along+s.length
        if(gap)result!.gaps.push([d-gap,d+gap])
        if(open>gap)result!.open.push([d-open,d+open])
      }
    })
    this.own.set(r,result)
    return result
  }
  of(r:Road):Course{
    const known=this.courses.get(r)
    if(known)return known
    // Walk to one end of the street, then number all of it from there.
    let head=r,backward=false
    const seen=new Set([r])
    for(;;){
      const j=this.join(head,!backward)
      if(!j||seen.has(j.road))break
      seen.add(j.road);head=j.road
      if(j.flip)backward=!backward
    }
    const chain:[Road,boolean][]=[]
    let at=0,road:Road|undefined=head,dir=!backward
    const listed=new Set<Road>()
    while(road&&!listed.has(road)){
      listed.add(road);chain.push([road,dir])
      this.courses.set(road,{start:this.join(road,true),end:this.join(road,false),shifts:[],asides:[],gaps:[],open:[],rims:[],
        phase:dir?at:at+road.length,dir:dir?1:-1,street:head.id})
      at+=road.length
      const j:Join|undefined=this.join(road,!dir)
      if(j?.flip)dir=!dir
      road=j?.road
    }
    this.interrupt(chain.map(q=>q[0]))
    for(const [q] of chain)for(const atStart of [true,false]){this.settle(q,atStart);this.keepOff(q,atStart)}
    return this.courses.get(r)!
  }
  /** Along the whole street, as a wide junction reaches past a short way. */
  private interrupt(chain:Road[]){
    const course=(r:Road)=>this.courses.get(r)!
    const onStreet=(r:Road,[a,b]:Span):Span=>{
      const c=course(r),u=c.phase+c.dir*a,v=c.phase+c.dir*b
      return u<v?[u,v]:[v,u]
    }
    const merge=(spans:Span[],least:number)=>{
      spans.sort((a,b)=>a[0]-b[0])
      const merged:Span[]=[]
      for(const s of spans){
        const p=merged[merged.length-1]
        if(p&&s[0]-p[1]<least)p[1]=Math.max(p[1],s[1])
        else merged.push([...s])
      }
      return merged
    }
    const all=(kind:'gaps'|'open')=>chain.flatMap(r=>this.pauses(r)[kind].map(s=>onStreet(r,s)))
    // No stray dash between two halves of one junction.
    const gaps=merge(all('gaps'),7),open=merge(all('open'),.1),rims:Span[]=[]
    for(const r of chain)for(const s of r.segments){
      if(!s.elevated||r.idx<6)continue
      const [a,b]=onStreet(r,[s.along,s.along+s.length])
      if(rims.length&&rims[rims.length-1][0]<=a&&rims[rims.length-1][1]>=b)continue
      let from=-Infinity,to=Infinity
      for(const [p,q] of gaps){if(q<=b)from=Math.max(from,q);if(p>=a)to=Math.min(to,p)}
      rims.push([Math.min(a,from),Math.max(b,to)])
    }
    for(const r of chain){
      const c=course(r)
      const here=(spans:Span[])=>spans.map(([a,b]):Span=>{
        const p=(a-c.phase)*c.dir,q=(b-c.phase)*c.dir
        return p<q?[p,q]:[q,p]
      }).filter(([a,b])=>b>0&&a<r.length).sort((a,b)=>a[0]-b[0])
      c.gaps=here(gaps);c.open=here(open);c.rims=here(merge(rims,0))
    }
  }
  private blocked(r:Road,atStart:boolean){
    const d=atStart?.05:r.length-.05
    // A zebra alone does not excuse a jump on its other side.
    return this.pause(nodeAt(r,atStart),segAt(r,atStart),true)[0]>3
      &&this.courses.get(r)!.gaps.some(([a,b])=>a<=d&&b>=d)
  }
  /** Move the lines over, on through the next piece of the street when this one is short. */
  private add(r:Road,atStart:boolean,by:number[],length:number,even:boolean){
    const run:[Road,boolean,number[],number][]=[]
    let road=r,done=0
    for(;;){
      run.push([road,atStart,by,done]);done+=road.length
      const c=this.of(road),far=atStart?c.end:c.start
      if(done>=length||!far||run.length>8)break
      const q=far.road
      if(q===r||q.lanes!==road.lanes||Math.abs(q.width-road.width)>.05||!road.one&&q.forward!==(far.flip?road.lanes-road.forward:road.forward))break
      if(far.flip){atStart=!atStart;by=by.map((_,i)=>-by[by.length-1-i])}
      road=q
    }
    length=Math.min(length,done)
    for(const [q,atStart,by,done] of run)this.courses.get(q)!.shifts.push({atStart,by,length,done,even})
  }
  /** Bring the lines at one end of a way to those of its neighbour. */
  private settle(r:Road,atStart:boolean){
    const c=this.courses.get(r)!,j=atStart?c.start:c.end
    if(r.lanes<2)return
    const parted=this.part(r,atStart)
    if(parted)return this.add(r,atStart,parted.by,parted.length,false)
    if(!j||j.road===r||this.part(j.road,j.flip===atStart))return
    const q=j.road,{flip}=j
    // The narrow way has no room to give, so the wide one moves.
    if(r.width<q.width-.03||Math.abs(r.width-q.width)<=.03&&(r.length<q.length||r.length===q.length&&r.id<q.id))return
    if(this.blocked(r,atStart))return
    const place=(k:number)=>flip?-base(q,q.lanes-k):base(q,k)
    let skip:number
    if(r.one){
      const more=r.lanes-q.lanes
      skip=more>0?this.newLanesLeft(r,q,atStart,more):0
    }else{
      const ours=r.lanes-r.forward,theirs=q.lanes===1?.5:flip?q.forward:q.lanes-q.forward
      skip=ours-theirs
    }
    // A bus lane stays a bus lane. The lane that is new opens inside it.
    const bus=(w:Road,right:boolean)=>w.lanes>1&&!!((transitLanes[w.id]??0)&(right?1<<(w.lanes-1):1))
    const least=bus(r,false)&&bus(q,flip)?1:0,most=q.lanes-(bus(r,true)&&bus(q,!flip)?1:0)
    const by=Array.from({length:r.lanes+1},(_,k)=>{
      const to=k===0?0:k===r.lanes?q.lanes:k===1&&least?1:k===r.lanes-1&&most<q.lanes?most:Math.max(least,Math.min(most,k-skip))
      return place(to)-base(r,k)
    })
    // A bus lane that opens or ends here has the kerb for its outer edge.
    for(const right of [false,true])if(bus(r,right)&&!bus(q,right!==flip)){
      by[right?r.lanes:0]=(right?1:-1)*Math.min(0,kerbAt(r,right?1:0,atStart?0:r.length))
    }
    const far=atStart?c.end:c.start,move=Math.max(...by.slice(1,-1).map(Math.abs),0)
    if(Math.max(move,Math.abs(by[0]),Math.abs(by[r.lanes]))<.03)return
    const busy=far&&(far.road.lanes!==r.lanes||Math.abs(far.road.width-r.width)>.05)
    this.add(r,atStart,by,Math.min(Math.max(10,move*15),busy?Math.max(6,r.length):Infinity),true)
  }
  /** How many of the lanes that r has over q open on its left. */
  private newLanesLeft(r:Road,q:Road,atStart:boolean,more:number){
    const n=nodeAt(r,atStart),s=segAt(r,atStart)
    let left=0,right=0
    // A slip road beside it brings or takes the lane on its own side.
    for(const e of n.links){
      if(e.road===r||e.road===q||e.road.idx<2)continue
      const k=out(n,e),dot=(e.dx*s.dx+e.dz*s.dz)*k*(atStart?-1:1)
      if(dot<.35)continue
      if((-e.dx*s.dz+e.dz*s.dx)*k>0)right+=e.road.lanes;else left+=e.road.lanes
    }
    if(!left!==!right)return left?more:0
    const turns=r.turns?r.turns.split('|'):[]
    if(turns.length===r.lanes){
      const only=(t:string,side:string)=>t.includes(side)&&!t.includes('through')
      left=turns.findIndex(t=>!only(t,'left'));right=[...turns].reverse().findIndex(t=>!only(t,'right'))
      if(left<0||right<0)return 0
      if(left&&!right)return Math.min(more,left)
      if(right&&!left)return Math.max(0,more-right)
      if(left&&right)return Math.min(more,Math.max(left,more-right))
    }
    // Otherwise see to which side the centre line itself moves over.
    const o=segAt(q,first(q).a===n),a=this.at(r,atStart?Math.min(28,r.length):Math.max(0,r.length-28),0)
    const k=(o.dx*s.dx+o.dz*s.dz)>.9985?((a.x-n.x)*-o.dz+(a.z-n.z)*o.dx):0
    return k<-.8?more:0
  }
  /** One of two ways into which a wider street parts: keep to its own half. */
  part(r:Road,atStart:boolean):{by:number[];length:number;/** Half the width of the street that parts. */half:number;right:boolean;/** The other half, if it comes the other way. */opposed?:Road;/** The middle of the street that parts, and how far our lanes are from halfway to its own. */edge:number;aims:number[]}|undefined{
    if(!r.one||r.bits&8)return
    const n=nodeAt(r,atStart),s=segAt(r,atStart)
    for(const w of n.links){
      const W=w.road
      if(W===r||W.idx<2||W.lanes<2||W.bits&8||!isEnd(n,w)||opposite(n,s,w)<.7)continue
      const other=n.links.find(q=>q!==s&&q!==w&&q.road.one&&q.road!==W&&q.road!==r&&q.road.idx>=2&&isEnd(n,q)&&opposite(n,q,w)>.7
        &&(W.one?(q.a===n)===atStart:(q.a===n)!==atStart))
      if(!other)continue
      const flip=(w.a===n)===atStart
      let edge:number
      if(!W.one)edge=flip?-middle(W):middle(W)
      else{
        if(flip||r.lanes+other.road.lanes!==W.lanes||Math.min(r.lanes,other.road.lanes)<2)continue
        const k=out(n,other),onRight=(-other.dx*s.dz+other.dz*s.dx)*k>0
        edge=onRight?-W.width/2:W.width/2-r.width
      }
      const by=Array.from({length:r.lanes+1},(_,k)=>edge+k*W.width/W.lanes-base(r,k)),need=by[0]
      // At a motorway fork the new outside lane opens from the edge of
      // the incoming carriageway. Extending it at full width puts it on grass.
      if(!W.one&&r.idx>=10){
        const incoming=flip?W.lanes-W.forward:W.forward
        for(let i=incoming+1;i<=r.lanes;i++)by[i]=edge+incoming*W.width/W.lanes-base(r,i)
      }
      const k=flip?-1:1,rx=-w.dz*k,rz=w.dx*k
      let length=0
      for(let d=2;d<=60&&d<r.length;d+=2){
        const p=this.at(r,atStart?d:r.length-d,0),e=(p.x-n.x)*rx+(p.z-n.z)*rz
        if(Math.sign(need)*e>=Math.abs(need)){length=d;break}
      }
      // Halfway to the lane that carries it on.
      const there=W.one?r.lanes:flip?W.lanes-W.forward:W.forward,wide=W.width/W.lanes
      const aims=Array.from({length:r.lanes},(_,i)=>
        (W.width/2-(Math.min(r.lanes-1-i,there-1)+.5)*wide-base(r,i+.5))/2)
      return {by,aims,edge,half:W.width/2,right:need>0,opposed:W.one?undefined:other.road,length:Math.max(6,length||Math.min(40,Math.abs(need)*10))}
    }
  }
  /** A way and those that carry it on, with the distance to the start of each. */
  private onward(r:Road,atStart:boolean,same:boolean){
    const run:[Road,number][]=[]
    let road=r,done=0
    for(;;){
      run.push([road,done]);done+=road.length
      const far=this.join(road,!atStart)
      if(done>=REACH||!far||far.flip||run.some(q=>q[0]===far.road))break
      if(same&&(far.road.lanes!==r.lanes||Math.abs(far.road.width-r.width)>.05))break
      road=far.road
    }
    return run
  }
  private keepOff(r:Road,atStart:boolean){
    const p=this.part(r,atStart)
    if(!p?.opposed)return
    const there=first(p.opposed).a===nodeAt(r,atStart)
    const ours=this.onward(r,atStart,true),theirs=this.onward(p.opposed,there,false)
    const spot=(run:[Road,number][],atStart:boolean,d:number)=>{
      const [q,done]=run.filter(q=>q[1]<=d).at(-1)!,at=atStart?d-done:q.length-d+done
      return d-done>q.length?undefined:{q,at,p:this.at(q,at,0)}
    }
    const w=r.width/r.lanes,easing=Math.max(8,Math.abs(p.edge)*12),opening=segAt(r,atStart).length
    const by:number[][]=Array.from({length:r.lanes},()=>[])
    let widest=0
    for(let d=0;d<=REACH;d+=STEP){
      const a=spot(ours,atStart,d),b=spot(theirs,there,d)
      if(!a||!b)break
      const s=a.q.segments.find(s=>s.along+s.length>=a.at)??last(a.q)
      // Halfway between the halves, the line that neither side may cross. It
      // starts from the middle of the street, which need not be on its axis.
      const between=((b.p.x-a.p.x)*s.dz-(b.p.z-a.p.z)*s.dx)/2
      // Some halves cross over on the map. Others soon run together again,
      // which is for the node at that end to settle.
      if(d&&d<=8&&between<0)return
      if(between<widest-.15){
        for(const f of [.6,.25])for(const o of by)o.push(o[o.length-1]*f)
        break
      }
      widest=Math.max(widest,between)
      const line=p.edge*Math.max(0,1-d/easing)-between,room=mix(BERTH,ROOM/2,Math.min(1,d/12))
      const inner=line+room-base(r,.5)
      if(inner<=0&&d>opening)break
      by.forEach((o,i)=>o.push(Math.max(0,inner-i*(w-SIDE),p.aims[i]*(1-d/opening))))
    }
    if(by[0].every((o,k)=>Math.abs(o-Math.max(0,p.aims[0]*(1-k*STEP/opening)))<.05))return
    for(const [q,done] of ours)if(done<by[0].length*STEP)this.of(q).asides.push({atStart,by,done})
  }
  /** How far a lane is moved over to stay clear of the lanes that come the
   * other way, where the two halves of a street run together. */
  aside(r:Road,i:number,d:number){
    let o=0
    for(const s of this.of(r).asides){
      const t=((s.atStart?d:r.length-d)+s.done)/STEP,k=Math.floor(t),by=s.by[i]
      if(k<by.length)o+=mix(by[k],by[k+1]??0,t-k)
    }
    return o
  }
  /** Where along the way those moves change. */
  bends(r:Road,i:number){
    const out:number[]=[]
    for(const s of this.of(r).asides){
      const by=s.by[i]
      for(let k=1;k<=by.length;k++){
        if(Math.abs((by[k-1]??0)-2*(by[k]??0)+(by[k+1]??0))<.02)continue
        const d=k*STEP-s.done
        if(d>0&&d<r.length)out.push(s.atStart?d:r.length-d)
      }
    }
    return out
  }
  /** Where line k runs at a distance along the way. */
  offset(r:Road,k:number,d:number){
    let o=base(r,k)
    for(const s of this.of(r).shifts){
      const t=((s.atStart?d:r.length-d)+s.done)/s.length
      if(t<1)o+=s.by[k]*(s.even?1-t*t*(3-2*t):1-t)
    }
    return o
  }
  /** Whether a lane beside line k has shrunk to nothing here, so that the line
   * would run into its neighbour or the edge. Of two, the left one goes on,
   * unless the right one is `firm`. */
  closed(r:Road,k:number,d:number,firm=false){
    if(!this.of(r).shifts.length)return false
    const o=this.offset(r,k,d)
    return o-this.offset(r,k-1,d)<1||this.offset(r,firm?k+1:r.lanes,d)-o<1
  }
  /** The middle of a lane, counted from the left. */
  lane(r:Road,i:number,d:number){
    return this.of(r).shifts.length?(this.offset(r,i,d)+this.offset(r,i+1,d))/2:base(r,i+.5)
  }
  /** Sideways vectors at both ends of a segment, so that offset lines meet. */
  private mitre(s:Segment){
    let m=this.mitres.get(s)
    if(m)return m
    const r=s.road,i=r.segments.indexOf(s),corner=(atStart:boolean):[number,number]=>{
      let q:Segment|undefined=r.segments[atStart?i-1:i+1],k=1
      if(!q){
        const j=this.join(r,atStart)
        if(j){q=segAt(j.road,j.flip===atStart);k=j.flip?-1:1}
        else if(first(r).a===last(r).b)q=segAt(r,!atStart)
      }
      const x=-s.dz,z=s.dx
      if(!q)return [x,z]
      const u=x-q.dz*k,v=z+q.dx*k,c=(u*x+v*z)
      return c<.9?[x,z]:[u/c,v/c]
    }
    m=[...corner(true),...corner(false)]
    this.mitres.set(s,m)
    return m
  }
  on(s:Segment,d:number,off:number):XZ{
    const m=this.mitre(s),t=d/s.length
    return {x:mix(s.a.x+m[0]*off,s.b.x+m[2]*off,t),z:mix(s.a.z+m[1]*off,s.b.z+m[3]*off,t)}
  }
  at(r:Road,d:number,off:number){
    const s=r.segments.find(s=>s.along+s.length>=d)??last(r)
    return this.on(s,d-s.along,off)
  }
  /** Other streets whose asphalt comes within three metres of this segment's. */
  private around(s:Segment){
    let list=this.close.get(s)
    if(list)return list
    list=[]
    for(const q of this.roads.grid.within((s.a.x+s.b.x)/2,(s.a.z+s.b.z)/2,s.length/2+12)){
      if(q.road===s.road||q.road.idx<2||q.road.tunnel!==s.road.tunnel)continue
      if(s.elevated&&q.elevated&&Math.abs(q.ya+q.yb-s.ya-s.yb)>5)continue
      const reach=((s.road.width+q.road.width)/2+3)**2
      if(d2Seg(s,q.a.x,q.a.z)>reach&&d2Seg(s,q.b.x,q.b.z)>reach&&d2Seg(q,s.a.x,s.a.z)>reach&&d2Seg(q,s.b.x,s.b.z)>reach&&!crosses(s,q))continue
      list.push(q)
    }
    this.close.set(s,list)
    return list
  }
  /** Halves of one street, not the short links between them. */
  private opposed(s:Segment,q:Segment){
    return s.road.one&&q.road.one&&s.road.lanes>1&&q.road.lanes>1&&Math.abs(s.road.idx-q.road.idx)<3&&s.dx*q.dx+s.dz*q.dz<-.94
  }
  private height(s:Segment,p:XZ){return s.elevated?mix(s.ya,s.yb,closestT(s,p.x,p.z)):this.roads.land.at(p.x,p.z)}
  /** Whether two streets lie on one level here. */
  private level(s:Segment,q:Segment,p:XZ){
    if(!s.elevated&&!q.elevated)return true
    return Math.abs(this.height(s,p)-this.height(q,p))<.8
  }
  /** Where the line along one edge runs, and how far it is from the one of the
   * other half of the street. Halves that run together share a double line. */
  edge(s:Segment,side:1|-1,d:number){
    const r=s.road,plain=this.offset(r,side>0?r.lanes:0,s.along+d)-side*INSET
    // On the bend of Autoput za Niš the two mapped carriageways are only
    // seven metres apart. Keep the median paint between their innermost
    // lane lines even where the nominal widths overlap by a full lane.
    const reach=r.width/r.lanes*(r.idx===10&&r.lanes>=3?.65:.5)
    let apart=Infinity
    if(r.one&&!r.tunnel){
      let list=this.facing.get(s)
      if(!list){
        list=this.around(s).filter(q=>this.opposed(s,q))
        this.facing.set(s,list)
      }
      const p=list.length?this.on(s,d,plain):undefined,m=p&&this.on(s,d,0)
      if(p&&m)for(const q of list){
        const e=(p.x-q.a.x)*q.dx+(p.z-q.a.z)*q.dz
        if(e<-.6||e>q.length+.6)continue
        // Seen from the other half: this one, its middle, and the line there.
        const k=Math.sign(beside(q,m)),toward=((q.b.x+q.a.x)/2-m.x)*-s.dz+((q.b.z+q.a.z)/2-m.z)*s.dx
        if(toward*side<0||!this.level(s,q,p))continue
        const at=q.along+Math.max(0,Math.min(q.length,e)),line=this.offset(q.road,k>0?q.road.lanes:0,at)-k*INSET
        const gap=(beside(q,p)-line)*k
        // Deeper in, one of the two is drawn in the wrong place on the map.
        if(gap> -2*reach)apart=Math.min(apart,gap)
      }
    }
    // Split the correction between the two facing edges.
    const by=Math.min(reach,Math.max(0,(PAIR-apart)/2))
    return {off:plain-side*by,apart}
  }
  /** Where the halves of a street touch, and on for as long as they stay close:
   * no island fits between them, so a line has to part them. */
  shared(r:Road,side:1|-1):Span[]{
    if(!r.one)return []
    const key=r.id*side,known=this.touching.get(key)
    if(known)return known
    const out:Span[]=[]
    let from=-1,least=Infinity
    const end=(d:number)=>{if(from>=0&&least<.6)out.push([from,d]);from=-1;least=Infinity}
    for(const s of r.segments){
      const n=Math.max(1,Math.ceil(s.length/3))
      for(let i=0;i<n;i++){
        const d=(i+.5)*s.length/n,{apart}=this.edge(s,side,d)
        if(apart>1.6){end(s.along+i*s.length/n);continue}
        if(from<0)from=s.along+i*s.length/n
        least=Math.min(least,apart)
      }
    }
    end(r.length)
    this.touching.set(key,out)
    return out
  }
  /** Whether the edge of a way has a line on this side, junctions apart. */
  edged(s:Segment,side:1|-1,d:number){
    const r=s.road,c=this.of(r),at=s.along+d,on=([a,b]:Span)=>at>=a&&at<=b
    if(r.idx<3||r.bits&8||r.lanes<2&&r.idx<6)return false
    if(r.idx>=6&&(r.idx>=8||s.elevated||this.busAt(r,side))||r.idx>=6&&c.rims.some(on))return true
    return this.shared(r,side).some(on)
  }
  /** Whether the outer lane on this side is for buses. */
  busAt(r:Road,side:1|-1){return !!((transitLanes[r.id]??0)&(side>0?1<<(r.lanes-1):1))}
  /** The line along an edge: whole, broken where another street opens beside
   * it, or none where that street's own line does. */
  border(s:Segment,side:1|-1,d:number):'none'|'whole'|'broken'{
    let list=this.sides.get(s)
    if(!list){
      const street=this.of(s.road).street
      list=this.around(s).filter(q=>!this.opposed(s,q)&&this.of(q.road).street!==street)
      this.sides.set(s,list)
    }
    if(!list.length)return 'whole'
    const r=s.road,k=side>0?r.lanes:0,off=this.offset(r,k,s.along+d),p=this.on(s,d,off),o=this.on(s,d,off+side*.9)
    let widest=0,theirs=false,broken=false
    for(const q of list){
      const dot=q.dx*s.dx+q.dz*s.dz
      if(Math.abs(dot)<.8){
        const t=closestT(q,o.x,o.z)
        if(Math.hypot(o.x-mix(q.a.x,q.b.x,t),o.z-mix(q.a.z,q.b.z,t))<q.road.width/2-.2&&this.level(s,q,o))broken=true
        continue
      }
      const e=(p.x-q.a.x)*q.dx+(p.z-q.a.z)*q.dz
      if(e<-.6||e>q.length+.6)continue
      // Its two edges, in metres out from ours.
      const sign=dot*side>0?1:-1,here=beside(q,p),at=Math.max(0,Math.min(q.length,e))
      const left=(this.offset(q.road,0,q.along+at)-here)*sign,right=(this.offset(q.road,q.road.lanes,q.along+at)-here)*sign
      const near=Math.min(left,right),far=Math.max(left,right)
      if(near>-.15||far<.05||!this.level(s,q,p))continue
      const over=weight(q.road)-weight(r)
      if(over>.001||over>-.001&&q.road.id<r.id){
        if(this.edged(q,sign>0?-1:1,at))return 'none'
        broken=true
      }else if(far>widest){widest=far;theirs=this.edged(q,sign,at)}
    }
    // A sliver between two edges has room for one line, the outer one.
    return broken||widest>1.2?'broken':widest&&theirs?'none':'whole'
  }
  /** Streets whose asphalt runs over this one and may own the ground there. */
  private beside(s:Segment){
    let list=this.rivals.get(s)
    if(list)return list
    const c=this.of(s.road)
    list=[]
    for(const q of this.around(s)){
      const even=Math.abs(weight(q.road)-weight(s.road))<.001
      if(weight(q.road)<weight(s.road)&&!even)continue
      if(even&&Math.abs(q.dx*s.dx+q.dz*s.dz)<.8)continue
      if(this.of(q.road).street===c.street)continue
      list.push(q)
    }
    this.rivals.set(s,list)
    return list
  }
  /** Whether a line may be painted here: on asphalt, and not on another street's lanes. */
  clear(s:Segment,p:XZ,between=false,edge=false){
    const across=(q:Segment)=>{
      const t=closestT(q,p.x,p.z)
      return Math.hypot(p.x-mix(q.a.x,q.b.x,t),p.z-mix(q.a.z,q.b.z,t))-q.road.width/2
    }
    if(across(s)>-.1&&!apron(p.x,p.z)&&![...this.roads.grid.at(p.x,p.z)].some(q=>q.road.idx>=2&&across(q)<-.12&&this.level(s,q,p)))return false
    return !this.covered(s,p,between,edge)
  }
  /** Whether a point on this segment lies on the lanes of a street that goes first. */
  covers(s:Segment,p:XZ){return this.covered(s,p,false,false)}
  /** Whether paint of this segment would lie on the lanes of another street. */
  private covered(s:Segment,p:XZ,between:boolean,edge:boolean){
    const list=this.beside(s)
    if(!list.length)return false
    let mine=-1
    for(const q of list){
      // The line between two halves of a street belongs to both of them.
      if(between&&this.opposed(s,q))continue
      const t=closestT(q,p.x,p.z)
      if(t<=0&&q===first(q.road)||t>=1&&q===last(q.road))continue
      const d=Math.hypot(p.x-mix(q.a.x,q.b.x,t),p.z-mix(q.a.z,q.b.z,t))-q.road.width/2
      const over=weight(q.road)>weight(s.road)+.001
      // Lane lines end a little before the line along the other street.
      if(d>(over&&!edge?.35:-.2)||!this.level(s,q,p))continue
      if(over)return true
      // Of two equal ways that merge, one keeps its lines.
      if(!edge&&d<-.35&&s.road.one&&q.road.one&&q.road.id<s.road.id&&q.dx*s.dx+q.dz*s.dz>.8)return true
      // Of two equal streets, `border` has already chosen one.
      if(edge)continue
      if(mine===-1){
        const u=closestT(s,p.x,p.z)
        mine=Math.hypot(p.x-mix(s.a.x,s.b.x,u),p.z-mix(s.a.z,s.b.z,u))-s.road.width/2
      }
      if(d<mine)return true
    }
    return false
  }
}
const cache=new WeakMap<Roads,Lanes>()
/** The lanes of a network. Worked out street by street, as they are needed. */
export function lanesOf(roads:Roads){
  let l=cache.get(roads)
  if(!l)cache.set(roads,l=new Lanes(roads))
  return l
}
