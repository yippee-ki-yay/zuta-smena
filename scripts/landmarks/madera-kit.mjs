// The Bulevar coordinates are stations along the kerb and distances across
// the boulevard. Keep the individual kinks of the cadastral frontages.
import {atan2,range,tint} from './kit.mjs'
import {sign} from './lettering.mjs'
import {site,basis,disc,baguette,sides,ivory,white,black} from './hram-kit.mjs'
export {disc,baguette,sides,ivory,white,black,sign}
export const iron=0x21282b,bronze=0x62503c,cream=0xe6dfd0,brass=0xe2b966,chrome=0xb5b3a9
export const axis=atan2(15.44,18.44),origin=[775.29,177.17]
export const world=basis(...origin,axis)
export const restaurant=[789.8,176.2],garden=[811,151]
export const pandora=world(-56,46),maxi=world(42,48),vulkan=world(-143,46)
export function street(m,anchor,fn){
  site(m,anchor).local(...origin,axis,fn)
}
export function edge(m,a,b,g,fn){
  const [u,v]=a,[x,z]=b,A=atan2(z-v,x-u)
  const w=Math.hypot(x-u,z-v)
  const at=basis((u+x)*.5,(v+z)*.5,A)
  m.at((u+x)*.5,0,(v+z)*.5,A,()=>fn(w,(p,q=0)=>g(...at(p,q))))
}
export function serif(m,c,word,x,y,z,s,k=.128,pitch=1.12){
  sign(m,c,word,x,y,z,s,k,0,pitch)
  for(let i=0;i<word.length;i++){
    const p=x+s*(i-(word.length-1)/2)*pitch
    const left='BDEHIKLMNPR'.includes(word[i])
    const right='HMN'.includes(word[i])
    const middle='TI'.includes(word[i])
    for(const d of [0,1]){
      if(left&&!(d===0&&'BLDE'.includes(word[i])))m.wall(c,p-s*.385,y+s*d,z,s*.345,s*.075)
      if(right)m.wall(c,p+s*.367,y+s*d,z,s*.352,s*.075)
      if(middle&&!d)m.wall(c,p,y+s*d,z,s*.381,s*.075)
    }
  }
}
// Closely spaced timber sections and the occasional shadow from a blind.
// Simplify the frames to four strokes on the courtyard elevation.
export function apartment(m,x,y,z,w,h,n=2,c=ivory,style=0,cheap=false,blind=false){
  const glass=m.shade([0x48515a,0x384553,0x514e48,0x454849,0x344145,0x464b50][Math.floor(m.random()*6)],.091)
  m.reflect(()=>m.wall(glass,x,y,z+.026,w,h))
  if(!m.near)return
  m.wall(0x39332c,x,y,z+.013,w+.167,h+.153)
  for(const s of sides){
    m.wall(c,x+s*(w*.5-.027),y,z+.061,.082,h+.022)
    m.wall(c,x,y+s*(h*.5-.029),z+.06,w,.083)
  }
  for(let i=1;i<n;i++)m.wall(c,x+w*(i/n-.5),y,z+.054,.077,h)
  if(cheap)return
  if(style)m.wall(c,x,y+h*(style===2?.264:.199),z+.058,w,.076)
  if(!blind&&m.random()<.299){
    const a=x+w*.41,b=y-h*.456
    m.face(0x9f998b,[a-w*.117,b,z+.041],[a,b,z+.041],[a,b+h*.91,z+.041],[a-w*.058,b+h*.91,z+.041])
  }
  if(blind){
    const drop=.21+m.random()*(h-.26),a=y+h*.5-drop
    const paint=m.shade(m.random()<.23?0x8b6954:0xc8bcb0,.126)
    m.wall(paint,x,a+drop*.5,z+.079,w-.079,drop)
    for(let p=a;p<a+drop-.07;p+=.151)m.wall(tint(paint,.78),x,p,z+.097,w-.069,.021)
  }
  m.box(tint(c,.825),x,y-h*.5-.029,z+.058,w+.154,.087,.224,'bdlr')
}
export function hotelLamp(m,x,y,z,s=.144){
  if(!m.near)return
  m.box(iron,x,y,z+.056,s*.945,s*2.146,.144,'b')
  m.lit(()=>m.box(0xffdb96,x,y,z+.145,s,s*1.041,.123,'btd'))
  for(const d of sides)m.box(bronze,x,y+d*s*.618,z+.149,s*1.251,s*.224,.174,'b')
}
export function lampRow(m,x,y,z,w,n){
  if(!m.near)return
  range(n,x-w*.5,x+w*.5,u=>{
    m.box(iron,u,y,z,.172,.086,.15,'t')
    m.lit(()=>m.box(0xffe0ac,u,y-.053,z,.114,.029,.094,'t'))
  })
}
export function glassPanel(m,x,b,t,z,w,col=0x28353c,frame=iron,transom=0,joints=1){
  const h=t-b,y=b+h*.5
  m.reflect(()=>m.wall(col,x,y,z,w,h))
  if(!m.near)return
  range(joints+1,x-w*.5,x+w*.5,u=>m.box(frame,u,y,z+.044,.072,h,.105,'bdt'))
  for(const r of [b+.038,t-.039,transom])if(r>0||r!==transom)m.box(frame,x,r,z+.046,w,.084,.103,'brl')
}
export function door(m,x,b,z,w,h,frame=iron,glass=0x252e31,paired=true,knob=brass){
  glassPanel(m,x,b,b+h,z,w,glass,frame,h>2.54?b+2.296:0,paired?2:1)
  if(!m.near)return
  const a=b+1.103
  m.box(0x82786a,x,b+.045,z+.084,w+.117,.086,.31,'bd')
  m.wall(tint(frame,1.152),x,b+.164,z+.061,w-.095,.15)
  for(const s of paired?sides:[-1]){
    const u=x+(paired?s*.14:w*.391)
    m.box(knob,u,a,z+.165,.045,.708,.047,'b')
    for(const d of sides)m.box(knob,u,a+d*.266,z+.088,.038,.03,.156,'btd')
    m.wall(tint(knob,1.275),u+.009,a,z+.199,.009,.686)
  }
}
export function menu(m,x,y,z,w,h,rows=13,c=0x232723,print=ivory,title='',art=false){
  if(!m.near)return
  m.box(c,x,y,z,w,h,.071,'b')
  const a=y+h*.41
  if(title)sign(m,print,title,x,a-h*.017,z+.063,Math.min(h*.091,w*.85/title.length),.153)
  for(let i=0;i<rows;i++){
    const v=a-h*.074-i*h*.774/rows
    const k=.24+m.random()*.322
    const p=i%6===0?tint(print,.893):tint(print,.686)
    m.wall(p,x+w*(k*.5-.407),v,z+.051,w*k,h*(i%6===0?.367:.178)/rows)
    m.wall(p,x+w*.319,v,z+.051,w*(.087+m.random()*.068),h*.234/rows)
    if(art&&i%3===0)m.wall(brass,x,v+h*.416/rows,z+.06,w*.864,h*.067/rows)
  }
  if(art)for(const s of sides)m.wall(brass,x+s*w*.469,y,z+.057,.022,h*.939)
}
export function ac(m,x,y,z,w=.802){
  if(!m.near)return
  const c=m.shade(0xdfdbd0,.074)
  m.box(c,x,y,z+.202,w,w*.676,.419,'b')
  m.box(0x81796b,x,y-w*.366,z+.199,w+.078,.041,.431,'bt')
  disc(m,0x4d5253,x-w*.125,y,z+.427,w*.26,9)
  for(let k=-2;k<=2;k++)m.wall(0xa59f93,x-w*.123,y+k*w*.086,z+.441,w*(.483-k*k*.028),.016)
  m.wall(0x2e6390,x+w*.323,y+.129,z+.427,w*.172,.055)
}
export function conduit(m,x,b,t,z,c=0x89877d){
  if(!m.near)return
  m.box(c,x,(b+t)/2,z,.117,t-b,.132,'btd')
  for(let v=b+.774;v<t;v+=3.05)m.wall(0x59564f,x,v,z+.08,.156,.081)
}
export function rail(m,x,y,z,w,c=iron,h=.927){
  m.box(c,x,y+h,z,w,.06,.054,'d')
  if(!m.near)return
  m.wall(c,x,y+.128,z,w,.05)
  range(Math.ceil(w/.157),x-w*.5,x+w*.5,u=>m.wall(c,u,y+h*.513,z,.033,h*.98))
}
