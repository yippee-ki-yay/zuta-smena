import facts from './known.json'
import {blokAt} from '../novi/bloks'
import {kit} from './families'
import {quarterAt,shares,type Family} from './rings'
import {estate} from '../waterfront/kej'
import lines from './gables.json'

export type Roof='flat'|'hip'|'gable'|'mansard'|'setback'|'ridge'
export interface Look {
  family:Family
  /** Index of the facade system, or -1 where the ornate sheets of the old styles serve. */
  skin:number
  /** Facade system of a wall against a neighbour. */
  party:number;partyTint:number
  tint:number;trim:number
  /** Style number the doors, shops and ornate sheets go by. */
  style:number
  roof:Roof;tiles:number
  /** The gable which a row of stairwells shares: x and z of its peak, direction, half length and rise. */
  ridge?:number[]
  /** Dirt: 0 to 3 on top of what the family gathers by itself. */
  soot:number
  /** Radius of a rounded street corner, or 0. */
  corner:number
  /** Storey height this family was built with. */
  storey:number
  /** Garden wall in front: rendered with iron, rough stone or a hedge. */
  garden?:'iron'|'stone'|'hedge'|'boards'
  /** The garden reaches to the footway, and its fence to the neighbour. */
  deep?:boolean
}
export interface Plot {id:number;x:number;z:number;floors:number;style:number;area:number;street:boolean;corner:boolean}
const gables=lines as Record<string,number[]>
const known=facts as unknown as Record<string,[year:number,roof:number]>
/** Two independent stable draws per house. */
const draw=(id:number,salt:number)=>{
  let h=Math.imul(id^Math.imul(salt,0x9e3779b1),0x85ebca6b);h=Math.imul(h^h>>>13,0xc2b2ae35)
  return ((h^h>>>16)>>>0)/4294967296
}
const pick=<T>(list:readonly T[],r:number)=>list[Math.min(list.length-1,Math.floor(r*list.length))]

const palettes:Record<Family,number[]>={
  F1:[0xf0e9da,0xc9cac8,0xe6d8bd,0xd9d2c6],F2:[0xa89f97,0xb9ae99,0xada089,0x9a948a,0xc4b593],
  F3:[0xa3968e,0xaea89f,0xd2c7b0,0xbdae95,0x968e85,0xc9b99c],F4:[0xa39a91,0xbfac8c,0xdacfb6,0xc4957c,0xcbbb9f,0xb4aca1],
  F5:[0xd4cfc8,0xc77c5c,0xd4cfc8,0xbd7253],F6:[0xc9c0b0,0xd2cabb,0xbdb8ae],F8:[0xffffff],F9:[0xe0c0ad,0xd8b29b,0xe3dccc,0xe6d29a,0xe8e2d4,0xd9c7ae],
  F10:[0xcdc0aa,0xd8ccb5,0xc5b9a6],F11:[0xe2ded6,0xdcd6cb],F12:[0xf2f0eb,0xf2f0eb,0xe4e4e2,0xf2f0eb,0x5c5f63],
  F13:[0xcfa672,0xdfd3b6,0xd0aa9c,0xdcc48e,0xd3bf98,0xe5dccb,0x9dbcb0,0xd3b480],F14:[0xe6dcbf,0xece4cf,0xe3d8bc,0xeee8da],
  F15:[0xe6e2d5,0xe3cc98,0xe8d5c6,0xcdd3bd,0xefece4,0xe2caa8]
}
// Painted harder: the pistachio, pink and yellow blocks along Vojvode Stepe.
const bright:Partial<Record<Family,number[]>>={F4:[0xc3cdae,0xe0b7a6,0xe5d9bb,0xd9cdb4,0xb4aca1,0xe3c98f],F9:[0xe5bba6,0xc9d3b6,0xecd58f,0xe8e2d4,0xe0ab90]}
const NEW_TILE=[0xbd7a5a,0xb56f50,0xc48466],OLD_TILE=[0x8f6a59,0x7f5a4b,0x9c7060,0x866354]
const concrete=['band45','raw23','ribs61','band45','panel']

type Override={family:Family;tint?:number;skin?:string;roof?:Roof;corner?:number;style?:number;tiles?:number}
const tower:Override={family:'F6',skin:'band45',tint:0xc9c0b0}
// Houses which the photographs place at an address.
const addresses:Record<number,Override>={
  394720066:{family:'F3',skin:'framed',tint:0xa3948a,roof:'flat'},394720065:{family:'F3',skin:'banded',tint:0xcfccc6,roof:'flat'},
  394470895:{family:'F4',tint:0xc4886c},
  ...estate,
  396242268:{family:'F4',tint:0xcdcbc5},395579608:tower,395579606:tower,395579600:tower,395579598:tower,
  352102172:{family:'F3',skin:'banded',tint:0xc6c4be,corner:3},
  395048131:{family:'F13',tint:0xd6a355},1004346479:{family:'F12',tint:0xf2f0eb},285812994:{family:'F9',tint:0xe0c5b3},400904434:{family:'F12',tint:0xf4f3ef},
  395666608:{family:'F11',skin:'travertine'},395666539:{family:'F11',skin:'grid'},395666615:{family:'F4',tint:0xd9b878}
}
const byYear=(year:number,floors:number,x:number):Family=>
  year<1915?'F1':year<1930?'F2':year<1956?floors<3?'F14':'F3':year<1970?floors<3?'F15':'F4':
  year<1990?floors>9?'F6':floors<3?'F15':floors>4?'F5':'F4':year<2005?floors<3?'F15':'F9':year<2015?floors<3?'F14':'F10':floors<3?'F14':x>300&&x<1900?'F11':'F12'

/** How a generic house east of the Sava looks, or nothing where another rule applies. */
export function lookOf(p:Plot):Look|undefined{
  const {id,x,z,floors,style,area,street,corner}=p
  // Glass offices, sheds, garages and churches keep their own sheets.
  if(style===8||style>11||floors<1||blokAt(x,z))return
  const q=quarterAt(x,z)
  if(!q)return
  const selo=q.name==='selo'
  // Low wide buildings of a village are shops, halls and barns.
  if(selo&&floors<2&&area>300)return
  const fixed=addresses[id],r=(salt:number)=>draw(id,salt),[year,mapped]=known[id]??[0,0]
  let family=fixed?.family
  if(!family&&year)family=byYear(year,floors,x)
  if(!family){
    const list=Object.entries(shares(q,floors)) as [Family,number][]
    // A long low footprint is a school, a clinic or an office.
    if(area>800&&floors>1&&floors<6)family=pick(['F3','F4','F2','F3'] as const,r(3))
    else if(area>380&&floors<4&&(q.name==='senjak'||q.name==='dedinje'||q.name==='profesorska'))family=pick(['F9','F10','F3'] as const,r(3))
    else{
      let at=r(1)*list.reduce((n,[,w])=>n+w,0)
      family=list.find(([,w])=>(at-=w)<0)?.[0]??list[0][0]
      // Behind the street stand plain houses, and the luxury blocks never do.
      if(!street&&(family==='F1'||family==='F11'||family==='F12'))family=floors<3?'F13':floors<5?'F2':'F4'
    }
  }
  const flat=(low:Roof,chance:number):Roof=>r(5)<chance?low:'flat'
  const look:Look={family,skin:-1,party:kit(r(6)<.6?'brick':'render'),partyTint:pick([0xb3a894,0xa59a86,0xbdb3a2],r(7)),
    tint:pick((q.bright?bright[family]:undefined)??palettes[family],r(2)),trim:0xd6cfc2,style:7,roof:'flat',tiles:pick(OLD_TILE,r(8)),soot:q.soot,corner:0,storey:3}
  const wear=(name:string)=>{look.skin=kit(name)}
  switch(family){
    case 'F1':
      look.style=q.soot>2&&r(4)<.5?1:pick([0,0,2,1],r(4));look.roof='hip';look.storey=3.9
      if(q.soot>2)look.tint=look.style===1?0xb5a78f:pick([0xbfc0bd,0xe0d6c4],r(9))
      break
    case 'F2':
      look.roof='hip';look.storey=3.6;look.style=3
      if(r(4)<.25)look.tint=pick([0xe2ddd4,0xd3cabb],r(9))
      else wear('plain')
      break
    case 'F3':
      wear(r(4)<.5?'framed':'banded');look.style=5;look.roof=flat('hip',floors<5?.5:.25);look.storey=3.2
      if(corner&&floors>2&&r(9)<.75)look.corner=2.6+1.2*r(10)
      break
    case 'F4':wear('infill');look.roof=flat('setback',floors>4?.35:.1);look.storey=2.95;break
    case 'F5':wear('slab');look.storey=2.9;break
    case 'F6':wear(pick(concrete,r(4)));look.storey=2.85;look.party=kit('render');look.partyTint=0xaaa598;break
    case 'F8':wear('terrace');look.roof='mansard';look.tiles=0x4a3a32;look.storey=2.85;look.party=kit('terrace');break
    case 'F9':wear('investor');look.roof=floors<3?'hip':r(5)<.65?'mansard':'setback';look.tiles=pick(NEW_TILE,r(8));look.storey=2.9;break
    case 'F10':wear('stone');look.roof=flat('setback',.4);look.style=10;look.party=kit('render');break
    case 'F11':
      wear(r(4)<.5?'travertine':'grid');look.roof=flat('setback',.6);look.style=10;look.storey=3.25;look.party=kit('render')
      if(corner&&look.skin===kit('travertine'))look.corner=3.6
      break
    case 'F12':wear('white');look.roof=flat('setback',.3);look.style=10;look.party=kit('render');look.partyTint=0xe2e0da;break
    case 'F13':wear('cottage');look.style=3;look.roof='gable';look.storey=3.6;break
    case 'F14':{
      // Hipped villas, flat cubes of the thirties and recent white ones.
      const kind=r(4),town=q.name==='profesorska'||q.name==='neimar'
      look.roof='hip';look.storey=3.3;look.tiles=pick([...NEW_TILE,...OLD_TILE],r(8));look.style=4;wear('villa')
      if(kind>.55&&kind<.75){wear(r(9)<.5?'framed':'banded');look.roof='flat';look.tint=pick([0xa89d9c,0xb8aea1,0xcfc4ad],r(2));look.corner=corner?2.5:0}
      else if(kind>=.75){wear('white');look.roof='flat';look.tint=0xf2f0eb;look.style=10}
      look.garden=r(11)<.3?'hedge':town?'iron':'stone'
      break
    }
    case 'F15':
      wear(r(4)<.2?'clay':'house');look.roof='gable';look.storey=2.9;look.tiles=pick(NEW_TILE,r(8));look.style=6
      look.garden=r(11)<.35?'hedge':'iron'
  }
  if(selo&&floors<4&&['F13','F14','F15','F9'].includes(family)){
    look.garden=pick(['iron','iron','iron','boards','boards','hedge','stone'] as const,r(11));look.deep=true
  }
  if(mapped)look.roof=look.roof==='setback'&&mapped===1?'setback':(['flat','gable','hip','mansard'] as const)[mapped-1]
  const kitOf=q.estate
  if(kitOf&&floors>=kitOf.from&&area>150&&area<800&&!fixed){
    look.family='F6';wear(pick(kitOf.skins,draw(kitOf.skins.length>1?Math.round(x/90)*1013+Math.round(z/90):1,12)));look.tint=pick(kitOf.tints,draw(Math.round(x/70)*1013+Math.round(z/70),13))
    look.party=kit(kitOf.end);look.partyTint=kitOf.endTint;look.storey=2.85;look.style=6;look.roof='flat';look.corner=0;look.garden=undefined
    if(gables[id]){look.roof='ridge';look.ridge=gables[id];look.tiles=0x9a5f4b}
  }
  if(fixed){
    const {tint,skin,roof,corner:round,style:doors,tiles}=fixed
    Object.assign(look,tint!==undefined&&{tint},skin&&{skin:kit(skin)},roof&&{roof},round!==undefined&&{corner:round},doors!==undefined&&{style:doors},tiles!==undefined&&{tiles})
  }
  // A mansard or a set-back floor needs a full house under it.
  if((look.roof==='mansard'||look.roof==='setback')&&floors<3)look.roof='hip'
  return look
}
