// The open area inside the perimeter shops is the covered produce hall.
// Leave the aisle through the Crnotravska gate continuous to the south.
import {pi,range,cos,sin} from './kit.mjs'
import {edge,level,paving} from './istok-kit.mjs'
import {shop} from './zemun-centre-kit.mjs'
import {heaps,flowers,crates} from './pijaca-kit.mjs'
import {sign} from './lettering.mjs'
import {plot,frame,white} from './south-kit.mjs'

const anchor=[1200,5496],green=0x386148,red=0xb44230,iron=0x6c6a61
const east=[[1353192607,'SREMAC'],[1353192606,'NEVEN'],[1353192604,'MARE'],[1353192603,'KRUNA'],
  [1353192601,'EKO'],[1353188094,'PTUJ'],[1353192605,'SLAVONAC'],[1353192602,'KLAS'],
  [1315754635,'GROM'],[1315754636,'AMBAR']]
const bands=[0x3d603a,0xaf4126,0x325671,0x84443a,0x377056]

function shops(m,id,front,names,seed,back=false){
  const {plan,low}=plot(anchor,id)
  const top=4.52+(id%3)*.116
  m.plan(0xe3daca,plan,low-.83,top,0xb8b0a2)
  const row=(i,labels)=>edge(m,plan,i,w=>{
    const dx=w/labels.length
    m.box(iron,0,top,.111,w,.23,.34)
    range(labels.length,(dx-w)/2,(w-dx)/2,(x,j)=>m.at(x,0,0,0,()=>{
      const y=Math.max(level(m,anchor,-dx/2),level(m,anchor,dx/2))+.089
      const band=bands[(j+seed)%bands.length]
      m.at(0,y,0,0,()=>shop(m,0,dx-.09,'',band,top-y-.46))
      m.box(band,0,top-.66,.13,dx-.09,.89,.29)
      if(m.near){
        const label=labels[j]
        m.lit(()=>sign(m,white,label,0,top-.88,.297,Math.min(.405,(dx-.53)/(label.length*1.12)),.16))
        if(dx>6.4&&j%2===0)m.at(dx*.19,y,0,0,()=>crates(m,dx*.26,0,.78))
      }
      m.finish('canvas',()=>m.box(band,0,top-1.14,.714,dx-.07,.147,1.54))
      m.box(white,0,top-1.21,1.493,dx-.1,.071,.026)
    }))
  })
  row(front,names)
  if(back)row((front+2)%4,names.slice().reverse())
}

function canopy(m,x,w){
  const h=4.17,r=w/2,n=m.near?14:6
  const point=(t,z)=>[x+r*cos(t),h+sin(t)*1.82,z]
  for(let i=0;i<n;i++){
    const a=pi*i/n,b=pi*(i+1)/n
    const q=[point(a,-25),point(b,-25),point(b,24),point(a,24)]
    m.finish('canvas',()=>{m.face(0xe3e5df,...q);m.face(0xc2c6c3,...q.reverse())})
  }
  range(10,-25,24,(z,j)=>{
    m.arch(iron,x,h,z,r,1.82,.096,.148,n)
    for(const s of [-1,1]){
      const u=x+s*(r-.05)
      if(s>0||x===-18.8)m.rod(green,[u,level(m,anchor,u,z)-.31,z],[u,h+.09,z],.071,5)
      if(!m.near)continue
      m.rod(iron,[u,h-1.24,z],[u-1.08*s,h+.71,z],.045,5)
    }
    if(m.near&&j%2===0){
      m.rod(iron,[x-r,h,z],[x+r,h,z],.045,5)
      m.lit(()=>m.box(0xfff3d2,x,h-.13,z,1.72,.081,.17))
    }
  })
  for(const s of [-1,1])m.box(green,x+s*r,h,-.5,.16,.19,49)
}
function tables(m,x,sequence){
  for(let i=0;i<14;i++){
    const z=-21.98+i*3.07+(i>6?3.01:0)
    m.at(x,level(m,anchor,x,z)+.06,z,pi/2,()=>{
      m.box(i%3?0x887056:0x5c7364,0,.428,0,2.88,.89,2.21)
      m.box(0xc6b6a0,0,.942,0,2.98,.149,2.38)
      m.finish('canvas',()=>m.box(sequence%2?0xbb7744:0x96794f,0,2.56,0,3.02,.114,3.21))
      for(const s of [-1,1]){
        m.box(frame,s*1.39,1.8,0,.07,1.6,.08)
        if(!m.near)continue
        if(i===0&&s>0&&sequence%2===0)m.at(-1.32,1.02,.04,0,()=>flowers(m,2.64,0,0))
        else heaps(m,i+sequence+s+1,s*.602,1.047)
        m.box(0x7b4c31,0,1.074,s*1.147,2.83,.144,.056)
        m.box(white,.56,1.31,s*1.066,.32,.21,.038)
      }
    })
  }
}
export default function pijaca(m){
  shops(m,399053647,0,['TROPIC','NASA PRICA','KOSTIC','CVECE','PEKARA'],0,true)
  shops(m,399053648,0,['ORTAK'],3,true)
  shops(m,1314411819,1,['SIR','VOCE','MESO','RIBA','HLEB','JAJA','KAFA','BIO'],2,true)
  shops(m,399053646,2,['PEKARA','MESARA','VOCE','HLEB'],3,true)
  shops(m,1314411820,2,['MESO','KAFE'],0,true)
  shops(m,1315754634,2,['KIOSK'],1,true)
  east.forEach(([id,name],i)=>shops(m,id,1,[name],i,true))
  m.at(0,0,0,-.015,()=>{
    m.finish('slabs',()=>paving(m,anchor,1,-.21,51,52,0xb5b1ab,.063))
    for(let i=0;i<6;i++)canopy(m,-18.8+8.53*i,8.53)
    for(let i=0;i<8;i++)tables(m,-21.73+6.23*i,i)
    m.at(7,-.04,-26,pi,()=>{
      paving(m,anchor,0,8,12.36,16.12)
      m.box(green,0,4.18,3.13,13.43,1.19,.4)
      m.box(white,0,4.76,3.13,13.57,.109,.52)
      if(m.near)m.lit(()=>sign(m,white,'ПИЈАЦА БАЊИЦА',0,3.91,3.358,.545,.159))
      for(const s of [-1,1]){
        m.box(green,s*5.89,1.67,3.16,.22,4.74,.22)
        m.box(green,s*1.99,.88,4.42,.075,.094,9.2)
        range(5,.11,8.85,z=>m.box(green,s*1.99,.27,z,.078,1.41,.09))
      }
    })
  })
}
