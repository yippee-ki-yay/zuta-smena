import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const col=new T.Color()
/** Collects coloured shapes into one mesh for the delivery atlas. */
export class Parts {
  pieces:T.BufferGeometry[]=[]
  put(input:T.BufferGeometry,x:number,y:number,z:number,rgb:number,rx=0,ry=0,rz=0,print?:boolean){
    const g=input.index?input.toNonIndexed():input
    if(g!==input)input.dispose()
    g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z)
    const n=g.attributes.position.count
    const colors=new Float32Array(n*3),uv=g.attributes.uv
    col.setHex(rgb)
    for(let i=0;i<n;i++){
      const shade=.89+.11*g.attributes.normal.getY(i)
      colors[i*3]=col.r*shade
      colors[i*3+1]=col.g*shade
      colors[i*3+2]=col.b*shade
      if(print===undefined)uv.setXY(i,.03125,.9375)
      else uv.setXY(i,(print?.50:0)+.005+uv.getX(i)*.49,.196+uv.getY(i)*.575)
    }
    g.setAttribute('color',new T.BufferAttribute(colors,3))
    this.pieces.push(g)
  }
  box(x:number,y:number,z:number,w:number,h:number,d:number,c:number,r=0,rx=0,ry=0,rz=0){
    this.put(r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),x,y,z,c,rx,ry,rz)
  }
  oval(x:number,y:number,z:number,w:number,h:number,d:number,c:number,rx=0,ry=0,rz=0,n=12){
    this.put(new T.SphereGeometry(1,n,Math.ceil(n*.58)).scale(w,h,d),x,y,z,c,rx,ry,rz)
  }
  finish(){
    const g=mergeGeometries(this.pieces)
    for(const p of this.pieces)p.dispose()
    return g
  }
}
