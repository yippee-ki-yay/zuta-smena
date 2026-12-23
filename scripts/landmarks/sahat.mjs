import {pi,tau,sin,cos,rad,range} from './kit.mjs'

const limestone=0xd0bd96, chalk=0xf4efe4, brick=0xb27d62, lead=0x625f57, copper=0x566056
const cellar=0x807361, sash=0x453f39

function gateFace(m) {
  m.dressed(()=>{
    for(const s of [-1,1]){
      m.box(limestone,s*3.299,1.292,.111,2.659,11.626,.442,'b')
      m.box(0xcbb693,s*5.22,1.106,-.276,1.225,11.547,.525,'b')
    }
    m.box(limestone,0,6.215,.098,3.977,1.77,.462,'b')
  })
  m.box(cellar,0,7.132,.084,9.419,.114,.634,'b')
  m.box(limestone,0,7.228,.109,9.482,.136,.644,'b')
  // Two shallow centres of curvature meet above the worn keystone.
  const P=(x,r=0)=>[x*(1.978+r),3.548+(1.774+r)*(1-Math.abs(x)**1.66)**.528]
  const n=m.near?22:10
  for(let i=0;i<n;i++) {
    const a=i*2/n-1,b=(i+1)*2/n-1
    const p=P(a),q=P(b),u=P(a,.386),v=P(b,.386)
    m.dressed(()=>m.face(limestone,[...p,.332],[...q,.332],[q[0],5.343,.332],[p[0],5.343,.332]))
    m.face(m.shade(0xcab593,.122),[...p,.391],[...q,.391],[...v,.391],[...u,.391])
    m.face(cellar,[...q,.391],[...p,.391],[...p,-11.98],[...q,-11.98])
  }
  m.rod(0xb9a680,[0,6.241,.297],[0,6.241,.45],.322,12,.244,true)
  m.rod(0xa28c6c,[0,6.241,.452],[0,6.241,.479],.199,12,.153,true)
  for(const s of [-1,1]){
    m.box(0xc8b592,s*2.133,.678,.336,.328,5.74,.124,'b')
    if(!m.near)continue
    range(9,-.435,3.215,(y,i)=>m.box(m.shade(0xc6b292,.082),s*2.17,y,.377,.393,.384,.14,'b'))
    m.box(lead,s*2.311,1.628,.478,.355,.598,.067)
    m.wall(0xd1bc84,s*2.311,1.628,.527,.309,.518)
    for(let i=0;i<6;i++){
      const z=-2.42*i-.782
      m.box(lead,s*1.918,2.682,z,.175,.227,.532)
      m.box(0xf6d292,s*1.889,2.652,z,.178,.155,.467)
    }
  }
}
function dial(m){
  const gold=0xd3b56b,ivory=0xfff0cb
  m.rod(sash,[0,0,0],[0,0,.121],.916,26,.878,true)
  m.rod(0xefe3cd,[0,0,.116],[0,0,.167],.832,26,.832,true)
  m.rod(0x332f2b,[0,0,.154],[0,0,.212],.771,26,.77,true)
  if(!m.near)return
  for(let j=0;j<12;j++){
    const a=j*tau/12
    const p=(r,z,t=0)=>[sin(a+t)*r,cos(a+t)*r,z]
    const n=(j+2)%3+1
    for(let k=0;k<n;k++){
      const d=(k-(n-1)/2)*.089
      m.rod(ivory,p(.476,.243,d),p(.674,.243,d),.021,5)
    }
    m.rod(ivory,p(.706,.244,-.097),p(.706,.244,.097),.017,4)
  }
  m.rod(gold,[.074,-.054,.29],[-.489,.381,.29],.051,7,.021)
  m.rod(gold,[-.027,-.035,.293],[.31,.183,.293],.05,7,.022)
  m.ball(gold,0,0,.284,.087,.087,.045,7,4)
}
function tower(m){
  const step=pi/8,r=2.714
  m.box(chalk,0,8.425,0,5.229,3.118,5.091)
  m.lathe(chalk,0,0,0,[[r,9.7],[r,14.895],[r-.132,14.895],[r-.132,18.553],[r,18.602],[r,21.702],[0,21.704]],8,step,false)
  for(const [y,w] of [[9.99,r-.031],[14.94,r+.027],[18.492,r+.05],[21.681,r+.08]]){
    m.lathe(lead,0,0,0,[[w-.124,y-.053],[w+.043,y],[w+.043,y+.084],[w-.193,y+.091]],8,step,false)
    m.lathe(chalk,0,0,0,[[w-.153,y-.217],[w,y-.09],[w,y-.054]],8,step,false)
  }
  m.radial(8,r*cos(step),20.138,(i)=>{
    if(i%2===0){
      dial(m)
      m.archFill(sash,0,-3.436,-.054,.469,.538,12,1.123)
      if(m.near){
        m.arch(0xc7bdb2,0,-3.436,.054,.473,.546,.076,.133,14,1.159)
        range(9,-4.401,-3.18,y=>m.wall(0x615347,0,y,-.026,y>-3.437?.739:.864,.057))
      }
    }else{
      m.wall(sash,0,0,.058,1.077,1.837)
      if(m.near){
        m.box(0xcac2ad,0,-.941,.083,1.302,.125,.254,'b')
        range(10,-.799,.799,y=>m.wall(0x675949,0,y,.072,.985,.061))
        m.wall(lead,0,0,.103,.072,1.822)
      }
    }
  })
  m.lathe(copper,0,0,0,[[2.805,21.799],[2.32,22.178],[2.31,22.834],[2.174,23.311],[1.812,23.693],[1.268,23.927],[.931,24.248],[.616,24.683],[.491,25.091],[.376,25.774],[.243,25.783],[.246,26.232],[0,26.298]],8,step,false)
  m.ball(copper,0,26.235,0,.383,.446,.383,10,7)
  m.drum(lead,0,26.976,0,.08,1.048,7,.019)
  m.ball(0xe4c97a,0,26.77,0,.126,.134,.126,7,4)
}
export default function sahat(m){
  m.at(0,0,0,-40.62*rad,()=>{
    m.box(0x63584b,0,5.967,0,4.265,1.263,23.818)
    m.box(0x81715b,0,6.772,0,12.358,.523,23.888)
    for(const s of [-1,1]){
      m.dressed(()=>m.box(s>0?brick:limestone,s*7.141,1.243,0,10.351,11.401,23.768))
      m.box(0x595145,s*1.973,1.12,0,.057,4.864,23.8,'dt')
      m.box(0x929270,s*8.945,6.955,0,6.659,.131,23.811)
      m.at(0,0,s*11.944,s<0?pi:0,()=>gateFace(m))
    }
    if(m.near){
      for(const s of [-1,1]){
        range(24,-11.665,11.665,x=>m.drum(lead,x,7.635,s*11.451,.031,1.498,5))
        m.box(lead,0,8.261,s*11.449,23.863,.066,.071)
        m.box(lead,0,7.851,s*11.449,23.861,.052,.051)
      }
    }
    m.at(-.065,0,5.572,3.49*rad,()=>tower(m))
  })
}
