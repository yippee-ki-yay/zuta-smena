import * as T from 'three'
import type { YugoState } from '../yugo'
import {instrumentGlass} from './coachwork'

// The panels share the needle pivots and the smoked bezel in scripts/yugo.py.
// No screen-space layout: a glance, camera change or bent body moves them with the car.
function glass(root:T.Group, name:string, shape:T.BufferGeometry, x:number,y:number,z:number, wide=false){
  const canvas=document.createElement('canvas')
  canvas.width=wide?640:512
  canvas.height=wide?144:512
  const ctx=canvas.getContext('2d',{alpha:false})!
  const texture=new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace
  texture.anisotropy=4
  const surface=new T.Mesh(shape,instrumentGlass(texture))
  surface.position.set(x,y,z)
  surface.name=name
  root.add(surface)
  return {ctx,texture,dispose(){surface.removeFromParent();surface.geometry.dispose();surface.material.dispose();texture.dispose()}}
}

type Ink=CanvasRenderingContext2D
const digits=[0x3f,0x06,0x5b,0x4f,0x66,0x6d,0x7d,0x07,0x7f,0x6f]

function sevenSegment(ctx:Ink,x:number,n:number,lit:string){
  ctx.save()
  ctx.transform(1,0,-.047,1,x+3,15)
  const mask=digits[n]||0
  for(let i=0;i<7;i++){
    const on=!!(mask&(1<<i))
    ctx.fillStyle=on?lit:'#311c11'
    ctx.shadowBlur=on?10:0
    const flat=i%3===0
    const px=flat?33:i<3?60:6
    const py=flat?(i===0?6:i===3?108:57):i===1||i===5?31.5:82.5
    ctx.beginPath()
    for(const [a,b] of [[-24,0],[-17,-6.7],[17,-6.7],[24,0],[17,6.7],[-17,6.7]]){
      ctx.lineTo(px+(flat?a:b),py+(flat?b:a))
    }
    ctx.fill()
  }
  ctx.restore()
}

function led(ctx:Ink,speed:number,mode:string,gear:string,cue:number,lit:string,clutch:boolean,stalled:boolean){
  ctx.save()
  const bg=ctx.createLinearGradient(0,0,0,144)
  bg.addColorStop(0,'#2c201b');bg.addColorStop(.49,'#170e0a');bg.addColorStop(.5,'#100c08');bg.addColorStop(1,'#1e120b')
  ctx.fillStyle=bg;ctx.fillRect(0,0,640,144)
  ctx.fillStyle='#4b3629';ctx.fillRect(358,18,4,108)
  ctx.shadowColor='#fd560d'
  for(let i=0;i<3;i++){
    const value=Math.floor(speed/10**i)
    sevenSegment(ctx,162-i*73,i&&value===0?-1:value%10,lit)
  }
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=lit
  ctx.font='bold 39px Arial,sans-serif';ctx.fillText('km/h',294,92,106)
  ctx.shadowBlur=8
  ctx.font='bold 67px Arial,sans-serif'
  ctx.fillStyle=stalled?'#ff5334':clutch?'#baffbe':lit
  ctx.fillText(mode,408,80)
  ctx.font='bold 128px Arial,sans-serif'
  ctx.fillText(gear,496,79,88)
  if(cue||stalled){
    ctx.fillStyle=stalled?'#ff4421':cue>0?'#bfff87':lit
    ctx.shadowColor=cue>0?'#76fb51':'#ff492a'
    if(stalled)ctx.fillText('!',591,79)
    else {
      ctx.translate(588,72);ctx.scale(1,cue)
      ctx.beginPath();ctx.moveTo(-36,2);ctx.lineTo(0,-45);ctx.lineTo(36,2)
      ctx.lineTo(12,2);ctx.lineTo(12,43);ctx.lineTo(-12,43);ctx.lineTo(-12,2)
      ctx.closePath();ctx.fill()
    }
  }
  ctx.restore()
}

function scale(ctx:Ink,rpm:boolean,lights:boolean,odometer:number,brake:boolean,stalled:boolean,high=false){
  ctx.save();ctx.translate(256,256)
  const face=ctx.createRadialGradient(0,-25,0,0,0,256)
  face.addColorStop(0,lights?'#201611':'#222326')
  face.addColorStop(.89,lights?'#17120c':'#111215')
  face.addColorStop(1,'#060507')
  ctx.fillStyle=face;ctx.fillRect(-256,-256,512,512)
  const white=lights?'#ffcb86':'#fff9e5'
  ctx.textAlign='center';ctx.textBaseline='middle'
  const total=rpm?28:32
  for(let i=0;i<=total;i++){
    const angle=-2.30+4.60*i/total
    const major=i%4===0
    const length=major?33:i%2?15:22
    ctx.fillStyle=rpm&&i>=24?'#ff5426':white
    ctx.save();ctx.rotate(angle)
    const width=major?8:5
    ctx.fillRect(-width/2,-246,width,length)
    ctx.restore()
    if(major){
      ctx.font='bold '+(rpm?57:52)+'px Arial,sans-serif'
      ctx.fillText(String(rpm?i/4:i*5),174*Math.sin(angle),-174*Math.cos(angle)+3,83)
    }
  }
  ctx.fillStyle=white
  ctx.font='bold 36px Arial,sans-serif'
  ctx.fillText(rpm?'×1000':'km/h',0,-82)
  if(rpm){
    ctx.font='bold 29px Arial,sans-serif'
    ctx.fillText('RPM',0,-49)
    ctx.lineWidth=7
    ctx.strokeStyle=ctx.fillStyle=brake||stalled?'#ff5131':'#452121'
    ctx.beginPath();ctx.arc(0,79,30,0,Math.PI*2);ctx.stroke()
    for(const a of [0,Math.PI]){
      ctx.beginPath();ctx.arc(0,79,44,a-.83,a+.83);ctx.stroke()
    }
    ctx.font='bold 51px Arial,sans-serif'
    ctx.fillText(stalled?'!':'P',0,83)
    if(lights||high){
      ctx.strokeStyle=high?'#58adff':'#6ade9c'
      if(high){ctx.shadowColor='#067efa';ctx.shadowBlur=12}
      ctx.beginPath();ctx.arc(83,61,21,-Math.PI/2,Math.PI/2);ctx.closePath();ctx.stroke()
      for(let y=44;y<88;y+=16){ctx.beginPath();ctx.moveTo(71,y);ctx.lineTo(48,high?y:y+7);ctx.stroke()}
    }
  }else{
    const counter=String(odometer%1000000).padStart(6,'0')
    ctx.fillStyle='#494545';ctx.fillRect(-98,40,196,55)
    ctx.font='bold 42px monospace'
    for(let i=0;i<6;i++){
      ctx.fillStyle=i===5?white:'#09090a'
      ctx.fillRect(-95+i*32,43,30,49)
      ctx.fillStyle=i===5?'#261e17':white
      ctx.fillText(counter[i],-80+i*32,69)
    }
  }
  ctx.restore()
}

export class Instruments{
  private needleFace
  private tachFace
  private display
  private travelled=0
  private lastCount=-1
  private lastTach=-1
  private lastDisplay=''
  constructor(root:T.Group){
    this.needleFace=glass(root,'Speedometer',new T.CircleGeometry(.0581,80),-.420,.754,-.4228)
    this.tachFace=glass(root,'Tachometer',new T.CircleGeometry(.0581,80),-.273,.754,-.4228)
    this.display=glass(root,'Speed and gear',new T.PlaneGeometry(.159,.0358),-.346,.834,-.4149,true)
  }
  update(s:YugoState){
    this.travelled+=Math.abs(s.speed)*(s.dt||0)
    const counter=826450+Math.floor(this.travelled/100)
    const code=2*counter+Number(s.lights)
    if(this.lastCount!==code){
      this.lastCount=code
      scale(this.needleFace.ctx,false,s.lights,counter,false,false)
      this.needleFace.texture.needsUpdate=true
    }
    const warnings=Number(s.lights)+2*Number(!!s.handbrake)+4*Number(!!s.stalled)+8*Number(!!s.highBeam)
    if(this.lastTach!==warnings){
      this.lastTach=warnings
      scale(this.tachFace.ctx,true,s.lights,0,!!s.handbrake,!!s.stalled,!!s.highBeam)
      this.tachFace.texture.needsUpdate=true
    }
    const kph=Math.min(999,Math.round(Math.abs(s.speed)*3.6)),g=s.gear??1
    const gear=g<0?'R':g===0?'N':String(g)
    const mode=s.transmission==='auto'?'A':'M'
    const clutch=(s.clutch||0)>.65&&s.transmission==='clutch'
    const ready=mode==='M'&&!s.shifting&&(s.clutch||0)<.15&&!s.stalled
    const cue=!ready?0:g===0||g>0&&g<4&&s.rpm>5400?1:g>1&&s.rpm<1280?-1:0
    const stamp=`${kph}${mode}${gear}/${cue}/${clutch}/${warnings}/${s.night}`
    if(stamp!==this.lastDisplay){
      this.lastDisplay=stamp
      led(this.display.ctx,kph,mode,gear,cue,s.night?'#ffa541':'#ffc367',clutch,!!s.stalled)
      this.display.texture.needsUpdate=true
    }
  }
  dispose(){this.display.dispose();this.needleFace.dispose();this.tachFace.dispose()}
}
