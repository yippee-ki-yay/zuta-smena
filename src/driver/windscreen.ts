import * as T from 'three'
import {clamp,random} from '../geo'

type Point=[number,number]

// These are hairline fractures in laminated glass. Radiating cracks branch
// before the next concentric fracture. Each branch has a light and dark
// edge so the chip can be seen against both sky and asphalt.
function fracture(c:CanvasRenderingContext2D,cx:number,cy:number,seed:number,size:number){
  const rng=random(seed),rays=9+Math.floor(rng()*6)
  const {cos,sin,PI}=Math
  function line(points:Point[],width:number,intensity:number){
    c.lineJoin='round';c.lineCap='round'
    c.beginPath();c.moveTo(...points[0])
    for(const p of points.slice(1))c.lineTo(...p)
    c.strokeStyle='rgba(10,23,29,'+intensity*.61+')'
    c.lineWidth=width*1.53
    c.stroke()
    c.save()
    c.translate(.83,-.7)
    c.strokeStyle='rgba(231,249,255,'+intensity+')'
    c.lineWidth=width
    c.stroke()
    c.restore()
  }
  const arcs:Point[][]=[]
  for(let i=0;i<rays;i++){
    let a=(i+.39*rng())*PI*2/rays
    const length=(.26+rng()**1.52*1.55)*size
    let x=cx,y=cy,extent=0
    const points:Point[]=[[cx,cy]]
    for(let j=0;extent<length&&j<65;j++){
      const step=j<4?3+j*4:9+19*rng()
      a+=.29*(rng()-.5)+(rng()<.13?.7*(rng()-.5):0)
      const q:Point=[x+step*cos(a),y+step*sin(a)]
      points.push(q)
      if(j>3&&rng()<.235){
        const b=a+(rng()>.5?1:-1)*(.24+rng()*.61),w=step*(.7+2*rng())
        line([q,[q[0]+.45*w*cos(b+.09),q[1]+.45*w*sin(b+.09)],[q[0]+w*cos(b),q[1]+w*sin(b)]],.73,.42)
      }
      x=q[0];y=q[1];extent+=step
      if(j%2===1||extent>=length){
        line(points.splice(0),mixWidth(extent/length),.37+rng()*.39)
        points.push(q)
      }
      if(x<0||y<0||x>c.canvas.width||y>c.canvas.height)break
      if(j<5)(arcs[j]??=[]).push(q)
    }
  }
  for(const [j,arc] of arcs.entries())for(const [i,p] of arc.entries()){
    if(rng()>.92-j*.142)continue
    const q=arc[(i+1)%arc.length]
    line([p,[(p[0]+q[0])*.5+rng()*3-1.5,(p[1]+q[1])*.5+rng()*3-1.5],q],1.04-j*.097,.65)
  }
  for(let j=0;j<85;j++){
    const a=2*PI*rng(),r=rng()**2*22
    c.fillStyle='rgba(193,226,238,'+(.09+.72*rng())+')'
    c.beginPath();c.ellipse(cx+r*cos(a),cy+r*sin(a),.4+rng(),1.2+rng()*3,a-.8,0,2*PI);c.fill()
  }
}
const mixWidth=(f:number)=>1.77-1.1*clamp(f)

export class Windscreen{
  private layer?:T.Mesh<T.BufferGeometry,T.ShaderMaterial>
  private image?:T.CanvasTexture
  private grade=0
  private side=0
  /** `own` for a car whose panes carry their number and coordinates. */
  constructor(private root:T.Group,private glass:T.Mesh,private own=false){}
  private create(){
    const canvas=document.createElement('canvas')
    canvas.width=1792;canvas.height=832
    this.image=new T.CanvasTexture(canvas)
    this.image.anisotropy=4
    const material=new T.ShaderMaterial({
      uniforms:{cracks:{value:this.image},brightness:{value:1}},
      vertexShader:`
        varying vec3 vPane;
        void main(){
          vPane=${this.own?'vec3((uv.x-.02)/.96,uv.y,step(uv.x,.999))':'vec3(position.x*.75188+.5,(position.y-.884)*2.28,step(abs(normal.x),.64)*step(position.z,0.))'};
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec3 vPane;
        uniform sampler2D cracks;
        uniform float brightness;
        void main(){
          if(vPane.z<.5)discard;
          vec4 marks=texture2D(cracks,vPane.xy);
          if(marks.a<.028)discard;
          gl_FragColor=vec4(marks.rgb*brightness,marks.a*.86);
        }`,
      side:T.DoubleSide,depthWrite:false,transparent:true,polygonOffset:true,polygonOffsetFactor:-1
    })
    material.forceSinglePass=true
    const layer=this.layer=new T.Mesh(this.glass.geometry,material)
    layer.name='Laminated windscreen'
    layer.renderOrder=10
    this.root.add(layer)
  }
  impact(x:number,energy:number){
    if(!this.side&&energy>.12)this.side=x<0?-1:1
  }
  update(damage:number,night:boolean){
    const level=damage<255?0:damage<525?1:damage<763?2:damage<947?3:4
    if(level!==this.grade){
      this.grade=level
      if(level){
        if(!this.image)this.create()
        const image=this.image!
        const c=image.image.getContext('2d')!
        c.clearRect(0,0,c.canvas.width,c.canvas.height)
        if(!this.side)this.side=1
        const x=this.side<0?205:1072
        fracture(c,x,632,71943,level===1?165:293)
        if(level>1)fracture(c,this.side<0?956:249,174,8857,level===2?154:318)
        if(level>=3)fracture(c,this.side<0?763:427,765,406,286)
        if(level===4)fracture(c,183,303,186,349)
        image.needsUpdate=true
      }
    }
    if(this.layer){
      this.layer.material.uniforms.brightness.value=night?.72:1
      this.layer.visible=!!level
    }
  }
  repair(){this.update(0,false);this.side=0}
  dispose(){
    this.layer?.material.dispose()
    this.image?.dispose()
    this.layer?.removeFromParent()
  }
}
