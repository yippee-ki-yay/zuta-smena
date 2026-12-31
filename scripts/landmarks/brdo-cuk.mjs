// The ground of FK Čukarički on Banovo brdo. Local +z runs along the pitch to
// the south-east, +x points to the long open stand with the club's name.
import {pi,range,lerp} from './kit.mjs'
import {level,quad,pose,pitch,drape,guard,floodlight,shop} from './brdo-kit.mjs'
export const site=[-3043,4112],centre=[-3034.5,4147.3]
const SEAT=0xeeeeea,SEAT2=0xe2e3df,INK=0x23272b,AISLE=0xe7b62c,CONC=0xa8a59d,STEEL=0x3c4248,PANEL=0x5e666c
// Letters of seats, seven rows high.
const FONT={
  F:['11111','1....','1....','1111.','1....','1....','1....'],K:['1...1','1..1.','1.1..','11...','1.1..','1..1.','1...1'],
  C:['.1111','1....','1....','1....','1....','1....','.1111'],U:['1...1','1...1','1...1','1...1','1...1','1...1','.111.'],
  A:['.111.','1...1','1...1','11111','1...1','1...1','1...1'],R:['1111.','1...1','1...1','1111.','1.1..','1..1.','1...1'],
  I:['111','.1.','.1.','.1.','.1.','.1.','111'],'.':['.','.','.','.','.','.','1'],' ':['..','..','..','..','..','..','..']
}
export default function stadion(m){
  m.at(centre[0]-site[0],0,centre[1]-site[1],-.3758,()=>{
    const y=(x,z)=>level(m,site,x,z)
    pitch(m,site,68,103,{side:[76,111]})
    // East stand: eleven rows of white seats, the name in black, yellow stairs.
    const word='F.K. CUKARICKI',cell=1.16,rows=11,x0=39.6,deep=.82,rise=.47
    const cols=[...word].map(c=>FONT[c]),width=cols.reduce((s,g)=>s+g[0].length+1,-1),N=Math.floor(108/cell),lead=Math.floor((N-width)/2)
    const bits=Array.from({length:rows},()=>Array(N).fill(0));let k=lead
    for(const [i,g] of cols.entries()){
      g.forEach((r,j)=>[...r].forEach((b,q)=>{if(b==='1')bits[8-j][k+q]=1}))
      if('CUKARICKI'.length&&(i===5||i===11))for(const [a,b] of [[1,9.6],[2,10.4],[3,9.6]])bits[Math.floor(b)][k+a]=1
      k+=g[0].length+1
    }
    const aisle=c=>[6,26,46,66,86].some(a=>Math.abs(c-a)<1)
    // Read from the pitch, the word starts at the north end, at -z.
    const zc=c=>-54+c*cell,base=z=>y(x0-.8,z)
    const ramp=(col,xa,ya,xb,yb,z0,z1,out)=>quad(m,col,[xa,base(z0)+ya,z0],[xa,base(z1)+ya,z1],[xb,base(z1)+yb,z1],[xb,base(z0)+yb,z0],out)
    for(let r=0;r<rows;r++){
      const x=x0+r*deep,h=.9+r*rise
      for(let c=0;c<N;){
        const kind=c=>aisle(c)?2:bits[r][c];let e=c+1
        while(e<N&&kind(e)===kind(c)&&e-c<12)e++
        const K=kind(c),z0=zc(c),z1=zc(e),col=K===2?AISLE:K?INK:r%2?SEAT:SEAT2
        ramp(CONC,x,h-rise,x,h,z0,z1,[-1,0,0]);ramp(K===2?AISLE:CONC,x,h,x+deep,h,z0,z1,[0,1,0])
        if(K!==2){ramp(col,x+.34,h+.42,x+.8,h+.42,z0,z1,[0,1,0]);ramp(col,x+.62,h+.42,x+.78,h+.9,z0,z1,[-1,.3,0]);if(m.near)ramp(col,x+.8,h+.3,x+.8,h+.9,z0,z1,[1,0,0])}
        c=e
      }
    }
    for(let i=0;i<12;i++){
      const z0=lerp(-54,54,i/12),z1=lerp(-54,54,(i+1)/12),x=x0+rows*deep,h=.9+(rows-1)*rise
      ramp(0xb7b4ab,x,h,x+6,h,z0,z1,[0,1,0]);quad(m,CONC,[x+6,base(z0)+h,z0],[x+6,base(z1)+h,z1],[x+6,base(z1)-1.5,z1],[x+6,base(z0)-1.5,z0],[1,0,0])
      ramp(CONC,x0,-.8,x0,.9-rise,z0,z1,[-1,0,0])
      guard(m,0xb9bdbd,[x+5.8,base(z0)+h,z0],[x+5.8,base(z1)+h,z1],1.1,.6);guard(m,0xb9bdbd,[x0-.2,base(z0)+.4,z0],[x0-.2,base(z1)+.4,z1],.9,.8)
    }
    for(const s of [-1,1]){const z=s*54,o=base(z),x=x0+rows*deep,p=[[x0,o-1.2,z],[x+6,o-1.2,z],[x+6,o+5.6,z],[x,o+5.6,z],[x0,o+.45,z]];for(let i=1;i<4;i++)m.tri(CONC,...(s>0?[p[0],p[i],p[i+1]]:[p[0],p[i+1],p[i]]))}
    // Cabins at the top of the stand.
    for(const [z,w] of [[-38,7],[-14,4],[-2,3.4],[44,4]])m.at(x0+12.2,base(z)+5.6,z,pi/2,()=>{m.box(0xdfe1de,0,1.2,0,w,2.4,2.4,'d');m.box(0x596167,0,2.5,0,w+.4,.16,2.9);m.reflect(()=>m.wall(0x3f4c55,0,1.45,1.23,w*.7,.9))})
    // West stand under one bent roof, with glazed boxes behind a balcony.
    m.at(-43.5,0,0,-pi/2,()=>{
      const g=y(0,0)+.1,w=31
      // Seen from here the pitch is in front, at +z.
      for(let r=0;r<9;r++){
        const z=4.4-r*.86,h=1.3+r*.5
        m.box(CONC,0,g+h/2-.6,z-.43,w,h+1.2,.88,'dt');m.box(CONC,0,g+h,z-.43,w,.05,.88,'b')
        if(m.near)for(let x=-w/2+.5;x<w/2-.3;x+=.56){if(Math.abs(Math.abs(x)-5.2)<.62)continue;m.box(SEAT,x,g+h+.4,z-.4,.45,.07,.42);m.box(SEAT,x,g+h+.64,z-.62,.45,.44,.06,'d')}
        else m.box(SEAT,0,g+h+.5,z-.5,w-1,.45,.3,'d')
        for(const s of [-1,1])m.box(AISLE,s*5.2,g+h+.06,z-.43,1,.06,.84,'d')
      }
      m.box(PANEL,0,g+3.8,-8.4,w,9.6,9.6,'t');m.box(0x4b5359,0,g+6.4,-3.4,w,.5,1.4)
      m.box(0x8d959a,0,g+7.1,-2.75,w,1.1,.1);m.box(STEEL,0,g+8.7,-10,w,3.6,6.4,'d')
      ribbon2(m,0,g+7.9,-6.74,w-2.4,2,10)
      for(const s of [-1,1]){m.box(STEEL,s*(w/2+.2),g+5.2,-9,.4,12,8.4,'d');if(m.near)for(let q=0;q<3;q++)m.at(s*(w/2+.42),g+2+q*3,-9,s*-pi/2,()=>m.reflect(()=>m.wall(0x34424c,0,0,0,1.1,1.5)))}
      // The roof folds: up from the back wall, down again over the seats.
      const f=[[-13.6,g+10.9],[-5,g+13.4],[5.6,g+10.6]],W=w/2+.9,t=.75
      for(let i=1;i<3;i++){const [z0,h0]=f[i-1],[z1,h1]=f[i]
        quad(m,0x474e54,[-W,h0+t,z0],[W,h0+t,z0],[W,h1+t,z1],[-W,h1+t,z1],[0,1,0]);quad(m,0x2c3136,[-W,h0,z0],[W,h0,z0],[W,h1,z1],[-W,h1,z1],[0,-1,0])
        for(const s of [-1,1])quad(m,0x5b6369,[s*W,h0,z0],[s*W,h1,z1],[s*W,h1+t,z1],[s*W,h0+t,z0],[s,0,0])}
      m.box(0x5b6369,0,f[2][1]+t/2,f[2][0],2*W,t,.1);m.box(0x5b6369,0,f[0][1]+t/2,f[0][0],2*W,t,.1)
      if(m.near)for(let x=-w/2+2.5;x<w/2;x+=5.2)m.rod(0x23282c,[x,g+10.6,-6.8],[x,g+12.7,-5],.1,4)
      // The street side.
      m.at(0,0,-13.2,pi,()=>{shop(m,0,g+.1,.03,12,2.7);m.box(0x2a2f34,0,g+3.3,1,14,.25,2);for(let x=-12;x<=12;x+=4)m.reflect(()=>m.wall(0x34424c,x,g+5.6,.03,2.6,1.4));m.box(0xf0f0ec,0,g+8.4,.05,13,1.5,.08,'b');if(m.near)letters(m,'FK CUKARICKI',0,g+7.95,.12)})
    })
    // Dugouts with a bent plastic shell.
    for(const z of [-22,22])m.at(-36.8,0,z,-pi/2,()=>{
      const g=y(0,0)
      for(let i=0;i<5;i++){const a=i*pi/10,b=(i+1)*pi/10,p=t=>[-1.7*Math.cos(t)*.95+.3,g+.35+1.85*Math.sin(t)];const [z0,h0]=p(a),[z1,h1]=p(b);for(const o of [1,-1])quad(m,o>0?0xc9c9bd:0xb9b9ae,[-4.6,h0,z0],[4.6,h0,z0],[4.6,h1,z1],[-4.6,h1,z1],[0,o*.5,-o])}
      m.box(SEAT,0,g+.45,-.6,8.6,.14,.5);m.box(SEAT,0,g+.8,-.95,8.6,.5,.08)
      for(const s of [-1,1])m.box(0xe5e6e1,s*4.6,g+.6,-.4,.06,.9,1.6)
    })
    // The camera tower north of the west stand.
    m.at(-43,0,-27,0,()=>{const g=y(0,0);for(const a of [-1,1])for(const b of [-1,1])m.box(INK,a*1.3,g+3.4,b*1.3,.16,7,.16);for(const h of [3.2,6.9])m.box(INK,0,g+h,0,3.4,.14,3.4);guard(m,INK,[1.6,g+3.2,-1.6],[1.6,g+3.2,1.6],1,.5);m.rod(INK,[-1.4,g,3.8],[-1.4,g+3.2,1.6],.08,4);m.rod(INK,[-.5,g,3.8],[-.5,g+3.2,1.6],.08,4)})
    for(const s of [-1,1]){
      for(const [x,a] of [[-41.5,-.9],[40.5,.9]])m.at(x,0,s*58,0,()=>{const f=y(0,0)-.3;m.at(0,0,0,Math.atan2(x,-s*58),()=>floodlight(m,f))})
      // Boards and a net behind each goal.
      m.at(0,0,s*57,s>0?pi:0,()=>{for(let i=-5;i<=5;i++){const g=y(i*6.4,0);m.box([0x1f4f9b,0xe9e9e4,0x2b8a4b,0xd8b02d][(i+20)%4],i*6.4,g+.5,0,6,.95,.08,'d')}
        if(m.near)for(let i=-3;i<=3;i++){const g=y(i*4,-1.2);m.rod(0x4b5257,[i*4,g,-1.2],[i*4,g+5,-1.2],.05,4);if(i<3)for(let h=1;h<=5;h++)m.rod(0x5b6368,[i*4,g+h,-1.2],[i*4+4,y(i*4+4,-1.2)+h,-1.2],.012,3)}})
    }
  })
  // The training ground behind the north goal, with three rows of concrete.
  pose(m,site,-3075,4007,-.4776,()=>{
    m.at(0,0,0,pi/2,()=>{pitch(m,site,46,90,{side:[52,96],turf:[0x4b8140,0x53894a]})})
    for(let i=0;i<14;i++)m.at(-42+i*6.4,0,28.4,0,()=>{const g=level(m,site);for(let r=0;r<3;r++)m.box(CONC,0,g+.2+r*.2-.3,r*.8,6.3,.6+r*.4,.8,'d')})
  })
  pose(m,site,-3047,4071.5,-.3745,()=>drape(m,site,(i,j)=>i%2?0x4a8040:0x528848,10,5,(u,v)=>[69*(u-.5),33*(v-.5)],.07))
}
function ribbon2(m,x,y,z,w,h,n){
  m.reflect(()=>m.wall(0x34434d,x,y,z,w,h));if(m.near)for(let i=0;i<=n;i++)m.box(0xc7cbcb,x-w/2+w*i/n,y,z+.04,.09,h,.08,'bt')
  m.box(0xd8dad8,x,y+h/2,z+.06,w+.1,.12,.14);m.box(0xd8dad8,x,y-h/2,z+.06,w+.1,.12,.14)
}
import {sign} from './lettering.mjs'
const letters=(m,w,x,y,z)=>sign(m,0x23272b,w.replace('CU','ČU').replace('CKI','ČKI'),x,y,z,.95,.16)
