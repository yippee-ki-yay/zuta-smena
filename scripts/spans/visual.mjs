// Browser smoke test and photographic contact sheets for the real city scene.
import {scan} from './obstacles.mjs'
import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
const cases={
 adain:[593948551,.046],adaout:[724298010,.71],obcut:[166474856,.17],sign:[23650408,.017],adasign:[593948551,.009],pansign:[23428586,.008],west:[448103775,.58],ter:[23672605,.185],night:[23672605,.485,0,2],east:[23672605,.851],out:[23672605,.973],
 ada:[593948551,.27],adaback:[593948550,.14],branko:[23650408,.32],brankoback:[676108741,.21],
 gazela:[23789021,.4],pancevo:[23428586,.135],pupin:[147150003,.18],ostruz:[162252947,.48],
 tunnel:[142166326,.21],cut:[195576478,.78],ruz:[23102985,.35],
 adawide:[593948551,.47,0,0,[-2340,1710,162,-2688,1546,145]],
 railway:[23789021,.45,0,0,[-2350,1217,119,-1860,1144,99]],
 brankowide:[23650408,.53,0,0,[-1090,-261,92,-961,-533,81]],
 gazelawide:[23789021,.45,0,0,[-1610,995,89,-1515,830,84]],
 pancevowide:[23428586,.4,0,0,[2240,-1910,112,2488,-1950,91]],
}
const names=process.argv.slice(2)
for(const n of names)if(n!=='probe'&&!cases[n])throw Error('Choose a location in '+Object.keys(cases))
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--enable-webgl','--ignore-gpu-blocklist','--no-first-run']})
const page=await browser.newPage({viewport:{width:1140,height:650},deviceScaleFactor:1})
const errors=[]
page.on("requestfailed",r=>console.log("request failed",r.url(),r.failure()?.errorText))
page.on("response",r=>{if(r.status()>=400)console.log("bad response",r.status(),r.url())})
page.on('console',async m=>{if(m.type()==='error'){console.log(m.location(),await m.args()[0]?.evaluate(v=>v?.stack),m.text().slice(0,1800));errors.push(m.text())}})
page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
mkdirSync('.cache/spans',{recursive:true})
try{
 await page.routeWebSocket(/127\.0\.0\.1:5173/,()=>{})
 await page.goto('http://127.0.0.1:5173',{waitUntil:'domcontentloaded'})
 await page.waitForFunction(()=>!!window.game,undefined,{timeout:35000})
 for(const n of names.length?names:Object.keys(cases)){
   if(n==='probe'){
     const report=await page.evaluate(scan)
     console.log('Loaded city obstacle scan',JSON.stringify(report))
     if(report.errors.length)process.exitCode=1
     continue
   }
   const result=await page.evaluate(async ([id,t,mode=0,time=0,cam])=>{
     const {roads,city,physics,state,view}=window.game
     const r=roads.byId.get(id),d=r.length*t,s=r.segments.find(s=>s.along+s.length>=d)
     const off=r.lanes===1?0:r.width*(.5-.5/r.lanes),u=(d-s.along)/s.length
     const x=s.a.x+s.dx*(d-s.along)-s.dz*off,z=s.a.z+s.dz*(d-s.along)+s.dx*off
     const y=s.elevated?s.ya+(s.yb-s.ya)*u:roads.land.at(x,z)
     if(!window.standardUpdate)window.standardUpdate=view.update.bind(view)
     view.update=window.standardUpdate
     await window.game.go(x,z,s.angle)
     physics.reset(x,y,z,s.angle)
     view.mode=mode;view.reset(false);view.setTime(time)
     if(cam)view.update=(...args)=>{window.standardUpdate(...args);view.camera.position.set(cam[0],cam[2],cam[1]);view.camera.lookAt(cam[3],cam[5],cam[4])}
     return [id,x.toFixed(),z.toFixed(),y.toFixed(1)]
   },cases[n])
   await page.waitForTimeout(900)
   await page.screenshot({path:'.cache/spans/'+n+'.jpg',quality:88})
   console.log(n,...result,await page.evaluate(()=>[game.state.y.toFixed(1),game.state.surface,game.view.renderer.info.render.triangles]))
 }
 if(errors.length)process.exitCode=1
}finally{await browser.close()}
