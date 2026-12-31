// Publish only the browser distribution. The dev server, raw source,
// uncompressed map inputs, tests, logs and other projects stay local.
import {build} from 'vite'
import {pack} from './pack.mjs'
import {readFileSync,writeFileSync,readdirSync,statSync,existsSync,appendFileSync} from 'node:fs'
import {join} from 'node:path'
import {strict as assert} from 'node:assert'

const dir='artifacts/patch',out=join(dir,'game'),recipe=join(dir,'patch.json')
const previous=existsSync(recipe)?JSON.parse(readFileSync(recipe,'utf8')):{}
const project=process.env.PCH_PROJECT||'yippee/zuta-smena'
const version=process.env.PCH_VERSION||previous.version||'0.1.0'
assert.match(project,/^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/)
await build({mode:'patch',base:'./',build:{outDir:out,emptyOutDir:true}})
pack(out)
const info=join(out,'map/README.txt')
const {grid}=JSON.parse(readFileSync(join(out,'map/coverage.json'),'utf8'))
const samples=(grid.columns*grid.rows).toLocaleString('en-US')
const lines=readFileSync(info,'utf8').split('Optional internet radio')[0].trimEnd()
writeFileSync(info,lines.replace('terrain.bin is a gzip-compressed grid of unsigned 16-bit little-endian samples',
  'terrain.bin is a gzip-compressed BGD1 delta stream. The original grid holds unsigned 16-bit samples')+
  '\n\nTo recover the elevations, gunzip terrain.bin. Skip the four ASCII bytes BGD1.\n'+
  'The next ' + samples + ' bytes are the low bytes of the changes in row-major order.\n'+
  'The final ' + samples + ' bytes are their high bytes. Combine each pair and sum\n'+
  'from an initial zero, keeping the lowest 16 bits after each addition.\n')
const notice=join(out,'licenses.txt')
const notes=readFileSync(notice,'utf8')
if(!notes.includes('TERMS AND CONDITIONS FOR USE, REPRODUCTION, AND DISTRIBUTION')){
  appendFileSync(notice,'\n\nRapier 3D, Dimforge contributors. Apache License 2.0\nhttps://github.com/dimforge/rapier.js\n\n'+readFileSync('node_modules/typescript/LICENSE.txt','utf8'))
}
for(const pkg of ['@fontsource/barlow-condensed','@fontsource-variable/manrope','earcut','fflate','three']){
  const lic=readFileSync('node_modules/'+pkg+'/LICENSE','utf8').trim()
  if(!notes.includes(lic))appendFileSync(notice,'\n\n'+pkg+'\n'+lic+'\n')
}
const files=readdirSync(out,{recursive:true}).filter(name=>statSync(join(out,name)).isFile())
const bytes=files.reduce((n,f)=>n+statSync(join(out,f)).size,0)
assert(bytes<2e9)
for(const file of files){
  assert(!/(^|\/)\.|\.map$|\.pem$|\.key$|\.tsx?$/i.test(file),'Unexpected file '+file)
  if(/\.(js|css|html)$/.test(file)){
    const code=readFileSync(join(out,file),'utf8')
    assert(!/(stream\.playradio\.rs|rtsradio-live|playlist\.m3u8|localhost:|127\.0\.0\.1:|\/Users\/)/i.test(code),'Unexpected host in '+file)
  }
}
for(const item of ['index.html','map/roads.bg','map/levels.bg','landmarks/solids.bg','yugo/yugo45.glb.gz','fleet/vehicles.bin.gz',
  ...['octavia','cactus','p408','rav4','giulia','a6','eclass'].map(car=>'cars/'+car+'.glb.gz'),'textures/zuta-smena.webp',
  'textures/zuta-fare.webp','textures/zuta-bridge.webp',
  'textures/city-surfaces.webp','textures/asphalt_surface.webp','textures/novi-leaves.webp',
  ...['novi1','novi2','novi3','novi-surfaces','quarter1','quarter2','quarter3','quarter4','quarter-surfaces'].map(s=>'textures/'+s+'.webp'),
  ...['narodna','turbo','rap'].flatMap(s=>['hello-1','hello-2',...Array.from({length:13},(_,i)=>'talk-'+(i+1)),...Array.from({length:6},(_,i)=>'show-'+(i+1))].map(c=>'audio/radio/dj/'+s+'/'+c+'.mp3')),
  'yugo/surfaces.bin.gz','yugo/trim.webp','yugo/hands.yg','yugo/forearms.webp','yugo/driver.webp','audio/tape-1.mp3','audio/tape-2.mp3','audio/tape-3.mp3',
  'audio/narodna/gagarinovo-kolo.mp3','audio/narodna/do-zore-na-savi.mp3','audio/narodna/zuti-taksi.mp3',
  'audio/radio/folk/drumovi.mp3','audio/radio/folk/kum.mp3','audio/radio/folk/svadba.mp3','audio/radio/folk/limuzina.mp3','audio/radio/folk/povratak.mp3','audio/radio/folk/zlatni-zub.mp3','audio/radio/folk/harmonikas.mp3','audio/radio/folk/zika.mp3','audio/radio/folk/becarac.mp3','audio/radio/folk/pismo.mp3','audio/radio/folk/tura.mp3',
  'audio/radio/turbo/dzip.mp3','audio/radio/turbo/nedostupan.mp3','audio/radio/turbo/kraljica.mp3','audio/radio/turbo/lazno-ime.mp3','audio/radio/turbo/razglednica.mp3','audio/radio/turbo/tetovaza.mp3','audio/radio/turbo/crveno.mp3','audio/radio/turbo/prati.mp3','audio/radio/turbo/uplata.mp3','audio/radio/turbo/odbijena.mp3','audio/radio/turbo/spisak.mp3',
  'audio/radio/rap/blokovi.mp3','audio/radio/rap/poternica.mp3','audio/radio/rap/cist-posao.mp3','audio/radio/rap/nocna-voznja.mp3','audio/radio/rap/dva-brata.mp3','audio/radio/rap/baka.mp3','audio/radio/rap/propisi.mp3','audio/radio/rap/jugo.mp3','audio/radio/rap/savet.mp3','audio/radio/rap/dostava.mp3','audio/radio/rap/svedok.mp3',
  'licenses.txt'])assert(files.includes(item))
const credits=[
  {files:'map/b/**',license:'ODbL-1.0',author:'OpenStreetMap contributors',source:'https://www.openstreetmap.org/copyright'},
  {files:'map/s/**',license:'ODbL-1.0',author:'OpenStreetMap contributors',source:'https://www.openstreetmap.org/copyright'},
  {files:'trams/*.bg',license:'ODbL-1.0',author:'OpenStreetMap contributors',source:'https://www.openstreetmap.org/copyright'},
  {files:'map/*.bg',license:'ODbL-1.0',author:'OpenStreetMap contributors',source:'https://www.openstreetmap.org/copyright'},
  {files:'textures/*.hdr.gz',license:'CC0-1.0',author:'Poly Haven',source:'https://polyhaven.com/license'},
  {files:'assets/*.woff2',license:'OFL-1.1',author:'The Barlow and Manrope project authors'}
]
writeFileSync(recipe,JSON.stringify({project,version,channel:'public',files:'game',
  recipe:{mode:'browser',players:{min:1,max:1},credits}},null,2)+'\n')
console.log('Patch release',project+'@'+version,files.length,'browser files,',bytes,'bytes, public')
