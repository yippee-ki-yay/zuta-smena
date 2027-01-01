// What the flat pictures of facades show where: windows, outdoor units, trim and
// bare wall, read from the same sheets as the shader. For bake-fronts.mts, which
// keeps off the windows, and check-fronts.mts, which tests that it did.
import {root} from './browser.mts'
import {join} from 'node:path'
import sharp from 'sharp'
const {layouts}=await import('../../src/apartment-details.ts')
const {kits,cellOf}=await import('../../src/quarters/families.ts')
const {NOVI}=await import('../../src/novi/families.ts')

/** What the eye meets first at a point of a front. */
export const AIR=0,WALL=1,PANE=2,OTHER=3,PRINT=4
export const isFacade=(k:number)=>k>0&&k<13||k>=NOVI&&k<NOVI+kits.length
export const cellName=(k:number)=>k>=NOVI?kits[k-NOVI]?.name:''
export const blank=(k:number)=>['brick','render','wall'].includes(cellName(k))

const art=join(root,'public/textures')
const pixels=async(name:string,flip:boolean)=>{let s=sharp(join(art,name+'.webp')).ensureAlpha();if(flip)s=s.flip();const {data,info}=await s.raw().toBuffer({resolveWithObject:true});return {data,w:info.width}}
const masks:Uint8Array[]=[]
for(const strip of ['novi-surfaces','quarter-surfaces']){const s=await pixels(strip,false),n=512*512*4;for(let at=0;at<s.data.length;at+=2*n)masks.push(Uint8Array.from({length:512*512},(_,j)=>s.data[at+n+j*4]))}
const {facadeNames}=await import('../../src/city-surfaces.ts')
const sheets=await Promise.all(facadeNames.slice(8).map(n=>pixels(n,true)))
export const linear=(v:number)=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}
/** Bottom left of a kit's picture on its sheet, in halves. */
const cellAt=(family:number)=>{const c=cellOf(kits[family] as any,family);return {bank:c>>2,x:c%2,y:1-Math.floor(c%4*.5)}}
/** Row 0 to 255 up, column 0 to 255: 255 a window, 128 render in the house's colour, 0 a part with its own. */
export const mask=(family:number,col:number,row:number)=>{const c=cellAt(family);return masks[c.bank][(c.y*256+Math.min(255,Math.max(0,row)))*512+c.x*256+Math.min(255,Math.max(0,col))]}
export function ink(family:number,c0:number,c1:number,r0:number,r1:number){
  const c=cellAt(family),{data,w}=sheets[c.bank],k=w/512,sum=[0,0,0];let n=0
  for(let y=Math.floor((c.y*256+r0)*k);y<(c.y*256+r1)*k;y+=2)for(let x=Math.floor((c.x*256+c0)*k);x<(c.x*256+c1)*k;x+=3){const o=(Math.min(w-1,y)*w+Math.min(w-1,x))*4;for(let j=0;j<3;j++)sum[j]+=linear(data[o+j]);n++}
  return sum.map(v=>v/Math.max(1,n)) as RGB
}
export type RGB=[number,number,number]
export interface Opening {x0:number;x1:number;y0:number;y1:number;bay:number;sill:number;box:number;side:number;rail:number;sillInk:RGB;boxInk:RGB;sideInk:RGB;railInk:RGB}
interface Cell {openings:Opening[][];units:{x0:number;x1:number;y0:number;y1:number;bay:number}[][]}
const cells=new Map<number,Cell>()
/** Windows of a kit by row of its sheet, in shares of three bays and of a storey. */
export function cell(family:number):Cell{
  const known=cells.get(family);if(known)return known
  const out:Cell={openings:[[],[]],units:[[],[]]},name=kits[family].name
  for(const row of [0,1]){
    const at=(c:number,r:number)=>mask(family,c,row*128+r),share=(c0:number,c1:number,r0:number,r1:number,test:(v:number)=>boolean)=>{let n=0,all=0;for(let c=c0;c<=c1;c++)for(let r=r0;r<=r1;r++)if(c>=0&&c<256&&r>=0&&r<128){all++;if(test(at(c,r)))n++}return all?n/all:0}
    const dark=(v:number)=>v<40,group=(test:(v:number)=>boolean)=>{
      const mark=new Uint8Array(256*128),list:[number,number,number,number,number][]=[]
      for(let r=0;r<128;r++)for(let c=0;c<256;c++){
        if(mark[r*256+c]||!test(at(c,r)))continue
        const todo=[r*256+c];mark[todo[0]]=1;let a=c,b=c,d=r,e=r,n=0
        while(todo.length){const j=todo.pop()!,x=j%256,y=j>>8;n++;a=Math.min(a,x);b=Math.max(b,x);d=Math.min(d,y);e=Math.max(e,y)
          for(const [u,v] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]])if(u>=0&&u<256&&v>=0&&v<128&&!mark[v*256+u]&&test(at(u,v))){mark[v*256+u]=1;todo.push(v*256+u)}}
        if(n>60)list.push([a,b,d,e,n])
      }
      return list
    }
    if(blank(NOVI+family)||name==='hedge')continue
    for(const [a,b,d,e] of group(v=>v>200)){
      if(b-a<12||e-d<26)continue
      const o:Opening={x0:a/256,x1:(b+1)/256,y0:d/128,y1:(e+1)/128,bay:Math.floor((a+b)/2/256*3),sill:0,box:0,side:0,rail:0,sillInk:[.6,.59,.56],boxInk:[.66,.66,.63],sideInk:[.5,.5,.5],railInk:[.03,.03,.035]}
      // An iron rail across the lower half shows as stripes below the bar.
      let r=d-1,pale=0;while(r>=0&&share(a+2,b-2,r,r,v=>v<90)>.15&&(d-1-r<4||share(a+2,b-2,r,r,v=>v>150)>.15)){r--;pale++}
      if(pale>16){while(r>=0&&share(a+2,b-2,r,r,v=>v<90)>.15&&d-1-r<56)r--;o.rail=(d-1-r)/128;o.railInk=ink(family,a+2,b-2,row*128+d-4,row*128+d);o.y0=(r+1)/128}
      let low=Math.round(o.y0*128),k=0;if(share(a+1,b-1,low-1,low-1,dark)<.85)low--;while(k<15&&share(a+1,b-1,low-1-k,low-1-k,dark)>.85)k++
      if(k&&k<15){o.sill=k/128;o.sillInk=ink(family,a+1,b-1,row*128+low-k,row*128+low)}
      k=0;const up=share(a+1,b-1,e+1,e+1,dark)<.85?e+1:e;while(k<30&&share(a+1,b-1,up+1+k,up+1+k,dark)>.85)k++
      if(k>1&&k<30&&e+1+k<128){o.box=k/128;o.boxInk=ink(family,a+1,b-1,row*128+e+1,row*128+e+1+k)}
      const side=(s:number)=>{let k=0;const at=(j:number)=>share(s<0?a-1-j:b+1+j,s<0?a-1-j:b+1+j,d+4,e-4,dark),soft=at(0)<.85?1:0;while(k<30&&at(k+soft)>.85)k++;return k<30?k:0}
      k=Math.min(side(-1),side(1));if(k>1){o.side=k/256;o.sideInk=ink(family,a-k,a-1,row*128+d+6,row*128+e-6)}
      if(name==='investor'){o.sill=.06;o.box=.055;o.side=0;o.sillInk=o.boxInk=ink(family,a,b,row*128+e+2,row*128+e+7)}
      if(name==='clay'){o.sill=.02;o.box=.07;o.side=0;o.sillInk=[.55,.53,.5];o.boxInk=ink(family,a+2,b-2,row*128+e+3,row*128+e+8)}
      out.openings[row].push(o)
    }
    for(const [a,b,d,e,n] of group(dark)){const w=(b-a+1)/256,h=(e-d+1)/128;if(w>.05&&w<.12&&h>.17&&h<.34&&n>(b-a+1)*(e-d+1)*.6)out.units[row].push({x0:a/256,x1:(b+1)/256,y0:(h>.24?d+(h-.235)*128:d)/128,y1:(e+1)/128,bay:Math.floor((a+b)/2/256*3)})}
  }
  // Two touch a window frame in the mask and are not found as pieces of their own.
  const missed=name==='ribs61'?[1,172,196,32,59]:name==='panel'?[0,62,86,41,65]:undefined
  if(missed){const [row,x0,x1,y0,y1]=missed;out.units[row].push({x0:x0/256,x1:x1/256,y0:y0/128,y1:y1/128,bay:Math.floor((x0+x1)/2/256*3)})}
  cells.set(family,out);return out
}
const f=Math.fround,fr=(v:number)=>f(v-Math.floor(v))
/** room_seed in common.wesl, in the same 32 bits. */
export function seed(x:number,y:number):RGB{
  let a=fr(f(f(x)*f(.1031))),b=fr(f(f(y)*f(.1030))),c=fr(f(f(x)*f(.0973)))
  const d=f(f(f(a*f(b+f(33.33)))+f(b*f(a+f(33.33))))+f(c*f(c+f(33.33))));a=f(a+d);b=f(b+d);c=f(c+d)
  return [fr(f(f(a+b)*c)),fr(f(f(a+c)*b)),fr(f(f(b+c)*a))]
}
export const rowOf=(family:number,bay:number,storey:number)=>{const fixed=(kits[family] as any).row;return fixed??(seed(bay+family*0+cellOf(kits[family] as any,family)*7,storey+3)[1]>=.5?1:0)}
// Old sheets, measured on a 434 unit square. See apartment-details.ts.
export const padX=434*.007,spanX=434-2*padX,spanY=217*(1-2*.009)
/** What the picture shows here. */
export function picture(kind:number,u:number,v:number){
  const storey=Math.floor(v*2+.0001),up=v*2-storey
  if(kind>=NOVI){
    const family=kind-NOVI;if(blank(kind))return WALL
    const m=mask(family,Math.floor((u-Math.floor(u))*256),rowOf(family,Math.floor(u*3),storey)*128+Math.floor(Math.min(.999,Math.max(0,up))*128))
    return m>200?PANE:m<40?PRINT:WALL
  }
  const plan=layouts[kind-1];if(!plan)return PRINT
  const x=padX+(u-Math.floor(u))*spanX,upper=((storey%2)+2)%2,y=217+(upper?0:spanY)-up*spanY,[top,base]=plan.rows[upper]
  const old=kind<5,metre=spanX/9
  for(const [a,b] of plan.bays){if(x>a-3&&x<b+3&&y>top-3&&y<base+4)return PANE;if(x>a-metre*.3&&x<b+metre*.3&&y>top-(old?34:8)&&y<base+(old?22:8))return PRINT}
  if((kind===6||kind===7)&&x>140&&x<295)return PRINT
  if(kind===8&&x>78&&x<150&&!upper)return PRINT
  if(kind===6&&(x>68&&x<138&&!upper||x>245&&x<304&&upper))return PRINT
  return old&&(y<top-34||y>base+22)&&(up<.07||up>.93)?PRINT:WALL
}

