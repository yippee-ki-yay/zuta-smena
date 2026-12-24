// Run against the local Vite server to inspect the real player mesh.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--ignore-gpu-blocklist']})
try {
  const page=await browser.newPage({viewport:{width:1280,height:840}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))})
  await page.addInitScript(()=>{
    localStorage.setItem('bg45.settings',JSON.stringify({quality:2,muted:true}))
    const frame=requestAnimationFrame.bind(window)
    window.requestAnimationFrame=f=>window.game&&f.name==='frame'?0:frame(f)
  })
  await page.goto(process.env.GAME_URL||'http://127.0.0.1:5173/',{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>window.game,null,{timeout:45000})
  const press=key=>page.keyboard.press(key)
  const capture=async(name,steps=10)=>{
    const frame=await page.evaluate(([name,steps])=>{
      const {view,car,tick}=game
      const d=car.root.getObjectByName('Driver')
      for(let n=0;n<steps;n++)tick(1/60)
      const image=name?view.renderer.domElement.toDataURL('image/jpeg',.96).split(',')[1]:null
      return {image,visible:d.visible,portrait:view.portrait,inside:view.inCabin,
        triangles:d.geometry.index.count/3,uv:d.geometry.attributes.uv.count,
        vertices:d.geometry.attributes.position.count,gl:view.renderer.getContext().getError()}
    },[name,steps])
    assert.equal(frame.gl,0)
    assert.equal(frame.visible,!frame.inside)
    assert.equal(frame.uv,frame.vertices)
    if(name){
      assert.ok(frame.portrait && frame.visible)
      writeFileSync('artifacts/driver-'+name+'.jpg',Buffer.from(frame.image,'base64'))
    }
    return frame
  }
  const initial=await capture()
  assert.ok(initial.inside)
  await press('Shift+c')
  await capture('night')
  await press('t')
  await capture('closeup')
  // Reach the parked glance on the actual rig without drawing every frame.
  const glance=await page.evaluate(()=>{
    const {view,car,tick}=game
    const d=car.root.getObjectByName('Driver')
    const {uv,position}=d.geometry.attributes
    const turn=d.geometry.morphAttributes.position[2]
    const offsets={}
    for(let i=0;i<position.count;i++){
      const id=Math.round(uv.getX(i)*8)
      const motion=Math.hypot(turn.getX(i),turn.getY(i),turn.getZ(i))
      offsets[id]=Math.max(offsets[id]||0,motion)
    }
    const draw=view.draw
    try{
      view.draw=()=>{}
      for(let i=0;i<390&&d.morphTargetInfluences[2]<.95;i++)tick(1/30)
    } finally { view.draw=draw }
    return {weight:d.morphTargetInfluences[2],offsets}
  })
  assert.ok(glance.weight>=.95)
  assert.ok(glance.offsets[1]>.01 && glance.offsets[7]>.01,'Glasses and pick follow the glance')
  assert.ok(glance.offsets[5]<.01,'Towel remains on the shoulders')
  await capture('glance',6)
  await capture(null,85)
  await press('t')
  await capture('sunset')
  await page.evaluate(()=>game.view.drag(160,0))
  await capture('profile')
  await press('c')
  assert.ok((await capture()).inside)
  await press('c')
  await press('Shift+c')
  await capture('chase-portrait')
  await press('Shift+c')
  const chase=await capture()
  assert.ok(!chase.portrait&&!chase.inside)
  await press('Shift+c')
  await page.keyboard.down('w')
  const moving=await capture(null,55)
  assert.ok(!moving.portrait&&!moving.inside)
  await page.keyboard.up('w')
  assert.deepEqual(errors,[])
  console.log('Driver verified at three times of day, both camera returns and pull-away.',initial)
} finally { await browser.close() }
