import * as T from 'three'
import type {YugoState} from '../yugo'
import {instrumentGlass} from '../driver/coachwork'
import {gearsOf} from '../garage/catalogue'
import type {Shape} from './shape'

type Ink=CanvasRenderingContext2D
/** How the instruments of one car are drawn. scripts/cars/interiors.py says where they are. */
interface Look{
  /** Behind everything, and inside the dials. */
  back:[string,string];face:[string,string]
  ink:string;night?:string;hot:string;tint:string
  /** Rings, from the outside in: share of the radius, width in millimetres, colour. */
  rings:[number,number,string][]
  major:number;minor:number;thick:number;numerals:number;font:string
  labels:[string,string]
  /** Colours of the display between the dials. */
  middle:{back:string;ink:string;dim:string}
  /** Streets under the dials. */
  map?:string
  /** Coloured trail along the scale. */
  sweep?:string
  /** The small keys and figures around the cabin, when the lights are on. */
  keys:number
}
const looks:Record<string,Look>={
  classic:{back:['#0d0e10','#08090a'],face:['#1c1e21','#0c0d0f'],ink:'#f3f4ef',night:'#c9f3b4',hot:'#ff4a26',tint:'#9be86a',rings:[],
    major:.17,minor:.09,thick:1.1,numerals:.23,font:'Arial,sans-serif',labels:['km/h','1/min ×1000'],middle:{back:'#15210f',ink:'#b7f58a',dim:'#5c8a45'},keys:0xa6ee7c},
  tablet:{back:['#15171a','#0b0c0e'],face:['#15171a','#0f1113'],ink:'#ffffff',hot:'#ff8d3a',tint:'#ffa65a',rings:[[1,.9,'#4b4f55'],[.62,.5,'#2d3034']],
    major:.20,minor:0,thick:1.2,numerals:0,font:'Arial,sans-serif',labels:['km/h','rpm'],middle:{back:'#15171a',ink:'#ffffff',dim:'#8e949b'},sweep:'#ffa65a',keys:0xffc48c},
  holo:{back:['#07100f','#040607'],face:['#0a1816','#050908'],ink:'#d8fff0',hot:'#ff5a5a',tint:'#5fe6ae',rings:[[1,1.2,'#5fe6ae'],[.93,.4,'#1f5a48'],[.55,.5,'#1b4a3c']],
    major:.12,minor:.06,thick:.8,numerals:.19,font:'Arial,sans-serif',labels:['km/h','×1000'],middle:{back:'#07100f',ink:'#eafff6',dim:'#63a48c'},sweep:'#5fe6ae',keys:0xb4ffe0},
  trail:{back:['#0f1113','#090a0b'],face:['#1b1e21','#0b0c0e'],ink:'#ffffff',hot:'#ff5a26',tint:'#63bfff',rings:[[.985,1.3,'#2f6f9b'],[.60,.6,'#33383d']],
    major:.20,minor:.10,thick:1.7,numerals:.24,font:'"Arial Black",Arial,sans-serif',labels:['km/h','x1000 r/min'],middle:{back:'#0f1113',ink:'#ffffff',dim:'#7f8b95'},keys:0xb9e0ff},
  tubes:{back:['#0a0a0b','#050506'],face:['#17181a','#08090a'],ink:'#ffffff',night:'#ffe4dc',hot:'#ff2d1c',tint:'#ff4632',rings:[[.62,.5,'#5b1d17']],
    major:.17,minor:.10,thick:1.2,numerals:.225,font:'italic bold Arial,sans-serif',labels:['km/h','giri ×1000'],middle:{back:'#08090a',ink:'#ffffff',dim:'#a35a50'},keys:0xffc4b8},
  virtual:{back:['#101418','#07090b'],face:['#0b0d10','#050608'],ink:'#ffffff',hot:'#ff3426',tint:'#ff3a2c',rings:[[1,.5,'#8b9299'],[.66,.6,'#3b4147'],[.64,.3,'#ff3426']],
    major:.13,minor:.075,thick:.7,numerals:.19,font:'Arial,sans-serif',labels:['km/h','1/min ×1000'],middle:{back:'#0c1014',ink:'#ffffff',dim:'#8d969e'},map:'#2b343c',keys:0xf2f5f7},
  wide:{back:['#0b0d12','#050609'],face:['#12141b','#07080c'],ink:'#ffffff',hot:'#ff6a3c',tint:'#e8b981',rings:[[1,1.5,'#c89a66'],[.955,.5,'#5b4630'],[.62,.7,'#3a4d72']],
    major:.12,minor:.065,thick:.7,numerals:.185,font:'Georgia,serif',labels:['km/h','x1000/min'],middle:{back:'#0a0c11',ink:'#ffffff',dim:'#b39a7c'},sweep:'#e8b981',keys:0xeaf2ff}
}
export const lookOf=(s:Shape)=>looks[s.cluster?.look??'classic']

const start=-2.30,span=4.60
/** Last figure on the speedometer, in km/h. */
export const dialEnd=(id:string)=>id==='yugo'?160:id==='octavia'||id==='cactus'?200:240
function screen(root:T.Group,name:string,w:number,h:number,across:number,at:readonly number[]){
  const canvas=document.createElement('canvas')
  canvas.width=across;canvas.height=Math.round(across*h/w)
  const ctx=canvas.getContext('2d',{alpha:false})!
  const texture=new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),instrumentGlass(texture))
  mesh.name=name;mesh.position.set(at[0],at[1],at[2])
  root.add(mesh)
  return {ctx,texture,dispose(){mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose();texture.dispose()}}
}

function dial(ctx:Ink,k:Look,r:number,mm:number,rpm:boolean,lights:boolean,odometer:number,end:number){
  const ink=lights&&k.night||k.ink,total=rpm?28:end/5,every=rpm?4:8
  const face=ctx.createRadialGradient(0,-r*.2,0,0,0,r)
  face.addColorStop(0,k.face[0]);face.addColorStop(1,k.face[1])
  ctx.fillStyle=face;ctx.beginPath();ctx.arc(0,0,r*1.01,0,7);ctx.fill()
  for(const [at,wide,colour] of k.rings){
    ctx.strokeStyle=colour;ctx.lineWidth=wide*mm
    ctx.shadowColor=colour;ctx.shadowBlur=at===1?5*mm:0
    ctx.beginPath();ctx.arc(0,0,r*at-wide*mm/2,start-Math.PI/2-.05,start+span-Math.PI/2+.05);ctx.stroke()
  }
  ctx.shadowBlur=0
  if(k.sweep){
    // The colour deepens towards the top of the scale.
    for(let i=0;i<40;i++){
      ctx.globalAlpha=.03+.20*i/40
      ctx.strokeStyle=k.sweep;ctx.lineWidth=r*.16
      ctx.beginPath();ctx.arc(0,0,r*.88,start-Math.PI/2+span*i/40,start-Math.PI/2+span*(i+1.04)/40);ctx.stroke()
    }
    ctx.globalAlpha=1
  }
  ctx.textAlign='center';ctx.textBaseline='middle'
  for(let i=0;i<=total;i++){
    const angle=start+span*i/total,major=i%4===0
    const long=(major?k.major:i%2?k.minor*.7:k.minor)*r
    if(long){
      ctx.save();ctx.rotate(angle)
      ctx.fillStyle=rpm&&i>=24?k.hot:ink
      const wide=(major?k.thick:k.thick*.55)*mm
      ctx.fillRect(-wide/2,-r*.965,wide,long)
      ctx.restore()
    }
    if(i%every===0&&k.numerals){
      ctx.fillStyle=rpm&&i>=24?k.hot:ink
      const size=k.numerals*r*(rpm?1.18:1)
      ctx.font=font(k,size)
      const at=r*(.93-k.major-k.numerals*.62)
      ctx.fillText(String(rpm?i/4:i*5),at*Math.sin(angle),-at*Math.cos(angle)+size*.04)
    }
  }
  ctx.fillStyle=k.middle.dim
  ctx.font=font(k,r*.135)
  ctx.fillText(k.labels[rpm?1:0],0,k.numerals?-r*.27:r*.30)
  if(!rpm){
    ctx.font=`${Math.round(r*.15)}px monospace`
    ctx.fillStyle=ink
    ctx.fillText(String(odometer%1000000).padStart(6,'0'),0,k.numerals?r*.44:r*.58)
  }else if(k.numerals){
    ctx.font=font(k,r*.15)
    ctx.fillText('21,5°C',0,r*.44)
  }
}
const font=(k:Look,size:number)=>k.font.includes('italic')?`italic bold ${size.toFixed(1)}px Arial,sans-serif`:`${k.font.includes('Georgia')?'':'bold '}${size.toFixed(1)}px ${k.font}`

/** The blocks around Slavija, near enough. */
function streets(ctx:Ink,w:number,h:number,colour:string){
  ctx.strokeStyle=colour
  for(const [wide,...p] of [[7,-.05,.72,.30,.58,.62,.66,1.05,.40],[5,.12,-.05,.26,.50,.34,1.05],[6,.52,-.05,.50,.40,.62,.66,.70,1.05],[3,.78,-.05,.74,.55,.92,1.05],[3,-.05,.30,.50,.40,1.05,.16],[3,-.05,.95,.34,.80,.66,.90,1.05,.80]]){
    ctx.lineWidth=wide*w/1024;ctx.beginPath()
    for(let i=0;i<p.length;i+=2)ctx.lineTo(p[i]*w,p[i+1]*h)
    ctx.stroke()
  }
}

/** Instruments of a car from Žika's yard. The hands in the dials are part of the model. */
export class Cluster{
  private panel
  private middle
  private look
  private travelled=0
  private code=''
  private stamp=''
  constructor(root:T.Group,private shape:Shape){
    const c=shape.cluster!,[x,y,z]=c.at,[mx,my,mw,mh]=c.middle
    this.look=looks[c.look]
    this.panel=screen(root,'Instruments',c.size[0],c.size[1],1024,[x,y,z+.0008])
    this.middle=screen(root,'Speed and gear',mw,mh,256,[x+mx,y+my,z+.0016])
  }
  update(s:YugoState){
    this.travelled+=Math.abs(s.speed)*(s.dt||0)
    const counter=(this.shape.wheelbase*31337|0)+Math.floor(this.travelled/100)
    const code=[counter,+s.lights,+!!s.handbrake,+!!s.stalled,+!!s.highBeam].join()
    if(code!==this.code){this.code=code;this.drawPanel(s,counter)}
    const kph=Math.min(999,Math.round(Math.abs(s.speed)*3.6)),g=s.gear??1
    const gear=g<0?'R':g===0?'N':String(g),mode=s.transmission==='auto'?'A':'M'
    const clutch=(s.clutch||0)>.65&&s.transmission==='clutch'
    const ready=mode==='M'&&!s.shifting&&(s.clutch||0)<.15&&!s.stalled
    const cue=!ready?0:g===0||g>0&&g<gearsOf(this.shape.id)&&s.rpm>5400?1:g>1&&s.rpm<1280?-1:0
    const stamp=[kph,mode,gear,cue,clutch,!!s.stalled].join()
    if(stamp!==this.stamp){this.stamp=stamp;this.drawMiddle(kph,mode,gear,cue,clutch,!!s.stalled)}
  }
  private drawPanel(s:YugoState,odometer:number){
    const {ctx,texture}=this.panel,k=this.look,{width:w,height:h}=ctx.canvas,c=this.shape.cluster!,scale=w/c.size[0],mm=scale/1000
    const back=ctx.createLinearGradient(0,0,0,h)
    back.addColorStop(0,k.back[0]);back.addColorStop(1,k.back[1])
    ctx.fillStyle=back;ctx.fillRect(0,0,w,h)
    if(k.map)streets(ctx,w,h,k.map)
    c.dials.forEach(([x,y,r],i)=>{
      ctx.save();ctx.translate(w/2+x*scale,h/2-y*scale)
      dial(ctx,k,r*scale,mm,!!i,!!s.lights,odometer,dialEnd(this.shape.id))
      ctx.restore()
    })
    // Warning lamps under the display in the middle.
    const row=h/2-(c.middle[1]-c.middle[3]/2)*scale+7.2*mm
    ctx.lineWidth=.9*mm;ctx.textAlign='center';ctx.textBaseline='middle'
    const lamp=(x:number,on:boolean,colour:string,draw:()=>void)=>{
      ctx.save();ctx.translate(w/2+x*mm,row)
      ctx.strokeStyle=ctx.fillStyle=on?colour:'#25272b'
      if(on){ctx.shadowColor=colour;ctx.shadowBlur=3*mm}
      draw();ctx.restore()
    }
    const beam=(high:boolean)=>()=>{
      ctx.beginPath();ctx.arc(1*mm,0,2.6*mm,-Math.PI/2,Math.PI/2);ctx.closePath();ctx.stroke()
      for(const y of [-1.7,0,1.7]){ctx.beginPath();ctx.moveTo(-.6*mm,y*mm);ctx.lineTo(-3.6*mm,(high?y:y+.9)*mm);ctx.stroke()}
    }
    lamp(-12,!!s.lights&&!s.highBeam,'#58e08a',beam(false))
    lamp(12,!!s.highBeam,'#4f9dff',beam(true))
    lamp(0,!!s.handbrake||!!s.stalled,'#ff4430',()=>{
      ctx.beginPath();ctx.arc(0,0,3*mm,0,7);ctx.stroke()
      ctx.font=`bold ${4.2*mm}px Arial,sans-serif`;ctx.fillText(s.stalled?'!':'P',0,.3*mm)
    })
    texture.needsUpdate=true
  }
  private drawMiddle(kph:number,mode:string,gear:string,cue:number,clutch:boolean,stalled:boolean){
    const {ctx,texture}=this.middle,k=this.look,{width:w,height:h}=ctx.canvas,m=k.middle
    ctx.fillStyle=m.back;ctx.fillRect(0,0,w,h)
    ctx.textAlign='center';ctx.textBaseline='middle'
    ctx.fillStyle=m.ink
    const tall=Math.min(h*.44,w*.60)
    ctx.font=font({...k,font:k.font.replace('Georgia,serif','Arial,sans-serif')},tall)
    ctx.fillText(String(kph),w/2,h*.27,w*.96)
    ctx.fillStyle=m.dim;ctx.font=`bold ${tall*.27}px Arial,sans-serif`
    ctx.fillText('km/h',w/2,h*.27+tall*.62)
    ctx.fillRect(w*.10,h*.60,w*.80,2)
    ctx.font=`bold ${tall*.42}px Arial,sans-serif`
    ctx.fillStyle=stalled?'#ff5334':clutch?'#8effa0':m.dim
    ctx.fillText(mode,w*.26,h*.81)
    ctx.font=`bold ${tall*.78}px Arial,sans-serif`
    ctx.fillStyle=stalled?'#ff5334':k.tint
    ctx.fillText(gear,w*.54,h*.81)
    if(stalled)ctx.fillText('!',w*.82,h*.81)
    else if(cue){
      const u=tall*.012
      ctx.fillStyle=cue>0?'#7dfa62':'#ffb347'
      ctx.save();ctx.translate(w*.82,h*.80);ctx.scale(u,u*cue)
      ctx.beginPath();for(const [x,y] of [[-20,2],[0,-26],[20,2],[8,2],[8,26],[-8,26],[-8,2]])ctx.lineTo(x,y)
      ctx.fill();ctx.restore()
    }
    texture.needsUpdate=true
  }
  dispose(){this.panel.dispose();this.middle.dispose()}
}

type Card=(ctx:Ink,w:number,h:number,k:Look,station:string,tuning:number)=>void
const panel=(ctx:Ink,x:number,y:number,w:number,h:number,r:number,fill:string)=>{ctx.fillStyle=fill;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()}
const cards:Record<string,Card>={
  /** Map on the left, music and the weather on the right. */
  map(ctx,w,h,k,station,tuning){
    ctx.fillStyle='#0c1116';ctx.fillRect(0,0,w,h)
    const m=w*.60
    ctx.save();ctx.beginPath();ctx.rect(0,0,m,h);ctx.clip()
    ctx.fillStyle='#141c22';ctx.fillRect(0,0,m,h)
    // Parks and the bend of the Sava.
    ctx.fillStyle='#17301f';ctx.fillRect(m*.56,h*.06,m*.18,h*.26);ctx.fillRect(m*.30,h*.70,m*.20,h*.20)
    ctx.strokeStyle='#1d4a66';ctx.lineWidth=h*.17;ctx.beginPath();ctx.moveTo(-9,h*.42);ctx.quadraticCurveTo(m*.13,h*.30,m*.07,-h*.1);ctx.stroke()
    ctx.scale(m/w,1);streets(ctx,w,h,'#4a5862');ctx.scale(w/m,1)
    ctx.strokeStyle=k.tint;ctx.lineWidth=h*.030;ctx.lineJoin='round'
    ctx.beginPath();for(const [x,y] of [[.62,1.05],[.62,.66],[.50,.40],[.51,-.05]])ctx.lineTo(x*m,y*h)
    ctx.stroke()
    ctx.translate(m*.605,h*.70);ctx.fillStyle='#ffffff'
    ctx.beginPath();for(const [x,y] of [[0,-.10],[.065,.08],[0,.04],[-.065,.08]])ctx.lineTo(x*h,y*h)
    ctx.fill();ctx.restore()
    ctx.textBaseline='middle';ctx.textAlign='left'
    panel(ctx,h*.05,h*.05,h*.82,h*.17,h*.04,'#0b0f13dd')
    ctx.fillStyle='#ffffff';ctx.font=`bold ${h*.085}px Arial,sans-serif`;ctx.fillText('Beograd  50',h*.11,h*.137)
    const x=m+h*.06,wide=w-x-h*.06
    panel(ctx,x,h*.06,wide,h*.54,h*.05,'#1a2026')
    panel(ctx,x+h*.05,h*.12,h*.19,h*.19,h*.03,k.tint)
    ctx.fillStyle='#0c1014';ctx.font=`bold ${h*.13}px Arial,sans-serif`;ctx.textAlign='center';ctx.fillText('♪',x+h*.145,h*.222)
    ctx.textAlign='left';ctx.fillStyle='#8f9aa3';ctx.font=`${h*.066}px Arial,sans-serif`;ctx.fillText(station?'FM':'Radio off',x+h*.29,h*.16)
    ctx.fillStyle='#ffffff';ctx.font=`bold ${h*.082}px Arial,sans-serif`;ctx.fillText(station||'—',x+h*.05,h*.405,wide-h*.10)
    ctx.fillStyle='#39434b';ctx.fillRect(x+h*.05,h*.50,wide-h*.10,h*.016)
    ctx.fillStyle=k.tint;ctx.fillRect(x+h*.05,h*.50,(wide-h*.10)*(station?tuning:0),h*.016)
    panel(ctx,x,h*.65,wide,h*.29,h*.05,'#1a2026')
    ctx.fillStyle='#ffffff';ctx.font=`${h*.13}px Arial,sans-serif`;ctx.fillText('21°',x+h*.06,h*.80)
    ctx.fillStyle='#ffc84a';ctx.beginPath();ctx.arc(x+wide-h*.15,h*.795,h*.06,0,7);ctx.fill()
  },
  /** Two zones, the fan and the seats. */
  climate(ctx,w,h,k){
    ctx.fillStyle='#090b0d';ctx.fillRect(0,0,w,h)
    ctx.textAlign='center';ctx.textBaseline='middle'
    for(const x of [.13,.87]){
      ctx.fillStyle='#ffffff';ctx.font=`${h*.34}px Arial,sans-serif`;ctx.fillText('21,5',x*w,h*.36)
      const g=ctx.createLinearGradient((x-.09)*w,0,(x+.09)*w,0);g.addColorStop(0,'#3d8fe0');g.addColorStop(1,'#e8412e')
      ctx.fillStyle=g;ctx.fillRect((x-.09)*w,h*.64,w*.18,h*.045)
      ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc((x+.01)*w,h*.662,h*.055,0,7);ctx.fill()
    }
    ;['AUTO','A/C','MAX','REAR'].forEach((t,i)=>{
      const x=w*(.265+.120*i)
      panel(ctx,x,h*.16,w*.108,h*.32,h*.05,i?'#1a1e22':'#2b1512')
      ctx.fillStyle=i?'#cfd6db':k.tint;ctx.font=`bold ${h*.115}px Arial,sans-serif`;ctx.fillText(t,x+w*.054,h*.325)
    })
    for(let i=0;i<7;i++){ctx.fillStyle=i<3?k.tint:'#30363b';const t=h*(.10+.035*i);ctx.fillRect(w*(.37+.038*i),h*.80-t,w*.026,t)}
  },
  /** One line of shortcuts. */
  keys(ctx,w,h,k){
    ctx.fillStyle='#070a0b';ctx.fillRect(0,0,w,h)
    ctx.textAlign='center';ctx.textBaseline='middle'
    ;['21°','Radio','Mapa','Tel','21°'].forEach((t,i)=>{
      panel(ctx,w*(.012+.196*i),h*.10,w*.186,h*.80,h*.12,i===2?'#11382c':'#14191b')
      ctx.fillStyle=i===2?k.tint:'#dfe7e4';ctx.font=`bold ${h*.34}px Arial,sans-serif`;ctx.fillText(t,w*(.105+.196*i),h*.52)
    })
  },
  /** For the passengers, in the backs of the front seats. */
  rear(ctx,w,h,k){
    const g=ctx.createLinearGradient(0,0,w,h);g.addColorStop(0,'#1a2029');g.addColorStop(1,'#090b0f')
    ctx.fillStyle=g;ctx.fillRect(0,0,w,h)
    ctx.textBaseline='middle';ctx.textAlign='left'
    ctx.fillStyle='#ffffff';ctx.font=`${h*.14}px Arial,sans-serif`;ctx.fillText('Dobro došli',w*.07,h*.24)
    ctx.fillStyle=k.tint;ctx.font=`bold ${h*.075}px Arial,sans-serif`;ctx.fillText('ŽUTA SMENA · TAXI',w*.07,h*.40)
    ;['Muzika','Klima','Mapa'].forEach((t,i)=>{
      const x=w*(.07+.295*i)
      panel(ctx,x,h*.56,w*.265,h*.31,h*.05,'#232b36')
      ctx.fillStyle='#dfe5ec';ctx.font=`${h*.085}px Arial,sans-serif`;ctx.fillText(t,x+w*.03,h*.76)
      panel(ctx,x+w*.03,h*.62,h*.06,h*.06,h*.02,k.tint)
    })
  },
  /** The green trip computer of an older car. */
  lcd(ctx,w,h,k,station){
    ctx.fillStyle='#1a2a12';ctx.fillRect(0,0,w,h)
    ctx.fillStyle=k.middle.ink;ctx.textBaseline='middle'
    ctx.font=`bold ${h*.42}px monospace`
    ctx.textAlign='left';ctx.fillText('21,5°C',w*.04,h*.30)
    ctx.textAlign='right';ctx.fillText('6,2 l',w*.96,h*.30)
    ctx.textAlign='left';ctx.font=`bold ${h*.34}px monospace`;ctx.fillText((station||'AUTO CHECK OK').toUpperCase(),w*.04,h*.76,w*.92)
  }
}

/** Everything else that lights up on the dash, on one canvas and in one draw call. */
export class Screens{
  readonly mesh:T.Mesh<T.BufferGeometry,T.MeshPhysicalMaterial>
  private ctx:Ink
  private texture:T.CanvasTexture
  /** Pictures on the canvas from the top down. Two displays may show the same one. */
  private rows:{kind:string;y:number;h:number}[]=[]
  constructor(root:T.Group,private shape:Shape){
    const canvas=document.createElement('canvas'),list=shape.screens??[]
    canvas.width=768;canvas.height=0
    for(const {kind,size} of list){
      if(this.rows.some(r=>r.kind===kind))continue
      const h=Math.round(768*size[1]/size[0])
      this.rows.push({kind,y:this.rows.reduce((y,r)=>y+r.h,0),h})
    }
    canvas.height=this.rows.reduce((y,r)=>y+r.h,0)
    this.ctx=canvas.getContext('2d',{alpha:false})!
    this.texture=new T.CanvasTexture(canvas)
    this.texture.colorSpace=T.SRGBColorSpace;this.texture.anisotropy=4
    const g=new T.BufferGeometry(),pos:number[]=[],normal:number[]=[],uv:number[]=[],index:number[]=[]
    const p=new T.Vector3(),turn=new T.Quaternion(),axis=new T.Vector3()
    list.forEach((s,i)=>{
      turn.setFromEuler(new T.Euler(-s.tilt,s.yaw,0,'XYZ'))
      axis.set(0,0,1).applyQuaternion(turn)
      for(const [u,v] of [[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]]){
        p.set(u*s.size[0],v*s.size[1],0).applyQuaternion(turn)
        pos.push(p.x+s.at[0],p.y+s.at[1],p.z+s.at[2]);normal.push(axis.x,axis.y,axis.z)
        const row=this.rows.find(r=>r.kind===s.kind)!
        uv.push(u+.5,1-(row.y+(.5-v)*row.h)/canvas.height)
      }
      index.push(4*i,4*i+1,4*i+2,4*i,4*i+2,4*i+3)
    })
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index)
    this.mesh=new T.Mesh(g,instrumentGlass(this.texture))
    this.mesh.name='Displays'
    root.add(this.mesh)
    this.radio('',0)
  }
  radio(station:string,tuning:number){
    const {ctx}=this,k=lookOf(this.shape)
    for(const {kind,y,h} of this.rows){
      ctx.save();ctx.beginPath();ctx.rect(0,y,768,h);ctx.clip();ctx.translate(0,y)
      cards[kind](ctx,768,h,k,station,tuning)
      ctx.restore()
    }
    this.texture.needsUpdate=true
  }
  dispose(){this.mesh.removeFromParent();this.mesh.geometry.dispose();this.mesh.material.dispose();this.texture.dispose()}
}
