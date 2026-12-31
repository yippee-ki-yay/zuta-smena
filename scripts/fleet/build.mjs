/**
 * Offline parametric bodywork and wheel baker. Run node scripts/fleet/build.mjs.
 * Coordinates are metres, right +X, up +Y, forward -Z. The origin lies on the
 * road halfway between bumpers. Every level of a vehicle uses one draw call.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { V, PI, hypot, abs, sqrt, sin, cos, max, min, round, mix, sat, v, dx, dy, dz, signs, rgb, shade, curve, white, black, rubber, silver,
  MATTE, BODY, GLASS, STEEL, BRAKE, LOW_BEAM, PLATE, TAXIPLATE, TAXI, BUSFRONT,
  BUSNUMBER, BUSID, MARKER, DRL, CREST, TAXIDOOR, BUSWINDOW, BUSDOOR, CARGOSTRIPE, WINDSCREEN, REAR_GLASS, DOOR_GLASS, QUARTER_GLASS,
  Model, wheel } from './kit.mjs'

import { niva } from './niva.mjs'
import { beetle } from './beetle.mjs'
import { gclass } from './gclass.mjs'
import { yaris } from './yaris.mjs'
import { q3 } from './q3.mjs'
import { stojadin } from './stojadin.mjs'
import { golf } from './golf.mjs'
import { bicycle } from './bicycle.mjs'
import { scooter } from './scooter.mjs'
import { busPods, closeBus, closeFascia, closeMirror, closeTaxiSign, closeWheel, doorPull, servicePanel } from './closeup.mjs'

const custom=[niva,beetle,gclass,yaris,q3,stojadin,golf,bicycle,scooter]
const specs = JSON.parse(readFileSync(new URL('dimensions.json', import.meta.url)))
const out = new URL('../../public/fleet/', import.meta.url)
mkdirSync(out, { recursive:true })

// Windshield foot, A pillar crown, C pillar crown, rear glass foot, cowl,
// rear sill, nose, tail, front and rear overhang, crown width, wheel arch trim.
const profiles=[
  [.297,.468,.795,.947,.605,.661,.48,.62,.830,.754,.757,false],
  [.293,.468,.715,.854,.595,.656,.48,.64,.899,1.000,.741,false],
  [.297,.455,.812,.942,.614,.665,.520,.636,.873,.923,.769,true],
  [.293,.468,.715,.854,.595,.656,.48,.64,.899,1.000,.741,false],
  null,
  [.292,.463,.823,.952,.608,.666,.489,.634,.871,.997,.752,false],
  [.177,.308,.930,.963,.536,.586,.423,.55,.906,.988,.881,true],
  [.286,.442,.777,.955,.598,.634,.473,.610,.811,.741,.782,false],
]

function passenger(type,level,dim) {
  const m=new Model()
  const near=level===0, far=level===2, van=type===6, classic=type===7
  const suv=type===2, wagon=type===5, taxi=type===3, saloon=taxi||type===1
  const [a,b,c,d,h0,h1,hn,ht,of,or,rw,cladding]=profiles[type]
  const w=dim.width/2, L=dim.length/2, h=taxi?1.45:dim.height, r=dim.radius
  const z=t=>mix(-L,L,t)
  const zf=-L+(classic?.088:.175), zr=L-.180, za=z(a),zb=z(b),zc=z(c),zd=z(d)
  const axles=[-L+of,L-or]
  const rocker=suv?.208:van?.195:.147
  const frame=y=>curve(y,[[zf,hn*h],[za,h0*h],[zd,h1*h],[zr,ht*h]])
  const outer=(y,z0)=>w*(.994-.044*sat((z0-zr+.51)/.51)**2-.051*sat((zf+.53-z0)/.53)**2
    -.062*sat((.51-y)/.365)**2-.053*sat((y-(frame(z0)-.185))/.185)**1.7)
  const flank=(s,y,z0,distance=0)=>v(s*(outer(y,z0)+distance),y,z0)
  const nx=near?24:far?4:8, ny=near?10:far?2:4
  const edge=(s,t)=>s<0?mix(za,zb,t):mix(zd,zc,t)
  const roofheight=t=>h*(1-(van?.024:.044)*(1-sin(PI*t)))-.038
  function upper(s,u,t,offset=0){
    const q=mix(edge(-1,t),edge(1,t),u)
    const foot=mix(za,zd,u)
    return v(s*(mix(outer(frame(foot),foot),w*rw,t)+.021*sin(t*PI)+offset),
      mix(frame(foot),roofheight(u),t),q)
  }
  function glassPane(s,u,t,offset=0) {
    const k=u*2-1, f=(1-k*k)
    const p=upper(1,s<0?0:1,t)
    return v(p.x*k,p.y+.038*f+offset*.54,p.z+s*(f*(s<0?.117:.076)+offset))
  }
  function roof(u,t){
    const k=u*2-1
    return v(w*rw*k,roofheight(t)+.038*(1-k*k),mix(zb,zc,t)+(1-k*k)*mix(-.117,.076,t))
  }
  m.grid(nx,near?9:far?1:3,roof,white,dy(),BODY)
  // Upper glass shapes retain deep black frames at oblique camera angles.
  for(const s of signs) {
    const faceNormal=v(0,.72,s)
    const glassWidth=far?.036:.042
    const trimOut=far?.024:.009
    const glassTop=van&&s>0
    m.grid(nx,near?5:2,(u,t)=>glassPane(s,u,t),white,faceNormal,BODY)
    if(!glassTop){
      if(!far)m.grid(nx,near?6:3,(u,t)=>glassPane(s,mix(.021,.979,u),mix(.018,.964,t),trimOut),black,faceNormal)
      m.grid(nx,near?7:far?1:3,(u,t)=>glassPane(s,mix(glassWidth,1-glassWidth,u),mix(.065,.908,t),trimOut+.007),
        (u,t)=>shade(white,.81+.19*t),faceNormal,s<0?WINDSCREEN:REAR_GLASS)
    }else {
      for(const sign of signs) {
        const u0=sign<0?.045:.509,u1=sign<0?.491:.955
        if(near){
          m.grid(7,3,(u,t)=>glassPane(1,mix(u0-.009,u1+.009,u),mix(.04,.883,t),trimOut),black,dz())
          for(const y of [.158,.725]){
            const p=glassPane(1,sign<0?.034:.966,y,.017)
            m.box(p.x,p.y,p.z,.084,.051,.043,'3c3e42')
            m.box(p.x,p.y,p.z+.023,.018,.069,.022,silver,STEEL)
          }
        }
        m.grid(near?7:3,near?3:1,(u,t)=>glassPane(1,mix(u0,u1,u),mix(.060,.856,t),near?.018:trimOut),'283a44',dz(),GLASS)
      }
      if(near)m.grid(1,6,(u,t)=>glassPane(1,.499+u*.002,t,.021),black,dz())
    }
    if(near){
      for(const q of s<0?[.258,.648]:saloon||van?[]:[.623]){
        const blade=u=>glassPane(s,q+(u-.5)*.304,.126+.036*(u-.5),.035)
        m.rod(glassPane(s,q+(s<0?.099:-.116),.046,.026),blade(.5),.012,rubber)
        for(let j=0;j<5;j++)m.rod(blade(j/5),blade((j+1)/5),.014,black)
      }
      if(s===1&&!classic){
        const y=van?.925:saloon?.115:.875
        m.grid(8,1,(u,t)=>glassPane(1,.383+.234*u,y-.007+.055*t,.028),rubber,dz())
        m.grid(8,1,(u,t)=>glassPane(1,.392+.216*u,y+.033*t,.034),'e21d16',dz(),BRAKE)
      }
    }
  }

  // Rounded end caps and slightly crowned bonnet and tail.
  const capDepth=s=>s<0?-zf:zr
  const high=s=>(s<0?hn:ht)*h
  function end(s,u,y,ext=0){
    const f=Math.abs(u)
    const offset=curve(y,[[rocker,.077],[.344,.012],[.462,.003],[high(s)-.08,.012],[high(s),.050]])
    return v(u*outer(y,s*capDepth(s)),y,s*(mix(L-offset,capDepth(s),f**4)+ext))
  }
  function facePanel(s,left,right,bottom,top,ext,color,kind=MATTE,segments=1,tilt=0,taper=0) {
    m.grid(segments,1,(u,t)=>{
      const k=mix(left+(1-t)*taper,right-(1-t)*taper,u)*s
      return end(s,k,mix(bottom,top,t)+abs(k)*tilt,ext)
    },color,dz(s),kind)
  }
  for(const s of signs){
    const y=high(s)
    m.grid(nx,ny,(u,t)=>end(s,2*u-1,mix(rocker,y,t)),(u,t)=>shade(white,.7+.30*t),dz(s),BODY)
    const tr=s<0?.040:.018
    const deck=(u,t)=>{
      const k=2*u-1
      const p=end(s,k,y)
      const q=glassPane(s,u,0)
      const part=p.lerp(q,t)
      part.x=k*outer(frame(mix(s*capDepth(s),edge(s,0),t)),mix(s*capDepth(s),edge(s,0),t))
      part.y+=tr*sin(t*PI)*(1-k*k)
      if(near)part.y+=.012*sin(t*PI)*Math.exp(-((abs(k)-.566)**2)/.009)
      return part
    }
    m.grid(nx,near?9:far?1:2,deck,white,dy(),BODY)
    if(near)for(const side of s>0&&van?[0]:signs){
      const q=s<0?.711:saloon?.611:.788
      m.grid(1,9,(u,t)=>{
        const k=side*(q+.058*t)+(u-.5)*.006
        const p=deck(.5+.5*k,t)
        p.y+=.002
        return p
      },'36383c',dy())
    }
    const plateY=s<0?(van?.381:.39):van?.61:saloon?.664:classic?.531:.635
    const plateSize=.261/outer(plateY,s*capDepth(s))
    if(!far)facePanel(s,-plateSize-.015,plateSize+.015,plateY-.069,plateY+.069,.031,black,MATTE,4)
    facePanel(s,-plateSize,plateSize,plateY-.054,plateY+.054,far?.039:.037,white,
      far?MATTE:taxi?TAXIPLATE:PLATE,far?1:4)
    if(!far){
      facePanel(s,-1,1,rocker,rocker+.073,.009,rubber,MATTE,nx)
      if (near)facePanel(s,-.781,.781,rocker+.032,rocker+.044,.018,cladding?silver:'58585a',STEEL,8)
    }
    if(near){
      closeFascia(m,type,s,outer(.52,s*capDepth(s)),y,rocker,end,plateY)
    }else if(s<0){
      // Sculpted primary intake, cooling slots, headlamps and DRLs.
      const gy=high(s)
      const grilleTop=gy-(van?.15:classic?.082:.065)
      const width=saloon?.399:suv?.538:van?.495:classic?.554:.511
      const base=classic?gy-.255:suv?gy-.310:gy-.19
      facePanel(s,-width,width,base,grilleTop,.022,'17191d',MATTE,far?2:6,0,.043)
      if(!far){
        facePanel(s,-.698,.698,rocker+.075,.446,.023,'16181c',MATTE,6,0,-.036)
      }
      for(const side of signs){
        const x=side*(width+.95)*.5, span=(.95-width)*.5
        const low=classic?base+.012:suv?gy-.238:base-.039
        const tilt=classic?0:saloon?.078:suv?.032:.046
        const lampTop=grilleTop-.026
        facePanel(s,x-span-.018,x+span+.018,low-.010,lampTop+.011,.022,black,MATTE,far?1:3,tilt,.023)
        facePanel(s,x-span,x+span,low,lampTop,.029,'bcc8cc',LOW_BEAM,far?1:3,tilt,.026)
        if(!far) {
          facePanel(s,x-span,x+span,low,low+.022,.036,'f5f8fa',DRL,3,tilt,.005)
          facePanel(s,side*.902-.019,side*.902+.019,low+.018,lampTop,.037,'d99e4b',MARKER,1,tilt)
        }
      }
    }else{
      const ty=y-(van?.30:classic?.237:.192)
      for(const side of signs) {
        const x=side*(van?.917:.715),span=van?.073:.232
        const rise=van?.040:classic?.023:.07
        const t0=van?.419:ty
        facePanel(s,x-span-.013,x+span+.013,t0-.016,ty+.132,.023,'4e090e',MATTE,far?1:4,rise)
        facePanel(s,x-span,x+span,t0,ty+.117,.031,'cf0d12',BRAKE,far?1:4,rise,.025)
        if(!far){
          facePanel(s,x-span+.035,x+span-.037,ty+.029,ty+.066,.039,'bbbdaf',STEEL,3,rise)
          facePanel(s,x-span+.016,x+span-.016,ty+.072,ty+.099,.042,'ff3436',BRAKE,3,rise)
          facePanel(s,side*.741-.115,side*.741+.115,rocker+.11,rocker+.142,.023,'991316',MATTE,2)
        }
      }
      if(!far)facePanel(s,-.052,.052,y-.111,y-.051,.034,silver,STEEL)
      if(!far && !van){
        // Boot shut line and moulded bumper rub strip.
        facePanel(s,-.677,.677,.465,.476,.024,'4c4d4e',MATTE,8)
        facePanel(s,-.953,.953,.342,.375,.031,classic?rubber:'797b7e',classic?MATTE:STEEL,10)
        for(const side of signs) {
          facePanel(s,.467*side-.006,.467*side+.006,.481,ty+.051,.023,'56575b')
        }
      }
    }
  }

  // Flanks, recessed wheel wells, wheelarch mouldings, sills and character lines.
  const archR=r+.044, arcN=near?18:far?4:6
  
  for(const s of signs) {
    let spans=[[zf,rocker],[zf+.117,rocker],[zr-.11,rocker],[zr,rocker]]
    for (const q of [za,zd,0,zb,zc])if(axles.every(axle=>abs(q-axle)>archR))spans.push([q,rocker])
    for(const axle of axles) {
      const arc=[]
      for(let j=0;j<=arcN;j++){
        const angle=PI*j/arcN
        arc.push([axle-archR*cos(angle),r+archR*sin(angle)])
      }
      const arcPts=[[axle-archR,rocker],...arc,[axle+archR,rocker]]
      spans.push(...arcPts)
      m.grid(arcPts.length-1,1,(u,t,i)=>{
        const [q,y]=arcPts[i]
        return v(s*mix(w-.247,outer(y,q),t),y,q)
      },'13151a',(u,t,i)=>v(0,-sin((i-1)*PI/arcN),cos((i-1)*PI/arcN)))
      m.grid(arcN,1,(u,t,i)=>{
        const [q,y]=arc[i]
        return v(s*(w-.247),mix(rocker,y,t),q)
      },'151619',dx(s))
      if(!far){
        const boost=suv?.056:van?.039:.019
        m.grid(arcN,1,(u,t)=>{
          const q=axle-(archR+boost*t)*cos(u*PI)
          const y=r+(archR+boost*t)*sin(u*PI)
          return flank(s,y,q,.012+.004*(1-t))
        },cladding?'28292d':'f5f5f5',dx(s),cladding?MATTE:BODY)
      }
      if(near)closeWheel(m,type,s,axle,w-(classic?.046:.036),r)
      else wheel(m,level,s,axle,w-(classic?.046:.036),r,type)
    }
    spans.sort((a,b)=>a[0]-b[0])
    const bands=near?[0,.18,.42,.74,.835,.88,.947,1]:far?[0,1]:[0,.77,1]
    m.grid(spans.length-1,bands.length-1,(u,t,i,j)=>{
      const [q,start]=spans[i]
      const y=max(start,mix(rocker,frame(q),bands[j]))
      return flank(s,y,q,near&&j===4?.0055:0)
    },(u,t)=>shade(white,.67+.33*sat(t*1.7)),dx(s),BODY)
    const front=axles[0]+archR,rear=axles[1]-archR
    if(!far) {
      m.grid(3,1,(u,t)=>flank(s,rocker+t*.068,mix(front,rear,u),.015),cladding?'1d2023':'c9cbcd',dx(s),cladding?MATTE:BODY)
      if(near){
        m.grid(4,1,(u,t)=>flank(s,rocker+.040+t*.012,mix(front,rear,u),.019),
          cladding?'a1a3a6':'55585a',dx(s),STEEL)
      }
    }
    m.grid(near?11:far?2:3,near?8:far?1:2,(u,t)=>upper(s,u,t),white,dx(s),BODY)
    const pillar=van?.376:saloon?.489:wagon?.435:.468
    const glassParts=far?[[.037,van?pillar:.874]]:
      van?[[.023,pillar-.012]]:[[.024,pillar-.019],[pillar+.019,wagon?.768:.899],...(wagon?[[.792,.935]]:[])]
    for(const [u0,u1] of glassParts){
      const pane=(u,t,delta=0)=>{
        const corner=.019*max(0,abs(2*t-1)-.4)**2
        const limit=u1-(saloon&&u0>.20?.089*t*t:0)
        return upper(s,mix(u0-.015*delta+corner,limit+.015*delta-corner,u),
          mix(.062-.042*delta,.924+.033*delta,t),far?.036:.019-.012*delta)
      }
      if(!far)m.grid(near?6:3,near?7:4,(u,t)=>pane(u,t,1),black,dx(s))
      m.grid(near?6:far?2:3,near?7:far?1:4,(u,t)=>pane(u,t),
        (u,t)=>shade(white,.65+.35*t),dx(s),u0<.20?DOOR_GLASS:QUARTER_GLASS)
    }
    if(!far){
      const endGlass=van?pillar:wagon?.935:.894
      m.grid(8,1,(u,t)=>upper(s,mix(.021,endGlass,u),mix(.032,.052,t),.020),
             classic?'3b3b3e':silver,dx(s),STEEL)
      if(near&&!van){
        const u=wagon?.78:.782
        m.grid(1,14,(q,t)=>upper(s,u+.012*q,t*.883+.042,.03),black,dx(s))
      }
      if(near)servicePanel(m,type,s,flank,frame,axles[0],axles[1]+.271)
      const p=upper(s,.037,.148,.006)
      if(near)closeMirror(m,type,s,p)
      else{
        m.rod(p,p.clone().add(v(.126*s,.024,-.034)),.044,rubber)
        const pos=p.clone().add(v(.168*s,.045,-.061))
        m.grid(5,3,(u,t)=>{
          const an=2*PI*u
          const q=.88+.12*sin(PI*t)
          return pos.clone().add(v(cos(an)*.098*q,sin(an)*.053*q,-.081+.145*t))
        },van?rubber:'e3e3e4',u=>v(cos(2*PI*u),sin(2*PI*u),0),van?MATTE:BODY)
        m.grid(8,1,(u,t)=>pos.clone().add(v(t*cos(2*PI*u)*.089,t*sin(2*PI*u)*.049,-.098+.017*t)),
          van?rubber:'e1e2e3',dz(-1),van?MATTE:BODY)
        m.box(pos.x,pos.y,pos.z+.065,.154,.087,.006,rubber)
      }
      const seams=[za,mix(za,zd,pillar),mix(za,zd,van?.89:.82)]
      for (let k=0;k<seams.length;k++) {
        const cut=seams[k]
        if(k>0){
          const q=cut-.16,y=frame(q)-.073
          if(near)doorPull(m,type,s,flank,q,y)
          else m.box(s*(outer(y,q)+.008),y,q,.028,.029,.164,van?rubber:silver,van?MATTE:STEEL)
        }
        if(near) {
          const start=k===0?front:k===2?rear:cut
          m.grid(1,16,(u,t)=>{
            const q=mix(start,cut,sat(t*1.67))+(u-.5)*.0065
            const y=mix(rocker+.061,frame(q),t)
            return flank(s,y,q,.011)
          },'303033',dx(s))
        }
      }
      if(suv||wagon){
        const a=roof(s<0?.047:.953,.098), b=roof(s<0?.047:.953,.914)
        const middle=a.clone().lerp(b,.5).addScaledVector(dy(),.070)
        m.rod(a,middle,.033,'b1b2b0',STEEL)
        m.rod(middle,b,.033,'b1b2b0',STEEL)
      }
      if(van) {
        m.grid(5,1,(u,t)=>flank(s,1.00+.022*t,mix(-.34,1.93,u),.022),'37393d',dx(s))
        m.grid(5,1,(u,t)=>upper(s,mix(.440,.95,u),mix(.160,.70,t),.008),'e6e6e4',dx(s),BODY)
        if(near)m.grid(4,3,(u,t)=>upper(s,mix(.431,.963,s>0?1-u:u),mix(.073,.806,t),.015),
          '9fa0a0',dx(s),CARGOSTRIPE)
      }
      if(taxi){
        const z0=mix(za,zd,.248)
        m.grid(5,2,(u,t)=>flank(s,.476+.234*t,z0+s*(.5-u)*.525,.017),
          white,dx(s),TAXIDOOR)
      }
    }
  }
  // Flat undertray and mechanical shadows behind lower body panels.
  m.box(0,rocker+.038,0,w*1.57,.094,L*1.86,'17171a')
  if(taxi){
    const center=roof(.5,.33)
    if(near)closeTaxiSign(m,center)
    else{
      m.box(0,center.y+.026,center.z,.49,.057,.224,black)
      m.box(0,center.y+.088,center.z,.44,.104,.184,'ffefbc')
      for(const s of signs)m.grid(1,1,(u,t)=>v(s*.421*(u-.5),center.y+.040+t*.098,center.z+.094*s),white,dz(s),TAXI)
    }
  }
  return m
}

// A three-door low-floor city bus. Main service colour is driven by the same
// instance colour as the cars. Passenger door leaves face the right kerb.
function cityBus(level,dim,style=0) {
  if(level===0)return closeBus(dim,style)
  const m=new Model()
  const far=level===2
  const w=dim.width*.5,L=dim.length*.5,r=dim.radius
  const z0=-L+.155,z1=L-.129,a0=-3.30,a1=2.56
  const base=.267, shoulder=1.072, top=2.996
  const doors=[[-5.49,-4.198],[-1.30,.049],[3.79,5.06]]
  const roundness=(y)=>.053*sat((y-2.47)/.52)+.045*sat((.556-y)/.29)
  const wall=(s,q,y,offset=0)=>v(s*(w-roundness(y)+offset),y,q)
  const panel=(s,q0,q1,y0,y1,offset,color,kind=MATTE)=>{
    m.grid(1,1,(u,t)=>wall(s,mix(q0,q1,s===1?1-u:u),mix(y0,y1,t),offset),color,dx(s),kind)
  }
  for(const s of signs) {
    const archR=r+.091,n=far?5:8
    let start=z0
    for(const axle of [a0,a1]){
      panel(s,start,axle-archR,base,shoulder,0,white,BODY)
      start=axle+archR
      m.grid(n,1,(u,t)=>wall(s,axle-archR*cos(u*PI),mix(.49+.56*sin(u*PI),shoulder,t)),white,dx(s),BODY)
      m.grid(n,1,(u,t)=>wall(s,axle-archR*cos(u*PI),mix(base,.49+.56*sin(u*PI),t),-.36),black,dx(s))
      m.grid(n,1,(u,t)=>wall(s,axle-(archR+.038*t)*cos(u*PI),.49+(.56+.036*t)*sin(u*PI),.013),rubber,dx(s))
      wheel(m,level,s,axle,w-.044,r,4)
    }
    panel(s,start,z1,base,shoulder,0,white,BODY)
    panel(s,z0,z1,shoulder,2.763,0,'16191d')
    panel(s,z0,z1,2.763,top,0,style===2?'232c38':style===1?'f2deb7':'eeeae2')
    if(style===1)panel(s,z0,z1,1.11,1.367,.032,'f2deb7')
    panel(s,z0,z1,shoulder-.044,shoulder,.009,'e4e0d6')
    panel(s,z0,z1,2.763,2.825,.009,white,BODY)
    const sections=s===1?[[-5.69,-5.56],[-4.148,-2.85],[-2.809,-1.351],
      [.103,1.718],[1.774,3.727],[5.125,5.706]]:
      [[-5.726,-4.022],[-3.964,-2.112],[-2.055,-.184],[-.125,1.778],[1.833,3.752],[3.802,5.69]]
    for(const [za,zb] of sections){
      panel(s,za,zb,shoulder+.036,2.664,.017,white,BUSWINDOW)
      if(!far&&style!==2)panel(s,za+.016,zb-.016,2.273,2.305,.026,'15171b')
    }
    if(s===1){
      for(const [a,b] of doors){
        panel(s,a,b,.284,2.76,.069,'0e1013')
        for(const delta of [0,.5]){
          const start=mix(a,b,delta)+.044,end=mix(a,b,delta+.5)-.044
          panel(s,start,end,.361,2.52,.083,white,BUSDOOR)
          if(!far)panel(s,start,end,.334,.384,.095,'ebc142',MARKER)
        }
      }
      panel(s,-3.982,-2.88,1.846,2.120,.024,white,BUSFRONT)
    }
    for(const q of [-4.015,-2.515,1.535,3.406,5.421]){
      panel(s,q-.098,q+.098,.483,.54,.029,'f2a116',MARKER)
    }
    if(!far){
      const q=s>0?-.1:-.7
      panel(s,q+.37,q+.672,.615,.941,.022,white,CREST)
      panel(s,5.231,5.698,.694,.844,.031,white,BUSID)
      if(s===-1)panel(s,4.022,5.642,.461,.935,.021,'14171a')
    }
    // Bowed end caps. UVs face outward on both ends.
    const capZ=s<0?-z0:z1
    const end=(u,y,d=0)=>v(s*u*(w-roundness(y)),y,s*(L-(L-capZ)*u**6+d))
    function facade(x1,x2,y1,y2,d,col,kind=MATTE,n=1){
      m.grid(n,1,(u,t)=>end(mix(x1,x2,u),mix(y1,y2,t),d),col,dz(s),kind)
    }
    const faceSegments=far?5:10
    facade(-1,1,base,shoulder,0,white,BODY,faceSegments)
    facade(-1,1,shoulder,2.762,0,'191c20',MATTE,faceSegments)
    facade(-1,1,2.762,top,0,'ece8dc',MATTE,faceSegments)
    facade(-.929,.929,1.105,2.673,.016,'354757',GLASS,faceSegments)
    facade(-.99,.99,.304,.418,.025,rubber,MATTE,faceSegments)
    if(s<0){
      facade(-.917,.917,2.271,2.709,.036,'121416',MATTE,faceSegments)
      facade(-.777,.777,2.315,2.661,.048,white,BUSFRONT,6)
      facade(-.88,.88,.89,1.091,.017,'17191b',MATTE,faceSegments)
      if(style===1){
        facade(-.035,.035,1.11,2.266,.025,black)
        facade(-.51,.51,.64,.977,.023,'252931',MATTE,4)
      }else if(style===2){
        facade(-.98,.98,.574,1.063,.021,black,MATTE,faceSegments)
        facade(-.9,.9,.93,.96,.035,'7ee8e2',DRL,faceSegments)
      }
      if(!far){
        facade(-.331,.331,.731,.787,.021,silver,STEEL,3)
        facade(-.073,.073,.667,.835,.028,white,CREST)
        for(const q of [-.56,.394]){
          m.rod(end(q,1.10,.046),end(q+.197,1.61,.047),.026,black)
          m.rod(end(q-.186,1.34,.056),end(q+.274,1.69,.056),.027,rubber)
        }
        for(const side of signs){
          const p=end(side*.93,2.55,.0), arm=end(side*1.204,2.57,.012)
          m.rod(p,arm,.054,rubber)
          m.rod(arm,arm.clone().add(v(.034*side,-.414,0)),.039,rubber)
          m.box(arm.x,2.101,arm.z,.204,.494,.136,'25282d')
          m.box(arm.x,2.101,arm.z+.068,.174,.434,.022,'8a999b',STEEL)
        }
      }
    }else{
      facade(-.377,.377,2.253,2.657,.029,'16191d')
      facade(-.226,.226,2.287,2.618,.043,white,BUSNUMBER)
      facade(-.672,.672,.68,1.299,.031,'202226',MATTE,4)
      if(!far)for(let i=0;i<9;i++){
        facade(-.666,.666,.687+i*.071,.709+i*.071,.039,'535459',MATTE,3)
      }
      facade(.284,.646,1.369,1.548,.036,white,BUSID)
    }
    for(const t of signs) {
      const x=.811*t
      facade(x-.116,x+.116,.467,.835,.028,'171819',MATTE,2)
      facade(x-.098,x+.098,.531,.726,.038,s<0?'d4d6d2':'d61910',s<0?LOW_BEAM:BRAKE,2)
      facade(x-.081,x+.081,.746,.816,.039,'e48f26',MARKER,2)
      facade(x-.103,x+.103,2.813,2.876,.034,s<0?'e6d3ac':'de2a20',s<0?DRL:BRAKE,2)
    }
    facade(-.222,.222,.472,.604,.033,black)
    facade(-.204,.204,.482,.594,.038,white,PLATE)
  }
  m.box(0,2.951,0,2.435,.092,11.798,'eee9df')
  m.box(0,.32,0,1.758,.145,11.61,'17181a')
  if(style){busPods(m,style,level);return m}
  m.box(0,3.098,.57,1.861,.255,6.391,'d6d6d1')
  if(!far){
    m.box(0,3.038,-4.15,1.059,.101,1.042,'c6c6c2')
    m.box(0,3.042,4.571,1.132,.104,.569,'d9d9da')
    for(const q of [.44,1.609]){
      m.box(0,3.230,q,1.63,.017,.728,'585960')
    }
  }
  return m
}

const chunks=[]
for(let type=0;type<specs.length;type++) {
  const counts=[]
  for(let level=0;level<3;level++) {
    const model=type===17||type===18?cityBus(level,specs[type],type-16):type>=8?custom[type-8](level,specs[type]):type===4?cityBus(level,specs[type]):passenger(type,level,specs[type])
    counts.push(model.indices.length/3)
    chunks.push(model.bytes())
  }
  console.log('Type '+type+' triangles near / mid / far',counts.join(' / '))
}
writeFileSync(new URL('vehicles.bin.gz',out),gzipSync(Buffer.concat(chunks),{level:9}))
