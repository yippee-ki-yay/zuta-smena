// Exercise the city-specific branches against a local development build.
// node scripts/render/city.mjs http://127.0.0.1:5173/ 1 [ldr]
import {chromium} from 'playwright-core'
import {forecast} from './forecast.mjs'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
const url=process.argv[2]||'http://127.0.0.1:5173/'
const quality=Number(process.argv[3]??1)
const fallback=process.argv.includes('ldr')
assert.ok([0,1,2].includes(quality))
const out='artifacts/render/city-'+quality+(fallback?'-ldr':'')
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:[
  '--enable-webgl','--ignore-gpu-blocklist','--disable-background-timer-throttling','--disable-renderer-backgrounding'
]})
const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1})
const errors=[],results={}
page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)})
page.on('console',m=>{
  if(m.type()==='error'||/INVALID_|unrenderable|too many active|incomplete framebuffer/i.test(m.text())){
    errors.push(m.text())
    if(errors.length<5)console.error(m.text().slice(0,3800))
  }
})
await page.routeWebSocket('ws://127.0.0.1:*/**',ws=>ws.send(JSON.stringify({type:'connected'})))
await page.addInitScript(q=>localStorage.setItem('bg45.settings',JSON.stringify({quality:q,muted:true})),quality)
if(fallback)await page.addInitScript(()=>{
  const getExtension=WebGL2RenderingContext.prototype.getExtension
  WebGL2RenderingContext.prototype.getExtension=function(name){
    return /color_buffer_(half_)?float/.test(name)?null:getExtension.call(this,name)
  }
})
async function shot(name,mode){
  const result=await page.evaluate(async()=>{
    const {view,city,state}=game,r=view.renderer,gl=r.getContext()
    for(let i=0;i<38;i++)await new Promise(requestAnimationFrame)
    const sampling={}
    for(const {name,program} of r.info.programs){
      if(!/^(Landmark|City|Enamel|Tunnel|Distant|Fountain|Sava|Bridge)/.test(name))continue
      let slots=0
      for(let j=0;j<gl.getProgramParameter(program,gl.ACTIVE_UNIFORMS);j++){
        const u=gl.getActiveUniform(program,j)
        if([gl.SAMPLER_2D,gl.SAMPLER_2D_ARRAY,gl.SAMPLER_CUBE,gl.SAMPLER_2D_SHADOW,gl.SAMPLER_3D].includes(u.type))slots+=u.size
      }
      sampling[name]=Math.max(sampling[name]||0,slots)
    }
    const {citySurface:tex,facadeColor,asphalt_surface:wear}=city.palette.textures
    return {x:state.x,z:state.z,y:state.y,quality:view.quality,hdr:view.pipeline.hdr,
      reflection:city.palette.mirror.uniforms.reflectionReady.value,
      layers:tex.image.depth,linear:tex.colorSpace==='',mips:tex.generateMipmaps,
      facadeLayers:facadeColor.image.depth,facadeColor:facadeColor.colorSpace,wearData:wear.colorSpace==='',
      samplerLimit:gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS),sampling,error:gl.getError()}
  })
  results[name]=result
  await page.screenshot({path:out+'/'+name+'.jpg',quality:95})
  console.log(name,JSON.stringify(result))
  assert.equal(result.quality,quality)
  if(fallback)assert.equal(result.hdr,false)
  assert.equal(result.reflection,quality?mode:0)
  // Both arrays include three Novi Beograd and four quarter sheets.
  const sheets=3+4
  assert.equal(result.layers,16+1+sheets) // Surface maps and ironwork, then relief
  assert.equal(result.facadeLayers,8+sheets)
  assert.equal(result.facadeColor,'srgb')
  assert.equal(result.wearData,true)
  assert.equal(result.linear,true)
  assert.equal(result.mips,true)
  assert.equal(result.error,0)
  assert.equal(errors.length,0)
  assert.ok(result.sampling['City · building']>0)
  assert.ok(Math.max(...Object.values(result.sampling))<=Math.min(16,result.samplerLimit))
}
async function road(id,fraction,orbit,tilt){
  await page.evaluate(async([id,fraction,orbit,tilt])=>{
    const {view,roads}=game
    const r=roads.byId.get(id),d=r.length*fraction
    const s=r.segments.find(s=>s.along+s.length>=d),t=(d-s.along)/s.length
    const x=s.a.x+s.dx*(d-s.along),z=s.a.z+s.dz*(d-s.along)
    const y=s.elevated?s.ya+(s.yb-s.ya)*t:roads.land.at(x,z)
    if(!await game.go(x,z,s.angle,false,y))throw Error('Could not place the taxi')
    view.mode=0;view.reset()
    view.orbit=orbit;view.hold=60;view.tilt=tilt
  },[id,fraction,orbit,tilt])
}
try{
  const t=Date.now()
  await page.goto(url,{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>!!window.game,null,{timeout:50000})
  results.load=Date.now()-t
  console.log('First render',results.load,'ms')
  await page.evaluate(()=>{game.command('hud');game.command('camera');game.view.setTime(0)})
  await shot('asphalt',0)
  await page.evaluate(forecast,true)
  await shot('wet',1)
  await page.evaluate(forecast,false)
  await road(23672605,.485,0,0)
  await shot('tunnel',0)
  assert.ok(results.tunnel.sampling['Tunnel lining']>0)
  await road(23650408,.53,-1.21,.16)
  await shot('river',2)
  assert.ok(results.river.sampling['Sava and Danube']>0)
  await road(23650408,.52,1.21,.14)
  await shot('river-south',2)
  // The tyre samples are taken before the construction surface is painted.
  // Check both the original ground contacts and the actual material mask.
  const {site,landing}=await page.evaluate(()=>{
    const {city,roads}=game
    const yard=[[-1110,-348],[-1080,-405]]
    const site=[...yard,[-1040,-351],[-966,-107]].map(([x,z])=>
      [city.cover(x,z),roads.isWater(x,z)])
    const block=city.tiles.get('-3_-1')
    const image=block.materials[1].userData.local[0].image
    const ctx=new OffscreenCanvas(image.width,image.height).getContext('2d')
    ctx.drawImage(image,0,0)
    const landing=yard.map(([x,z])=>ctx.getImageData((x-block.ox)*2,(z-block.oz)*2,1,1).data[2]/255)
    return {site,landing}
  })
  assert.deepEqual(site,[['grass',false],['grass',false],['water',true],['water',true]])
  for(const blue of landing)assert.ok(blue>.23&&blue<.35,'Sajmište construction surface')
  await page.evaluate(()=>game.view.setTime(2))
  await shot('river-worklights',2)
  await page.evaluate(()=>game.view.setTime(0))
  // Keep the actual bridge physics and route. Move the test eye only, past
  // the railings, to inspect reflection alignment against the opposite bank.
  await page.evaluate(()=>{
    const mirror=game.view.palette.mirror,update=mirror.update
    mirror.update=function(...args){
      const eye=args[2]
      eye.position.set(-1031,83,-434)
      eye.lookAt(-838,71,-96)
      return update.apply(this,args)
    }
  })
  await shot('river-low',2)
  await page.evaluate(()=>game.view.setTime(1))
  await shot('river-dusk',2)
  await page.evaluate(async()=>{
    delete game.view.palette.mirror.update
    await game.go(500,877,0)
    game.view.setTime(2)
  })
  await shot('slavija',0)
  assert.ok(results.slavija.sampling['Fountain pool']>0)
  assert.deepEqual(errors,[])
}finally{
  writeFileSync(out+'/results.json',JSON.stringify({results,errors},null,2))
  await browser.close()
}
