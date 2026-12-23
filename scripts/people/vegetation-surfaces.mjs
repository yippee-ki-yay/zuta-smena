// Rebuild the non-colour surface maps from the local albedos at authoring
// time. R/G hold tangent normal X/Y and B holds linear perceptual roughness.
// Regenerate with node scripts/people/vegetation-surfaces.mjs.
import sharp from 'sharp'
import {fileURLToPath} from 'node:url'

const path=name=>fileURLToPath(new URL('../../public/textures/'+name+'.webp',import.meta.url))
const clamp=x=>Math.max(0,Math.min(1,x))
const byte=v=>Math.round(255*clamp(v))

async function surface(input,output,leaf){
  const {data,info:{width:w,height:h}}=await sharp(path(input)).resize(768).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  const pixels=Buffer.alloc(w*h*3)
  const height=new Float32Array(w*h)
  const tile=(x,y)=>(y+h)%h*w+(x+w)%w
  for(let i=0;i<w*h;i++){
    const j=i*4
    const luma=(data[j]*.27+data[j+1]*.64+data[j+2]*.09)/255
    // Dark bark fissures sit below the plane of the pale, peeling scales.
    // Use the alpha boundary to round individual leaves toward their edges.
    height[i]=leaf?(luma*.66+.20)*data[j+3]/255:Math.sqrt(luma)
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x,j=i*3
    const slope=(u,v)=>{
      const gradient=d=>height[tile(x-u*d,y-v*d)]-height[tile(x+u*d,y+v*d)]
      return (gradient(1)+.51*gradient(2)+.27*gradient(5))*(leaf?1.98:3.56)
    }
    // Image coordinates are downwards, while texture V increases upwards.
    const u=slope(1,0),v=slope(0,-1),scale=.5/Math.sqrt(1+u*u+v*v)
    const ridges=clamp(Math.abs(u)+Math.abs(v))
    const rough=leaf?.76-.34*height[i]+.098*ridges:.94-.28*height[i]+.113*ridges
    pixels[j]=byte(.5+u*scale)
    pixels[j+1]=byte(.5+v*scale)
    pixels[j+2]=byte(rough)
  }
  const result=await sharp(pixels,{raw:{width:w,height:h,channels:3}})
    .webp({quality:91,effort:6,smartSubsample:true}).toFile(path(output))
  console.log(output,result.width,result.height,result.size)
}

await surface('bark_platanus_diff','bark_surface',false)
await surface('leaves','leaf_surface',true)
