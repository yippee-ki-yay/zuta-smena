// Independent, on-disk model test. Overrides the asset request only in the
// temporary test page, so a new car can be checked without rebuilding traffic.
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {chromium} from 'playwright-core'

const [name='0',target='.cache/road/studio-'+name,paint='#a54132',specJSON]=process.argv.slice(2)
const specs=JSON.parse(readFileSync(new URL('./dimensions.json',import.meta.url)))
const index=({niva:8,beetle:9,gclass:10,yaris:11,q3:12,stojadin:13,golf:14,bicycle:15,scooter:16})[name]??Number(name)
const dim=specJSON?JSON.parse(specJSON):specs[index]
if(!dim)throw Error('Pass dimensions as fourth argument if missing from dimensions.json')
const blocks=[]
if(Number.isFinite(Number(name))){
  const data=gunzipSync(readFileSync(new URL('../../public/fleet/vehicles.bin.gz',import.meta.url)))
  for(let i=0,at=0;i<3*(index+1);i++){
    const size=8+18*data.readUInt32LE(at)+2*data.readUInt32LE(at+4)
    if(i>=3*index)blocks.push(data.subarray(at,at+size))
    at+=size
  }
}else{
  const factory=(await import('./'+name+'.mjs'))[name]
  for(let lod=0;lod<3;lod++){
    const model=factory(lod,dim)
    console.log(name,lod,model.verts.length+' vertices',model.indices.length/3+' triangles')
    const axes=['x','y','z'].map(k=>model.verts.reduce(([a,b],v)=>[Math.min(a,v.p[k]),Math.max(b,v.p[k])],[Infinity,-Infinity]))
    console.log('Bounds',axes.map(p=>p.map(x=>x.toFixed(3)).join(' to ')).join(' / '))
    blocks.push(model.bytes())
  }
}
mkdirSync(target,{recursive:true})
const body=gzipSync(Buffer.concat([...blocks,...Array((specs.length-1)*3).fill(blocks[2])]),{level:1})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--ignore-gpu-blocklist','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']})
try{
  const p=await browser.newPage({viewport:{width:1200,height:760}})
  const errors=[]
  p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
  p.on('console',m=>{if(m.type()==='error'){console.error(m.text().slice(0,520));errors.push(m.text())}})
  await p.route('**/showroom',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><link rel="icon" href="data:,"><body></body>'}))
  await p.route('**/fleet/vehicles.bin.gz',r=>r.fulfill({contentType:'application/octet-stream',body}))
  await p.routeWebSocket('ws://127.0.0.1:*/**',s=>s.send(JSON.stringify({type:'connected'})))
  await p.goto('http://127.0.0.1:5173/showroom')
  await p.evaluate(async({dim,paint,index,ride,phase,stop})=>{
    const T=await import('/node_modules/.vite/deps/three.js')
    const {loadFleet,fleetDimensions}=await import('/src/fleet.ts')
    Object.assign(fleetDimensions[0],dim)
    if(dim.length<2&&!ride)dim.height=1.28
    const f=await loadFleet()
    const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
    renderer.setSize(1200,760)
    renderer.toneMapping=T.ACESFilmicToneMapping
    renderer.shadowMap.enabled=true
    renderer.shadowMap.type=T.PCFSoftShadowMap
    const scene=new T.Scene()
    const stage=new T.Scene()
    stage.background=new T.Color(.19,.214,.255)
    function panel(x,y,z,w,h,d,r,g,b){
      const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color:new T.Color(r,g,b)}))
      m.position.set(x,y,z)
      stage.add(m)
    }
    panel(0,-.8,0,100,.1,100,.08,.085,.093)
    panel(0,6,0,4,.02,8,1.9,2,2.2)
    for(const side of [-1,1]){
      for(let i=0;i<9;i++){
        panel(7*side,1,i*2-8,.1,5,2,.028,.037,.048)
        if(i%4!==2)panel(6.8*side,2,i*2-8,.05,1.48,1.82,2.6,2.68,2.8)
      }
      panel(0,4,8*side,12,.82,.1,3,2.74,2.38)
      panel(0,1,8*side,14,2,.1,.05,.05,.05)
    }
    const gen=new T.PMREMGenerator(renderer)
    scene.environment=gen.fromScene(stage,.012,.1,70).texture
    const key=new T.DirectionalLight(0xffedce,2.8)
    key.position.set(-3.5,6,-4)
    key.castShadow=true
    Object.assign(key.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:.1,far:22})
    key.shadow.normalBias=.014;key.shadow.bias=-.0003
    key.shadow.mapSize.set(2048,2048)
    const fill=new T.HemisphereLight(0xdbeeff,0x705749,.46)
    const floor=new T.Mesh(new T.PlaneGeometry(900,900),new T.MeshStandardMaterial({color:0x595e66,roughness:.79}))
    floor.rotation.x=-Math.PI/2;floor.receiveShadow=true
    scene.add(f.root,key,fill,floor)
    scene.background=new T.Color(0x6f7882)
    scene.fog=new T.FogExp2(0x747d89,.026)
    const camera=new T.PerspectiveCamera(26,1200/760,.03,500)
    const car={id:23,type:0,x:0,z:0,y:.005,heading:0,pitch:0,roll:0,speed:0,color:paint,braking:false,indicator:1,blinking:false,spin:0}
    let crowd,rider
    if(ride){
      const {Ensemble,look}=await import('/src/people/ensemble.ts')
      const {Riders}=await import('/src/people/rider.ts')
      crowd=new Ensemble()
      scene.add(crowd.root)
      rider=new Riders(look).update([{...car,type:index,speed:stop?0:4.2}],.03,{x:99,z:0},false)
      Object.assign(rider[0].delivery,{pedal:phase,cadence:stop?0:1})
    }
    window.picture=([a,e,lod,night,on=false])=>{
      scene.environmentIntensity=night?.16:.93
      key.intensity=night?.19:2.55
      fill.intensity=night?.09:.52
      scene.fog.color.set(night?0x18222c:0x747d89)
      const range=Math.max(dim.height*4.06,dim.length*1.76)*(.88+.12*Math.abs(Math.sin(a)))
      const height=dim.height*.485
      camera.position.set(Math.sin(a)*range,height+e*range,-Math.cos(a)*range)
      camera.lookAt(0,height,0)
      car.braking=night
      car.blinking=on
      f.update([car],night,{x:[1,30,80][lod],z:0})
      if(crowd)crowd.draw([],0,{x:[1,18,80][lod],z:0},0,rider)
      renderer.render(scene,camera)
      const gl=renderer.getContext()
      if(gl.getError())throw Error('WebGL error')
      return renderer.domElement.toDataURL('image/jpeg',.96).split(',')[1]
    }
  },{dim,paint,index,ride:dim.length<2&&!!process.env.RIDER,phase:Number(process.env.PHASE??.63),stop:!!process.env.STOP})
  const shots={front:[-.69,.177,0,false],rear:[2.45,.192,0,false],side:[Math.PI/2,.062,0,false],face:[.001,.077,0,false],tail:[Math.PI,.078,0,false],night:[.78,.08,0,true],brake:[-2.47,.12,0,true,true],mid:[-.69,.177,1,false],far:[-.69,.177,2,false]}
  for(const [key,shot] of Object.entries(shots)){
    const img=await p.evaluate(shot=>window.picture(shot),shot)
    writeFileSync(target+'/'+key+'.jpg',Buffer.from(img,'base64'))
  }
  assert.deepEqual(errors,[])
  console.log('Saved renders to',target)
}finally{await browser.close()}
