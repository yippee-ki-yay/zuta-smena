import {site,door,edges,glass,ink,lamp,pi,silver,sides,white,cream,dark,rubber,steel,red,amber} from './jgs-kit.mjs'

const navy=0x123960,water=0x13a2c4,ice=0xb7f4ff,lemon=0xffd454
const width=5.415
function hose(m,x,p){
  // Suspended swivel arm, pressurised hose droop and sloping lance holder.
  const y=3.894,reach=2.491+p*.126
  m.rod(steel,[x,4.234,0],[x,y,0],.097,6)
  m.rod(steel,[x,y,0],[x-1.08,y,reach],.056,5)
  m.rod(silver,[x,y+.162,0],[x-1.08,y,reach],.033,4)
  const P=[x-1.08,y,reach],Q=[x-1.581,1.952,3.224]
  let a=P
  for(let i=1;i<11;i++){
    const t=i/10
    const b=[P[0]*(1-t)+Q[0]*t+.174*Math.sin(t*pi),y-t*(y-Q[1])-1.004*Math.sin(t*pi),reach+(Q[2]-reach)*t-.613*Math.sin(2*pi*t)]
    m.rod(rubber,a,b,.027,4)
    a=b
  }
  m.rod(red,Q,[x-1.674,1.677,3.154],.047,5)
  m.rod(steel,[x-1.674,1.677,3.154],[x-1.814,.476,3.36],.028,5)
  m.rod(steel,[x-1.814,.266,3.36],[x-1.747,.927,3.27],.116,6)
  m.box(silver,x-1.899,.594,3.3,.365,.139,.243)
}
function bay(m,i){
  const x=i*width
  if(!m.near)return
  m.box(0x66747f,x,-.112,0,width-.118,.319,11.464,'d')
  m.box(dark,x,.064,-.426,.462,.052,9.712,'d')
  m.box(navy,x,3.913,5.483,.59,.679,.13)
  ink(m,String(i+2.5),x,3.892,5.59,.424,.452,white)
  for(const k of sides){
    m.lit(()=>m.box(ice,x+1.226*k,4.104,-.139,.126,.114,8.424,'t'))
    if(m.near)m.box(cream,x+1.883*k,.079,.318,.074,.041,9.79,'d')
  }
  hose(m,x-.541,i)
  for(let j=-8;j<=8;j++)m.box(steel,x,.088,-.426+j*.555,.398,.023,.057,'d')
  // Side payment column kept outside the clear central lane.
  m.box(steel,x-2.486,1.579,4.245,.372,1.174,.319,'b')
  m.wall(navy,x-2.486,1.583,4.422,.313,1.022)
  lamp(m,0xbeff92,x-2.488,1.901,4.453,.244,.125)
  for(let j=0;j<4;j++)m.wall(j===0?lemon:white,x-2.489,1.658-.137*j,4.462,.184,.069)
  for(const side of sides)m.at(x+side*(width*.5-.082),0,0,side*pi/2,()=>{
    m.wall(water,0,1.771,.033,8.635,2.795)
    m.wall(navy,0,.673,.068,8.635,.575)
    for(let j=-2;j<3;j++){
      const a=1.682*j
      m.wall(silver,a,1.832,.08,.063,2.982)
      m.tri(0x359ec0,[a+.077,.985,.078],[a+.734,1.004,.078],[a+.079,3.173,.078])
    }
    m.wall(white,3.591,1.777,.085,.912,1.335)
    m.wall(navy,3.591,2.267,.112,.809,.18)
    for(let j=0;j<5;j++)m.wall(j===1?water:steel,3.591,2.043-.167*j,.123,.708,.073)
  })
}

function stand(m,s){
  s.put(-3569.423,719.917,pi+.057,()=>{
    // OSM 1363426552 is an open canopy. Taxi-width wash bays are
    // intentionally passable. Align the second directly over 1570313676.
    for(let i=-1.5;i<=1.5;i++)bay(m,i)
    for(let i=0;i<5;i++){
      const x=(i-2)*width
      m.box(0x9fb4bc,x,1.572,0,.169,3.535,9.673,'d')
      if(!m.near)continue
      m.box(cream,x,3.33,0,.234,.116,9.765)
      for(const k of sides){
        m.box(steel,x,1.923,k*4.876,.217,4.655,.198,'dt')
        m.box(water,x,.41,k*4.876,.27,1.244,.243,'d')
        if(m.near){
          m.box(lemon,x,.741,k*4.88,.284,.166,.264)
          m.box(cream,x,4.127,k*2.381,.166,.19,5.61,'t')
        }
      }
      m.box(steel,x,4.157,0,.141,.183,11.216,'t')
    }
    m.box(silver,0,4.453,0,22.17,.332,11.381)
    for(const k of sides){
      m.at(0,0,k*5.721,k===1?0:pi,()=>{
        m.box(navy,0,4.659,0,22.432,1.025,.23)
        m.box(water,0,4.219,.128,22.424,.168,.21,'b')
        lamp(m,ice,0,4.159,.243,22.318,.058)
        ink(m,'KRISTAL',-3.125,4.722,.174,8.553,.657,white,{space:.133,slant:.156,stretch:true,far:true})
        ink(m,'888',2.999,4.729,.204,2.91,.636,lemon,{space:.099,slant:.156,stretch:true})
        if(!m.near)return
        ink(m,'AUTO PERIONICA',7.694,4.741,.177,5.136,.376,ice)
        ink(m,'24H',-9.148,4.751,.18,2.169,.455,lemon)
      })
      m.box(navy,k*11.137,4.612,0,.179,.917,11.556)
      if(m.near)m.lit(()=>m.box(ice,k*11.201,4.211,0,.082,.069,11.626))
    }
    if(m.near)for(let i=-18;i<=18;i++)m.box(0xc2c5bf,i*.583,4.674,0,.069,.119,11.08,'d')
  })
}

function kiosk(m,s){
  const p=s.building(1363426547).p
  m.plan(steel,p,-1.118,3.276,dark)
  edges(m,p,(i,w)=>{
    m.box(navy,0,3.195,.047,w,.44,.173,'b')
    if(i===1){
      door(m,1.011,.129,2.414,1.058)
      glass(m,0x304355,-.721,1.578,.119,1.823,1.567)
      ink(m,'ŽETONI',0,3.196,.158,2.896,.281,white)
      lamp(m,amber,-.731,2.308,.151,1.672,.062)
    }
    if(i===2&&m.near)for(let j=-7;j<=7;j++)m.wall(silver,j*.627,1.512,.088,.074,2.888)
  })
  s.put(-3551.22,709.79,pi+.1,()=>{
    const y=s.atGround(0,0)
    m.box(navy,0,y+2.665,0,2.12,6.024,.523,'d')
    m.box(water,0,y+5.127,0,2.264,1.373,.662)
    ink(m,'888',0,y+5.129,.369,1.88,.61,white,{stretch:true})
    for(const d of sides){
      m.at(0,y,d*.297,d===1?0:pi,()=>{
        lamp(m,ice,0,4.306,.017,2.054,.068)
        ink(m,'24 H',0,3.735,.047,1.839,.45,white)
        ink(m,'100',0,2.77,.044,1.833,.686,lemon)
        ink(m,'RSD',0,2.065,.044,1.555,.266,ice)
        lamp(m,ice,0,1.531,.017,2.054,.069)
      })
    }
  })
}

export default function kristal(m){
  const s=site(m,-3569,720)
  stand(m,s)
  kiosk(m,s)
}
