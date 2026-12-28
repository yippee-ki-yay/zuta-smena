// Just enough of a browser for the game's own city classes to run in Node.
// Nothing here draws the game: it gives them a canvas, files and a "worker".
import {createCanvas,Path2D as NativePath,ImageData as NativeImageData} from '@napi-rs/canvas'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'

export const root=fileURLToPath(new URL('../../',import.meta.url))
const g=globalThis as any

function canvas(w=300,h=150):any{
  const c:any=createCanvas(Math.max(1,w|0),Math.max(1,h|0))
  c.transferToImageBitmap=()=>c
  c.close=()=>{}
  c.style={}
  c.addEventListener=c.removeEventListener=()=>{}
  return c
}
g.OffscreenCanvas=function(w:number,h:number){return canvas(w,h)}
g.Path2D=NativePath
g.ImageData=NativeImageData
const element=()=>new Proxy({style:{},dataset:{},classList:{add(){},remove(){},toggle(){}}},{
  get:(t:any,k)=>k in t?t[k]:typeof k==='string'?()=>element():undefined,
  set:(t:any,k,v)=>{t[k]=v;return true}
})
g.document={
  baseURI:'file:///game/',
  createElement:(tag:string)=>tag==='canvas'?canvas():element(),
  createElementNS:(_:string,tag:string)=>tag==='canvas'?canvas():element(),
  addEventListener(){},getElementById:()=>element(),querySelectorAll:()=>[],querySelector:()=>null,
}
g.window=g
g.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}})
g.location={href:'file:///game/',search:'',hostname:'localhost'}
Object.defineProperty(g,'navigator',{configurable:true,value:{hardwareConcurrency:3,userAgent:'bake',maxTouchPoints:0}})

const network=g.fetch
g.fetch=async(url:any,init:any)=>{
  let path=String(url?.url??url)
  if(/^https?:/.test(path))return network(url,init)
  path=path.replace(/^file:\/\/\/game\//,'').replace(/^\.\//,'')
  try{return new Response(await readFile(join(root,'public',path)))}
  catch{return new Response(null,{status:404})}
}

// The tile worker runs in this thread. It has one handler, so one queue.
let handler:((e:{data:any})=>Promise<void>)|undefined,reply:((data:any)=>void)|undefined
g.self={
  set onmessage(f:any){handler=f},
  get onmessage(){return handler},
  postMessage:(data:any)=>reply?.(data)
}
let queue=Promise.resolve()
g.Worker=class{
  onmessage?:(e:{data:any})=>void
  onerror?:(e:any)=>void
  postMessage(data:any){
    queue=queue.then(async()=>{
      reply=result=>this.onmessage?.({data:result})
      await handler!({data})
    }).catch(e=>this.onerror?.(e))
  }
  terminate(){}
}
