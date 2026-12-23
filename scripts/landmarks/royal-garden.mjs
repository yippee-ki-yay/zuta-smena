// Flower garden on the central axis between the two former royal courts.
import {pi,sin,cos} from './kit.mjs'
import {lines,benches,outlines} from './royal-beds.mjs'
import {landscape,border,bouquet,pool,foam} from './royal-landscape.mjs'

const iron=0x384341,gold=0xa98452,sides=[-1,1]
function lamp(m){
  m.box(0x989590,0,.064,0,.56,.204,.56,'d')
  m.lathe(iron,0,0,0,m.near?[
    [.249,.16],[.249,.262],[.183,.316],[.172,.462],[.149,.59],[.158,.64],[.135,1.038],
    [.155,1.14],[.092,1.25],[.071,4.034],[.132,4.134],[.081,4.29],[.08,5.37]
  ]:[[.142,0],[.068,5.37]],m.near?9:5)
  const globe=(x,y,z)=>{
    m.lit(()=>m.ball(0xffefc8,x,y,z,.233,.236,.233,m.near?8:5,m.near?5:3))
    if(m.near)m.drum(gold,x,y-.225,z,.087,.112,7,.14)
  }
  globe(0,5.525,0)
  m.radial(5,0,0,()=>{
    if(m.near){
      m.rod(iron,[0,4.043,0],[0,4.472,.38],.045,5)
      m.rod(iron,[0,4.472,.38],[0,4.549,.693],.045,5)
      m.rod(iron,[0,4.776,0],[0,4.549,.693],.031,5)
      m.rod(iron,[0,4.522,.693],[0,4.769,.693],.057,5,.082)
      m.ball(gold,0,4.469,.693,.071,.084,.071,6,3)
    }else m.rod(iron,[0,4.145,0],[0,4.817,.693],.074,4)
    globe(0,4.986,.693)
  })
}
function seat(m){
  for(const d of sides){
    m.box(iron,d*.76,.19,0,.085,.51,.364,'d')
    if(m.near){
      m.rod(iron,[d*.76,.265,-.171],[d*.76,.937,-.297],.037,5)
      m.rod(iron,[d*.76,.614,-.209],[d*.76,.609,.2],.029,5)
      m.rod(iron,[d*.76,.609,.2],[d*.76,.428,.2],.029,5)
    }
  }
  if(m.near)for(let i=-1;i<=1;i++){
    m.box(m.shade(0x714631),0,.457,i*.166,1.945,.054,.145,'d')
    m.box(m.shade(0x794e32),0,.745+.114*i,-.228-.019*i,1.945,.1,.058)
  }
  else m.box(0x704b35,0,.468,0,1.945,.094,.465,'d')
}
function cascade(m,y){
  const [a,b,c]=outlines[608391128]
  const yaw=Math.atan2(c[1]-b[1],c[0]-b[0])
  const width=Math.hypot(c[1]-b[1],c[0]-b[0]),depth=Math.hypot(a[1]-b[1],a[0]-b[0])
  const n=8,span=width/n
  m.at(262.57,0,35.7,yaw,()=>{
    let prev=0
    for(let i=0;i<n;i++){
      const x=(i-(n-1)/2)*span,low=x-span/2
      const h=y(262.57+x*cos(yaw),35.7+x*sin(yaw))+.423
      m.box(0x999388,x,h-.47,0,span,.78,depth,'dlr')
      m.reflect(()=>m.box(0x488e91,x,h-.102,0,span,.204,depth-.683,'dlbrf'))
      for(const d of sides){
        const z=d*(depth/2-.19)
        m.box(0xaba597,x,h-.354,z,span,.943,.42,'d')
        const k=m.near?5:1
        for(let j=0;j<k;j++)m.box(m.shade(0xd7cfc2),low+(j+.5)*span/k,h+.128,z,span/k-.009,.129,.488,'d')
      }
      if(i===0||i===n-1){
        const u=x+(i===0?-1:1)*(span*.5-.18)
        m.box(0xaba699,u,h-.35,0,.398,.96,depth-.692,'d')
        m.box(0xd7cfc2,u,h+.132,0,.457,.125,depth-.827,'d')
      }
      if(i){
        m.box(0x8c9187,low,h-.25,0,.134,.421,depth-.778,'d')
        m.reflect(()=>{
          m.face(0x71aeb2,[low-.167,prev,-2.9],[low-.167,prev,2.9],[low+.033,h+.004,2.9],[low+.033,h+.004,-2.9])
          m.box(0xabe4e1,low-.194,prev+.016,0,.136,.019,depth-.741,'d')
          if(m.near)for(let j=0;j<23;j++){
            const z=(m.random()-.5)*5.544
            m.rod(m.shade(0xd2edf0),[low-.233,prev+.023,z],[low+.013,h+.007,z],.012+m.random()*.038,3,.012)
          }
        })
      }

      prev=h
    }
  })
}
export default function garden(m){
  landscape(m,233.67,-36.74,y=>{
    const pairs=[
      [670980713,670980723],[670980719,670980721],
      [910137845,910137846],[910137847,910137848],[910137850,910137849],
      [910150862,910150861],[910150863,910150864],[910150866,910150865],
    ]
    for(const [a,b] of pairs)border(m,y,lines[a],lines[b])
    for(const [outer,left,right] of [[670980722,670980717,670980714],[670980716,670980742,670980725]]){
      border(m,y,lines[outer].slice(0,3),lines[left].slice(2).reverse())
      border(m,y,lines[outer].slice(-3),lines[right].slice(2))
    }
    bouquet(m,y,233.67,-36.74,5.263,true)
    bouquet(m,y,254.67,-44.1,2.414)
    bouquet(m,y,246.856,-52.687,1.916)
    bouquet(m,y,253.289,-33.395,1.719)
    bouquet(m,y,210.99,-38.49,1.927)
    bouquet(m,y,217.51,-20.68,1.927)
    for(const [x,z] of [[234.44,-56.53],[246.82,-21.83],[229.67,-15.34],[216.63,-50.35]])
      m.at(x,y(x,z),z,0,()=>lamp(m))
    for(const [x,z] of benches){
      const dx=x-233.67,dz=z+36.74,u=dx*.936-dz*.352,v=dx*.352+dz*.936
      let yaw
      if(Math.hypot(u,v)<7.5)yaw=Math.atan2(-dx,dz)
      else if(v<-20)yaw=-.36
      else if(u<-11)yaw=-.36+(v>0?0:pi)
      else yaw=-.36+(u<0&&u>-9?-pi/2:pi/2)
      m.at(x,y(x,z),z,yaw,()=>seat(m))
    }
    const x=220.63,z=-31.51,h=pool(m,y,outlines[670980759])
    m.at(x,h,z,-.359,()=>{
      m.drum(0x455448,0,.103,0,.227,.241,14,.24)
      m.drum(gold,0,.237,0,.265,.063,14)
      if(m.near)m.radial(13,.195,.214,()=>{
        m.rod(iron,[0,0,0],[0,.13,.069],.029,5)
        foam(m,0,-.214,1.819,.191)
      })
    })
    cascade(m,y)
    const walk=(u,v,fn)=>{
      const x=262.57+u*cos(.381)+v*sin(.381),z=35.7-u*sin(.381)+v*cos(.381)
      m.at(x,y(x,z),z,pi-.381,fn)
    }
    for(const u of [-15.08,-7.54,0,7.54,15.08])walk(u,5.11,()=>seat(m))
    for(const u of [-22.8,-7.54,7.54,22.8])walk(u,7.125,()=>lamp(m))
  })
}

