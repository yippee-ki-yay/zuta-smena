// Measure edge stability on still geometry. Motion is read from the actual
// framebuffer rather than derived from the frame or camera counters.
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const tag=process.argv[2]||'stability'
assert.match(tag,/^[\w-]+$/)
const dir='artifacts/render/'+tag
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--enable-webgl']})
const page=await browser.newPage({viewport:{width:1440,height:900}})
const failures=[]
page.on('pageerror',e=>failures.push(e.stack))
page.on('console',e=>{if(e.type()==='error'||e.text().includes('INVALID_'))failures.push(e.text().slice(0,350))})
await page.addInitScript(()=>{
  const raf=window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame=f=>f.name==='frame'&&window.game?0:raf(f)
})
await page.routeWebSocket('ws://127.0.0.1:5173/**',ws=>ws.send(JSON.stringify({type:'connected'})))
try{
  await page.goto('http://127.0.0.1:5173')
  await page.waitForFunction(()=>window.game!=null,null,{timeout:40000})
  await page.waitForTimeout(400)
  const result=await page.evaluate(async()=>{
    const g=window.game,{view:v}=g
    const pipe=v.pipeline,r=v.renderer,gl=r.getContext()
    const T=await import('/node_modules/three/build/three.module.js')
    const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
    const data=new Uint16Array(w*h*4)
    const pixels=new Uint8Array(data.length)
    const load=()=>gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
    function read(){
      r.readRenderTargetPixels(pipe.world,0,0,w,h,data,undefined,1)
      const refs=[]
      let peak=0,moving=0,bad=0,stable=0,screen=0,sharp=0
      const f=T.DataUtils.fromHalfFloat
      for(let i=0;i<w*h;i++){
        const k=i*4,dx=f(data[k])*w,dy=f(data[k+1])*h,z=f(data[k+3])
        if(!Number.isFinite(dx+dy+z+f(data[k+2]))||!z)bad++
        const speed=Math.sqrt(dx*dx+dy*dy)
        if(speed>1)moving++
        if(speed<.03)stable++
        if(z<0){
          screen++
          if(speed<.35)sharp++
        }
        if(speed>peak)peak=speed
        if(i%214651===103)refs.push([dx,dy,z].map(k=>+k.toFixed(3)))
      }
      return {bad,stable,moving,screen,sharp,peak,refs}
    }
    g.command('hud')
    for(let i=0;i<34;i++)g.tick(1/60)
    const capture=()=>r.domElement.toDataURL('image/png').split(',')[1]
    const measuring=[[365,40,370,58],[675,187,126,105],[35,466,262,360],[411,575,488,289],[1030,569,393,306]]
    const labels=['wire','distant','offer','gauges','dashboard']
    function analyze(){
      for(let i=0;i<9;i++)v.draw()
      load()
      const before=pixels.slice()
      const sums=measuring.map(()=>[0,0,0,0])
      for(let t=0;t<16;t++){
        v.draw()
        load()
        for(let j=0;j<measuring.length;j++){
          const [x,y,sx,sy]=measuring[j]
          const sum=sums[j]
          for(let row=h-y-sy;row<h-y;row++)for(let i=x;i<x+sx;i++){
            const k=(row*w+i)*4+1
            const d=Math.abs(pixels[k]-before[k])
            sum[0]+=d;sum[1]+=d*d;sum[2]+=+(d>18);sum[3]++
          }
        }
        before.set(pixels)
      }
      return Object.fromEntries(sums.map(([mean,sq,n,total],i)=>[labels[i],{
        mean:+(mean/total).toFixed(3),rms:+Math.sqrt(sq/total).toFixed(3),large:+(n/total*100).toFixed(3)
      }]))
    }
    const flicker=analyze()
    const rest=read()
    const still=capture()
    v.draw(true)
    const photo=capture()
    for(let i=0;i<12;i++)g.tick(1/60)
    g.keys.add('KeyW')
    for(let i=0;i<80;i++)g.tick(1/60)
    const driving=read(),vel=capture(),speed=g.state.speed
    load()
    const movingRender=pixels.slice()
    const speedSetting=pipe.present.uniforms.shutter.value
    pipe.present.uniforms.shutter.value=0
    pipe.blit(pipe.present,null)
    load()
    const blurEffect={changed:0,onDisplays:0}
    for(let i=0;i<data.length;i+=4){
      const delta=Math.abs(movingRender[i]-pixels[i])+Math.abs(movingRender[i+1]-pixels[i+1])+Math.abs(movingRender[i+2]-pixels[i+2])
      if(delta>2){
        blurEffect.changed++
        if(data[i+3]&0x8000)blurEffect.onDisplays++
      }
    }
    pipe.present.uniforms.shutter.value=speedSetting
    g.keys.delete('KeyW')
    g.command('camera')
    g.tick(1/60)
    const cut={...pipe.stats}
    for(let i=0;i<44;i++)g.tick(1/60)
    const chase=read(),car=capture()
    return {flicker,rest,driving,speed,cut,chase,blurEffect,err:gl.getError(),images:{still,photo,vel,car}}
  })
  const {images,...checks}=result
  for(const [name,img] of Object.entries(images))writeFileSync(dir+'/'+name+'.png',Buffer.from(img,'base64'))
  writeFileSync(dir+'/data.json',JSON.stringify(checks,null,2))
  console.log(JSON.stringify(checks))
  assert.equal(checks.err,0)
  assert.equal(checks.rest.bad+checks.driving.bad+checks.chase.bad,0)
  assert.ok(checks.driving.moving>10000)
  assert.ok(checks.driving.screen>30000)
  assert.ok(checks.blurEffect.changed>5000)
  assert.equal(checks.blurEffect.onDisplays,0)
  assert.equal(checks.cut.history,1)
  assert.equal(checks.cut.shutter,0)
  assert.deepEqual(failures,[])
}finally{if(failures.length)console.error(failures.slice(0,4));await browser.close()}
