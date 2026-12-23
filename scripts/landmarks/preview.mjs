import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { mkdirSync } from 'node:fs'

const output = '.cache/landmarks/'
mkdirSync(output,{recursive:true})
const server = await createServer({
  server:{port:5830,host:'127.0.0.1'},
  cacheDir:output+'vite',
  configFile:false,
  optimizeDeps:{include:['three','fflate']},
  plugins:[{name:'view',configureServer(server){
    server.middlewares.use((req,res,next)=>{
      if(req.url!=='/')return next()
      res.setHeader('Content-Type','text/html')
      res.end('<link rel="icon" href="data:,"><body style="margin:0;background:#88c8ee"><script type="module" src="/scripts/landmarks/preview-client.mjs"></script></body>')
    })
  }}]
})
await server.listen()
let browser
try {
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling']})
  const page=await browser.newPage({viewport:{width:1008,height:665},deviceScaleFactor:1})
  page.on('pageerror',console.error)
  page.on('console',msg=>console.log(msg.text()))
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/')
  await page.waitForFunction(()=>!!window.show)
  const spec=process.argv.slice(2)
  for (let i=0;i<spec.length;i++) {
    const url=await page.evaluate((sample)=>window.show(sample),spec[i])
    await page.screenshot({path:output+url+'-'+i+'.png'})
  }
}finally {
  if(browser)await browser.close()
  await server.close()
}
