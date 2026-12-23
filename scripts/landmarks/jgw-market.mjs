// The two halls at the old Blok 70 site. The long U follows three
// parallel roof pitches and opens onto the service court at its back.
import {pi,cos,sin,tint} from './kit.mjs'
import {court} from './jgw-forecourt.mjs'
import {siteBuilder,graphite,steel,aluminium,word,line,panel,strip,trim,glazing,plant,ceiling} from './jgw-kit.mjs'

const blue=0x38678e,green=0x3a8569,red=0x983f37,grey=0x687986
const tarps=[0x45658d,0x284e7a,0x3e706a,0xb6b09e,0x518394,0x697e8b,0xb07049]
const cloth=[0x976469,0xcfac6e,0x395071,0xe2e1d3,0x698070,0x5c4c52]

function pediment(m,w,top,number){
  const b=7.02,l=w/2
  m.tri(0xe0d69a,[-l,b,.33],[l,b,.33],[0,top,.33])
  for(const side of [-1,1]){
    line(m,grey,[side*l,b],[0,top],.454,.437)
    if(m.near)line(m,0x36465a,[side*l,b+.208],[0,top+.208],.464,.07)
  }
  const r=(top-b)*.722
  m.archFill(green,0,b,.491,r,r,18)
  m.arch(blue,0,b,.53,r,r,.424,.126,16)
  if(number){
    const y=b+.533*r,scale=r*.448
    for(const [radius,z,col] of [[scale+.067,.611,graphite],[scale,.638,0xe3c269]]){
      for(let i=0;i<24;i++){
        const p=j=>[radius*cos(j*pi/12),y+radius*sin(j*pi/12),z]
        m.tri(col,[0,y,z],p(i),p(i+1))
      }
    }
    word(m,'70',0,y,.75,scale*1.54,scale*1.124,0xe35735,true,.218)
    if(m.near){
      m.wall(0xb3362c,0,6.446,.809,w*.718,.924)
      word(m,'BLOK 70',0,6.455,.857,w*.59,.595,0xffc95b,true,.159)
      for(const s of [-1,1])for(let j=0;j<4;j++){
        const x=s*(2.991+j*.65)
        m.wall(0xdcb05b,x,6.484,.865,.33,.056)
        m.wall(0xdcb05b,x+.035,6.313,.865,.069,.393)
        line(m,0xe2b866,[x-.18,6.264],[x+.13,6.568],.867,.051)
      }
    }
  }
}

function racks(m,x,z,seed){
  const h=1.446+seed%3*.113
  for(const d of [-.761,.761])m.box(steel,x+d,h*.5,z,.042,h,.05,'bd')
  m.box(aluminium,x,h,z,1.661,.052,.093,'b')
  for(let i=0;i<7;i++){
    const u=x+(i-3)*.193,b=h-.823-.125*((i+seed)%3)
    const c=cloth[(i*3+seed+Math.floor(i/2))%cloth.length]
    m.face(c,[u-.096,b,z+.14],[u+.093,b,z+.116],[u+.078,h-.084,z+.028],[u-.074,h-.084,z+.053])
    m.wall(tint(c,.63),u,b+.036,z+.15,.18,.051)
  }
}
function stall(m,w,i,entrance){
  const tarp=tarps[(i*3+Math.floor(i/4))%tarps.length]
  const shutter=i%7===2||i%11===1
  const x=w*.495
  m.wall(entrance?0x171d23:shutter?0x747673:0x28373e,0,1.633,.112,w-.105,3.362)
  const sign=[0x27547f,0x832b2b,0xb89a45,0x31716d][i%4]
  m.wall(i%3===0?green:0x455865,0,5.166,.11,w-.061,3.376)
  trim(m,0x805047,-x,3.51,.469,.254,7.034,.42)
  if(!m.near){
    if(!entrance)m.wall(tarp,0,2.69,.391,w-.17,.798)
    return
  }
  glazing(m,w-.59,5.115,2.562,.233,3,0x252d34,i%3===0?0x3f695a:0x42515a)
  if(i%3!==1){
    const text=['TEKSTIL','ROBA','MODA','OBUCA','TORBE','KOD 70','BLOK 70','AKCIJA'][i%8]
    const cw=w*(.47+.094*(i%5))
    m.wall(sign,-.061,4.838,.304,cw,.796)
    if(i%4)word(m,text,0,4.84,.328,cw-.21,.37,0xe5d2a4,i%7===0,.127)
  }
  if(shutter){
    for(let j=0;j<11;j++)m.wall(0x4c5153,0,.286*j+.103,.133,w-.244,.038)
  }else if(!entrance){
    glazing(m,w-.256,1.703,2.923,.196,3)
    if(i%3!==0)ceiling(m,w*.74,2.85,.31)
    if(i%2)racks(m,-x*.32,.72,i)
    else for(let j=0;j<4;j++){
      const h=.405+.113*((i+j)%4)
      m.box(tint(0xb39068,.91+.07*(j%3)),x-.49-j*.689,h/2,.723,.657,h,.62,'bd')
      m.wall(0x6d5744,x-.49-j*.689,.39*h,1.04,.24,.076)
    }
  }
  if(entrance)return
  const d=1.08+.094*(i%4),y=2.675-.123*(i%4)
  for(let j=0;j<6;j++){
    const a=-x+w*j/6,b=a+w/6
    const pt=u=>[u,y+.092*(u/x)**2,d]
    m.face(tint(tarp,.946+(j%2)*.04),pt(a),pt(b),[b,3.473,.345],[a,3.473,.345])
    m.face(tint(tarp,.79),[a,y-.12,d],[b,y-.12,d],pt(b),pt(a))
  }
  for(const u of [-x+.105,x-.111])line(m,steel,[u,y-.43],[u,y+.07],d,.041)
}

function stalls(m,w,seed,centre=false){
  const n=Math.max(2,Math.round(w/5.24)),unit=w/n
  for(let j=0;j<n;j++)m.at((j+.5)*unit-w/2,0,0,0,()=>stall(m,unit,j+seed,centre&&Math.abs(j+.5-n/2)<.89))
  trim(m,0x56687e,0,3.542,.461,w,.362,.455)
  trim(m,grey,0,6.92,.427,w,.307,.512)
  if(m.near){
    m.box(0x434951,0,3.451,.687,w,.166,1.344,'b')
    for(const y of [3.625,4.163,4.604])m.wall(0x888984,0,y,1.312,w,.069)
    for(let j=0;j<n;j++)if((j+seed)%5!==1){
      strip(m,(j+seed)%2?0xdcca98:0xb8d3d4,pitchOfBay(j,n,w),3.364,1.253,w/n*.494,.061)
    }
    const bays=n*2,pitch=w/bays
    for(let i=0;i<bays;i++){
      const u=pitch*i-w*.5
      m.wall(steel,u,4.07,1.339,.072,1.095)
      if(i%3===0)line(m,0x7b858b,[u,3.637],[u+pitch,4.569],1.341,.041)
    }
  }
}

const pitchOfBay=(j,n,w)=>w*((j+.5)/n-.5)

function hall(m,b){
  m.plan(0x4a5559,b.shape,-1,6.917,green)
  b.each((w,_,i)=>{
    if(i===0){
      // Old side entrances, corrugated eaves and long gallery facing
      // the avenue. Keep the largest enamel disc above the middle door.
      const pitch=w/11
      for(let j=0;j<11;j++){
        const centre=j===5
        m.at((j-5)*pitch,0,0,0,()=>{
          stalls(m,pitch,j*3,centre)
          if(j%2===1){
            const l=pitch*.506,h=centre?11.29:10.04
            pediment(m,pitch,h,centre||j===1||j===9)
            for(const s of [-1,1]){
              const p=[s*l,7.068,.4],b=[0,h+.08,.41]
              const u=[0,h+.08,-9.12],a=[s*l,7.068,-9.12]
              if(s===1)m.face(green,b,p,a,u)
              else m.face(green,p,b,u,a)
            }
          }
        })
      }
    }else{
      stalls(m,w,13*i)
      if(i===1||i===7)for(let j=-1;j<=1;j++){
        m.at(w*j/3,0,.196,0,()=>pediment(m,w/3,9.1,false))
      }
    }
  })
  // Barrel skylight bands are interrupted by the open rear service court.
  for(let i=0;i<3;i++)for(const [left,right] of i===0?[[0,178.18]]:[[0,69.58],[108.51,178.18]]){
    const z=9.29+i*18.57,pitch=9.284
    const run=right-left
    for(const s of [-1,1]){
      const a=[left,9.105,z],b=[right,9.105,z],c=[right,6.98,z+s*pitch],d=[left,6.98,z+s*pitch]
      const col=i===2&&left===0?0x756760:0x487269
      if(s>0)m.face(col,d,c,b,a)
      else m.face(col,a,b,c,d)
      if(m.near){
        m.reflect(()=>{
          const a=[left,9.14,z],b=[right,9.14,z],c=[right,8.841,z+s*1.326],d=[left,8.841,z+s*1.326]
          if(s>0)m.face(0x52696e,d,c,b,a)
          else m.face(0x52696e,a,b,c,d)
        })
        for(let u=left+1;u<right;u+=2.992)m.rod(0x899493,[u,9.171,z],[u,8.872,z+s*1.349],.041,4)
      }
    }
  }
}
function newHall(m,b){
  m.plan(0x40555b,b.shape,-1,11.51,0xbdc4c5)
  b.each((w,_,i)=>{
    const n=Math.round(w/3.08),pitch=w/n
    trim(m,0xd4d6cf,0,8.808,.133,w,5.379,.159)
    trim(m,red,0,6.128,.205,w,.16,.162)
    trim(m,aluminium,0,11.52,.178,w,.135,.231)
    for(let j=0;j<n;j++){
      const x=pitch*(j+.5-n*.5)
      panel(m,0x253640,x,10.035,.176,.85,.91)
      panel(m,0x33414d,x,7.524,.176,.85,.93)
      if(!m.near)continue
      m.wall(0x989896,x-pitch/2,8.896,.154,.042,5.145)
      if(j%7===0)plant(m,x,11.51,-1.504,1.04,.818,.73)
    }
    for(const h of [8.662,8.887])m.wall(0x636669,0,h,.176,w,.138)
    const g=Math.max(1,Math.round(w/6.21)),u=w/g
    for(let j=0;j<g;j++)m.at(u*(j+.5-g/2),0,0,0,()=>{
      glazing(m,u-.359,2.83,5.638,.08,4)
      trim(m,0x9a9d99,-u/2,2.98,.337,.352,6.03,.346)
      if(m.near){
        m.wall(0xb2b7b6,0,4.361,.162,u-.222,.047)
        if(j%3!==1)ceiling(m,u*.65,4.99,.24)
        trim(m,0x728081,0,3.29,1.64,u,.126,1.695)
        if((j+i)%5===0)racks(m,0,.879,j)
      }
    })
    if(i===0||i===2){
      trim(m,0x7f2725,0,7.924,.353,28,2.125,.215)
      word(m,'NOVI KINESKI TC',0,7.967,.39,25,1.215,0xf2dfb8)
    }
  })
}
export default function market(m){
  const build=siteBuilder(m,-5297,773)
  court(m,-5297,773,false)
  build(836485598,b=>hall(m,b))
  build(186712611,b=>newHall(m,b))
}
