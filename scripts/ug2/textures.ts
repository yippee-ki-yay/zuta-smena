// The few tiling textures of the track, packed as DXT1 with mipmaps.
import sharp,{type Sharp} from 'sharp'
import {fileURLToPath} from 'node:url'
import {random} from '../../src/geo'
import type {Texture} from './format'
const file=(n:string)=>fileURLToPath(new URL('../../public/textures/'+n+'.webp',import.meta.url))
type Image={w:number;h:number;rgb:Uint8Array}
const read=async(s:Sharp,size:number):Promise<Image>=>{
  const {data,info}=await s.resize(size,size,{fit:'fill'}).removeAlpha().toColourspace('srgb').raw().toBuffer({resolveWithObject:true})
  if(info.channels!==3)throw new Error('A texture needs three channels, not '+info.channels)
  return {w:size,h:size,rgb:new Uint8Array(data)}
}
const svg=(body:string,size=512)=>read(sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${body}</svg>`)),size)
const box=(x:number,y:number,w:number,h:number,fill:string)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`

const pack565=(r:number,g:number,b:number)=>(r*31/255+.5|0)<<11|(g*63/255+.5|0)<<5|(b*31/255+.5|0)
const unpack=(c:number)=>[(c>>11)*255/31,(c>>5&63)*255/63,(c&31)*255/31]
/** Each block of 4 x 4 gets two colours along its longest spread and two between. */
export function dxt1({w,h,rgb}:Image){
  const bw=Math.max(1,w>>2),bh=Math.max(1,h>>2),out=new Uint8Array(bw*bh*8),view=new DataView(out.buffer),px=new Float32Array(48)
  for(let by=0;by<bh;by++)for(let bx=0;bx<bw;bx++){
    const mean=[0,0,0]
    for(let i=0;i<16;i++){
      const s=(Math.min(h-1,by*4+(i>>2))*w+Math.min(w-1,bx*4+(i&3)))*3
      for(let k=0;k<3;k++){px[i*3+k]=rgb[s+k];mean[k]+=rgb[s+k]/16}
    }
    const c=[0,0,0,0,0,0]
    for(let i=0;i<16;i++){
      const r=px[i*3]-mean[0],g=px[i*3+1]-mean[1],b=px[i*3+2]-mean[2]
      c[0]+=r*r;c[1]+=r*g;c[2]+=r*b;c[3]+=g*g;c[4]+=g*b;c[5]+=b*b
    }
    let axis=[1,1,1]
    for(let k=0;k<6;k++){
      const v=[c[0]*axis[0]+c[1]*axis[1]+c[2]*axis[2],c[1]*axis[0]+c[3]*axis[1]+c[4]*axis[2],c[2]*axis[0]+c[4]*axis[1]+c[5]*axis[2]],l=Math.hypot(...v)
      if(l<1e-6)break
      axis=v.map(n=>n/l)
    }
    let lo=Infinity,hi=-Infinity
    for(let i=0;i<16;i++){let d=0;for(let k=0;k<3;k++)d+=(px[i*3+k]-mean[k])*axis[k];lo=Math.min(lo,d);hi=Math.max(hi,d)}
    const l2=axis.reduce((n,v)=>n+v*v,0),end=(d:number)=>pack565(...mean.map((v,k)=>Math.max(0,Math.min(255,v+axis[k]*d/l2))) as [number,number,number])
    let a=end(hi),b=end(lo)
    if(a<b)[a,b]=[b,a]
    const p=by*bw*8+bx*8
    view.setUint16(p,a,true);view.setUint16(p+2,b,true)
    if(a===b)continue
    const A=unpack(a),B=unpack(b),colors=[A,B,A.map((v,k)=>(2*v+B[k])/3),A.map((v,k)=>(v+2*B[k])/3)]
    let bits=0
    for(let i=15;i>=0;i--){
      let best=0,err=Infinity
      colors.forEach((q,n)=>{const e=(q[0]-px[i*3])**2+(q[1]-px[i*3+1])**2+(q[2]-px[i*3+2])**2;if(e<err){err=e;best=n}})
      bits=(bits<<2|best)>>>0
    }
    view.setUint32(p+4,bits,true)
  }
  return out
}
const half=(m:Image):Image=>{
  const w=m.w>>1,h=m.h>>1,rgb=new Uint8Array(w*h*3)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)for(let k=0;k<3;k++)
    rgb[(y*w+x)*3+k]=(m.rgb[(y*2*m.w+x*2)*3+k]+m.rgb[(y*2*m.w+x*2+1)*3+k]+m.rgb[((y*2+1)*m.w+x*2)*3+k]+m.rgb[((y*2+1)*m.w+x*2+1)*3+k])/4
  return {w,h,rgb}
}
function texture(name:string,m:Image):Texture{
  const levels=[dxt1(m)]
  for(let q=m;q.w>4;){q=half(q);levels.push(dxt1(q))}
  const data=new Uint8Array(levels.reduce((n,l)=>n+l.length,0))
  let at=0
  for(const l of levels){data.set(l,at);at+=l.length}
  return {name,width:m.w,height:m.h,data,levels:levels.length}
}
const lit=['#ffd98f','#ffe7b4','#ffcb78','#d8e6ee'],dark=['#1c2530','#232c36','#161d27']
/** Four bays across and four floors up, with a light on here and there. */
function facade(seed:number,wall:string,trim:string,tall:boolean){
  const rng=random(seed+11)
  let s=box(0,0,512,512,wall)
  for(let f=0;f<4;f++)for(let b=0;b<4;b++){
    const x=b*128,y=f*128,on=rng()<.3,w=tall?50:74,h=tall?86:62,l=x+64-w/2,t=y+(tall?20:30)
    s+=box(l-7,t-7,w+14,h+14,trim)+box(l,t,w,h,on?lit[Math.floor(rng()*4)]:dark[Math.floor(rng()*3)])
    s+=box(x+62,t,4,h,trim)+box(l,t+h*.3,w,3,trim)+box(l-11,t+h+7,w+22,5,trim)
    if(on&&rng()<.5)s+=box(l,t,w*(.25+rng()*.2),h,'#b98d58')
  }
  for(let f=0;f<4;f++)s+=box(0,f*128,512,5,trim)
  return svg(s)
}
export async function textures():Promise<Texture[]>{
  const photo=(n:string)=>read(sharp(file(n)),512)
  const looks:[string,string,boolean][]=[['#b9a98a','#d8ccb2',true],['#a89c92','#c9c0b6',true],['#b58f72','#d6bfa6',true],['#8f938f','#b3b6b1',false],['#a7a390','#c4c1b0',false],['#998a86','#bdb0ab',true]]
  const rng=random(5)
  let ground=box(0,0,512,512,'#8c8478'),shops=box(0,0,512,512,'#4c4a4c'),office=box(0,0,512,512,'#3b4650'),fence=box(0,0,512,512,'#c9c4b8'),glass=box(0,0,512,512,'#2a3644')
  for(let b=0;b<4;b++){
    const x=b*128,door=b===1
    ground+=door?box(x+34,120,60,392,'#c4b79f')+box(x+42,132,44,380,'#4a3626')+box(x+46,140,36,60,'#ffd98f')
      :box(x+26,150,76,190,'#c4b79f')+box(x+33,157,62,176,b===3?'#ffdf9f':'#1d2630')+box(x+62,157,4,176,'#c4b79f')
    const sign=['#b3262c','#1f5fa8','#d9a21b','#2c8a57'][b]
    shops+=box(x+5,40,118,92,sign)+box(x+22,72,84,26,'#fff6df')+box(x+8,150,112,320,['#ffe2ab','#fff0cf','#ffd691','#f2f4f0'][b])+box(x+62,150,4,320,'#3a3a3e')
    for(let k=0;k<5;k++)shops+=box(x+14+k*21,330+rng()*50,14,140,['#7d5640','#55627a','#8a7a4a'][k%3])
    for(let f=0;f<4;f++)office+=box(x+4,f*128+26,120,84,rng()<.4?lit[3]:rng()<.3?lit[1]:'#1b2734')
    for(let f=0;f<4;f++){const on=rng()<.35;glass+=box(x+3,f*128+4,122,120,on?lit[Math.floor(rng()*4)]:dark[Math.floor(rng()*3)])+box(x+62,f*128,3,128,'#2a3644')}
    fence+=box(x,0,64,512,b%2?'#c9c4b8':'#b8322c')+box(x,470,128,42,'#7c7a75')
  }
  ground+=box(0,0,512,16,'#a89f90')
  const plain=await read(sharp(file('concrete_wall_004_diff')).modulate({saturation:0}).linear(.4,150),256)
  const water=await svg(box(0,0,512,512,'#22303c')+Array.from({length:240},()=>box(rng()*480,rng()*510,30+rng()*60,2,['#2f4252','#1a2530','#3c5262'][Math.floor(rng()*3)])).join(''),256)
  return [
    texture('ASPHALT',await photo('clean_asphalt_diff')),texture('PAVING',await photo('concrete_pavement_02_diff')),
    texture('GRASS',await photo('leafy_grass_diff')),texture('TILES',await photo('clay_roof_tiles_02_diff')),
    texture('PLAIN',plain),texture('WATER',water),texture('MARKING',await svg(box(0,0,512,512,'#f2f0e6'),64)),
    texture('GROUND',await svg(ground)),texture('SHOPS',await svg(shops)),texture('OFFICE',await svg(office)),texture('GLASS',await svg(glass)),texture('BARRIER',await svg(fence,128)),
    ...await Promise.all(looks.map(async([w,t,tall],i)=>texture('FACADE'+i,await facade(i,w,t,tall))))
  ]
}
