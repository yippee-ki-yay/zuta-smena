import {chromium} from 'playwright-core'
import fs from 'node:fs'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--ignore-gpu-blocklist','--no-first-run','--disable-renderer-backgrounding']})
try{
  const page=await browser.newPage({viewport:{width:1480,height:1290}})
  await page.routeWebSocket('ws://127.0.0.1:5173/**',ws=>ws.send(JSON.stringify({type:'connected'})))
  page.on('pageerror',e=>console.error(e.stack))
  page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,400))})
  await page.goto('http://127.0.0.1:5173/')
  await page.waitForFunction(()=>window.game,null,{timeout:30000})
  await page.waitForTimeout(1550)
  await page.evaluate(quiet=>{
    const {view,car,mission,people,trams,traffic}=game
    document.getElementById('hud').style.visibility='hidden'
    view.mode=0
    view.reset()
    mission.stop()
    view.camera.near=1.1
    const draw=view.draw.bind(view)
    view.draw=()=>{
      const c=view.camera
      const [x,y,z,u,v,w,f]=window.cam||[498.74,269,835.64,498.74,123,835.63,47]
      c.position.set(x,y,z)
      c.up.set(0,1,0)
      c.fov=f
      c.lookAt(u,v,w)
      c.updateProjectionMatrix()
      if(quiet){
        people.root.visible=traffic.fleet.root.visible=car.root.visible=trams.view.root.visible=false
      }
      draw()
    }
  },process.argv.includes('--quiet'))
  const cases={
    top:[498.74,269,835.64,498.74,123,835.63,47],
    aerial:[578,218,883,499,123,836,51],
    reverse:[414,147,798,499,123,836,40],
    start:[495,128.5,937,499,124.5,836,44],
    shelter:[476,126.6,807,466,125.3,803,48],
    nemanjina:[470,127,822,410,124,795,46],
    ring:[544,125.7,843,523,125.9,812,56],
    east:[482,128.3,792,561,131,884,52],
  }
  const selected=process.argv.slice(2).filter(a=>a!=='--quiet')
  for(const label of selected.length?selected:Object.keys(cases)){
    await page.evaluate(cam=>window.cam=cam,cases[label])
    await page.waitForTimeout(290)
    await page.screenshot({path:'artifacts/sl-'+label+'.jpg',quality:95})
    console.log(label)
  }
}finally{await browser.close()}
