import {pi,rad,mix,tint} from './kit.mjs'
import {sides,edge,wallBase,panel,shop} from './slavija-ne-common.mjs'
import {sign} from './lettering.mjs'

const origin=[481,622]
const frame=0x343b40,aluminium=0x9b9e9d,fascia=0xddd9cf,stone=0x998d7c,oak=0x895c3f
const a=[-44.63,18.06],b=[39.81,18.08],c=[11.03,-41.53],d=[-2.46,-34.65]
const e=[14.18,.35],f=[-52.85,0],g=[-44.28,10.78]
const level=7.83,top=27.106,roof=30.846
const footprint=[a,b,c,d,e,f,g]
// Letter strokes for the roof and porte-cochère, in metres per capital height.
function lettering(m,x,y,z,h,lit=false){
  const c=lit?0xfff0db:0x4d5257
  const stroke=(x0,y0,w,l)=>m.wall(c,x+x0*h,y+y0*h,z,w*h,l*h)
  function letters(){
    for(const dx of [-1.95,-1.351]){
      stroke(dx,.5,.135,1)
      for(const dy of [.026,.973])stroke(dx,dy,.321,.056)
    }
    stroke(-1.645,.514,.67,.074)
    for(const [dx,h] of [[-.956,.72],[-.573,1.028],[1.31,.723],[1.822,.542]]){
      stroke(dx,h*.5,.131,h)
      stroke(dx,.023,.283,.047)
      stroke(dx-.037,h-.021,.185,.043)
    }
    stroke(-.956,.911,.118,.122)
    stroke(-.119,.473,.124,.855)
    stroke(-.093,.665,.455,.061)
    stroke(-.027,.051,.251,.077)
    m.arch(c,x+.594*h,y+.363*h,z,h*.211,h*.302,h*.095,0,17,0,0,2*pi)
    m.arch(c,x+1.571*h,y+.516*h,z,h*.19,h*.151,h*.119,0,13)
  }
  if(lit)m.lit(letters);else letters()
}
function windows(m,w,facing,corner){
  const panels=Math.round(w/3.676),dx=w/panels
  panel(m,w,level,top,panels*3,6,{blinds:true,trim:frame,col:0x94adba,z:.049,sill:.169})
  // Two-storey punched bays break the white grid on both streets.
  const fields=facing?[[1,3,1,2],[6,9,3,4],[11,13,0,1],[14,15,1,4],[17,19,4,5]]:[[2,4,3,4],[6,7,1,2],[10,11,1,4],[14,16,3,4]]
  const mirrored=(i,j)=>corner==='right'?i>=panels-2:corner==='left'?i<=1:false
  const shadow=(i,j)=>mirrored(i,j)||fields.some(([l,r,b,t])=>i>=l&&i<=r&&j>=b&&j<=t)
  m.box(frame,0,level-.071,.149,w,.398,.497,'b')
  for(let i=0;i<panels;i++){
    const x=(i-(panels-1)*.5)*dx
    const outer=mirrored(i,1)
    const jamb=facing&&i%4===0?.437:.275
    if(!outer){
      m.box(m.shade(aluminium),x-dx*.5+.103,(top+level)*.5,.237,jamb,top-level,.453,'btd')
      if(m.near){
        m.wall(fascia,x-dx*.5+.147,(top+level)*.5,.468,.128,top-level)
        m.wall(0x646968,x+dx*.5-.119,(top+level)*.5,.301,.106,top-level)
      }
    }
    for(let j=0;j<6;j++){
      const y=level+(top-level)*(j+1)/6
      if(!m.near){
        if(outer)continue
        m.wall(0xccc8c1,x,y,.473,dx,.214)
        continue
      }
      if(!outer){
        if(!shadow(i,j)){
          m.box(m.shade(fascia),x,y-.088,.229,dx,.258,.411,'blr')
          m.wall(0x707171,x,y-.244,.431,dx,.069)
          m.wall(0x6c7074,x-dx*.25,y-1.677,.182,.209,2.881)
          if(j%3===1&&i%4===2)m.wall(fascia,x+dx*.303,y-1.66,.202,.688,2.859)
        }else{
          m.wall(frame,x,y-.105,.209,dx,.215)
          m.wall(0x7e8b91,x-.638,y-1.699,.215,.14,2.981)
        }
      }
    }
  }
  m.box(0xd0d0c8,0,top+.093,.153,w,.348,.637,'b')
  m.box(frame,0,top+.312,.153,w,.14,.661,'b')
  // Reflected horizon, slim roof bar rail and the retractable sunshades.
  panel(m,w,top+.39,roof-.1,panels*2,1,{col:0x73858c,trim:frame,z:-1.25})
  if(m.near){
    for(let i=0;i<panels;i++){
      const x=(i-(panels-1)*.5)*dx
      m.box(0x686f70,x-dx*.5,top+.763,.257,.055,.955,.065,'td')
      if(facing&&i>2&&i<panels-3){
        const d=i%6===2?1.167:i%7===1?.48:1.996
        const l=x-dx*.483,r=x+dx*.483,t=roof-.212,b=t-d
        m.face(0xd4ccb4,[l,b,.57],[r,b,.57],[r,t,-.109],[l,t,-.109])
        m.box(0x6d685d,x,b,.555,dx*.966,.061,.078)
      }
      if(i%3===0)m.box(0xb2b1a8,x,(roof+top)*.5,-.624,.266,roof-top,.273,'td')
      if(i%4===2){
        m.box(0x363739,x,top+.582,-.33,1.715,.42,.594)
        for(let k=-1;k<=1;k++)m.ball(m.shade(0x44582c,.173),x+k*.541,top+.96,-.33,.372,.499,.328,6,4)
      }
    }
    m.box(0x616567,0,top+1.182,.286,w,.052,.067)
    m.lit(()=>m.wall(0xee8065,0,roof-.087,.811,w,.058))
  }
  m.box(fascia,0,roof+.15,.079,w,.347,1.586,'b')
  m.box(0x8b8d8a,0,roof+.352,.089,w,.105,1.626,'bd')
  if(!facing)return
  const x=w*.5-7.123
  if(m.near)for(const d of [-3,-.94,1.15,2.932]){
    m.box(0x4a5253,x+d,roof+1.531,.137,.083,2.432,.094,'td')
    m.rod(0x647073,[x+d,roof+.434,-.844],[x+d,roof+2.369,.144],.037,4)
  }
  lettering(m,x,roof+.756,.415,1.896)
}
function publicFace(m,w){
  windows(m,w,true,'right')
  const ground=x=>wallBase(m,origin,x,.084)
  const l=-w*.5,r=w*.5-9.26,md=(l+r)*.5
  m.at(md,0,-.52,0,()=>{
    panel(m,r-l,-1.58,level-.31,Math.round((r-l)/1.51),2,{z:0,col:0x596e75,trim:0x212b2e,seam:true})
    if(!m.near)return
    for(let i=0;i<10;i++){
      const x=(i-4.5)*7.39
      m.box(0x4e5557,x,2.81,.21,.264,9.549,.556,'bd')
      m.lit(()=>m.wall(0xf8d49f,x,level-.618,.552,3.214,.044))
    }
    m.wall(0x1f3536,0,3.348,.315,r-l,.331)
  })
  if(m.near){
    m.at(-27.119,0,-.41,0,()=>shop(m,14.783,ground(-27.119),3.16,'DM',{font:0x344881,shade:0x475362,band:0xdddacf,letters:.651,lit:false}))
    m.wall(0xcf2533,-27.11,2.323,.126,2.082,.094)
    m.wall(0xf0ac24,-27.17,2.239,.129,2.442,.073)
    m.at(-6.818,0,-.411,0,()=>shop(m,16.241,ground(-6.81),3.18,'DVA KRALJA',{band:0x2f332e,shade:0x3a3b37,font:0xebdbab,letters:.489}))
    for(let j=0;j<6;j++){
      const x=-14.48+j*3.156,y=ground(x)
      m.box(0x564638,x,y+.267,.815,2.382,.554,.517,'d')
      for(let p=0;p<4;p++)m.ball(m.shade(0x3a552d,.152),x+(p-1.5)*.586,y+.682,.823,.405,.478,.316,7,4)
    }
    const y=ground(21.83)
    m.box(frame,21.669,3.603,.667,12.247,.284,2.487)
    m.lit(()=>m.wall(0xffe6b6,21.669,3.515,1.938,11.791,.037))
    for(const s of sides){
      const x=21.634+s*1.875
      m.reflect(()=>m.drum(0x3c5057,x,(y+3.16)*.5,-.225,1.478,3.16-y,19))
      m.drum(0x9a8d74,x,3.252,-.225,1.509,.184,19)
      m.at(x,0,-.225,0,()=>m.radial(15,1.479,(y+3.16)*.5,()=>m.box(0x636663,0,0,0,.051,3.16-y,.055,'td')))
      m.box(fascia,21.67+s*5.24,(y+3.47)*.5,.821,.161,3.47-y,.167)
    }
    lettering(m,24.693,4.029,.171,1.357,true)
  }
}

function ramp(m,w){
  windows(m,w,false,'left')
  const l=-w*.5+8.79,t=w*.5
  m.at((l+t)*.5,0,-1.11,0,()=>{
    const gap=t-l
    m.dressed(()=>m.box(0xae9c85,0,1.18,-.124,gap,6.81,.408,'bd'),9)
    panel(m,gap,4.334,level-.22,Math.round(gap/1.517),1,{seam:true,z:.178,col:0x536678})
    m.box(0x5b6262,0,4.385,.247,gap,.213,.239,'b')
    if(!m.near)return
    for(let j=0;j<7;j++){
      const x=-.437*gap+j*gap/7
      m.box(0x6d716d,x,5.908,.352,.238,3.126,.226,'b')
      m.lit(()=>m.wall(0xefd098,x,4.191,.329,1.796,.06))
    }
    const x=gap*.5-6.8,y=wallBase(m,origin,x,0)
    m.box(0x484849,x,y+1.939,.373,8.714,4.26,.316,'b')
    m.wall(0x1f2426,x,y+1.69,.552,8.383,3.719)
    m.wall(0x243d77,x,y+3.784,.558,8.607,.58)
    sign(m,0xf5f2ea,'P   HILTON',x,y+3.59,.607,.386,.156)
    m.box(0x787974,x+3.776,y+3.263,.528,.097,3.483,.724)
    m.box(0x345585,x+3.776,y+4.724,.886,1.16,1.239,.172)
    sign(m,0xf6f5e9,'P',x+3.78,y+4.372,.989,.687,.205)
    m.box(0xcfb998,x,y+.883,.63,8.285,.119,.12)
    for(let k=-3;k<=3;k++)m.wall(0xa12e23,x+k*1.023,y+.883,.709,.48,.123)
    for(let j=0;j<6;j++){
      const x=-gap*.5+4.939+j*6.412,y=wallBase(m,origin,x,0)
      m.box(0x5a5953,x,y+1.436,.174,3.918,1.521,.123)
      for(let k=0;k<9;k++)m.wall(0x77756c,x,y+.762+k*.16,.256,3.916,.061)
    }
  })
}
function apex(m) {
  // A broad bifurcated column carries the cantilever over the glass lobby.
  const x=34.28,z=14.614
  m.dressed(()=>{
    m.box(stone,x,.531,z,1.081,3.172,1.214)
    for(const end of [[30.395,7.681,16.77],[37.107,7.681,13.864],[36.947,7.681,17.101]]){
      m.rod(0xaea08b,[x,1.144,z],end,.667,5,.592,true)
    }
  },9)
  const p=[30.538,18.075],q=[35.804,9.811]
  edge(m,p,q,w=>m.at(0,0,-.628,0,()=>{
    panel(m,w,-1.803,7.638,6,2,{col:0x40545f,seam:true})
    m.box(0x334348,0,3.081,.189,w,.231,.218,'b')
    m.lit(()=>m.wall(0xf4cc8e,0,7.437,.222,w-.19,.074))
  }))
  m.tri(0xb2a38b,[b[0],level-.239,b[1]],[p[0],level-.239,p[1]],[q[0],level-.239,q[1]])
  if(!m.near)return
  for(const [u,v] of [[30.999,16.973],[33.69,16.931],[35.927,15.711],[34.23,13.843]])
    m.lit(()=>m.drum(0xfce9b3,u,level-.25,v,.138,.046,9))
}
export default function hilton(m) {
  m.at(0,0,0,68.1*rad,()=>{
    m.plan(0x2f373b,[[-43.9,17.26],[29.64,17.24],[34.975,9.246],[10.44,-40.58],[-1.61,-34.35],[15.17,.893],[-51.531,.897],[-43.52,10.71]],-3.17,level-.212)
    m.plan(0x31383e,footprint,level-.206,top,0x85827b)
    m.plan(0x999b9a,footprint,roof-.052,roof+.367,0xb6b3a9)
    // Street-facing wings and the open terrace above the glass corner.
    edge(m,a,b,w=>publicFace(m,w))
    edge(m,b,c,w=>ramp(m,w))
    apex(m)
    for(const [p,q] of [[c,d],[d,e],[e,f],[f,g],[g,a]]){
      edge(m,p,q,w=>{
        m.dressed(()=>m.wall(stone,0,2.628,.031,w,10.33))
        panel(m,w,level,top,Math.round(w/1.655),6,{col:0x7b8891,blinds:true})
        m.wall(0xbfb9ac,0,(roof+top)*.5,-.323,w,roof-top)
        for(let j=0;j<7;j++)m.wall(fascia,0,level+j*(top-level)/6,.236,w,.291)
        for(let i=0;i<Math.ceil(w/3.676);i++)m.box(fascia,-w*.5+i*3.676,(level+top)*.5,.236,.322,top-level,.441,'btd')
      })
    }
    m.box(0x737774,-16.343,roof+1.34,9.159,38.259,2.263,7.285)
    m.box(0x93968e,-16.343,roof+2.614,9.159,38.558,.297,7.566)
    if(m.near)for(let i=0;i<8;i++){
      const x=-31.732+i*4.296
      m.box(0xaeaaa1,x,roof+3.183,9.281,2.51,.811,2.733)
      m.drum(0x424544,x,roof+3.683,9.281,1.055,.13,12)
    }
  })
}

