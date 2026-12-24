// Pijaca Skadarlija (Bajlonijeva pijaca) and the Sebilj. Sources are listed in bajloni.md.
import {readFileSync} from 'node:fs'
import {pi,tau,sin,cos} from './kit.mjs'
import {edge,word,ribbon} from './banovo-kit.mjs'
import {place,up} from './monument-kit.mjs'
import {shops,stands,front,parasol,gate,yard} from './pijaca-kit.mjs'

const P=place(580,-985),{at,level}=P
const plan=JSON.parse(readFileSync(new URL('pijace.json',import.meta.url),'utf8')).bajloni
const teal=0x2b7c72,yellow=0xd8c02f,leaf=0x4f9a3c,red=0x74202c,dark=0x35332f,bottle=0x1f5a45

function panda(m){
  // Department store behind the shops, with red letters along the roof edge.
  const ring=[[560.1,-984.7],[551.6,-1007.2],[582.2,-1018.6],[590.7,-996.1]],y=level(560,-985)
  m.plan(0xd6d4cb,ring.map(p=>at(...p)),y-4,y+7.7,0x9c9d98)
  for(let i=0;i<4;i++){
    // Every wall runs clockwise on the map, so its front looks outwards.
    const a=ring[(i+1)%4],b=ring[i]
    edge(m,at(...a),at(...b),w=>{
      m.box(0xb9b7ae,w/2,y+7.75,0,w+.4,.5,.4)
      ribbon(m,0x44545c,w/2,y+5.4,.04,w-2,1.5,Math.round(w/1.6),0xe5e3da)
      m.box(0xc2bfb4,w/2,y+3.7,.05,w,.28,.16,'b')
      if(i===0)m.lit(()=>word(m,0xd6202c,'PANDA ROBNA KUĆA',w/2,y+8.2,.3,1.25,.2,1.05))
      if(m.near)for(let k=0;k<4;k++)m.box(0xd8d9d6,w*(k+.6)/4.3,y+4.35,.25,.9,.6,.4,'b')
    })
  }
  if(m.near){
    const [x,z]=at(560.3,-998.6)
    m.at(x,y+7.9,z,-1.21,()=>{for(let k=-9;k<=9;k+=3)m.rod(0x5b5e5c,[k,0,.2],[k,1.7,.2],.04,4)})
  }
}
function dairy(m){
  // Mlečna hala: white walls below a green hipped roof.
  const a=[562.9,-959.5],b=[567.6,-947.2],c=[601.7,-960.4],y=Math.max(level(...a),level(...c),level(...b)),[x,z]=at(...a)
  const L=36.6,W=13.2
  m.at(x,0,z,Math.atan2(-13.2,34.1),()=>{
    m.box(0xe6e3d9,L/2,y+1.1,W/2,L,5.8,W,'td')
    const e=.9,h=y+3.95,r=y+6.7,p=[[-e,h,-e],[L+e,h,-e],[L+e,h,W+e],[-e,h,W+e]],q=[[W/2,r,W/2],[L-W/2,r,W/2]]
    const g=0x588066
    m.finish('sheet',()=>{
      up(m,g,p[0],p[1],q[1],q[0]);up(m,g,p[2],p[3],q[0],q[1])
      up(m,g,p[1],p[2],q[1],q[1]);up(m,g,p[3],p[0],q[0],q[0])
    })
    m.box(0xd4d1c6,L/2,h-.06,W/2,L+2*e,.12,W+2*e)
    if(m.near)for(const [f,t] of [[p[0],q[0]],[p[3],q[0]],[p[1],q[1]],[p[2],q[1]],q])m.rod(0x48695a,f,t,.09,5)
    const units=[{band:0xe9e6dc,name:'МЛЕЧНА ХАЛА',ink:0x2f6e45,frame:0xe4e2da},{band:0xe9e6dc,frame:0xe4e2da},{band:leaf,name:'САЛАТА',frame:0xe4e2da}]
    for(const [ox,oz,yaw,len,n] of [[L,0,pi,L,8],[0,W,0,L,8],[L,W,-pi/2,W,3]])
      m.at(ox,0,oz,yaw,()=>{for(let i=0;i<n;i++)m.at(i*len/n+.4,0,0,0,()=>front(m,len/n-.8,y,units[(i*2)%3]))})
  })
  shops(m,P,[...a,...b,.6],[{w:7,h:3.1,wall:0x9fc36a,band:leaf,name:'CITY FLORA',goods:'flowers',awning:0x79b04a},{w:6,h:3.1,wall:bottle,band:bottle,name:'DMV',awning:0x2b6a52}])
}
function sebilj(m){
  const [x,z]=at(506.5,-984.5),y=level(506.5,-984.5)
  const wood=0x40342b,light=0x5a4a3b,stone=0xc9c3b4,copper=0x6f9a80,k=1/cos(pi/8)
  const oct=(col,b,r,t,q)=>m.lathe(col,x,y,z,[[0,b],[r*k,b],[q*k,t],[0,t]],8,pi/8,false)
  oct(0xb5afa1,-.6,3.1,.16,3.1);oct(stone,.1,2.05,1.45,1.85);oct(wood,1.4,1.75,4.6,1.65);oct(light,1.42,1.84,1.62,1.84)
  oct(0x2d2620,4.5,1.7,4.95,3.35);oct(wood,4.92,3.4,5.2,3.4);oct(0x463c33,5.2,3.35,5.75,1.7)
  m.lathe(copper,x,y+5.7,z,[[1.65,0],[1.55,.45],[1.2,.95],[.65,1.3],[.12,1.45],[.1,1.95],[0,2.25]],m.near?16:8,pi/8,m.near)
  if(!m.near)return
  m.at(x,y,z,0,()=>{
    m.radial(8,1.72,0,i=>{
      // Pierced panels, a carved arch course and turned corner posts.
      m.wall(0x241e19,0,3,.02,1.05,2.3)
      for(let j=-3;j<=3;j++){m.rod(light,[j*.15-.1,1.95,.05],[j*.15+.1,3.5,.05],.022,3);m.rod(light,[j*.15+.1,1.95,.05],[j*.15-.1,3.5,.05],.022,3)}
      m.box(light,0,3.62,.06,1.2,.12,.1);m.box(light,0,1.85,.06,1.2,.14,.1);m.box(light,0,4.3,.05,1.3,.14,.1)
      for(const q of [-.34,0,.34])m.archFill(0x17130f,q,3.92,.06,.12,.17,6,.16)
      if(i%2===0){m.box(stone,0,.42,.62,1.05,.62,.6,'d');m.wall(0x6b6b62,0,.74,.63,.7,.1);m.rod(0xa08746,[0,1.12,.24],[0,1.08,.5],.035,6)}
      m.wall(0xaaa394,0,.85,.2,.95,.75)
    })
    m.radial(8,1.78,0,()=>{m.rod(light,[0,1.4,0],[0,4.6,0],.075,6);m.rod(wood,[0,3.7,.05],[0,4.62,1.35],.05,4)
      // Lanterns hang below the corners of the eaves.
      m.rod(0x2b2723,[0,4.55,1.5],[0,4.1,1.5],.015,3);m.lit(()=>m.drum(0xe9d9a4,0,3.93,1.5,.09,.26,6,.13));m.drum(wood,0,4.1,1.5,.16,.08,6,.02)},pi/8)
    m.radial(8,3.4,4.92,()=>{for(let j=0;j<14;j++)m.box(wood,-1.3+j*.2,-.13,0,.12,.26,.05);m.box(light,0,.02,0,2.75,.05,.08)})
  })
}
export default function build(m){
  m.grain=-.369
  panda(m);dairy(m);sebilj(m)
  yard(m,P,[[592,-997],[583,-1019.5],[612,-1050],[624.5,-1005]])
  yard(m,P,[[602.5,-961],[637,-974],[638.8,-923],[600.5,-911]])
  shops(m,P,plan.shops[0],[
    {w:3.4,wall:0xd7c44a,band:yellow,ink:0x2b2b22,name:'BAJLONKO',awning:yellow,roof:0x55534c},
    {w:6.8,h:3.6,wall:0xcfccc0,band:0xdfe2d4,ink:0x2f9b3e,name:'KAZABLANKA',goods:'flowers',awning:0x3d4a40,ribs:true,roof:0x4d4c46},
    {w:6.9,h:3.6,wall:0x3a3733,band:0x2e2c29,awning:0x37363a,stripe:0xb9b5aa,ribs:true,roof:0x4d4c46}])
  shops(m,P,plan.shops[1],[
    {w:5.4,h:3.3,wall:0xc8d0d2,band:0xdfe3e2,ink:0x2461a4,name:'KOSTAS GYROS',crown:0x46b0ac,awning:0xc9d2d4,ribs:true,roof:0xb9c2c5,goods:'crates'},
    {w:4.2,h:3.2,wall:0x3a6c92,band:0x2f6391,name:'KIOSK',crown:0x46b0ac,awning:0x4b86ad,stripe:0xdfe5e6,roof:0xb4bcbe},
    {w:9.4,h:3.25,wall:0x4a3a38,band:red,name:'CVEĆARA LEPTIR',ink:0xf2dcd8,goods:'flowers',awning:red,roof:0x6a6460}])
  shops(m,P,plan.shops[2],[
    {w:5.2,wall:teal,band:0x246b5f,name:'KIFLIZZA',awning:0x2d7a63,frame:yellow,goods:'crates',roof:0x4e5f56},
    {w:5.6,wall:teal,band:teal,name:'ŠPAJZ',awning:0x2d7a63,frame:yellow,goods:'flowers',roof:0x4e5f56},
    {w:5.2,wall:yellow,band:yellow,ink:0x24332c,name:'VOĆE',awning:0x2d7a63,goods:'crates',roof:0x4e5f56},
    {w:7.4,h:3.8,wall:0xe3e0d6,band:0xeeeae0,ink:0xb4202c,name:'MESARA SKOČIĆ',awning:0x9c2a30,stripe:0xe8e2d8,roof:0x6d3b35},
    {w:6,h:3.4,wall:0xd9d6cb,band:bottle,name:'SKADARLIJA',awning:0x2b6a52,roof:0xc9c4b2},
    {w:6,h:3.4,wall:dark,band:dark,name:'DUVAN',roof:0xc9c4b2},
    {w:5.4,h:3.2,wall:0xdadad3,band:0x2c5a93,name:'MENJAČNICA',roof:0x9da19d}])
  // White butchers' row along Đorđa Jovanovića, seen from the yard.
  shops(m,P,plan.shops[3],Array.from({length:9},(_,i)=>(
    {w:5.2,h:4.1,wall:0xe4e2da,band:i%3?0xe9e7df:0xd9e2d6,ink:0x3a6e47,name:i%3===1?'MESARA':undefined,awning:0x1f6a47,frame:0xdedcd4,roof:0x8e9490})))
  const green={roof:[0x2f7752,0x3a8159,0xc9d6c8,0x2f7752],trim:0x24573f,table:0x35433b,panel:0x67a45a}
  const pale={roof:[0xdadfd8,0x3a8159,0xcfd8cf,0xdadfd8],trim:0x24573f,table:0xdfe2da,panel:0x3f8a57}
  plan.stands.forEach((s,i)=>stands(m,P,s,i%2?pale:green))
  gate(m,P,[553.4,-966.7],[557.6,-968.2],['ГРАДСКЕ ПИЈАЦЕ','ПИЈАЦА СКАДАРЛИЈА'],3.3)
  for(const [x,z] of [[629,-1000],[606,-1004.5],[633,-934],[596.5,-944.5],[604,-986.5],[631,-960]])parasol(m,P,x,z)
  if(!m.near)return
  // Mesh fence beside the delivery lane.
  edge(m,at(557.6,-968.2),at(563.6,-970.4),w=>{
    const y=level(560,-969)
    for(let i=0;i<=3;i++)m.rod(0x2f3a34,[w*i/3,y-.3,0],[w*i/3,y+2,0],.045,5)
    for(let i=0;i<=16;i++)m.rod(0x3a4740,[w*i/16,y,0],[w*i/16,y+1.9,0],.013,3)
    for(const h of [.15,1,1.9])m.rod(0x3a4740,[0,y+h,0],[w,y+h,0],.025,4)
  })
}
