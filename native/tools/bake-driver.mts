// The driver's hands in nine poses, his arms, watch and cigarette, and the
// pictures on his skin. bake-art.mts calls this, src/driver.rs reads it.
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {gunzipSync} from 'node:zlib'
import {root} from './browser.mts'

type Picture=(file:string,side?:number,flip?:boolean)=>Promise<{data:Uint8Array,w:number,h:number}>
type Write=(name:string,layers:Uint8Array[],side:number,srgb:boolean,tall?:number)=>void
/** What a corner is made of, after the seven finishes of the driver's own model. */
const HAND=8,ARM=9,STEEL=10,DIAL=11,PAPER=12
const POSES=9,RINGS=40,SIDES=113

export async function driver(array:Write,raw:Picture){
  const out=join(root,'native/baked/driver');mkdirSync(out,{recursive:true})
  const T=await import('three')
  const {decodeHandModel,Arm,DriverLight}=await import('../../src/driver/anatomy.ts')
  const {caseGeometry,strapGeometry,faceGeometry}=await import('../../src/driver/watch-shell.ts')
  const {cigaretteBody}=await import('../../src/driver/cigarette.ts')
  const {MeshoptSimplifier}=await import('meshoptimizer');await MeshoptSimplifier.ready

  const hands=decodeHandModel(new Uint8Array(readFileSync(join(root,'public/yugo/hands.yg'))))
  // The sleeve end of the model is cut off: keep only the corners in use.
  const old=hands.index!.array,place=new Map<number,number>(),kept:number[]=[]
  const keep=(i:number)=>{let to=place.get(i);if(to===undefined){to=kept.length;place.set(i,to);kept.push(i)}return to}
  const faces=Array.from(old,keep),grips=[677,854,679,862].map(keep),count=kept.length
  const shapes=[[hands.attributes.position,hands.attributes.normal],...hands.morphAttributes.position!.map((p,k)=>[p,hands.morphAttributes.normal![k]])]
  const cast=Buffer.alloc((count*POSES+2*RINGS*SIDES)*16)
  shapes.forEach(([p,n],pose)=>kept.forEach((i,k)=>{
    const o=(pose*count+k)*16
    ;[p.getX(i),p.getY(i),p.getZ(i)].forEach((v,j)=>cast.writeFloatLE(v,o+j*4))
    ;[n.getX(i),n.getY(i),n.getZ(i)].forEach((v,j)=>cast.writeInt8(Math.round(127*v),o+12+j))
  }))
  const corners:number[][]=[],near:number[]=[],far:number[]=[]
  const colour=hands.attributes.color,uv=hands.attributes.uv,detail=hands.attributes.handDetail
  // position, normal, colour and finish, two sets of coordinates
  const simpler=(index:number[],at:Float32Array,share:number,error:number)=>
    Array.from(MeshoptSimplifier.simplify(new Uint32Array(index),at,3,Math.floor(index.length*share/3)*3,error,['LockBorder'])[0])
  const rest=new Float32Array(kept.flatMap(i=>[hands.attributes.position.getX(i),hands.attributes.position.getY(i),hands.attributes.position.getZ(i)]))
  const finer=simpler(faces,rest,.5,.004),plainer=simpler(faces,rest,.12,.03)
  for(const side of [0,1]){
    const first=corners.length
    for(const i of kept)corners.push([place.get(i)!,side,0,0,1,0,colour.getX(i),colour.getY(i),colour.getZ(i),HAND+.5,uv.getX(i)+side*.5,uv.getY(i),detail.getX(i),detail.getY(i)])
    // A mirrored hand turns its triangles round.
    const facing=(list:number[])=>list.map((v,i)=>first+(side?v:list[i-i%3+[0,2,1][i%3]]))
    near.push(...facing(finer));far.push(...facing(plainer))
  }
  for(const side of [0,1]){
    const sign=side?1:-1,hand=new T.Mesh(hands,new T.MeshStandardMaterial());hand.scale.x=sign
    const arm:any=new Arm(sign,hand,new T.Texture(),new DriverLight({illuminate(){},update(){}} as any)),geo=arm.mesh.geometry
    const first=corners.length,tube:number[]=[]
    for(let k=0;k<RINGS*SIDES;k++){
      const o=(count*POSES+side*RINGS*SIDES+k)*16,x=arm.section[2*k],y=arm.section[2*k+1]
      cast.writeFloatLE(x,o);cast.writeFloatLE(y,o+4)
      // The last ring is the rim of the hand itself, so no gap can open.
      if(k>=(RINGS-1)*SIDES)cast.writeUInt32LE(keep(arm.rim[k%SIDES]),o+8)
      corners.push([k,side,1,0,1,0,geo.attributes.color.getX(k),geo.attributes.color.getY(k),geo.attributes.color.getZ(k),ARM+.5,geo.attributes.uv.getX(k),geo.attributes.uv.getY(k),0,0])
      tube.push(x,y,Math.floor(k/SIDES)*.0125)
    }
    if(kept.length!==count)throw Error('The wrist is not part of the hand')
    const own=Array.from(geo.index.array as ArrayLike<number>)
    near.push(...own.map(v=>v+first));far.push(...simpler(own,new Float32Array(tube),.25,.03).map(v=>v+first))
  }
  // What moves as one piece: 0 the watch, 1 the cigarette.
  const rigid=(g:any,piece:number,finish:number)=>{
    const first=corners.length,p=g.attributes.position,n=g.attributes.normal,c=g.attributes.color,u=g.attributes.uv,hot=g.attributes.coal
    for(let i=0;i<p.count;i++)corners.push([p.getX(i),p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i),c?c.getX(i):1,c?c.getY(i):1,c?c.getZ(i):1,finish+.5,u?u.getX(i):0,u?u.getY(i):0,hot?hot.getX(i):0,piece])
    for(const list of [near,far])list.push(...Array.from(g.index.array as ArrayLike<number>,v=>v+first))
  }
  rigid(caseGeometry(),0,STEEL);rigid(strapGeometry(),0,STEEL);rigid(faceGeometry(),0,DIAL);rigid(cigaretteBody(),1,PAPER)

  // magic, corners, triangles' corners near and far, corners of a hand, the
  // four that hold the cigarette; then corners, indices and the cast.
  const head=Buffer.from(new Uint32Array([0x3153485a,corners.length,near.length,far.length,count,...grips]).buffer)
  writeFileSync(join(out,'hands.zsh'),Buffer.concat([head,Buffer.from(new Float32Array(corners.flat()).buffer),Buffer.from(new Uint32Array([...near,...far]).buffer),cast]))
  console.log('driver',count,'corners a hand',near.length/3,'triangles near',far.length/3,'far')

  const portrait=await raw('yugo/driver.webp'),arms=await raw('yugo/forearms.webp',undefined,true)
  array('../driver/portrait',[portrait.data],portrait.w,true,portrait.h)
  array('../driver/arms',[arms.data],arms.w,true)
  const grain=gunzipSync(readFileSync(join(root,'public/yugo/surfaces.bin.gz'))),n=128*128*4
  array('../driver/grain',Array.from({length:8},(_,k)=>new Uint8Array(grain.subarray(k*n,(k+1)*n))),128,false)
}

/** His model is rounded to whole millimetres, which shows where it is thinnest:
 * the hem of the vest is torn into teeth and the rims of his glasses are
 * angular. Here the hem is cut straight and the rims are bent anew. A corner
 * is 12 numbers: place, normal, colour with the finish, coordinates. */
export function tidy(buf:Buffer,corners:number[]){
  type Point=[number,number,number]
  const f=Array.from(new Float32Array(buf.buffer,buf.byteOffset,buf.length/4)),finish=(i:number)=>Math.floor(f[i*12+9]+.02)
  const at=(i:number)=>f.slice(i*12,i*12+3) as Point,key=(i:number)=>at(i).map(v=>v.toFixed(4)).join()
  /** The open edges of one finish, as closed rings of places. */
  const edges=(want:number)=>{
    const uses=new Map<string,number>(),next=new Map<string,string[]>(),place=new Map<string,Point>()
    for(let t=0;t<corners.length;t+=3){
      const tri=corners.slice(t,t+3);if(finish(tri[0])!==want)continue
      const k=tri.map(key);tri.forEach((i,j)=>place.set(k[j],at(i)))
      k.forEach((a,j)=>{const b=k[(j+1)%3],e=a<b?a+'|'+b:b+'|'+a;uses.set(e,(uses.get(e)??0)+1)})
    }
    for(const [e,n] of uses)if(n===1){const [a,b]=e.split('|');next.set(a,[...next.get(a)??[],b]);next.set(b,[...next.get(b)??[],a])}
    const seen=new Set<string>(),rings:Point[][]=[]
    for(const first of next.keys()){
      const ring:Point[]=[];let now:string|undefined=first
      while(now&&!seen.has(now)){seen.add(now);ring.push(place.get(now)!);now=next.get(now)!.find(k=>!seen.has(k))}
      if(ring.length>2)rings.push(ring)
    }
    return rings
  }
  const hem=new Set(edges(4).flat().filter(p=>p[1]<.58).map(p=>p.map(v=>v.toFixed(4)).join()))
  for(let i=0;i<f.length/12;i++)if(hem.has(key(i)))f[i*12+1]=.5628

  const minus=(a:Point,b:Point)=>a.map((v,k)=>v-b[k]) as Point,unit=(a:Point)=>{const l=Math.hypot(...a);return a.map(v=>v/l) as Point}
  const cross=(a:Point,b:Point):Point=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
  const rims=edges(1).map(ring=>{
    for(let pass=0;pass<6;pass++)ring=ring.map((p,i)=>p.map((v,k)=>v/2+(ring.at(i-1)![k]+ring[(i+1)%ring.length][k])/4) as Point)
    return ring
  })
  const gold=Array.from({length:f.length/12},(_,i)=>i).filter(i=>finish(i)===2),colour=f.slice(gold[0]*12+6,gold[0]*12+10)
  const worn=new Set(gold.filter(i=>rims.flat().some(p=>Math.hypot(...minus(at(i),p))<.0027)))
  const kept:number[]=[]
  for(let t=0;t<corners.length;t+=3)if(!corners.slice(t,t+3).every(i=>worn.has(i)))kept.push(...corners.slice(t,t+3))
  const SIDES=8,THICK=.00155
  for(const ring of rims){
    const first=f.length/12,n=ring.length,middle=ring.reduce((m,p)=>m.map((v,k)=>v+p[k]/n) as Point,[0,0,0] as Point)
    ring.forEach((p,i)=>{
      const along=unit(minus(ring[(i+1)%n],ring.at(i-1)!)),side=unit(cross(along,cross(minus(p,middle),along))),up=cross(along,side)
      for(let s=0;s<SIDES;s++){
        const [a,b]=[Math.cos(s/SIDES*2*Math.PI),Math.sin(s/SIDES*2*Math.PI)],out=side.map((v,k)=>v*a+up[k]*b)
        f.push(...p.map((v,k)=>v+out[k]*THICK),...out,...colour,0,0)
        const [j,r]=[(i+1)%n,(s+1)%SIDES],c=(i:number,s:number)=>first+i*SIDES+s
        kept.push(c(i,s),c(j,r),c(j,s),c(i,s),c(i,r),c(j,r))
      }
    })
  }
  console.log('driver',hem.size,'corners on the hem',rims.map(r=>r.length).join('+'),'on the rims',worn.size,'replaced')
  return {buf:Buffer.from(new Float32Array(f).buffer),corners:kept}
}
