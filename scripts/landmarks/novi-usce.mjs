// Ušće Shopping Center. The dog-leg southeast wall turns three times
// underneath a folded, scarlet ribbon, facing Bulevar Mihajla Pupina.
import {pi,tau,rad,range,cos,sin,tint} from './kit.mjs'
import {sign} from './lettering.mjs'
import {doors,edge,ground,signs,stripe} from './novi-kit.mjs'

const black=0x242529,steel=0x67696e,metal=0x999da1,coal=0x333337,bronze=0xd79a56,gilt=0xe4b874,
  stripeRed=0xd3122b,red=0xe12437,cream=0xfffae8,white=0xfffcf9
const plan=[[-96.5,58.2],[8.4,54.1],[8.6,44.1],[29,43.7],[29.1,34.1],[52.6,32.4],[52.4,25.6],[52.6,7.1],[96.3,7.4],[96.5,-58.2],[-96.1,-58.2]]

function stroke(m,c,pts,z,t){
  for(let i=1;i<pts.length;i++){
    const [x,y]=pts[i-1],[u,v]=pts[i],d=t/(2*Math.hypot(u-x,v-y)),a=d*(v-y),b=d*(x-u)
    stripe(m,c,[[x-a,y-b],[u-a,v-b],[u+a,v+b],[x+a,y+b]],z)
  }
}
function logo(m,x,y,z,k){
  // Both Serbian diacritics are an important part of the wordmark.
  const text=(c,x,y,z)=>{
    sign(m,c,'USCE',x,y,z,k,.247,0,1.127)
    const b=x-.563*k
    stroke(m,c,[[b-.282*k,y+1.412*k],[b,y+1.217*k],[b+.282*k,y+1.412*k]],z+.012,.151*k)
    stroke(m,c,[[b+1.014*k,y+1.192*k],[b+1.312*k,y+1.448*k]],z+.013,.158*k)
  }
  text(0x101114,x+.072*k,y-.079*k,z)
  m.lit(()=>text(white,x,y,z+.036*k))
}
function mallSign(m,x,y,z,k){
  m.box(black,x,y+.57*k,z,k*11.3,k*1.35,.414,'b')
  logo(m,x-3.071*k,y+.077*k,z+.26,k)
  if(m.near)m.lit(()=>sign(m,cream,'SHOPPING CENTER',x+2.343*k,y+.077*k,z+.305,.36*k,.178))
}
function mark(m,x,y,z,k){
  // Abstract confluence in the four colours of the mall's west end.
  m.at(x,y,z,0,()=>{
    m.box(0x7d2932,-.031*k,.81*k,0,2.242*k,.268*k,.391,'b')
    m.box(0xf8ab36,1.129*k,1.29*k,0,.264*k,2.29*k,.399,'b')
    m.box(0x5198b9,.691*k,1.719*k,0,.307*k,1.412*k,.411,'b')
    m.box(0xe24141,.063*k,.901*k,.152,2.19*k,.222*k,.273,'b')
    for(let j=0;j<8;j++){
      const t=j/8,u=(j+1)/8
      const p=(v,b)=>[(v-.5)*3.24*k,(.834*v*(1-v)+b)*k]
      stripe(m,0x83bc43,[p(t,0),p(u,0),p(u,.271),p(t,.271)],.304)
    }
  })
}

function campaign(m,x,y,z,w,h,kind){
  // Original abstract light-box artwork in the layout of the stacked
  // video panels. The artwork is baked, so the signs cost no texture loads.
  const bg=[0x1e1a29,0x08506b,0x953140,0xb74330,0x233745][kind]
  m.box(black,x,y,z,w+.286,h+.278,.24,'b')
  m.lit(()=>{
    m.wall(bg,x,y,z+.144,w,h)
    if(!m.near)return
    const palette=[[0x5d4592,0x943d61,0x54356d],[0x17a593,0x1683a4,0x00455e],[0xbc2c39,0xd54459,0x502437],[0xf27939,0xe65342,0x8a2133],[0x4486a4,0x759899,0x2c5678]][kind]
    const poly=(col,pts,d=.165)=>stripe(m,col,pts.map(([a,b])=>[x+a*w,y+b*h]),z+d)
    poly(palette[0],[[-.5,.48],[.452,-.5],[.5,.5],[-.5,.5]])
    poly(palette[1],[[.5,-.168],[.5,.5],[.259,.5],[-.5,-.5],[-.219,-.5]],.187)
    poly(palette[2],[[-.5,.5],[.138,.5],[-.5,-.221]],.205)
    if(kind===1){
      const k=Math.min(.132*w,.507*h)
      sign(m,cream,'TRCI',x,y-k*.46,z+.237,k,.173,.156,1.137)
      stroke(m,cream,[[x+.377*k,y+.843*k],[x+.648*k,y+.654*k],[x+.893*k,y+.851*k]],z+.241,.107*k)
    }else if(kind===3){
      const k=Math.min(w*.106,h*.265)
      sign(m,cream,'U ZNAKU',x,y+.13*k,z+.263,k,.17,0,1.07)
      sign(m,cream,'LJUBAVI',x,y-1.296*k,z+.263,k,.17,0,1.07)
    }else if(kind===2)logo(m,x,y-.063*w,z+.244,Math.min(w*.158,h*.523))
    else for(let j=0;j<3;j++){
      const v=.12*j
      poly(tint(0xdacacf,1-.12*j),[[-.35+v,-.37],[.095+v,.38],[.16+v,.38],[-.28+v,-.37]],.223)
    }
  })
}
function fins(m,x,y,z,w,h){
  m.box(0x3a322d,x,y,z,w+.963,h+1.24,1.581,'b')
  m.box(bronze,x,y,z+.913,w,h,.376,'b')
  const n=Math.round(w/1.695),a=w/n
  for(let i=0;i<n;i++){
    const u=x-w*.5+i*a,r=u+a-.087,v=z+1.117,t=v+.676
    const c=m.shade(gilt,.065),b=y-h/2,f=y+h/2
    m.face(c,[u,b,v],[r,b,t],[r,f,t],[u,f,v])
    m.face(0x815031,[r,b,t],[r,b,v],[r,f,v],[r,f,t])
    if(m.near){
      m.tri(0xaf773e,[u,b,v],[r,b,v],[r,b,t])
      for(const s of [-.26,0,.26]){
        const d=y+s*h
        m.face(0xc69364,[u,d,v+.03],[r,d,t+.03],[r,d+.049,t+.03],[u,d+.049,v+.03])
      }
    }
  }
  for(const i of signs)m.box(black,x+.49,y+i*(h*.5+.215),z+1.223,w+.53,.464,2.1,'b')
}
function band(m,x,y,z,w,h){
  m.box(stripeRed,x,y,z,w,h,.812,'b')
  if(!m.near)return
  const n=Math.max(2,Math.round(w/2.81)),a=w/n
  range(n,x-w/2+a*.5,x+w/2-a*.5,t=>{
    range(4,y-h*.375,y+h*.375,b=>m.wall(m.shade(red,.032),t,b,z+.435,a-.061,h/4-.052))
  })
}
function slots(m,x,w,z=.134,bottom=-1.1){
  m.wall(black,x,2.45,z,w,4.9-bottom)
  if(!m.near)return
  const n=Math.ceil(w/.725)
  range(n,x-w*.49,x+w*.49,u=>{
    if(m.random()>.46){
      const h=1.94+2.674*m.random()
      m.wall(0xbfc3c1,u,5.065-h*.5,z+.067,.092,h)
    }else m.wall(0x41434a,u,2.055,z+.032,.041,6.066)
  })
}
function storefront(m,x,z,y,w,k){
  const h=4.187
  m.box(black,x,y+2.039,z-.142,w+.13,4.268,.259,'b')
  const count=Math.round(w/1.813),a=w/count
  for(let i=0;i<count;i++){
    const t=x-w/2+a*(i+.5)
    if(!m.near||k===0)m.reflect(()=>m.wall(0x344751,t,y+h*.499,z,a-.121,h-.184))
    else {
      m.wall(m.shade(k===1?0xb6a08d:0x6b706c,.147),t,y+h*.499,z,a-.12,h-.184)
      for(const s of [-1,1])m.wall(0x534942,t+s*a*.29,y+1.478,z+.037,.063,2.706)
      m.wall(0xb3a794,t,y+2.79,z+.058,a-.13,.056)
      for(const s of [-1,0,1]){
        const c=[0x495463,0xb88a80,0xccb99a,0x5b6671,0x884d4b,0x453834][(i*7+s+1)%6]
        const u=t+s*a*.202,b=y+2.33
        m.wall(c,u,b,z+.09,a*.181,.923)
        stripe(m,c,[[u-a*.118,b+.376],[u,b+.577],[u+a*.118,b+.376]],z+.091)
      }
      m.reflect(()=>m.wall(0x687b7a,t,y+.729,z+.127,a-.12,1.01))
      m.wall(0x999b93,t,y+1.157,z+.149,a-.119,.031)
      m.wall(0x5c6974,t,y+3.71,z+.154,a-.116,.515)
      m.lit(()=>m.wall(0xffe2b2,t,y+3.463,z+.176,.397,.086))
    }
    if(m.near)m.box(black,t-a*.5,y+2.1,z+.13,.146,4.17,.264,'b')
  }
}

function westEnd(m){
  // The first elevation runs between the towers and the multi-level entry.
  edge(m,plan[0],plan[1],w=>{
    // Recess the main doors in the dark volume underneath two giant signs.
    slots(m,-22,61)
    slots(m,29,45)
    storefront(m,-39.66,.253,-.73,21.86,1)
    m.at(-24.959,0,0,0,()=>{
      doors(m,10,12.198,4.44,-.591,.379,0x4d5458)
      m.box(black,0,4.633,.927,13.831,.424,2.146,'b')
      if(m.near){
        m.reflect(()=>m.box(0x657378,0,3.948,1.472,13.311,.113,2.431,'b'))
        for(let j=0;j<8;j++){
          const x=(j-3.5)*1.634
          m.rod(steel,[x,4.637,.349],[x,3.914,2.269],.054,5)
          m.lit(()=>m.box(0xffeacc,x,3.854,1.864,.388,.046,.177))
        }
      }
    })
    m.box(coal,-32.52,15.129,.242,41.56,20.195,.758,'b')
    band(m,-38.19,8.168,1.289,31.826,6.081)
    m.at(-53.964,0,1.272,.293,()=>band(m,-4.125,8.168,0,8.439,6.081))
    mark(m,-57.732,6.24,.961,1.55)
    campaign(m,-42.83,20.996,1.038,18.984,7.655,1)
    campaign(m,-32.93,17.189,1.098,13.253,3.04,4)
    campaign(m,-28.49,21.951,1.137,8.798,5.758,2)
    campaign(m,-17.018,20.321,1.198,13.592,8.816,4)
    campaign(m,-16.827,10.32,.906,11.279,9.83,0)
    m.box(black,-17.416,23.063,1.042,11.982,9.891,1.48,'b')
    campaign(m,-17.413,23.561,1.847,11.785,8.612,3)
    mallSign(m,-30.024,11.847,2.237,2.49)
    // The kink at the top runs up beside the billboard.
    stripe(m,red,[[-11.246,5.069],[-5.851,5.069],[-.058,11.547],[-5.817,28.071],[-11.246,28.071 ]],1.91)
    m.box(red,-8.614,16.571,1.231,5.31,23,1.288,'b')
    m.reflect(()=>m.wall(0x33424b,23.787,13.339,.462,57.48,3.682))
    if(m.near)range(27,-3.741,51.321,x=>m.wall(steel,x,13.351,.542,.115,3.404))
    fins(m,24.663,21.38,.108,54.932,12.366)
    band(m,21.808,8.328,1.397,w-43.703,6.232)
    m.box(0x303136,23.04,24.212,-12.583,58.34,6.375,24.946,'bd')
    m.box(0x686461,23.13,27.33,-12.67,58.21,.256,25.21,'d')
  })
}


function sides(m){
  edge(m,plan[10],plan[0],w=>{
    m.box(steel,0,15.742,.035,w,18.84,.731,'b')
    slots(m,0,w,.357)
    if(m.near){
      range(9,6.326,24.371,y=>m.wall(0x373940,0,y,.453,w,.062))
      range(26,-w/2,w/2,x=>m.wall(0x51535a,x,15.814,.472,.064,18.413))
      const stores=[['BERSHKA',0xf6f5ef,42.57,22.1,1.421],['ZARA',white,49,17.65,2.352],
       ['LPP',0xeef5fa,33.171,17.754,1.348],['H M',0xd71933,39.241,16.929,1.793],
       ['PULL BEAR',cream,24.764,21.691,1.31],['CINEPLEXX',0xdc243e,10.643,16.629,1.774]]
      for(const [label,c,x,y,k] of stores){
        sign(m,black,label,x+.134,y-.149,.593,k,.19,0,1.023)
        m.lit(()=>sign(m,c,label,x,y,.724,k,.155,0,1.023))
      }
      campaign(m,27.682,11.414,.643,20.312,6.374,4)
      for(const x of [-25.53,-17.212,-8.83]){
        m.at(x,0,0,0,()=>{
          doors(m,6,7.58,4.22,-.49,.428)
          m.box(black,0,4.218,1.821,8.617,.487,3.847,'b')
        })
      }
      sign(m,cream,'ULAZ',-17.14,4.119,3.799,.264,.202)
      m.lit(()=>stroke(m,0xf13140,[[39.65,17.21],[38.891,18.013],[39.15,18.28],[39.324,18.214],[39.315,18.031],[38.827,17.446],[39.087,17.237],[39.29,17.337],[39.681,17.817]],.754,.132))
      const badge=(x,y,c)=>m.at(x,y,.712,0,()=>{
        for(let j=0;j<16;j++){
          const a=tau*j/16,b=tau*(j+1)/16
          stripe(m,c,[[0,0],[1.591*cos(a),1.591*sin(a)],[1.591*cos(b),1.591*sin(b)]],0)
        }
      })
      badge(14.117,22.2,0x68b641)
      sign(m,white,'DM',14.089,21.801,.751,.739,.218)
    }
  })

  for(let i=1;i<7;i++)edge(m,plan[i],plan[i+1],w=>{
    slots(m,0,w)
    band(m,0,8.327,1.372,w+2.621,6.215)
    m.reflect(()=>m.box(0x35464d,0,13.249,.264,w,3.786,.763,'b'))
    m.box(metal,0,19.75,.239,w+.521,8.815,.669,'b')
    m.box(0x40484a,0,23.18,.017,w+.74,2.68,1.116,'b')
    if(m.near){
      range(1+Math.ceil(w/1.76),-w/2,w/2,x=>m.wall(steel,x,13.252,.711,.113,3.941))
      range(5,15.917,21.719,y=>m.wall(steel,0,y,.603,w,.069))
    }
    if(i===2)campaign(m,0,18.917,.831,18.73,5.961,0)
    if(i===4){
      mallSign(m,0,18.298,.863,1.742)
      storefront(m,0,.268,-1.03,w-.571,2)
    }
  })

  for(let i=7;i<10;i++)edge(m,plan[i],plan[i+1],w=>{
    const rear=i===9
    m.box(0x91959a,0,16.734,.084,w,12.287,.336,'b')
    m.reflect(()=>m.wall(0x303a44,0,6.939,.14,w,7.192))
    m.box(0x696d71,0,22.38,.079,w,.807,.536,'b')
    m.box(0x64686c,0,11.063,.223,w,.856,.72,'b')
    if(m.near){
      range(Math.ceil(w/2.36)+1,-w/2,w/2,x=>{
        m.wall(steel,x,7.199,.221,.121,7.34)
        m.wall(0x75777d,x,17.11,.278,.041,11.9)
      })
      range(6,12.012,21.984,y=>m.wall(steel,0,y,.291,w,.068))
      const n=Math.round(w/9.812)
      range(n,4.74-w/2,w/2-4.74,(x,j)=>{
        const y=-1.38,shutter=(j%4!==0||rear)
        m.at(x,0,0,0,()=>{
          if(shutter){
            m.wall(0x272a2d,0,y+2.264,.204,6.427,5.812)
            m.wall(0x56575c,0,y+2.236,.246,5.981,5.576)
            range(11,y-.11,y+4.747,v=>m.wall(0x414349,0,v,.273,5.891,.067))
          }else doors(m,4,5.043,5.376,y,.233)
          m.box(metal,0,y+5.231,.383,6.693,.212,.78,'b')
        })
      })
    }
    if(!rear){
      m.box(black,0,6.011,1.377,w,.984,3.282,'b')
      m.box(black,0,10.961,1.437,w,.538,3.229,'b')
      if(i===7){
        campaign(m,-6.494,16.873,.632,26.314,8.634,1)
        campaign(m,14.51,16.701,.589,11.873,8.621,0)
      }else{
        campaign(m,0,16.871,.469,27.491,9.548,2)
        campaign(m,-24.292,16.869,.472,17.691,9.548,4)
      }
    }
  })
}

function skylights(m){
  const blocks=[[-78.13,-3.391,29.29,98.65],[7.711,-49.223,167.011,12.11],[73.561,-23.899,39.671,49.771]]
  for(const [x,z,w,d] of blocks){
    m.box(metal,x,24.268,z,w,2.498,d,'d')
    m.box(0xc8c8c6,x,25.527,z,w+.32,.273,d+.32,'d')
    if(m.near){
      range(Math.round(w/2.437),x-w*.485,x+w*.485,u=>m.wall(0x75787d,u,24.524,z+d*.5+.039,.072,1.804))
      range(Math.round(Math.max(w,d)/9.651),-.42,.42,t=>{
        const u=x+(w>d?t*w:0),v=z+(d>w?t*d:0)
        m.box(0x818181,u,26.11,v,2.646,.956,2.177,'d')
        m.box(0x5a5a5a,u,26.618,v,2.692,.066,2.323,'d')
      })
    }
  }
  m.reflect(()=>{
    m.box(0x475e73,-50.62,23.548,3.614,14.298,.743,86.139,'d')
    m.box(0x475e73,9.073,23.514,-35.346,109.41,.737,11.833,'d')
  })
  if(!m.near)return
  range(24,-38.24,45.018,z=>m.box(metal,-50.573,23.928,z,14.386,.156,.173,'d'))
  range(30,-44.925,62.007,x=>m.box(metal,x,23.929,-35.152,.172,.156,11.857,'d'))
  for(let i=0;i<8;i++){
    const x=-37.435+11.995*i
    m.box(0x85827a,x,24.472,-10,7.714,2.611,21.84,'d')
    m.box(0xb7b5af,x,25.832,-10,7.879,.247,22.07,'d')
    for(let j=0;j<3;j++){
      const z=-16.8+6.649*j
      m.drum(0x4f5556,x,26.071,z,2.488,.318,14)
      m.drum(0x93989c,x,26.279,z,.667,.223,11)
      for(let k=0;k<5;k++){
        const a=tau*k/5
        m.rod(steel,[x,26.217,z],[x+2.112*cos(a),26.217,z+2.112*sin(a)],.145,4,.421)
      }
    }
  }
}

function pavilion(m,x,y,z,w,d,h,coffee=false){
  m.box(black,x,y+h*.5-.291,z,w,h+.582,d,'d')
  for(const a of [0,pi/2,pi,pi*1.5]){
    const l=a%pi?w:d,k=a%pi?d:w
    m.at(x,y,z,a,()=>{
      const n=Math.round(k/1.125)
      m.reflect(()=>m.wall(0x334044,0,h*.44,l*.5+.039,k-.19,h-.757,n,1))
      if(m.near)range(n+1,.12-k/2,k/2-.12,t=>{
        m.box(0x202225,t,h*.434,l*.5+.08,.093,h-.705,.13,'b')
      })
      if(!coffee&&a%pi&&m.near){
        doors(m,2,2.46,2.967,.045,l*.5+.188)
        m.box(0x305573,0,h-.334,l*.5+.186,1.948,.524,.151,'b')
        m.lit(()=>sign(m,white,'P',0,h-.498,l*.5+.292,.348,.188,0,1.02))
      }
      if(coffee&&a!==pi){
        m.lit(()=>sign(m,white,'STARBUCKS',0,h-.611,l*.5+.093,.384,.174,0,1.108))
        for(let j=0;j<16;j++){
          const a=tau*j/16,b=tau*(j+1)/16
          const pt=t=>[2.513+.314*cos(t),h-.387+.314*sin(t)]
          stripe(m,0x22704b,[[2.513,h-.387],pt(a),pt(b)],l*.5+.169)
        }
        m.lit(()=>sign(m,cream,'S',2.514,h-.572,l*.5+.216,.347,.214))
      }
    })
  }
}
function plaza(m,grade){
  pavilion(m,-95.61,grade(-95.61,87.144),87.144,11.498,3.61,3.82)
  pavilion(m,-93.88,grade(-93.88,66.3),66.3,11.498,3.61,3.82)
  pavilion(m,-40.82,grade(-40.82,67),67,11.498,3.61,3.84)
  pavilion(m,-62.82,grade(-62.82,63.6),63.6,6.797,6.654,4.05,true)
  if(!m.near)return
  for(const [x,z,n] of [[-100.126,61.617,5],[-87.211,66.062,7]]){
    range(n,x-2.22,x+2.22,u=>{
      const y=grade(u,z)
      for(const a of signs)m.rod(steel,[u,y-.146,z+a*.461],[u,y+.735,z+a*.461],.052,6)
      m.rod(steel,[u,y+.664,z-.468],[u,y+.664,z+.468],.056,6)
    })
  }
}
export default function retail(m){
  const yaw=32.86*rad,g=ground(-1800.4,-594.3,yaw)
  m.at(0,0,0,yaw,()=>{
    m.plan(coal,plan,-2.64,23.279,0x9b9b93)
    westEnd(m)
    sides(m)
    skylights(m)
    plaza(m,g)
  })
}
