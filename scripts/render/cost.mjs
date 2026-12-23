// Group actual draw submissions by render target and scene node.
import {chromium} from 'playwright-core'
import {forecast} from './forecast.mjs'
import {writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const code=process.argv[2]||'cost'
assert.match(code,/^[a-z0-9-]+$/i)
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--enable-webgl']})
const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:2})
const quality=Number(process.env.QUALITY??2)
await page.addInitScript(quality=>localStorage.setItem('bg45.settings',JSON.stringify({quality,muted:true})),quality)
const errors=[]
page.on('pageerror',e=>errors.push(String(e)))
try{
  await page.goto(process.env.GAME_URL||'http://127.0.0.1:5173/')
  await page.waitForFunction(()=>window.game,null,{timeout:44000})
  await page.evaluate(forecast,true)
  await page.waitForTimeout(1250)
  const stats=await page.evaluate(async()=>{
    const {view:v}=game,r=v.renderer,draw=r.renderBufferDirect
    const root=n=>n.parent&&n.parent!==v.scene?root(n.parent):n
    const report={}
    r.renderBufferDirect=function(cam,scene,geo,mat,obj,group){
      const prev=r.info.render.triangles
      const result=draw.call(r,cam,scene,geo,mat,obj,group)
      const t=r.getRenderTarget()
      let key=t?.texture.name||'canvas'
      if(cam.isOrthographicCamera&&mat.isMeshDepthMaterial)key='directional'
      if(cam.isPerspectiveCamera&&mat.isMeshDepthMaterial)key='lowbeams'
      const pass=report[key]??={frames:new Set(),count:0,tri:0,groups:{}}
      const id=mat.isMeshDepthMaterial?obj.material:mat
      const name=root(obj).name||id.name||obj.name||obj.parent?.name||'other'
      pass.frames.add(r.info.render.frame)
      const groupData=pass.groups[name]??={name,tri:0,count:0,caster:'',big:0}
      const n=r.info.render.triangles-prev
      groupData.count++;pass.count++;pass.tri+=n;groupData.tri+=n
      if(groupData.big<n){
        groupData.big=n;groupData.caster=obj.name||id.name||obj.parent?.name||'other'
      }
      return result
    }
    for(let i=0;i<31;i++)await new Promise(requestAnimationFrame)
    r.renderBufferDirect=draw
    for(const v of Object.values(report)){
      const n=v.frames.size
      v.tri=Math.round(v.tri/n);v.count=Math.round(v.count/n);v.frames=n
      v.groups=Object.values(v.groups).sort((a,b)=>b.tri-a.tri).map(g=>({...g,tri:Math.round(g.tri/n),count:Math.round(g.count/n)}))
    }
    return report
  })
  mkdirSync('artifacts/render',{recursive:true})
  writeFileSync('artifacts/render/'+code+'.json',JSON.stringify(stats,null,2))
  for(const [k,v] of Object.entries(stats))if(v.tri>=1000)
    console.log(k,v.frames,v.count,v.tri,v.groups.slice(0,6).map(g=>g.name+':'+Math.round(g.tri/1000)+'k').join(' '))
  assert.deepEqual(errors,[])
  if(quality===0){
    assert.ok(!stats.lowbeams)
    assert.ok(!stats['Street environment'])
    assert.ok(!stats['Reflected street'])
  }else{
    assert.ok(stats.lowbeams.tri>0)
    assert.ok(stats['Street environment'].tri>0)
    assert.ok(stats['Reflected street'].tri>0)
  }
}finally{await browser.close()}

