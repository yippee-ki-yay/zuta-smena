// Pack matched, real gameplay captures into a portable offline viewer.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import sharp from 'sharp'
const path='artifacts/render/gallery/'
const old=process.argv[2]||'previous',current=process.argv[3]||'latest'
const [before,after]=[old,current].map(dir=>JSON.parse(readFileSync(path+dir+'/frames.json')))
const traffic=process.argv.includes('--traffic')
const boulevard=process.argv.includes('--gagarina')
const bridge=process.argv.includes('--branko')
const wide=boulevard||bridge
const views=bridge?[
  ['near','Karađorđeva','14:30','The uphill branch now runs on a lower terrace under the steelwork. The taxi sits level across its lane.'],
  ['cross','Under the span','14:30','The old chase camera went inside the bridge. The replacement road leaves over six metres of headroom.'],
  ['cabin','Driver’s seat','22:00','The way out is visible through the windscreen. Warm lamps hang below the transverse beams.'],
  ['stone','Savamala','14:30','The two carriageways pass on opposite sides of the masonry pier with its triple arcade.'],
  ['brankova','Brankova','14:30','On the upper road the abutment ends beneath the asphalt. Both directions are clear.'],
  ['west','Sajmište','22:00','On the opposite bank the approach now climbs before the crossing, leaving two clear lanes below.']
]:boulevard?[
  ['enter','Delta City','22:00','Look at the curved glass corner, shop directory and illuminated upper floor above the crossing.'],
  ['ablok','A Blok','14:30','Compare the balconies, banded brickwork and street-level shops behind the trees.'],
  ['bas','Blok 42','22:00','Follow the station canopy past the traffic lights to the illuminated coach bays and the crane.'],
  ['market','Blok 70','14:30','The old market keeps its original roofline. The red and white towers stand behind the parking aisles.'],
  ['rails','Agostina Neta','22:00','See the tram stop sign, shelter and overhead wires across the road in the rain.'],
  ['belvil','Belvil','22:00','Watch the separate apartment blocks fan out above the row of shops.'],
  ['petica','Petica','14:30','Look for the curved podium at the crossroads and the alternating brick piers above it.'],
  ['mall','Tram platforms','14:30','The tram shelters, handrails and station nameplates run down the middle of the boulevard.'],
  ['shops','Shopfronts','18:45','The afternoon sun catches the projecting balconies over the shops at A Blok.'],
  ['pijaca','Blok 44','18:45','The green market roof and lettering are visible through the line of trees.'],
  ['omv','Fuel station','22:00','Look to the right of the road for the illuminated forecourt, takeaway and apartments.'],
  ['end','Blok 45','14:30','Compare the end of the boulevard, the new apartment façades and the Euro Petrol canopy.']
]:traffic?[
  ['street','Bulevar','14:30','Watch for the cyclist beside the Beetle and the parked scooter by the shops.'],
  ['cabin','Driver’s seat','22:00','Look past the left pillar at the riders and compare the light falling across the shop windows.'],
  ['golden','Golden hour','18:45','Look at the colour of the plaster, tree canopies and the reflections in the Yugo’s glass.'],
  ['shelter','Rain on glass','22:00','Compare reflections from the approaching traffic on the wet boulevard.'],
  ['square','Slavija','22:00','Look at the streetlamps, the fountain spray and the traffic in the roundabout.'],
  ['wet','Rain at Slavija','22:00','Compare the taillights, tyre spray and the shadows on the side of the Yugo.']
]:[
  ['square','Slavija','22:00','Look at the fountain, the street lights and the taxi’s rear panels.'],
  ['cabin','Driver’s seat','22:00','The dipped beams light the curb. The phone and instruments stay sharp.'],
  ['wet','Rain at Slavija','22:00','The fountain and passing traffic reflect in the wet asphalt.'],
  ['street','Bulevar','14:30','Compare the paint, shadows under the taxi and wear on the roadway.'],
  ['golden','Golden hour','18:45','Warm light catches the stonework, pavement and painted metal.'],
  ['shelter','Rain on glass','22:00','Compare the reflections on the boulevard through the moving wipers.']
]
const frames=[]
for(const [id,title,time,detail] of views){
  assert.equal(before[id].period,after[id].period)
  assert.equal(before[id].error+after[id].error,0)
  // Raising and lowering a road moves the follow camera with the suspension.
  // Match driving inputs and street coordinates for those comparisons.
  if(bridge){
    const a=before[id],b=after[id]
    for(const k of ['cabin','yaw','tilt'])assert.equal(a[k],b[k])
    assert.ok(Math.hypot(a.xyz[0]-b.xyz[0],a.xyz[2]-b.xyz[2])<.25)
  }else assert.ok(before[id].view.every((v,i)=>Math.abs(v-after[id].view[i])<.0001),'Camera mismatch on '+title)
  const encode=async(dir,w=1920)=>{
    const file=path+dir+'/'+id+'.png'
    const data=await sharp(file).resize(w).jpeg({quality:w>300?95:84,mozjpeg:true,chromaSubsampling:'4:4:4'}).toBuffer()
    return 'data:image/jpeg;base64,'+data.toString('base64')
  }
  const [l,r,thumb]=await Promise.all([encode(old),encode(current),encode(current,256)])
  frames.push({id,title,time,detail,l,r,thumb})
}
const fonts=[
  ['Barlow','@fontsource/barlow-condensed','barlow-condensed','700-italic'],
  ['Manrope','@fontsource-variable/manrope','manrope','wght-normal']
].map(([name,pkg,base,style])=>{
  const font=region=>readFileSync('node_modules/'+pkg+'/files/'+base+'-'+region+'-'+style+'.woff2').toString('base64')
  return '/*\n'+readFileSync('node_modules/'+pkg+'/LICENSE','utf8')+'\n*/\n'+
    ['latin','latin-ext'].map(region=>'@font-face{font-family:'+name+';src:url(data:font/woff2;base64,'+font(region)+') format("woff2");'+
      (name==='Barlow'?'font-weight:700;font-style:italic;':'font-weight:200 800;')+
      (region==='latin-ext'?'unicode-range:U+0100-024F;':'')+'}').join('')
}).join('\n')
const html=`<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Žuta Smena · ${bridge?'Brankov most':boulevard?'Jurija Gagarina':traffic?'Belgrade traffic':'Belgrade in a different light'}</title>
<style>
${fonts}
*{box-sizing:border-box}
:root{--yellow:#ffcb45;--dim:#afb5bd;--ink:#121419;color-scheme:dark;background:#0b0d10;color:#fafafa;font:550 14px Manrope,system-ui,sans-serif}
body{margin:0;min-height:100dvh;display:grid;place-items:center}
main{width:min(95vw,1536px,max(840px,(100dvh - ${boulevard?278:215}px)*${wide?1.7778:1.6}));padding:12px 0}
header,.actions,.caption,.brand,.tools{display:flex;align-items:center}
header,.caption{justify-content:space-between}
header{gap:12px;padding:0 0 14px}
h1{margin:0;font:italic 700 32px/.99 Barlow,sans-serif;letter-spacing:-.03em;text-transform:uppercase}
h1 i{color:var(--yellow)}
.brand{gap:11px}
.check{background:conic-gradient(from 90deg,var(--yellow) 25%,transparent 25% 50%,var(--yellow) 50% 75%,transparent 75%) 0 0/16px 16px;width:32px;height:24px;transform:skew(-16deg);margin:0 2px 0 4px}
.kicker{border-left:1px solid #44474e;padding:4px 0 4px 15px;margin-left:3px;color:var(--dim);font-weight:700;font-size:13px}
button{cursor:pointer;background:none;border:0;color:inherit;font:inherit;font-weight:730;border-radius:6px}
button:focus-visible,#stage:focus-visible{outline:2px solid var(--yellow);outline-offset:3px}
button:hover{background:#25292f}
.actions{gap:12px}
.tools{gap:2px;padding:3px;background:#1d2025;border-radius:9px}
.tools button{padding:7px 12px;font-size:12px}
.tools [aria-pressed=true]{background:#ffcb45;color:var(--ink)}
#big{padding:8px;display:grid;place-items:center;border:1px solid #3b3e45;border-radius:9px}
svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linejoin:round;stroke-linecap:round}
#stage{--split:47%;position:relative;cursor:ew-resize;aspect-ratio:${wide?'16/9':'1.6'};touch-action:pan-y;isolation:isolate;background:#13161a;user-select:none}
#stage img{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
#earlier{clip-path:inset(0 calc(100% - var(--split)) 0 0)}
#bar{position:absolute;inset:0 auto 0 var(--split);width:2px;transform:translateX(-50%);background:#ffffffdc;box-shadow:0 0 12px #000a;pointer-events:none}
#knob{position:absolute;background:var(--yellow);color:#171717;left:50%;top:50%;transform:translate(-50%,-50%);width:40px;height:40px;border-radius:50%;box-shadow:0 3px 15px #0004;display:grid;place-items:center}
#knob svg{width:24px;height:24px}
.tag{position:absolute;top:15px;font-weight:800;text-transform:uppercase;letter-spacing:.09em;line-height:1;padding:9px 12px;font-size:11px;background:#11151acc;border-radius:5px;pointer-events:none}
#left{left:15px}
#right{right:15px;color:var(--yellow)}
.caption{gap:14px;min-height:54px}
.caption b{font-size:16px;white-space:nowrap}
.caption time{font-variant-numeric:tabular-nums;color:var(--yellow);font-size:12px;letter-spacing:.05em;margin-left:10px}
#detail{font-size:13px;color:var(--dim)}
nav{display:grid;grid-template-columns:repeat(6,1fr);gap:10px}
nav button{display:flex;align-items:center;gap:9px;font-size:12px;text-align:left;padding:4px 6px 4px 4px;border-radius:8px;border:1px solid #33363c}
nav button img{width:39%;border-radius:4px}
nav button[aria-pressed=true]{border-color:var(--yellow);color:var(--yellow);background:#ffce4810}
footer{display:flex;justify-content:space-between;gap:12px;padding-top:14px;font-size:11px;color:var(--dim)}
a{color:inherit}
[hidden]{display:none!important}
main:fullscreen{display:grid;place-items:center;background:black;width:100vw;padding:0}
main:fullscreen #stage{width:min(100vw,${wide?177.7778:160}vh)}
main:fullscreen :is(header,nav,footer,.caption){display:none}
@media(max-width:950px){
main{width:96vw}
nav{grid-template-columns:repeat(3,1fr)}
nav button img{max-width:80px}
.caption{align-items:flex-start;flex-direction:column;gap:3px;padding:12px 0}
.kicker{display:none}
}
@media(max-width:570px){
main{width:94vw}
header{flex-wrap:wrap}
.actions{justify-content:space-between;width:100%}
.tag{top:7px;font-size:9px;padding:7px}
#left{left:7px}#right{right:7px}
#knob{width:30px;height:30px}
nav{grid-template-columns:repeat(3,1fr);gap:6px}
nav button{display:block;font-size:11px;padding:4px 4px 7px;text-align:center}
nav button img{display:block;width:100%;max-width:none;aspect-ratio:2;object-fit:cover;margin-bottom:5px}
footer{flex-wrap:wrap}
}
</style>
<main>
<header>
<div class="brand"><i class="check" aria-hidden="true"></i><h1>Žuta <i>Smena</i></h1><span class="kicker">${bridge?'Brankov most':boulevard?'Jurija Gagarina':traffic?'Street traffic':'Graphics comparison'}</span></div>
<div class="actions"><div class="tools" aria-label="View">
<button data-pos="100">Before</button><button data-pos="47">Compare</button><button data-pos="0">After</button>
</div>
<button id="big" aria-label="View full screen" title="Full screen · F"><svg viewBox="0 0 24 24"><path d="M4 9V4h5M15 4h5v5M4 15v5h5M15 20h5v-5"/></svg></button></div>
</header>
<div id="stage" role="slider" aria-label="Amount of the original frame visible" aria-valuemin="0" aria-valuemax="100" tabindex="0">
<img id="new" draggable="false" alt=""><img id="earlier" draggable="false" alt="">
<span id="left" class="tag">${wide?'0.6.0':traffic?'0.5.3':'Before'}</span><span id="right" class="tag">${wide?'0.7.0':traffic?'0.6.0':'After'}</span>
<div id="bar"><div id="knob"><svg viewBox="0 0 24 24"><path d="m8 8-4 4 4 4M16 8l4 4-4 4"/></svg></div></div>
</div>
<div class="caption" aria-live="polite"><b><span id="name"></span><time></time></b><span id="detail"></span></div>
<nav aria-label="In-game scenes"></nav>
<footer><span>Drag the divider or use ← → &nbsp; · &nbsp; ${boulevard?'↑ ↓ change scene':'1–6 select a scene'}</span><span>1920 × ${wide?'1080 &nbsp; · &nbsp; High':'1200 &nbsp; · &nbsp; Balanced'} &nbsp; · &nbsp; Map data © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a></span></footer>
</main>
<script>
const frames=${JSON.stringify(frames)}
const $=s=>document.querySelector(s),stage=$('#stage'),tools=[...document.querySelectorAll('[data-pos]')]
let active=0,pos=47,held=false
function split(n){
  pos=Math.max(0,Math.min(100,n))
  stage.style.setProperty('--split',pos+'%')
  stage.setAttribute('aria-valuenow',Math.round(pos))
  stage.setAttribute('aria-valuetext',Math.round(pos)+'% before')
  $('#bar').hidden=pos===0||pos===100
  $('#left').hidden=pos<14
  $('#right').hidden=pos>86
  tools.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===(pos===0?2:pos===100?0:1))))
}
const buttons=frames.map((item,i)=>{
  const b=document.createElement('button'),im=new Image()
  im.src=item.thumb;im.alt=''
  b.append(im,item.title);b.onclick=()=>show(i)
  $('nav').append(b)
  return b
})
function show(i){
  active=(i+frames.length)%frames.length
  const frame=frames[active]
  $('#earlier').src=frame.l;$('#new').src=frame.r
  $('#name').textContent=frame.title;$('time').textContent=frame.time
  $('#detail').textContent=frame.detail
  buttons.forEach((b,k)=>b.setAttribute('aria-pressed',String(k===active)))
}
tools.forEach(b=>b.onclick=()=>split(+b.dataset.pos))
function place(e){
  const box=stage.getBoundingClientRect()
  split(100*(e.clientX-box.left)/box.width)
}
stage.onpointerdown=e=>{if(e.button)return;stage.setPointerCapture(e.pointerId);held=true;place(e)}
stage.onpointermove=e=>{if(held)place(e)}
stage.onlostpointercapture=stage.onpointercancel=stage.onpointerup=()=>{held=false}
$('#big').hidden=!document.fullscreenEnabled
$('#big').onclick=()=>document.fullscreenElement?document.exitFullscreen():$('main').requestFullscreen()
window.onkeydown=e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){split(pos+(e.key==='ArrowLeft'?-1:1)*(e.shiftKey?1:5));e.preventDefault()}
  if(e.key==='ArrowUp'||e.key==='ArrowDown'){show(active+(e.key==='ArrowUp'?-1:1));e.preventDefault()}
  if(e.key==='Home'||e.key==='End'){split(e.key==='Home'?0:100);e.preventDefault()}
  if(e.key==='f'&&!$('#big').hidden)$('#big').click()
  if(/^[1-6]$/.test(e.key))show(Number(e.key)-1)
}
show(0);split(pos)
</script>
</html>`
writeFileSync(bridge?'artifacts/Brankov-most.html':boulevard?'artifacts/Jurija-Gagarina.html':traffic?'artifacts/Zuta-Smena-Before-After.html':'artifacts/Render-comparison.html',html)
console.log('Exported',frames.length,'aligned scenes,',Buffer.byteLength(html),'bytes')
