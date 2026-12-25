import {readFileSync,writeFileSync,renameSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {gunzipSync,gzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {encodeHeightfield,decodeHeightfield} from '../../src/heightfield.ts'
import {encodeFleet,decodeFleet} from '../../src/fleet-pack.ts'

// This operates on the Vite output only. Verify that decoding each new
// payload exactly reconstructs its input before exposing the release.
export function pack(out){
  const skies=readdirSync(join(out,'textures')).filter(a=>a.endsWith('.hdr'))
  const cars=readdirSync(join(out,'cars')).filter(a=>a.endsWith('.glb'))
  let saved=0
  for(const rel of ['yugo/yugo45.glb',...cars.map(a=>'cars/'+a),...skies.map(a=>'textures/'+a)]){
    const file=join(out,rel),data=readFileSync(file)
    const archive=gzipSync(data,{level:9})
    assert.ok(gunzipSync(archive).equals(data))
    renameSync(file,file+'.gz')
    writeFileSync(file+'.gz',archive)
    saved+=data.byteLength-archive.byteLength
  }
  const terrain=join(out,'map/terrain.bin')
  const old=readFileSync(terrain),raw=gunzipSync(old)
  const grid=new Uint16Array(raw.buffer,raw.byteOffset,raw.byteLength/2)
  const delta=gzipSync(encodeHeightfield(grid),{level:9})
  const check=decodeHeightfield(gunzipSync(delta),grid.length)
  assert.ok(raw.equals(Buffer.from(check.buffer)))
  writeFileSync(terrain,delta)
  saved+=old.length-delta.length

  const fleet=join(out,'fleet/vehicles.bin.gz')
  const vehicles=readFileSync(fleet),models=gunzipSync(vehicles)
  const packed=gzipSync(encodeFleet(models),{level:9})
  assert.ok(models.equals(decodeFleet(gunzipSync(packed))))
  writeFileSync(fleet,packed)
  saved+=vehicles.length-packed.length

  // Kick off the heaviest downloads while the browser parses the JS.
  const html=join(out,'index.html')
  const start=['map/terrain.bin','map/roads.bg','map/levels.bg','yugo/yugo45.glb.gz','yugo/hands.yg',
    'textures/kloofendal_38d_partly_cloudy_puresky_2k.hdr.gz','trams/network.bg']
  const preload=start.map(path=>'<link rel="preload" as="fetch" href="./'+path+'" crossorigin>').join('\n')
  const index=readFileSync(html,'utf8')
  assert.ok(index.includes('</head>'))
  writeFileSync(html,index.replace('</head>',preload+'\n</head>'))
  console.log('Lossless transport saved',saved,'bytes')
}
