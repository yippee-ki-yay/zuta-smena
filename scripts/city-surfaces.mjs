// Rebuild with node scripts/city-surfaces.mjs --fetch, then omit --fetch to work offline.
// The PNGs in .cache are source data only. No remote requests are made by the game.
// RGB represents linear tangent normal XY and perceptual roughness. Each sheet is
// flipped to WebGL UV order here so the browser can upload all layers in one go.
import {mkdirSync,existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import sharp from 'sharp'

const texture='public/textures',cache='.cache/pbr-city/maps'
const panels=['hist','apartments','offices','shops','services','retail','food','entries']
// Matching CC0 materials at https://polyhaven.com/a/<name> (https://polyhaven.com/license).
const scans=['concrete_wall_004','clay_roof_tiles_02','clean_asphalt','asphalt_04','concrete_pavement_02','leafy_grass']
const size=512,total=size*size,layers=panels.length+scans.length+2
const bytes=Buffer.alloc(layers*total*3)
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
const smooth=(x,a,b)=>{const u=clamp((x-a)/(b-a)); return u*u*(3-2*u)}
const mix=(a,b,k)=>a+(b-a)*k
const pixel=(layer,x,y,nx,ny,rough)=>{
  const i=((layer*size+size-y-1)*size+x)*3
  bytes[i]=Math.round(clamp(128+127*nx,1,255))
  bytes[i+1]=Math.round(clamp(128+127*ny,1,255))
  bytes[i+2]=Math.round(255*clamp(rough))
}
const raw=filename=>sharp(filename).resize(size,size).removeAlpha().toColourspace('srgb').raw().toBuffer()

// Façade atlases use a glazing mask estimated from cool or dark recessed
// windows. Shop sheets contain an interior behind flat display glass, so
// objects in the window do not produce ridges on the outer surface.
for(const [layer,name] of panels.entries()){
  const image=await raw(texture+'/'+name+'.webp')
  const luma=new Float32Array(total),glass=new Float32Array(total),height=new Float32Array(total)
  const shop=layer>=3&&layer<=6,door=layer===7
  const cols=door?4:2,rows=shop?4:2
  for(let i=0;i<total;i++)luma[i]=(.25*image[3*i]+.64*image[3*i+1]+.11*image[3*i+2])/255
  for(let i=0;i<total;i++){
    const x=i%size,y=Math.floor(i/size),u=(x+.5)*cols/size,v=(y+.5)*rows/size
    const cell=Math.floor(u)+Math.floor(v)*cols
    const edge=Math.min(u%1,1-u%1,v%1,1-v%1)
    const d=luma[i]
    const blue=(image[3*i+2]-image[3*i])/255
    const window=(1-smooth(d,.27,.51))*(1-.55*smooth(-blue,.05,.2))
    if(shop){
      glass[i]=smooth(edge,.014,.061)*(layer===3?smooth(v%1,.22,.3):1)
    }else if(door){
      glass[i]=[4,5,6,7].includes(cell)?(cell===7?.95:.77)*smooth(edge,.04,.116)*smooth(1-v%1,.17,.36):0
    }else{
      glass[i]=layer===2&&cell===0?.95:Math.max(window,.9*smooth(blue,.015,.125)*(1-smooth(d,.49,.73)))
    }
    const relief=shop?.22:door?.79:1
    height[i]=relief*(d-.53)*mix(1,.08,glass[i])-.28*glass[i]
  }
  const w=size/cols,h=size/rows
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=x+y*size,g=glass[i]
    const left=x%w?i-1:i,right=(x+1)%w?i+1:i
    const down=(y+1)%h?i+size:i,up=y%h?i-size:i
    const strength=mix(.58,.085,g)
    const dx=(height[left]-height[right])*strength
    const dy=(height[down]-height[up])*strength
    const len=Math.hypot(1,dx,dy)
    const rough=mix((door?.56:shop?.48:.78)+(.5-luma[i])*.14,.145+.081*luma[i],g)
    pixel(layer,x,y,dx/len,dy/len,rough)
  }
}

mkdirSync(cache,{recursive:true})
for(const [index,name] of scans.entries()){
  const read=async channel=>{
    const sheet=name+'_'+channel+'_1k.png',file=cache+'/'+sheet
    if(!existsSync(file)&&process.argv.includes('--fetch')){
      const url='https://dl.polyhaven.org/file/ph-assets/Textures/png/1k/'+name+'/'+sheet
      execFileSync('curl',['--fail','--location','--silent','--show-error','--retry','2','--output',file,url])
    }
    assert.ok(existsSync(file),'Missing '+sheet+' in '+cache+'. Pass --fetch to cache the Poly Haven source maps.')
    const data=await raw(file)
    assert.equal(data.length,total*3)
    return data
  }
  const normal=await read('nor_gl'),rough=await read('rough')
  for(let j=0;j<total;j++){
    const [a,b]=[normal[3*j],normal[3*j+1]]
    pixel(index+8,j%size,Math.floor(j/size),(a-128)/127,(b-128)/127,rough[3*j]/255)
  }
}

// A fine longitudinal grain on steel plus two scales of capillary waves.
// Integer wave vectors keep both edges of the water texture periodic.
const tau=Math.PI*2
const noise=(i,j)=>{
  const t=Math.imul(i+7,0x50f52f2b)^Math.imul(j+43,0x4cdac135)
  const v=Math.imul(t^(t>>>16),0x718d3aa9)
  return ((v^(v>>>15))>>>0)/4294967296-.5
}
const waves=Array.from({length:32},(_,k)=>{
  const f=3+Math.floor(Math.pow(44,k/32))
  const x=Math.round(f*noise(k,14)*2),y=Math.round(f*noise(k,16)*2)
  return [x,y,tau*noise(k,12),.024/Math.max(1,Math.hypot(x,y))]
})
for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const trace=noise(1,y)*.62+noise(x>>6,y)*.25+noise(x,y)*.13
  pixel(14,x,y,.036*noise(x,y),trace*.24,.44+trace*.305)
  let dx=0,dy=0
  for(const [kx,ky,phase,amp] of waves){
    const q=amp*Math.cos(tau*(kx*x+ky*y)/size+phase)
    dx+=kx*q;dy+=ky*q
  }
  const d=Math.hypot(dx,dy)
  pixel(15,x,y,dx,dy,.098+d*.55)
}
const out=texture+'/city-surfaces.webp'
const info=await sharp(bytes,{raw:{width:size,height:layers*size,channels:3}})
  .webp({quality:94,effort:6,smartSubsample:true}).toFile(out)
const decoded=await sharp(out).raw().toBuffer()
assert.equal(decoded.length,bytes.length)
for(let layer=0;layer<layers;layer++){
  let x=0,y=0,rough=0,err=0
  for(let n=0;n<total;n++){
    const j=(layer*total+n)*3
    // Preserve genuine slopes such as the pitch of overlapping roof tiles.
    x+=decoded[j]-bytes[j]
    y+=decoded[j+1]-bytes[j+1]
    rough+=decoded[j+2]
    err+=Math.abs(decoded[j+2]-bytes[j+2])
  }
  assert.ok(Math.abs(x/total)<1.5&&Math.abs(y/total)<1.5,'Normal drift from packing '+layer)
  assert.ok(err/total<13,'Excessive roughness error '+layer)
  console.log(layer,[...panels,...scans,'metal','ripples'][layer],(rough/(255*total)).toFixed(3),'roughness, mean error',(err/(255*total)).toFixed(3))
}
console.log(layers,'layers,',info.size,'bytes')

// Sparse tar repairs and branching hairline cracks. Wrap every brush around
// a 26 m tile, then derive the edge gradients in tangent space. The coarse
// aggregate stays on the original asphalt scans at both spatial frequencies.
const side=1024,repairs=new Uint8Array(side*side)
const index=(x,y)=>(x&(side-1))+(y&(side-1))*side
let seed=30653
const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
function mark(x,y,radius,value){
  for(let j=Math.floor(y-radius);j<=y+radius;j++)for(let i=Math.floor(x-radius);i<=x+radius;i++){
    const d=Math.hypot(i-x,j-y)
    const k=index(i,j),opacity=smooth(d,radius,radius*.31)
    repairs[k]=Math.max(repairs[k],Math.round(value*opacity))
  }
}
function fault(x,y,a,steps,width){
  const initial=a
  for(let i=0;i<steps;i++){
    a+=.21*(initial-a)+.84*(rand()-.5)
    const w=width*(.58+.67*rand())*Math.min(1,(steps-i)/12)
    if(i>10&&steps>74&&rand()<.016)fault(x,y,a+(rand()<.5?-1:1),18+Math.floor(48*rand()),w*.73)
    if(w>.17)mark(x,y,w,152+rand()*98)
    x+=Math.cos(a)*.69;y+=Math.sin(a)*.69
  }
}
for(let i=0;i<21;i++)fault(rand()*side,rand()*side,rand()*tau,55+Math.floor(rand()*142),.74+rand()*.86)
for(let i=0;i<14;i++){
  const x=rand()*side,y=rand()*side,w=8+rand()*39,h=7+rand()*18
  for(let j=-3;j<h+3;j++)for(let k=-3;k<w+3;k++){
    const d=Math.min(j,k,h-j,w-k)+noise(i+j,k)*.87
    if(d>=-.7){
      const n=index(Math.floor(x)+k,Math.floor(y)+j)
      repairs[n]=Math.max(repairs[n],Math.round(76+rand()*20+(d<.3?39:0)))
    }
  }
}
const wear=Buffer.alloc(side*side*3)
for(let y=0;y<side;y++)for(let x=0;x<side;x++){
  const j=index(x,y)
  wear[3*j]=repairs[j]
  wear[3*j+1]=Math.round(128+(repairs[index(x+1,y)]-repairs[index(x-1,y)])*.09)
  wear[3*j+2]=Math.round(128+(repairs[index(x,y-1)]-repairs[index(x,y+1)])*.09)
}
const street=await sharp(wear,{raw:{width:side,height:side,channels:3}}).webp({lossless:true,effort:6})
  .toFile(texture+'/asphalt_surface.webp')
console.log('Cracks and tar',street.size,'bytes')
