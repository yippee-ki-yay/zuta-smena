// Measure pause-menu quality changes, including previously unseen GPU programs.
// Pass --cold to invalidate the native shader cache in this test session only.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {writeFileSync} from 'node:fs'
const name=process.argv[2]||'switch'
assert.match(name,/^[\w-]+$/)
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--ignore-gpu-blocklist']})
const page=await b.newPage({viewport:{width:1280,height:800}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error'||/INVALID_|CONTEXT_LOST|NaN/.test(m.text()))errors.push(m.text().slice(0,260))})
await page.routeWebSocket('ws://127.0.0.1:*/**',ws=>ws.send(JSON.stringify({type:'connected'})))
try{
  await page.goto('http://127.0.0.1:5173')
  await page.waitForFunction(()=>!!window.game,null,{timeout:50000})
  await page.keyboard.press('Escape')
  await page.locator('#resume').waitFor({state:'visible'})
  const timing=await page.evaluate(async cold=>{
    const r=game.view.renderer,gl=r.getContext(),code=gl.shaderSource
    let variants=0
    const variant=String(Math.floor(10000+Math.random()*89000))
    // Change the compiled binary by < 0.01% to test an uncached shader.
    gl.shaderSource=function(shader,s){
      if(s.includes('roadLightSource')){
        variants++
        if(cold)s=s.replace(/}\s*$/,'pc_fragColor.rgb*=1.0000'+variant+';\n}')
      }
      return code.call(gl,shader,s)
    }
    const out=[]
    for(const q of [0,2,1,0,1]){
      variants=0
      const count=r.info.programs.length
      const click=performance.now()
      document.querySelector('#qualityChoices button[data-index="'+q+'"]').click()
      const frame=()=>new Promise(requestAnimationFrame)
      await frame()
      const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
      gl.flush()
      do{await frame()}while(gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED&&performance.now()-click<25000)
      gl.deleteSync(fence)
      const ms=Math.round(performance.now()-click)
      out.push({q,ms,variants,added:r.info.programs.length-count,programs:r.info.programs.length,error:gl.getError()})
    }
    return out
  },process.argv.includes('--cold'))
  console.log(JSON.stringify(timing))
  writeFileSync('artifacts/render/'+name+'.json',JSON.stringify(timing,null,2))
  assert.deepEqual(errors,[])
  for(const s of timing){
    assert.equal(s.error,0)
    assert.equal(s.variants,0,'Quality switch rebuilt world shaders')
  }
}finally{await b.close()}

