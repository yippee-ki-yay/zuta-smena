import * as T from 'three'
import type {Roads,XZ} from '../geo'
import type {Collider} from '../physics'
import {fuelSites,type FuelSite} from './sites'
import {bay,bayAt,layout,nearestSite,solid,world,type Block} from './bay'

// Fascia colours. They are picked by name so every station of one chain
// matches, without copying anybody's livery.
const liveries=[0x2f6fb5,0xc9342c,0x2d8f62,0xd98a1c,0x6b4aa5,0x1c8ea0,0xb0293f,0x39424e]
function livery(name:string){
  let h=7
  for(const c of name)h=(h*31+c.charCodeAt(0))>>>0
  return liveries[h%liveries.length]
}
const names=[...new Set(fuelSites.map(s=>s.name))]
const row=1/names.length

// Every station name on one sheet, white on its own colour.
function nameSheet(){
  const sheet=document.createElement('canvas')
  sheet.width=512;sheet.height=128*names.length
  const c=sheet.getContext('2d')!
  names.forEach((name,i)=>{
    c.fillStyle='#'+livery(name).toString(16).padStart(6,'0')
    c.fillRect(0,i*128,512,128)
    c.fillStyle='#fff'
    c.textAlign='center';c.textBaseline='middle'
    let size=78
    do{c.font='700 '+size+'px "Barlow Condensed","Arial Narrow",Arial,sans-serif';size-=4}while(c.measureText(name.toUpperCase()).width>470&&size>24)
    c.fillText(name.toUpperCase(),256,i*128+68)
  })
  const tex=new T.CanvasTexture(sheet)
  tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=4
  return tex
}
// The pin that floats over the nearest pump when the car needs one.
function pumpPin(){
  const sheet=document.createElement('canvas')
  sheet.width=sheet.height=192
  const c=sheet.getContext('2d')!
  c.fillStyle='#111b25';c.lineWidth=5;c.strokeStyle='#fff3d2'
  c.beginPath();c.arc(96,78,70,.76,Math.PI-.76,true);c.lineTo(96,182);c.closePath();c.fill();c.stroke()
  c.fillStyle='#5edff7';c.beginPath();c.arc(96,78,57,0,6.284);c.fill()
  c.fillStyle=c.strokeStyle='#111b25'
  c.beginPath();c.roundRect(62,42,44,72,6);c.fill()
  c.fillStyle='#5edff7';c.fillRect(70,51,28,20)
  c.lineWidth=7;c.lineCap=c.lineJoin='round'
  c.beginPath();c.moveTo(106,70);c.lineTo(122,70);c.lineTo(122,100);c.arc(129,100,7,Math.PI,0,true);c.lineTo(136,60);c.lineTo(126,48);c.stroke()
  const tex=new T.CanvasTexture(sheet)
  tex.colorSpace=T.SRGBColorSpace
  const pin=new T.Sprite(new T.SpriteMaterial({map:tex,toneMapped:false,depthWrite:false,depthTest:false}))
  pin.center.set(.5,.035)
  pin.renderOrder=6
  return pin
}
function glow(){
  const sheet=document.createElement('canvas')
  sheet.width=sheet.height=64
  const c=sheet.getContext('2d')!,g=c.createRadialGradient(32,32,2,32,32,32)
  g.addColorStop(0,'#fff');g.addColorStop(.55,'#8a8474');g.addColorStop(1,'#000')
  c.fillStyle=g;c.fillRect(0,0,64,64)
  return new T.CanvasTexture(sheet)
}

class Boxes {
  pos:number[]=[];col:number[]=[];nor:number[]=[];uv:number[]=[]
  private c=new T.Color()
  // A box in a station's frame. `tint` may be one colour or one per face
  // pair [sides, top and bottom]. `sign` maps the name row on the two faces
  // that look along the lane.
  add(site:FuelSite,y:number,b:Block,tint:number,top=tint,sign=-1){
    const sin=Math.sin(site.heading),cos=Math.cos(site.heading)
    const hw=b.width*.5,hl=b.length*.5,y0=y+b.base,y1=y0+b.height
    const corner=(a:number,w:number,v:number)=>{
      const p=world(site,b.along+a,b.across+w)
      this.pos.push(p.x,v,p.z)
    }
    const face=(pts:[number,number,number][],n:[number,number,number],colour:number,map?:boolean)=>{
      // Along, across and up make a left-handed frame, so wind clockwise.
      const order=[0,2,1,0,3,2]
      this.c.setHex(colour)
      for(const i of order){
        const [a,w,v]=pts[i]
        corner(a,w,v)
        this.col.push(this.c.r,this.c.g,this.c.b)
        this.nor.push(sin*n[0]+cos*n[1],n[2],-cos*n[0]+sin*n[1])
        if(map)this.uv.push(i===0||i===3?1:0,1-(sign+(i<2?1:0))*row)
        else this.uv.push(.004,sign<0?0:1-(sign+.04)*row)
      }
    }
    // Normals are given as [along, across, up].
    face([[hl,-hw,y0],[hl,hw,y0],[hl,hw,y1],[hl,-hw,y1]],[1,0,0],tint,sign>=0)
    face([[-hl,hw,y0],[-hl,-hw,y0],[-hl,-hw,y1],[-hl,hw,y1]],[-1,0,0],tint,sign>=0)
    face([[hl,hw,y0],[-hl,hw,y0],[-hl,hw,y1],[hl,hw,y1]],[0,1,0],tint)
    face([[-hl,-hw,y0],[hl,-hw,y0],[hl,-hw,y1],[-hl,-hw,y1]],[0,-1,0],tint)
    face([[-hl,-hw,y1],[hl,-hw,y1],[hl,hw,y1],[-hl,hw,y1]],[0,0,1],top)
    face([[-hl,hw,y0],[hl,hw,y0],[hl,-hw,y0],[-hl,-hw,y0]],[0,0,-1],top)
  }
  build(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.col,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(this.nor,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    return g
  }
}

interface Built {root:T.Group;walls:Collider[]}

export class Forecourt {
  readonly root=new T.Group()
  readonly sites=fuelSites
  private built=new Map<FuelSite,Built>()
  private body:T.Material
  private lit=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,side:T.DoubleSide})
  private signs:T.MeshBasicMaterial
  private pool:T.MeshBasicMaterial
  private mark=new T.MeshBasicMaterial({color:0x5edff7,transparent:true,opacity:.5,depthWrite:false,toneMapped:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,side:T.DoubleSide})
  private pin=pumpPin()
  private clock=0
  private scan=0
  private close:FuelSite[]=[]
  constructor(scene:T.Scene,private roads:Roads,body:T.Material){
    this.body=body
    this.signs=new T.MeshBasicMaterial({map:nameSheet(),toneMapped:false,side:T.DoubleSide})
    this.pool=new T.MeshBasicMaterial({map:glow(),transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,
      polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,opacity:0})
    this.root.name='Fuel stations'
    this.pin.visible=false
    this.root.add(this.pin)
    scene.add(this.root)
  }
  private yAt(p:XZ){return this.roads.land.at(p.x,p.z)}
  private build(site:FuelSite):Built{
    const y=this.yAt(site),tone=livery(site.name),index=names.indexOf(site.name)
    const body=new Boxes(),light=new Boxes(),sign=new Boxes()
    const walls:Collider[]=[]
    for(const b of layout(site)){
      if(b.part==='island')body.add(site,y,b,0xa9a9a2,0xbdbcb4)
      else if(b.part==='roof')body.add(site,y,b,0xe9e8e2,0xd6d5cf)
      else if(b.part==='fascia'){
        // A coloured band around the roof edge: four thin slabs.
        const t=.09
        body.add(site,y,{...b,along:b.along+b.length*.5,length:t},tone)
        body.add(site,y,{...b,along:b.along-b.length*.5,length:t},tone)
        body.add(site,y,{...b,across:b.across+b.width*.5,width:t},tone)
        body.add(site,y,{...b,across:b.across-b.width*.5,width:t},tone)
      }else if(b.part==='column'||b.part==='totem')body.add(site,y,b,0xdcdbd5)
      else if(b.part==='pump'){
        body.add(site,y,{...b,height:1.2},0xe4e3dd)
        body.add(site,y,{...b,base:b.base+1.2,height:.36,width:b.width+.02,length:b.length+.02},0x1d232a)
        body.add(site,y,{...b,base:b.base+1.56,height:.16},tone)
        // The hose side faces the lane.
        body.add(site,y,{...b,across:b.across-site.side*(b.width*.5+.03),width:.06,length:.12,base:b.base+.5,height:.75},0x14181c)
      }else if(b.part==='lamp')light.add(site,y,b,0xfff3d6)
      else if(b.part==='sign')sign.add(site,y,b,tone,tone,index)
      if(solid(b)){
        const p=world(site,b.along,b.across)
        walls.push({kind:'box',id:'fuel:'+site.id+':'+walls.length,x:p.x,z:p.z,y,width:b.width,length:b.length,height:b.height+b.base,heading:site.heading})
      }
    }
    const root=new T.Group()
    root.name=site.name
    root.add(new T.Mesh(body.build(),this.body),new T.Mesh(light.build(),this.lit),new T.Mesh(sign.build(),this.signs))
    // Where to stop, and the light the canopy throws at night.
    const flat=(quads:number[][],lift:number)=>{
      const pts:number[]=[],uv:number[]=[]
      for(const [along,across,length,width] of quads){
        const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,w])=>{
          const p=world(site,along+a*length*.5,across+w*width*.5)
          return [p.x,this.yAt(p)+lift,p.z]
        })
        for(const i of [0,1,2,0,2,3])pts.push(...corners[i])
        uv.push(0,0,1,0,1,1,0,0,1,1,0,1)
      }
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      return g
    }
    const w=bay.half*2,l=bay.length,line=.14
    root.add(new T.Mesh(flat([[l*.5,0,line,w],[-l*.5,0,line,w],[0,w*.5,l,line],[0,-w*.5,l,line]],.035),this.mark))
    const roof=layout(site).find(b=>b.part==='roof')
    if(roof)root.add(new T.Mesh(flat([[0,roof.across,roof.length+5,roof.width+5]],.03),this.pool))
    this.root.add(root)
    return {root,walls}
  }
  /** The station whose bay the car is standing in. */
  bay(p:XZ){return bayAt(this.close,p)}
  nearest(p:XZ){return nearestSite(this.sites,p)}
  // Build stations as they come within sight and hide the far ones.
  update(dt:number,p:XZ&{y:number},night:number,wanted:boolean){
    this.clock+=dt;this.scan-=dt
    if(this.scan<=0){
      this.scan=.4
      this.close.length=0
      for(const site of this.sites){
        const d=Math.hypot(site.x-p.x,site.z-p.z)
        let made=this.built.get(site)
        if(d<360&&!made){made=this.build(site);this.built.set(site,made)}
        if(made)made.root.visible=d<400
        if(d<400)this.close.push(site)
      }
    }
    this.lit.color.setScalar(.72+.28*night)
    this.signs.color.setScalar(.8+.2*night)
    this.pool.opacity=.3*night
    this.mark.opacity=.42+.14*Math.sin(this.clock*3.2)
    const near=wanted?nearestSite(this.close,p):undefined
    this.pin.visible=!!near&&near.distance>7
    if(near&&this.pin.visible){
      const size=Math.min(11,Math.max(2.3,near.distance*.045))
      this.pin.scale.set(size,size,1)
      this.pin.position.set(near.site.x,this.yAt(near.site)+5.6+.22*Math.sin(this.clock*2.4),near.site.z)
    }
  }
  collide(x:number,z:number,r:number,out:Collider[]){
    for(const site of this.close){
      if(Math.abs(site.x-x)>r+12||Math.abs(site.z-z)>r+12)continue
      const made=this.built.get(site)
      if(made)for(const wall of made.walls)out.push(wall)
    }
  }
}
