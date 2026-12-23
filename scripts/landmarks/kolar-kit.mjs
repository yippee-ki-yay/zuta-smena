// Building-local façades face +z. Ranges [i, j] follow the clockwise lot.
// Floors are level, while individual shops follow the same grade as the taxi.
import {plots} from './kolar-plots.mjs'
import {ground} from './ground.mjs'
import {range,tint,pi} from './kit.mjs'
import {sash,doorway,cooler,edge,letters} from './terazije-east-detail.mjs'
import {ink} from './inscriptions.mjs'
import {ribbon} from './banovo-kit.mjs'
import {display} from './storefront.mjs'

export {ink,range,tint,pi,sash,doorway,cooler,edge,letters,ribbon}
export const stone=0xe5dfd3,bone=0xf5f1e9,trim=0xc5bfb4,iron=0x343538,glass=0x657689,
  bronze=0x675442,dark=0x282829,steel=0x878785,amber=0xffe0a7,roof=0x686769,both=[-1,1]
export function lot(m,centre,id,front,h,col,draw,kind=9,top=roof){
  const p=Array.isArray(id)?id:plots[id], [a,b]=front
  const base=ground((p[a][0]+p[b][0])*.5,(p[a][1]+p[b][1])*.5)
  const y=base-ground(...centre)
  const floor=(u=0,v=0)=>{
    const q=m.here([u,0,v])
    return ground(q[0]+centre[0],q[2]+centre[1])-base
  }
  const side=(i,j,fn)=>edge(m,p[i],p[j],w=>fn(w,floor))
  m.at(-centre[0],y,-centre[1],0,()=>{
    m.dressed(()=>{
      if(id===38539631){
        // Terazije 10 crosses Terazijski tunel. Follow the grade along
        // the rear wall so a deep flat foundation never enters its ceiling.
        m.plan(col,p,.51,h,top)
        const vertex=([x,z],bottom)=>[x,bottom?ground(x,z)-base-.437:.51,z]
        p.forEach((u,j)=>{
          const v=p[(j+1)%p.length]
          m.face(col,vertex(u,true),vertex(v,true),vertex(v,false),vertex(u,false))
        })
      }else m.plan(col,p,Math.min(-2,...p.map(pt=>ground(...pt)-base-.7)),h,top)
    },kind)
    draw((fn)=>side(a,b,fn),side,p)
  })
}

export function bays(w,n,fn,margin=.32){
  const p=(w-2*margin)/n
  for(let i=0;i<n;i++)fn(p*(i-(n-1)/2),p,i)
}
export function ledge(m,w,y,z=.24,h=.18,c=trim,x=0){
  if(!m.near&&z<.23){m.wall(c,x,y,z,w,h);return}
  m.box(c,x,y,z*.46,w,h,z*1.08,'b')
}
export function cornice(m,w,y,c=stone,depth=.57,rich=false){
  ledge(m,w,y-.15,depth,.32,c)
  ledge(m,w,y-.47,depth*.57,.33,tint(c,.87))
  if(!m.near)return
  ledge(m,w,y+.054,depth+.04,.092,steel)
  ledge(m,w,y-.66,.179,.095,c)
  if(rich)bays(w,Math.ceil(w/.56),x=>m.box(c,x,y-.48,depth*.64,.24,.216,depth*.49,'bt'))
}
export function pilaster(m,x,b,t,w,c=stone,z=.18,flutes=0){
  m.box(c,x,(t+b)*.5,z*.49,w,t-b,z*1.02,'btd')
  if(!m.near)return
  for(const v of [t-.074,b+.074])m.box(tint(c,.922),x,v,z*.64,w+.12,.165,z*1.32,'b')
  for(const v of [t-.208,b+.208])m.box(c,x,v,z*.57,w+.061,.103,z*1.17,'b')
  range(flutes,x-w*.35,x+w*.35,u=>m.wall(tint(c,.792),u,(t+b)/2,z+.023,.036,t-b-.56))
}
export function crown(m,x,y,z,w,h,col=stone,curve=false){
  if(!m.near)return
  m.box(col,x,y,z+.091,w,.151,.281,'b')
  if(curve){
    m.arch(col,x,y+.033,z+.244,w*.46,h,.112,.192,9)
    m.archFill(tint(col,.87),x,y+.044,z+.036,w*.47,h,9)
  }else{
    m.gable(tint(col,.838),x,y+.081,z+.19,w,h,.25)
    for(const s of both)m.rod(col,[x,y+h+.109,z+.252],[x+s*w*.526,y+.026,z+.252],.086,5)
  }
}
export function rail(m,x,y,z,w,c=iron,h=.97,d=.84){
  m.box(tint(0xb7b0a4,.937),x,y,z+d*.476,w,.192,d*1.162,'b')
  if(!m.near)return
  for(const v of [h,.215])m.box(c,x,y+v,z+d,w,.064,.082,'b')
  bays(w,Math.ceil(w/.19),u=>m.wall(c,x+u,y+h*.576,z+d,.036,h-.131),0)
  for(const s of both){
    const t=x+s*(w*.5-.044)
    m.box(c,t,y+h,z+d*.5,.054,.052,d,'b')
    for(const v of [.262,.67,.978])m.box(c,t,y+h*.533,z+d*v,.035,h-.056,.041,'td')
  }
}
// The cool undersides, brackets and exterior clothes rails are visible from the car.
export function bow(m,x,y,z,w,balusters=false){
  const deck=[[-w*.5,z-.044],[-w*.5,z+.58],[-w*.404,z+.877],[-w*.234,z+1.096],[0,z+1.184],[w*.234,z+1.096],[w*.404,z+.877],[w*.5,z+.58],[w*.5,z-.044]].map(([u,v])=>[u+x,v])
  m.plan(0xc3b9ab,deck,y-.228,y)
  if(!m.near)return
  for(let j=0;j<deck.length-1;j++)edge(m,deck[j],deck[j+1],w=>{
    for(const v of [.144,.974])m.box(balusters?stone:iron,0,y+v,0,w+.048,balusters?.157:.065,balusters?.201:.07,'lr')
    bays(w,Math.ceil(w/(balusters?.318:.164)),u=>{
      if(balusters)m.box(stone,u,y+.525,-.031,.159,.747,.16,'btd')
      else m.wall(iron,u,y+.545,.021,.035,.811)
    },0)
  })
  for(const s of both)m.rod(trim,[x+s*w*.32,y-.885,z+.084],[x+s*w*.32,y-.231,z+.741],.129,5,.212)
}
export function roofRoom(m,w,h,b=.65,depth=4.6,c=trim){
  const r=w*b
  m.box(c,0,h+1.192,-depth*.5-1.326,r,2.392,depth,'d')
  m.box(roof,0,h+2.471,-depth*.5-1.326,r+.36,.184,depth+.442,'d')
  if(m.near){
    bays(r,Math.ceil(r/3.79),x=>sash(m,x,h+1.185,-1.317,1.63,1.295,{frame:steel,sill:false,blinds:.13}))
    for(const s of both){
      m.box(steel,s*r*.34,h+2.861,-2.819,.926,.651,.849,'d')
      m.drum(iron,s*r*.34,h+3.476,-2.819,.163,.652,6)
    }
  }
}
export function rear(m,side,spans,n,step=3.31,start=5.9){
  if(!m.near)return
  for(const [i,j]of spans)side(i,j,w=>bays(w,Math.max(1,Math.floor(w/3.56)),(x,b)=>{
    for(let r=0;r<n;r++){
      const y=start+step*r
      m.wall(0x5c5955,x,y,.035,Math.min(1.71,b*.654),1.773)
      m.reflect(()=>m.wall(m.shade(glass,.214),x,y,.058,Math.min(1.558,b*.568),1.627))
      m.wall(stone,x,y,.077,.083,1.685)
      if(m.random()<.06)cooler(m,x+.41,y-1.125,.052,.704)
    }
  }))
}
export function canopy(m,x,y,z,w,d,col,text='',ink=bone){
  const front=z+d,h=Math.min(.58,d*.397)
  const a=[x-w/2,y,z],b=[x+w/2,y,z],c=[x+w/2,y-h,front],e=[x-w/2,y-h,front]
  m.face(col,e,c,b,a)
  m.face(tint(col,.707),a,b,c,e)
  m.box(col,x,y-h-.127,front,w,.26,.044,'t')
  if(!m.near)return
  if(text)letters(m,text,x,y-h-.13,front+.042,.142,w*.89,ink)
  for(const s of both){
    const u=x+s*(w*.5-.143)
    m.rod(iron,[u,y-h-.258,z],[u,y-h-.036,front],.033,5)
  }
}
export function label(m,name,x,y,z,w,h,c=bone,style={}){
  if(name)ink(m,name,x,y,z,w,h,c,style)
}
function shelf(m,w,type){
  if(type==='shoes'){
    m.lit(()=>m.wall(0x615448,0,1.556,.092,w,3.092))
    for(let i=0;i<4;i++){
      const y=.391+i*.541
      m.box(trim,0,y,.346,w-.061,.071,.486,'b')
      m.lit(()=>m.wall(amber,0,y-.037,.559,w*.944,.027))
      bays(w,Math.max(2,Math.floor(w/.514)),(x,b,j)=>{
        const color=[0x39251b,0xae8053,0x24242a,0xe6dcd0,0x81463b][(i+j*2)%5]
        const length=Math.min(.344,b*.841)
        m.box(0x373330,x,y+.072,.435,length,.034,.147,'b')
        m.ball(color,x,y+.109,.424,length*.484,.056,.084,6,3)
        m.box(color,x-length*.271,y+.147,.426,length*.383,.113,.127,'bd')
        if((i+j)%3===0)m.box(color,x-length*.286,y+.222,.425,length*.329,.202,.12,'bd')
      },.098)
    }
    return
  }
  const bakery=type==='bakery',tech=type==='tech',books=type==='books',salon=type==='perfume'
  const wood=bakery?0x89603d:0x524b42
  m.lit(()=>m.wall(bakery?0x946f4a:0x625046,0,1.626,.089,w,2.916))
  for(let i=0;i<(tech?2:4);i++){
    const y=.51+i*(tech?1.056:.51)
    m.box(wood,0,y,.373,w-.064,.081,.501,'b')
    m.lit(()=>m.wall(amber,0,y+.08,.556,w*.903,.037))
    bays(w,tech?1:Math.floor(w/(books?.17:salon?.246:.384)),(x,b,j)=>{
      const hue=[0x636a8d,0xe0b35b,0x546059,0xa2554a,0xe6daca,0x445565][(i+j*7)%6]
      if(tech){
        m.box(iron,0,y+.528,.386,b*.903,.754,.118,'b')
        m.lit(()=>m.wall(i?0x718fa5:0x9c667a,0,y+.53,.459,b*.86,.699))
        m.wall(0xeae5d9,b*.337,y+.24,.485,.177,.084)
      }else if(bakery)m.ball(m.shade(0xdf9e55,.214),x,y+.175,.453,b*.457,.109,.163,5,3,.12)
      else{
        const h=.138+m.random()*.26
        m.box(m.shade(hue,.112),x,y+.093+h*.5,.427,b*.789,h,.204,'bd')
        if(salon)m.box(0xe0cca0,x,y+h+.135,.427,b*.452,.083,.141,'bd')
        m.wall(bone,x,y+.142,.54,b*.528,.052)
      }
    },.161)
  }
}

// Open-front displays have a real reveal. Their rear wall, lamps and stock
// sit at different depths so they slide behind the mullions as the taxi passes.
export function interior(m,w,h,d,j=0,theme='cafe'){
  const bank=theme==='bank',lobby=theme==='hotel',chocolate=theme==='Lindt',perfume=theme==='D&P'
  const shelves=chocolate||perfume
  const wood=bank?0x686b73:lobby?0x735138:0x503422
  m.lit(()=>m.wall(bank?0x474957:lobby?0x645342:shelves?0x845032:0x563f30,0,h*.504,.048,w,h))
  m.box(wood,0,.052,d*.476,w,.146,d*.936,'bd')
  m.box(wood,0,h-.116,d*.436,w,.238,d*.918,'bt')
  for(const s of both)m.box(wood,s*(w*.5-.032),h*.5,d*.393,.064,h,d*.791,'btd')
  if(!m.near)return
  const shade=bank?0xc4d4ed:0xffd9a1
  const glint=bank?0xa1acc2:0xe6b476
  const n=Math.max(1,Math.round(w/1.591))
  bays(w,n,(x,b)=>{
    m.lit(()=>m.box(shade,x,h-.246,d*.675,b*.459,.051,d*.158,'bt'))
    if(lobby||(!shelves&&!bank)){
      m.box(iron,x,h-.409,d*.476,.023,.677,.03,'b')
      m.drum(0x987148,x,h-.766,d*.476,.176,.224,6,.086)
      m.lit(()=>m.ball(amber,x,h-.891,d*.476,.077,.079,.077,5,3))
    }
  },.129)
  if(shelves){
    for(let r=0;r<4;r++){
      const y=.447+r*.582
      m.box(wood,0,y,d*.438,w-.17,.095,d*.472,'b')
      m.lit(()=>m.wall(shade,0,y-.063,d*.623,w-.226,.019))
      bays(w,Math.max(3,Math.round(w/.267)),(x,b,k)=>{
        const c=[0xa9281b,0xd1aa51,0x5b757d,0x673522,0xbd8643,0xecd5ad][(r*5+k*7+j)%6]
        const ht=.267+.137*m.random()
        m.wall(c,x,y+ht*.5+.087,d*.583,b*.85,ht)
        if(perfume)m.wall(0xd5b678,x,y+ht+.132,d*.572,b*.446,.111)
        m.lit(()=>m.wall(0xc4a97c,x,y+ht*.67+.093,d*.594,b*.521,.044))
      },.149)
    }
    m.box(0x4d3123,0,.233,d*.757,w-.089,.426,d*.307,'b')
  }else if(bank){
    m.wall(0x263a62,0,h*.619,.074,w*.748,h*.342)
    m.lit(()=>m.wall(0x95afc1,-w*.068,h*.684,.093,w*.516,h*.052))
    m.lit(()=>m.wall(0x7991a0,-w*.113,h*.593,.093,w*.392,h*.018))
    m.box(0xa99878,0,.498,d*.358,w*.862,.911,d*.417,'bd')
    m.box(0xd4cbbf,0,.991,d*.358,w*.891,.07,d*.49,'b')
    m.box(iron,-w*.182,1.215,d*.337,.461,.307,.047,'b')
    m.wall(0xd1dce4,0,1.082,d*.826,w,.052)
  }else{
    const u=j%2?-.13:.18
    m.wall(0x302b26,w*u,h*.511,.079,w*.427,h*.353)
    m.lit(()=>m.wall(j%2?0x586779:0x976243,w*u,h*.509,.093,w*.398,h*.315))
    m.lit(()=>m.wall(glint,w*u,h*.537,.113,w*.228,.059))
    m.box(wood,0,.412,d*.261,w*.947,.482,d*.322,'bd')
    const x=-(u*.53)*w
    m.box(iron,x,.423,d*.594,.103,.691,.117,'bd')
    m.box(0x845d3e,x,.821,d*.538,w*.554,.107,d*.57,'b')
    if(w>1.324)for(const s of both){
      const xu=x+s*w*.286
      m.box(0x704636,xu,.477,d*.674,.313,.104,d*.337,'b')
      m.box(0x553b2c,xu+s*.142,.693,d*.649,.063,.584,d*.296,'b')
    }
    m.box(bone,x,.968,d*.641,.094,.229,.091,'b')
    m.ball(0x5e7439,x,1.16,d*.653,.13,.189,.097,5,3)
  }
  for(const t of [.172,.873])m.wall(0x9c8a76,0,h*t,d*.997,w,.039)
  m.wall(0x8f8174,w*.212,h*.494,d*.983,.044,h*.823)
}
export function portal(m,w,h,d,panel=iron){
  if(!m.near){m.reflect(()=>m.wall(glass,0,h*.5,d-.138,w,h));return}
  const face=d-.13
  m.lit(()=>m.wall(0x39312e,0,h*.5,.051,w,h))
  for(const s of both){
    m.lit(()=>m.wall(0x675548,s*w*.237,h*.519,.073,w*.397,h*.785))
    m.wall(0x3f3931,s*w*.237,h*.531,.113,w*.208,h*.543)
    m.wall(0x1d2226,s*w*.237,h*.513,.189,.06,h*.737)
    m.wall(0x4f4940,s*w*.307,h*.194,.255,.179,h*.378)
    m.lit(()=>m.wall(amber,s*w*.231,h*.811,.298,w*.277,.035))
    m.box(steel,s*.136,1.113,face+.123,.041,.636,.04)
    for(const y of [.85,1.318])m.box(steel,s*.136,y,face+.069,.043,.034,.118)
    m.wall(0xc9c7bd,s*w*.239,.739,face+.027,w*.467,.045)
    m.box(panel,s*w*.488,h*.5,d*.453,.077,h,d*.893,'btd')
  }
  m.box(panel,0,h*.5,face,.078,h,.086,'btd')
  m.box(panel,0,h*.831,face,w,.089,.113,'b')
  m.box(0x837763,0,.043,face*.553,w,.117,d*.917,'bd')
  m.wall(bone,w*.367,1.537,face+.02,.151,.218)
  m.wall(panel,w*.367,1.583,face+.034,.128,.035)
}

export function shops(m,w,grade,entries,z=0,head=4.19){
  // Relative widths preserve each tenant's position around property seams.
  const total=entries.reduce((s,e)=>s+e[0],0)
  let left=-w*.5
  for(const [weight,name,panel=dark,ink=bone,type='glass',opts={}] of entries){
    const span=weight*w/total,x=left+span*.5
    left+=span
    const low=grade(x,z+.572),d=opts.depth??.764
    const height=opts.height??3.16
    m.at(x,low,z,0,()=>{
      const signH=Math.max(.31,head-low-height)
      m.box(0x5b5651,0,-.484,d*.49,span,.986,d*1.063,'bd')
      m.box(panel,0,height+signH*.5,d*.494,span,signH,d*1.075,'b')
      m.box(iron,0,head-low-.025,d*.574,span,.079,d*1.189,'b')
      label(m,name,0,height+signH*.492,d*1.046+.039,span*.855,Math.min(.526,signH*.483),ink,opts.sign)
      const n=Math.max(type!=='glass'&&span>3.65?2:1,Math.floor(span/2.35))
      bays(span,n,(u,k,j)=>m.at(u,0,0,0,()=>{
        const door=j===(opts.door??Math.floor(n*.5))&&type!=='displays'&&(type==='glass'||n>1)
        if(door){
          portal(m,k-.081,height-.034,d,opts.trim??iron)
          if(m.near)m.box(0x827968,0,.039,d-.061,k-.039,.129,.502,'bd')
        }else if(!m.near||type==='glass'||type==='bank'){
          if(m.near)interior(m,k-.068,height,d-.116,j+Math.round(span),type==='bank'?'bank':'cafe')
          else ribbon(m,glass,0,height*.5,d-.089,k-.087,height-.013,1,iron)
        }else if(type==='fashion'||type==='jewelry'||type==='beauty')display(m,k-.065,j+(opts.variant??0),d,type)
        else shelf(m,k-.068,type)
        if(m.near){
          for(const s of both)m.box(opts.trim??panel,s*(k*.5-.038),height*.5,d*.609,.071,height,d*.87,'btd')
          m.lit(()=>m.wall(amber,0,height-.075,d-.018,k-.136,.044))
          m.box(steel,0,.101,d-.081,k-.047,.166,.145,'bd')
        }
      }),0)
      if(opts.awning)canopy(m,0,height+.025,d*.964,span-.122,opts.length??1.174,opts.awning,opts.copy)
      if(opts.cross&&m.near){
        m.at(span*.433,height-.066,d+.477,pi*.5,()=>{
          for(const [w,h]of [[.783,.285],[.285,.766]]){
            m.box(iron,0,0,0,w+.077,h+.077,.146)
            for(const a of [0,pi])m.at(0,0,0,a,()=>m.lit(()=>m.wall(0x42cf69,0,0,.098,w,h)))
          }
        })
      }
    })
  }
}
