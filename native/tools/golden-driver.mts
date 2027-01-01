// What the web game's driver does with his hands in twelve seconds, for the test
// in src/driver.rs.   node --import tsx native/tools/golden-driver.mts
import './browser.mts'
import {root} from './browser.mts'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
delete (globalThis as any).self
const T=await import('three')
const {Driver}=await import('../../src/driver.ts')
const {decodeHandModel}=await import('../../src/driver/anatomy.ts')
const {Switchgear}=await import('../../src/driver/switchgear.ts')

const car=new T.Group(),at:Record<string,number[]>={Handbrake:[0,.44,.197],Gearstick:[0,.434,-.167],Tuning:[.079,.451,-.367],Volume:[-.079,.451,-.367]}
for(const name of ['SignalL','SignalR','ArrowL','ArrowR','Stalk','Dipper','Hazard','Key',...Object.keys(at)]){
  const part=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial());part.name=name
  part.position.set(...(at[name]??[0,0,0]) as [number,number,number]);car.add(part)
}
const part=(n:string)=>car.getObjectByName(n)!
const geometry=decodeHandModel(new Uint8Array(readFileSync(join(root,'public/yugo/hands.yg'))))
const man=new Driver(car,{geometry,forearms:new T.Texture(),portrait:new T.Texture()} as any,part('Gearstick'),part('Tuning'),part('Volume'),
  new Switchgear(car),{illuminate(){},update(){}} as any,new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial()))
const frames:number[][]=[]
/** Steering wheel, gear, horn, hand brake, seconds 0 to 17.5. */
export function script(t:number){
  const wheel=t<1?0:t<5?2.6*Math.sin((t-1)*Math.PI/2):0
  return {wheel,gear:t<6?1:t<7.2?2:3,horn:t>8.6&&t<9,brake:t>10&&t<10.5,radio:t>11.3}
}
let loud=false
for(let i=0;i<1050;i++){
  const t=i/60,s=script(t)
  if(s.radio&&!loud){loud=true;man.operate('volume',.6)}
  man.update({dt:1/60,speed:3,steer:0,gear:s.gear,horn:s.horn,handbrake:s.brake,cockpit:t>14,period:0} as any,s.wheel)
  if(i%15!==14)continue
  const hands=[man.left,man.right].flatMap(l=>[...l.hand.position.toArray(),...l.hand.quaternion.toArray(),...l.hand.morphTargetInfluences!,
    ...(l.arm as any).elbow.toArray(),...(l.arm as any).centres[6].toArray()])
  const watch=(man as any).watch.root,smoke=(man as any).cigarette.mesh
  frames.push([man.columnAngle,...hands,...watch.position.toArray(),...watch.quaternion.toArray(),...smoke.position.toArray()].map(v=>+v.toFixed(4)))
}
writeFileSync(join(root,'native/src/driver/golden.json'),JSON.stringify(frames).replaceAll('],[','],\n[')+'\n')
console.log(frames.length,'pictures of',frames[0].length,'numbers')
process.exit(0)
