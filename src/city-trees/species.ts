import {LINDEN,BROAD,POPLAR,BIRCH,PINE,SPRUCE,PLANE,MAPLE,STUBS,PAGODA,CHESTNUT,UPRIGHT,GIANT} from '../novi/trees-mesh'

type Hue=[number,number,number]
/** A model from the shared grove, its usual crown width as a share of the height, and the tints of its leaves. */
interface Species {model:number;wide:number;hues:Hue[];stem?:number}
const green:Hue[]=[[1,1,1],[.92,.97,.88],[1.08,1.02,.84]]
export const species={
  // Leaves of the plane turn yellow from the end of August.
  plane:{model:PLANE,wide:.62,hues:[[1,1,.9],[1.08,1.04,.8],[.94,.98,.86],[1.22,1.07,.62]],stem:.017},
  maple:{model:MAPLE,wide:.62,hues:green},
  // A dry summer scorches the small maples of the centre.
  scorched:{model:MAPLE,wide:.6,hues:[[1.42,.96,.62],[1.62,.86,.56],[1.2,1,.7]]},
  stubs:{model:STUBS,wide:.56,hues:[[1,1,1],[1.1,1.06,.85]]},
  purple:{model:MAPLE,wide:.72,hues:[[.95,.37,3.2],[.8,.32,2.7],[1.15,.42,3.5]]},
  linden:{model:LINDEN,wide:.6,hues:green},
  chestnut:{model:CHESTNUT,wide:.75,hues:[[1,1,1],[.92,.96,.9],[1.14,.96,.72]]},
  pagoda:{model:PAGODA,wide:.66,hues:[[1,1,1],[1.08,1.05,.85],[.92,.98,.95]],stem:.021},
  ash:{model:BROAD,wide:.6,hues:[[.98,1.02,.9],[1.08,1.03,.86]]},
  upright:{model:UPRIGHT,wide:.36,hues:[[.86,.92,.86],[.95,1,.9]],stem:.012},
  poplar:{model:POPLAR,wide:.25,hues:[[1,1,1],[1.1,1.06,.8]],stem:.014},
  oak:{model:BROAD,wide:.8,hues:[[.9,.94,.86],[1.02,.98,.82],[.84,.9,.84]]},
  pine:{model:PINE,wide:.5,hues:[[1,1,1],[1.12,1.08,.95]]},
  spruce:{model:SPRUCE,wide:.42,hues:[[1,1,1],[1.05,1.12,1.2]]},
  // Clipped into a cone, as beside the promenade of Kalemegdan.
  cone:{model:SPRUCE,wide:.56,hues:[[.8,.9,.74]]},
  birch:{model:BIRCH,wide:.44,hues:[[1,1,1],[1.12,1.03,.7]],stem:.012},
  // Plum, apple and cherry in the gardens of the villages.
  fruit:{model:BROAD,wide:.95,hues:[[1.05,1.04,.86],[.94,1,.9],[1.14,1.02,.7],[.98,.8,1.2]],stem:.022},
  giant:{model:GIANT,wide:.86,hues:[[1,1,.9]],stem:.034}
} satisfies Record<string,Species>
export type Kind=keyof typeof species
export const plain=(kind:Kind):Species=>species[kind]
/** Shares written as "maple 8, plane 1". */
export type Mix=[Kind,number][]
export const mixture=(text:string):Mix=>text.split(', ').map(part=>{const [kind,share]=part.split(' ');return [kind as Kind,+(share??1)]})
export function pick(shares:Mix,at:number):Kind{
  let sum=at*shares.reduce((a,[,n])=>a+n,0)
  for(const [kind,n] of shares)if((sum-=n)<0)return kind
  return shares[0][0]
}
