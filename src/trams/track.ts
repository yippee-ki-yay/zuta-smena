import * as T from 'three'
import {Builder,UP,type P} from '../mesh'
import {addBatch} from '../materials'
import {coat} from '../driver/surface'
import {CURB,d2Seg,mix,heading,type XYZ} from '../geo'
import type {Block,City} from '../city'
import {buildIsland,signUV,signRows} from './platform'
import {railDist,type TramNetwork,type Edge} from './network'
import {fit} from '../device'

const iron=0x465257, bronze=0x51483c
const position=(p:XYZ,dy:number):P=>[p.x,p.y+dy,p.z]
const width=1.34

function makeSigns(network:TramNetwork){
  // One original bilingual platform atlas, including the actual line numbers.
  const page=document.createElement('canvas')
  page.width=2048;page.height=signRows(network.stops.length)*128
  const ctx=page.getContext('2d')!
  ctx.fillStyle='#eef1ec';ctx.fillRect(0,0,page.width,page.height)
  network.stops.forEach(({label,refs,code,island},i)=>{
    ctx.save()
    ctx.translate(i%8*256,(i>>3)*128)
    ctx.fillStyle='#21344a';ctx.fillRect(0,0,256,68)
    ctx.fillStyle='#fff';ctx.fillRect(10,10,44,44)
    ctx.fillStyle='#192839';ctx.fillRect(19,18,26,26)
    ctx.fillStyle='white';ctx.fillRect(22,22,20,11)
    ctx.fillRect(24,14,16,1);ctx.fillRect(31,15,2,4)
    ctx.beginPath();ctx.arc(25,39,2.5,0,Math.PI*2);ctx.fill()
    ctx.beginPath();ctx.arc(39,39,2.5,0,Math.PI*2);ctx.fill()
    ctx.fillStyle='#192839'
    ctx.fillRect(24,44,2,4);ctx.fillRect(38,44,2,4)
    ctx.fillStyle='#fff';ctx.font='bold 21px Arial';ctx.fillText(label,63,33,183)
    ctx.fillStyle='#d7e4ec';ctx.font='bold 15px Arial';ctx.fillText('ТРАМВАЈ   ·   '+code,64,53,178)
    if(island){
      ctx.fillStyle='#b93030';ctx.fillRect(0,68,256,6)
      ctx.fillStyle='#21344a';ctx.font='bold 26px Arial';ctx.textAlign='center'
      ctx.fillText(island[0],128,110,236)
    }
    refs.forEach((v,k)=>{
      ctx.fillStyle='#c03032';ctx.fillRect(9+k*48,77,41,41)
      ctx.fillStyle='#fff';ctx.textAlign='center';ctx.font='bold 28px Arial';ctx.fillText(v,29+k*48,108,37)
    })
    ctx.restore()
  })
  const texture=fit(new T.CanvasTexture(page),1152)
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4
  return coat(new T.MeshStandardMaterial({
    map:texture,emissiveMap:texture,emissive:0x797a70,roughness:.48,metalness:.04
  }),'lacquer',{wet:true})
}

export class Trackside {
  private tiles=new WeakMap<Block,T.Group>()
  private signs:T.MeshStandardMaterial
  private glass=new T.MeshStandardMaterial({transparent:true,depthWrite:false,
    color:0x819e9e,roughness:.16,metalness:.09,opacity:.3,side:T.DoubleSide})
  constructor(private city:City,private network:TramNetwork){this.signs=makeSigns(network)}
  private decorate(block:Block){
    const {roads}=this.city
    const {ox,oz}=block
    const inside=(x:number,z:number)=>x>=ox&&z>=oz&&x<ox+512&&z<oz+512
    const root=new T.Group()
    root.name='Metre-gauge tram permanent way'
    const road=new Builder(),overhead=new Builder(),labels=new Builder(),glazing=new Builder()
    const poles:XYZ[]=[],cross:XYZ[]=[]
    const clear=(x:number,z:number,y:number,offset:number)=>{
      if(Math.hypot(x-498.74,z-835.63)<23)return false
      if(!inside(x,z)||this.network.onIsland(x,z,offset+.23)||this.network.near(x,z,offset+1.28,y)||block.sample(x,z)>=3&&block.sample(x,z)<=4)return false
      for(const s of roads.grid.at(x,z)){
        if(s.elevated&&Math.abs(s.ya-y)>4.8)continue
        if(d2Seg(s,x,z)<(s.road.width*.5+offset)**2)return false
      }
      for(const p of block.walls.at(x,z)){
        if(p.kind!=='wall'&&Math.hypot(x-p.x,z-p.z)<(p.kind==='box'?1.48:.94))return false
      }
      return !poles.some(p=>(p.x-x)**2+(p.z-z)**2<2)
    }
    const post=(p:XYZ,h:number,id:string,r:number)=>{
      const {x,y,z}=p
      poles.push(p)
      block.addWall({id:'catenary:'+id,kind:'pole',x,y,z,height:h,radius:r})
      overhead.tube([x,y-.29,z],[x,y+h,z],r,iron,7,r*.65,0,.63)
      overhead.tube([x,y-.12,z],[x,y+.79,z],r*1.47,0x505650,7,r*1.18)
      overhead.tube([x,y+.79,z],[x,y+.86,z],r*1.12,0x939688,7,r)
    }
    const suspended=(e:Edge,dx:number,dz:number)=>{
      const {a,b,id}=e,p=new T.Vector3((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2)
      if(cross.some(q=>(p.x-q.x)**2+(p.z-q.z)**2<17**2))return
      cross.push(p)
      const cable:P=[p.x,p.y+6.08,p.z]
      const clips:number[]=[]
      let anchored=false
      for(const side of [-1,1]){
        for(let i=2.48;i<19;i+=.86){
          const x=p.x-side*dz*i,z=p.z+side*dx*i,y=roads.land.at(x,z)+CURB
          if(!clear(x,z,p.y,.42)||Math.abs(y-p.y)>2.3)continue
          const top=p.y+6.47+.026*i
          post({x,y,z},top-y+.6,id+'-'+a.d+'-'+side,.101)
          overhead.tube([x,top,z],cable,.016,0x343638,4)
          // The same span can carry both directions. Clip to each adjacent
          // contact wire independently, including on non-parallel turnouts.
          for(const f of this.network.edges.within(p.x,p.z,10)){
            if(f===e||f.flags&4)continue
            const x0=f.a.x-p.x,z0=f.a.z-p.z,fx=f.b.x-f.a.x,fz=f.b.z-f.a.z
            const u=-(x0*dx+z0*dz)/(fx*dx+fz*dz)
            if(!(u>=0&&u<=1))continue
            const d=side*((z0+u*fz)*dx-(x0+u*fx)*dz)
            if(d<1||d>i||clips.some(q=>Math.abs(q-d*side)<.51))continue
            const y0=mix(f.a.y,f.b.y,u)+5.56,yt=mix(cable[1],top,d/i)
            if(y0>yt-.19||yt-y0>1.69)continue
            const a=mix(f.a.x,f.b.x,u),b=mix(f.a.z,f.b.z,u)
            overhead.tube([a,yt,b],[a,y0,b],.016,0x504e44,4)
            overhead.tube([a,yt-.05,b],[a,yt-.166,b],.057,0x48392f,6)
            clips.push(d*side)
          }
          overhead.tube([x,top+.09,z],[x,top-.07,z],.112,0x828484,6)
          anchored=true
          break
        }
      }
      if(!anchored)return
      overhead.tube(cable,[p.x,p.y+5.56,p.z],.017,0x59554b,5)
      overhead.tube([p.x,p.y+5.96,p.z],[p.x,p.y+5.82,p.z],.059,0x443427,6)
      overhead.tube([p.x-dz*.22,p.y+5.65,p.z+dx*.22],[p.x+dz*.22,p.y+5.65,p.z-dx*.22],.026,iron,5)
    }
    // Rails are flush grooved steel in the roadway. The head is 72 mm
    // across, so +/- 536 mm gives precisely 1,000 mm between gauge faces.
    for(const e of this.network.edges.within(ox+256,oz+256,261)){
      const {a,b,flags,rightA,rightB}=e
      const x=(a.x+b.x)*.5,z=(a.z+b.z)*.5,y=(a.y+b.y)*.5
      if(!inside(x,z))continue
      const l=b.d-a.d,dx=(b.x-a.x)/l,dz=(b.z-a.z)/l
      const p=(t:number,s:number,h:number):P=>[mix(a.x,b.x,t)+mix(rightA.x,rightB.x,t)*s,
        mix(a.y,b.y,t)+h,mix(a.z,b.z,t)+mix(rightA.z,rightB.z,t)*s]
      const strip=(o:number,w:number,h:number,c:number,k=0)=>{
        const ext=.014/l
        road.quad(p(-ext,o-w,h),p(-ext,o+w,h),p(1+ext,o+w,h),p(1+ext,o-w,h),c,k,[a.d*.608,0,b.d*.608,w*1.2],1,UP)
      }
      const ground=roads.land.at(x,z)
      const raised=y>ground+.43
      const yard=!!(flags&4)
      let reserved=true
      if(!raised){
        for(const s of roads.grid.at(x,z))if(!s.elevated&&d2Seg(s,x,z)<(s.road.width*.5+.64)**2){reserved=false;break}
      }
      if(reserved){
        strip(0,width,-.011,raised?0x93918c:0x898a88,5)
        for(let d=Math.ceil(a.d/.733)*.733;d<b.d;d+=.733){
          const start=(d-a.d-.105)/l,end=(d-a.d+.105)/l
          const ash=Math.floor(d*7)%3===0
          road.quad(p(start,-1.04,-.004),p(start,1.04,-.004),p(end,1.04,-.004),p(end,-1.04,-.004),
            ash?0x8a7a6d:0x736258,5,undefined,.62,UP)
          for(const s of [-.536,.536]){
            road.quad(p(start,s-.155,0),p(start,s+.155,0),p(end,s+.155,0),p(end,s-.155,0),0x493e36,0,undefined,.78,UP)
          }
        }
      }
      for(const side of [-1,1]){
        strip(side*.525,reserved?.082:.091,.002,reserved?0x493a30:0x303033)
        strip(side*.536,.036,.014,reserved?0x928c84:0xaaaaa6,14)
        strip(side*.548,.012,.016,0xc7c6c0,15)
      }
      if(raised){
        for(const side of [-1,1]){
          const o=side*width
          road.quad(p(0,o,-.82),p(0,o,-.01),p(1,o,-.01),p(1,o,-.82),0xaba89d,3,[0,0,l*.33,.3],.55)
        }
        road.quad(p(0,-width,-.82),p(1,-width,-.82),p(1,width,-.82),p(0,width,-.82),0x898880)
        if(Math.floor(a.d/31)!==Math.floor(b.d/31)&&y-ground>1.45&&clear(x+2.1*dz,z-2.1*dx,ground,1.4)){
          let lane=false
          for(const s of roads.grid.at(x,z))if(d2Seg(s,x,z)<(s.road.width*.5+1.17)**2)lane=true
          if(!lane){
            overhead.tube([x,ground-.42,z],[x,y-.59,z],.591,0xafa99d,9,.72)
            block.addWall({kind:'pole',id:'tram-pier-'+e.id+'-'+a.d,x,z,y:ground,radius:.67,height:y-ground})
          }
        }
      }
      if(!yard){
        overhead.tube(position(a,5.56),position(b,5.56),.013,bronze,4)
        if(!raised&&Math.floor(a.d/28)!==Math.floor(b.d/28))suspended(e,dx,dz)
      }
    }
    for(let i=0;i<this.network.stops.length;i++){
      const p=this.network.stops[i]
      if(!inside(p.x,p.z))continue
      if(p.island){
        buildIsland(block,roads,p,p.island,signUV(i,this.network.stops.length),road,overhead,labels,glazing)
        continue
      }
      const e=Array.from(this.network.edges.within(p.x,p.z,14)).sort((a,b)=>railDist(a,p)-railDist(b,p))[0]
      if(!e)continue
      const ang=heading(e.a,e.b)
      for(const d of [4.44,-5.2,6.21,-7.42,0]){
        const x=p.x+d*Math.sin(ang),z=p.z-d*Math.cos(ang),y=roads.land.at(x,z)+CURB
        if(!clear(x,z,y,.28))continue
        post({x,y,z},3.34,'platform-'+i,.053)
        const q=(s:number,h:number,w:number):P=>[x+s*Math.cos(ang)-w*Math.sin(ang),y+h,z+s*Math.sin(ang)+w*Math.cos(ang)]
        overhead.box(x,y+2.92,z,1.429,.73,.063,0x171e29,ang)
        overhead.box(x,y+1.75,z,.483,.61,.102,0xbbbcb8,ang)
        overhead.box(x,y+1.75,z,.435,.557,.113,0xd7d7cc,ang)
        for(let k=0;k<9;k++){
          overhead.box(x,y+1.54+k*.053,z,.36,.006,.12,k===8?0xc5372c:0x74777b,ang)
        }
        const uv=signUV(i,this.network.stops.length)
        for(const side of [-1,1]){
          const pt=(s:number,h:number)=>q(s*side,h,.037*side)
          labels.quad(pt(-.69,2.572),pt(-.69,3.267),pt(.69,3.267),pt(.69,2.572),0xffffff,0,uv)
        }
        break
      }
    }
    addBatch(root,road.finish(),this.city.palette.streets)
    addBatch(root,overhead.finish(),this.city.palette.streets,true)
    if(glazing.size)addBatch(root,glazing.finish(),this.glass,false,false)
    if(labels.size){
      const sign=addBatch(root,labels.finish(),this.signs,false,true)!
      sign.material.side=T.DoubleSide
    }
    if(root.children.length)block.root.add(root)
    return root
  }
  refresh(){
    for(const tile of this.city.tiles.values()){
      let obj=this.tiles.get(tile)
      if(!obj&&tile.distance<325){
        obj=this.decorate(tile)
        this.tiles.set(tile,obj)
      }
      if(obj)obj.visible=tile.distance<318
    }
  }
}
