import {decodeSite} from './decode'

self.onmessage=({data:{id,data}})=>{
  try{
    const levels=decodeSite(data),buffers:Transferable[]=[]
    for(const level of levels)for(const mesh of level){
      for(const a of [mesh.positions,mesh.normals,mesh.colors,mesh.faces,mesh.uv,mesh.windows]){
        if(a)buffers.push(a.buffer)
      }
    }
    self.postMessage({id,levels},{transfer:buffers})
  }catch(error){self.postMessage({id,error:String(error)})}
}
