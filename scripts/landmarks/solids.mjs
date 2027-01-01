// The models of the landmarks are only drawn. Buildings stop a taxi by their outline on the map, but the
// steps, terraces, pedestals and planters in front of them did not. This writes public/landmarks/solids.bg:
// outlines, in decimetres, of everything a taxi could otherwise drive into.
// Run it after baking a landmark, with the dev server on port 5173. It takes under a minute.
// node scripts/landmarks/solids.mjs [--check]
import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir,cpus} from 'node:os'
import {join} from 'node:path'
import {gzipSync} from 'node:zlib'
import {register} from 'tsx/esm/api'
register()
const {landmarks}=await import('../../src/landmarks.ts')
const check=process.argv.includes('--check'),folder=mkdtempSync(join(tmpdir(),'solids-'))
try{
  // What the running game puts in the way of a car, tile by tile.
  const keys=new Set()
  for(const l of landmarks)for(const a of [-140,0,140])for(const b of [-140,0,140])keys.add(Math.floor((l.x+a)/512)+'_'+Math.floor((l.z+b)/512))
  const tiles=[...keys].map(k=>k.split('_').map(Number)).sort((a,b)=>a[0]-b[0]||(a[0]%2?b[1]-a[1]:a[1]-b[1]))
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--enable-webgl']})
  try{
    const page=await browser.newPage({viewport:{width:320,height:200}})
    // Baking writes to public/ and can trigger a Vite reload mid-survey.
    await page.routeWebSocket('ws://127.0.0.1:*/**',ws=>ws.send(JSON.stringify({type:'connected'})))
    await page.addInitScript(()=>{
      const raf=window.requestAnimationFrame.bind(window)
      window.requestAnimationFrame=f=>f.name==='frame'&&window.game?0:raf(f)
    })
    await page.goto(process.env.GAME_URL??'http://127.0.0.1:5173/')
    await page.waitForFunction(()=>!!window.game,null,{timeout:40000})
    for(const [tx,tz] of tiles){
      const walls=await page.evaluate(async([tx,tz])=>{
        const {city,props,grove}=window.game,x=tx*512+256,z=tz*512+256,prepare=city.models.prepare
        // Only the streets are needed here. The models are read from disk.
        city.models.prepare=async()=>{}
        try{await city.prepare({x,z})}finally{city.models.prepare=prepare}
        grove.update(city,x,z);props.update(0,{x,z})
        const seen=new Set()
        for(const cell of city.tiles.get(tx+'_'+tz)?.walls.cells.values()??[])for(const w of cell)seen.add(w)
        return [...seen].filter(w=>!w.mass).map(w=>w.kind==='wall'?[0,w.x1,w.z1,w.x2,w.z2,w.y,w.height,w.thickness??.12]
          :w.kind==='pole'?[1,w.x,w.z,w.radius,0,w.y,w.height]:[2,w.x,w.z,w.width,w.length,w.y,w.height,w.heading])
      },[tx,tz])
      writeFileSync(join(folder,tx+'_'+tz+'.json'),JSON.stringify(walls))
    }
  }finally{await browser.close()}
  const parts=Math.max(1,Math.min(8,cpus().length-3))
  await Promise.all(Array.from({length:parts},(_,i)=>new Promise((done,fail)=>
    spawn(process.execPath,['--import','tsx','scripts/landmarks/solids-outline.ts',folder,i,parts,...check?['--check']:[]],{stdio:'inherit'})
      .on('exit',code=>code?fail(new Error('Part '+i+' failed')):done()))))
  const out=Array.from({length:parts},(_,i)=>JSON.parse(readFileSync(join(folder,'part'+i+'.out'),'utf8')))
  const sum=k=>out.reduce((n,p)=>n+p[k],0).toFixed(0)
  if(check){
    const left=out.flatMap(p=>p.left).sort((a,b)=>b.m2-a.m2)
    console.log(left.length,'open places,',sum('before'),'m²')
    for(const p of left.slice(0,40))console.log(p.id,p.m2+' m²',p.x,p.z)
  }else{
    const lines=out.flatMap(p=>p.lines).sort((a,b)=>a[0]-b[0]||a[1]-b[1])
    writeFileSync('public/landmarks/solids.bg',gzipSync(JSON.stringify(lines),{level:9}))
    console.log(lines.length,'outlines,',lines.reduce((n,l)=>n+l.length/2-1,0),'sides.',sum('before'),'m² open before,',sum('after'),'m² after')
  }
}finally{rmSync(folder,{recursive:true,force:true})}
