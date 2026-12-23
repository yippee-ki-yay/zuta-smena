// Build the offline comparison using pairs captured from identical camera poses.
// node scripts/driver/gallery.mjs .cache/wrist/base .cache/wrist/ready
import fs from 'node:fs'
import sharp from 'sharp'
import assert from 'node:assert/strict'
const old = process.argv[2] || '.cache/wrist/base',
  updated = process.argv[3] || '.cache/wrist/ready'
const views = [
  ['At the wheel', 'nhands', 'hands', 'The grip follows the rim. Fine hair and veins continue across the wrist.'],
  [
    'Casio A168',
    'nmacro',
    'macro',
    'The steel links wrap around the wrist. The display lights up at night and ticks with the game clock.',
  ],
  [
    'Horn press',
    'npress',
    'press',
    'The left palm flattens against the horn. The cigarette stays between the index and middle fingers.',
  ],
  [
    'Driver’s seat',
    'night',
    'day',
    'This is the starting view. To see more of the wheel while parked, drag down from the middle of the windshield.',
  ],
]
const pair = async (folder, name) => {
  const img = sharp(folder + '/' + name + '.png'),
    { width, height } = await img.metadata()
  assert.ok(width === 1600 && height === 1000, name)
  return (
    'data:image/webp;base64,' +
    (await img.webp({ quality: 92, effort: 6, smartSubsample: true }).toBuffer()).toString('base64')
  )
}
const data = await Promise.all(
  views.map(async ([label, night, day, description]) => ({
    label,
    description,
    images: await Promise.all([night, day].map(name => Promise.all([pair(old, name), pair(updated, name)]))),
  }))
)
const read = path => fs.readFileSync(path)
const condensed = 'node_modules/@fontsource/barlow-condensed/',
  body = 'node_modules/@fontsource-variable/manrope/'
const brand = read(condensed + 'files/barlow-condensed-latin-800-italic.woff2').toString('base64')
const accents = read(condensed + 'files/barlow-condensed-latin-ext-800-italic.woff2').toString('base64')
const text = read(body + 'files/manrope-latin-wght-normal.woff2').toString('base64')
const license = [condensed, body]
  .map(a =>
    read(a + 'LICENSE')
      .toString()
      .replaceAll('--', '—')
  )
  .join('\n')
const file = 'artifacts/Yugo-driver.html'
const play = 'https://01a29fc0a8df759b9a1ed79cb37fc3fb-production.patchusercontent.com/'
const html = `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<!-- ${license} -->
<title>Behind the wheel · Žuta Smena</title>
<style>
@font-face{font-family:Barlow;src:url(data:font/woff2;base64,${brand});font-weight:800;font-style:italic}
@font-face{font-family:Barlow;src:url(data:font/woff2;base64,${accents});font-weight:800;font-style:italic;unicode-range:U+0100-024F}
@font-face{font-family:Manrope;src:url(data:font/woff2;base64,${text});font-weight:200 800}
*{box-sizing:border-box}
:root{color-scheme:dark;--bg:#0c1017;--ink:#f3f3f4;--mute:#aab2c3;--line:#333b48;--sun:#ffca3a}
body{margin:0;background:var(--bg);color:var(--ink);font:600 14px/1.5 Manrope,system-ui,sans-serif}
main{margin:auto;padding:0 4.4vw;max-width:1900px}
header,.intro,.settings,footer,.brand,.bar,figcaption,.group{display:flex;align-items:center;justify-content:space-between}
header{height:80px;border-bottom:1px solid var(--line)}
.brand{gap:6px;font:italic 800 26px/.9 Barlow,Arial,sans-serif;letter-spacing:-.02em}
.brand b,.accent{color:var(--sun)}
.flag{display:inline-block;background:conic-gradient(var(--sun) 25%,transparent 25% 50%,var(--sun) 50% 75%,transparent 75%) 0 0/11px 11px;width:27.5px;height:16.5px;transform:skew(-14deg);margin-right:5px}
small,.micro{font-size:11px;font-weight:800;letter-spacing:.13em;text-transform:uppercase;color:var(--mute)}
.intro{padding:28px 0 25px;gap:16px;flex-wrap:wrap}
h1{font:italic 800 clamp(38px,4.15vw,70px)/1 Barlow,Arial,sans-serif;margin:0;text-transform:uppercase;letter-spacing:-.015em}
.settings,.group{gap:6px}
.group{padding:4px;background:#181e28;border:1px solid #2b3442;border-radius:11px}
button,a{cursor:pointer;font:inherit;color:inherit;appearance:none;border:0}
button{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:10px 16px;background:none;border-radius:7px;white-space:nowrap;color:var(--mute)}
button,footer{font-size:13px}
button:hover,button:focus-visible{color:#fff;background:#242d3d}
button:focus-visible,a:focus-visible,figure:focus-visible{outline:3px solid #ffda73;outline-offset:4px}
button[aria-pressed=true]{background:var(--sun);color:#0b1017;font-weight:800}
button svg{width:17px;height:17px}
p{margin:0}
#compare{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}
figure{margin:0;outline-offset:4px;border-radius:10px;cursor:zoom-in}
figcaption{height:37px;gap:10px;font-weight:800}
figcaption small{font-weight:600;letter-spacing:.08em;font-size:11px}
.dot{display:inline-block;border-radius:50%;height:7px;width:7px;background:#8f99aa;margin-right:9px;vertical-align:2px}
.new{background:var(--sun)}
.frame{display:block;position:relative;overflow:hidden;aspect-ratio:1.6;border-radius:9px;background:#151921;box-shadow:0 0 0 1px #ffffff1b}
img{width:100%;height:100%;display:block;-webkit-user-drag:none;user-select:none}
.zoom figure{cursor:zoom-out}
.zoom img{transform:scale(2.13);transform-origin:var(--x,40%) var(--y,45%)}
.bar{padding:23px 0;gap:23px}
nav{display:flex;gap:5px;flex-wrap:wrap}
nav button{font-weight:800;border-radius:28px;border:1px solid #37404e}
nav button[aria-pressed=true]{background:#2c2a20;border-color:#efbd39;color:#ffd264}
#copy{max-width:660px;color:#ced2d9;font-size:15px;line-height:1.7}
footer{border-top:1px solid var(--line);margin-top:30px;padding:18px 0 24px;gap:18px;font-size:12px;flex-wrap:wrap;color:#959eaf}
footer a{text-decoration:none}
footer a:hover{text-decoration:underline;color:#fff}
@media(max-width:800px){
main{padding:0 4vw}
header{height:58px}
.brand{font-size:22px}
header .micro{font-size:9px}
.intro{padding:19px 0 10px}
#compare{grid-template-columns:1fr;gap:9px}
#copy{font-size:13px}
.bar{flex-wrap:wrap;padding:16px 0;gap:12px}
nav{justify-content:flex-start;gap:6px}
button,nav button{font-size:12px;padding:8px 11px}
figcaption{height:30px;font-size:13px}
footer{margin-top:18px;font-size:11px}
}
</style>
<main>
<header><div class="brand"><i class="flag"></i> ŽUTA <b>SMENA</b></div><span class="micro">Belgrade &nbsp;/&nbsp; Yugo 45</span></header>
<div class="intro">
<h1>Behind the wheel</h1>
<div class="settings"><div class="group" role="group" aria-label="Time of day">
<button id="night" aria-pressed="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 15a9 9 0 0 1-11-11 9 9 0 1 0 11 11z"/></svg> Night</button>
<button id="day" aria-pressed="false"><svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/></svg> Day</button>
</div></div></div>
<section id="compare" aria-label="Comparison of real game captures">
<figure tabindex="0" role="button" aria-label="Zoom both pictures" aria-pressed="false">
<figcaption><span><i class="dot"></i>Before</span><small>0.5.0</small></figcaption><div class="frame"><img id="before" alt=""></div></figure>
<figure tabindex="0" role="button" aria-label="Zoom both pictures" aria-pressed="false">
<figcaption><span><i class="dot new"></i>Updated</span><small>0.5.1</small></figcaption><div class="frame"><img id="after" alt=""></div></figure>
</section>
<div class="bar"><nav aria-label="Camera angle"></nav><button id="zoom" aria-pressed="false">Zoom in</button></div>
<p id="copy" aria-live="polite"></p>
<footer><span>Captured in Žuta Smena &nbsp; · &nbsp; <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a></span>
<a class="accent" href="${play}">Play Žuta Smena ↗</a></footer>
</main>
<script>
const data=${JSON.stringify(data)}
const el=id=>document.getElementById(id)
const compare=el('compare'),nav=document.querySelector('nav')
let scene=0,day=0,zoom=false
const pressed=(x,on)=>x.setAttribute('aria-pressed',String(on))
const together=(x,y)=>{
  compare.style.setProperty('--x',x+'%')
  compare.style.setProperty('--y',y+'%')
}
function magnify(on){
  zoom=on;compare.classList.toggle('zoom',zoom)
  el('zoom').textContent=zoom?'Zoom out':'Zoom in'
  pressed(el('zoom'),zoom)
  for(const f of document.querySelectorAll('figure'))pressed(f,zoom)
}
function draw(){
  const item=data[scene]
  ;[el('before'),el('after')].forEach((img,i)=>{
    img.src=item.images[day][i]
    img.alt=(i?'Updated':'Original')+' driver, '+item.label.toLowerCase()+', '+(day?'daylight':'night')
  })
  el('copy').textContent=item.description
  pressed(el('day'),day===1);pressed(el('night'),day===0)
  Array.from(nav.children).forEach((x,i)=>pressed(x,scene===i))
}
function select(i){
  scene=(i+data.length)%data.length
  together(...[[23,34],[47,7],[49,41],[36,74]][scene])
  magnify(false);draw()
}
data.forEach((item,i)=>{
  const b=document.createElement('button');b.textContent=item.label
  b.onclick=()=>select(i);nav.appendChild(b)
})
el('night').onclick=()=>{day=0;draw()}
el('day').onclick=()=>{day=1;draw()}
el('zoom').onclick=()=>magnify(!zoom)
for(const f of document.querySelectorAll('figure')){
  function move(e){
    const r=f.querySelector('.frame').getBoundingClientRect()
    if(e.clientY<r.top)return
    together(100*(e.clientX-r.left)/r.width,100*(e.clientY-r.top)/r.height)
  }
  f.onclick=e=>{if(!zoom)move(e);magnify(!zoom)}
  f.onpointermove=e=>{if(zoom&&e.pointerType==='mouse')move(e)}
  f.onkeydown=e=>{
    if(e.key===' '||e.key==='Enter'){e.preventDefault();magnify(!zoom)}
  }
}
document.onkeydown=e=>{
  if(e.key==='ArrowRight')select(scene+1)
  if(e.key==='ArrowLeft')select(scene-1)
  if(e.key==='Escape')magnify(false)
}
select(0)
</script></html>`
fs.writeFileSync(file, html)
console.log(file, Math.round(fs.statSync(file).size / 1024), 'KiB')
