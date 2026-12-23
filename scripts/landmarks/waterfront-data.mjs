// Export local shop-display quads, street furniture and tree positions
// from the exact same transforms used to bake the architectural meshes.
import {readFileSync,writeFileSync} from 'node:fs'
import {MeshBook} from './kit.mjs'
const target=new URL('../../src/landmarks/waterfront.sites.ts',import.meta.url)
const src=readFileSync(target,'utf8')
const displays={},boxes=[],trees=[]
const round=(arr)=>arr.map(row=>row.map(n=>{
  if(!Number.isFinite(n))throw new Error('Invalid site coordinate')
  return +n.toFixed(4)
}))
for(const [,id] of src.matchAll(/site\('(waterfront-[a-z]+)'/g)){
  const {default:build}=await import('./'+id+'.mjs')
  const m=new MeshBook(true)
  const windows=[]
  m.layout={boxes,trees,windows}
  build(m)
  if(windows.length)displays[id]=round(windows)
  console.log(id,windows.length,'display windows')
}
const rows=(values,pad='  ')=>values.map(row=>pad+'['+row.join(',')+'],').join('\n')
const out=[
  'export const waterfrontTrees:number[][]=[',rows(round(trees)),']',
  'export const waterfrontBoxes:number[][]=[',rows(round(boxes)),']',
  'const displays:Record<string,number[][]>={',
  ...Object.entries(displays).map(([id,items])=>"  '"+id+"':[\n"+rows(items,'    ')+'\n  ],'),
  '}'
].join('\n')
const next=src.replace(/(\/\/ BEGIN SURVEY)[\s\S]+?(\/\/ END SURVEY)/,'$1\n'+out+'\n$2')
if(next!==src)writeFileSync(target,next)
console.log(trees.length,'trees',boxes.length,'collision boxes')

