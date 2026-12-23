// Shared detailing for the seven street faces of the southwest junction.
import {pi,cos,sin,tint,range,lerp} from './kit.mjs'
import {sign} from './lettering.mjs'
import {surface,siteFrame} from './savski-common.mjs'

export const sides=[-1,1]
export const iron=0x30383c, bronze=0x635647, chalk=0xe9e5d8, trim=0xc3bdac
export const white=0xfffdf0, satin=0xb6b8ae, wine=0x8f3126, slate=0x565352
export const glass=0x384654, stone=0x8e8576
export const anchors={
  villa:[429.115,859.355],caribic:[453,881],stem:[465.81,893.3],bulevar:[463.6,930.9],
  futura:[401.49,836.71],deligradska:[424.03,887.4]
}
export const ground=(m,key,x=0,z=0)=>{
  const origin=anchors[key]
  const [u,,v]=m.here([x,0,z])
  return surface(origin[0]+u,origin[1]+v)-surface(...origin)+.02
}
export function frame(m,key,data,h,c,roof=0x6d6560,y=-4){
  const frame=siteFrame(m,anchors[key],data)
  m.dressed(()=>m.plan(c,frame.pts,y,h,roof))
  return frame.face
}
export function glow(m,shade,word,x,y,z,size,weight=.133,pitch=1.097,italic=0){
  m.lit(()=>sign(m,shade,word,x,y,z,size,weight,italic,pitch))
}
export function inset(m,x,y,z,w,h,code,u0=.025,u1=.975){
  m.reflect(()=>m.wall(glass,x,y,z-.043,w,h))
  if(!m.near||!m.overlays)return
  const [x1,,z1]=m.here([x-w/2,y,z]),[x2,,z2]=m.here([x+w/2,y,z])
  m.overlays.push([x1,z1,x2,z2,y-h/2+m.pos[1],y+h/2+m.pos[1],code,u0,u1])
}
export function reveal(m,x,y,z,w,h,c,d=.143,a=.102){
  if(!m.near){m.wall(c,x,y,z-.03,w+a,h+a);return}
  for(const s of sides){
    m.box(c,x+w*.5*s,y,z-d/2,a,h+a,d,'b')
    m.box(c,x,y+h*.5*s,z-d/2,w-a,a,d,'brl')
  }
}
export function strip(m,c,x,y,z,width,depth=.18,thickness=.096){
  m.box(c,x,y,z-depth/2,width,thickness,depth,'b')
}
// A weathered apartment casement with projecting sill, shutters and net curtains.
export function sash(m,x,y,z,w,h,opt={}){
  const c=opt.c??chalk,n=opt.n??2,blind=opt.blind??m.random(),g=opt.glass??glass
  m.wall(0x403e3c,x,y,z+.027,w+.16,h+.13)
  m.reflect(()=>m.wall(m.shade(g,.2),x,y,z+.058,w,h))
  if(!m.near)return
  reveal(m,x,y,z+.142,w,h,c,.126,.081)
  for(let i=1;i<n;i++){
    m.box(c,x+w*(i/n-.5),y,z+.118,.076,h,.071,'b')
  }
  if(!opt.full)m.box(c,x,y+h*.229,z+.128,w,.068,.061,'b')
  const shade=m.shade(0xa79f8d,.18)
  if(blind<.37){
    const h2=h*(.096+blind*2.32)
    m.wall(shade,x,y+h*.5-h2*.5,z+.086,w-.019,h2)
    m.wall(0x6a675e,x,y+h*.5-h2,z+.099,w-.057,.033)
    if(h2>.46)for(let j=1;j<=Math.floor(h2/.162);j++)
      m.wall(tint(shade,.8),x,y+h*.5-.16*j,z+.099,w-.055,.016)
  }else if(blind<.6){
    for(const side of sides){
      const d=x+side*w*.457
      m.wall(0xafa999,d,y,z+.089,w*.141,h-.078)
      m.wall(0x777470,d-side*w*.054,y,z+.096,.036,h-.149)
    }
  }
  strip(m,opt.sill??stone,x,y-h*.5-.077,z+.267,w+.34,.261,.118)
}
export function cornice(m,c,w,y,z=0,h=.56,reach=.39,dents=false){
  const layers=m.near?[[.12,.12,.27],[.412,.37,.47],[.656,.112,.747],[.807,.2,1],[.965,.12,1.084]]:[[.566,1,.831]]
  for(const [dy,t,p] of layers){
    const d=p*reach
    strip(m,tint(c,p===1?.91:1),0,y+h*(dy-.5),z+d,w+d*2,d+.046,t*h+.013)
  }
  if(dents&&m.near)range(Math.round(w/.47),-w*.5+.1,w*.5-.1,x=>m.box(chalk,x,y+h*.014,z+reach*.51,.147,h*.275,reach*.45,'bt'))
}
export function balustrade(m,x,base,z,w,d=1.06,color=trim,ironwork=iron,h=.896){
  m.box(color,x,base-.11,z+d*.5,w,.21,d,'b')
  m.box(tint(color,.74),x,base-.157,z+d,w+.091,.061,.12,'b')
  if(!m.near){m.wall(ironwork,x,base+h*.575,z+d,w,h*.65);return}
  for(const y of [.118,h-.152,h]){
    m.box(ironwork,x,base+y,z+d-.04,w-.13,.043,.045)
    for(const side of sides)m.box(ironwork,x+side*(w*.5-.069),base+y,z+d/2,.043,.044,d-.113)
  }
  for(const side of sides)for(let i=0;i<5;i++)m.box(ironwork,x+side*(w*.5-.081),base+h*.5,z+.12+.175*i,.03,h,.03,'dt')
  range(Math.floor(w/.159),x-w*.5+.078,x+w*.5-.078,(u,j)=>{
    const b=j%6?.024:.05
    m.box(ironwork,u,base+h*.5,z+d-.041,b,h,b,'dt')
  })
}
export function pipe(m,x,b,t,z=.118){
  if(!m.near)return
  const c=0x736e67
  m.drum(c,x,(b+t)/2,z,.061,t-b,7)
  for(let j=b+.77;j<t;j+=3.42)m.box(0x5c574d,x,j,z,.149,.056,.161)
  m.rod(c,[x,b,z],[x,b-.179,z+.18],.064,6)
}
export function number(m,x,y,z,txt){
  if(!m.near)return
  m.box(0x143c81,x,y,z,.363,.237,.036,'b')
  m.wall(chalk,x,y+.094,z+.028,.334,.01)
  m.wall(chalk,x,y-.094,z+.028,.334,.01)
  sign(m,white,txt,x,y-.064,z+.034,.12,.121,0,.919)
}
export function unit(m,x,y,z=.223,w=.866){
  if(!m.near)return
  const c=m.shade(0xc8c5b6,.11)
  m.box(c,x,y,z,w,.524,.392,'b')
  const u=x-w*.196
  m.rod(0x4a4d49,[u,y,z+.19],[u,y,z+.224],.203,13,.204,true)
  for(let i=-3;i<=3;i++)m.wall(c,u,y+i*.05,z+.239,.392-i*i*.014,.013)
  m.box(c,u,y,z+.238,.078,.067,.013)
  for(let i=0;i<3;i++)m.wall(0x8a8780,x+.206,y+.129-.048*i,z+.218,.216,.016)
  m.rod(c,[x+.28,y-.207,z],[x+.36,y-.55,z-.171],.033,4)
}
export function placard(m,x,bottom,z,w,h,color,text,litColor=white,size=.351,pitch=1.07){
  m.box(color,x,bottom+h/2,z-.052,w,h,.111,'b')
  if(m.near){
    const s=Math.min(h*.686,size,(w-.131)/Math.max(1,text.length*pitch))
    glow(m,litColor,text,x,bottom+h/2-s*.5,z+.022,s,.153,pitch)
  }
}
// Reach a consistent fascia across the slope without extending glazing below the kerb.
export function shop(m,x,w,b,t,code,options={}){
  const z=options.z??.15,c=options.c??iron,door=options.door??null
  m.box(c,x,(b+t)/2,z*.49,w,t-b,z,'b')
  inset(m,x,(b+t)/2,z+.067,w-.169,t-b-.17,code,options.u0,options.u1)
  if(!m.near)return
  const f=z+.121
  reveal(m,x,(b+t)/2,f,w-.078,t-b-.072,c,.124,.105)
  const count=options.n??Math.max(2,Math.round(w/1.64))
  for(let i=1;i<count;i++)m.box(c,x+w*(i/count-.5),(t+b)/2,f-.022,.063,t-b,.061,'b')
  m.box(c,x,t-.389,f-.028,w-.119,.063,.05,'b')
  if(door!==null){
    const dx=x+(door+.5)*w/count-w*.5
    const wd=w/count
    const top=Math.min(t-.383,b+2.325)
    reveal(m,dx,(b+top)/2,f+.049,wd-.123,top-b-.108,c,.112,.069)
    const a=dx-wd*.325
    m.rod(satin,[a,b+.778,f+.092],[a,b+1.4,f+.092],.023,6)
    for(const y of [.818,1.374])m.box(satin,a,b+y,f+.047,.04,.044,.112)
    m.box(tint(satin,.69),dx,b+.022,f,wd-.092,.086,.412)
  }
}
export function adPost(m,x,y,z,w,h,fill){
  m.box(iron,x,y,z,w+.13,h+.13,.114)
  m.wall(fill,x,y,z+.069,w,h)
}
export function tiledHip(m,x,y,z,w,d,h,topX,topZ,col=0x965144){
  const cap=0x7a4b40
  for(const side of [0,1,2,3]){
    m.at(x,y,z,side*pi*.5,()=>{
      const l=(side%2?d:w)*.5,r=(side%2?w:d)*.5
      const t=(side%2?topZ:topX)*.5,q=(side%2?topX:topZ)*.5
      const p=(u,k,o=0)=>[lerp(l,t,k)*u,h*k+o,lerp(r,q,k)]
      m.face(col,p(-1,0),p(1,0),p(1,1),p(-1,1))
      m.rod(cap,p(1,0),p(1,1),.081,6)
      if(m.near){
        const steps=Math.ceil(Math.hypot(h,r-q)/.31)
        for(let j=0;j<steps;j++){
          const a=j/steps,b=(j+.092)/steps
          m.face(m.shade(cap),p(-1,a,.03),p(1,a,.03),p(1,b,.03),p(-1,b,.03))
        }
        range(Math.round(l/.172),-1,1,u=>m.rod(m.shade(col,.193),p(u,.009,.028),p(u,.985,.03),.033,4))
      }
    })
  }
  m.box(cap,x,y+h,z,topX+.056,.084,topZ+.056)
}

