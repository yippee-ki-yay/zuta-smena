// The narrow riverfront parcels below Šaran. Sizes and door positions are
// local to each frontage, following the turn in the pedestrian street.
import {houses} from './zemun-hill-kit.mjs'
import {plot,ivory} from './zemun-park-kit.mjs'
import {iron,sign,sides} from './zemun-kit.mjs'
import {range} from './kit.mjs'

const anchor=[-3660,-4170]
const plots=[
  [403081711,0xe8c490,1,'51','LAMANS',[2,1]],
  [403081713,0xf3e4cc,1,'49','TORO GRILL',[4,3]],
  [403081714,0xebd2b4,3,'47','MICA',[2]],
  [403081715,0xd7bc9b,2,'45','',[2]],
  [403081716,0xe6c4a2,2,'43','',[2]],
  [403081717,0xeadebf,2,'41','',[2]],
  [1237547852,0xe8ccb7,1,'39A','',[2]],
  [403081718,0xe4d8b7,1,'39','',[2,4]],
  [403085175,0xd99c78,1,'37A','',[2,1]],
  [403085173,0xe3cbad,1,'37','',[2]],
  [948746206,0xf0e3ca,1,'35','',[2,3]],
]
export function terrace(m,w,grade,color,name){
  const span=w-.36
  m.finish('canvas',()=>{
    const a=[-span/2,3.39,.21],b=[-span/2,2.809,3.39],c=[span/2,2.809,3.39],d=[span/2,3.39,.21]
    m.face(color,a,b,c,d);m.face(color,d,c,b,a)
    m.box(color,0,2.662,3.35,span,.323,.117)
  })
  if(!m.near)return
  m.wall(ivory,0,2.545,3.421,span,.031)
  if(name)sign(m,ivory,name,0,2.6,3.432,.177,.158)
  const n=Math.max(1,Math.floor(span/2.51)),pitch=span/n
  for(const s of sides){
    const x=s*(span/2-.12)
    m.rod(iron,[x,grade(x)-.32,3.18],[x,2.84,3.18],.061,6)
    m.rod(iron,[x,3.36,.16],[x,2.76,3.26],.058,6)
  }
  range(n,-(span-pitch)/2,(span-pitch)/2,x=>{
    const y=grade(x),z=1.94
    m.box(0x623d28,x,y+.777,z,.81,.091,.89)
    m.box(iron,x,y+.343,z,.109,.834,.108)
    for(const s of sides){
      const u=x+s*.661
      m.box(0x865537,u,y+.46,z,.47,.062,.499)
      m.box(0x58362b,u+s*.21,y+.624,z,.064,.671,.502)
      for(const j of sides)m.rod(iron,[u,y-.24,z+j*.181],[u,y+.45,z+j*.181],.037,5)
    }
    m.lit(()=>m.ball(0xffcc83,x,2.709,z,.123,.126,.123,7,4))
    if(pitch>2.25){
      m.finish('boards',()=>m.box(0x714e36,x,y+.227,3.18,1.596,.649,.457))
      m.finish('foliage',()=>m.box(0x436434,x,y+.66,3.18,1.615,.351,.471))
      m.finish('flowers',()=>m.box(0xc7463b,x,y+.866,3.18,1.572,.132,.44))
    }
  })
}
export default function terraces(m){
  houses(m,anchor,plots)
  const shades=[0x34443f,0x852f2b,0x9c4637,0xe2cfab]
  for(const [id,,,,name,[i]] of plots){
    if(!name&&id!==403081717&&id!==403085173)continue
    const p=plot(m,anchor,id)
    p.face(i,i-1,(w,g)=>terrace(m,w,g,shades[id%4],name))
  }
}
