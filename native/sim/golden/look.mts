// Asks the web game what a few hundred people wear, for native/sim/tests/look.rs.
//   node --import tsx native/sim/golden/look.mts
import {writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {gzipSync} from 'node:zlib'
import {look} from '../../../src/people/ensemble'
import {Riders} from '../../../src/people/rider'
import {BICYCLE,SCOOTER} from '../../../src/traffic/kinds'

const short=(v:number)=>+v.toPrecision(8)
const row=(a:any)=>[a.seed,+a.female,a.scale,a.width,a.stride,+a.phone,a.habit,...[...a.colors].map(short)]
const seeds=Array.from({length:400},(_,i)=>i<100?i:i*7919+i*i*31)
const people=seeds.map(s=>row(look(s)))
// The jacket is private, so meet the couriers through the class that dresses them.
const riders=[false,true].flatMap(motor=>Array.from({length:24},(_,id)=>{
  const car:any={id,type:motor?SCOOTER:BICYCLE,x:0,y:0,z:0,heading:0,pitch:0,roll:0,speed:0,spin:0,braking:false}
  return [+motor,...row(new Riders(look).update([car],0,{x:0,z:0},false)[0].appearance)]
}))
writeFileSync(process.argv[2]??fileURLToPath(new URL('./look.json.gz',import.meta.url)),gzipSync(JSON.stringify({people,riders}),{level:9}))
console.log(people.length,'people',riders.length,'couriers')
