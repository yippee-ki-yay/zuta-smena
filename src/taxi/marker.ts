import * as T from 'three'
import {angle,clamp,closestT,dist,laneOffset,mix,type Roads,type XZ} from '../geo'
import type {Route} from '../navigation'
import type {TaxiShift} from './dispatch'
import type {TaxiStop} from './stops'

// The pin floats above the pavement. Its small shadow and tail keep the
// silhouette readable against both plaster and a dark shop window.
function pin(){
  const sheet=document.createElement('canvas')
  sheet.width=sheet.height=192
  const c=sheet.getContext('2d')!
  const tex=new T.CanvasTexture(sheet)
  tex.colorSpace=T.SRGBColorSpace
  const mesh=new T.Sprite(new T.SpriteMaterial({map:tex,toneMapped:false,depthWrite:false}))
  mesh.center.set(.5,.035)
  const draw=(kind:string)=>{
    c.clearRect(0,0,192,192)
    c.fillStyle='#111b25';c.lineWidth=5;c.strokeStyle='#fff3d2'
    c.beginPath()
    c.arc(96,78,70,.76,Math.PI-.76,true)
    c.lineTo(96,182);c.closePath();c.fill();c.stroke()
    c.fillStyle=kind==='drop'?'#70edbe':'#ffcd32'
    c.beginPath();c.arc(96,78,57,0,6.284);c.fill()
    c.fillStyle=c.strokeStyle='#111b25'
    if(kind==='pickup'){
      c.beginPath();c.arc(96,62,17,0,6.284);c.fill()
      c.beginPath();c.roundRect(65,84,62,24,[20,20,6,6]);c.fill()
    }else if(kind==='keys'){
      c.lineCap=c.lineJoin='round';c.lineWidth=11
      c.beginPath();c.arc(109,63,19,0,6.284);c.stroke()
      c.beginPath();c.moveTo(94,78);c.lineTo(67,105);c.lineTo(75,113);c.moveTo(79,93);c.lineTo(87,101);c.stroke()
    }else if(kind==='via'){
      c.lineCap=c.lineJoin='round';c.lineWidth=12
      c.beginPath();c.moveTo(67,78);c.lineTo(123,78);c.moveTo(101,56);c.lineTo(123,78);c.lineTo(101,100);c.stroke()
    }else{
      c.fillRect(71,48,8,63)
      for(let i=0;i<4;i++)for(let j=0;j<3;j++)if(!((i+j)%2))c.fillRect(79+i*11,48+j*11,11,11)
    }
    tex.needsUpdate=true
  }
  return {mesh,draw}
}
function decal(max:number,opacity:number){
  const pos=new T.BufferAttribute(new Float32Array(max*3),3).setUsage(T.DynamicDrawUsage)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',pos);geo.setDrawRange(0,0)
  const mat=new T.MeshBasicMaterial({color:0xffbd14,transparent:true,opacity,side:T.DoubleSide,forceSinglePass:true,
    toneMapped:false,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
  const mesh=new T.Mesh(geo,mat)
  mesh.frustumCulled=false
  let n=0
  const rect=(p:(x:number,y:number)=>void,x:number,y:number,w:number,h:number)=>{
    p(x,y);p(x+w,y);p(x,y+h)
    p(x+w,y);p(x+w,y+h);p(x,y+h)
  }
  const point=(x:number,y:number,z:number)=>{pos.setXYZ(n++,x,y,z)}
  const end=()=>{
    pos.needsUpdate=true;geo.setDrawRange(0,n)
    n=0
  }
  return {point,rect,end,mesh,mat}
}

export class CabMarkers{
  readonly root=new T.Group()
  private pin=pin()
  private border=decal(192,.9)
  private fill=decal(96,.19)
  private arrows=decal(144,.65)
  private goal?:TaxiStop
  private kind=''
  private elapsed=0
  private anchor=0
  private current?:Route
  private mark=-Infinity
  constructor(scene:T.Scene,private roads:Roads){
    this.root.name='VOZI curb and directions'
    this.root.add(this.pin.mesh,this.fill.mesh,this.border.mesh,this.arrows.mesh)
    this.root.visible=false
    scene.add(this.root)
  }
  private outline(t:TaxiStop,kind:string){
    const h=t.heading,c=Math.cos(h),s=Math.sin(h)
    const edge=this.border,floor=this.fill
    const p=(mesh:typeof edge)=>(u:number,v:number)=>{
      const x=t.x+u*c+v*s,z=t.z+u*s-v*c
      mesh.point(x,this.roads.land.at(x,z)+(mesh===edge?.117:.09),z)
    }
    const pt=p(edge),area=p(floor)
    if(kind!=='via'){
      for(let j=0;j<8;j++)floor.rect(area,-1.68,-4.8+j*1.2,3.36,1.2)
      for(const side of [-1,1]){
        const x=side===-1?-1.81:1.68
        for(let j=0;j<6;j++)edge.rect(pt,x,-4.97+j*1.68,.13,1.39)
        for(const y of [-4.97,4.78])edge.rect(pt,side===-1?-1.81:.48,y,1.33,.19)
      }
    }
    edge.end();floor.end()
    const offset=kind==='pickup'||kind==='keys'?2.58:kind==='drop'?1.99:0
    const x=t.x+c*offset,z=t.z+s*offset
    this.anchor=this.roads.land.at(x,z)+(kind==='pickup'||kind==='keys'?2.18:1.62)
    this.pin.mesh.position.set(x,this.anchor,z)
    this.pin.draw(kind)
    const col=kind==='drop'?0x56f3af:0xffc326
    edge.mat.color.setHex(col);floor.mat.color.setHex(col)
    this.goal=t;this.kind=kind
  }
  private turns(route:Route|undefined,remaining:number){
    if(this.current===route&&Math.abs(this.mark-remaining)<3)return
    this.mark=remaining;this.current=route
    const m=this.arrows
    if(!route){m.end();return}
    const from=route.distance-remaining
    let next=10*Math.ceil((from+6)/10)
    for(const leg of route.legs){
      if(leg.along>from+66||next>route.distance-8)break
      if(leg.along+leg.distance<next)continue
      const h=angle(leg),c=Math.cos(h),s=Math.sin(h),seg=leg.seg
      // Stay off the kerb at street corners. On roads with several
      // lanes the first driving lane is sometimes reserved for buses.
      const offset=laneOffset(seg.road,leg.rev,seg.road.lanes>3?1:0)
      while(next<=Math.min(leg.along+leg.distance,from+66,route.distance-8)){
        const f=clamp((next-leg.along)/leg.distance)
        const x=mix(leg.start.x,leg.end.x,f)+offset*c,z=mix(leg.start.z,leg.end.z,f)+offset*s
        const point=(u:number,v:number)=>{
          const a=x+u*c+v*s,b=z+u*s-v*c
          m.point(a,.105+(seg.elevated?mix(seg.ya,seg.yb,closestT(seg,a,b)):this.roads.land.at(a,b)),b)
        }
        for(const side of [-.97,.97]){
          point(0,.86);point(side,-.06);point(0,.22)
          point(side,-.06);point(side,-.7);point(0,.22)
        }
        next+=10
      }
    }
    m.end()
  }
  update(dt:number,t:TaxiShift,s:XZ,clean:boolean){
    this.elapsed+=dt
    const target=t.target
    this.root.visible=!clean&&!!target&&!t.locked
    if(!this.root.visible||!target)return
    const d=dist(s,target),kind=t.pickup?'pickup':t.keys?'keys':t.via?'via':'drop'
    const close=d<115&&t.approachDistance<127
    if(close&&(target!==this.goal||kind!==this.kind))this.outline(target,kind)
    this.pin.mesh.visible=this.fill.mesh.visible=this.border.mesh.visible=close
    if(close){
      const beat=Math.sin(this.elapsed*3.8)
      this.pin.mesh.scale.setScalar(clamp(d*.073,.82,3.8))
      this.pin.mesh.material.opacity=clamp((115-d)/18)*clamp((d-1.25)*.61)
      this.pin.mesh.position.y=this.anchor+beat*.08
      this.fill.mat.opacity=.195+.055*beat
      this.border.mat.opacity=.845+.15*beat
    }
    this.turns(t.rides.route,t.rides.step?.remaining??t.rides.route?.distance??0)
  }
}
