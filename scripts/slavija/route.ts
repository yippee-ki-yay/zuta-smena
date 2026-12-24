import {CatmullRomCurve3,Vector3} from 'three'
import type {XZ} from '../../src/geo'
import type {Impact} from '../../src/physics'

// Surveyed approaches 541623559 / 1290437974, fourth exit 676887121.
// Start one lane in from the tram tracks. Positive z runs south.
export const start={x:496.41,z:934.52,h:.129}
export const fountain={x:498.74,z:835.63}
const points=[
  [start.x,start.z],[498.26,920.3],[500.1,906],[500.72,898.45],
  [502.25,892.05],[504.41,885.7],[507.55,877.7],[511.3,870.3],
  [515.82,864.36],[522.5,859.2],[527.6,852.6],[531.37,844.3],
  [532.57,835.38],[531.22,826.73],[527.71,818.3],[521.89,811.55],
  [514.5,806.4],[506.06,803],[497.12,802.45],[488.9,804.3],
  [481.18,808.16],[474.29,814.13],[468.63,820.9],[463.16,824.36],
  [455.55,825.46],[447.42,824.11],[440.95,821.69],[435.12,818.25],
  [428.04,811.81],[420.58,804.35],[409.93,794.57],
]
const curve=new CatmullRomCurve3(points.map(([x,z])=>new Vector3(x,0,z)))
export const line=curve.getSpacedPoints(116).map(({x,z})=>({x,z}))
export const length=curve.getLength()
const interval=length/(line.length-1)
const last=line.length-1
export type Outcome='ready'|'driving'|'failed'|'won'|'off'
export type Pose=XZ&{speed:number,impacts:readonly Pick<Impact,'speed'|'energy'>[]}

export function project(p:XZ){
  let d2=Infinity,index=0
  for(let i=1;i<=last;i++){
    const a=line[i-1],b=line[i],dx=b.x-a.x,dz=b.z-a.z
    const u=p.x-a.x,v=p.z-a.z
    const t=Math.min(1,Math.max(0,(u*dx+v*dz)/(dx*dx+dz*dz)))
    const delta=(u-t*dx)**2+(v-t*dz)**2
    if(delta<d2){d2=delta;index=i-1+t}
  }
  return {along:index*interval,distance:Math.sqrt(d2),index:Math.floor(index)}
}

// Verify a sequence of gates rather than awarding a win for reaching a point.
// This admits the five lanes of the roundabout, while blocking shortcuts
// across the garden or down the opposite carriageway of Nemanjina.
const gates=[[508,876,10],[530,841,12],[507,804,12],[475,815,12],[451,825,5.8],[424,808,5.9]]
const exits=[[530,843],[521,814],[516,810],[471,825]].map(([x,z])=>project({x,z}).along)
export class SlavijaRun {
  status:Outcome='off'
  elapsed=0
  bumps=0
  along=0
  gate=0
  info=''
  path=line
  private lastBump=-1
  private offRoute=0
  private tail=0
  private farthest=0
  private timeLeft=0
  get active(){return this.status==='ready'||this.status==='driving'}
  get retry(){return this.active||this.status==='failed'}
  get exit(){return exits[3]-this.along}
  start(){
    this.elapsed=this.bumps=this.gate=this.along=this.tail=this.offRoute=this.farthest=this.timeLeft=0
    this.lastBump=-1
    this.path=line
    this.status='ready'
    this.info='Take the 4th exit onto Nemanjina'
  }
  cancel(){this.status='off'}
  private fail(reason:string){
    this.status='failed';this.info=reason;this.timeLeft=20
  }
  update(dt:number,p:Pose){
    if(this.status==='off')return
    const radius=Math.hypot(p.x-fountain.x,p.z-fountain.z)
    if(!this.active){
      this.timeLeft-=dt
      if(this.timeLeft<0||radius>235)this.cancel()
      return
    }
    if(radius>200){this.cancel();return}
    if(this.status==='ready'){
      if(Math.abs(p.speed)<.65&&Math.hypot(p.x-start.x,p.z-start.z)<1.9)return
      this.status='driving'
    }
    this.elapsed+=dt
    for(const hit of p.impacts){
      if(hit.speed>5.6&&hit.energy>.06){this.fail('Heavy collision');return}
      if(hit.speed>1.25&&this.elapsed-this.lastBump>.7){
        this.bumps++;this.lastBump=this.elapsed
      }
    }
    if(radius<20.8){this.fail('On the fountain island');return}
    const {along,index,distance}=project(p)
    this.along=along
    this.farthest=Math.max(this.farthest,along)
    if(index!==this.tail){
      this.path=line.slice(index);this.tail=index
    }
    const onCircle=radius>21&&radius<40
    if((!onCircle&&distance>(along>exits[3]?8:10.5))||along<this.farthest-17)this.offRoute+=dt
    else this.offRoute=0
    if(this.offRoute>.85){this.fail(along<this.farthest-17?'Wrong way':'Missed the exit');return}
    const [x,z,r]=gates[this.gate]
    if(Math.hypot(p.x-x,p.z-z)<r&&p.speed>0){
      this.gate++
      if(this.gate===gates.length){
        this.status='won';this.timeLeft=8
        this.info=(this.bumps?this.bumps+(this.bumps===1?' bump':' bumps'):'Clean run')+'  ·  '+this.elapsed.toFixed(1)+' s'
        return
      }
    }
    if(this.offRoute>.1)this.info='Return to the marked route'
    else if(this.gate>=5)this.info='Follow Nemanjina to the flag'
    else if(along>exits[3]-23)this.info='Exit right onto Nemanjina'
    else if(along>exits[1])this.info='Pass Kralja Milana · exit next'
    else if(along>exits[0])this.info='Stay left past Beogradska'
    else if(this.gate>=1)this.info='Pass Makenzijeva on your right'
    else this.info='Take the 4th exit onto Nemanjina'
  }
}
