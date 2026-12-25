import {families as novi,NOVI,type Family} from '../novi/families'

// What scripts/quarters/facades.mjs paints, in this order, four cells to a
// sheet: three bays and two storeys at their real size in metres.
export const cells=[
  {name:'framed',axis:3.6,storey:3.2},{name:'banded',axis:3.6,storey:3.2},{name:'plain',axis:2.7,storey:3.6},{name:'infill',axis:3.3,storey:2.9},
  {name:'slab',axis:3.4,storey:2.85},{name:'terrace',axis:3.2,storey:2.85},{name:'investor',axis:3,storey:2.85},{name:'stone',axis:3.1,storey:3},
  {name:'travertine',axis:3.2,storey:3.3},{name:'grid',axis:2.7,storey:3.3},{name:'white',axis:2.2,storey:2.9},{name:'cottage',axis:2.5,storey:3.6},
  {name:'villa',axis:3.4,storey:3.2},{name:'house',axis:3.3,storey:2.8},{name:'party',axis:3,storey:3},{name:'kit',axis:3,storey:3}
]
/** Ground floor finish: 0 as above, 1 rusticated render, 2 slabs of stone, 3 a dark plinth line. */
type Base=0|1|2|3
export interface Skin extends Family {
  cell:string
  /** One storey of the cell only, 0 the lower. Without it the shader draws lots per flat. */
  row?:0|1
  base:Base
  /** Dirt from rain and traffic, and the share of plaster lost near the pavement. */
  soot:number;loss:number
  /** Chance of a roller shutter, against the slabs of Novi Beograd. */
  rolls:number
  /** Bars in front of the windows of the ground floor. */
  bars?:boolean
}
const skin=(name:string,cell:string,sill:number,head:number,rest:Partial<Skin>={}):Skin=>{
  // The opening is painted in metres, the shader counts in storeys of 3 m.
  const k=3/cells.find(c=>c.name===cell)!.storey
  return {name,cell,sill:sill*k,head:head*k,windows:3,side:0xb5ada0,base:0,soot:.5,loss:0,rolls:1,...rest}
}
export const skins:Skin[]=[
  skin('framed','framed',.95,2.42,{base:2,soot:.9}),
  skin('banded','banded',.95,2.42,{base:2,soot:.8}),
  skin('plain','plain',.86,2.8,{base:1,soot:1,loss:.35,rolls:.5}),
  skin('infill','infill',.95,2.34,{base:2,soot:.7,bars:true,balcony:{chance:1,out:.34,height:1.02,color:0xd8d3c8,column:true}}),
  skin('slab','slab',.95,2.36,{soot:.5,bars:true,balcony:{chance:1,out:1.1,height:1,color:0xaaa59b,column:true},side:0xaaa59b}),
  skin('terrace','terrace',.96,2.3,{soot:.4,base:3}),
  skin('investor','investor',.92,2.18,{soot:.35,base:2,bars:true,balcony:{chance:1,out:1.15,height:1,color:0xe9e4d8,column:true}}),
  skin('stone','stone',.84,2.4,{soot:.2,windows:6,band:[-.06,.06,.12],side:0xcfc4b0}),
  skin('travertine','travertine',.38,2.92,{soot:.12,rolls:0,band:[-.32,.32,.16],side:0xe9e5dc}),
  skin('grid','grid',.24,3.06,{soot:.12,rolls:0,band:[-.22,.22,.12],rib:[.5,.12],side:0xdedad1}),
  skin('white','white',.3,2.5,{soot:.15,rolls:0,side:0xe5e3de}),
  skin('cottage','cottage',.95,2.68,{base:3,soot:.8,loss:.6,rolls:.35}),
  skin('villa','villa',.9,2.42,{base:3,soot:.35,rolls:0}),
  skin('clay','house',.92,2.2,{row:0,soot:.4}),
  skin('house','house',.92,2.2,{row:1,base:3,soot:.4,bars:true}),
  skin('brick','party',0,0,{row:0,soot:.8}),
  skin('render','party',0,0,{row:1,soot:1,loss:.25}),
  skin('wall','kit',0,0,{row:0,soot:.3}),
  skin('hedge','kit',0,0,{row:1,soot:0})
]
/** Every facade system, in the order of its material kind from NOVI. */
export const kits:Family[]=[...novi,...skins]
export const kit=(name:string)=>kits.findIndex(f=>f.name===name)
export const kindOf=(name:string)=>NOVI+kit(name)
export const cellOf=(f:Family,i:number)=>'cell' in f?novi.length+cells.findIndex(c=>c.name===(f as Skin).cell):i
export const axisOf=(f:Family)=>'cell' in f?cells.find(c=>c.name===(f as Skin).cell)!.axis:3
