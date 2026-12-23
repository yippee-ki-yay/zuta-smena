import {lerp,tint,mix} from './kit.mjs'
import {ground,sides} from './slavija-nw-common.mjs'
import {sign} from './lettering.mjs'

const iron=0x646663,steel=0x9a9996,chalk=0xe6e1d2,coal=0x292d32
export const podium=6.24,story=3.205,ridge=n=>podium+n*story+.34
const pane=(m,i,n)=>m.shade(mix(0x25282b,0x7f8b94,(i+1)/(n+1)),.11)
const infill=[0xbb7554,0xab6944,0xcc895c,0xba7c5e,0x9b6651]
const panels=[0x973932,0xe1a829,0x6b91a3,0xd67642,0x903c35,0x477b90,0xd1a23f]
export function scaffold(m,w,top,z=1.08,base=-1.5,green=true){
  const count=Math.max(1,Math.round(w/2.84)),pitch=w/count
  const levels=Math.round((top-base)/2.03),dy=(top-base)/levels
  const beam=(x,y,a,b,d,c=iron)=>m.near?m.box(c,x,y,z,a,b,d):m.wall(c,x,y,z,a,b)
  for(let j=0;j<=levels;j++){
    const y=base+j*dy
    beam(0,y,w+.08,.122,.72,m.shade(steel))
    if(m.near){
      m.wall(0x555955,0,y-.08,z+.341,w,.064)
      m.wall(0x797a79,0,y+.61,z+.332,w,.049)
      m.wall(iron,0,y+1.06,z+.332,w,.052)
    }
  }
  for(let i=0;i<=count;i++){
    const x=-w/2+pitch*i
    if(m.near){
      m.box(i%4?iron:steel,x,(top+1.49+base)*.5,z+.396,.072,top-base+1.49,.076,'td')
      m.wall(0x818583,x,(top+1.49+base)*.5,z-.266,.079,top-base+1.49)
      for(let j=0;j<=levels;j++){
        const y=base+j*dy
        if(i<count&&(i%4===0||i===count-1)){
          const d=j%2?1:-1,a=x+pitch*(1-d)*.5,b=a+pitch*d
          const p=(u,v)=>[u,v,z+.408]
          m.face(j%3?steel:iron,p(a-.052,y),p(a+.052,y),p(b+.052,y+dy),p(b-.052,y+dy))
        }
        if(j===levels)m.box(iron,x,y+1.44,z+.067,.057,.07,.69)
      }
    }else if(!(i%2))m.wall(steel,x,(top+base+1.12)*.5,z+.164,.128,top-base+1.12)
  }
  if(green){
    const x=.5*w-.97,h=top-base+2.75
    for(const s of sides)m.box(0x789243,x+s*.26,base+h*.5,z+.5,.089,h,.09,'td')
    if(m.near){
      for(let i=0;i<h/.76;i++){
        const y=base+i*.76,s=i%2?1:-1
        m.wall(0x839f54,x,y,z+.55,.53,.042)
        m.rod(0x688343,[x-.26*s,y,z+.547],[x+.26*s,y+.764,z+.547],.037,3)
      }
      const y=top*.34
      m.box(0x3c443b,x,y,z+.77,1.44,2.01,.66)
      m.box(0xd9c138,x,y-.89,z+.83,1.78,.28,.8)
      for(let i=-3;i<=3;i++)m.wall(0x879594,x+i*.201,y,z+1.105,.035,1.94)
    }
  }
}
export function hoarding(m,origin,w,z=1.78,word=false) {
  const n=Math.ceil(w/2.65),width=w/n,ref=ground(...origin)
  const level=x=>{
    const [u,,v]=m.here([x,0,z])
    return ground(origin[0]+u,origin[1]+v)-ref
  }
  for(let j=0;j<n;j++){
    const x=(j-(n-1)/2)*width,h=level(x)
    const dark=word&&Math.abs(j-n*.5)<3
    const col=dark?0x34404d:m.shade(0x8a8e8e,.075)
    m.box(col,x,h+.942,z,width,2.649,.136,'lrd')
    if(!m.near)continue
    m.box(iron,x-width*.5,h+1.016,z,.085,2.661,.15,'d')
    m.box(0x525659,x-width*.5,h+.035,z,.393,.225,.554)
    m.wall(steel,x,h+2.204,z+.088,width,.074)
    if(!dark){
      for(let k=0;k<11;k++)m.wall(tint(col,.901),x+width*(k-5)/11,h+1.104,z+.073,.048,2.117)
      if(j%5===1){
        m.wall(0xf0e1c8,x,h+1.55,z+.107,.51,.62)
        m.wall(0xac2e29,x,h+1.801,z+.125,.51,.112)
        for(let k=0;k<4;k++)m.wall(0x624a39,x,h+1.595-k*.066,z+.126,.375,.029)
      }
    }
  }
  if(word&&m.near){
    const h=level(0)
    sign(m,chalk,'KINGS CIRCLE',0,h+1.242,z+.124,.519,.12,0,1.23)
    sign(m,0xd4b180,'RESIDENCES',0,h+.736,z+.125,.244,.115,0,1.64)
  }
}
// Unfinished concrete slabs, red clay infill, partly installed aluminium frames.
// Local +z points from the slab toward the pavement.
export function raw(m,w,n,{bays=Math.round(w/3.09),open=[],bright=false,accent=false,scaff=true,hoist=true}={}){
  const pitch=w/bays,top=ridge(n)
  m.wall(0x343537,0,2.16,.028,w,8.23)
  for(let i=0;i<=bays;i+=2)m.box(0x918578,(i-bays/2)*pitch,2.16,.142,.47,8.22,.44,'btd')
  if(m.near){
    m.wall(0x272323,0,4.98,.047,w,1.37)
    m.wall(0x665e56,0,3.99,.072,w,.285)
  }
  for(let i=0;i<n;i++){
    const b=podium+story*i
    m.wall(m.shade(0x383339),0,b+story/2,.036,w,story)
    if(!m.near){
      m.wall(0xaa8c76,0,b+.405,.065,w,.88)
      continue
    }
    for(let j=0;j<bays;j++){
      const x=(j-(bays-1)/2)*pitch
      if(open.includes(j)){
        m.wall(0x252830,x,b+story*.55,.059,pitch,story*.91)
        m.box(0x90867c,x-pitch*.45,b+story*.5,.134,.274,story,.284,'btd')
        if(i%5===3)m.wall(0xc3ac82,x,b+.93,.274,pitch,.089)
        continue
      }
      const finished=bright||(i<=n-3&&m.random()<.91)
      const c=accent?panels[(3*j+5*i)%panels.length]:m.shade(infill[(m.random()*5)|0],.086)
      const jamb=(j%4===1?.38:j%4===2?.189:.25)*pitch
      const reveal=bright?.111:.169
      const mid=x+jamb*.5
      if(finished)m.reflect(()=>m.wall(pane(m,i,n),mid,b+1.587,.075,pitch-jamb-.139,2.637))
      m.box(c,x-pitch*.5+jamb*.5,b+1.595,.113,jamb,3.175,.193,'btd')
      m.wall(c,mid,b+.217,.185,pitch-jamb,.397)
      m.wall(c,mid,b+2.995,.186,pitch-jamb,.377)
      m.wall(0x635852,x-pitch*.5+jamb+.052,b+1.625,reveal,.118,2.835)
      if(finished){
        m.wall(coal,mid,b+1.62,.121,.076,2.45)
        m.wall(0x262b2e,mid,b+2.752,.123,pitch-jamb,.13)
        m.wall(0xac9a86,mid,b+.407,.217,pitch-jamb,.13)
      }
    }
  }
  if(!m.near)for(let i=0;i<bays;i++){
    const x=(i-(bays-1)*.5)*pitch
    const c=accent?panels[i%panels.length]:open.includes(i)?0x615f5b:0xb67855
    m.wall(c,x-pitch*.36,(top+podium)/2,.081,pitch*.265,top-podium)
  }
  for(let i=0;i<=n;i++){
    const y=podium+story*i
    if(m.near){
      m.box(m.shade(0xa79d90),0,y+.062,.154,w,i===n?.58:.306,.465,'b')
      m.wall(0x6c6158,0,y-.122,.394,w,.069)
    }else m.wall(0xafa193,0,y+.073,.318,w,.354)
  }
  if(scaff)scaffold(m,w-.492,top,1.022,-1.22,hoist)
}


// Deep cream fins and graphite spandrels at the Manjež end. A small number
// of openings on the finished face are still open loggias.
export function stoneGrid(m,w,n,bays,{endBalcony=true,groundFloor=podium}={}) {
  const top=ridge(n),dx=w/bays
  const pearl=0xd9cfbb,graphite=0x454447,black=0x222429,brass=0xa59380
  m.wall(0x343338,0,groundFloor*.5-1,.026,w,groundFloor+2)
  for(let j=0;j<=bays;j+=2){
    const x=(j-bays*.5)*dx
    m.box(0xa79884,x,groundFloor*.5-1,.189,.473,groundFloor+2,.517,'btd')
  }
  m.box(brass,0,groundFloor,.308,w,.281,.736,'b')
  for(let i=0;i<n;i++){
    const y=groundFloor+story*i
    const beam=i===3||i===7||i===n-1
    m.wall(black,0,y+story*.5,.028,w,story)
    if(!m.near){
      m.reflect(()=>m.wall(pane(m,i,n),0,y+1.54,.06,w,2.54))
      m.wall(beam?pearl:graphite,0,y+story-.33,.29,w,.736)
      continue
    }
    for(let j=0;j<bays;j++){
      const x=(j-(bays-1)*.5)*dx
      const balcony=(endBalcony&&j===0)||((j===bays-3||j===bays-2)&&i===5)||i>=n-2&&j%3===1
      const side=j%2?1:-1
      if(!balcony){
        m.reflect(()=>m.wall(pane(m,i,n),x+side*.17,y+1.48,.084,dx-.667,2.705))
        m.wall(black,x+side*.4,y+1.55,.13,.065,2.85)
        m.wall(black,x,y+.159,.131,dx,.133)
      }else{
        m.wall(0x453832,x,y+1.39,.069,dx,2.71)
        m.wall(0x2b2f34,x-.12,y+1.39,.093,dx-.66,2.67)
        m.box(0xa39580,x,y+.079,.401,dx,.236,.832,'b')
        if(i<n-1)m.box(0x756758,x,y+.963,.689,dx,.075,.073)
      }
      m.wall(m.shade(graphite,.054),x+dx*.5-.382,y+1.478,.207,.745,2.91)
      const wfin=j%2?.38:.58
      const c=i<4&&j%3===1?0x8f8275:pearl
      m.dressed(()=>{
        m.box(m.shade(c,.036),x-dx*.5+wfin*.5,y+story*.5,.376,wfin,story,.68,'btd')
        m.box(m.shade(beam?c:graphite),x,y+story-.254,.375,dx,beam?.601:.323,beam?.77:.29,'blr')
      },9)
      if(beam)m.wall(0x978d7f,x,y+story-.56,.753,dx,.056)
    }
  }
  if(!m.near)for(let j=0;j<bays;j++)
    m.wall(pearl,(j-bays/2)*dx+.27,(groundFloor+top)/2,.469,.56,top-groundFloor)
  m.dressed(()=>m.box(pearl,0,top-.275,.347,w,.86,.868,'b'),9)
}

