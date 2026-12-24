// Build local meshes with baked skylight from an orthographic hemisphere.
// Usage: node scripts/landmarks/bake.mjs [parliament ...]
import { gzipSync } from 'node:zlib'
import { writeFileSync, mkdirSync, readdirSync, readFileSync } from 'node:fs'
import { Vector3, Color } from 'three'
import { MeshBook, finishes, cos, sin, sqrt } from './kit.mjs'

const means=JSON.parse(readFileSync(new URL('finishes.json',import.meta.url),'utf8'))
// Distant models take the mean colour of a textured finish on the plain
// material (mean .905), so they need no further draw calls or images.
function flatten(buckets){
  finishes.forEach((name,i)=>{
    // Petals cover only part of a flower bed, see lighting.ts.
    const k=name==='flowers'?[.5,.5,.42]:means[name].map(v=>v/.905),cache=new Map()
    for(const tri of buckets[10+i]){
      if(!cache.has(tri[0])){
        const c=new Color(tri[0]);c.setRGB(...c.toArray().map((v,j)=>Math.min(1,v*k[j])));cache.set(tri[0],c.getHex())
      }
      buckets[0].push([cache.get(tri[0]),...tri.slice(1)])
    }
    buckets[10+i]=[]
  })
}

function indexTriangles(tris) {
  const points=[],normals=[],colors=[],faces=[]
  const index=new Map()
  const colorCache=new Map()
  for (const tri of tris){
    const color=tri[0]
    if (!colorCache.has(color))colorCache.set(color,new Color(color).toArray())
    for (let i=1;i<=3;i++){
      const q=tri[i].map(k=>Math.round(k/.0055))
      if (q.some(v=>!Number.isFinite(v)||Math.abs(v)>32767))throw Error('Invalid geometry '+JSON.stringify(tri))
      const n=tri[i+3].map(k=>Math.round(k*127))
      if (n.some(v=>!Number.isFinite(v)||Math.abs(v)>127))throw Error('Invalid normals '+JSON.stringify(tri))
      const key=q.join(',')+':'+n.join(',')+':'+color
      let ix=index.get(key)
      if (ix===undefined){
        ix=points.length/3
        points.push(...q)
        normals.push(...n)
        colors.push(...colorCache.get(color))
        index.set(key,ix)
      }
      faces.push(ix)
    }
  }
  return {points:new Int16Array(points),normals:new Int8Array(normals),colors:new Float32Array(colors),faces:new Uint32Array(faces),count:points.length/3}
}

function ambientOcclusion(meshes,near) {
  const S=near?1440:768
  const steps=near?26:12
  const depth=new Float32Array(S*S)
  for (const m of meshes){
    m.screen=new Float32Array(m.points.length)
    m.occluded=new Float32Array(m.count)
    m.energy=new Float32Array(m.count)
  }
  const shade=({screen:p,faces})=>{
    for(let j=0;j<faces.length;j+=3){
      const i0=3*faces[j],i1=3*faces[j+1],i2=3*faces[j+2]
      const ax=p[i0],ay=p[i0+1],az=p[i0+2]
      const bx=p[i1],by=p[i1+1],bz=p[i1+2]
      const cx=p[i2],cy=p[i2+1],cz=p[i2+2]
      const ux=bx-ax,uy=by-ay,vx=cx-ax,vy=cy-ay
      const det=ux*vy-uy*vx
      if (det<.001)continue
      const inv=1/det
      const l=Math.ceil(Math.min(ax,bx,cx)),r=Math.floor(Math.max(ax,bx,cx))
      const b=Math.ceil(Math.min(ay,by,cy)),t=Math.floor(Math.max(ay,by,cy))
      for(let y=b;y<=t;y++)for(let x=l;x<=r;x++){
        const i=y*S+x
        const x1=x-ax,y1=y-ay
        const s=(x1*vy-y1*vx)*inv,w=(y1*ux-x1*uy)*inv
        if(s<0||w<0||s+w>1)continue
        const h=az+s*(bz-az)+w*(cz-az)
        if(h>depth[i])depth[i]=h
      }
    }
  }
  for(let j=0;j<steps;j++) {
    depth.fill(-Infinity)
    const phi=(j+.3)*2.39996323
    const height=(j+.5)/steps,r=sqrt(1-height*height)
    const d=new Vector3(cos(phi)*r,height,sin(phi)*r)
    const right=new Vector3(0,1,0).cross(d).normalize()
    const up=d.clone().cross(right)
    let l=1e9,rgt=-1e9,b=1e9,t=-1e9
    for(const {points:p,screen:q} of meshes){
      for(let i=0;i<p.length;i+=3){
        const x=p[i]*.0055,y=p[i+1]*.0055,z=p[i+2]*.0055
        const X=x*right.x+y*right.y+z*right.z
        const Y=x*up.x+y*up.y+z*up.z
        q[i]=X;q[i+1]=Y;q[i+2]=x*d.x+y*d.y+z*d.z
        l=Math.min(l,X);rgt=Math.max(rgt,X)
        b=Math.min(b,Y);t=Math.max(t,Y)
      }
    }
    const sx=(S-6)/(rgt-l),sy=(S-6)/(t-b)
    const tex=1/Math.min(sx,sy)
    for(const mesh of meshes){
      const q=mesh.screen
      for(let i=0;i<q.length;i+=3){q[i]=(q[i]-l)*sx+2; q[i+1]=(q[i+1]-b)*sy+2}
      shade(mesh)
    }
    for(const {screen:q,normals:n,occluded:o,energy:e} of meshes){
      for(let i=0,a=0;i<q.length;i+=3,a++){
        const cosA=(d.x*n[i]+d.y*n[i+1]+d.z*n[i+2])/127
        if(cosA<=0)continue
        const bias=tex*1.15/Math.max(.08,cosA)
        const z=depth[Math.round(q[i])+S*Math.round(q[i+1])]-q[i+2]
        if(z>bias)o[a]+=cosA*(.65+.35/(1+.35*z))
        e[a]+=cosA
      }
    }
  }
  for(const m of meshes){
    for(let i=0;i<m.count;i++){
      if (m.kind===8) continue
      const ao=1-.62*m.occluded[i]/Math.max(.3,m.energy[i])
      const normalY=m.normals[3*i+1]/127
      const height=m.points[3*i+1]*.0055
      const wallDirt=1-.13*Math.exp(-Math.max(0,height)/1.2)
      const s=(1-.14*Math.max(0,-normalY))*ao*wallDirt
      for(let j=0;j<3;j++)m.colors[i*3+j]*=s
    }
  }
}
const u32=(...values)=>Buffer.from(new Uint32Array(values).buffer)
// Adjacent triangles usually share the last few vertices and differ by
// small distances. Storing differences in separate byte planes lets gzip
// reuse those sequences irrespective of the landmark's position or size.
function delta(data,channels) {
  const result=Buffer.alloc(data.byteLength)
  for(let k=0;k<channels;k++){
    let previous=0
    for(let i=k,offset=k*data.length/channels;i<data.length;i+=channels,offset++){
      const difference=data[i]-previous
      previous=data[i]
      for(let j=0;j<data.BYTES_PER_ELEMENT;j++)result[offset+data.length*j]=difference>>8*j
    }
  }
  return result
}
const folder = new URL('../../public/landmarks/', import.meta.url)
mkdirSync(folder, {recursive:true})
const names = process.argv.length > 2 ? process.argv.slice(2) :
  readdirSync(folder).filter(id=>id.endsWith('.lm')).map(id=>id.slice(0,-3))
for(const id of names){
  const file=new URL('./'+id+'.mjs',import.meta.url)
  const build=(await import(file.href)).default
  const chunks=[u32(0x324d4c42)]
  for(const near of [true,false]){
    const book=new MeshBook(near)
    build(book)
    if(!near)flatten(book.buckets)
    const grain=Math.round(book.grain/(2*Math.PI)*4096)&4095
    const meshes=book.buckets.map((tris,kind)=>({...indexTriangles(tris),kind})).filter(m=>m.count>0)
    ambientOcclusion(meshes,near)
    chunks.push(u32(meshes.length))
    meshes.forEach(({points,normals,colors,faces,count,kind})=>{
      const rgb=new Uint8Array(colors.length)
      for(let i=0;i<colors.length;i++)rgb[i]=Math.min(255,Math.round(colors[i]*255))
      chunks.push(u32(count,faces.length,kind<10?kind:kind|grain<<8),delta(points,3),delta(normals,3),Buffer.from(rgb.buffer),delta(faces,1))
    })
    console.log(id,near?'near':'far',meshes.map(m=>m.count+' vertices, '+m.faces.length/3+' triangles').join(' + '))
  }
  const fileData=gzipSync(Buffer.concat(chunks),{level:9})
  writeFileSync(new URL('../../public/landmarks/'+id+'.lm',import.meta.url),fileData)
  console.log(id,(fileData.length/1024).toFixed(1)+' KiB')
}
