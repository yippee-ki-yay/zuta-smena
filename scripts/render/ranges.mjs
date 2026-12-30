// Compare full and clipped draws at the same pose, light, camera
// jitter and animation time. Read the inputs to the film pass directly so
// temporal filtering and tone mapping cannot conceal missing triangles.
import {chromium} from 'playwright-core'
import {UnsignedByteType} from 'three'
import assert from 'node:assert/strict'
import {forecast} from './forecast.mjs'

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--enable-webgl']})
const touch=process.argv.includes('--touch')
const winter=process.argv.includes('--winter')
const page=await browser.newPage({viewport:touch?{width:812,height:375}:{width:1440,height:900},hasTouch:touch,isMobile:touch})
const errors=[]
page.on('pageerror',e=>errors.push(String(e)))
page.on('console',m=>{if(m.type()==='error'||/INVALID_|CONTEXT_LOST/.test(m.text()))errors.push(m.text())})
try{
  const quality=Number(process.env.QUALITY??1)
  await page.addInitScript(quality=>{
    localStorage.setItem('bg45.desktopTip','1')
    localStorage.setItem('bg45.settings',JSON.stringify({quality,muted:true}))
  },quality)
  await page.goto(process.env.GAME_URL||'http://127.0.0.1:5173/')
  await page.waitForFunction(()=>window.game,null,{timeout:60000})
  if(process.argv.includes('--slavija'))await page.evaluate(async()=>{
    const {start}=await import('/scripts/slavija/route.ts')
    if(!await game.go(start.x,start.z,start.h,true,undefined,true))throw Error('Could not reach Slavija')
  })
  await page.evaluate(forecast,true)
  if(winter)await page.evaluate(()=>game.edit('newYear',true))
  await page.waitForTimeout(1500)
  const results=await page.evaluate(unsignedByte=>{
    const {view:v}=game,r=v.renderer,gl=r.getContext(),scene=v.scene
    const lights=[v.sun,...v.headlights],render=r.render,draw=r.renderBufferDirect
    const report={},ranges=new Map(),instances=new Map()
    let full=false
    r.renderBufferDirect=function(camera,scene,g,material,object,group){
      if(full&&instances.has(object)){
        const count=object.count
        object.count=instances.get(object)
        try{return draw.call(r,camera,scene,g,material,object,group)}
        finally{object.count=count}
      }
      const range=full&&ranges.get(object)
      if(!range)return draw.call(r,camera,scene,g,material,object,group)
      const {start,count}=g.drawRange
      g.setDrawRange(range.start,range.count)
      // An explicit group also bypasses Low's interior range splitting.
      try{return draw.call(r,camera,scene,g,material,object,group??range)}
      finally{g.setDrawRange(start,count)}
    }
    function capture(target,shadows){
      const images={}
      const w=target?.width??gl.drawingBufferWidth,h=target?.height??gl.drawingBufferHeight
      // The active framebuffer also selects the correct face of a cube.
      for(let i=0;i<(target?.textures.length??1);i++){
        const texture=target?.textures[i]
        if(target?.textures.length>1)gl.readBuffer(gl.COLOR_ATTACHMENT0+i)
        const fp=texture&&texture.type!==unsignedByte
        const data=fp?new Float32Array(w*h*4):new Uint8Array(w*h*4)
        gl.readPixels(0,0,w,h,gl.RGBA,fp?gl.FLOAT:gl.UNSIGNED_BYTE,data)
        images[texture?.name||'canvas']=new Uint32Array(data.buffer)
      }
      if(target?.textures.length>1)gl.readBuffer(gl.COLOR_ATTACHMENT0)
      lights.forEach((light,i)=>{
        const map=light.shadow.map
        if(!shadows[i]||!map)return
        const data=new Uint8Array(map.width*map.height*4)
        r.readRenderTargetPixels(map,0,0,map.width,map.height,data)
        images[['sun','left beam','right beam'][i]]=new Uint32Array(data.buffer)
      })
      const error=gl.getError()
      if(error)throw Error('WebGL read failed '+error)
      return images
    }
    r.render=function(world,cam){
      if(world!==scene)return render.call(r,world,cam)
      const target=r.getRenderTarget(),name=target?.texture.name||'canvas'
      const key=target?.isWebGLCubeRenderTarget?name+' '+r.getActiveCubeFace():name
      if(report[key])return render.call(r,world,cam)
      ranges.clear()
      instances.clear()
      const lods=[]
      scene.traverse(o=>{
        if(o.isMesh&&!o.isInstancedMesh&&o.geometry.index)ranges.set(o,{...o.geometry.drawRange})
        if(o.isInstancedMesh&&o.frustumCulled){
          instances.set(o,o.count)
          o.frustumCulled=false
        }
        if(o.isLOD)lods.push([o,o.levels.map(l=>l.object.visible)])
      })
      const dirty=r.shadowMap.needsUpdate,needs=lights.map(l=>l.shadow.needsUpdate)
      const shadows=lights.map((l,i)=>(dirty||r.shadowMap.autoUpdate)&&l.castShadow&&(needs[i]||l.shadow.autoUpdate))
      function sample(unclipped){
        full=unclipped
        const before=r.info.autoReset?0:r.info.render.triangles
        render.call(r,world,cam)
        return {triangles:r.info.render.triangles-before,images:capture(target,shadows)}
      }
      const a=sample(true)
      for(const mesh of instances.keys())mesh.frustumCulled=true
      r.shadowMap.needsUpdate=dirty
      lights.forEach((l,i)=>l.shadow.needsUpdate=needs[i])
      for(const [lod,visible] of lods)lod.levels.forEach((l,i)=>l.object.visible=visible[i])
      const b=sample(false)
      for(const [name,left] of Object.entries(a.images)){
        const right=b.images[name]
        for(let i=0;i<left.length;i++)if(left[i]!==right[i])throw Error(key+' differs in '+name+' at word '+i)
      }
      report[key]={original:a.triangles,clipped:b.triangles,matched:Object.keys(a.images).join(', ')}
    }
    try{
      for(let i=0;i<36;i++)game.tick(1/30)
    }finally{
      r.render=render
      r.renderBufferDirect=draw
    }
    return report
  },UnsignedByteType)
  console.table(results)
  assert.deepEqual(errors,[])
  const main=results['Scene radiance']??results.canvas
  assert.ok(main.clipped<main.original)
  assert.match(main.matched,/sun/)
  if(quality>0&&results['Scene radiance']){
    assert.match(main.matched,/left beam, right beam/)
    if(!winter)assert.ok(results['Reflected street'])
    assert.ok(results['Yugo • rear view'])
    for(let i=0;i<6;i++)assert.ok(results['Street environment '+i])
  }
}finally{await browser.close()}
