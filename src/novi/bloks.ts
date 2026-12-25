import data from './bloks.json'

// The numbered bloks of Novi Beograd, compiled by scripts/novi/survey.mjs
// from their OpenStreetMap outlines. Shared by the map worker and the page.
export interface Blok {id:string;yard:boolean;ring:number[];west:number;east:number;north:number;south:number}
export const bloks:Blok[]=data.map(({id,yard,ring})=>{
  const x=ring.filter((_,i)=>i%2===0),z=ring.filter((_,i)=>i%2===1)
  return {id,yard,ring,west:Math.min(...x),east:Math.max(...x),north:Math.min(...z),south:Math.max(...z)}
})
export const noviEast=-1450
export function within(ring:number[],x:number,z:number){
  let hit=false
  for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
    if((ring[i+1]>z)!==(ring[j+1]>z)&&x<(ring[j]-ring[i])*(z-ring[i+1])/(ring[j+1]-ring[i+1])+ring[i])hit=!hit
  }
  return hit
}
/** The smallest blok around a point. Bloks are stored smallest first. */
export function blokAt(x:number,z:number):Blok|undefined{
  if(x>noviEast)return
  for(const b of bloks)if(x>=b.west&&x<=b.east&&z>=b.north&&z<=b.south&&within(b.ring,x,z))return b
}
/** Bloks which reach into a map tile. */
export function bloksIn(ox:number,oz:number,size=512){
  return ox>noviEast?[]:bloks.filter(b=>b.east>ox&&b.west<ox+size&&b.south>oz&&b.north<oz+size)
}
