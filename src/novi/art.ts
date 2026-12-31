import * as T from 'three'
import {bloks} from './bloks'
import {random} from '../geo'
import type {UV} from '../mesh'

// Everything painted in the bloks, drawn once on two sheets that all tiles
// share. The lettering, murals and figures are made up for the game.
type Ctx=CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D
const TAU=Math.PI*2

// ---- Ground films and wire mesh. Drawn over the terrain with alpha. ----
const GW=1536,GH=1920
const film=(x:number,y:number,w:number,h:number):UV=>[(x+1)/GW,(y+h-1)/GH,(x+w-1)/GW,(y+1)/GH]
export const films={
  basket:[film(0,0,768,384),film(768,0,768,384),film(768,1152,768,384)],
  half:[film(0,1152,384,384),film(384,1152,384,384)],
  football:[film(0,384,768,384),film(768,384,768,384)],
  tennis:film(0,768,768,384),pitch:film(768,768,768,384),
  mesh:film(0,1536,256,256),net:film(256,1536,128,128),shade:film(256,1664,128,128),
  gravel:film(384,1536,256,256),rubber:film(640,1536,256,256),
  tags:[0,1,2,3,4,5,6,7].map(i=>i<6?film(896+i%2*320,1536+(i>>1)*128,320,128):film((i-6)*320,1792,320,128)),
}
function speckle(c:Ctx,rng:()=>number,w:number,h:number,n:number,colors:string[],size=2){
  for(let i=0;i<n;i++){
    c.fillStyle=colors[i%colors.length]
    const s=.5+rng()*size
    c.fillRect(rng()*w,rng()*h,s,s)
  }
}
/** Tar seams, darker repairs and pale scuffs on an old asphalt court. */
function wear(c:Ctx,rng:()=>number,w:number,h:number,patches=5){
  for(let i=0;i<patches;i++){
    c.fillStyle=i%2?'rgba(28,29,31,.27)':'rgba(190,184,172,.13)'
    c.beginPath();c.ellipse(rng()*w,rng()*h,20+rng()*80,12+rng()*46,rng()*3,0,TAU);c.fill()
  }
  c.lineCap='round'
  for(let i=0;i<patches*2;i++){
    let x=rng()*w,y=rng()*h,a=rng()*TAU
    c.strokeStyle='rgba(20,20,22,.62)';c.lineWidth=.8+rng()*1.1
    c.beginPath();c.moveTo(x,y)
    for(let j=0;j<9;j++){a+=(rng()-.5)*1.2;x+=Math.cos(a)*(9+rng()*18);y+=Math.sin(a)*(9+rng()*18);c.lineTo(x,y)}
    c.stroke()
  }
}
interface Finish {out:string;field:string;key:string;line:string;worn:number}
const finishes:Finish[]=[
  {out:'#5b5853',field:'#625f5a',key:'#6b6257',line:'#dcd8cb',worn:.55},
  {out:'#3f7351',field:'#9c4a3a',key:'#3f7351',line:'#f1eee2',worn:.16},
  {out:'#4c7d62',field:'#3f6f98',key:'#a5503c',line:'#f3f0e6',worn:.2},
]
/** Rub the paint away in patches so that it reads as a used surface. */
function fade(c:Ctx,rng:()=>number,w:number,h:number,amount:number,tint:string){
  c.save();c.globalAlpha=.32;c.fillStyle=tint
  for(let i=0;i<amount*2400;i++)c.fillRect(rng()*w,rng()*h,2+rng()*9,1+rng()*4)
  c.restore()
}
function court(c:Ctx,x:number,y:number,w:number,h:number,seed:number,draw:(rng:()=>number)=>void){
  c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();draw(random(seed));c.restore()
}
/** Baseline end of a basketball court. The basket is at +x from `x`. */
function key(c:Ctx,x:number,mid:number,s:number,dir:number,f:Finish){
  c.fillStyle=f.key
  c.fillRect(Math.min(x,x+dir*5.8*s),mid-2.45*s,5.8*s,4.9*s)
  c.strokeRect(Math.min(x,x+dir*5.8*s),mid-2.45*s,5.8*s,4.9*s)
  c.beginPath();c.arc(x+dir*5.8*s,mid,1.8*s,0,TAU);c.stroke()
  const top=Math.asin(6.6/6.75),bx=x+dir*1.575*s
  c.beginPath()
  c.moveTo(x,mid-6.6*s)
  if(dir>0)c.arc(bx,mid,6.75*s,-top,top);else c.arc(bx,mid,6.75*s,Math.PI+top,Math.PI-top,true)
  c.lineTo(x,mid+6.6*s);c.stroke()
  c.beginPath();c.arc(bx,mid,1.25*s,dir>0?-Math.PI/2:Math.PI/2,dir>0?Math.PI/2:Math.PI*1.5);c.stroke()
}
function basketball(c:Ctx,x:number,y:number,f:Finish,seed:number,half=false){
  const w=half?384:768,h=384
  court(c,x,y,w,h,seed,rng=>{
    // 28 x 15 m of play with the run-off out to the edge of the mapped area.
    const s=half?22.6:24.6,cw=(half?14:28)*s,ch=15*s,ax=half?(w-cw)/2:(w-cw)/2,ay=(h-ch)/2
    c.fillStyle=f.out;c.fillRect(0,0,w,h)
    c.fillStyle=f.field;c.fillRect(ax,ay,cw,ch)
    speckle(c,rng,w,h,9000,['rgba(255,250,240,.09)','rgba(20,22,25,.16)'],2.4)
    c.strokeStyle=f.line;c.lineWidth=2.7
    key(c,ax,h/2,s,1,f)
    if(!half){
      key(c,ax+cw,h/2,s,-1,f)
      c.beginPath();c.moveTo(w/2,ay);c.lineTo(w/2,ay+ch);c.stroke()
      c.beginPath();c.arc(w/2,h/2,1.8*s,0,TAU);c.stroke()
    }
    c.strokeRect(ax,ay,cw,ch)
    fade(c,rng,w,h,f.worn,f.field);wear(c,rng,w,h,f.worn>.4?7:2)
  })
}
function football(c:Ctx,x:number,y:number,turf:boolean){
  court(c,x,y,768,384,turf?51:52,rng=>{
    const w=768,h=384,s=19.2,ax=18,ay=18,bw=w-36,bh=h-36
    c.fillStyle=turf?'#3c6f3b':'#66635d';c.fillRect(0,0,w,h)
    if(turf)for(let i=0;i<12;i+=2){c.fillStyle='rgba(255,255,220,.05)';c.fillRect(i*64,0,64,h)}
    speckle(c,rng,w,h,9000,['rgba(255,250,230,.1)','rgba(15,20,18,.17)'],2.4)
    c.strokeStyle=turf?'#eef0e4':'#d9c56a';c.lineWidth=2.8
    c.strokeRect(ax,ay,bw,bh)
    c.beginPath();c.moveTo(w/2,ay);c.lineTo(w/2,ay+bh);c.stroke()
    c.beginPath();c.arc(w/2,h/2,3*s,0,TAU);c.stroke()
    for(const side of [0,1]){
      const gx=side?ax+bw:ax,d=side?-1:1
      c.beginPath();c.moveTo(gx,h/2-7.5*s*.98)
      c.arc(gx,h/2-1.5*s,6*s,-Math.PI/2,side?Math.PI:0,!!side)
      c.lineTo(gx+d*6*s,h/2+1.5*s)
      c.arc(gx,h/2+1.5*s,6*s,side?Math.PI:0,Math.PI/2,!!side);c.stroke()
      c.fillStyle=turf?'rgba(120,98,62,.5)':'rgba(40,40,42,.3)'
      c.beginPath();c.ellipse(gx+d*26,h/2,34,52,0,0,TAU);c.fill()
    }
    fade(c,rng,w,h,turf?.12:.6,turf?'#3c6f3b':'#66635d');wear(c,rng,w,h,turf?0:7)
  })
}
function tennis(c:Ctx,x:number,y:number){
  court(c,x,y,768,384,61,rng=>{
    const s=21,cx=384,cy=192
    c.fillStyle='#a9593a';c.fillRect(0,0,768,384)
    speckle(c,rng,768,384,9000,['rgba(255,215,180,.13)','rgba(70,25,10,.13)'],3)
    c.strokeStyle='#f0e8dc';c.lineWidth=2.6
    c.strokeRect(cx-11.885*s,cy-5.485*s,23.77*s,10.97*s)
    c.strokeRect(cx-11.885*s,cy-4.115*s,23.77*s,8.23*s)
    c.strokeRect(cx-6.4*s,cy-4.115*s,12.8*s,8.23*s)
    c.beginPath();c.moveTo(cx-6.4*s,cy);c.lineTo(cx+6.4*s,cy);c.stroke()
    fade(c,rng,768,384,.3,'#a9593a')
  })
}
function pitch(c:Ctx,x:number,y:number){
  court(c,x,y,768,384,71,rng=>{
    c.strokeStyle='rgba(240,240,226,.72)';c.lineWidth=2.6
    c.strokeRect(14,14,740,356)
    c.beginPath();c.moveTo(384,14);c.lineTo(384,370);c.stroke()
    c.beginPath();c.arc(384,192,52,0,TAU);c.stroke()
    for(const side of [0,1]){
      const d=side?-1:1,gx=side?754:14
      c.strokeRect(Math.min(gx,gx+d*102),82,102,220);c.strokeRect(Math.min(gx,gx+d*36),142,36,100)
      for(let i=0;i<26;i++){
        c.fillStyle='rgba(133,108,70,.16)'
        c.beginPath();c.ellipse(gx+d*(10+rng()*46),192+(rng()-.5)*90,16+rng()*24,10+rng()*18,0,0,TAU);c.fill()
      }
    }
    c.fillStyle='rgba(133,108,70,.22)';c.beginPath();c.ellipse(384,192,40,26,0,0,TAU);c.fill()
  })
}
/** Spray lettering: shadow, outline, fill and highlight, one glyph at a time. */
function piece(c:Ctx,text:string,x:number,y:number,w:number,h:number,ink:string[],rng:()=>number,depth=5){
  c.save()
  c.font=`900 ${h}px "Arial Black",Impact,Arial,sans-serif`
  c.textBaseline='middle';c.textAlign='left';c.lineJoin='round'
  const widths=Array.from(text,t=>c.measureText(t).width*(t===' '?.55:.93)),total=widths.reduce((a,b)=>a+b,0)
  c.translate(x,y);c.scale(Math.min(1.5,w/total),1)
  const spots:number[][]=[]
  let at=0
  for(let i=0;i<text.length;i++){spots.push([at+widths[i]/2,(rng()-.5)*h*.13,(rng()-.5)*.2,.94+rng()*.16]);at+=widths[i]}
  const pass=(paint:(t:string,i:number)=>void)=>spots.forEach(([gx,gy,turn,size],i)=>{
    c.save();c.translate(gx,gy);c.rotate(turn);c.scale(size,size);c.translate(-widths[i]/.93/2,0);paint(text[i],i);c.restore()
  })
  c.strokeStyle=ink[2];c.lineWidth=h*.27;pass(t=>c.strokeText(t,0,0))
  c.fillStyle=c.strokeStyle=ink[3];c.lineWidth=h*.13
  for(let d=depth;d>0;d--){c.save();c.translate(d*1.2,d);pass(t=>c.strokeText(t,0,0));c.restore()}
  c.strokeStyle='#17171b';c.lineWidth=h*.13;pass(t=>c.strokeText(t,0,0))
  const g=c.createLinearGradient(0,-h*.42,0,h*.42)
  g.addColorStop(0,ink[0]);g.addColorStop(.52,ink[0]);g.addColorStop(.6,ink[1]);g.addColorStop(1,ink[1])
  c.fillStyle=g;pass(t=>c.fillText(t,0,0))
  c.strokeStyle='rgba(255,255,255,.75)';c.lineWidth=h*.022
  pass(()=>{c.beginPath();c.moveTo(h*.12,-h*.29);c.lineTo(h*.3,-h*.31);c.stroke()})
  c.restore()
}
/** One quick marker line, the kind that covers every stairwell. */
function scrawl(c:Ctx,x:number,y:number,s:number,color:string,rng:()=>number){
  c.strokeStyle=color;c.lineWidth=s*.09;c.lineCap=c.lineJoin='round'
  c.beginPath();c.moveTo(x,y)
  for(let i=0;i<6;i++)c.bezierCurveTo(x+s*(i*.42+.1),y-s*(.3+rng()*.7),x+s*(i*.42+.3),y+s*(.2+rng()*.6),x+s*(i+1)*.42,y+s*(rng()-.5)*.5)
  c.lineTo(x+s*(.2+rng()*.6),y+s*.58);c.stroke()
}
type Step=()=>void
function groundSheet(tex:T.DataTexture):Step[]{
  const canvas=new OffscreenCanvas(GW,GH),c=canvas.getContext('2d',{willReadFrequently:true})!
  return [
    ()=>basketball(c,0,0,finishes[0],31),()=>basketball(c,768,0,finishes[1],32),()=>basketball(c,768,1152,finishes[2],33),
    ()=>{basketball(c,0,1152,finishes[0],34,true);basketball(c,384,1152,finishes[1],35,true)},
    ()=>football(c,0,384,false),()=>football(c,768,384,true),()=>{tennis(c,0,768);pitch(c,768,768)},()=>smallFilms(c),
    ()=>{
      const pixels=new Uint8Array(c.getImageData(0,0,GW,GH).data.buffer)
      // A clear texel still has a colour, and the smaller mip levels blend it in.
      for(let y=768;y<GH;y++){
        if(y===1152)y=1536
        for(let x=y<1152?768:0;x<GW;x++){
          const i=(y*GW+x)*4
          if(pixels[i+3]>5)continue
          pixels[i]=pixels[i+1]=pixels[i+2]=y<1152?200:y<1792&&x<384?(x>=256&&y>=1664?12:226):120
        }
      }
      tex.dispose() // its storage was sized for the blank
      tex.image={data:pixels,width:GW,height:GH};tex.generateMipmaps=true;tex.needsUpdate=true
    },
  ]
}
function smallFilms(c:Ctx){
  // Welded mesh and a coarser rope net. The texture filter turns both into
  // an even veil further away, which is how a fence looks from the street.
  c.strokeStyle='rgba(233,235,233,.8)';c.lineWidth=1.15
  c.beginPath()
  for(let i=0;i<=40;i++){const p=i*6.4;c.moveTo(p,1536);c.lineTo(p,1792);c.moveTo(0,1536+p);c.lineTo(256,1536+p)}
  c.stroke()
  c.save();c.beginPath();c.rect(256,1536,128,128);c.clip();c.lineWidth=1.7;c.beginPath()
  for(let i=-8;i<=16;i++){c.moveTo(256+i*16,1536);c.lineTo(384+i*16,1664);c.moveTo(256+i*16,1664);c.lineTo(384+i*16,1536)}
  c.stroke();c.restore()
  const g=c.createRadialGradient(320,1728,4,320,1728,63)
  g.addColorStop(0,'rgba(12,10,8,.62)');g.addColorStop(.45,'rgba(12,10,8,.36)');g.addColorStop(1,'rgba(12,10,8,0)')
  c.fillStyle=g;c.fillRect(256,1664,128,128)
  court(c,384,1536,256,256,81,rng=>{c.fillStyle='#b9b2a3';c.fillRect(0,0,256,256);speckle(c,rng,256,256,9000,['#d8d2c4','#8e887c','#a49c8d','#c9c1b0'],3)})
  court(c,640,1536,256,256,82,rng=>{c.fillStyle='#e6e2dc';c.fillRect(0,0,256,256);speckle(c,rng,256,256,9000,['#f7f4ee','#c9c3ba','#d8d3ca'],2)})
  const words=['NBG','45','СЕВЕР','KEJ','BLOK','70','ОТО','LUKA'],inks=[['#f0f0ec','#c9d0d4','#1d4f9c','#12151d'],['#e2502f','#b93220','#f4eee0','#20161a'],
    ['#46a0c4','#2d6f9e','#f2efe6','#152233'],['#8ac24a','#4d8a34','#f5f3ea','#1a2518'],['#f0c23c','#df8b2a','#4a2a62','#1e1424'],['#dadada','#9fa3a8','#c0392b','#1c1c1e'],['#c86bb0','#7c3f96','#f1ecf4','#23142b'],['#f3f1ea','#e7dfc8','#3b8a62','#16231c']]
  words.forEach((word,i)=>{
    const [x,y]=i<6?[896+i%2*320,1536+(i>>1)*128]:[(i-6)*320,1792]
    court(c,x,y,320,128,90+i,rng=>{
      if(i%3===2){scrawl(c,22,66,92,inks[i][0],rng);scrawl(c,170,82,44,'#222a33',rng)}
      else piece(c,word,24,64,250,78,inks[i],rng,4)
    })
  })
}

// ---- Opaque paint: walls, doors, signs. ----
const AW=2048,AH=2560
const art=(x:number,y:number,w:number,h:number):UV=>[(x+1.5)/AW,(y+h-1.5)/AH,(x+w-1.5)/AW,(y+1.5)/AH]
export const murals=[0,1,2,3].map(i=>art(i*512,0,512,820))
export const pieces=Array.from({length:16},(_,i)=>art(i%2*1024,820+(i>>1)*128,1024,128))
export const doors=Array.from({length:16},(_,i)=>art(i*128,2164,128,128))
export const rugs=[0,1,2].map(i=>art(i*128,2292,128,256))
export const boards=[0,1].map(i=>art(384+i*192,2292,192,128))
export const label=art(384,2420,64,128),grid=art(448,2420,128,128),bare=art(576,2420,192,128)
export const steelDoor=art(768,2292,256,256),notices=art(1024,2292,256,256),panels=[0,1,2,3].map(i=>art(1280+i*128,2292,128,128))
const named=['45','70','63','61','23','21','30','28','38','62','64','44']
/** The piece which names this blok, or one of the four that fit anywhere. */
export const pieceFor=(id:string|undefined,seed:number)=>{
  const i=named.indexOf((id??'').replace(/[abc]$/,''))
  return pieces[i<0||seed%5===4?12+seed%4:i]
}
export const sign=(id:string)=>{
  const i=Math.max(0,bloks.findIndex(b=>b.id===id))%80
  return art(i%16*128,1844+(i>>4)*64,128,64)
}
function concrete(c:Ctx,x:number,y:number,w:number,h:number,rng:()=>number,base='#a5a29a'){
  c.fillStyle=base;c.fillRect(x,y,w,h)
  for(let i=0;i<w*h/130;i++){
    c.fillStyle=i%2?'rgba(60,57,50,.10)':'rgba(240,236,224,.10)'
    c.fillRect(x+rng()*w,y+rng()*h,1+rng()*4,1+rng()*4)
  }
  // Rain runs down from the coping, damp climbs from the soil.
  for(let i=0;i<w/26;i++){
    const l=h*(.15+rng()*.6),g=c.createLinearGradient(0,y,0,y+l)
    g.addColorStop(0,'rgba(48,46,42,.32)');g.addColorStop(1,'rgba(48,46,42,0)')
    c.fillStyle=g;c.fillRect(x+rng()*w,y,3+rng()*12,l)
  }
}
/** A boxy little hatchback of no particular make, seen from the front. */
function carFront(c:Ctx,x:number,y:number,s:number,color:string){
  c.save();c.translate(x,y);c.scale(s,s);c.lineJoin='round'
  c.strokeStyle='#15161a';c.lineWidth=5
  const poly=(p:number[],fill:string)=>{c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();c.fillStyle=fill;c.fill();c.stroke()}
  poly([-50,84,-50,98,-34,98,-34,84],'#24252a');poly([50,84,50,98,34,98,34,84],'#24252a')
  poly([-38,0,38,0,50,38,56,44,56,86,-56,86,-56,44,-50,38],color)
  poly([-32,7,32,7,43,37,-43,37],'#9fd4e8')
  c.fillStyle='#f3fbff';c.beginPath();c.moveTo(-14,7);c.lineTo(-3,7);c.lineTo(-14,37);c.lineTo(-27,37);c.fill()
  poly([-50,50,50,50,50,65,-50,65],'#25262b')
  for(const k of [-1,1]){c.beginPath();c.arc(k*37,57.5,8.4,0,TAU);c.fillStyle='#f7e08c';c.fill();c.stroke()}
  poly([-17,70,17,70,17,81,-17,81],'#f4f2ea')
  c.fillStyle='#17181c';c.font='bold 9px Arial';c.textAlign='center';c.fillText('НБГ·77',0,79)
  c.restore()
}
/** Slab and tower silhouettes with a scatter of lit windows. */
function skyline(c:Ctx,x:number,y:number,w:number,h:number,rng:()=>number,wall:string,lit:string){
  let at=x
  while(at<x+w){
    const bw=h*(.22+rng()*.5),bh=h*(.42+rng()*.58)
    c.fillStyle=wall;c.fillRect(at,y-bh,bw,bh)
    if(bh>h*.8){c.fillRect(at+bw*.3,y-bh-h*.08,bw*.4,h*.09)}
    c.fillStyle=lit
    const step=Math.max(4,h*.075)
    for(let u=at+step*.6;u<at+bw-step*.8;u+=step)for(let v=y-bh+step*.7;v<y-step;v+=step)if(rng()<.42)c.fillRect(u,v,step*.52,step*.42)
    at+=bw+h*(.03+rng()*.1)
  }
}
const inks=[
  ['#f3c232','#e58a24','#e9e6da','#8a2f24'],['#48a7d0','#2768a4','#f1efe6','#15264c'],['#e4553a','#b52e2c','#f3efe2','#33161c'],
  ['#79bb53','#3b7f48','#f2f0e4','#173224'],['#f2f0e8','#bfc7cc','#2a62a8','#14213a'],['#c875b4','#7f479c','#f3eef4','#2c1840'],
]
function wallPiece(c:Ctx,i:number){
  const x=i%2*1024,y=820+(i>>1)*128,rng=random(400+i*71),ink=inks[i%inks.length]
  c.save();c.translate(x,y);c.beginPath();c.rect(0,0,1024,128);c.clip()
  concrete(c,0,0,1024,128,rng,['#a6a39b','#9b9a95','#aeaaa0'][i%3])
  if(i%3===0){c.fillStyle=['#7fb7cf','#d9c9a0','#8fae8b','#c98f77'][i%4];c.globalAlpha=.8;c.fillRect(0,8,1024,120);c.globalAlpha=1}
  const words=[...named.map((n,k)=>(k%3===1?'БЛОК ':'BLOK ')+n),'NBG 011','BLOKOVI','НОВИ БГД','KOD NAS']
  const w=i===13?520:430,x0=[250,60,330,470][i%4]
  for(let k=0;k<5;k++)scrawl(c,30+rng()*940,30+rng()*76,18+rng()*24,['#1d2230','#2a4f97','#a92f2a','#e7e5dc'][k%4],rng)
  piece(c,words[i],x0,68,w,86,ink,rng,7)
  // A smaller motif stands beside each piece.
  const mx=x0>300?120:x0+w+150
  if(i%4===0)carFront(c,mx,22,1.02,['#d5402c','#e3c53d','#3e78ac','#e8e4d8'][(i>>2)%4])
  else if(i%4===1)skyline(c,mx-120,122,240,96,rng,'#23303f','#f0c14b')
  else if(i%4===2){
    // A cassette with its reels.
    c.save();c.translate(mx,66);c.rotate(-.06);c.lineWidth=5;c.strokeStyle='#17181d'
    c.fillStyle='#e8a13a';c.beginPath();c.roundRect(-70,-43,140,86,8);c.fill();c.stroke()
    c.fillStyle='#f3eedf';c.fillRect(-56,-32,112,40);c.fillStyle='#c4452f';c.fillRect(-56,-4,112,10)
    for(const k of [-1,1]){c.beginPath();c.arc(k*28,-12,12,0,TAU);c.fillStyle='#20242c';c.fill();c.beginPath();c.arc(k*28,-12,5,0,TAU);c.fillStyle='#f3eedf';c.fill()}
    c.restore()
  }else{
    // A basketball going through a ring.
    c.lineWidth=5;c.strokeStyle='#18181c'
    c.fillStyle='#dd7a2c';c.beginPath();c.arc(mx,46,31,0,TAU);c.fill();c.stroke()
    c.lineWidth=3;c.beginPath();c.moveTo(mx-31,46);c.lineTo(mx+31,46);c.moveTo(mx,15);c.lineTo(mx,77);c.stroke()
    c.beginPath();c.arc(mx-38,46,27,-.9,.9);c.stroke();c.beginPath();c.arc(mx+38,46,27,Math.PI-.9,Math.PI+.9);c.stroke()
    c.strokeStyle='#f2efe6';c.lineWidth=3
    for(let k=-3;k<=3;k++){c.beginPath();c.moveTo(mx+k*13,86);c.lineTo(mx+k*8,122);c.stroke()}
    c.strokeStyle='#c43a28';c.lineWidth=7;c.beginPath();c.ellipse(mx,86,42,7,0,0,TAU);c.stroke()
  }
  // Flaked paint, a dark coping and mud thrown up from the lawn.
  for(let k=0;k<240;k++){c.fillStyle='rgba(158,155,147,.55)';c.fillRect(rng()*1024,rng()*128,1+rng()*7,1+rng()*4)}
  c.fillStyle='rgba(52,50,46,.55)';c.fillRect(0,0,1024,4)
  const mud=c.createLinearGradient(0,98,0,128);mud.addColorStop(0,'rgba(70,60,42,0)');mud.addColorStop(1,'rgba(70,60,42,.55)')
  c.fillStyle=mud;c.fillRect(0,98,1024,30)
  c.restore()
}
/** Joints of the prefabricated panels stay visible through a mural. */
function panelled(c:Ctx,rng:()=>number){
  c.strokeStyle='rgba(30,28,26,.34)';c.lineWidth=1.6
  for(let y=137;y<820;y+=137){c.beginPath();c.moveTo(0,y);c.lineTo(512,y);c.stroke()}
  c.beginPath();c.moveTo(256,0);c.lineTo(256,820);c.stroke()
  for(let i=0;i<34;i++){
    const y=rng()*5|0,l=40+rng()*160,x=rng()*512,g=c.createLinearGradient(0,y*137,0,y*137+l)
    g.addColorStop(0,'rgba(40,36,32,.22)');g.addColorStop(1,'rgba(40,36,32,0)')
    c.fillStyle=g;c.fillRect(x,y*137,3+rng()*9,l)
  }
  for(let i=0;i<900;i++){c.fillStyle='rgba(190,186,176,.3)';c.fillRect(rng()*512,rng()*820,1+rng()*4,1+rng()*3)}
}
const shape=(c:Ctx,fill:string,p:number[])=>{c.fillStyle=fill;c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();c.fill()}
const disc=(c:Ctx,fill:string,x:number,y:number,r:number)=>{c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
const muralArt:((c:Ctx,rng:()=>number)=>void)[]=[
  // Towers standing in a low sun, the river folded beneath them.
  (c,rng)=>{
    const bands=['#1f3b57','#2d5f7c','#5a93a0','#e8c37b','#e89a56','#d8633f']
    bands.forEach((b,i)=>{c.fillStyle=b;c.fillRect(0,i*92,512,93)})
    c.fillStyle='#b5432f';c.fillRect(0,552,512,268)
    disc(c,'#f7e3a6',256,430,168);disc(c,'#f3c55b',256,430,132)
    skyline(c,-14,600,210,210,rng,'#2f3f50','#e89a56');skyline(c,170,600,360,300,rng,'#22272f','#f2c65c');skyline(c,20,604,470,104,rng,'#161b24','#f7e3a6')
    for(let i=0;i<9;i++){
      c.strokeStyle=['#f0d9a4','#2d5f7c','#e89a56'][i%3];c.lineWidth=9
      c.beginPath();for(let x=-10;x<=522;x+=8)c.lineTo(x,628+i*21+Math.sin(x*.026+i*.9)*8);c.stroke()
    }
  },
  // A girl lets a paper plane go over the roofs.
  (c,rng)=>{
    c.fillStyle='#e9dfc6';c.fillRect(0,0,512,820)
    disc(c,'#e07b4a',372,190,118);disc(c,'#e9dfc6',330,170,104)
    shape(c,'#2f7f86',[0,820,0,560,512,640,512,820]);shape(c,'#235c68',[0,820,0,690,512,610,512,820])
    // Coat, scarf, head, hair, the raised arm.
    shape(c,'#c9412f',[132,820,164,520,236,470,318,512,352,820]);shape(c,'#a3301f',[236,470,318,512,352,820,262,820])
    shape(c,'#c9412f',[288,500,322,516,424,366,396,344]);disc(c,'#d99b73',414,350,17)
    shape(c,'#f1c24a',[182,482,296,474,302,506,186,520]);shape(c,'#dda433',[186,512,214,512,190,628,160,618])
    disc(c,'#d99b73',240,410,66);shape(c,'#d99b73',[214,440,266,440,262,494,218,494])
    c.fillStyle='#2b2330';c.beginPath();c.arc(232,396,74,Math.PI*.62,Math.PI*1.93);c.lineTo(250,372);c.lineTo(196,428);c.fill()
    shape(c,'#2b2330',[164,390,182,520,140,540,134,430])
    c.strokeStyle='#2b2330';c.lineWidth=5;c.beginPath();c.arc(276,402,9,.2,2.6);c.stroke()
    c.beginPath();c.arc(262,436,13,.2,1.7);c.stroke()
    shape(c,'#fbf8ee',[430,292,506,196,384,256]);shape(c,'#c7ccc8',[430,292,506,196,414,270])
    c.setLineDash([12,14]);c.strokeStyle='#2f7f86';c.lineWidth=5
    c.beginPath();c.moveTo(396,268);c.bezierCurveTo(300,300,250,130,120,190);c.stroke();c.setLineDash([])
    skyline(c,-10,822,540,110,rng,'#1b3b46','#f1c24a')
  },
  // A heron over the reeds of the Sava.
  (c)=>{
    const g=c.createLinearGradient(0,0,0,820);g.addColorStop(0,'#12394a');g.addColorStop(.55,'#2b8a8c');g.addColorStop(1,'#e9c46a')
    c.fillStyle=g;c.fillRect(0,0,512,820)
    disc(c,'#f4a261',366,214,96)
    shape(c,'#e8eef0',[80,300,250,360,392,420,320,520,210,520,150,440])
    shape(c,'#9fb4bd',[80,300,210,300,350,420,250,410]);shape(c,'#4c6a78',[40,356,190,372,300,450,180,460])
    shape(c,'#e8eef0',[330,430,374,400,392,280,356,232,340,196,372,184,404,214,424,300,404,430,352,494])
    shape(c,'#f0b23a',[344,190,250,226,350,212]);disc(c,'#15242c',356,204,6)
    shape(c,'#15242c',[372,182,452,156,398,204])
    c.strokeStyle='#e07b3a';c.lineWidth=9;c.lineCap='round'
    c.beginPath();c.moveTo(240,516);c.lineTo(228,630);c.lineTo(254,760);c.moveTo(290,514);c.lineTo(304,640);c.lineTo(290,760);c.stroke()
    for(let i=0;i<23;i++){
      const x=i*24-4,h=150+(i*53)%170,b=(i%5-2)*14
      c.strokeStyle=i%3?'#173c3a':'#c9783a';c.lineWidth=7
      c.beginPath();c.moveTo(x,824);c.quadraticCurveTo(x,824-h*.6,x+b,824-h);c.stroke()
      if(i%3===0){c.fillStyle='#6b3b22';c.beginPath();c.ellipse(x+b,824-h,7,26,b*.01,0,TAU);c.fill()}
    }
  },
  // Overlapping blocks of colour and a small car that carries the garden.
  (c,rng)=>{
    c.fillStyle='#d8d2c2';c.fillRect(0,0,512,820)
    shape(c,'#2c4f8a',[0,0,300,0,0,410]);shape(c,'#d9512f',[512,0,512,340,250,150,300,0])
    shape(c,'#e9b63a',[0,410,150,205,360,460,120,640,0,600]);shape(c,'#3f8f6b',[512,340,512,650,360,460,404,262])
    shape(c,'#1f2530',[0,600,120,640,512,640,512,820,0,820]);disc(c,'#f1ede0',262,300,74);disc(c,'#d9512f',262,300,44)
    c.lineWidth=11;c.strokeStyle='#1f2530';c.beginPath();c.arc(262,300,118,.4,3.6);c.stroke()
    for(let i=0;i<15;i++){
      const x=150+i*15,h=70+(i*37)%84
      c.strokeStyle='#2b6a4b';c.lineWidth=5;c.beginPath();c.moveTo(x,560);c.quadraticCurveTo(x+(i%5-2)*7,540-h*.5,x+(i%5-2)*13,556-h);c.stroke()
      disc(c,['#e4553a','#f3c232','#f3efe2','#c875b4'][i%4],x+(i%5-2)*13,554-h,11+rng()*6);disc(c,'#1f2530',x+(i%5-2)*13,554-h,4)
    }
    carFront(c,258,546,2.32,'#e9e3d0')
  },
]
function artSheet(tex:T.CanvasTexture):Step[]{
  const canvas=document.createElement('canvas');canvas.width=AW;canvas.height=AH
  const c=canvas.getContext('2d')!
  return [
    ...muralArt.map((draw,i)=>()=>{
      c.save();c.translate(i*512,0);c.beginPath();c.rect(0,0,512,820);c.clip()
      const rng=random(640+i);draw(c,rng);panelled(c,rng);c.restore()
    }),
    ...[0,4,8,12].map(i=>()=>{for(let k=0;k<4;k++)wallPiece(c,i+k)}),
    ()=>smallArt(c),
    ()=>{tex.dispose();tex.image=canvas;tex.generateMipmaps=true;tex.needsUpdate=true},
  ]
}
function smallArt(c:Ctx){
  bloks.slice(0,80).forEach(({id},i)=>{
    const x=i%16*128,y=1844+(i>>4)*64,n=id==='W65'?'65':id
    c.fillStyle='#14245a';c.fillRect(x,y,128,64);c.strokeStyle='#f3f4ee';c.lineWidth=2;c.strokeRect(x+4,y+4,120,56)
    c.fillStyle='#f7f8f2';c.textAlign='center';c.textBaseline='middle'
    c.font='bold 29px Arial';c.fillText('БЛОК '+n,x+64,y+25,108);c.font='bold 13px Arial';c.fillText('BLOK '+n,x+64,y+48,108)
  })
  const rng=random(911)
  ;['#4f7a55','#8c3b30','#3f6488','#b7b3a8','#6a4a34','#c9a63f','#55595c','#7c9a8b','#a5522f','#305a4a','#d5d1c4','#5e4a6a','#2f4f75','#93897a','#7a2f2c','#4d6a3a'].forEach((col,i)=>{
    const x=i*128,y=2164
    c.save();c.beginPath();c.rect(x,y,128,128);c.clip()
    c.fillStyle='#8d8a83';c.fillRect(x,y,128,128);c.fillStyle=col;c.fillRect(x+5,y+6,118,122)
    for(let k=0;k<16;k++){c.fillStyle='rgba(0,0,0,.2)';c.fillRect(x+7+k*7.4,y+8,1.6,120);c.fillStyle='rgba(255,255,255,.1)';c.fillRect(x+9+k*7.4,y+8,1.4,120)}
    c.fillStyle='rgba(20,18,16,.7)';c.fillRect(x+63,y+6,2.4,122);c.fillRect(x+54,y+66,20,5)
    for(let k=0;k<40;k++){c.fillStyle=k%3?'rgba(112,62,34,.35)':'rgba(225,220,205,.2)';c.fillRect(x+5+rng()*116,y+70+rng()*56,1+rng()*7,1+rng()*5)}
    if(i%3===0)scrawl(c,x+18,y+48,34,['#1f2430','#e9e7df','#a52f2a'][i%4%3],rng)
    c.restore()
  })
  // Striped and diamond rugs left to air on the beating frame.
  for(let i=0;i<3;i++){
    const x=i*128,y=2292,set=[['#a3302b','#1f2a4a','#e4d3a8','#c98a3a'],['#2f5a48','#e6dcc0','#a8432f','#1e2126'],['#6d2836','#d8b56a','#24425c','#efe6cf']][i]
    c.fillStyle=set[0];c.fillRect(x,y,128,256)
    for(let k=0;k<4;k++){c.fillStyle=set[1+k%3];c.fillRect(x+6,y+8+k*5,116,3);c.fillRect(x+6,y+245-k*5,116,3)}
    for(let row=0;row<4;row++)for(let k=2;k>=0;k--){const s=10+k*11,cy=y+58+row*47;shape(c,set[1+(k+row)%3],[x+64-s*1.5,cy,x+64,cy-s*.66,x+64+s*1.5,cy,x+64,cy+s*.66])}
  }
  for(let i=0;i<2;i++){
    const x=384+i*192,y=2292
    c.fillStyle=i?'#c9ccc8':'#e7e4da';c.fillRect(x,y,192,128)
    c.lineWidth=7;c.strokeStyle=i?'#c33a2b':'#23262b';c.strokeRect(x+5,y+5,182,118);c.lineWidth=6;c.strokeRect(x+63,y+48,66,52)
    for(let k=0;k<60;k++){c.fillStyle='rgba(110,82,52,.3)';c.fillRect(x+rng()*188,y+rng()*124,1+rng()*5,1+rng()*4)}
  }
  // Reflective stripes of a container and the squares of a chess table.
  c.save();c.beginPath();c.rect(384,2420,64,128);c.clip();c.fillStyle='#f2efe8';c.fillRect(384,2420,64,128)
  for(let k=-2;k<4;k++)shape(c,'#c5302a',[384,2420+k*44+44,448,2420+k*44,448,2420+k*44+20,384,2420+k*44+64])
  c.restore()
  c.fillStyle='#c9c4b8';c.fillRect(448,2420,128,128);c.fillStyle='#39393b'
  for(let i=0;i<8;i++)for(let j=0;j<8;j++)if((i+j)%2)c.fillRect(456+i*14,2428+j*14,14,14)
  concrete(c,576,2420,192,128,rng)
  c.fillStyle='#59655d';c.fillRect(768,2292,256,256)
  for(const dx of [6,131]){
    c.fillStyle='#6d7c70';c.fillRect(768+dx,2300,119,248)
    for(let k=0;k<11;k++){c.fillStyle='rgba(18,24,20,.55)';c.fillRect(780+dx,2314+k*8,95,3.6)}
  }
  shape(c,'#e9bf33',[896,2424,922,2468,870,2468]);c.fillStyle='#1e1e1c';c.font='bold 32px Arial';c.textAlign='center';c.fillText('ϟ',896,2452)
  scrawl(c,790,2500,60,'#e4e2da',rng)
  // A residents' notice board with papers pinned over each other.
  c.fillStyle='#4b3a2a';c.fillRect(1024,2292,256,256);c.fillStyle='#b39a72';c.fillRect(1034,2302,236,236)
  for(let k=0;k<13;k++){
    const x=1042+rng()*170,y=2308+rng()*160,w=40+rng()*26,h=44+rng()*24
    c.fillStyle=['#f6f4ea','#f3e58a','#d9e8ee','#f1c9c0'][k%4];c.fillRect(x,y,w,h)
    c.fillStyle='rgba(40,40,46,.7)';for(let q=0;q<5;q++)c.fillRect(x+5,y+7+q*7,(w-10)*(.5+rng()*.5),2.4)
  }
  const sets=['#d23c2e','#2f6fae','#e8b52f','#3f9355']
  sets.forEach((col,i)=>{
    const x=1280+i*128,y=2292
    c.fillStyle=col;c.fillRect(x,y,128,128);c.fillStyle=sets[(i+2)%4]
    if(i%2){disc(c,sets[(i+2)%4],x+64,y+60,34);disc(c,col,x+52,y+52,6);disc(c,col,x+76,y+52,6)}
    else for(let k=0;k<4;k++)c.fillRect(x+12+k*28,y+14,16,100)
  })
}
let sheets:{ground:T.DataTexture;art:T.CanvasTexture;ready:Promise<void>}|undefined
// Only resident tiles need the two district sheets on the GPU. The
// painted sources stay available for the next visit, including offline.
const users=new WeakMap<T.Texture,number>()
export function useSheet(map:T.Texture,geometry:T.BufferGeometry){
  users.set(map,(users.get(map)??0)+1)
  const release=()=>{
    geometry.removeEventListener('dispose',release)
    const remaining=users.get(map)!-1
    users.set(map,remaining)
    if(!remaining)map.dispose()
  }
  geometry.addEventListener('dispose',release)
}
/** The sheets are painted over some twenty short tasks, from the moment the
 * taxi nears the first of these tiles. They are blank until then. */
export function noviSheets(){
  if(sheets)return sheets
  const blank=document.createElement('canvas');blank.width=blank.height=2
  const ground=new T.DataTexture(new Uint8Array(16),2,2),art=new T.CanvasTexture(blank)
  ground.name='Novi Beograd · courts and wire mesh';art.name='Novi Beograd · walls, murals, doors and signs'
  for(const t of [ground,art]){
    t.colorSpace=T.SRGBColorSpace;t.flipY=false;t.anisotropy=8
    t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter
    t.needsUpdate=true
  }
  const steps=[...groundSheet(ground),...artSheet(art)]
  const ready=new Promise<void>(done=>{
    const next=()=>{const step=steps.shift();if(!step)return done();step();setTimeout(next,14)}
    setTimeout(next)
  })
  return sheets={ground,art,ready}
}
