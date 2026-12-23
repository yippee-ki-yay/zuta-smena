// Build a self-contained guide with actual game captures and the same
// survey coordinates, crop, and road graph as the VOZI map. No runtime API.
// From the project root, run node --import tsx scripts/taxi/tour.mjs
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import sharp from 'sharp'
import {loadRoads} from '../roads.mjs'
import {landmarks} from '../../src/landmarks.ts'
import {boundary,extent,inside} from '../../src/area.ts'
import {stops} from '../../src/taxi/stops.ts'

const root='artifacts/zone/'
const info=[
 ['slavija','Slavija','Trg Slavija','slavija-ring','Watch the fountain change colour as the trolley wires cross overhead. Traffic circles the six rings of jets.'],
 ['vracar-tesla','Vračar','Muzej Nikole Tesle','tesla','Look for the twin staircases on Krunska. They curve up to the arched entrance of Genčićeva kuća at number 51.'],
 ['kalenic','Vračar','Kalenić pijaca','kalenic','Drive past the market gates on Maksima Gorkog. Behind the row of small shops, the paths open into a grid of counters and flower stalls.'],
 ['marakana','Autokomanda','Stadion Rajko Mitić','marakana-aerial','From the street you see the ticket gates and the west stand. This view from above shows how the running track fits inside the roof.'],
 ['vozdovac-srbija','Voždovac','Hotel Srbija','hotel','The red carpet and two stone planters mark the entrance at Ustanička 127c, near the southeast edge of the taxi zone.'],
 ['istok-kula','Karaburma','Toblerone','kula','At the Bogoslovija junction, look above the passing trams for the tower’s rows of pointed balconies.'],
 ['istok-pionir','Palilula','Hala Pionir','pionir','The broad entrance steps and Cyrillic sign face the approach to the basketball hall. The ice hall sits just to the west.'],
 ['dorcol-gale','Dorćol','25. maj','gale','Follow Tadeuša Košćuška down to the Danube. The sports centre stretches along the river beside the outdoor pools.'],
 ['novi-siv','Novi Beograd','Palata Srbije','palata-steps','Approach from the fountain side for a view across the long pool. The projecting entrance sits between two low wings.'],
 ['genex','Novi Beograd','Geneks kula','genex-west','Look up from the motorway at the bridge between the two towers and the round restaurant above it.'],
 ['blok-piramida','Novi Beograd · Blok 44','TC Piramida','piramida-stair','The illuminated Piramida sign sits over a glassed-in spiral staircase between two lines of shops on the Gandijeva side.'],
 ['novi-sava','Novi Beograd','Sava Centar','sava','The sloping glazed roof of the congress centre runs along the approach from Milentija Popovića.'],
 ['banovo-ada','Banovo brdo','Ada Mall','ada','On Radnička the road curves past the mall’s green wall, overhanging terraces and footbridge.'],
 ['banovo-beteks','Banovo brdo','Beteks','beteks','Climb Požeška and look for the bright script on the dark red corner building. The shop windows wrap around the crossing.'],
 ['banovo-roda','Banovo brdo','Roda Cineplex','roda','Further up Požeška, turn towards the cinema and Galerija ’73. This is one of the southernmost taxi stops in the game.'],
 ['parliament','City centre','Narodna skupština','assembly','Mila’s first trip ends here. The wipers follow the rain automatically, and the road stays slippery after the shower ends.']
]
const area=Math.abs(boundary.reduce((a,{x,z},i)=>{
 const b=boundary[(i+1)%boundary.length]
 return a+x*b.z-z*b.x
},0)/2e6).toFixed(1)
const west=extent.west-370,north=extent.north-370,w=extent.east-west+370,h=extent.south-north+370
const data=(mime,b)=>'data:'+mime+';base64,'+b.toString('base64')
const points=await Promise.all(info.map(async([id,where,title,file,caption])=>{
 const {x,z}=landmarks.find(site=>site.id===id)
 assert(inside(x,z),title)
 const image=await sharp(root+'streets/'+file+'-night.jpg').resize({width:1440,withoutEnlargement:true}).webp({quality:88}).toBuffer()
 return {id,title,where,caption,x:100*(x-west)/w,y:100*(z-north)/h,url:data('image/webp',image)}
}))
const r=loadRoads()
const line=coords=>'M'+coords.map(({x,z})=>Math.round(x)+' '+Math.round(z)).join('L')
const border=line(boundary)+'Z'
const polygons=(ps,color)=>ps.map(rings=>'<path fill="'+color+'" fill-rule="evenodd" d="'+rings.map(a=>'M'+a.map(Math.round).join(' ')+'Z').join('')+'"/>').join('')
const roads=(lo,hi,color,thickness)=>'<path d="'+r.roads.filter(road=>road.idx>=lo&&road.idx<=hi).map(road=>line(road.points)).join('')+'" fill="none" stroke-linejoin="round" stroke="'+color+'" stroke-width="'+thickness+'"/>'

const labels=[
 ['NOVI BEOGRAD',-4490,6],['DORĆOL',285,-1710],['CENTAR',-90,-750],
 ['KARABURMA',3112,-1006],['VRAČAR',1345,259],
 ['BANOVO BRDO',-3320,4452],['VOŽDOVAC',1470,3182],['Ada Ciganlija',-5200,2350,-13],
 ['S A V A',-4350,1565,-5],['D U N A V',1495,-2240,15]
]
const land='<rect width="100%" height="100%" x="'+west+'" y="'+north+'" fill="#182934"/>'+polygons(r.green,'#21443c')+polygons(r.water,'#125477')
const outlines=roads(0,0,'#34434c',8)+roads(1,3,'#485861',13)+roads(4,5,'#657381',17)+roads(6,7,'#8c98a0',21)+roads(8,11,'#b3bbbd',31)
const kerbs=stops.map(s=>'<circle cx="'+s.x+'" cy="'+s.z+'" r="31" stroke="#0c1b23" stroke-width="11" fill="#fcfff6" fill-opacity=".9"/>').join('')
const labelsSVG=labels.map(([name,x,y,a=0],i)=>'<text transform="translate('+x+' '+y+') rotate('+a+')" font-size="'+(i>=7?143:176)+'" font-family="Arial,sans-serif" text-anchor="middle" stroke="#121c25" stroke-linejoin="round" stroke-width="52" paint-order="stroke" font-weight="bold" fill="'+(i>=7?'#93cae6':'#ebedf0')+'">'+name+'</text>').join('')
const map='<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="'+Math.round(h/w*2048)+'" viewBox="'+[west,north,w,h].join(' ')+'"><defs><clipPath id="clip"><path d="'+border+'"/></clipPath></defs><g clip-path="url(#clip)">'+land+outlines+kerbs+labelsSVG+'</g><path d="'+border+'" fill="none" stroke="#f5c45a" stroke-dasharray="80 55" stroke-width="18" stroke-opacity=".79"/></svg>'
const bitmap=await sharp(Buffer.from(map)).webp({quality:94,alphaQuality:100}).toBuffer()
const file=readFileSync('scripts/taxi/tour.html','utf8').replace('::MAP::',data('image/webp',bitmap)).replace('::LOGO::',data('image/svg+xml',readFileSync('public/mark.svg'))).replace('::AREA::',area).replace('::CURBS::',stops.length).replace('::SITES::',landmarks.length).replace('::SLIDES::',()=>JSON.stringify(points))
writeFileSync('artifacts/Belgrade-tour.html',file)
console.log('Tour with',points.length,'views on',area,'km²,',(file.length/1e6).toFixed(2),'MB')

