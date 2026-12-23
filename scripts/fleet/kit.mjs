/** Shared traffic mesh builder. Right +X, up +Y, forward -Z.
 * Metre coordinates, origin on the road halfway between bumpers.
 * One indexed draw per vehicle family and level of detail. */
import { Vector3 as V } from 'three'

const { PI, hypot, abs, sqrt, sin, cos, max, min, round } = Math
const mix = (a,b,t) => a+(b-a)*t
const sat = t => max(0,min(1,t))
const v = (x,y,z) => new V(x,y,z)
const dx = (s=1) => v(s,0,0), dy = (s=1) => v(0,s,0), dz = (s=1) => v(0,0,s)
const signs=[-1,1]
const rgb = hex => [parseInt(hex.slice(0,2),16), parseInt(hex.slice(2,4),16), parseInt(hex.slice(4,6),16)]
const shade=(hex,k)=>rgb(hex).map(c=>round(min(255,k*c)))
const curve=(t,pts)=>{
  for(let i=1;i<pts.length;i++) if(t<=pts[i][0]) {
    const [x1,y1]=pts[i-1], [x2,y2]=pts[i]
    return mix(y1,y2,sat((t-x1)/(x2-x1)))
  }
  return pts[pts.length-1][1]
}
const white='ffffff', black='111218', rubber='23242a', silver='b5b5af'
const [MATTE, BODY, GLASS, STEEL, BRAKE, LOW_BEAM, PLATE, TAXIPLATE, TAXI, BUSFRONT,
  BUSNUMBER, BUSID, MARKER, DRL, CREST, TAXIDOOR, BUSWINDOW, BUSDOOR, CARGOSTRIPE, WINDSCREEN, REAR_GLASS, DOOR_GLASS, QUARTER_GLASS] = Array.from({length:23},(_,i)=>i)

class Model {
  verts=[]
  indices=[]
  pivot=null

  vertex(p, tint, kind, u=0, t=0) {
    const c=typeof tint==='string'?rgb(tint):tint
    this.verts.push({p,n:new V(),c,kind,u:this.pivot?.[0]??u,t:this.pivot?.[1]??t,rotate:this.pivot?1:0})
    return this.verts.length-1
  }

  tri(a,b,c,hint) {
    const [p,q,r]=[a,b,c].map(i=>this.verts[i].p)
    const n=q.clone().sub(p).cross(r.clone().sub(p))
    if (n.lengthSq()<1e-16) return
    if(n.dot(hint)<0) { n.negate(); [a,b]=[b,a] }
    n.normalize()
    this.indices.push(a,b,c)
    for(const i of [a,b,c])this.verts[i].n.add(n)
  }

  grid(nx,ny,position,color,hint,kind=MATTE) {
    const ids=[]
    for(let j=0;j<=ny;j++) for(let i=0;i<=nx;i++) {
      const u=i/nx,t=j/ny
      ids.push(this.vertex(position(u,t,i,j),typeof color==='function'?color(u,t,i,j):color,kind,u,t))
      if(i&&j) {
        const d=ids.length-1
        const n=typeof hint==='function'?hint((i-.5)/nx,(j-.5)/ny,i,j):hint
        this.tri(ids[d-nx-2],ids[d-nx-1],ids[d-1],n)
        this.tri(ids[d-nx-1],ids[d],ids[d-1],n)
      }
    }
  }

  quad(a,b,c,d,color,hint,kind=MATTE) {
    const ids=[a,b,c,d].map((p,i)=>this.vertex(p,color,kind,+(i===1||i===2),+(i>=2)))
    this.tri(ids[0],ids[1],ids[2],hint)
    this.tri(ids[2],ids[3],ids[0],hint)
  }

  rod(start,end,width,color,kind=MATTE,depth=width) {
    const f=end.clone().sub(start).normalize()
    const a=(abs(f.y)<.98?dy():dx()).cross(f).normalize().multiplyScalar(width*.5)
    const b=f.clone().cross(a).normalize().multiplyScalar(depth*.5)
    const offsets=[a.clone().add(b),b.clone().sub(a),a.clone().add(b).negate(),a.clone().sub(b)]
    for(let i=0;i<4;i++) {
      const p=offsets[i], q=offsets[(i+1)%4]
      this.quad(start.clone().add(p),start.clone().add(q),end.clone().add(q),end.clone().add(p),
        color,p.clone().add(q),kind)
    }
    this.quad(...offsets.map(p=>start.clone().add(p)),color,f.clone().negate(),kind)
    this.quad(...offsets.map(p=>end.clone().add(p)),color,f,kind)
  }

  box(x,y,z,w,h,d,color,kind=MATTE) {
    this.rod(v(x,y,z-d*.5),v(x,y,z+d*.5),w,color,kind,h)
  }

  bytes() {
    if(this.verts.length>=65536)throw Error('Geometry exceeds uint16')
    const size=8+18*this.verts.length+2*this.indices.length
    const buf=Buffer.alloc(size)
    buf.writeUInt32LE(this.verts.length,0)
    buf.writeUInt32LE(this.indices.length,4)
    let o=8
    // Preserve sharp seams between materials, but soften the turn at joins
    // where the fender, roof and end panels were sampled separately.
    const coincident = new Map()
    for(const vertex of this.verts){
      if(vertex.kind!==BODY)continue
      const {p,n}=vertex
      const key=[p.x,p.y,p.z].map(v=>round(v*2000)).join()
      const cluster=coincident.get(key)??[]
      cluster.push(n.normalize())
      coincident.set(key,cluster)
    }
    for(const cluster of coincident.values()){
      if(cluster.length<2)continue
      const mean=cluster.reduce((p,q)=>p.add(q),new V()).normalize()
      for (const n of cluster)if(mean.dot(n)>.56)n.lerp(mean,.60).normalize()
    }
    for(const {p,n,c,kind,u,t,rotate} of this.verts) {
      n.normalize()
      for(let j=0;j<3;j++) {
        const milli=round(p.getComponent(j)*2000)
        if(!Number.isFinite(milli))throw Error('Non-finite vertex')
        buf.writeInt16LE(milli,o+2*j)
        buf.writeInt8(round(n.getComponent(j)*127),o+6+j)
        buf[o+9+j]=c[j]
      }
      buf[o+12]=kind
      buf[o+13]=rotate
      buf.writeInt16LE(round(u*4096),o+14)
      buf.writeInt16LE(round(t*4096),o+16)
      o+=18
    }
    for(const i of this.indices) {
      buf.writeUInt16LE(i,o)
      o+=2
    }
    return buf
  }
}

// A tyre wall and pressed rim, followed by the hub and spokes for close views.
function wheel(m,level,s,axle,side,r,type) {
  const close=level===0, far=level===2, bus=type===4, steel=type===6||type===7||bus
  const x=side-.010
  const n=close?18:far?7:11
  m.pivot = far ? null : [r,axle]
  const point=(angle,depth,radius)=>v(s*(x+depth*r),r+r*radius*cos(angle),axle+r*radius*sin(angle))
  function cylinder(a,b,ra,rb,col,kind=MATTE) {
    m.grid(n,1,(u,t)=>point(2*PI*u,mix(a,b,t),mix(ra,rb,t)),col,
      u=>v(s*(ra-rb),(b-a)*cos(2*PI*u),(b-a)*sin(2*PI*u)),kind)
  }
  if(close){
    cylinder(-.63,-.53,.82,1,'1a1b1f')
    cylinder(-.53,-.11,1,1,'2f3035')
    cylinder(-.11,-.022,1,.94,'222429')
    cylinder(-.022,0,.94,.78,'1b1d22')
    cylinder(0,-.014,.78,.706,'222429')
  }else{
    cylinder(-.48,-.035,1,1,'191b1e')
    cylinder(-.035,0,1,.636,rubber)
  }
  if(far){
    cylinder(0,0,.636,0,'87888b')
  }else{
    cylinder(0,.012,close?.714:.636,.60,'d2d1c9',STEEL)
    cylinder(.012,-.041,.60,.43,steel?'909395':'45474d',STEEL)
    cylinder(-.041,-.034,.43,.14,steel?'aaaeb0':'383b41',STEEL)
    cylinder(-.034,-.013,.14,0,'959a9c',STEEL)
    if(close){
      const count=steel?10:type===1||type===3?7:5
      for(let i=0;i<count;i++) {
        const a=i*2*PI/count
        if(steel) {
          m.quad(point(a-.127,.011,.569),point(a+.127,.011,.569),
            point(a+.12,-.011,.453),point(a-.12,-.011,.453),black,dx(s))
        }else{
          for(let j=0;j<(type===0?1:2);j++){
            const t=a+j*.22
            m.quad(point(a-.22,.034,.158),point(a+.16,.034,.158),point(t+.085,.024,.655),
              point(t-.084,.024,.655),'cecfce',dx(s),STEEL)
          }
        }
      }
      cylinder(-.014,.038,.20,.167,'a5a8ad',STEEL)
      cylinder(.038,.038,.168,0,steel?'65686a':'25282b',STEEL)
    }
  }
  m.pivot=null
}

export { V, PI, hypot, abs, sqrt, sin, cos, max, min, round, mix, sat, v, dx, dy, dz, signs, rgb, shade, curve, white, black, rubber, silver,
  MATTE, BODY, GLASS, STEEL, BRAKE, LOW_BEAM, PLATE, TAXIPLATE, TAXI, BUSFRONT,
  BUSNUMBER, BUSID, MARKER, DRL, CREST, TAXIDOOR, BUSWINDOW, BUSDOOR, CARGOSTRIPE, WINDSCREEN, REAR_GLASS, DOOR_GLASS, QUARTER_GLASS,
  Model, wheel }
