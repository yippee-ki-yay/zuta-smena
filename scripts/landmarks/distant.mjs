// Batch the existing distant levels into a single streamed skyline.
// Keep the original independent high-detail meshes for drive-by loading.
import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const dir=resolve('public/landmarks')
const u32=n=>{const b=Buffer.alloc(4);b.writeUInt32LE(n,0);return b}
const parts=[u32(0x3153424c)]
const paths=readdirSync(dir).filter(f=>f.endsWith('.lm')).sort()
let size=0
for(const name of paths){
  const id=Buffer.from(name.slice(0,-3))
  const original=readFileSync(resolve(dir,name))
  size+=original.length
  const raw=gunzipSync(original)
  assert.equal(raw.readUInt32LE(0),0x324d4c42,name)
  const next=o=>{
    const total=raw.readUInt32LE(o)
    let at=o+4
    for(let i=0;i<total;i++){
      const count=raw.readUInt32LE(at),faces=raw.readUInt32LE(at+4)
      at+=12+count*12+faces*4
    }
    return at
  }
  const far=next(4)
  assert.equal(next(far),raw.length,name)
  parts.push(u32(id.length),id,u32(raw.length-far),raw.subarray(far))
}
const blob=gzipSync(Buffer.concat(parts),{level:9})
writeFileSync(resolve(dir,'distant.bg'),blob)
console.log('Distant skyline for',paths.length,'sites:',Math.ceil(blob.length/1024),'KiB vs',Math.ceil(size/1024),'KiB in high detail')
