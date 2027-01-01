// What the web game's driver does with his hands in half a minute, for the test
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
const switches=new Switchgear(car)
const man=new Driver(car,{geometry,forearms:new T.Texture(),portrait:new T.Texture()} as any,part('Gearstick'),part('Tuning'),part('Volume'),
  switches,{illuminate(){},update(){}} as any,new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial()))
const frames:number[][]=[]
/** Steering wheel, gear, horn, hand brake, seconds 0 to 31. He smokes from 15 to
 * 19.5, and lets go of the filter in the cabin to flick it seen from outside. */
export function script(t:number){
  const wheel=t<1?0:t<5?2.6*Math.sin((t-1)*Math.PI/2):0
  return {wheel,gear:t<6?1:t<7.2?2:3,horn:t>8.6&&t<9||t>26.6&&t<26.8,brake:t>10&&t<10.5,radio:t>11.3,
    steer:t>21.4&&t<23?-.2:0,high:t>28.4&&t<28.6}
}
/** The stalk, the hazard lights, a horn on the way to the headlights. */
const taps:[number,()=>void][]=[[20.5,()=>switches.select(-1)],[24.2,()=>switches.select(2)],[25.5,()=>switches.select(2)],[26.5,()=>switches.dipper(true)],[28.4,()=>switches.flash()],[29,()=>switches.select(1)]]
let loud=false
for(let i=0;i<1860;i++){
  const t=i/60,s=script(t)
  if(s.radio&&!loud){loud=true;man.operate('volume',.6)}
  if(taps[0]&&t>=taps[0][0])taps.shift()![1]()
  man.update({dt:1/60,speed:3,steer:s.steer,highBeam:s.high,gear:s.gear,horn:s.horn,handbrake:s.brake,cockpit:t>14&&t<16.6||t>20,period:0} as any,s.wheel)
  if(i%15!==14)continue
  const hands=[man.left,man.right].flatMap(l=>[...l.hand.position.toArray(),...l.hand.quaternion.toArray(),...l.hand.morphTargetInfluences!,
    ...(l.arm as any).elbow.toArray(),...(l.arm as any).centres[6].toArray()])
  const watch=(man as any).watch.root,smoke=(man as any).cigarette.mesh
  frames.push([man.columnAngle,...hands,...watch.position.toArray(),...watch.quaternion.toArray(),...smoke.position.toArray(),
    part('Stalk').rotation.y,part('Stalk').rotation.z,part('Dipper').rotation.x,part('Hazard').rotation.x,switches.reach,switches.signal,+switches.lit,
    man.smoking.window,man.smoking.breath].map(v=>+v.toFixed(4)))
}
writeFileSync(join(root,'native/src/driver/golden.json'),JSON.stringify(frames).replaceAll('],[','],\n[')+'\n')
console.log(frames.length,'pictures of',frames[0].length,'numbers')
process.exit(0)
