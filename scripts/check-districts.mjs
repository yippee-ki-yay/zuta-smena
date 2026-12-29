import {chromium} from 'playwright-core'
const b=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',args:['--ignore-gpu-blocklist','--enable-webgl']})
try{
  const p=await b.newPage({viewport:{width:1280,height:720}})
  p.on('pageerror',console.error)
  p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,200))})
  await p.goto(process.env.GAME_URL||'http://127.0.0.1:5173')
  await p.waitForFunction(()=>window.game,undefined,{timeout:60000})
  await p.evaluate(()=>game.online.join('perf-'+Date.now(),'Test'))
  for (const dest of [null,[39,-589,0],[499,943,0],[-4205,-962,5.23],[-725,478,3.28]]){
    const before=Date.now()
    if(dest&&!await p.evaluate(d=>game.go(...d),dest))throw new Error('location failed')
    console.log('destination',dest,'explicit loading ms',Date.now()-before)
    await p.keyboard.down('w')
    console.log(await p.evaluate(async()=>{
      const spans=[],begin=performance.now();let prev=begin
      while(prev-begin<20000){await new Promise(requestAnimationFrame);const n=performance.now();spans.push(n-prev);prev=n}
      const first=spans[0]
      spans.sort((a,b)=>a-b)
      return {frames:spans.length,first,p95:spans[Math.floor(spans.length*.95)],p99:spans[Math.floor(spans.length*.99)],max:spans.at(-1),over100:spans.filter(x=>x>100).length,time:game.view.time,rain:game.weather.rain,tiles:game.city.tiles.size,models:game.city.places.size,geometries:game.view.renderer.info.memory.geometries}
    }))
    await p.keyboard.up('w')
  }
}finally{await b.close()}
