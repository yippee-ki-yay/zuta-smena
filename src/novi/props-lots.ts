import {bays as rows} from './props-sites.json'
import {CURB,Buckets,random,type Heights} from '../geo'
import type {Collider} from '../physics'
import type {FleetCar} from '../fleet'
import type {Block,City} from '../city'

// Cars standing in the surveyed car parks of the bloks. They never move, so
// they only borrow the fleet's instanced models and need no traffic agent.
export interface Bay {x:number;z:number;heading:number;id:number}
const tiles=new Map<string,Bay[]>()
const near=new Buckets<Bay>(16)
for(const [i,[x,z,n,h]] of rows.entries()){
  const turn=n<0?h:h-Math.PI/2,step=n<0?5.6:2.5
  for(let k=0;k<Math.abs(n);k++){
    const bay={x:x+Math.sin(turn)*k*step,z:z-Math.cos(turn)*k*step,heading:h,id:-(2e9+i*200+k)}
    const key=Math.floor(bay.x/512)+'_'+Math.floor(bay.z/512)
    tiles.get(key)?.push(bay)??tiles.set(key,[bay])
    near.insert(bay,bay.x,bay.z,bay.x,bay.z,5)
  }
}
export const baysIn=(tile:string)=>tiles.get(tile)??[]
/** Whether something of radius r at this point would stand in a bay. */
export function inBay(x:number,z:number,r=0){
  for(const b of near.at(x,z)){
    const s=Math.sin(b.heading),c=Math.cos(b.heading),dx=x-b.x,dz=z-b.z
    if(Math.abs(dx*s-dz*c)<2.5+r&&Math.abs(dx*c+dz*s)<1.2+r)return true
  }
  return false
}
const models=[0,1,2,5,7,11,12,8,0,6,9,5,1,11,12,13,2,7]
const sizes=new Map([[6,[1.98,5.05]]])
const paint=['#d3d7d9','#e9ebea','#f3f2ec','#b9bdc4','#949ca4','#707978','#4a5868','#343947','#27272e','#121722','#1d3f68','#0f4a78','#8e2a26','#a33a2c','#5f1f29','#d9c7a8','#7d8a72','#e8e6de']
const old=['#eee6cd','#bb382c','#325963','#afcabe','#e7b747','#702930','#eeeeec']
const standing=new WeakMap<Block,FleetCar[]>()
export function parkCars(block:Block,land:Heights,free:(b:Bay)=>boolean){
  const cars:FleetCar[]=[]
  for(const b of baysIn(block.ox/512+'_'+block.oz/512)){
    const rng=random(-b.id),full=rng()
    // A few bays are always empty, and here and there a whole stretch is.
    if(full>.79+.12*Math.sin(b.x*.031+b.z*.043)||!free(b))continue
    const type=models[Math.floor(rng()*models.length)],[width,length]=sizes.get(type)??[1.8,4.45]
    const s=Math.sin(b.heading),c=-Math.cos(b.heading),slip=(rng()-.5)*.5
    const x=b.x+s*slip,z=b.z+c*slip,heading=b.heading+(rng()<.72?0:Math.PI)+(rng()-.5)*.05
    const color=type===9||type===13?old[Math.floor(rng()*old.length)]:type===6?'#efefed':paint[Math.floor(rng()*paint.length)]
    cars.push({id:b.id,type,color,x,z,y:land.at(x,z)+CURB+.045,heading,roll:0,speed:0,spin:rng()*6,braking:false,parked:true,
      pitch:Math.atan2(land.at(x+s,z+c)-land.at(x-s,z-c),2)*(Math.cos(heading-b.heading)<0?-1:1)})
    const wall:Collider={kind:'box',id:'lot'+b.id,x,z,y:land.at(x,z),width,length,height:1.45,heading}
    block.addWall(wall)
  }
  standing.set(block,cars)
}
const shown:FleetCar[]=[],reach=185,most=100
let at=[Infinity,Infinity],tick=0
/** The closest standing cars, appended to the traffic for one draw. */
export function withParked(cars:FleetCar[],city:City,x:number,z:number){
  if(x>-1100||!city.tiles)return cars
  if(Math.hypot(x-at[0],z-at[1])>9||tick--<=0){
    at=[x,z];tick=45;shown.length=0
    for(const block of city.tiles.values())if(block.distance<reach)for(const c of standing.get(block)??[])
      if((c.x-x)**2+(c.z-z)**2<reach**2)shown.push(c)
    // Nearest first: the fleet hands out its shadows in this order.
    shown.sort((a,b)=>(a.x-x)**2+(a.z-z)**2-(b.x-x)**2-(b.z-z)**2)
    shown.length=Math.min(most,shown.length)
  }
  return shown.length?cars.concat(shown):cars
}
