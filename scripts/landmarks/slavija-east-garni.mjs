// Hotel Slavija Garni (Slavija Lux). Its pointed blue lantern and stepped
// granite skin across Svetog Save from the hotel tower are separate buildings.
import {range,mix,pi,cos,sin,tint} from './kit.mjs'
import {sign} from './lettering.mjs'
import {plate} from './bulevar-detail.mjs'
import {doors} from './novi-kit.mjs'
import {garniAnchor,facade,glass,glazing,band,disc,steel,white,faces,lettering,topGear} from './slavija-east-kit.mjs'

const plan=[[514,895.84],[522.2,896.29],[528,896.49],[534.89,916.47],[549.84,910.92],[535.55,874.15],[522.8,879.07],[524.08,882.24],[518.64,884.43],[518.62,889.17],[514.85,889.15]]
const buff=0xc5ada0,cladding=0xbea595,shadow=0x605657
const height=24.12,step=1.519,stone=0xc3bcb6
const blue=0x204071,navy=0x23314a
const level=n=>height-(14-n)*step
function pane(m,x,y,z,w,h,stoneFace,glazed=false,open=false){
  if(glazed){
    const c=mix(0x33414c,0x7197b7,Math.min(1,Math.max(0,(y+.3)*.053)))
    glass(m,x,y,z,w-.03,h-.03,m.shade(stoneFace?mix(c,0x383e44,.188):c,.044),open)
  }else m.wall(m.shade(stoneFace||buff,.032),x,y,z,w-.029,h-.03)
}

function lantern(m){
  // The lower glass pyramidal roof runs into a dark exposed metal cap.
  m.at(-1.449,0,-7.1,Math.atan2(4.92,-12.75),()=>{
    for(let i=0;i<4;i++)m.at(0,height,0,i*pi/2,()=>{
      const extent=6.41,top=3.62,cap=1.37,d=extent*(top-cap)/top
      const a=[-extent,0,extent],b=[extent,0,extent],p=[-d,cap,d],q=[d,cap,d],peak=[0,top,0]
      m.reflect(()=>m.face(0x7c9bad,a,b,q,p))
      m.box(0x2c343a,0,.062,extent,2*extent,.139,.106,'d')
      m.rod(0x353941,p,q,.071,5)
      m.rod(0x37414c,a,peak,.102,6)
      m.rod(0x37414c,[0,cap,d],peak,.095,6)
      if(m.near){
        m.rod(0x495263,[-d,cap,d],[0,top-.49,.88],.058,4)
        range(5,-.83,.83,t=>m.rod(0x506070,[t*extent,0,extent],[t*d,cap,d],.042,4))
      }
    })
    m.box(0x5b687b,0,height+.4,0,6.7,.72,6.7,'d')
  })
}

function front(m,w,g,i){
  const count=[6,4,12,10,28,10,2,4,3,3,5][i]
  const dx=w/count
  m.wall(i===5?0x202c3b:shadow,0,(height+level(0))/2,.012,w,height-level(0))
  const stoneFace=(j,k)=>{
    if(i===5||i===6)return false
    if(i===4)return j<3?false:j<12||j<24&&k>=10+(j>=20?2:0)
    if(i===7)return j>=2
    return true
  }
  if(!m.near){
    m.reflect(()=>m.wall(0x517393,0,(height+level(0))/2,.035,w,height-level(0)))
    if(i===5||i===6)return
    if(i===4){
      m.wall(cladding,-w*.23,13,.067,w*.345,18.819)
      m.wall(cladding,-w*.038,20.58,.073,w*.62,5.731)
    }else m.wall(cladding,0,12.744,.065,w,19.842)
    range(count,-w/2+dx/2,w/2-dx/2,(x,j)=>{
      if(!stoneFace(j,5)||j%3!==1)return
      for(let k=1;k<13;k+=2)m.reflect(()=>m.wall(0x475b75,x,level(k)+step/2,.087,dx*.916,step*.88))
    })
    return
  }
  for(let j=0;j<count;j++){
    const x=(j+.5-count/2)*dx
    for(let k=0;k<14;k++){
      const y=level(k)+step/2,stucco=stoneFace(j,k)
      let aperture=stucco&&j%3===(i===4?1:0)&&k%2===1
      if(i===4&&k===13&&j>3&&j<12)aperture=true
      if(i===4&&k===11&&j>=12&&j<17&&j%2===0)aperture=true
      const glassPane=!stucco||aperture
      const offset=(i===4&&(j>=3&&j<8||j>=12&&stucco))?.952:.063
      if(offset>.21){
        // Separately built returns support the pronounced steps at the top.
        m.box(0xa39188,x,y,offset*.5-.012,dx,step,offset,'bd')
        if(j===3||j===12||j===20){
          m.box(shadow,x-dx*.5,y,offset*.5,.011,step,offset,'btrd')
        }
        if(k===0||k>=10&&!stoneFace(j,k-1))m.box(0xa18f84,x,y-step/2-.021,offset*.5,dx,.073,offset,'t')
      }
      const c=i===4&&j<8?0xc5a898:cladding
      pane(m,x,y,offset,dx,step,stucco?c:0,glassPane,aperture?m.random()<.072:k%3===1&&m.random()<.061)
    }
  }
  m.box(0x475363,0,height+.035,.013,w+.033,.102,.143,'bd')
  if(i!==4&&i!==5&&i!==6)glazing(m,w,level(-.05),level(1.02),count,1,.13)
  if(i===4){
    for(const [x,z,k] of [[-12,1.03,.23],[-1.96,.059,.08],[-2.91,.1,.11]]){
      m.wall(tint(cladding,.865),x,19,z,.047,k*11)
    }
  }
}

function pot(m,x,y,z,color=stone){
  m.lathe(color,x,y,z,[[.346,-.11],[.478,.16],[.489,.41],[.393,.61],[.348,.628],[.313,.491]],10)
  m.drum(0x443a2b,x,y+.508,z,.315,.03,9)
  m.ball(0x405432,x,y+1.08,z,.322,.646,.343,8,5)
  if(m.near)for(let j=0;j<11;j++){
    const a=j*pi*2/11
    m.ball(m.shade(0x4d642e,.126),x+.197*cos(a),y+.91+.261*sin(a*4.25),z+.205*sin(a),.163,.279,.16,7,4)
  }
}
function portico(m,g){
  // Brass-framed doors behind a barrel-vaulted cab awning and clipped shrubs.
  const x=-1.75,b=g(x,.2),z=.29
  m.at(x,b,0,0,()=>{
    const h=2.96,run=3.85
    for(let j=0;j<4;j++){
      const depth=(4-j)*.464
      m.box(stone,0,.144*j-.23,z+depth/2,4.14,.56,depth,'bd')
      m.wall(0xf0ede3,0,.144*j+.043,z+depth+.031,4.068,.02)
    }
    doors(m,4,3.658,2.319,.519,.143,0x676060,0x223043)
    m.box(buff,0,3.29,.2,6.202,.79,.26,'b')
    for(const s of faces){
      m.box(cladding,s*2.381,1.442,.163,1.042,3.53,.28,'b')
      if(m.near)pot(m,s*2.395,g(x+s*2.395,1.18)-b,1.18)
      m.rod(blue,[1.929*s,g(x+1.929*s,run)-b-.234,run],[s*1.929,2.348,run],.058,8)
      m.box(0x223545,1.929*s,2.231,(run+.2)/2,.092,.127,run-.2)
      if(m.near){
        pot(m,1.929*s,g(x+1.929*s,run)-b,run,0xd7cfb6)
        m.rod(0x36463b,[s*1.929,.3,run],[s*1.929,2.319,run],.123,7)
        m.rod(blue,[s*1.929,1.702,run],[s*1.929,2.31,run-.79],.039,6)
      }
    }
    plate(m,-2.237,1.76,.336,'2')
    if(m.near){
      m.box(navy,2.25,1.803,.407,.569,.513,.106,'b')
      m.wall(0xecc278,2.25,1.869,.474,.472,.022)
      for(let j=-1;j<=1;j++)disc(m,0xeba738,2.25+j*.112,1.748,.483,.033,6)
      m.box(0x393c3e,2.268,1.264,.343,.128,.244,.14,'b')
    }
    const len=m.near?14:7
    const edge=(i,d)=>[2.112*cos(pi*i/len),2.245+.819*sin(pi*i/len),d]
    for(let i=0;i<len;i++){
      const a=edge(i,.27),b=edge(i+1,.27),c=edge(i+1,run+.091),d=edge(i,run+.091)
      m.face(i%3===1?0xe7dfd0:0xf1eadc,a,b,c,d)
      m.face(0xc3af90,d,c,b,a)
      m.tri(0xeee3ca,[0,2.208,run+.091],d,c)
      if(m.near){
        for(let k=0;k<4;k++)m.rod(0x494136,edge(i,k*1.16+.278),edge(i+1,k*1.16+.278),.028,4)
      }
    }
    m.box(0xece5d3,0,2.16,run+.061,4.26,.193,.088,'b')
    lettering(m,0x284b79,'SLAVIJA GARNI',0,2.318,run+.137,.223,.117,.989)
  })
}
function kiosk(m,g){
  // OSM convenience kiosk, not an entrance to Garni.
  const x=16.1,z=2,d=.925,b=g(x,z)
  m.at(x,b,z,0,()=>{
    m.box(0x313638,0,1.256,0,3.18,2.99,1.85,'d')
    m.box(0x676d72,0,2.828,.132,3.513,.113,2.332,'d')
    m.box(0x8f333c,0,2.531,1.12,3.519,.489,.357,'b')
    m.wall(0xefdcc6,0,2.347,1.312,3.487,.033)
    m.lit(()=>lettering(m,white,'INTERMEZZO',0,2.43,1.314,.221,.142,.984))
    for(let j=0;j<4;j++)m.at(0,0,0,j*pi/2,()=>{
      const width=j%2?1.85:3.18
      const depth=j%2?1.59:d
      if(j>0){
        m.wall(0xac2932,0,2.493,depth+.057,width,.467)
        m.wall(0xe8dbc9,0,2.325,depth+.078,width,.043)
      }
      if(j===2){m.box(0x444b4d,0,1.11,depth+.012,.938,2.21,.084,'b');return}
      if(!m.near){m.wall(0x5d6c74,0,1.336,depth+.046,width-.35,1.37);return}
      m.wall(0x20303b,0,1.323,depth+.013,width-.27,1.462)
      const n=j===0?12:6
      range(n,(-width+.54)/2,(width-.54)/2,(u,i)=>{
        for(let k=0;k<4;k++){
          if(j===0&&k<3&&Math.abs(u)<.406)continue
          const paper=[0x464046,0xd4c9a9,0x8da3bf,0x98754d,0x526167,0xc8b58f]
          const title=[0xb22b2d,0xe2d05b,0x174874,0x9d2821,0xf0eee4,0x376382]
          const y=1.016+k*.291,p=(k+n+i*7+j*4)%6
          m.wall(paper[p],u,y,depth+.049,.194,.27)
          m.wall(title[p],u,y+.094,depth+.065,.196,.051)
          m.wall(0xf4e5d2,u-.037,y-.022,depth+.077,.079,.054)
          m.wall(0xf0eddb,u,y-.085,depth+.073,.151,.02)
        }
      })
      for(let i=0;i<5;i++)m.wall(0x7f878a,0,.88+i*.29,depth+.084,width-.27,.034)
      m.box(0x8a9090,0,.844,depth+.103,width-.25,.085,.27,'b')
      m.box(0x626668,0,.156,depth+.034,width-.123,.268,.06,'b')
      if(j===0){
        m.box(0x262d2d,0,1.253,1.049,.799,.812,.069,'b')
        m.box(0xc7c4b0,0,.855,1.16,.837,.081,.449,'b')
        for(let x of [-1.34,1.34])m.rod(0xaaa9a4,[x,1.988,1],[x,2.489,1.294],.031,4)
      }
    })
  })
}

export default function garni(m){
  const {pts,all}=facade(m,garniAnchor,plan)
  m.plan(0x594f4b,pts,-2.19,height,0x6a6767)
  m.plan(0x343b47,pts,height+.03,height+.121,0x505865)
  all((w,g,i)=>{
    if(i===1||i===2||i===3){
      m.wall(0x958475,0,12.331,.034,w,22.34)
      if(i===2&&m.near)for(let j=0;j<4;j++)for(let k=0;k<6;k++)m.wall(0x4a5761,(j-1.5)*4.08,5.444+k*3,.07,1.137,1.537)
      return
    }
    front(m,w,g,i)
    const glassCount=Math.max(1,Math.floor(w/1.428))
    const under=-1.56
    glazing(m,w,under,level(0)-.04,glassCount,1,.084)
    for(let k=0;k<glassCount;k++){
      const x=w*((k+.5)/glassCount-.5)
      const top=level(0)+((i===4&&k<9||i===0||i===10)?3.039:0)
      if(i===4&&Math.abs(x+1.75)<3.02)continue
      if(k%3!==2){
        m.box(m.shade(buff,.03),x,(top+under)/2,.182,w/glassCount-.034,top-under,.21,'btd')
        if(m.near)for(let y=top-1.52;y>g(x,.3);y-=1.52)m.wall(shadow,x,y,.294,w/glassCount-.008,.029)
      }else if(top>level(1))glass(m,x,(top+under)/2,.119,w/glassCount,top-under,0x344454)
    }
    const section=Math.ceil(w/4)
    for(let k=0;k<section;k++)band(m,0x4b4847,((k+.5)/section-.5)*w,w/section,.311,g,.198,-.26)
    if(i===4){
      portico(m,g)
      kiosk(m,g)
    }
    if(i===5){
      m.box(0x263239,0,level(0)-.056,.237,w+.058,.143,.568,'b')
      m.box(0x273440,0,height+.072,.089,w,.147,.118,'b')
    }
    if(i===10||i===8){
      m.box(0x2a3038,0,2.43,.347,i===10?5.814:3.416,.759,.139,'b')
      m.box(0xb39571,0,2.128,.437,i===10?5.68:3.237,.026,.024,'b')
      m.lit(()=>lettering(m,white,i===10?'SLAVIJA':'GARNI',0,2.243,.455,.417,.118,1.12))
    }
  })
  lantern(m)
  radio(m)
  m.at(2.193,0,9.313,-1.94146,()=>{
    topGear(m,1.29,height+.11,1.464,5.32,1.291,3.259)
    topGear(m,-4.49,height+.11,.257,2.771,1.733,2.91)
    if(!m.near)return
    m.rod(steel,[-2,height,3],[-2,height+3.421,3],.037,5)
    m.rod(steel,[-2.6,height+2.99,3],[-1.1,height+2.99,3],.026,4)
  })
}

// South-west projecting display visible on the Bulevar approach. Original
// Radio Beograd 202 artwork for the in-game station.
function radio(m){
  m.at(-21.02,.15,5.09,.8,()=>{
    m.box(0x222630,0,4.213,-.109,4.65,3.18,.331)
    for(const y of [3.127,5.341]){
      m.box(0x34434b,0,y,-.989,.174,.176,1.844)
      m.box(0x303a3d,0,y,-1.735,1.423,.214,.184)
      if(m.near)m.rod(steel,[-1.852,y,-.311],[.129,y,-1.723],.049,4)
    }
    m.wall(0x141c29,0,4.192,.071,4.508,3.041)
    m.lit(()=>{
      if(!m.near){m.wall(0x116691,0,4.2,.111,4.406,2.96);return}
      for(let j=0;j<26;j++){
        const c=mix(0x067f9a,0x22235e,j/25)
        m.wall(c,0,5.668-(j+.5)*.113,.104,4.359,.115)
      }
      for(let i=0;i<41;i++){
        const x=(i-20)*.104
        const len=.085+.053*sin(i*2)+.188*(1+sin(i*.502))*(.78+.39*sin(i*2.314))
        m.wall(tint(0x0698ab,.937+sin(i*.7)*.064),x,3.264,.124,.045,len)
      }
      sign(m,white,'RADIO BEOGRAD',0,5.075,.139,.212,.126,0,1.08)
      sign(m,0xffbb46,'202',-.066,3.836,.139,.947,.154,.065,1.039)
      m.wall(0xff5244,1.418,3.199,.141,1.222,.456)
      sign(m,white,'104',1.426,3.055,.165,.273,.157,0,1.125)
    })
  })
}
