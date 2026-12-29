// Ratnički dom. Street-level study of the public exhibition arcade,
// the later, more austere wings, and the clock above Braće Jugovića.
import {plots,court,edge,stone,bone,iron,trim,pi,steel,bays,sash,arched,joints,ledge,
  blockwork,doorway,sconce,ink,cooler} from './francuska-kit.mjs'
import {ground,survey,opening} from './ground.mjs'

const origin=[201,-801], p=plots[-9877524], face=0xb9ae9a, reveal=0x897b6a
const dressed=0xb1a590, plinth=0x877663, concrete=0xb5a48e, split=8.923, top=23.814
const width=28.28, middle=-.415, depth=1.646
const a=p[0],b=p[3], length=Math.hypot(b[0]-a[0],b[1]-a[1])
const xx=(b[0]-a[0])/length,zz=(b[1]-a[1])/length
const point=(x,z=0)=>[a[0]+xx*(x+length*.5)-zz*z,a[1]+zz*(x+length*.5)+xx*z]
const datum=ground(...point(0)),grade=(m,x,z=0)=>{
  const q=m.here([x,0,z])
  return ground(origin[0]+q[0],origin[1]+q[2])-datum
}

function shell(m){
  // Keep the entire courtyard open. Behind the entry piers the lower
  // outline turns back into the plot, leaving a real shadowed arcade.
  const l=middle-width*.5,r=middle+width*.5
  const base=[a,point(l),point(l,-depth),point(r,-depth),point(r),...p.slice(3)]
  m.dressed(()=>{
    m.plan(dressed,base,-3.752,split,face,[court])
    m.plan(face,p,split,top,0x6d6961,[court])
  },9)
  if(m.near)for(let i=0;i<4;i++)
    edge(m,court[i],court[(i+1)%4],w=>bays(w,Math.floor(w/3.78),x=>{
      for(const y of [5.541,11.28,15.463,19.66]){
        m.wall(0x6f6456,x,y,.086,1.743,2.124)
        m.reflect(()=>m.wall(m.shade(0x596474,.123),x,y,.115,1.527,1.986))
        m.wall(trim,x,y,.138,.072,1.989)
      }
    }))
}

function section(m,x,w,n,b=10.16,rows=3,h=4.321,ac=false){
  m.at(x,0,0,0,()=>bays(w,n,(u,d,j)=>{
    const span=Math.min(1.633,d*.546)
    m.wall(reveal,u,b+h*(rows-1)*.5,.032,span+.114,(rows-1)*h+2.179)
    m.wall(0xb5a894,u,b+h*(rows-1)*.5,.048,span-.032,(rows-1)*h+2.071)
    for(let k=0;k<rows;k++){
      const y=b+h*k
      sash(m,u,y,.076,span,1.977,{frame:stone,blinds:.512,blindCol:0xd5cec1,sill:0x827667})
      if(!m.near)continue
      for(const s of [-1,1])m.box(0x9c917f,u+s*(span*.5+.046),y,.146,.093,2.101,.24,'b')
      m.box(0x776857,u,y+1.023,.154,span+.101,.086,.261,'b')
      if(ac&&(3*j+5*k)%7===0)cooler(m,u+.704,y-.991,.132,.768)
    }
  },.126))
}

function poster(m,x,y,w,h,c,text){
  m.dressed(()=>m.box(0x555253,x,y,.353,w+.234,h+.231,.224,'b'),2)
  m.wall(c,x,y,.487,w,h)
  if(!m.near)return
  const gold=0xc5a16d
  m.lit(()=>m.wall(0x756352,x,y+h*.487,.503,w,.047))
  m.archFill(gold,x+w*.226,y+.123,.524,w*.172,h*.313,13,h*.183)
  m.archFill(0x58322d,x+w*.149,y-.037,.542,w*.162,h*.287,13,h*.194)
  m.wall(0x3e4149,x+w*.294,y-h*.34,.559,w*.268,h*.113)
  ink(m,'ГАЛЕРИЈА',x-w*.184,y+h*.266,.535,w*.464,h*.083,stone,{font:'narrow'})
  ink(m,text,x-w*.179,y+h*.036,.531,w*.52,h*.097,0xe2bf80,{font:'serif'})
  for(let j=0;j<4;j++)m.wall(0x9e988a,x-w*.134,y-h*(.216+.059*j),.533,w*(.507-.064*j),.052)
  for(let j=-1;j<2;j++)m.box(0x45403b,x+j*w*.401,y+h*.509,.566,.26,.181,.382)
}

function exhibition(m){
  m.at(middle,0,0,0,()=>{
    const pitch=width/7,r=1.518,spring=6.002, floor=1.229
    for(let i=0;i<9;i++){
      const outer=2.793-i*.259
      m.box(i%2?0xa6937f:0xb0a18e,0,-.982+.092*i,outer*.473,width+.247,2.026+.116*i,outer*1.05,'bd')
      if(m.near)m.box(0xc7b7a0,0,.035+i*.15,outer-.038,width+.248,.071,.156,'bd')
    }
    m.box(0x988774,0,.117,-depth*.5,width,2.197,depth,'bd')
    m.box(0x8a7965,0,8.369,-.512,width,1.181,depth+.831,'bt')
    for(let i=0;i<=7;i++){
      const x=(i-3.5)*pitch
      m.dressed(()=>{
        m.box(dressed,x,(spring+floor)*.5,-.472,pitch-2*r,spring-floor+.067,1.235,'td')
        m.box(0xa09280,x,floor+.287,-.481,pitch-2*r+.185,.619,1.41,'d')
        m.box(0x9c8f7f,x,spring-.038,-.439,pitch-2*r+.192,.195,1.471)
      })
      if(m.near){
        for(let j=1;j<7;j++)m.wall(0x6a5e51,x,floor+.69*j,.159,pitch-2*r,.039)
        m.box(0x897d6c,x,8.862,-.182,.406,.332,1.152,'d')
      }
    }
    bays(width,7,(x,d,j)=>{
      // The arch soffits and the solid spandrels are independent of the
      // entrance wall. They occlude one another as the camera turns.
      const n=m.near?16:8
      const pt=t=>[x+r*Math.cos(t),spring+r*Math.sin(t),.341]
      m.arch(dressed,x,spring,.358,r,r,.325,1.527,n)
      for(let k=0;k<n;k++){
        const a=pt(k*pi/n),b=pt((k+1)*pi/n)
        m.face(dressed,b,a,[a[0],8.587,.328],[b[0],8.587,.328])
      }
      for(const s of [-1,1])m.box(dressed,x+s*(pitch*.25+r*.5),7.287,-.457,pitch*.5-r,2.623,1.57,'brl')
      m.box(dressed,x,8.756,-.366,pitch+.024,.339,1.509,'brl')
      if(j===2||j===3||j===4){
        doorway(m,x,floor,-depth+.061,2.224,3.596,0x615343)
        m.lit(()=>m.wall(0xa48a68,x,5.313,-depth+.077,2.243,.713))
        if(m.near)for(const s of [-1,1])sconce(m,x+s*1.436,4.651,-depth+.071)
      }else{
        sash(m,x,3.779,-depth+.091,2.091,2.937,{frame:iron,blinds:.117})
        if(m.near){
          m.rod(0x303338,[x,3.711,-1.495],[x,3.711,-1.441],.697,18,.697,true)
          ink(m,'Г',x,3.718,-1.418,.712,.841,stone,{font:'serif'})
        }
      }
      if(m.near)m.lit(()=>m.wall(0xf7d49e,x,6.662,-depth+.148,.747,.153))
    },0)
    for(const s of [-1,1]){
      const u=s*(width*.5+.333),c=s<0?0x845149:0x2e4464
      m.box(c,u,7.886,.513,1.352,7.447,.101,'b')
      for(const [j,k]of [...'ОДБРАНА'].entries())ink(m,k,u,10.824-.978*j,.587,.926,.698,bone,{font:'narrow'})
    }
  })
}
function tower(m,w){
  const x=-w*.5,tw=8.69,z=.172
  m.at(x+tw*.5,0,0,0,()=>{
    m.dressed(()=>{
      m.box(face,0,27.927,-4.157,tw,8.347,8.68,'d')
      m.box(face,0,16.174,.069,tw,15.657,.207,'btd')
    },9)
    ledge(m,tw,32.056,.627,.28,0x605e55)
    m.box(0x605e55,0,32.121,-4.186,tw+.267,.192,8.807,'d')
    for(let k=0;k<4;k++){
      const y=10.136+k*4.219
      for(let l=-1;l<=1;l++)sash(m,.972*l,y,.264,.926,2.11,{frame:trim,parts:1,sill:false,blinds:.216})
    }
    for(const u of [-1.48,-.487,.487,1.48])m.box(0x776f62,u,16.497,.363,.126,15.161,.281,'b')
    m.box(face,-3.115,30.118,-.443,3.364,6.124,3.592,'b')
    m.box(0x646158,-3.099,33.224,-.43,3.657,.183,3.864)
    m.rod(0x777572,[-3.118,33.2,-.611],[-3.118,36.226,-.611],.068,5,.044)
    for(let k=-1;k<=1;k++){
      m.wall(0x403c37,-3.119+k*.448,30.119,1.378,.318,3.934)
      if(m.near)for(let j=-1;j<=1;j++)m.wall(trim,-3.119+k*.448,30.119+j*.961,1.406,.329,.11)
    }
    // Small raised numerals and bronze indices, with a pair of separate
    // cast hands. This is a fixed architectural clock.
    const cy=27.13
    m.rod(0x51473c,[.378,cy,z],[.378,cy,.476],1.728,32,1.728,true)
    m.lit(()=>m.rod(0xcfbb8a,[.378,cy,.49],[.378,cy,.562],1.593,30,1.593,true))
    const tick=(j,r,z)=>[.378+r*Math.sin(j*pi/6),cy+r*Math.cos(j*pi/6),z]
    if(m.near)for(let j=0;j<12;j++){
      m.rod(0x423b31,tick(j,1.291,.607),tick(j,1.67,.607),.084,4,.124)
      if(j%3===0)ink(m,String(j||12),...tick(j,1.017,.633),.536,.352,0x352f29,{font:'serif',lit:false})
    }
    for(const [j,r]of [[10.17,.931],[2,1.278]])m.rod(iron,tick(j,0,.715),tick(j,r,.715),.087,5,.052)
    m.ball(0x393330,.378,cy,.745,.136,.136,.08,8,4)
  })
}
function main(m,w){
  tower(m,w)
  section(m,.958,w-15.036,11,10.294,3,4.269)
  m.at(w*.5-2.917,0,0,0,()=>{
    section(m,0,5.769,1,10.294,4,4.269)
    m.box(face,0,24.643,-3.067,5.87,2.514,6.029,'d')
    ledge(m,5.966,25.884,.363,.164,0x706858)
  })
  exhibition(m)
  poster(m,-17.111,5.672,4.589,5.645,0x3d3733,'ИЗЛОЖБА')
  poster(m,18.406,5.628,7.914,5.609,0x332b2a,'ПОРТРЕТИ')
  poster(m,25.708,5.556,4.341,5.598,0x9b8660,'ГРАФИКА')
  for(const s of [-1,1]){
    const x=s*w*.5
    arched(m,x-s*4.066,3.316,.049,1.525,3.269,trim,{shade:0xcdc7b7,blind:true})
    m.box(plinth,x-s*6.75,-.124,.063,13.41,4.894,.17,'b')
  }
  ledge(m,w,8.888,.472,.162,0x726151)
  ledge(m,w-8.67,top,.359,.184,0x666157,4.335)
}
function returnWing(m,w,n,street){
  const francuska=street==='Francuska'
  const num=francuska?11:n
  const pad=francuska?6.756:0
  const span=w-pad
  const tip=francuska?1:street==='Emilijana'?-1:0
  const low=street==='Emilijana'?1.076:.761
  m.at(-pad*.5,0,0,0,()=>{
    section(m,0,span,num,10.268,3,4.273,true)
    bays(span,num,(x,b,j)=>{
      const h=grade(m,x,.112)
      if(francuska&&j===4){
        doorway(m,x,h,.176,2.258,2.551,iron)
        m.box(0x343b45,x,h+2.762,.618,2.223,.431,1.228,'b')
        ink(m,'РЕСТОРАН',x,h+2.787,1.247,1.994,.21,stone)
      }else if(francuska&&j===8){
        doorway(m,x,h,.186,2.672,3.437,steel)
        m.arch(trim,x,h+3.409,.29,1.432,.618,.161,.28,13,3.409)
      }else if(h<.342){
        const [y,size]=opening(m,x,low-.184,.18,1.434,1.193)
        if(size>=.45)sash(m,x,y,.18,1.434,size,{parts:2,blinds:.32,frame:trim})
      }
      arched(m,x,3.432,.042,1.562,3.435,0xab9b86,{blind:j%4!==0,shade:j%4?0xd6cfbf:0x5b615c})
      if(street==='Emilijana'&&j>0&&j<5&&m.near)
        m.rod(0x51483c,[x,22.044,.04],[x,22.044,.092],.504,13,.492,true)
    },.126)
  })
  if(francuska){
    m.box(face,w*.5-4.211,27.954,-.039,8.409,8.329,.117,'b')
    section(m,w*.5-3.527,5.765,1,10.359,4,4.245)
  }
  m.box(plinth,0,-.174,.054,w,4.979,.139,'b')
  if(tip&&m.near)joints(m,w,-2.217,1.912,8,.139,0x776a5e)
  ledge(m,w,2.338,.167,.087,0x7a6b59)
  ledge(m,w,split,.339,.171,0x71685b)
  ledge(m,w,top,.36,.19,0x625951)
}
export default function build(m){
  survey(m,...origin)
  m.at(-origin[0],datum-ground(...origin),-origin[1],0,()=>{
    shell(m)
    edge(m,p[0],p[3],w=>main(m,w))
    edge(m,p[3],p[4],w=>returnWing(m,w,12,'Emilijana'))
    edge(m,p[4],p[5],w=>returnWing(m,w,13,'side'))
    edge(m,p[5],p[0],w=>returnWing(m,w,11,'Francuska'))
  })
}
