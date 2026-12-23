import dimensions from '../scripts/fleet/dimensions.json'

// BGF1 leaves each LOD's two 32-bit counts in place. Its 18-byte vertices
// and 2-byte indices each become one plane per byte, storing the change
// from the previous row modulo 256. This preserves the exact bit patterns.
const signature=[0x42,0x47,0x46,0x31]
const chunkCount=dimensions.length*3

function transform(source:Uint8Array,target:Uint8Array,decode:boolean,chunks:number){
  const counts=new DataView(source.buffer,source.byteOffset,source.byteLength)
  let offset=0
  function plane(rows:number,stride:number){
    const end=offset+rows*stride
    if(source!==target){
      let cursor=offset
      for(let col=0;col<stride;col++){
        let previous=0
        if(decode){
          for(let i=offset+col;i<end;i+=stride){
            previous=(previous+source[cursor++])&255
            target[i]=previous
          }
        }else{
          for(let i=offset+col;i<end;i+=stride){
            target[cursor++]=source[i]-previous
            previous=source[i]
          }
        }
      }
    }
    offset=end
  }
  const raw=decode?target:source
  for(let i=0;i<chunks;i++){
    if(offset+8>source.length)throw new Error('Incomplete fleet header')
    const vertices=counts.getUint32(offset,true),indices=counts.getUint32(offset+4,true)
    if(!vertices||vertices>65536||!indices||indices%3||offset+8+18*vertices+2*indices>source.length)
      throw new Error('Invalid fleet dimensions')
    if(source!==target)target.set(source.subarray(offset,offset+8),offset)
    offset+=8
    plane(vertices,18)
    const first=offset
    plane(indices,2)
    for(let p=first;p<offset;p+=2){
      if((raw[p]|raw[p+1]<<8)>=vertices)throw new Error('Invalid fleet index')
    }
  }
  if(offset!==source.length)throw new Error('Unexpected trailing fleet data')
}

export function encodeFleet(raw:Uint8Array,chunks=chunkCount){
  const archive=new Uint8Array(raw.length+signature.length)
  archive.set(signature)
  transform(raw,archive.subarray(signature.length),false,chunks)
  return archive
}

export function decodeFleet(data:Uint8Array,chunks=chunkCount){
  const packed=signature.every((byte,i)=>data[i]===byte)
  const bytes=packed?data.subarray(signature.length):data
  // Unmodified source assets remain usable in development and cached builds.
  const raw=packed?new Uint8Array(bytes.length):bytes
  transform(bytes,raw,true,chunks)
  return raw
}
