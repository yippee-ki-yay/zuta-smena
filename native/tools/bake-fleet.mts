// Writes the city's vehicles for the native app: models, their picture sheet
// and the finish of paint, rubber, glass and rain drops.
//   node --import tsx native/tools/bake-fleet.mts
import './browser.mts'
import {root} from './browser.mts'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {join} from 'node:path'
import {GlobalFonts} from '@napi-rs/canvas'

// The module loader asks the pretended worker for the usual classes.
Object.setPrototypeOf((globalThis as any).self,globalThis)
const {decodeFleet}=await import('../../src/fleet-pack.ts')
const {Fleet}=await import('../../src/fleet.ts')
const out=join(root,'native/baked/fleet'),pub=join(root,'public')
mkdirSync(out,{recursive:true})

const linear=Float32Array.from({length:256},(_,i)=>{const n=i/255;return n<=.04045?n/12.92:((n+.055)/1.055)**2.4})
const encode=(v:number)=>Math.round(255*(v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055))
/** Halve a picture. Colours are averaged as light and by how solid they are, so badges keep clean edges. */
function half(p:Uint8Array,w:number,h:number,srgb:boolean){
  const W=Math.max(1,w>>1),H=Math.max(1,h>>1),q=new Uint8Array(W*H*4)
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const four=[[0,0],[1,0],[0,1],[1,1]].map(([i,j])=>(Math.min(h-1,y*2+j)*w+Math.min(w-1,x*2+i))*4)
    const solid=four.reduce((n,o)=>n+p[o+3],0),to=(y*W+x)*4
    for(let k=0;k<3;k++){
      let sum=0
      for(const o of four){const share=srgb&&solid?p[o+3]/solid:.25;sum+=share*(srgb?linear[p[o+k]]:p[o+k])}
      q[to+k]=srgb?encode(sum):Math.round(sum)
    }
    q[to+3]=Math.round(solid/4)
  }
  return q
}
/** magic, width, height, layers, mips, srgb, then each layer with its mips, as in bake-art.mts. */
function array(name:string,layers:Uint8Array[],w0:number,h0:number,srgb:boolean){
  const mips=Math.floor(Math.log2(Math.max(w0,h0)))+1
  const parts:Uint8Array[]=[new Uint8Array(new Uint32Array([0x3154535a,w0,h0,layers.length,mips,+srgb]).buffer)]
  for(const first of layers){
    let p=first,w=w0,h=h0
    for(let m=0;m<mips;m++){parts.push(p);if(m<mips-1){p=half(p,w,h,srgb);w=Math.max(1,w>>1);h=Math.max(1,h>>1)}}
  }
  writeFileSync(join(out,name+'.zst1'),Buffer.concat(parts))
  console.log(name,w0+'x'+h0,layers.length,'layers',mips,'sizes')
}

// The game packs its models byte plane by byte plane. Undone, they are chunks
// of two counts, 18 bytes a corner and 16 bit indices: see readModels in src/fleet.ts.
const models=decodeFleet(new Uint8Array(gunzipSync(readFileSync(join(pub,'fleet/vehicles.bin.gz')))))
writeFileSync(join(out,'models.bin'),models)
console.log('models',models.length,'bytes')

// The canvas's own typewriter face lacks the Љ of ПАВИЉОНИ.
GlobalFonts.registerFromPath('/System/Library/Fonts/Menlo.ttc','monospace')
// The game's own code draws number plates, displays, lamps and cabins.
const sheet=(new Fleet([]) as any).labels.image
const pixels=sheet.getContext('2d').getImageData(0,0,sheet.width,sheet.height).data
array('atlas',[new Uint8Array(pixels.buffer,pixels.byteOffset,pixels.length)],sheet.width,sheet.height,true)
if(process.argv.includes('--look'))writeFileSync(process.argv.at(-1)!,sheet.toBuffer('image/png'))

// Slope in RG, roughness in B, hollows in A. Eight finishes, see src/driver/surface.ts.
const finish=new Uint8Array(gunzipSync(readFileSync(join(pub,'yugo/surfaces.bin.gz')))),n=128*128*4
array('finish',Array.from({length:8},(_,i)=>finish.slice(i*n,(i+1)*n)),128,128,false)
process.exit(0)
