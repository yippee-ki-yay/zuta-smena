import {scene,palette as p,shape,level,indexed,iron,sign,pi,cos,sides,frieze} from './nemanjina-common.mjs'

// The northern Dobrović wing is two exposed reinforced-concrete ends. The
// braced, copper-red cliff comes up to Nemanjina. Behind it the other
// stacks of ragged floor plates are visible across the actual void.
const datum=98.91,F=3.42
const pink=0xba785f,bg=0x4c4844,stone=0xb1a79d,rebar=0x55483d
function frame(m,u,v,w,d,n,y,offset=0){
  m.at(u,datum+y,v,0,()=>{
    for(let i=0;i<=n;i++){
      const wear=i===n?.21:.081
      const col=m.shade(0xaaa29a,wear)
      m.box(col,0,F*i,0,w,.322,d)
      if(!m.near&&i<n)continue
      // Fractured, discoloured edges cut back to the slab.
      for(const s of sides){
        for(let j=0;j<7;j++){
          const x=(m.random()-.5)*w,l=.11+m.random()*1.12
          m.wall(m.shade(0x776f67,.27),x,F*i-.038,d*.5+.014,l,.055+m.random()*.13)
          if(i>2&&j<3&&m.near){
            const z=(m.random()-.5)*d
            m.rod(rebar,[s*w*.5,F*i+.08,z],[s*(w*.5+.11),F*i+.33+m.random()*.43,z+.036],.017,4)
          }
        }
      }
    }
    for(const i of [-1,0,1])for(const j of [-1,1]){
      m.box(stone,i*(w/2-.26),n*F/2,j*(d/2-.31),.535,n*F,.593,'dt')
    }
    for(const s of sides){
      m.box(stone,s*(w/2-.27),n*F/2,offset,.5,n*F,.57,'dt')
      m.box(bg,s*(w/2-.24),n*F,0,.51,.54,d+.02)
    }
  })
}
function bracing(m,x,y,z,a,n,w,levels){
  m.at(x,y,z,a,()=>{
    const bar=(from,to,r=.068)=>m.rod(0x787978,from,to,r,m.near?5:3)
    for(let j=0;j<=n;j++)m.box(0x6f716c,(j/n-.5)*w,F*levels/2,0,.152,F*levels,.162,'dt')
    for(let i=0;i<levels;i++){
      const h=F*i
      m.box(0x92908c,0,h,0,w,.15,.21,'b')
      if(!m.near&&i%2===1)continue
      indexed(n,w,(c,j,d)=>{
        bar([c-d/2,h,0],[c+d/2,h+F,0])
        if(m.near)bar([c+d/2,h,.065],[c-d/2,h+F,.065])
      })
    }
  })
}
function brickWing(m){
  // The surveyed footprint includes the demolished middle volume. Retain
  // its buried base, but stop the upper floor plates at the cut faces.
  m.dressed(()=>m.plan(0xa6988a,shape[1420589581],96.671,99.681,0x726a63),9)
  frame(m,58.28,-24.68,14.39,11.071,10,.78)
  frame(m,73.07,-30.44,12.74,9.291,8,.78)
  m.at(0,datum+.78,0,0,()=>{
    // The narrow stair core remains on the eastern return. Cross bracing
    // runs through the open end at each of the four exposed levels.
    m.dressed(()=>{
      m.box(pink,66.94,1.86,-27.45,24.97,5.26,3.21,'d')
      m.box(pink,64.821,2.72,-19.98,1.401,5.66,1.66,'d')
      m.box(0x9c7768,68.831,15.817,-33.651,8.05,32.864,1.716,'d')
      m.box(pink,78.81,14.118,-30.31,1.58,27.63,8.91,'d')
      m.box(0xc3ae9f,66.03,15.914,-30.582,2.18,32.13,3.524,'d')
    },9)
    bracing(m,55.2,.1,-19.025,0,2,7.81,6)
    bracing(m,62.28,.1,-19.02,0,2,6.18,4)
    bracing(m,50.97,0,-24.69,pi/2,2,10.79,9)
    bracing(m,55.311,0,-30.286,pi,2,8.536,6)
    for(let i=0;i<10;i++){
      const y=i*F
      m.box(0x948b81,58.303,y+.153,-19.049,14.399,.308,.441)
      if(i<8)m.box(0xaba195,72.425,y+.173,-25.743,14.084,.372,.557)
      if(i<6){
        m.box(0x8f857e,59.304,y+1.754,-19.094,.567,3.395,.561,'td')
        m.box(0xb09e90,65.236,y+1.754,-23.539,.527,3.412,.577,'td')
      }
      if(i<4)continue
      const start=i<5?62.32:i<6?59.214:i<8?54.421:50.978
      const width=65.531-start,center=(start+65.531)*.5
      m.dressed(()=>{
        m.box(pink,center,y+.86,-19.051,width,1.839,.497,'b')
        m.box(pink,64.843,y+2.461,-19.031,1.437,2.04,.53,'bt')
        if(i>=6)m.box(pink,start+.618,y+2.445,-19.017,1.249,2.079,.557,'bt')
        if(i<9)m.box(pink,72.433,y+.834,-25.674,14.178,1.698,.527,'b')
        if(i<6)m.box(pink,65.424,y+1.69,-22.532,.293,3.484,6.94,'l')
        else m.box(pink,65.424,y+1.01,-22.532,.293,2.195,6.94,'l')
        m.box(pink,65.18,y+2.51,-25.416,.614,2.01,1.401,'l')
      },9)
      if(i>=6)m.wall(0x363433,center,y+2.573,-20.204,width-.416,1.72)
      if(m.near&&i<9)indexed(7,13.865,x=>m.wall(0x5f5047,72.433+x,y+2.546,-25.793,.047,1.711))
      const side=i<6?2.65:i<8?6.825:10.994
      m.at(51.022,y,-30.242+side*.5,pi/2,()=>{
        m.dressed(()=>{
          m.box(pink,0,.913,0,side,1.852,.437,'b')
          m.box(pink,-side*.5+.678,2.502,0,1.367,2.169,.459,'bt')
          if(i>=6)m.box(pink,side*.5-.461,2.397,0,.944,2.208,.461,'bt')
        },9)
      })
    }
    // Cantilevered slab corners lose their railings at the fracture.
    for(let i=0;i<10;i++){
      const y=i*F
      const end=i<2?65.638:i<6?69.715:67.733
      m.box(0x8b837c,end-1.51,y+.013,-24.683,3.25,.298,1.994)
      if(m.near)for(let k=0;k<7;k++){
        const x=51.729+m.random()*13.344
        m.rod(rebar,[x,y+.06,-30.267],[x+.276,y+.282,-30.561-.743*m.random()],.023,4)
      }
    }
    m.dressed(()=>{
      m.box(pink,58.3,34.664,-24.671,14.47,1.194,11.162,'d')
      m.box(0xaf6c54,63.85,35.35,-27.462,17.11,1.354,5.578,'d')
      m.box(0xc18969,58.2,36.117,-27.41,7.71,.44,5.022,'d')
    },9)
    for(let j=0;j<9;j++)m.rod(rebar,[52.31+j*1.287,35.19,-23],[52.22+j*1.287,36.19+(j%3)*.31,-23.14],.039,4)
  })
}
function concreteWing(m){
  const y=datum+1.43
  frame(m,61.124,-62.283,20.211,19.372,9,1.43)
  m.at(0,y,0,0,()=>{
    m.dressed(()=>{
      m.box(0x8d827a,64.75,15.41,-72.11,27.28,31.34,.311,'d')
      m.box(0xc1ad98,77.071,14.227,-69.879,13.366,28.86,4.632,'d')
      m.box(0xa88a75,53.147,15.399,-70.733,4.291,31.253,2.857,'d')
      m.box(0xaca294,61.187,30.919,-62.182,20.321,.752,19.281,'d')
      m.box(0x756c63,67.219,15.429,-68.535,6.834,30.887,6.791,'d')
      m.box(0x4a433d,74.129,13.884,-63.768,6.184,27.853,8.929,'d')
      m.box(0x958876,70.372,10.093,-59.346,1.291,20.273,12.218,'d')
    },9)
    for(let i=0;i<9;i++){
      const h=F*i
      m.box(0xc7baad,51.071,h+.523,-62.283,.391,1.069,19.371,'d')
      m.box(0xa59a8d,61.124,h+.158,-52.551,20.173,.46,.366,'d')
      m.box(0x4e4845,62.301,h+1.777,-67.371,12.176,2.83,1.731,'d')
      m.box(0x453f39,56.272,h+1.728,-61.932,.251,2.924,12.368,'d')
      m.at(65.047,h,-72.29,pi,()=>{
        m.wall(p.black,0,1.94,.022,23.689,1.498)
        if(m.near)indexed(17,23.424,x=>m.wall(p.ashlar,x,1.95,.047,.091,1.51))
      })
      if(m.near)for(let j=0;j<8;j++){
        const x=51.396+m.random()*16.338
        m.rod(rebar,[x,h+.151,-52.424],[x-.191,h-.13-m.random()*.277,-51.732],.032,5)
        m.box(m.shade(0x83786c,.19),x,h+.302,-52.517,.662,.234,.603,'d')
      }
    }
    m.at(50.873,0,-62.272,pi/2,()=>{
      for(const j of [-1,1])m.box(0xbfb29e,j*9.28,15.7,.021,.761,31.547,.882,'dt')
      if(m.near)for(let i=3;i<10;i++){
        for(let j=0;j<8;j++){
          const x=(m.random()-.5)*18.74
          m.box(m.shade(0x9b8e82,.16),x,i*F+.23,.1,.846,.411,.5,'b')
        }
      }
    })
  })
  // Low limestone entrance fragment and the detached link on Kneza Miloša.
  m.dressed(()=>{
    m.plan(0xb9ad9e,shape[1420589580],96.7,109.49,0x706b64)
    m.box(0xafa18f,40,103.97,-50.46,21.2,3.57,.24,'b')
  },9)
  m.at(29.6,99.15,-65.49,pi/2,()=>{
    m.wall(0x353431,0,4.073,.066,29.84,1.464)
    m.wall(0x44413b,0,8.18,.064,29.36,1.063)
    if(m.near)indexed(27,29,x=>m.wall(0xaaa298,x,4.113,.122,.081,1.486))
  })
}
function forecourt(m){
  iron(m,[24.29,-77.48],[24.31,-21.88],1.93,3.8)
  iron(m,[24.31,-21.88],[50.83,-21.36],1.93,3.8)
  // The hoardings use full-height panels with a blue base and pale lettering.
  m.at(30.9,98.23,-34.62,pi/2,()=>{
    m.box(0x27374b,0,.184,0,26.73,3.6,.153,'bd')
    frieze(m,p.concrete,0,1.986,26.79,.124,0,.29)
    if(m.near){
      sign(m,p.white,'МИНИСТАРСТВО ОДБРАНЕ',0,.834,.129,.499,.12)
      indexed(15,26.6,x=>m.wall(0x839096,x,.871,.109,.034,1.957))
    }
  })
  m.at(33.84,98.38,-31.4,pi*.5-.25,()=>{
    m.box(0x393e42,0,7.59,0,.728,15.7,.766,'d')
    m.box(0x1b1b20,0,11.51,0,9.02,9.3,.733,'d')
    m.wall(0x1c2937,0,11.511,.388,8.69,9.01)
    if(!m.near)return
    for(let j=0;j<7;j++){
      const h=7.75+Math.max(0,Math.cos(.6*j))*1.2
      m.lit(()=>m.wall([0x953b2a,0x908167,0x597886][j%3],-3.31+j*.958,h+1.29,.419,.911,1.16+j*.39))
    }
    m.lit(()=>{
      sign(m,0xefe9db,'БЕОГРАД',0,13.5,.47,.776,.12)
      sign(m,0xf0c569,'2027',0,12.31,.47,.783,.12)
    })
  })
  for(let j=0;j<(m.near?76:17);j++){
    const x=35+m.random()*15,k=-49+m.random()*19
    m.at(x,level(x,k),k,m.random()*pi,()=>{
      const h=.12+m.random()*.55
      m.rod(m.shade(0x87796d,.19),[0,0,0],[h*.36,h,0],h*.81,5,h*.35,true)
    })
  }
}
export default function build(m){
  scene(m,100,474,()=>{
    brickWing(m)
    concreteWing(m)
    forecourt(m)
  })
}


