import * as T from 'three'
import {Builder,type P,type UV} from './mesh'
import {enamel} from './city-surfaces'
import type {Palette} from './materials'
import {random} from './geo'
import type {Zone} from './city-things/zones'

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
      }else if(kind==='taxi'){
        c.fillStyle='#0d4b9a';c.fillRect(0,0,64,64);c.fillStyle='white';c.fillRect(8,8,48,48);c.fillStyle='#17191c';c.font='bold 21px Arial';c.fillText('TAXI',32,33,44)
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
  /** Draw a print of any shape in its own units; the slot stretches it. */
  private sheet(label:string,w:number,h:number,draw:(c:Ctx)=>void){
    return this.slot(label,c=>{c.scale(256/w,64/h);c.textAlign='center';c.textBaseline='middle';draw(c)})
  }
  /** One of the two narrow blades of a street corner. */
  blade(name:string){
    return this.slot('blade'+name,c=>{
      c.fillStyle='#1d2a6b';c.fillRect(0,0,256,64);c.strokeStyle='#c9cee2';c.lineWidth=1.6;c.strokeRect(3,4,250,56)
      c.textAlign='center';c.textBaseline='middle';c.fillStyle='#f4f5f8'
      // Capitals only at the start of a word, as on the plates.
      const local=cyril(name).toLowerCase().replace(/(^|\s)\S/g,v=>v.toUpperCase())
      c.font='600 27px Arial';c.fillText(local,128,22,232);c.font='600 18px Arial';c.fillText(name,128,46,226)
    })
  }
  /** Stop name on the narrow strip at the edge of a shelter roof. */
  stopName(name:string){
    return this.sheet('stop'+name,256,32,c=>{
      c.fillStyle='#1f4fa0';c.fillRect(0,0,256,32);c.fillStyle='#fff'
      c.font='bold 18px Arial';c.fillText(name,128,17,244)
    })
  }
  bus(){
    return this.sheet('bus',64,96,c=>{
      c.fillStyle='#e9edf0';c.fillRect(0,0,64,96);c.fillStyle='#1f4fa0';c.fillRect(1.5,1.5,61,93)
      c.fillStyle='#f6f7f4';c.fillRect(11,14,42,40)
      c.fillStyle='#1b1d20';c.beginPath();c.roundRect(15,24,34,19,3);c.fill()
      for(const x of [22,42]){c.beginPath();c.arc(x,44,3.4,0,7);c.fill()}
      c.fillStyle='#f6f7f4';for(let i=0;i<5;i++)c.fillRect(17.5+i*6.1,27,4.6,6.5)
      c.font='bold 12px Arial';c.fillText('BUS',32,71);c.fillRect(14,82,36,1.6)
    })
  }
  timetable(){
    return this.sheet('timetable',50,78,c=>{
      c.fillStyle='#f1f0ea';c.fillRect(0,0,50,78);c.fillStyle='#1f4fa0';c.fillRect(0,0,50,9)
      c.fillStyle='#3c4148'
      for(let i=0;i<14;i++)for(let j=0;j<6;j++)if((i*7+j*5)%11)c.fillRect(4+j*7.3,13+i*4.4,5,1.7)
      c.fillStyle='#c23b30';c.fillRect(4,74,30,1.6)
    })
  }
  /** Hatch of a kiosk: shelves of papers and sweets in its own light. */
  press(){
    return this.sheet('press',224,124,c=>{
      c.fillStyle='#17191c';c.fillRect(0,0,224,124)
      const inks=['#c9402f','#e9e2cd','#2d6f9e','#e2b33c','#4d8d5b','#efece4','#7c4a86','#d9793a']
      for(let row=0;row<4;row++){
        c.fillStyle='#fff1cf';c.fillRect(3,3+row*30,218,2)
        for(let i=0;i<17;i++){
          const k=(i*5+row*3+(i*row)%4)%8,h=row<2?22:13+(i*7+row)%8
          c.fillStyle=inks[k];c.fillRect(5+i*12.7,30+row*30-h,11.2,h-1);c.fillStyle=inks[(k+3)%8];c.fillRect(6.4+i*12.7,30+row*30-h*.7,8,h*.24)
        }
      }
    })
  }
  fridge(){
    return this.sheet('fridge',58,136,c=>{
      c.fillStyle='#2a2d30';c.fillRect(0,0,58,136);c.fillStyle='#cfd9dc';c.fillRect(3,3,52,130)
      const inks=['#b3262b','#e8892e','#2f7f52','#3b3f44','#d9c23a','#4a86b5']
      for(let row=0;row<5;row++){
        c.fillStyle='#8f9a9e';c.fillRect(3,28+row*26,52,1.6)
        for(let i=0;i<7;i++){c.fillStyle=inks[(row*2+(i>>1))%6];c.fillRect(5+i*7.1,10+row*26,5.6,18);c.fillRect(6.9+i*7.1,6+row*26,1.8,5)}
      }
      c.fillStyle='rgba(255,255,255,.18)';c.beginPath();c.moveTo(10,3);c.lineTo(24,3);c.lineTo(4,133);c.lineTo(3,133);c.fill()
    })
  }
  /** Reflecting corner mark of a street container. */
  stripes(){
    return this.sheet('stripes',10,42,c=>{
      c.fillStyle='#ece8df';c.fillRect(0,0,10,42);c.fillStyle='#c4252c'
      for(let y=-10;y<42;y+=14){c.beginPath();c.moveTo(0,y+10);c.lineTo(10,y);c.lineTo(10,y+7);c.lineTo(0,y+17);c.fill()}
    })
  }
  /** Spray and stickers on bare ground: the paint is all there is. */
  tag(type:number){
    return this.sheet('tag'+type,180,90,c=>{
      const rng=random(type*911+37),ink=['#1c1d22','#e9e7e2','#2b5fa8','#8e2f3f','#1c1d22','#d8d5cd','#3f7a55','#6a3f86'][type]
      c.strokeStyle=ink;c.lineCap=c.lineJoin='round'
      if(type%4===3){
        for(let i=0;i<7;i++){
          c.fillStyle=['#e8e4da','#d9b33a','#b3322c','#2f5f86','#e8e4da'][i%5];c.save();c.translate(20+rng()*140,14+rng()*62);c.rotate(rng()-.5)
          c.fillRect(-13,-8,26,16);c.fillStyle='#2a2c30';c.fillRect(-9,-3,18,2.4);c.fillRect(-9,2,12,2);c.restore()
        }
        return
      }
      // Invented words, every letter thrown at its own angle and size.
      const word=['KRES','ZOLA','ONE7','','MRAK','TUFO','ŽILE',''][type],fat=type%2===1,w=156/word.length
      c.lineWidth=fat?13:2.5;c.strokeStyle=fat?'#26282d':ink;c.fillStyle=ink
      for(const edge of [true,false])for(let i=0;i<word.length;i++){
        const go=random(type*77+i*13),size=fat?64+go()*14:50+go()*24
        c.save();c.translate(12+w*(i+.5),46+(go()-.5)*12);c.transform(1,(go()-.5)*.3,-.2-go()*.25,1,0,0);c.font=`${fat?'bold':'italic'} ${size}px ${fat?'Arial Black, Arial':'Chalkduster, Segoe Print, Comic Sans MS, cursive'}`
        if(edge)c.strokeText(word[i],0,0,w*1.4);else c.fillText(word[i],0,0,w*1.4)
        c.restore()
      }
      if(!fat){c.lineWidth=4;c.beginPath();c.moveTo(14,80);c.quadraticCurveTo(90,66,168,78);c.stroke()}
    })
  }
  /** Tall plate under the P: the zone, its limit and how to pay. */
  zone(z:Zone){
    return this.sheet('zone'+z.name+z.color,60,90,c=>{
      const pale=z.color==='#f2f2ee',ink=pale?'#23262b':'#fff'
      c.fillStyle=pale?'#23262b':'#f4f3ee';c.fillRect(0,0,60,90);c.fillStyle=z.color;c.fillRect(1.5,1.5,57,87)
      c.fillStyle=ink;c.font='bold 11.5px Arial';c.fillText(z.name,30,13,52)
      c.fillRect(6,22,48,1.2)
      for(const [y,w] of [[29,40],[35,46],[41,34]])c.fillRect(30-w/2,y,w,2.2)
      c.fillStyle='#f6f5f0';c.fillRect(6,50,48,17);c.fillStyle='#23262b';c.font='bold 11px Arial';c.fillText(z.sms,30,59,44)
      c.fillStyle=ink;c.fillRect(10,74,40,2.2);c.fillRect(14,80,32,2.2)
    })
  }
  /** Large hoarding on a single post. The advertisers are made up. */
  hoarding(type:number){
    return this.sheet('hoarding'+type,128,96,c=>{
      const [ground,band,ink,top,main,foot]=[
        ['#c8232c','#8e1219','#fff6e4','DOMAĆA KAFA','JUTRO','miriše cela zgrada'],
        ['#f4d03a','#1c2b52','#1c2b52','SALON NAMEŠTAJA','−40%','samo do nedelje'],
        ['#12508f','#0b3157','#ffffff','MREŽA DUNAV','5G ZOVI','999 din mesečno'],
        ['#f3efe4','#2f7a45','#205c33','MLEKARA ŠUMADIJA','KAJMAK','kao kod babe'],
        ['#171a20','#e0702a','#ffffff','PLJESKAVICA','2 km ↑','otvoreno 00–24'],
        ['#dfe9ee','#d2463c','#1d2733','STAN NA KREDIT','PITAJ NAS','useljivo odmah']
      ][type%6]
      c.fillStyle=ground;c.fillRect(0,0,128,96);c.fillStyle=band;c.fillRect(0,74,128,22)
      c.fillStyle=ink;c.font='bold 12px Arial';c.fillText(top,64,15,118)
      c.font='bold 34px Arial';c.fillText(main,64,46,118)
      c.fillStyle=type%6===4?'#171a20':'#fff';c.font='bold 11px Arial';c.fillText(foot,64,85,116)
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
