import {chromium} from 'playwright-core'
import fs from 'node:fs'
fs.mkdirSync('.cache/people',{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--ignore-gpu-blocklist','--no-first-run']})
const page=await browser.newPage({viewport:{width:1536,height:864},deviceScaleFactor:1})
page.on('pageerror',e=>console.log(e))
page.on('console',m=>{if(!m.text().includes('GPU stall')&&!m.text().includes('[vite]'))console.log(m.text().slice(0,1600))})
try{
  await page.goto((process.env.GAME_URL||'http://127.0.0.1:5173')+'/scripts/people/view.html',{waitUntil:'networkidle'})
  await page.waitForFunction(()=>!!window.show)
  const poses=process.argv[2]?JSON.parse(process.argv[2]):[[5,-.34,.1,0],[5,.23,.52,5],[5,1.34,.31,10],[6,3.21,.12,0],[4,.38,.3,0,0,1,21],[4,.18,.3,5,0,1,64]]
  for(let j=0;j<poses.length;j++){
    console.log(j,await page.evaluate(a=>show(...a),poses[j]))
    await page.screenshot({path:'.cache/people/view'+j+'.jpg',quality:94})
  }
}finally{await browser.close()}
