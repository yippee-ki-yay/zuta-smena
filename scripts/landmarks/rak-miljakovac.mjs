import {range,pi} from './kit.mjs'
import {edge,level,paving} from './istok-kit.mjs'
import {ribbon,condenser} from './ustanicka-kit.mjs'
import {rail} from './hram-kit.mjs'
import {shop,roof} from './zemun-centre-kit.mjs'
import {block,offices,sill,white,stone} from './rak-kit.mjs'
import {power} from './lug-kit.mjs'

const anchor=[-311,6700],cream=0xe9ce97,iron=0x4c4340
function bank(m){
  // The acute point of number 44 faces the Velizara Stankovića junction.
  const plan=block(m,anchor,265408303,13.74,cream)
  offices(m,anchor,plan,13.74,4,[1,2])
  for(const i of [1,2])edge(m,plan,i,w=>{
    const n=i===2?5:7,dx=w/n
    m.box(white,0,13.66,.081,w+.22,.27,.29)
    m.box(iron,0,3.51,.25,w+.22,.42,.77)
    for(let j=0;j<2;j++)m.at((j-.5)*w/2,0,0,0,()=>{
      const y=sill(m,anchor,w/2)
      m.at(0,y,0,0,()=>shop(m,0,w/2-.14,i===2?(j?'KAFETERIJA':'AIK BANKA'):'',j?0x3f3c37:0x257856,3.46-y))
    })
    range(n,(dx-w)/2,(w-dx)/2,(x,k)=>{
      const end=i===2?k===0:k===n-1
      if(end||k===2){
        m.box(0xd2b17f,x,8.58,.22,dx-.15,10.23,.49,'bd')
        if(m.near)range(24,3.86,13.48,h=>m.wall(0xb89768,x,h,.476,dx-.15,.026))
        if(k===2){
          for(let j=0;j<3;j++)m.at(x,0,.47,0,()=>ribbon(m,0,5.18+j*3.32,1.27,1.81,2))
          return
        }
      }
      m.at(x,0,end ? .468 : 0,0,()=>{
        for(let j=0;j<3;j++){
          const y=5.18+j*3.32
          ribbon(m,0,y,dx*.76,1.76,3,white)
          m.box(0xf5e4c2,0,y-.91,.116,dx*.81,.118,.27,'bd')
          if(m.near&&!end&&(j+k)%4===1)condenser(m,-.54,y-1.32)
        }
      })
    })
    if(i===2)paving(m,anchor,0,2.28,w,4.6)
  })
}

function flats(m,id,front,floors,color,balconies){
  const top=floors*3.09+(front===3 ? .41 : -1.31)
  const plan=block(m,anchor,id,top,color)
  offices(m,anchor,plan,top,floors,[front])
  edge(m,plan,front,w=>{
    const [x,z]=plan[front],[u,v]=plan[(front+1)%plan.length]
    const d=Math.max(...plan.map(([a,b])=>((b-z)*(u-x)-(a-x)*(v-z))/w))
    roof(m,w,d,top,Math.min(2.32,w*.275),id%2?0x8e533c:0xa3523d,.82)
    const base=sill(m,anchor,w)
    if(id===1318235091)m.at(0,base,0,0,()=>shop(m,0,w-.1,'',0x317959,3.42-base))
    else {
      m.box(stone,0,base-.12,.076,w,1.44,.17,'bd')
      ribbon(m,0,base+1.65,w*.75,1.48,4)
    }
    for(let j=0;j<floors-1;j++){
      const y=top-1.71-3.09*j
      for(const a of [-1,1])ribbon(m,a*w*.231,y,w*.324,1.59,2)
      if(balconies){
        m.box(0xd7c5ab,0,y-1.31,.62,w-.66,.197,1.41)
        if(id===265408305)m.box(0xe5dbc2,0,y-.87,1.27,w-.71,.89,.14)
        else rail(m,0,y-1.29,1.25,w-.73,.93,iron)
        for(const s of [-1,1])m.at(s*(w-.74)/2,y-1.26,.67,pi/2,()=>rail(m,0,0,0,1.26,.94,iron))
      }
    }
  })
}
export default function miljakovac(m){
  bank(m)
  flats(m,1318235091,3,3,0xd5bd8f,false)
  flats(m,265408304,3,3,0xe7d9bd,true)
  flats(m,265408305,3,3,0xe3c695,true)
  flats(m,265408306,3,2,0xd7c9b6,false)
  flats(m,265403792,1,4,0xb7ad9d,false)
  flats(m,265403790,1,5,0xc3b6a9,true)
  flats(m,1319247213,2,3,0xe2d4ad,false)
  flats(m,265407424,2,3,0xdbc797,false)
  power(m,anchor,[[-335,6717],[-339,6690],[-344,6662]])
}
