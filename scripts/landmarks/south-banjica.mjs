// TPC Banjica, Paunova 24. Red cladding panels and peaked glazing
// distinguish the Paunova entrance from the long shopping fronts.
import {range} from './kit.mjs'
import {edge,level,paving,doors,steps} from './istok-kit.mjs'
import {shop} from './zemun-centre-kit.mjs'
import {condenser} from './ustanicka-kit.mjs'
import {sign} from './lettering.mjs'
import {plot,glazing,white,frame} from './south-kit.mjs'
const anchor=[1297,5914],red=0xb55251,black=0x272f31,top=15.06

function peak(m,x,y,w,z,base){
  const h=w*.411
  m.at(x,0,z,0,()=>{
    glazing(m,w,base+(y-base)/2,y-base,0,w/3)
    m.tri(0x536774,[-w/2,y,.06],[w/2,y,.06],[0,y+h,.06])
    for(const s of [-1,1]){
      m.box(black,s*w/2,(y+base)/2,.081,.167,y-base,.189,'bd')
      m.rod(black,[s*w/2,y,.11],[0,y+h,.11],.136,5)
      m.rod(black,[s*w/6,y-.82,.12],[0,y+.42,.12],.072,5)
      m.rod(black,[s*w/6,base,.13],[s*w/6,y-.82,.13],.071,5)
    }
    m.box(black,0,y+h*.6,.13,.099,h*.8,.112)
    range(Math.max(2,Math.round((y-base)/1.78)),base,y,t=>m.box(black,0,t,.101,w,.139,.132))
  })
}
function entry(m,w){
  const y=Math.max(level(m,anchor,-4),level(m,anchor,4))+.38
  for(const s of [-1,1]){
    peak(m,s*w*.286,top-.2,4.48,.15,4.79)
    m.box(0x863d39,s*4.82,(y+12.17)/2,.41,1.52,12.17-y,1.29,'bd')
    m.at(s*4.82,0,1.08,0,()=>glazing(m,1.41,8.61,6.96,0,1.41))
    if(m.near)condenser(m,s*w*.38,7)
  }
  glazing(m,8.21,9.54,5.19,.13,1.42)
  m.box(black,0,12.19,.53,11.44,.25,1.34)
  doors(m,0,y,.38,7.64,6,black,4.46)
  m.box(red,0,y+4.29,1.66,8.42,.85,3.57)
  peak(m,0,y+4.71,8.11,3.46,y+4.08)
  for(const s of [-1,1]){
    m.rod(red,[s*4.46,y+4.66,3.61],[0,y+8.23,3.61],.251,4)
    m.box(black,s*3.84,y+2.12,3.2,.241,4.26,.24)
  }
  steps(m,anchor,8.51,y,4.6,3.52)
  if(m.near){
    m.lit(()=>sign(m,white,'ТПЦ БАЊИЦА',0,y+4.28,3.72,.682,.153,0,1.01))
    m.box(0xb5262b,-w*.392,13.33,.26,5.18,1.63,.37)
    sign(m,white,'MAXI',-w*.392,12.86,.471,.966,.164,.09)
  }
}
const brands=[['YETTEL','MTS','UNIQA','OTP BANKA','MAXI','A1','KAFE','HAJDI'],
  ['APOTEKA','GALEN','A1','OTP BANKA'],['MANOS','POSTA','MOBIL','BOUTIQUE','MAXI','KAFE','OPTIKA','HOBBY'],
  ['KAFE','SERVIS','FOTO','POSTA']]
export default function banjica(m){
  const {plan,low}=plot(anchor,150506107)
  m.plan(red,plan,low-.9,top,0x756c6b)
  plan.forEach((_,i)=>edge(m,plan,i,w=>{
    m.box(black,0,top,.041,w+.14,.18,.17)
    if(m.near){
      range(Math.ceil(w/2.39),.31-w/2,w/2-.31,x=>m.wall(0xe1b7aa,x,8.69,.019,.026,12.39))
      range(6,5.09,13.59,y=>m.wall(0xe1b7aa,0,y,.022,w,.031))
    }
    const door=i===1,n=brands[i].length,dx=(w-(door?11.3:0))/n
    for(let j=0;j<n;j++){
      const x=-w/2+(j+.5)*dx+(door&&j>=2?11.3:0)
      m.at(x,0,0,0,()=>{
        const y=Math.max(level(m,anchor,-dx/2),level(m,anchor,dx/2))+.105
        m.at(0,y,0,0,()=>shop(m,0,dx-.26,brands[i][j],[0x308346,0xa43134,0x294766,0x466533][j%4],3.85))
        const high=door?11.51:(j%2?13.35:10.1),base=y+3.92
        const width=door?dx*.64:dx*.82
        glazing(m,width,(high+base)/2,high-base,.134,1.61)
        range(4,base,high,t=>m.box(black,0,t,.224,width,.14,.12,'bd'))
        if(!door&&m.near&&j%3===1)condenser(m,dx*.422,9.1)
      })
    }
    if(door){
      entry(m,w)
      m.finish('slabs',()=>paving(m,anchor,0,5.84,w,11.74,0xb8afa6))
    }else if(i!==3)for(const s of [-1,1])peak(m,s*w*.244,top-.26,4.11,.28,5.61)
  }))
}
