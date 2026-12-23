// The self-contained guide must open on file:// with the network off.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import {catalog,districts} from './streets-catalog.mjs'
import assert from 'node:assert/strict'
const out='artifacts/streets/guide'
mkdirSync(out,{recursive:true})
const pageUrl=pathToFileURL('artifacts/Belgrade-streets.html')
const browser=await chromium.launch({channel:'chrome',headless:true})
const errors=[]
try{
  const ctx=await browser.newContext({offline:true,viewport:{width:1440,height:900}})
  const page=await ctx.newPage()
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,160))})
  const loc=s=>page.locator(s)
  const waitImg=()=>page.evaluate(async()=>{
    await document.fonts.ready;await document.querySelector('#now').decode()
    if(document.querySelector('#photo').classList.contains('split'))await document.querySelector('#old').decode()
  })
  const check=async label=>{
    await waitImg()
    const box=await page.evaluate(()=>[innerWidth,document.documentElement.scrollWidth,innerHeight,document.documentElement.scrollHeight])
    console.log(label,box)
    assert.ok(box[1]-box[0]<2,'horizontal overflow')
    await page.screenshot({path:out+'/'+label+'.jpg',quality:94,fullPage:false})
  }
  await page.goto(pageUrl.href)
  await check('first')
  assert.equal(await loc('h2').innerText(),catalog[0][3])
  await loc('#day').click()
  await loc('#compare').click()
  await loc('#slide').focus()
  await page.keyboard.press('ArrowLeft')
  assert.equal(await loc('#slide').inputValue(),'49')
  await check('split')
  const decodeErrors=await page.evaluate(async()=>{
    const {shots}=JSON.parse(document.querySelector('#data').textContent)
    const issues=[]
    for(const p of shots){
      const sv=new URL(p.sv)
      if(!sv.href.startsWith('https://www.google.com/maps/@?api=1&map_action=pano&'))issues.push(p.id+' link')
      if(!p.play.includes('?street='))issues.push(p.id+' play')
      const [lat,lon]=sv.searchParams.get('viewpoint').split(',').map(Number)
      if(!(lat>44.797&&lat<44.836&&lon>20.40&&lon<20.49))issues.push(p.id+' position')
      for(const src of [p.thumb,...p.day,...p.night]){
        const img=new Image()
        img.src=src
        try{await img.decode()}catch{issues.push(p.id+' decode')}
      }
    }
    return issues
  })
  assert.deepEqual(decodeErrors,[])
  await loc('#compare').click()
  for(let i=0;i<districts.length;i++){
    await loc('#districts button').nth(i).click()
    const count=catalog.filter(p=>p[2]===i).length
    assert.equal(await loc('#list [data-id]').count(),count)
    assert.equal(await loc('#map button').count(),count)
    await loc('#next').click()
    await page.keyboard.press('ArrowLeft')
    await loc('#prev').click()
    assert.equal(await loc('h2').innerText(),catalog.filter(p=>p[2]===i).at(-1)[3])
    await loc('#map button').first().click({force:true})
    await check('area'+i)
  }
  await loc('#query').fill('Crna ovca')
  assert.equal(await loc('h2').innerText(),'Crna Ovca')
  assert.equal(new URL(await loc('#play').getAttribute('href')).searchParams.get('street'),'petar')
  await loc('#query').fill('Дорћол')
  assert.equal(await loc('#list [data-id]').count(),catalog.filter(p=>p[2]===1).length)
  await loc('#query').fill('Црна овца')
  assert.equal(await loc('h2').innerText(),'Crna Ovca')
  await loc('#query').fill('Шест каплара')
  assert.equal(await loc('h2').innerText(),'Šest kaplara')
  await loc('#query').fill('Кућа Алкалај')
  assert.equal(await loc('h2').innerText(),'Kuća Alkalaj')
  await loc('#query').fill('qzxwvm')
  assert.equal(await loc('#count').textContent(),'0')
  await loc('#list .tiny').click()
  await loc('#night').click()
  for(const [width,height]of [[1280,720],[1024,768],[768,1024],[390,844],[320,680]]){
    await page.setViewportSize({width,height})
    await loc('#districts button').nth(0).click()
    await page.evaluate(()=>scrollTo(0,0))
    await check('tour-'+width)
    if(width<500){
      assert.equal(await loc('#mobileDrive').isVisible(),true)
      await loc('#list button[data-id="weaving"]').click()
      await waitImg()
      assert.equal(await loc('h2').innerText(),'Etnografski muzej')
      assert.equal(await page.evaluate(()=>scrollY),0)
    }
  }
  assert.deepEqual(errors,[])
  console.log('Validated all '+catalog.length+' comparisons, image decoding, links, navigation, mobile and offline mode.')
}finally{writeFileSync(out+'/errors.json',JSON.stringify(errors));await browser.close()}
