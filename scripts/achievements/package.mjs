// Run after the full Blender render. Keep preview art out of the game bundle.
import sharp from 'sharp'
import {readFile,writeFile,mkdir,copyFile,stat} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {zipSync} from 'fflate'
const dir=fileURLToPath(new URL('../../docs/achievements/',import.meta.url))
const src=fileURLToPath(new URL('../../artifacts/achievements/',import.meta.url))
const goals=JSON.parse(await readFile(new URL('goals.json',import.meta.url),'utf8'))
await mkdir(dir+'icons',{recursive:true})
const width=1400,height=1030
let shapes=''
const layers=[],small=[]
const paths=[]
let notes='# Žuta Smena · Achievement icons\n\n![All 15 collectibles](preview.png)\n\nProposed goals for regular shifts. Test drives are excluded. Career earnings include fares and tips only.\n\n| # | Achievement | Unlock |\n|---|---|---|\n'
for(const [index,[key,name,description]] of goals.entries()){
  const rel='icons/'+key+'.png', file=dir+rel
  const input=src+key+'.png'
  const {width:w,height:h,hasAlpha}=await sharp(input).metadata()
  if(w!==512||h!==512||!hasAlpha||(await stat(input)).size>1e6)throw Error(key+' invalid render')
  const alpha=await sharp(input).extractChannel('alpha').raw().toBuffer()
  let margin=512
  for(let i=0;i<alpha.length;i++)if(alpha[i]>16){
    const x=i%512,y=i>>9
    margin=Math.min(margin,x,y,511-x,511-y)
  }
  if(margin<4 || margin>65)throw Error(key+' invalid margin '+margin)
  console.log(key,margin+'px margin')
  await copyFile(input,file)
  paths.push(rel)
  const x=172+index%5*264,y=153+Math.floor(index/5)*286
  layers.push({input:await sharp(file).resize(208).png().toBuffer(),left:x-104,top:y})
  const mini=await sharp(file).resize(46).png().toBuffer()
  for(const dy of [0,64])small.push({input:mini,left:index*62+8,top:9+dy})
  shapes+='<text text-anchor="middle" x="'+x+'" y="'+(y+241)+'" fill="#F7F7EE" font-size="23" font-weight="bold">'+name+'</text>'
  notes+='| '+(index+1)+' | ['+name+']('+rel+') | '+description+' |\n'
}
notes+='\nEach icon is a transparent 512 × 512 PNG. The Blender file uses one collection and one camera position per frame in the order above. Move the playhead to frames 1–15 to inspect each model.\n\nThe icons were modeled in Blender for [Žuta Smena by yippee-ki-yay](https://github.com/yippee-ki-yay/zuta-smena), adapting the taxi and cabin details as miniature collectibles. Art licensed under [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/).\n'
await writeFile(dir+'README.md',notes)
const checks=Array.from({length:8},(_,i)=>'<rect x="'+(i%4*12)+'" y="'+(Math.floor(i/4)*24+(i%2)*12)+'" width="12" height="12"/>').join('')
const template=Buffer.from(`<svg width="1400" height="1030" xmlns="http://www.w3.org/2000/svg" font-family="Arial, sans-serif">
<defs><linearGradient id="bg" x2="0" y2="1"><stop stop-color="#1C2B40"/><stop offset="1" stop-color="#0B121D"/></linearGradient></defs>
<rect width="1400" height="1030" fill="url(#bg)"/>
<g transform="translate(73 41) skewX(-12)" fill="#FFBF24">${checks}</g>
<text x="139" y="81" fill="#FFBF24" font-size="51" font-weight="900" font-style="italic">ŽUTA SMENA</text>
<text x="1331" y="76" text-anchor="end" font-size="22" font-weight="bold" letter-spacing="3" fill="#C4CFDE">ACHIEVEMENTS   /   01–15</text>
<path d="M64 118H1336M64 435H1336M64 721H1336" stroke="#364459" stroke-width="1"/>
${shapes}</svg>`)
await sharp(template).composite(layers).png().toFile(dir+'preview.png')
await sharp({create:{width:930,height:128,channels:3,background:'#151f2b'}}).composite([{input:await sharp({create:{width:930,height:64,channels:3,background:'#fcf8ed'}}).png().toBuffer(),top:64,left:0},...small]).png().toFile(src+'profile.png')
const zip={}
for(const rel of [...paths,'preview.png','README.md'])zip[rel]=await readFile(dir+rel)
zip['goals.json']=await readFile(new URL('goals.json',import.meta.url))
await writeFile(src+'Zuta-Smena-icons.zip',zipSync(zip,{level:1}))
