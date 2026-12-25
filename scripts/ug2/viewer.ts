// Shows a finished track from its two game files alone, and lets a simple car
// drive on its collision. The handling is a stand-in, not Underground 2's.
import * as T from 'three'
import {ground,polygon,readTrack,type ReadPack} from './read'

const folder='/artifacts/ug2/',stem=new URLSearchParams(location.search).get('track')??'L9BG'
const get=async(f:string)=>{const r=await fetch(folder+f);if(!r.ok)throw new Error('Run scripts/ug2/build.ts first');return r}
const file=async(f:string)=>new Uint8Array(await (await get('TRACKS/'+f)).arrayBuffer())
const text=document.getElementById('text')!,dial=document.getElementById('speed')!
const track=readTrack(await file(`STREAM${stem}.BUN`),await file(stem+'.BUN'))
const lap=(await (await get('loop.json')).json()).points as [number,number,number][]

// Colours are multiplied as they are stored, as a game of 2004 does.
const renderer=new T.WebGLRenderer({antialias:true})
renderer.outputColorSpace=T.LinearSRGBColorSpace
renderer.setPixelRatio(Math.min(devicePixelRatio,2))
document.body.append(renderer.domElement)
const scene=new T.Scene(),camera=new T.PerspectiveCamera(62,1,.3,2600)
scene.background=new T.Color(.05,.065,.11);scene.fog=new T.Fog(scene.background as T.Color,250,1500)
const size=()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
window.addEventListener('resize',size);size()

const materials=new Map(track.textures.map(t=>{
  const mips=[]
  for(let k=0,at=0;k<t.levels;k++){
    const w=Math.max(1,t.width>>k),h=Math.max(1,t.height>>k),n=Math.max(1,w>>2)*Math.max(1,h>>2)*8
    mips.push({data:t.data.slice(at,at+n),width:w,height:h});at+=n
  }
  const map=new T.CompressedTexture(mips,t.width,t.height,T.RGB_S3TC_DXT1_Format)
  map.wrapS=map.wrapT=T.RepeatWrapping;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter
  map.anisotropy=8;map.needsUpdate=true
  return [t.key,new T.MeshBasicMaterial({map,vertexColors:true,color:new T.Color(1.7,1.7,1.7)})]
}))
// The track has z up, three.js y.
const turn=(x:number,y:number,z:number)=>new T.Vector3(x,z,-y)
let triangles=0
for(const s of track.sections)for(const m of s.solids){
  const pos=new Float32Array(m.pos.length)
  for(let i=0;i<pos.length;i+=3){pos[i]=m.pos[i];pos[i+1]=m.pos[i+2];pos[i+2]=-m.pos[i+1]}
  const p=new T.BufferAttribute(pos,3),uv=new T.BufferAttribute(m.uv,2),color=new T.BufferAttribute(m.rgb,3,true)
  for(const part of m.parts){
    const g=new T.BufferGeometry()
    g.setAttribute('position',p);g.setAttribute('uv',uv);g.setAttribute('color',color)
    g.setIndex(new T.BufferAttribute(part.index,1))
    const mesh=new T.Mesh(g,materials.get(part.texture)!)
    mesh.matrixAutoUpdate=false
    scene.add(mesh);triangles+=part.index.length/3
  }
}

const packs=new Map(track.sections.filter(s=>s.pack).map(s=>[s.number,s.pack!]))
const packAt=(x:number,y:number)=>{
  const o=track.outlines.find(o=>x>=o.points[0][0]&&x<o.points[1][0]&&y>=o.points[0][1]&&y<o.points[2][1])
  return o&&packs.get(o.number)
}
const paint=(c:number)=>new T.MeshBasicMaterial({color:c}),car=new T.Group()
const body=(w:number,h:number,l:number,y:number,z:number,c:number)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,l),paint(c));m.position.set(0,y,z);car.add(m)}
body(1.55,.55,3.5,.58,0,0xd9a514);body(1.4,.5,1.9,1.08,.3,0x20262e);body(1.36,.08,1.8,1.36,.3,0xe8b41c)
for(const x of [-.55,.55]){body(.3,.16,.05,.66,0,0xfff3cf);car.children.at(-1)!.position.set(x,.66,-1.76);body(.3,.14,.05,.66,0,0xc8281e);car.children.at(-1)!.position.set(x,.68,1.76)}
for(const x of [-.72,.72])for(const z of [-1.08,1.08]){const m=new T.Mesh(new T.CylinderGeometry(.29,.29,.2,16),paint(0x14161a));m.rotation.z=Math.PI/2;m.position.set(x,.29,z);car.add(m)}
scene.add(car)

const state={x:0,y:0,z:0,angle:0,speed:0,fall:0,auto:true,next:1,hits:0,lost:0,laps:0,section:''}
const reset=(i=0)=>{
  const a=lap[i],b=lap[(i+1)%lap.length]
  Object.assign(state,{x:a[0],y:a[1],z:a[2],angle:Math.atan2(b[1]-a[1],b[0]-a[0]),speed:0,fall:0,next:(i+1)%lap.length})
}
reset()
const keys=new Set<string>()
window.addEventListener('keydown',e=>{
  if(/^(Arrow|Key[WASD]|Space)/.test(e.code)){keys.add(e.code);state.auto=false;e.preventDefault()}
  const near=()=>lap.reduce((m,p,i)=>Math.hypot(p[0]-state.x,p[1]-state.y)<Math.hypot(lap[m][0]-state.x,lap[m][1]-state.y)?i:m,0)
  if(e.code==='KeyL'){reset(near());state.auto=true}
  if(e.code==='KeyR')reset(near())
})
window.addEventListener('keyup',e=>keys.delete(e.code))
/** Pushes a round car out of the walls around it. */
function walls(p:ReadPack){
  const cx=Math.floor((state.x-p.x)/32),cy=Math.floor((state.y-p.y)/32)
  for(let y=Math.max(0,cy-1);y<=Math.min(p.H-1,cy+1);y++)for(let x=Math.max(0,cx-1);x<=Math.min(p.W-1,cx+1);x++){
    const c=2*(y*p.W+x)
    for(let e=p.cells[c];e<p.cells[c]+p.cells[c+1];e++){
      const q=polygon(p,p.list[e*2])
      if(!(q.flags&2)||q.v[2][2]<state.z+.3||q.v[0][2]>state.z+1.4)continue
      const [a,b]=q.v,dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy
      const t=Math.max(0,Math.min(1,((state.x-a[0])*dx+(state.y-a[1])*dy)/l)),nx=state.x-a[0]-dx*t,ny=state.y-a[1]-dy*t,d=Math.hypot(nx,ny)
      if(d>=1||d<1e-6)continue
      state.x+=nx/d*(1-d);state.y+=ny/d*(1-d)
      const into=-(Math.cos(state.angle)*nx+Math.sin(state.angle)*ny)/d*Math.sign(state.speed)
      if(into>0){if(Math.abs(state.speed)>2)state.hits++;state.speed*=1-into*.7}
    }
  }
}
function step(dt:number){
  const s=state,down=(...k:string[])=>k.some(n=>keys.has(n))
  let gas=0,steer=0
  if(s.auto){
    while(Math.hypot(lap[s.next][0]-s.x,lap[s.next][1]-s.y)<5){s.next=(s.next+1)%lap.length;if(!s.next)s.laps++}
    const bend=(n:number)=>{const p=lap[(s.next+n)%lap.length];return Math.abs(Math.atan2(Math.sin(Math.atan2(p[1]-s.y,p[0]-s.x)-s.angle),Math.cos(Math.atan2(p[1]-s.y,p[0]-s.x)-s.angle)))}
    const want=Math.max(4.5,21-26*Math.max(bend(1),bend(3),bend(6)))
    gas=s.speed<want?1:s.speed>want+1?-1:0
    const p=lap[s.next],e=Math.atan2(p[1]-s.y,p[0]-s.x)-s.angle
    steer=Math.max(-1,Math.min(1,Math.atan2(Math.sin(e),Math.cos(e))*3))
  }else{
    gas=+down('KeyW','ArrowUp')- +down('KeyS','ArrowDown');steer=+down('KeyA','ArrowLeft')- +down('KeyD','ArrowRight')
  }
  s.speed+=(gas*(gas*s.speed<0?16:9*(1-Math.min(1,Math.abs(s.speed)/52)))-s.speed*(gas?.02:.35))*dt
  if(down('Space'))s.speed*=1-2.2*dt
  s.speed=Math.max(-9,s.speed)
  s.angle+=steer*Math.max(-1,Math.min(1,s.speed/6))*Math.min(1.9,24/Math.max(8,Math.abs(s.speed)))*dt
  s.x+=Math.cos(s.angle)*s.speed*dt;s.y+=Math.sin(s.angle)*s.speed*dt
  const p=packAt(s.x,s.y)
  if(!p){reset();return}
  walls(p)
  const g=ground(packAt(s.x,s.y)??p,s.x,s.y,s.z)
  if(!g){s.lost++;return}
  s.fall=g.z<s.z-.05?s.fall+9.8*dt:0
  s.z=s.fall?Math.max(g.z,s.z-s.fall*dt):g.z
  if(s.fall===0||s.z===g.z)s.fall=0
}
const eye=new T.Vector3(),look=new T.Vector3()
let first=true,last=performance.now(),frames=0,since=last,fps=0
function draw(now:number){
  const dt=Math.min(.05,(now-last)/1000);last=now
  for(let k=0;k<2;k++)step(dt/2)
  const s=state,dir=new T.Vector3(Math.cos(s.angle),0,-Math.sin(s.angle)),at=turn(s.x,s.y,s.z)
  const p=packAt(s.x,s.y),h=(d:number)=>p&&ground(p,s.x+Math.cos(s.angle)*d,s.y+Math.sin(s.angle)*d,s.z)?.z||s.z
  car.position.lerp(at,first?1:Math.min(1,dt*30));car.rotation.set(Math.atan2(h(1.1)-h(-1.1),2.2),s.angle-Math.PI/2,0,'YXZ')
  const want=at.clone().addScaledVector(dir,-6.4).add(new T.Vector3(0,2.5,0))
  eye.lerp(want,first?1:Math.min(1,dt*7));look.lerp(at.clone().addScaledVector(dir,5).add(new T.Vector3(0,1.1,0)),first?1:Math.min(1,dt*10))
  camera.position.copy(eye);camera.lookAt(look);first=false
  renderer.render(scene,camera)
  frames++
  if(now-since>500){
    fps=Math.round(frames*1000/(now-since));frames=0;since=now
    text.innerHTML=(s.auto?'Driving the lap by itself. Press W, A, S or D to take over.':'You are driving. L: back to the lap. R: back on the road.')+`<br>${Math.round(triangles/1000)}k triangles · ${fps} fps`
  }
  dial.innerHTML=Math.round(Math.abs(s.speed)*3.6)+'<small>km/h</small>'
}
renderer.setAnimationLoop(draw)
Object.assign(window,{ug2:{state,step,reset,lap,renderer,scene,camera,eye,look,track,triangles,skip:()=>{first=true}}})
