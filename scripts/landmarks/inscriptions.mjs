// True vector sign faces, including Serbian characters and the holes in
// closed letters. The geometry is local to the facade and inherits its LOD.
import signs from './inscriptions.json' with {type:'json'}
import {readFileSync} from 'node:fs'
import {FontLoader} from 'three/addons/loaders/FontLoader.js'
import earcut from 'earcut'
import {tint} from './kit.mjs'
const cache=new Map()
let antique
function glyph(style,char){
  const key=style+char
  if(cache.has(key))return cache.get(key)
  let label=signs[style]?.[char]
  if(style==='serif'){
    antique??=new FontLoader().parse(JSON.parse(readFileSync(new URL('../../node_modules/three/examples/fonts/gentilis_bold.typeface.json',import.meta.url))))
    const g=antique.data.glyphs[char]
    if(g){
      // Gentilis capitals are 855 font units high.
      const unit=1000/855
      const s=antique.generateShapes(char,antique.data.resolution*unit)
      const simplify=p=>p.getPoints(2).map(v=>[v.x,v.y])
      label=[g.ha*unit,s.map(p=>[simplify(p),...p.holes.map(simplify)])]
    }
  }
  label??=signs.bold[char]
  if(!label)throw new Error('Add the missing glyph '+JSON.stringify(char)+' in inscriptions.py')
  const [advance,polys]=label
  const shapes=polys.map(rings=>{
    const points=[],holes=[]
    for(const ring of rings){
      if(points.length)holes.push(points.length)
      for(const p of ring)points.push(p)
    }
    return {points,tri:earcut(points.flat(),holes),rings}
  })
  const out={advance,shapes}
  cache.set(key,out)
  return out
}
// Position is the centre of the projected cap-height line. Width acts
// as an upper limit while tracking and signwriter's slant are adjustable.
export function ink(m,word,x,y,z,width,height,color=0xfff7ea,opts={}){
  if(!m.near&&!opts.far)return
  const {font='bold',space=.047,slant=0,depth=0,lit=true}=opts
  const glyphs=Array.from(word.normalize('NFC'),ch=>glyph(font,ch))
  const span=glyphs.reduce((n,g)=>n+g.advance+1000*space,0)-1000*space
  const sy=height/1000,sx=opts.stretch?width/span:Math.min(width/span,sy)
  if(!Number.isFinite(sx+sy+span)||sx<=0||sy<=0)throw Error('Invalid dimensions for '+word)
  let left=x-span*sx*.5
  const side=tint(color,.52)
  for(const g of glyphs){
    for(const {points,tri,rings} of g.shapes){
      const convert=([u,v],d=0)=>[left+sx*(u+slant*(v-500)),y+sy*(v-500),z-d]
      const pts=points.map(p=>convert(p))
      const face=()=>{
        for(let i=0;i<tri.length;i+=3)m.tri(color,pts[tri[i]],pts[tri[i+1]],pts[tri[i+2]])
      }
      if(lit)m.lit(face);else face()
      if(depth&&m.near)for(const loop of rings){
        for(let j=0;j<loop.length;j++){
          const a=loop[j],b=loop[(j+1)%loop.length]
          m.face(side,convert(b),convert(a),convert(a,depth),convert(b,depth))
        }
      }
    }
    left+=(g.advance+space*1000)*sx
  }
}
