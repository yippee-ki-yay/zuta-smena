import * as T from 'three'
import {Builder,type P,type UV} from './mesh'
import {enamel} from './city-surfaces'
import type {Palette} from './materials'

const cyrillic:Record<string,string>=Object.fromEntries(Array.from('abcčćdđefghijklmnoprsštu v zž'.replaceAll(' ','')).map((c,i)=>[c,Array.from('абцчћдђефгхијклмнопрсштувзж')[i]]))
export function cyril(text:string){
  return text.toLowerCase().replaceAll('nj','њ').replaceAll('lj','љ').replaceAll('dž','џ').split('').map(c=>cyrillic[c]||c).join('').toUpperCase()
}
type Ctx=CanvasRenderingContext2D
export class Signs {
  private canvas=document.createElement('canvas')
  private ctx=this.canvas.getContext('2d')!
  private cache=new Map<string,UV>()
  texture:T.CanvasTexture
  material:T.MeshStandardMaterial
  constructor(palette:Palette){
    this.canvas.width=this.canvas.height=2048
    this.texture=new T.CanvasTexture(this.canvas)
    this.texture.colorSpace=T.SRGBColorSpace
    this.texture.anisotropy=4
    this.material=enamel(palette,this.texture)
  }
  slot(label:string,draw:(c:Ctx)=>void):UV {
    const old=this.cache.get(label)
    if(old)return old
    const i=this.cache.size
    if(i>=256)return this.cache.values().next().value!
    const x=(i%8)*256,y=(i>>3)*64,c=this.ctx
    this.texture.needsUpdate=true
    c.save();c.translate(x,y);c.beginPath();c.rect(0,0,256,64);c.clip();draw(c);c.restore()
    const uv:UV=[(x+1)/2048,1-(y+63)/2048,(x+255)/2048,1-(y+1)/2048]
    this.cache.set(label,uv)
    return uv
  }
  finish(){
    const h=Math.max(64,Math.ceil(this.cache.size/8)*64)
    const cropped=document.createElement('canvas')
    cropped.width=2048;cropped.height=h
    cropped.getContext('2d')!.drawImage(this.canvas,0,0)
    this.canvas.width=0
    this.texture.image=cropped
    this.texture.repeat.y=2048/h
    this.texture.offset.y=1-2048/h
    this.texture.needsUpdate=true
    this.material.userData.local=[this.texture]
    return this.material
  }
  taxiZone(){
    return this.slot('vozi:limit',c=>{
      c.fillStyle='#ffd44d';c.fillRect(0,0,256,64)
      c.strokeStyle=c.fillStyle='#172330';c.lineWidth=3
      c.beginPath();c.roundRect(5,5,246,54,5);c.stroke()
      for(let i=0;i<4;i++)for(let j=0;j<4;j++)if((i+j)%2===0)c.fillRect(16+i*10,12+j*10,10,10)
      c.textAlign='center';c.textBaseline='middle'
      c.font='bold 26px Arial';c.fillText('КРАЈ ЗОНЕ',153,24,172)
      c.font='bold 14px Arial';c.fillText('KRAJ ZONE  •  TAXI',153,46,177)
    })
  }
  board(title:string,kind='street'){
    const cap=kind==='street'?cyril(title):title.toUpperCase()
    return this.slot(kind+cap,c=>{
      const bus=kind==='bus',notice=kind==='notice',yellow=kind==='direction'
      const bg=bus?'#003878':yellow?'#ffc92b':notice?'#a02c25':'#1b486e'
      const fg=yellow?'#141821':'#fffff6'
      c.fillStyle=bg;c.fillRect(0,0,256,64)
      c.strokeStyle=fg;c.lineWidth=2.1;c.strokeRect(5,5,246,54)
      c.textAlign='center';c.textBaseline='middle';c.fillStyle=fg
      c.font='bold 25px Arial'
      if(yellow){
        c.font='bold 41px Arial';c.fillText('↑',24,32)
        c.font='bold 22px Arial';c.fillText(cap,143,23,194)
        c.font='600 12px Arial';c.fillText(cyril(title),143,45,185)
      }else if(bus){
        c.fillStyle='#e12627';c.fillRect(7,8,42,48)
        c.fillStyle=fg;c.font='bold 17px Arial';c.fillText('BG',28,22)
        c.font='bold 12px Arial';c.fillText('BUS',28,40)
        c.font='bold 21px Arial';c.fillText(title,148,24,184)
        c.font='bold 13px Arial';c.fillText(cyril(title),148,44,181)
      }else{
        c.fillText(cap,128,notice?34:25,229)
        if(!notice){c.font='bold 13px Arial';c.fillText(title.toUpperCase(),128,46,229)}
      }
    })
  }
  icon(kind:string):UV{
    return this.slot('icon'+kind,c=>{
      c.save();c.scale(4,1)
      c.textAlign='center';c.textBaseline='middle';c.lineCap='round'
      function circ(color:string,r:number){
        c.beginPath();c.arc(32,32,r,0,Math.PI*2);c.fillStyle=color;c.fill()
      }
      if(kind==='cross'){
        c.fillStyle='#1457a0';c.fillRect(0,0,64,64);c.fillStyle='white'
        c.beginPath();c.moveTo(32,6);c.lineTo(58,54);c.lineTo(6,54);c.fill()
        c.fillStyle='#201f25'
        for(let i=0;i<4;i++)c.fillRect(16+i*10,48,6,3)
        c.beginPath();c.arc(34,22,3.25,0,7);c.fill()
        c.strokeStyle='#18171d';c.lineWidth=3;c.beginPath()
        c.moveTo(24,34);c.lineTo(32,27);c.lineTo(39,32);c.lineTo(41,38)
        c.moveTo(32,27);c.lineTo(29,36);c.lineTo(21,44)
        c.moveTo(29,36);c.lineTo(36,44);c.stroke()
      }else if(kind==='park'){
        c.fillStyle='#0d4b9a';c.fillRect(0,0,64,64);c.fillStyle='white';c.font='bold 56px Arial';c.fillText('P',32,35)
      }else if(kind==='none'){
        circ('#fcfff3',31);circ('#ca2021',30);circ('#134582',24)
        c.lineWidth=5;c.strokeStyle='#cf2421';c.beginPath();c.moveTo(13,13);c.lineTo(51,51);c.moveTo(51,13);c.lineTo(13,51);c.stroke()
      }else if(kind==='entry'){
        circ('#fffaf3',31);circ('#ca2627',29);c.fillStyle='white';c.fillRect(12,27,40,10)
      }else if(kind==='right'){
        circ('#ffffff',31);circ('#1f54a4',29)
        c.fillStyle='#fff';c.font='bold 50px Arial';c.fillText('↘',32,31)
      }else if(kind==='stop'){
        c.fillStyle='#de2426';c.strokeStyle='#fcf8ee';c.lineWidth=3;c.beginPath()
        for(let j=0;j<8;j++){const th=(j+.5)*Math.PI/4;c.lineTo(32+30*Math.cos(th),32+30*Math.sin(th))}
        c.closePath();c.fill();c.stroke()
        c.fillStyle='white';c.font='bold 19px Arial';c.fillText('STOP',32,34,48)
      }else{
        circ('white',31);circ('#d42525',30);circ('white',24)
        c.fillStyle='#242226';c.font='bold 31px Arial';c.fillText(kind,32,35,42)
      }
      c.restore()
    })
  }
  poster(type:number) {
    return this.slot('poster'+type,c=>{
      c.save();c.scale(4,.5)
      const g=c.createLinearGradient(0,0,60,128)
      const colors=[['#163841','#0087a1'],['#ffbd2f','#fd5233'],['#ffefcd','#6fb5b6'],['#0c1423','#85333c']][type%4]
      g.addColorStop(0,colors[0]);g.addColorStop(1,colors[1]);c.fillStyle=g;c.fillRect(0,0,64,128)
      c.textAlign='center';c.fillStyle=type===2?'#29343b':'#fff8ea'
      c.font='bold 9px Arial';c.fillText(['САВА','НОВИ','BEOGRAD','MUZIKA'][type%4],32,21,58)
      c.font='bold 12px Arial';c.fillText(['FEST','TALAS','ПАРК','UŽIVO'][type%4],32,33,57)
      c.fillStyle='#f9ecb5';c.beginPath();c.arc(32,66,19,0,7);c.fill()
      c.fillStyle=colors[0]
      for(let i=0;i<9;i++)c.fillRect(8+5.7*i,65+12*Math.sin(1.78*i),5.2,36)
      c.fillRect(7,87,51,18)
      c.fillStyle='#fff9e7';c.font='bold 6.4px Arial';c.fillText('BEOGRAD',32,115);c.restore()
      c.restore()
    })
  }
}
export function signQuad(b:Builder,x:number,y:number,z:number,w:number,h:number,a:number,uv:UV){
  const dx=Math.cos(a)*w*.5,dz=Math.sin(a)*w*.5
  // Opposite approaches need opposite UVs. Turning a single textured
  // face into a two-sided material mirrors the lettering from the road.
  const bl:P=[x-dx,y-h*.5,z-dz],tl:P=[x-dx,y+h*.5,z-dz]
  const br:P=[x+dx,y-h*.5,z+dz],tr:P=[x+dx,y+h*.5,z+dz]
  const reverse:UV=[uv[2],uv[1],uv[0],uv[3]]
  b.quad(bl,tl,tr,br,0xffffff,0,reverse)
  b.quad(br,tr,tl,bl,0xffffff,0,reverse)
}
