import {across,along} from './cut'

// The bridges that carry the boulevards of Novi Beograd over the motorway.
// Measured on the 2025 aerial and in Panoramax street views of 2023 to 2026.
// Worker code: positions only, in the frame of the cut (metres along the
// motorway, and across it toward Zemun).

export interface Crossing {
  name:string
  /** Carriageways, in the order of their distance along the motorway. */
  roads:number[]
  /** Outer edges of the deck, with its footways. */
  edge:[number,number]
  /** What it stands on: ten slanted fins a side above a low wall, or square
   * legs with a painted letter at the top of a cobbled slope. */
  kind:'fins'|'legs'
  /** Letters on the legs toward Zemun and toward Bežanija. */
  letters?:[string,string]
  /** The fins toward the Sava, striped red, blue and white. */
  striped?:boolean
  /** Length on each side of the axis, where it is not HALF. */
  half?:number
}
export const crossings:Crossing[]=[
  {name:'Milentija Popovića',roads:[52783876,52783881],edge:[326.3,366],kind:'fins',striped:true},
  {name:'Bulevar umetnosti',roads:[52017289,52017296],edge:[1930,1969.2],kind:'fins'},
  {name:'Omladinskih brigada',roads:[52017294,52017299],edge:[2323.5,2362],kind:'fins'},
  {name:'Narodnih heroja',roads:[52783910],edge:[2737,2757.4],kind:'legs',letters:['НБГ','NBG']},
  {name:'Partizanske avijacije',roads:[26500476,135266850],edge:[3868.4,3904.6],kind:'legs',letters:['НОВИБГ','НОВИБГ'],half:26}
]
/** Length of a deck on each side of the axis. */
export const HALF=33
/** Heating pipes cross on steel bridges of their own. */
export interface Pipes {u:number;v:number;y?:number;panels:boolean;pier?:boolean}
export const pipes:Pipes[]=[
  {u:372.7,v:26.5,panels:true},
  {u:1923.9,v:26.5,panels:true},
  {u:2730.8,v:25.5,panels:false},
  {u:1331,v:35,y:79.7,panels:false,pier:true}
]
export const overpass=new Set(crossings.flatMap(c=>c.roads))
/** Ground below and right beside a deck: no walks, trees or people here. */
export function underDeck(x:number,z:number,margin=1){
  const v=across(x,z)
  if(v<-31||v>31)return false
  const u=along(x,z)
  return crossings.some(c=>u>c.edge[0]-margin&&u<c.edge[1]+margin)||pipes.some(p=>Math.abs(u-p.u)<2.2+margin&&Math.abs(v)<p.v)
}
/** The lawns inside the two rings at the Arena, which are bare grass. */
export const inOval=(x:number,z:number)=>{
  const v=across(x,z)
  if(v<-62||v>62)return false
  const u=along(x,z)
  return u>895&&u<995||u>1295&&u<1390
}
