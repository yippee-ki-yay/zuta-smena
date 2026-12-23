// A browser game can spend more time downloading a city than decoding
// it. These reversible row-major deltas keep every centimetre of relief.
// The two byte planes put runs of 0 and 255 next to one another for gzip.
const header=[0x42,0x47,0x44,0x31] // BGD1
export function encodeHeightfield(raw:Uint16Array){
  const n=raw.length
  const data=new Uint8Array(4+2*n)
  data.set(header)
  let last=0
  for(let i=0;i<n;i++){
    const d=raw[i]-last
    data[4+i]=d
    data[4+n+i]=d>>>8
    last=raw[i]
  }
  return data
}
export function decodeHeightfield(data:Uint8Array,n:number){
  // The source terrain file remains a plain little-endian height grid.
  if(data.length===n*2)return new Uint16Array(data.buffer,data.byteOffset,n)
  if(data.length!==n*2+4||!header.every((x,i)=>x===data[i]))throw new Error('Corrupt terrain')
  const raw=new Uint16Array(n)
  let last=0
  for(let i=0;i<n;i++){
    last=(last+data[i+4]+(data[4+n+i]<<8))&65535
    raw[i]=last
  }
  return raw
}
