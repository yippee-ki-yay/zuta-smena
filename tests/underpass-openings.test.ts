import test from 'node:test'
import assert from 'node:assert/strict'
import mouths from '../src/spans/mouths.json'
import {groundPaths} from '../src/city-things/streets'
import {wearPaths} from '../src/motorway/edges'
import {TILE,type RawBuilding,type RawSurface} from '../src/geo'
import {terrain} from '../src/terrain'
import {raw,roads} from './roads'

// The ground shader leaves a hole wherever the map has enough blue.
const OPEN='#ffffa8'
/** Keeps the strokes of the control map in the order they are painted. */
function recorder(log:{style:string;mode:string;width:number;line:number[]}[]){
  return class {
    constructor(public width:number,public height:number){}
    transferToImageBitmap(){return {}}
    getContext(){
      const {width,height}=this
      let line:number[]=[]
      const own:Record<string,unknown>={
        globalCompositeOperation:'source-over',strokeStyle:'#000000',lineWidth:1,
        beginPath(){line=[]},
        moveTo(x:number,z:number){line.push(x,z)},
        lineTo(x:number,z:number){line.push(x,z)},
        stroke(){log.push({style:String(own.strokeStyle),mode:String(own.globalCompositeOperation),width:Number(own.lineWidth),line})},
        getImageData:()=>({data:new Uint8ClampedArray(width*height*4)}),
        isPointInPath:()=>false
      }
      return new Proxy(own,{get:(o,k)=>k in o?o[k as string]:()=>{},set:(o,k,v)=>{o[k as string]=v;return true}})
    }
  }
}

test('no footway is painted over the open ramps of the Ruzveltova underpass',()=>{
  const canvas=globalThis.OffscreenCanvas,log:Parameters<typeof recorder>[0]=[]
  globalThis.OffscreenCanvas=recorder(log) as unknown as typeof OffscreenCanvas
  try{
    const ox=3*TILE,oz=0
    terrain(ox,oz,roads.land,raw('map/s/3_0') as RawSurface,raw('map/b/3_0') as RawBuilding[],
      wearPaths(roads,3,0),groundPaths(roads,ox,oz))
    const ramps=mouths.filter(([x,z])=>x>1680&&x<1760&&z>110&&z<240)
    assert.equal(ramps.length,3)
    for(const [x,z,u,v] of ramps){
      const px=(x+u)/2-ox,pz=(z+v)/2-oz
      const over=log.filter(s=>{
        for(let i=2;i<s.line.length;i+=2){
          const [a,b,c,d]=s.line.slice(i-2,i+2),l=(c-a)**2+(d-b)**2
          const t=Math.max(0,Math.min(1,((px-a)*(c-a)+(pz-b)*(d-b))/(l||1)))
          if(Math.hypot(px-a-t*(c-a),pz-b-t*(d-b))<s.width/2)return true
        }
        return false
      })
      const last=over.at(-1)
      assert.ok(over.some(s=>s.mode==='multiply'),'a footway reaches the ramp')
      assert.equal(last?.style,OPEN,`filled in at ${(px+ox).toFixed()},${(pz+oz).toFixed()}`)
    }
  }finally{globalThis.OffscreenCanvas=canvas}
})
