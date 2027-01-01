// The electrical engineering college, Vojvode Stepe 283: a pale concrete frame
// with blue ledges, and the glazed entrance under a long lettered canopy.
import {sign} from './lettering.mjs'
import {level,plot,walls,pose,facing,casement,unit,sloped,flight} from './voz-kit.mjs'
export const site=[1596,4627]
const WALL=0xd5d0c7,WHITE=0xf1f0ec,BLUE=0x2f74bd,LEDGE=0xbdb8ae
const at=p=>p.map(([x,z])=>[x-site[0],z-site[1]])
export default function viser(m){
  const bar=at([[1569.4,4626.5],[1581.5,4617.8],[1602.2,4646.7],[1590.1,4655.4]])
  const wing=at([[1565.7,4617.1],[1590.5,4599.5],[1601.8,4615.1],[1587.1,4625.5],[1581.5,4617.8],[1571.3,4625.1]])
  const {plan:school,low:sl}=plot(site,271226684)
  const F=level(m,site,-16,15)+1.1,FL=3.35,H=F+5*FL+1.1,low=Math.min(level(m,site,-26,0),level(m,site,6,-12))-1
  // One window bay: a white casement in a frame that stands proud of it.
  const face=(w,y0,n0,H,seed,g)=>{
    const n=Math.max(1,Math.round(w/2.35)),k=w/n
    for(let f=0;f<n0;f++){const y=y0+f*FL
      m.box(WALL,0,y+FL-.3,.16,w,.6,.34,'b')
      if(m.near)m.box(LEDGE,0,y+FL+.03,.2,w+.1,.07,.44,'b')
      if(y<g-.6)continue
      for(let j=0;j<n;j++){const x=-w/2+(j+.5)*k
        if(f===0&&(j*7+seed)%11>8){if(m.near)m.box(WHITE,x,y+1.2,.06,k-.3,2.4,.06,'b');continue}
        casement(m,x,y+1.62,.02,k-.62,1.95,{bar:.3,glass:0x46555f})
        if((j*5+f*3+seed)%7===2)unit(m,x+.2,y+.3,.1)
      }
    }
    for(let j=0;j<=n;j++)m.box(WALL,-w/2+j*k,(y0+H)/2,.14,.46,H-y0,.3,'bt')
  }
  m.plan(WALL,bar,low,H,0x8a8983)
  walls(m,bar,(w,i,nx,nz)=>{
    const g=level(m,site)
    m.box(WHITE,0,(g+F)/2-.3,.1,w,Math.max(.4,F-g+.6),.22,'b')
    if(w>20){face(w,F,5,H,i*3,g)}else{face(w,F,5,H,i*3+1,g)}
    m.box(BLUE,0,H+.05,.25,w+.5,.34,.6,'b')
    if(nx<-.5||nz>.5)for(const y of [F+2*FL-.05,F+3*FL-.05])m.box(BLUE,w>20?2.5:0,y,.34,w>20?w-5:w*.6,.16,.36,'b')
  })
  m.box(WALL,-4,H+1,2,6,2.2,5,'d')
  // The entrance wing falls away to the north.
  const n=[-.579,-.815],top=(x,z)=>F+9.1+.19*(-(x+14.7)*n[0]-(z+9.8)*n[1])
  // Its street side is cut back below the canopy for the steps and doors.
  const Y=F+3.1,back=[2.95,-2.07],hollow=[wing[0],[wing[0][0]+back[0],wing[0][1]+back[1]],[wing[5][0]+back[0],wing[5][1]+back[1]],wing[5]]
  m.plan(WALL,[hollow[1],...wing.slice(1,5),hollow[2]],low,Y+.1,0x8a8983);sloped(m,WALL,wing,Y,top,0x8a8983)
  walls(m,wing,(w,i,nx,nz)=>{
    if(w<6)return
    const g=level(m,site),door=nx<-.5&&nz>.3
    if(!door)m.box(WHITE,0,g+.3,.06,w,1.4,.14,'b')
    if(door||nx>.4&&w>12){const k=Math.round(w/3);for(let j=0;j<k;j++)casement(m,-w/2+(j+.5)*w/k,F+FL+1.75,.02,1.55,1.9,{bar:.3})}
    else for(let j=0,k=Math.round(w/4.4);j<k;j++)for(const y of [F+1.6,F+FL+1.6])casement(m,-w/2+(j+.5)*w/k,y,.02,1.5,1.7,{bar:.3})
  })
  // Canopy on leaning piers; the steps climb inside the building line so that
  // the narrow pavement of Vojvode Stepe stays clear.
  pose(m,site,1568.5,4621.1,facing(-.82,.574),()=>{
    const y=F+3.45,g=level(m,site,0,1.2)
    m.box(WHITE,-2,y,-.9,12.4,.72,5.2);m.box(0xe3e1da,0,F-.75,-2.6,9.7,1.5,2,'d')
    for(const x of [-7.4,-4.6,-1.8,1,3.8]){const o=level(m,site,x,.9);m.box(WHITE,x,(o+F+3.1)/2-.2,.8,.45,F+3.1-o+.4,.6,'td');if(m.near)m.box(WHITE,x,o+.35,.95,.45,1.1,.6,'td')}
    for(const s of [-1,1])m.box(0xe3e1da,s*4.75,F+1.2,-1.8,.25,4.6,3.6,'d')
    m.reflect(()=>m.wall(0x2d3b45,0,F+1.55,-3.48,9.2,3.1));m.lit(()=>m.wall(0xf2e5c4,0,F+2.75,-3.44,9,.28))
    if(m.near){for(let x=-4.5;x<=4.5;x+=1.5)m.box(0x54595c,x,F+1.55,-3.42,.09,3.1,.1,'bt');m.box(0x54595c,0,F+1.25,-3.42,9.2,.1,.1,'b');m.box(0x2a78c2,0,F+.9,-3.4,9,.09,.03,'b')}
    if(m.near)sign(m,0x2450a8,'ВИСОКА ШКОЛА ЕЛЕКТРОТЕХНИКЕ И РАЧУНАРСТВА',-2,y-.15,1.74,.3,.17,0,1.02)
    flight(m,0,-1.6,F,.2,g+.08,9.3,0x55534f,.5)
    for(const [x,c] of [[3.2,[0xb8332f,0x244a8c,0xeeeeea]],[5.4,[0x244a8c,0xb8332f,0xe9e9e6]]]){m.rod(0xc9cccc,[x,y+.3,1.5],[x+.4,y+2,2.3],.03,4);if(m.near)for(let k=0;k<3;k++)for(const o of [1,-1]){const q=[[x+.2+k*.18,y+.7,1.9],[x+.38+k*.18,y+.75,1.92],[x+.55+k*.1,y+1.9,2.3],[x+.42+k*.1,y+1.8,2.25]];m.face(c[k],...(o>0?q:q.slice().reverse()))}}
  })
  // The lower school block behind.
  m.plan(WALL,school,sl-.8,F+3*FL+.6,0x8a8983)
  walls(m,school,(w,i)=>{if(w<5)return;const g=level(m,site);face(w,F,3,F+3*FL+.4,i*5,g);m.box(BLUE,0,F+3*FL+.55,.25,w+.4,.28,.55,'b')})
}
