// Local vertices from the same generators as the baked façade frames.
// This small table lets the game reuse its shop and restaurant materials.
import {readFileSync,writeFileSync} from 'node:fs'
import {MeshBook} from './kit.mjs'
const output=new URL('../../src/landmarks/slavija-sw.sites.ts',import.meta.url)
const code=readFileSync(output,'utf8')
const lines=[]
for(const [,id] of code.matchAll(/site\('(slavija-sw-[a-z]+)'/g)){
  const m=new MeshBook(true)
  m.overlays=[]
  const {default:build}=await import('./'+id+'.mjs')
  build(m)
  if(m.overlays.length===0)continue
  lines.push("  '"+id+"':[")
  for(const data of m.overlays){
    if(data.some(x=>!Number.isFinite(x)))throw Error('Bad overlay on '+id)
    lines.push('    ['+data.map(x=>+x.toFixed(4)).join(',')+'],')
  }
  lines.push('  ],')
  console.log(id,m.overlays.length,'glazing panels')
}
const src=code.replace(/(  \/\/ BEGIN BAKED OVERLAYS)[\s\S]*?(  \/\/ END BAKED OVERLAYS)/,'$1\n'+lines.join('\n')+'\n$2')
if(src!==code)writeFileSync(output,src)

