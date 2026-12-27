import {blokAt} from './bloks'

// The building systems of Novi Beograd. Each blok was put up by one or two
// contractors from their own kit of precast parts, so a blok has a family
// of facades instead of a random one per building. scripts/novi/facades.mjs
// paints a 9 x 6 m sheet of three bays and two storeys for each family.
//
// sill and head are the window opening within a storey. band is a parapet
// which stands off the wall, rib a pier between bays, all in metres of a
// 3 m storey. A balcony is a concrete box on some of the bays.
export interface Family {
  name:string;sill:number;head:number;windows:3|6
  band?:[bottom:number,top:number,out:number]
  rib?:[width:number,out:number]
  balcony?:{chance:number;out:number;height:number;color:number;column?:boolean}
  side:number
}
export const families:Family[]=[
  {name:'ribbon',sill:1.06,head:2.56,windows:6,band:[-.4,1,.17],side:0xb9bcbc},
  {name:'brickgrid',sill:1.08,head:2.62,windows:6,rib:[.26,.09],balcony:{chance:.2,out:1.05,height:.95,color:0x868b89,column:true},side:0x9d968a},
  {name:'brickrib',sill:1.05,head:2.6,windows:3,band:[-.35,.98,.08],rib:[.62,.27],side:0x8c4a36},
  {name:'ribs61',sill:.34,head:2.62,windows:3,rib:[.5,.24],side:0x98958c},
  {name:'raw23',sill:1.02,head:2.55,windows:6,band:[-.42,.42,.14],balcony:{chance:.37,out:1,height:1.02,color:0x8d8272},side:0x8d8272},
  {name:'tv28',sill:1,head:2.35,windows:6,balcony:{chance:.2,out:.95,height:.98,color:0x8a8b86,column:true},side:0x8e8876},
  {name:'panel',sill:.98,head:2.4,windows:3,balcony:{chance:.3,out:.8,height:1,color:0xc9c8c0,column:true},side:0xc4c4be},
  {name:'band45',sill:1.08,head:2.56,windows:3,band:[-.3,1.03,.3],side:0xb6b3aa},
  {name:'brickend',sill:0,head:0,windows:3,side:0x8c4a36},
  {name:'panelend',sill:0,head:0,windows:3,side:0xb4b2aa},
  {name:'modern',sill:.5,head:2.62,windows:6,balcony:{chance:.24,out:1.1,height:1,color:0x596468,column:true},side:0xe4e1da},
  {name:'loggia50',sill:1,head:2.5,windows:3,side:0xbdb29c}
]
export const NOVI=72
const id=Object.fromEntries(families.map((f,i)=>[f.name,i]))
type Look=[family:string,end:string,...tints:number[]]
// The tints only colour render, painted concrete and metal cladding. Brick,
// timber, frames and glass keep the colours of the sheet.
const white=[0xffffff,0xfaf8f0,0xf3f6f8],blue=[0xd3e0ee,0xc8d5e4,0xdde6ee],sand=[0xfff0d6,0xfbe6c4,0xffead0],grey=[0xe6e5df,0xdad8d0,0xececea]
const looks:Record<string,[high:Look,low?:Look,from?:number]>={
  1:[['ribbon','panelend',0xfff6e6,...white],['panel','panelend',...sand],9],
  2:[['brickrib','brickend',...sand],['ribbon','brickend',...white],12],
  3:[['ribbon','panelend',...blue],['band45','panelend',...grey],7],
  4:[['brickrib','brickend',...white],['ribbon','panelend',0xdfe8f0,...grey],12],
  5:[['panel','panelend',0xb9bbb9,0xaeb0af],['loggia50','panelend',...sand],10],
  7:[['loggia50','panelend',...sand,0xf2eee6]],'7a':[['loggia50','panelend',...sand,...grey]],
  '9a':[['brickgrid','brickend',...grey],['loggia50','panelend',...sand],8],'9b':[['brickgrid','brickend',...grey],['loggia50','panelend',...grey],7],
  8:[['brickgrid','brickend',...grey]],'8a':[['panel','panelend',0xd6dcc8,0xccd2bf],['brickgrid','brickend',...sand],11],
  11:[['brickgrid','brickend',...grey]],'11a':[['modern','modern',...white]],'11b':[['brickgrid','brickend',...grey],['loggia50','panelend',...sand],8],'11c':[['brickgrid','brickend',...grey],['ribbon','brickend',...white],8],
  12:[['modern','modern',...white]],20:[['modern','modern',...white]],'19a':[['panel','panelend',0xeee8e0,0xe6dfd6]],'67a':[['modern','modern',...white]],67:[['panel','panelend',0xc6c9c9,0xb8bdc0,0xd0d1ce],['modern','modern',...white],10],
  A:[['modern','modern',...white,0xf1ebe0]],W65:[['modern','modern',...white]],65:[['modern','modern',...white,...grey]],32:[['modern','modern',...white,...sand]],
  19:[['ribbon','panelend',...grey]],21:[['brickrib','brickend',...white],['ribbon','panelend',0xf3e8d2,0xe9ddc6,...grey],14],
  22:[['raw23','panelend',0xf1efe9,0xe6e3da]],23:[['raw23','panelend',0xffefd9,0xf6e6cf]],24:[['panel','panelend',...sand]],25:[['panel','panelend',...sand,...grey]],
  28:[['tv28','tv28',0xf6ecd9,0xeee6d8],['panel','panelend',...grey],6],29:[['brickgrid','brickend',...white,...grey]],30:[['band45','panelend',0xfff3e2,0xf6e9d2,...grey]],
  33:[['ribbon','panelend',...white]],34:[['loggia50','panelend',0xf0e2c4,0xe9dcc3]],37:[['ribbon','panelend',0xf7dccb,0xf3e1d2,0xfaf0e4]],38:[['ribbon','panelend',...blue]],
  44:[['panel','panelend',...white]],45:[['band45','brickend',...white],['ribbon','panelend',...white,...grey],8],
  61:[['ribs61','panelend',0xe8e4d6,0xdedacd]],62:[['panel','panelend',...white,0xf0f0ea]],63:[['panel','panelend',...grey,...white],['ribs61','panelend',...grey],9],64:[['ribs61','panelend',...grey],['panel','panelend',...white],11],
  70:[['band45','brickend',...white],['panel','panelend',...white,0xf5ead6],8],'70a':[['band45','brickend',...grey]],
  71:[['panel','panelend',...sand]],72:[['panel','brickend',...sand,...white]],59:[['panel','panelend',...sand,...white]]
}
export interface Cladding {family:number;end:number;tint:number}
/** The facade system of an apartment house, or nothing where the generic city applies. */
export function cladding(x:number,z:number,floors:number,height:number,style:number,seed:number):Cladding|undefined{
  const low=floors<3
  if(low?style>11||height/floors>4.7:style<3||style===8||style>10)return
  const b=blokAt(x,z),entry=b&&looks[b.id]
  if(!entry||floors<1)return
  if(low){
    // Local shops, schools and nurseries: long concrete fascias.
    const kit=['band45','ribbon','panel'][seed%3]
    return {family:id[kit],end:id.panelend,tint:grey[seed%grey.length]}
  }
  const [tall,small,from=0]=entry,[family,end,...tints]=small&&floors<from?small:tall
  return {family:id[family],end:id[end],tint:tints[seed%tints.length]}
}
