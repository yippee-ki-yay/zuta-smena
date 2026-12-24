// Stadion Partizana, Humska 1. Survey and photographs are listed in partizan.md.
import {pi,lerp} from './kit.mjs'
import {edge,word,ribbon,entrance} from './banovo-kit.mjs'
import {ground} from './ground.mjs'
import {rim as survey,inset} from './partizan-rim.mjs'

// The surveyed pitch runs 52.69 degrees from east towards south. Local +x
// points to the Autokomanda bend and local +z to the main stand and Topčider.
const X=-72.2,Z=2360.7,yaw=.91956
const c=Math.cos(yaw),s=Math.sin(yaw)
const height=(x,z)=>ground(X+x*c-z*s,Z+x*s+z*c)
const inner=survey.map((_,i)=>inset(survey,i,32))
const floor=Math.max(...inner.map(p=>height(...p)))+.06
const grade=(x,z)=>height(x,z)-floor
const T=135-floor,L=127.35-floor
const band=0xa58c80,concrete=0xa9a298,dark=0x2b2927,black=0x232428,white=0xe6e4db,steel=0x8d9290
const chalk=0xc2c4b8

// Resample the outline into equal structural bays.
function stations(n){
  const lengths=survey.map((p,i)=>Math.hypot(survey[(i+1)%survey.length][0]-p[0],survey[(i+1)%survey.length][1]-p[1]))
  const total=lengths.reduce((a,b)=>a+b)
  return Array.from({length:n},(_,k)=>{
    let d=total*k/n,i=0
    while(d>lengths[i])d-=lengths[i++]
    const a=survey[i],b=survey[(i+1)%survey.length],t=d/lengths[i]
    const p=[lerp(a[0],b[0],t),lerp(a[1],b[1],t)]
    // Average the wall normals across the survey points for a smooth bowl.
    const na=inset(survey,i,1),nb=inset(survey,(i+1)%survey.length,1)
    const x=lerp(na[0]-a[0],nb[0]-b[0],t),z=lerp(na[1]-a[1],nb[1]-b[1],t),l=Math.hypot(x,z)
    const at=(depth,h)=>[p[0]+x/l*depth,h,p[1]+z/l*depth]
    return {p,at,base:grade(...p)}
  })
}

function seating([x,z],row,j){
  if(z<-60&&Math.abs(x)<47)return 0xd3d2cc
  if(x>62)return row>.8?0x44474c:0x24262b
  if(x<-62)return j%6<3?0xc9c9c4:0x4c4e53
  return z>0?(j%8<4?0x6d7177:0x34373c):0x2c2e33
}

function bowl(m,n){
  const bays=stations(n),rows=m.near?15:3
  for(let j=0;j<n;j++){
    const p=bays[j],q=bays[(j+1)%n],mid=[(p.p[0]+q.p[0])/2,(p.p[1]+q.p[1])/2]
    const base=Math.min(p.base,q.base)-1.4
    const out=(col,d,b,e,t)=>m.face(col,p.at(d,b),q.at(d,b),q.at(e,t),p.at(e,t))
    const back=(col,d,b,t)=>m.face(col,q.at(d,b),p.at(d,b),p.at(d,t),q.at(d,t))
    const flat=(col,d,e,h)=>m.face(col,p.at(d,h),q.at(d,h),q.at(e,h),p.at(e,h))
    const under=(col,d,b,e,t)=>m.face(col,q.at(d,b),p.at(d,b),p.at(e,t),q.at(e,t))
    // Dark street wall, open gallery and the leaning concrete crown.
    out(mid[1]<-20?0xa79d91:black,.02,base,.02,L-.16)
    flat(concrete,-.28,5.1,L)
    out(concrete,-.28,L-.21,-.28,L)
    under(0x5d5852,-.28,L-.21,.1,L-.21)
    out(dark,5,L,5,T-2.76)
    under(0x4b443f,.6,T-2.34,5.02,T-2.76)
    out(m.near?m.shade(band,.045):band,.6,T-2.36,0,T-.1)
    out(0xc7beb2,-.07,T-.12,-.07,T+.09)
    flat(0xb4ada1,-.07,.4,T+.09)
    back(concrete,.4,T-.95,T+.09)
    flat(0x99948b,.4,4.05,T-.94)
    // Thirty rows are represented by fifteen double steps up close.
    for(let k=0;k<rows;k++){
      const u=k/rows,v=(k+1)/rows,d=t=>lerp(4,31,t),h=t=>lerp(T-.94,1.27,t)
      const col=seating(mid,u,j)
      flat(m.near?m.shade(col,.07):col,d(u),d(v),h(u))
      if(m.near)back(0x4b4c4e,d(v),h(v),h(u))
      else back(col,d(v),h(v),h(u))
    }
    back(0x55514d,31,-.2,1.27)
    if(!m.near)continue
    // Tapered raker on every bay with its bracket below the crown.
    const e=p.at(1.55,0),f=p.at(.3,0),a=Math.atan2(q.p[1]-p.p[1],q.p[0]-p.p[0])
    // The Humska side stands on a much taller wall with concrete pilasters.
    if(mid[1]<-20)m.at(p.p[0],0,p.p[1],a,()=>{
      m.box(0xb0a69a,0,(base+L)/2-.1,.1,.55,L-base-.2,.42,'td')
      m.box(0x7a7168,Math.hypot(q.p[0]-p.p[0],q.p[1]-p.p[1])/2,L-2.3,.05,4.4,.24,.12,'b')
    })
    m.at((e[0]+f[0])/2,0,(e[2]+f[2])/2,a,()=>{
      m.box(0x7d7267,0,(L+T-2.5)/2,0,.62,T-2.5-L,1.32,'td')
      m.box(0x7d7267,0,T-3.05,-.75,.62,.86,2.62,'t')
      m.box(0xbab4a8,0,L+.98,.68,.36,1.9,.03,'b')
    })
    // Pale railings close the public gallery between the rakers.
    for(let i=1;i<14;i++){
      const u=i/14,y=(g,h)=>{const r=p.at(g,h),t=q.at(g,h);return [lerp(r[0],t[0],u),h,lerp(r[2],t[2],u)]}
      m.rod(0xa7aaa4,y(.72,L+.05),y(.72,L+2.05),.027,3)
    }
    out(0xb5b7b0,.69,L+1.96,.69,L+2.07)
    out(steel,.05,T+.98,.05,T+1.05)
    if(j%2===0)m.rod(steel,p.at(.05,T+.08),p.at(.05,T+1.05),.032,3)
    if(j%4===0){
      // White stair edges and the black mouths of the gangways.
      const w=t=>{const r=p.at(lerp(4,31,t),lerp(T-.94,1.27,t)+.17),k=q.at(lerp(4,31,t),lerp(T-.94,1.27,t)+.17);return [r,[lerp(r[0],k[0],.17),r[1],lerp(r[2],k[2],.17)]]}
      const [r,t]=w(1),[u,v]=w(0)
      m.face(0xb8b6ad,r,t,v,u)
    }
    if(j%8===4){
      const g=(t,k)=>{const r=p.at(lerp(4,31,t),lerp(T-.94,1.27,t)+.26),o=q.at(lerp(4,31,t),lerp(T-.94,1.27,t)+.26);return [lerp(r[0],o[0],k),r[1],lerp(r[2],o[2],k)]}
      m.face(0x1a1a1c,g(.62,.14),g(.62,.78),g(.47,.78),g(.47,.14))
    }
  }
}

function lettering(m){
  if(!m.near)return
  // PARTIZAN is spelled across the seats opposite the main stand.
  const seat=([x,h])=>{const t=lerp(.83,.2,h/14);return [x,lerp(T-.94,1.27,t)+.23,lerp(-72.2,-45.2,t)]}
  m.lit(()=>word({face:(col,...p)=>m.face(col,...p.map(seat))},0x3c3e42,'PARTIZAN',0,0,0,14,.2,.83))
  // Supporters' lettering on the wall facing Dr Milutina Ivkovića.
  const write=(x,z,u,v,label,size,col=white)=>edge(m,[x,z],[u,v],w=>m.lit(()=>word(m,col,label,w/2,L-1.95,.12,size,.17,1.06)))
  write(92.8,56.3,100.7,47.8,'ГРОБАРИ',1.22,chalk)
  write(86.3,61.4,92.3,56.8,'ЈУГ',1.22,chalk)
}

function south(m){
  // Podium of the Autokomanda bend, with club boards and doors below.
  const line=[[112.3,29],[113.86,29.51],[116.89,21.43],[118.95,13.06],[120.05,4.5],[120.15,-4.11],[119.4,-11.87],
    [117.83,-19.52],[115.47,-26.95],[112.34,-34.1],[110.5,-33.3]]
  for(let i=1;i<line.length;i++)edge(m,line[i-1],line[i],w=>{
    const y=grade(...line[i])-1.1
    m.box(concrete,w/2,L-.02,-1.3,w+.12,.34,2.9)
    if(i===1||i===10)return m.box(black,w/2,(y+L)/2,-.6,w,L-y,.3,'td')
    if(!m.near)return m.lit(()=>m.wall(i%2?0x26282b:0xa8a79f,w/2,L+.78,.19,w,1.14))
    m.box(i%2?0x1f2124:0xdcdad2,w/2,L+.78,.08,w-.12,1.18,.14)
    m.lit(()=>word(m,i%2?chalk:0x2a2b2e,i%2?'ПАРТИЗАН':'STADION',w/2,L+.49,.17,.6,.17,1.12))
    m.box(0x77726a,.12,(y+L)/2,-.3,.46,L-y,.46,'td')
    m.wall(0x202124,w/2,(y+L)/2,-1.7,w,L-y)
    const g=grade(...line[i])
    if(i%3===0){for(let k=0;k<9;k++)m.wall(0x54575a,w/2,g+.2+k*.29,-1.62,w*.8,.21)}
    else entrance(m,w/2,g+.02,-1.62,Math.min(4.4,w*.62),Math.min(2.5,L-g-.5),0x8f928f)
    // Bare flagpoles lean outwards above every joint of the podium.
    m.rod(0xd3d5d1,[.15,L+.1,.1],[.15,L+13.4,3.7],.075,5,.035)
  })
  if(!m.near)return
  // Black drapes hang in the middle gallery bays.
  const p=[119.1,8.6],q=[119.1,-8.6]
  edge(m,p,q,w=>{
    m.box(0x17181b,w/2,(L+T-2.7)/2+.62,-.1,w,T-4-L,.08)
    m.lit(()=>word(m,chalk,'ПАРТИЗАН',w/2,L+2.25,.03,1.55,.16,1.12))
  })
}

function west(m){
  // Matching service podium on the Topčider bend, without the flagpoles.
  const line=[[-110.49,-32.33],[-116.07,-34.06],[-119.47,-26.04],[-121.9,-17.69],[-123.34,-9.1],[-123.77,-.42],
    [-123.22,7.98],[-121.71,16.27],[-119.26,24.32],[-115.92,32.03],[-111.32,30.27]]
  for(let i=1;i<line.length;i++)edge(m,line[i-1],line[i],w=>{
    const g=grade(...line[i]),y=Math.min(g,L)-1.1,top=Math.max(L,g+2.7)
    m.box(concrete,w/2,top,-1.5,w+.12,.31,3.3)
    m.box(0x3a3937,w/2,(y+top)/2,-.55,w,top-y,.4,'td')
    if(m.near)for(let k=0;k<w-.4;k+=.42)m.rod(0x9a9d98,[k+.2,top+.12,-.1],[k+.2,top+1.1,-.1],.022,3)
  })
}

function mainStand(m){
  // Glazed rear wall and the light steel roof over the press rows.
  const span=62
  edge(m,[-43,75.35],[43,75.35],w=>{
    ribbon(m,0x4d5a61,w/2,T+1.52,0,w,2.7,m.near?36:1,0xb7b8b0,.62)
    m.box(0xd8d7cf,w/2,T+2.98,-.1,w,.24,.7)
  })
  const n=m.near?24:4
  for(let i=0;i<n;i++){
    const a=lerp(-span,span,i/n),b=lerp(-span,span,(i+1)/n)
    // A curved vault over the VIP box breaks the straight middle of the roof.
    const h=x=>T+3.25+1.85*Math.max(0,1-(x/9)**2)
    const z=x=>x>43||x<-43?75.6-(Math.abs(x)-43)*.17:75.6
    const pt=(x,d,k)=>[x,h(x)+k+(d>4?.65:0),z(x)-d]
    m.face(0xdedfdc,pt(a,-.9,.13),pt(b,-.9,.13),pt(b,11,.13),pt(a,11,.13))
    m.face(0x888b8b,pt(b,-.9,-.13),pt(a,-.9,-.13),pt(a,11,-.13),pt(b,11,-.13))
    m.face(white,pt(a,-.9,-.13),pt(b,-.9,-.13),pt(b,-.9,.13),pt(a,-.9,.13))
    m.face(white,pt(b,11,-.13),pt(a,11,-.13),pt(a,11,.13),pt(b,11,.13))
    if(!m.near)continue
    m.rod(steel,pt(a,.4,-.1),[a,T-.2,z(a)-.4],.09,4)
    m.rod(steel,pt(a,.4,-.14),pt(a,10.6,-.14),.1,4)
    m.rod(steel,[a,T-.94,z(a)-3.9],pt(a,8.2,-.15),.075,4)
  }
  // The official entrance projects towards the bridge from Topčidersko brdo.
  const zf=89.3,zb=75.2,xc=-2.3,base=Math.min(grade(xc,zf),grade(xc,zb))-1.2,deck=129.95-floor
  m.box(0xc3b7a2,xc,deck-.28,(zf+zb)/2,16.9,.56,zf-zb,'')
  m.box(0xd1c7b4,xc,T+3.7,(zf+zb)/2,17.7,.42,zf-zb+1)
  m.box(0xb8ab97,xc,(deck+T+3.5)/2,(zf+zb)/2-.4,16.3,T+3.5-deck,zf-zb-1,'td')
  ribbon(m,0x445159,xc,(deck+T+3.4)/2+.2,zf-.84,15.7,T+2.7-deck,m.near?10:1,0x9d9f9b,.35)
  if(m.near){
    for(const x of [-9.4,-5.8,1.2,4.8])for(const z of [78.6,87.6])m.drum(0xb09f86,x,(base+deck)/2,z,.44,deck-base,9)
    m.lit(()=>word(m,0x33374d,'PARTIZAN',xc+2.1,T+4.35,zf+.38,1.9,.2,.98))
    m.lit(()=>word(m,0x33374d,'STADION',xc-6.8,T+4.35,zf+.38,.62,.17,1.08))
    for(let x=-9;x<=5;x+=1.4)m.rod(steel,[x,T+3.9,zf+.3],[x,T+6.2,zf+.3],.035,3)
  }
  // Footbridge from the slope. Columns stand clear of the service road below.
  const steps=m.near?8:2,end=115.6,zs=t=>lerp(zf-.2,end,t),hy=t=>lerp(deck,Math.max(deck,grade(-2.3,end)+.35),t)
  for(let i=0;i<steps;i++){
    const a=i/steps,b=(i+1)/steps
    for(const [col,h,flip]of [[0xaaa294,0,0],[0x76695a,-.62,1]]){
      const q=[[-5.3,hy(a)+h,zs(a)],[-5.3,hy(b)+h,zs(b)],[.7,hy(b)+h,zs(b)],[.7,hy(a)+h,zs(a)]]
      m.face(col,...(flip?q.reverse():q))
    }
    for(const sgn of [-1,1]){
      const x=-2.3+3*sgn,q=[[x,hy(a)-.62,zs(a)],[x,hy(b)-.62,zs(b)],[x,hy(b)+.12,zs(b)],[x,hy(a)+.12,zs(a)]]
      m.face(0xc9bda8,...(sgn>0?q.reverse():q))
      if(!m.near)continue
      m.rod(0xd8d9d4,[x,hy(a)+1.08,zs(a)],[x,hy(b)+1.08,zs(b)],.04,4)
      for(let k=0;k<8;k++){const t=lerp(a,b,k/8);m.rod(0xd0d2cd,[x,hy(t)+.1,zs(t)],[x,hy(t)+1.08,zs(t)],.02,3)}
    }
  }
}

function terrace(m){
  // Low roof along the opposite touchline.
  const n=m.near?16:3
  for(let i=0;i<n;i++){
    const a=lerp(-46,46,i/n),b=lerp(-46,46,(i+1)/n),z=-75.9
    const p=(x,d,h)=>[x,T+2.6+h+d*.05,z+d+Math.max(0,Math.abs(x)-42)*.1]
    m.face(0xdcdddb,p(a,4.6,.1),p(b,4.6,.1),p(b,-.7,.1),p(a,-.7,.1))
    m.face(0x8c8e8d,p(b,4.6,-.1),p(a,4.6,-.1),p(a,-.7,-.1),p(b,-.7,-.1))
    m.face(white,p(a,4.6,-.1),p(b,4.6,-.1),p(b,4.6,.1),p(a,4.6,.1))
    m.face(white,p(b,-.7,-.1),p(a,-.7,-.1),p(a,-.7,.1),p(b,-.7,.1))
    if(m.near)m.rod(steel,[a,T,z+.3],p(a,.3,-.1),.07,4)
  }
}

function pavilions(m){
  // Ticket rooms below the two bends beside Dr Milutina Ivkovića.
  for(const [p,q]of [[[65.9,76.15],[80.1,70.6]],[[-84.1,67.85],[-68.7,75.06]]])edge(m,p,q,w=>{
    const g=Math.min(grade(...p),grade(...q))-1.2,top=Math.max(L,Math.max(grade(...p),grade(...q))+2.9)
    m.box(0x5d5853,w/2,(g+top)/2,-1.9,w,top-g,3.8,'d')
    m.box(0xb1a99b,w/2,top+.12,-1.9,w+.7,.25,4.5)
    if(!m.near)return
    m.wall(0x35332f,w/2,top-.52,.04,w-.5,.42)
    for(let i=0;i<=18;i++)m.wall(0x928b7e,.3+(w-.6)*i/18,top-.52,.06,.13,.44)
    m.lit(()=>word(m,chalk,'ГРОБАРИ',w/2,top-2.2,.05,1.16,.18,1.12))
    for(let i=0;i<=24;i++)m.rod(0xb1b4af,[w*i/24,top+.24,-.1],[w*i/24,top+1.2,-.1],.022,3)
    m.box(0xb1b4af,w/2,top+1.2,-.1,w,.06,.06)
    // Open stair from the roof of the ticket room to the crown.
    m.face(0xa78d80,[1,top+.3,-3.2],[w-2,T-.4,-3.2],[w-2,T-.1,-3.2],[1,top+.7,-3.2])
  })
}

function screen(m){
  // Video screen above the Autokomanda bend, facing the pitch.
  m.at(110.4,0,-1,pi/2,()=>{
    m.box(0xc9cac6,0,T+4.1,0,13.4,7.3,2.5)
    m.box(0x1b1e24,0,T+4.1,1.32,13.6,7.5,.2)
    m.lit(()=>{
      m.wall(0x8f8d8b,0,T+4,1.44,12,5.7)
      if(m.near)word(m,0x23252a,'PARTIZAN',0,T+3.6,1.47,1.15,.16,1.1)
    })
    if(m.near)for(const x of [-5,0,5])m.rod(steel,[x,T-.9,-.6],[x,T+.6,-.6],.17,5)
  })
}

// Open asphalt between the stands and the service road.
const lane=[[26,2483],[23,2474],[-53,2475],[-69,2475],[-88,2471],[-101,2466],[-105,2464],[-114,2455],[-126,2440],[-200,2340]]
function forecourt(m){
  const near=(x,z)=>{
    const a=X+x*c-z*s,b=Z+x*s+z*c
    return Math.min(...lane.slice(1).map(([u,v],i)=>{const [p,q]=lane[i],dx=u-p,dz=v-q,t=Math.max(0,Math.min(1,((a-p)*dx+(b-q)*dz)/(dx*dx+dz*dz)));return Math.hypot(a-p-dx*t,b-q-dz*t)}))
  }
  const ring=stations(m.near?120:40)
  const reach=p=>{let d=0;while(d<15){const q=p.at(-d-1,0);if(near(q[0],q[2])<5)break;d++}return d}
  for(let j=0;j<ring.length;j++){
    const p=ring[j],q=ring[(j+1)%ring.length]
    if(p.p[0]<40||p.p[1]<-46)continue
    const a=reach(p),b=reach(q),n=m.near?5:2
    if(Math.min(a,b)<1)continue
    const g=(k,d)=>{const r=k.at(-d,0);r[1]=grade(r[0],r[2])+.075;return r}
    for(let i=0;i<n;i++)m.face(m.near?m.shade(0x8d8780,.05):0x8d8780,g(p,a*(i+1)/n),g(q,b*(i+1)/n),g(q,b*i/n),g(p,a*i/n))
  }
}

export const pylons=[[78,73.6],[78,-73.6],[-81,-73.6],[-81.5,73.2]]
function floodlights(m){
  const cream=0xc9c2ad,rust=0x9b6b4b
  for(const [x,z]of pylons){
    const g=grade(x,z)-.6,top=161-floor
    m.at(x,0,z,Math.atan2(x,-z),()=>{
      m.box(0x595a58,0,g+1.6,0,2,3.2,1.6,'d')
      if(!m.near){
        m.box(cream,0,(g+top)/2,0,.8,top-g,.6)
        m.box(0x8d9190,0,top-1.7,0,6.2,4.4,.7)
        return m.lit(()=>m.wall(0xdfe9ef,0,top-1.7,.4,5.9,4.1))
      }
      const w=y=>lerp(.88,.52,(y-g)/(top-g))
      for(const a of [-1,1])for(const b of [-1,1])m.rod(a*b>0?cream:0xb9ab92,[a*w(g),g+3,b*w(g)*.7],[a*w(top),top-3.6,b*w(top)*.7],.12,4)
      for(let y=g+4.2,i=0;y<top-4;y+=1.85,i++)for(const b of [-1,1]){
        const k=w(y)
        m.box(i%4===1?rust:cream,0,y,b*k*.7,k*2,.15,.1)
        if(i%2)m.rod(cream,[-k,y,b*k*.7],[k,y+1.85,b*k*.7],.05,3)
        m.box(cream,b*k,y,0,.1,.13,k*1.4)
      }
      for(let y=0;y<5;y++){
        const h=top-3.5+y*.98,width=5.5+.24*y
        m.box(0x8c8f8c,0,h-.38,-.18,width,.1,.72)
        for(let i=0;i<10;i++){
          m.box(0x595d60,(i-4.5)*width/10,h,.03,.47,.58,.38,'f')
          m.lit(()=>m.wall((i*7+y*3)%11?0xdde9ef:0xa5b2b8,(i-4.5)*width/10,h,.23,.44,.54))
        }
      }
      m.box(0xd8dad7,-.95,g+22,.1,.36,1.9,.3)
      m.box(0xd8dad7,.93,g+25,-.1,.36,1.9,.3)
    })
  }
}

function field(m){
  const oval=(depth,h)=>survey.map((_,i)=>inset(survey,i,depth))
  m.lit(()=>{
    m.plan(0x7a3a33,oval(31.2),-.4,.012)
    m.plan(0x70352f,oval(41.6),.01,.026)
  })
  const w=67.9,l=104.7,n=m.near?14:7
  m.lit(()=>{
    m.box(0x35552a,0,.034,0,l+5,.022,w+5,'fbrld')
    for(let j=0;j<n;j++)m.face(j%2?0x375a29:0x426c32,[lerp(-l/2,l/2,j/n),.066,w/2],[lerp(-l/2,l/2,(j+1)/n),.066,w/2],[lerp(-l/2,l/2,(j+1)/n),.066,-w/2],[lerp(-l/2,l/2,j/n),.066,-w/2])
  })
  const paint=(x,z,u,v)=>{
    const k=.07/Math.hypot(u-x,v-z),a=(v-z)*k,b=(x-u)*k
    m.lit(()=>m.face(0xb2b89f,[x-a,.1,z-b],[u-a,.1,v-b],[u+a,.1,v+b],[x+a,.1,z+b].map(Number)))
  }
  const line=(x,z,u,v)=>x<u||(x===u&&z>v)?paint(x,z,u,v):paint(u,v,x,z)
  const arc=(x,z,a,b)=>{for(let i=0;i<20;i++){const p=lerp(a,b,i/20),q=lerp(a,b,(i+1)/20);line(x+9.15*Math.cos(p),z+9.15*Math.sin(p),x+9.15*Math.cos(q),z+9.15*Math.sin(q))}}
  for(const e of [-1,1]){
    line(-l/2,e*w/2,l/2,e*w/2)
    line(e*l/2,-w/2,e*l/2,w/2)
    for(const [b,d]of [[40.32,16.5],[18.32,5.5]]){
      line(e*(l/2-d),-b/2,e*(l/2-d),b/2)
      for(const k of [-1,1])line(e*l/2,k*b/2,e*(l/2-d),k*b/2)
    }
    if(m.near)arc(e*(l/2-11),0,(e>0?pi:0)-.92,(e>0?pi:0)+.92)
    for(const k of [-1,1])m.box(white,e*l/2,1.29,k*3.66,.13,2.44,.13,'d')
    m.box(white,e*l/2,2.5,0,.13,.13,7.45)
    if(m.near)for(let i=-8;i<=8;i++)m.rod(0xc5c6c0,[e*l/2,2.46,i*.45],[e*(l/2+2),.1,i*.45],.016,3)
  }
  line(0,-w/2,0,w/2)
  if(!m.near)return
  arc(0,0,0,2*pi)
  // Lane edges on the running track.
  for(let i=1;i<6;i++){
    const loop=oval(31.6+i*1.65)
    loop.forEach((p,j)=>{
      const q=loop[(j+1)%loop.length],k=.045/Math.max(.01,Math.hypot(q[0]-p[0],q[1]-p[1])),a=(q[1]-p[1])*k,b=(p[0]-q[0])*k
      m.lit(()=>m.face(0xb58579,[p[0]-a,.04,p[1]-b],[q[0]-a,.04,q[1]-b],[q[0]+a,.04,q[1]+b],[p[0]+a,.04,p[1]+b]))
    })
  }
  // Team shelters face the main stand.
  for(const x of [-14,14]){
    m.box(0xdedfda,x,1.2,38.4,8,2.1,.1)
    m.box(0xdedfda,x,2.2,37.7,8,.1,1.5)
  }
}

export default function build(m){
  m.at(X+74,floor-ground(-74,2360),Z-2360,yaw,()=>{
    field(m)
    bowl(m,m.near?120:40)
    south(m)
    west(m)
    mainStand(m)
    terrace(m)
    pavilions(m)
    floodlights(m)
    lettering(m)
    screen(m)
    forecourt(m)
  })
}
