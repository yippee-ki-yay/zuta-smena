import {survey} from './ground.mjs'
// Stari dvor. Study the present arrangement, which has three very different
// monumental elevations. Right angles are preserved around the loggias, while
// the Dragoslava Jovanovića frontage follows the surveyed oblique property line.
import {pi,rad,cos,sin,range,tint} from './kit.mjs'
import {ashlar,stone,lit,plinth,grey,chalk,railing,copper,patina,sides,course,crown,quoin,balustrade,column,pediment,pane,spire,flag,lantern} from './royal-details.mjs'
const base=3.63,mezz=8.89,top=16.18,roof=0xb8b5ab,bronze=0x4f524d
function caryatid(m,x,y,z,h=3.56){
  const s=h/3.56
  m.at(x,y,z,0,()=>{
    m.box(ashlar,0,.32*s,0,.905*s,.66*s,.81*s)
    m.box(lit,0,.672*s,0,.984*s,.113*s,.92*s)
    if(!m.near){m.box(stone,0,2.11*s,0,.71*s,2.81*s,.64*s);return}
    const ball=(x,y,z,rx,ry,rz,col=lit,tilt=0,roll=0)=>m.ball(col,x*s,y*s,z*s,rx*s,ry*s,rz*s,7,5,tilt,roll)
    // Gathering vertical folds pick up the texture of the carved drapery.
    m.lathe(stone,0,0,0,[[.351,.71],[.274,1.75],[.347,2.09],[.232,2.26],[.351,2.63],[.158,2.78]].map(([x,y])=>[x*s,y*s]),9)
    for(let k=-3;k<=3;k++){
      const a=k*.413
      m.rod(k%2?lit:stone,[sin(a)*.357*s,.75*s,cos(a)*.357*s],[sin(a+.22)*.292*s,2.27*s,cos(a+.22)*.292*s],.043*s,4,.026*s)
    }
    for(const j of sides){
      ball(j*.345,2.36,.051,.112,.413,.135,stone,.189,j*.18)
      ball(j*.181,2.21,.321,.092,.261,.085,lit,.086,j*.82)
      ball(j*.115,2.567,.219,.169,.136,.147)
    }
    ball(0,2.997,.05,.205,.273,.234,lit,-.15)
    ball(0,3.119,-.037,.259,.247,.219,stone)
    ball(0,2.974,.266,.035,.063,.048)
    m.box(lit,0,3.38*s,0,.61*s,.17*s,.61*s)
    m.box(lit,0,3.521*s,0,.82*s,.14*s,.82*s)
  })
}
function rust(m,x,z,w,y=base){
  m.dressed(()=>m.wall(plinth,x,(y-2.08)*.5,z+.006,w,y+2.08,Math.ceil(w/3),4))
  course(m,x,y-.11,z,w+.04,.22,.23,stone)
  if(!m.near)return
  course(m,x,-.035,z,w,.16,.095,grey)
  const low=.168,n=7,h=(y-.392-low)/n
  const full=Math.ceil(w/1.216),ww=w/full
  for(let i=0;i<n;i++){
    const b=low+i*h+.03,top=low+(i+1)*h-.025
    const offset=i%2?.5:0
    for(let j=-offset;j<full;j++){
      const a=x-w/2+Math.max(0,j)*ww+.024,c=x-w/2+Math.min(full,j+1)*ww-.024
      const depth=z+.1+(.5-m.random())*.019
      m.face(m.shade(0xb6ae9e,.052),[a,b,depth],[c,b,depth],[c,top,depth],[a,top,depth])
      m.face(stone,[a,top,depth],[c,top,depth],[c+.012,top+.016,z],[a-.012,top+.016,z])
      m.face(plinth,[a,b,z],[c,b,z],[c,b,depth],[a,b,depth])
      m.face(ashlar,[a,b,z],[a,b,depth],[a,top,depth],[a,top,z])
      m.face(ashlar,[c,b,depth],[c,b,z],[c,top,z],[c,top,depth])
    }
  }
}
function loggia(m){
  // Garden balcony opening towards Novi dvor, five central round-headed windows.
  const width=35.45
  m.at(-.851,0,21.36,0,()=>{
    rust(m,0,3.95,width)
    for(const k of sides){
      m.at(k*12.65,0,0,0,()=>{
        // Double-order end pavilions above the service doors.
        pane(m,0,-.58,4.064,1.66,3.13,{arch:true,frame:plinth,sash:bronze,dark:0x292627})
        pane(m,0,base+.95,0,2.24,3.64,{arch:true})
        pane(m,0,mezz+.64,0,2.51,4.49,{arch:true})
        for(const d of sides){
          caryatid(m,d*1.767,mezz+.25,.65,4.58)
          column(m,d*2.67,base,3.34,4.52,.418)
          m.box(stone,d*3.33,base+2.13,1.68,.48,4.46,3.17,'td')
          if(m.near)m.at(d*3.579,0,1.633,-d*pi/2,()=>{
            pane(m,0,base+.57,0,2.18,3.668,{arch:true,dark:0x534c40})
            crown(m,0,mezz-.036,0,3.839,.901,true)
          })
        }
        m.box(stone,0,mezz-.51,2.06,7.5,1.01,4.2,'b')
        m.box(lit,0,mezz+.051,2.08,7.91,.15,4.42,'b')
        crown(m,0,mezz+.015,4.129,7.633,.831,true)
        for(const s of sides)m.at(s*4.937,0,1.57,-s*pi/2,()=>{
          if(s!==k)return
          rust(m,0,0,4.517)
          course(m,0,base,0,4.533,.182,.167,stone)
        })
        balustrade(m,0,mezz+.13,3.998,7.03,1.01)
        balustrade(m,0,base,3.87,6.89,.91)
        m.box(stone,0,13.87,.61,5.0,.76,1.41,'b')
        pediment(m,0,14.29,1.438,5.82,1.09,1.6)
        for(const d of sides)m.at(d*3.59,0,1.91,-Math.sign(d)*pi/2,()=>{
          balustrade(m,0,mezz+.13,0,3.87,1.01,2)
        })
      })
      quoin(m,k*17.084,mezz,15.14,.025,.88)
    }
    range(5,-6,6,(x,i)=>{
      pane(m,x,base+.74,0,2.04,3.749,{arch:true})
      pane(m,x,mezz+.746,0,2.075,4.406,{arch:true})
      if(i%2===0)pane(m,x,1.27,4.064,1.08,1.59,{bars:true,arch:true,sash:railing,frame:ashlar})
      if(!m.near)return
      for(const j of sides)course(m,x+j*1.203,mezz+2.792,0,.159,4.53,.15,lit)
      course(m,x,14.517,0,2.54,.548,.136,stone)
      for(const j of sides)m.ball(lit,x+j*.697,14.53,.173,.471,.169,.132,8,4,0,j*.16)
      m.ball(lit,x,14.532,.189,.229,.227,.18,7,5)
    })
    m.box(stone,0,mezz-.337,1.867,19.78,.842,3.82,'b')
    crown(m,0,mezz+.094,3.717,19.43,.696,true)
    balustrade(m,0,base,3.486,19.037,.976,7)
    range(6,-7.5,7.5,x=>{
      column(m,x,base,3.233,4.557,.328)
      m.box(ashlar,x,9.322,.45,.924,.81,1.04,'b')
      column(m,x,9.707,.46,5.112,.374,'corinthian',lit)
      m.box(stone,x,15.106,.525,1.25,.682,1.19,'b')
      m.box(lit,x,15.524,.535,1.42,.16,1.33,'b')
      if(m.near){
        m.ball(ashlar,x,15.884,.791,.201,.352,.201,7,5)
        for(const s of sides)m.ball(stone,x+s*.125,15.903,.821,.137,.318,.092,6,4,0,-s*.576)
      }
    })
    course(m,0,mezz+.048,0,width+.08,.257,.37,stone)
    crown(m,0,top,.01,width+.12,1.11,true)
    balustrade(m,0,top+.18,.171,width+.89,1.28,10)
  })
}
function street(m){
  // Kralja Milana. The central portico has four original figure supports.
  m.at(-19.085,0,14.231,pi/2,()=>{
    m.box(stone,0,9.647,-.53,14.45,13.026,1.114,'b')
    rust(m,0,2.037,8.692)
    for(const d of sides){
      rust(m,d*5.812,.041,2.925)
      quoin(m,d*6.796,base,15.148,.047,.679)
    }
    for(const x of [-2.633,0,2.633]){
      pane(m,x,1.011,2.147,1.12,2.075,{arch:true,bars:true,frame:ashlar})
      pane(m,x,4.085,.037,1.904,3.837,{arch:true})
      pane(m,x,9.533,.037,2.127,3.64,{arch:true})
    }
    range(4,-3.951,3.951,x=>{
      column(m,x,base,1.450,4.587,.418)
      caryatid(m,x,mezz+.24,1.438,4.259)
    })
    m.box(stone,0,mezz-.426,1.11,9.04,.851,2.32,'b')
    m.box(lit,0,mezz+.011,1.067,9.31,.16,2.51,'b')
    for(const y of [base,mezz+.078])balustrade(m,0,y,1.78,7.893,.857,4)
    m.box(stone,0,13.832,1.064,8.976,.861,2.288,'b')
    pediment(m,0,14.301,2.425,9.693,1.557,2.55)
    crown(m,0,top,0,14.716,1.006,true)
    balustrade(m,0,top+.174,.16,14.421,1.291,4)
  })
  m.at(-19.049,0,-4.208,pi/2,()=>{
    const width=22.35
    rust(m,0,0,width)
    range(5,-8.316,8.316,(x,i)=>{
      pane(m,x,.779,.113,1.121,2.166,{arch:true,bars:true,frame:ashlar})
      pane(m,x,4.42,0,1.446,3.086,{head:'triangle',shield:true})
      pane(m,x,9.582,0,1.446,2.831,{head:'straight'})
    })
    crown(m,0,13.839,0,width,.963,false)
    m.box(lit,0,13.938,.22,width+.22,.125,.26)
  })
}
function park(m){
  m.at(21.093,0,-3.366,-pi/2,()=>{
    // Low central portico and receding attic, facing the public parterre.
    const bound=21.89
    rust(m,0,0,bound*2,1.993)
    course(m,0,7.512,0,bound*2+.09,.217,.162,stone)
    for(const s of sides)m.at(s*17.782,0,0,0,()=>{
      m.dressed(()=>m.box(0xdacbb9,0,8.561,-.18,8.218,13.201,.883,'btd'))
      for(const x of [-1.46,0,1.46]){
        pane(m,x,2.863,.264,1.06,2.563,{head:'straight',shield:true})
        pane(m,x,8.371,.264,1.108,2.275,{head:'straight',shield:true})
        pane(m,x,13.069,.264,.682,.702,{frame:lit})
      }
      course(m,0,7.51,.238,8.287,.194,.265,lit)
      pediment(m,0,11.172,.822,5.724,1.261,.613)
      for(const s of sides)quoin(m,s*3.658,2.02,14.29,.262,.74)
      crown(m,0,15.385,.238,8.421,1.092,true)
      balustrade(m,0,15.564,.124,7.962,1.125,4)
    })
    range(11,-12.419,12.419,(x,i)=>{
      if(i<4||i>6){
        pane(m,x,2.843,.008,1.168,2.811,{head:'straight',shield:true})
        pane(m,x,1.039,.113,.829,.639,{bars:true,frame:plinth})
      }
      pane(m,x,8.313,.008,1.196,2.524,{head:'straight',shield:true})
    })
    m.box(0xcdbfab,0,15.555,-2.107,27.942,4.223,4.236,'btd')
    crown(m,0,12.844,0,27.09,1.148,true)
    range(8,-9.361,9.361,x=>{
      pane(m,x,13.11,.026,1.042,2.072,{head:'key'})
      pane(m,x,16.317,.026,.701,.421,{frame:ashlar,sash:ashlar,dark:plinth})
    })
    crown(m,0,17.363,.043,28.194,.646)
    balustrade(m,0,17.463,.133,27.78,1.416,11)
    for(const x of [-3.022,0,3.022]){
      pane(m,x,1.946,0,2.216,4.258,{arch:true,sash:bronze,dark:0x303336})
      if(x===0&&m.near)lantern(m,0,5.71,3.421)
    }
    for(const d of sides){
      for(const u of [1.479,4.536]){
        const x=d*u
        m.box(ashlar,x,2.286,5.694,1.095,.79,1.15)
        column(m,x,2.679,5.694,4.147,.395,'doric',stone)
      }
      column(m,d*5.003,1.952,4.436,4.88,.395)
      column(m,d*5.003,1.952,.443,4.88,.395)
      if(m.near)m.at(d*5.144,0,3.061,-d*pi/2,()=>balustrade(m,0,7.74,0,5.48,.995,3))
    }
    m.box(stone,0,7.221,3.191,11.128,.913,6.585,'b')
    crown(m,0,7.644,6.423,11.335,.764,true)
    balustrade(m,0,7.739,6.391,10.377,1.024,5)
    m.box(ashlar,0,.719,3.13,10.934,2.459,6.381,'bd')
    if(m.near){
      for(let i=0;i<6;i++)m.box(lit,0,1.826-.164*i,6.404+.307*i,8.368,.249,.38,'bd')
      for(const s of sides){
        for(let i=0;i<15;i++){
          const a=i*.094
          m.at(s*(5.19+7.97*sin(a)),0,6.13*cos(a),-s*a,()=>{
            m.box(ashlar,0,.476,0,.81,2.691,.414,'d')
            m.box(lit,0,1.875,0,.825,.136,.495)
          })
        }
      }
    }
    for(const d of sides)flag(m,d*8.51,18.38,-1.749,4.188,.114)
    for(const d of sides)m.rod(railing,[d*.755,18.431,-1.603],[d*.755,23.482,-1.603],.042,5)
  })
}
function rear(m){
  const a=Math.atan2(-5.201,37.052)
  m.at(2.436,0,-22.722,pi+a,()=>{
    rust(m,0,0,37.306)
    range(10,-16.818,15.435,(x,i)=>{
      pane(m,x,1.054,.113,1.255,1.925,{bars:true,arch:true,frame:plinth})
      pane(m,x,4.424,0,1.484,3.12,{head:'straight'})
      pane(m,x,9.488,0,1.484,2.723,{head:'straight'})
      if(m.near&&i%3===0){
        course(m,x+.644,9.302,0,.82,.552,.398,0xd8d6cb)
        m.ball(grey,x+.778,9.304,.425,.192,.192,.021,8,4)
      }
    })
    crown(m,0,13.839,.136,37.365,.972)
  })
}
function cupola(m){
  m.at(-15.826,0,-15.452,0,()=>{
    const r=4.427,z=r*cos(pi/8)
    m.dressed(()=>m.drum(ashlar,0,6.986,0,r,17.785,8,r,pi/8,false))
    m.drum(stone,0,15.64,0,r+.429,.264,8,r+.429,pi/8,false)
    m.drum(ashlar,0,16.312,0,r+.084,1.157,8,r+.084,pi/8,false)
    m.drum(stone,0,16.844,0,r+.323,.15,8,r+.323,pi/8,false)
    m.radial(8,z,0,i=>{
      if(i>=3&&i<=6){
        pane(m,0,1,0,1.105,2.171,{arch:true,bars:true})
        pane(m,0,4.393,0,1.461,3.255,{head:'straight',shield:true})
        pane(m,0,9.459,0,1.462,2.965,{head:'triangle'})
        course(m,0,base,0,3.537,.201,.195)
        course(m,0,8.661,0,3.572,.31,.296)
      }
      if(m.near){
        pane(m,0,14.171,0,1.116,.537,{frame:ashlar})
        crown(m,0,15.623,0,3.561,.528)
        balustrade(m,0,15.784,.081,3.081,1.046,2)
      }
    })
    spire(m,0,16.971,0,3.834,true)
  })
}
export default function old(m){
  survey(m,204.91,-94.15)
  m.at(0,0,0,-21.12*rad,()=>{
    const plan=[[-19.075,-17.62],[-16.1,-20.115],[21.057,-25.324],[21.057,18.527],[17.947,18.527],[17.947,21.345],[-19.064,21.345]]
    m.dressed(()=>m.plan(0xe3d8c7,plan,-2.38,13.805,roof))
    m.box(ashlar,-.873,.721,23.314,35.376,5.79,3.966,'bd')
    m.box(ashlar,-20.062,.741,14.225,2.063,5.749,8.651,'bd')
    m.box(0xd9cfc1,-.539,14.981,14.076,37.011,2.297,14.48,'d')
    m.box(stone,14.478,14.369,-3.391,13.186,1.691,43.754,'d')
    m.box(ashlar,14.015,15.981,-3.371,9.847,2.787,27.239,'d')
    street(m);loggia(m);park(m);rear(m);cupola(m)
    // Shallow folded roofs and a raised ridge around the postwar offices.
    m.at(-6.369,13.844,-4.45,0,()=>{
      m.gable(plinth,0,0,11.53,24.073,1.906,23.156,roof)
      if(m.near)range(23,-10.96,10.96,z=>{
        for(const s of sides)m.rod(ashlar,[0,1.944,z],[s*12.04,.038,z],.036,4)
      })
    })
    m.box(roof,-.42,16.387,14.054,35.12,.426,12.336,'d')
    m.box(roof,14.952,17.63,-3.37,9.767,.336,27.292,'d')
    if(m.near)for(let i=0;i<20;i++){
      const x=-15.344+31.464*m.random(),z=-11.242+14.036*m.random()
      if(x>5)continue
      m.box(plinth,x,15.306,z,.436,1.385,.436,'d')
      m.box(railing,x,16.081,z,.681,.189,.681)
    }
  })
}
