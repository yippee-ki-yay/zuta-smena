import type {BufferGeometry,Texture} from 'three'

/** A phone or tablet: a finger is the main pointer. The same test as the touch controls in hud.css.
 * Its browser closes a page that takes about a gigabyte, so the city is kept in a smaller form there. */
export const handheld=typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches

/** How to get to Žika, for the notes that send the driver there. */
export const toShop=handheld?'Tap the shop':'J for Žika’s shop'

type Picture=HTMLImageElement|HTMLCanvasElement
/** Hold a finished picture at no more than `side` pixels, and let go of it once the GPU has a copy.
 * Only for pictures that are never drawn on again. */
export function fit<T extends Texture>(texture:T,side:number):T{
  const image=texture.image as Picture|undefined
  if(!handheld||!image)return texture
  const {width,height}=image,scale=side/Math.max(width,height)
  if(!(scale<1))return texture
  const small=document.createElement('canvas')
  small.width=Math.max(1,Math.round(width*scale));small.height=Math.max(1,Math.round(height*scale))
  const c=small.getContext('2d')!
  c.imageSmoothingQuality='high'
  c.drawImage(image,0,0,small.width,small.height)
  // Safari counts every canvas against one limit until its pixels are given up.
  if(image instanceof HTMLCanvasElement)image.width=image.height=1
  texture.image=small
  texture.needsUpdate=true
  texture.onUpdate=()=>{small.width=small.height=1;texture.onUpdate=null}
  return texture
}

/** An immutable texture needs its decoded pixels only during an upload.
 * On desktop Three can request them again after a context restore. Keep
 * the source images or encoded file and rebuild on that read, offline. */
export function uploadPixels(texture:Texture,rebuild:()=>ArrayBufferView){
  if(!handheld){
    let pixels:ArrayBufferView|undefined=texture.image.data
    texture.image={...texture.image,get data(){return pixels??=rebuild()}}
    texture.onUpdate=()=>{pixels=undefined}
    return
  }
  // Touch devices already end the session on context loss. Don't keep
  // even the source images there.
  discardAfterUpload(texture)
}
function discardAfterUpload(texture:Texture){
  texture.onUpdate=()=>{
    const image=texture.image as {data:Uint8Array|Uint16Array}
    image.data=image.data.subarray(0,0).slice()
    texture.onUpdate=null
  }
}

/** The same for the corners of a mesh that never changes, apart from the attributes named in `keep`. */
export function uploadGeometryOnce(geometry:BufferGeometry|undefined,keep:readonly string[]=[]){
  if(!handheld||!geometry)return
  const free=Object.entries(geometry.attributes).filter(([name])=>!keep.includes(name)).map(e=>e[1])
  if(geometry.index)free.push(geometry.index)
  for(const attribute of free){
    if(!('onUpload' in attribute))continue
    attribute.onUpload(function(this:{array:{slice(a:number,b:number):unknown}}){this.array=this.array.slice(0,0) as typeof this.array})
  }
}

/** Average each 2 by 2 block of a layered RGBA picture. */
export function halve(pixels:Uint8Array|Uint8ClampedArray,size:number,layers:number){
  const half=size>>1,out=new Uint8Array(half*half*layers*4),row=size*4
  for(let layer=0,to=0;layer<layers;layer++)for(let y=0;y<half;y++){
    let at=(layer*size+y*2)*row
    for(let x=0;x<half;x++,at+=4)for(let k=0;k<4;k++,at++)
      out[to++]=pixels[at]+pixels[at+4]+pixels[at+row]+pixels[at+row+4]+2>>2
  }
  return out
}
