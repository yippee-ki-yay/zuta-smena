import {sites,plot} from './drapsin-plots.mjs'
import {display,slabs,entry,stripe} from './petar-shop.mjs'
import {shop,bakes} from './drapsin-details.mjs'
import {range,sides,pi,pane,ledge,ac,number,streetPlate,cornice,balcony,ink,stock,milk} from './dusan-kit.mjs'

const site=sites.gray
const iron=0x344038,walnut=0x613626,brick=0x9d694f,light=0xffdc93,clay=0xba744d
const cups=[0x875243,0xd1b592,0x7d7058,0xefe2bd]
function urn(m,x,y,z){
  m.drum(clay,x,y+.293,z,.18,.572,9,.321)
  m.drum(0xc48656,x,y+.581,z,.338,.104,9)
  m.ball(0x516b3d,x,y+.72,z,.348,.212,.347,7,4)
  if(m.near)for(let i=0;i<6;i++){
    const a=pi*i/3
    m.ball(i%2?0xe6c298:0xefdfd3,x+.31*Math.sin(a),y+.841,z+.317*Math.cos(a),.081,.083,.079,5,3)
  }
}

function table(m,x,y,z){
  m.box(0x8e6141,x,y+.736,z,.835,.092,.731)
  m.box(iron,x,y+.314,z,.099,.810,.091)
  if(!m.near)return
  m.box(iron,x,y+.039,z,.541,.043,.497)
  m.drum(0xd7d1b9,x,y+.849,z,.051,.14,7)
  m.lit(()=>m.ball(0xf3be75,x,y+.933,z,.032,.073,.032,6,3))
  for(const s of sides){
    m.drum(milk,x+s*.218,y+.796,z,.126,.021,9)
    const u=x+s*.641
    m.box(0xb78454,u,y+.447,z,.438,.057,.451)
    for(const k of sides){
      for(const j of sides)m.box(0x544436,u+.172*k,y+.202,z+.176*j,.027,.549,.027,'td')
      m.rod(0x80592e,[u+s*.17,y+.471,z+.178*k],[u+s*.26,y+.877,z+.188*k],.023,5)
    }
    m.box(0xab7545,u+s*.238,y+.782,z,.061,.147,.418)
  }
}

// The return on Strahinjića Bana has a steel-and-glass dining awning.
// Shade is represented by three solid tinted bands with open light gaps.
function terrace(m,at){
  const lo=-6.471,hi=5.133,depth=5.253,y=at(0,depth)+.051,t=y+2.726
  const center=(lo+hi)/2,width=hi-lo
  m.box(0xa5947e,center,y-.349,depth/2,width,.671,depth,'bd')
  if(!m.near){
    m.box(iron,center,t+.282,depth/2,width,.189,depth)
    for(const x of [lo,0,hi])m.box(iron,x,t-1.341,depth,.076,2.746,.074)
    return
  }
  for(let i=0;i<7;i++)m.wall(0x847462,center,y-.134-i*.069,depth+.011,width,.013)
  for(let i=0;i<4;i++){
    const x=lo+(hi-lo)*i/3
    m.box(iron,x,t-1.418,depth-.077,.081,2.974,.078)
    m.box(iron,x,t-.008,depth*.5,.068,.073,depth)
    m.rod(iron,[x,t+.559,.112],[x,t+.121,depth],.046,6)
    m.rod(iron,[x,t-.624,depth-.073],[x,t-.022,depth-.817],.033,5)
    if(i===0)continue
    const u=x-width/6
    m.lit(()=>m.box(light,u,t-.071,depth-.139,.466,.059,.099))
    for(let j=0;j<3;j++){
      const a=.156+j*1.706,b=a+1.571
      const p=(r,z)=>[u+r*width/6,t+.552-.08*z,z]
      const q=[p(-1,a),p(-1,b),p(1,b),p(1,a)]
      m.face(0x506457,...q)
      m.face(0x3a443e,...q.reverse())
      m.rod(iron,p(-1,b),p(1,b),.038,5)
    }
    for(let j=0;j<5;j++){
      const v=u+(j-2)*width/15
      m.arch(iron,v,t+.095,depth,.369,.253,.025,0,8)
    }
  }
  m.box(iron,center,t+.077,depth,width,.113,.103)
  m.box(iron,center,t+.344,depth,width,.059,.057)
  for(const x of [-5.247,-2.987,-.644,1.607])for(const z of [1.592,3.636])table(m,x,y,z)
  for(const x of [-6.104,-3.443,-1.177,1.538,4.692])urn(m,x,y,depth-.344)
  for(const x of [-4.024,-.179]){
    m.box(iron,x,y+.411,depth-.134,3.253,.073,.078)
    m.box(iron,x,y+.852,depth-.134,3.253,.061,.091)
    for(let i=-3;i<=3;i++){
      m.arch(iron,x+i*.436,y+.626,depth-.132,.183,.181,.022,0,9,0,0,2*pi)
      m.ball(m.shade(0x5c7547,.084),x+i*.431,y+.937,depth-.131,.235,.114,.161,7,4)
    }
  }
}

function doriangray(m,w,at){
  const h=at(3.26),x=3.266
  for(const u of [-4.91,-1.91,.74]){
    const b=at(u)
    display(m,u,b+.203,.117,2.107,3.374,{frame:walnut,paneColor:0x734937,bays:2,transom:.657,
      art:stock(m,[0x643728,0x484429,0x99845a],6,3,.428,0xaa794d,'bar')})
  }
  const spring=h+3.194
  entry(m,x,h,2.179,3.079,walnut,.177)
  m.archFill(0x4c3830,x,spring,.236,1.072,.344,9,.206)
  m.arch(brick,x,spring,.394,1.034,.356,.124,.231,12)
  const pillars=[-6.246,-3.366,-.522,2.022,4.723]
  for(const u of pillars){
    const b=at(u)
    ledge(m,brick,u,b+1.949,.08,.386,4.122,.347)
    ledge(m,0xb88b6b,u,b+3.974,.081,.591,.239,.444)
    if(m.near){
      for(let i=0;i<21;i++)m.wall(0x825947,u,b+.155+i*.18,.441,.38,.019)
      m.lit(()=>m.wall(0xe3ac73,u,b+1.526,.457,.159,1.914))
    }
  }
  for(const u of [-4.966,-1.964,.807,3.389])pane(m,u,5.606,1.697,.376,{z:.093,frame:walnut,sill:false})
  if(m.near){
    ledge(m,iron,4.743,h+2.039,.428,.821,.519,.119)
    for(const [j,w] of ['DORIAN','GRAY'].entries())ink(m,w,4.746,h+2.139-.181*j,.571,.653,.127,0xf5dfa5,{font:'serif'})
    streetPlate(m,5.987,h+3.788,.078,'СТРАХИЊИЋА БАНА')
    urn(m,5.813,at(5.813,.655),.655)
  }
  terrace(m,at)
}

function bistro(m,w,at){
  const x=-1.374,b=at(x)
  shop(m,x,b,9.842,'KING PETAR',0x2e3435,stock(m,cups,22,2,.41,0x7d573a,'cafe'),{frame:0x393630,bays:7,door:2,letters:.347,font:'serif',sign:.741,h:3.09})
  stripe(m,x,b+3.424,.211,9.967,1.3,0x464f44,0x414d42,'BISTRO')
  number(m,-6.621,b+2.224,.168,'87')
  entry(m,5.462,at(5.462),2.026,3.376,0x5c4336,.101)
  number(m,6.817,at(5.462)+2.228,.153,'89')
  const bakery=12.042
  shop(m,bakery,at(bakery),9.676,'PEKARSKA RADIONICA',0x62382b,bakes(m,9.676),{frame:0x6a4938,h:2.996,bays:7,door:3,sign:.731,font:'bold',letters:.312})
  stripe(m,bakery,at(bakery)+3.062,.253,9.717,1.211,0x8c4834,0xc9ab7d)
  for(const u of [-15.783,-12.221,-8.906]){
    const y=at(u)
    display(m,u,y+.113,.142,2.896,3.117,{frame:walnut,bays:2,paneColor:0x654635,transom:.658,
      art:stock(m,[0x695735,0xb47c39,0x4d422a],7,3,.44,0x664228,'bar')})
    ledge(m,walnut,u,y+3.557,.148,3.024,.72,.348)
  }
  if(m.near)ink(m,'DORIAN GRAY',-15.783,at(-15.783)+3.566,.535,2.561,.216,light,{font:'serif'})
  streetPlate(m,-17.249,4.873,.109,'КРАЉА ПЕТРА')
}

export default function restaurant(m){
  const a=plot(m,site,'gray',4,19.071,0xc3ad8d,0x79584a)
  for(const i of [4,5])a.face(i,(w,at)=>{
    const n=i===4?10:4
    ledge(m,0xac8f70,0,1.417,.012,w,7.247,.046)
    ledge(m,0x825c47,0,5.092,.037,w,.263,.247)
    ledge(m,0xceb493,0,5.323,.028,w,.195,.277)
    cornice(m,w,19.071,0xd5c5a7,.415)
    range(n,-w/2+1.824,w/2-1.824,(x,k)=>{
      for(let j=0;j<4;j++){
        const y=7.011+j*3.351
        pane(m,x,y,1.81,2.183,{frame:0x6d523f,top:true,z:.073,blind:[.193,.041,.727,.127,.027][(j*3+k)%5]})
        ledge(m,0xd0bda3,x,y+1.217,.029,2.276,.149,.209)
        if(k%4===1&&j===1)balcony(m,x,y-1.314,2.941,{rail:iron,d:1.103})
        if(j===0&&k%3===1)ac(m,x+1.189,y-.884)
      }
    })
    if(i===4)bistro(m,w,at)
    else doriangray(m,w,at)
  })
  a.back(0,4,3,3.351,7.011)
  a.back(2,4,7,3.351,7.011)
  slabs(m,site,193.138,229.725,-7.087,-7.02,-3.266,-3.207)
}
