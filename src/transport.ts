import {gunzipSync} from 'fflate'

// Patch serves some .gz assets with Content-Encoding, whereas plain static
// servers hand back the archive itself. Decode exactly once in either case.
export async function binaryAsset(url:string):Promise<ArrayBuffer>{
  const response=await fetch(import.meta.env.MODE==='patch'?url+'.gz':url)
  if(!response.ok)throw new Error('Missing asset '+url)
  const body=await response.arrayBuffer()
  const bytes=new Uint8Array(body)
  if(bytes[0]!==31||bytes[1]!==139)return body
  if(typeof DecompressionStream!=='undefined'){
    const stream=new Blob([body]).stream().pipeThrough(new DecompressionStream('gzip'))
    return new Response(stream).arrayBuffer()
  }
  return gunzipSync(bytes).slice().buffer
}
