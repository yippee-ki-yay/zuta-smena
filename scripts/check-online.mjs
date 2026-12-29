import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',args:['--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--enable-webgl','--ignore-gpu-blocklist']})
const errors=[]
try{
  const room='check-'+Date.now()
  const [a,b]=await Promise.all(['Ana','Bora'].map(async name=>{
    const p=await browser.newPage({viewport:{width:960,height:540}})
    p.on('pageerror',e=>{errors.push(e.message);console.error(name,e)})
    p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(name,m.text().slice(0,200))}})
    await p.addInitScript(quality=>localStorage.setItem('bg45.settings',JSON.stringify({quality,graphicsPicked:true})),name==='Ana'?0:-1)
    await p.goto(process.env.GAME_URL||'http://127.0.0.1:5173',{waitUntil:'domcontentloaded'})
    await p.waitForFunction(()=>window.game,undefined,{timeout:90000})
    await p.evaluate(()=>game.command('home'))
    await p.locator('.online-choice').click()
    await p.getByLabel('Driver name').fill(name)
    await p.getByLabel('Room code').fill(room)
    await p.getByText('Join shift').click()
    await p.waitForFunction(()=>game.online.synced)
    assert.equal(await p.evaluate(()=>localStorage.getItem('bg45.driver')),name)
    console.log(name,'joined')
    return p
  }))
  await b.waitForFunction(()=>[...game.online.peers.values()][0]?.body)
  await a.keyboard.down('w')
  await b.waitForFunction(()=>[...game.online.peers.values()][0]?.root.visible)
  await a.keyboard.up('w')
  await b.waitForFunction(()=>[...game.online.peers.values()][0]?.sound?.radio?.currentTime>0)
  await b.evaluate(()=>{
    const sound=[...game.online.peers.values()][0].sound
    window.meter=sound.music.context.createAnalyser()
    sound.music.connect(window.meter)
  })
  await b.waitForFunction(()=>{
    const samples=new Float32Array(window.meter.fftSize)
    window.meter.getFloatTimeDomainData(samples)
    return samples.some(x=>Math.abs(x)>.0001)
  })
  await b.waitForFunction(()=>{
    const p=[...game.online.peers.values()][0],boxes=[]
    game.online.collide(p.x,p.z,1,boxes)
    return boxes.length===1&&boxes[0].kind==='box'
  })
  console.log('radio signal and collision shape present')
  assert.ok(await b.evaluate(()=>{
    const body=[...game.online.peers.values()][0].body
    const glass=body.getObjectByName('Glass').material
    return glass.transparent&&glass.opacity<1&&['Seatcloth','Cabin','DoorCabin','Steering','Driver'].every(key=>{
      const part=body.getObjectByName(key)
      return part?.visible&&part.parent.visible&&part.geometry.attributes.position.count>0
    })
  }))
  await b.evaluate(()=>{
    const sound=[...game.online.peers.values()][0].sound
    window.dialogue=sound.speech.context.createAnalyser()
    sound.speech.connect(window.dialogue)
  })
  await a.evaluate(()=>game.audio.voices.say({id:1,female:false},['d-agree','d-ajvar'],true))
  await b.waitForFunction(()=>{
    const samples=new Float32Array(window.dialogue.fftSize)
    window.dialogue.getFloatTimeDomainData(samples)
    return samples.some(x=>Math.abs(x)>.001)
  },undefined,{timeout:6000})
  await b.evaluate(()=>game.audio.setVoices(false))
  await b.waitForFunction(()=>![...game.online.peers.values()][0].sound.speaking)
  await b.evaluate(()=>game.audio.setVoices(true))
  await a.evaluate(()=>game.audio.voices.stop())
  await a.evaluate(()=>game.radio.choose('rap',0))
  await b.waitForFunction(()=>{
    const sound=[...game.online.peers.values()][0].sound
    return sound.voice?.src.includes('/radio/dj/rap/')&&sound.voice.currentTime>.1&&sound.speech.gain.value>sound.music.gain.value
  },undefined,{timeout:6000})
  console.log('visible cabin, speech signal, voice toggle and presenter mix passed')
  for(const width of [860,960,1280,1536]){
    await b.setViewportSize({width,height:720})
    assert.ok(await b.evaluate(()=>{
      const keys=document.querySelector('#keytips')
      keys.classList.remove('quiet')
      const badge=document.querySelector('#online-status').getBoundingClientRect()
      return badge.width>0&&keys.children.length>0&&[...keys.children].every(key=>key.getBoundingClientRect().bottom<badge.top)
    }), 'key hints covered at '+width)
  }
  const read=()=>b.evaluate(()=>{
    const p=[...game.online.peers.values()][0]
    return {name:p.name,flags:p.flags,x:p.x,z:p.z,lights:p.parts.get('Headlamps').material.emissiveIntensity,radio:p.sound?.radio?.currentTime,ping:game.online.ping}
  })
  const before=await read()
  console.log('moving',before)
  assert.equal(before.name,'Ana')
  await a.keyboard.press('l')
  await b.waitForFunction(f=>([...game.online.peers.values()][0].flags&1)!==(f&1),before.flags)
  const after=await read()
  console.log('lights',after)
  assert.notEqual(after.lights,before.lights)
  await a.keyboard.down('h')
  await b.waitForFunction(()=>([...game.online.peers.values()][0].flags&128)!==0)
  await a.keyboard.up('h')
  await a.keyboard.press('k')
  await b.waitForFunction(()=>![...game.online.peers.values()][0].pose[18])
  await a.keyboard.press('t')
  await b.waitForFunction(()=>game.view.time===0)
  await a.evaluate(()=>game.taxi.book.credit(725,5))
  await b.keyboard.press('m')
  await b.locator('#drivers summary').click()
  await b.locator('#drivers button:enabled').filter({hasText:'Ana · 1 ride · 725'}).click()
  assert.equal(await b.locator('#placeTitle').textContent(),'Ana')
  await b.keyboard.press('m')
  await a.keyboard.press('Escape')
  await b.waitForFunction(()=>![...game.online.peers.values()][0].pose)
  await a.keyboard.press('Escape')
  await b.waitForFunction(()=>!![...game.online.peers.values()][0].pose)
  await a.evaluate(()=>game.online.ws.close())
  await b.waitForFunction(()=>game.online.peers.size===0)
  await b.waitForFunction(()=>!![...game.online.peers.values()][0]?.pose)
  await a.evaluate(()=>game.command('home'))
  await b.waitForFunction(()=>game.online.peers.size===0)
  await a.reload()
  await a.waitForFunction(()=>window.game,undefined,{timeout:90000})
  await a.evaluate(()=>game.command('home'))
  await a.locator('.online-choice').click()
  assert.equal(await a.getByLabel('Driver name').inputValue(),'Ana')
  assert.deepEqual(errors,[])
  console.log('pause, reconnect and departure passed')
}finally{await browser.close()}
