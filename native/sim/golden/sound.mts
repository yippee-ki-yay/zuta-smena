// Asks the real sound code of the web game what it would play, and writes the
// answers down for native/sim/tests/sound.rs.
//   node --import tsx native/sim/golden/sound.mts [output file]
// from the root of the repository. There is no sound card in Node, so a
// stand-in for the AudioContext notes what the game asks of it.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {fileURLToPath} from 'node:url'
import {brakeSound} from '../../../src/audio/brakes'
import {DriveMix} from '../../../src/audio/mix'
import {tyreSound} from '../../../src/audio/tyres'
import {grid} from '../../../src/area'
import {chassisOf,shapeOf} from '../../../src/cars/shape'
import {Heights,Roads} from '../../../src/geo'
import {decodeHeightfield} from '../../../src/heightfield'
import {createPhysics,type Collider,type DriveInput,type Ground} from '../../../src/physics'
import {stock} from '../../../src/physics/types'
import {Potholes} from '../../../src/potholes'
import {TramNetwork} from '../../../src/trams/network'
import {RainGlass} from '../../../src/wipers'

class Param{
  lag?:number
  constructor(public value:number,readonly node:any){}
  setTargetAtTime(v:number,_:number,lag:number){this.value=v;this.lag=lag}
  setValueAtTime(v:number){this.value=v}
}
class Sound{
  numberOfChannels:number;data:Float32Array[]
  constructor(channels:number,readonly length:number,readonly sampleRate:number){
    this.numberOfChannels=channels;this.data=Array.from({length:channels},()=>new Float32Array(length))
  }
  get duration(){return this.length/this.sampleRate}
  getChannelData(i:number){return this.data[i]}
}
class Context{
  currentTime=0
  sampleRate=24000
  built:Sound[]=[]
  sources:any[]=[]
  destination:any=this.node({})
  node(params:Record<string,number>,more={}){
    const n:any={context:this,from:[],connect(to:any){n.to=to;to.from.push(n);return to},disconnect(){},...more}
    for(const k in params)n[k]=new Param(params[k],n)
    return n
  }
  createGain(){return this.node({gain:1})}
  createBiquadFilter(){return this.node({frequency:350,Q:1},{filter:true})}
  createStereoPanner(){return this.node({pan:0},{panner:true})}
  createDelay(){return this.node({delayTime:0})}
  createWaveShaper(){return this.node({})}
  createPeriodicWave(){return {}}
  createOscillator(){return this.node({frequency:440},{setPeriodicWave(){},start(){},stop(){}})}
  createBufferSource(){
    const n:any=this.node({playbackRate:1},{start(at:number,offset=0){n.at=at;n.offset=offset},stop(){}})
    this.sources.push(n)
    return n
  }
  createBuffer(channels:number,length:number,rate:number){const b=new Sound(channels,length,rate);this.built.push(b);return b}
  async decodeAudioData(bytes:ArrayBuffer){
    const view=new DataView(bytes)
    // Only that there is a recording matters for the MP3s.
    if(view.getUint32(0)!==0x52494646)return new Sound(2,24000,24000)
    const b=new Sound(1,(bytes.byteLength-44)/2,24000)
    for(let i=0;i<b.length;i++)b.data[0][i]=view.getInt16(44+2*i,true)/32768
    return b
  }
}
globalThis.fetch=(async(url:string)=>{
  if(url.includes('/street/'))return {ok:false}
  const file=readFileSync('public/'+url)
  return {ok:true,arrayBuffer:async()=>file.buffer.slice(file.byteOffset,file.byteOffset+file.length)}
}) as any

const reels=['Hiss','Knock','Metal','Click','Shower','Skid','Glass']
async function listen(){
  const ctx=new Context(),mix:any=new DriveMix(ctx as any)
  await mix.load(new AbortController().signal)
  mix.silence(false)
  const skid=ctx.built.find(b=>b.length===55440)!
  const [frontSkid,rearSkid]=ctx.sources.filter(s=>s.buffer===skid).map(s=>({level:s.to.gain,rate:s.playbackRate,pan:s.to.to.pan}))
  const reel=new Map([[mix.hiss,'Hiss'],[mix.knock,'Knock'],[mix.metal,'Metal'],[mix.cabin.click,'Click'],[mix.cabin.drops.level.node.from[0].buffer,'Shower'],[skid,'Skid'],[mix.glass,'Glass']])
  const c=mix.cabin,tone=(n:any)=>({level:n.level,rate:n.pitch})
  // In the order of Bed in mixer.rs.
  const beds:{level:Param;rate:Param;hz?:Param;pan?:Param}[]=[...mix.motor,mix.road,mix.rattle,mix.wind,mix.scrub,mix.pads,frontSkid,rearSkid,...mix.shoes.map(tone),mix.city,c.drops,c.wash,c.windshield,{...c.breath,pan:c.breath.level.node.to.to.pan}]
  // Its own filter, and not one shared by a whole bus.
  for(const b of beds){const f=b.level.node.to;if(f.filter&&f!==mix.intake&&f!==mix.exterior)b.hz=f.frequency}
  const values=(b:any)=>['level','rate','hz','pan'].map(k=>b[k]?.value??0)
  const wiper:any=Object.assign(Object.create(RainGlass.prototype),{blades:[],deposits:[],cycle:0,previous:5,time:0,level:0})
  let count=0
  const still={switches:{lit:false,highBeam:false,reach:0,brake:0,start:0},arms:{tuningKnob:false,honking:false,smoking:{inhale:0,breath:0,shed:false}}}
  return {
    beds,values,reel,mix,
    /** One frame as main.ts has it. Returns what began to play once. */
    frame(dt:number,s:any,cabin:boolean,rain:number){
      ctx.currentTime+=dt
      const before=ctx.sources.length
      mix.update(dt,s,0,cabin,[])
      wiper.update(dt,rain,false,Math.abs(s.speed),cabin)
      // He breathes smoke all the way.
      const lungs=Math.sin(count++/90)
      still.arms.smoking.inhale=Math.max(0,lungs);still.arms.smoking.breath=Math.max(0,-lungs)
      c.update({...still,wiperPosition:wiper.phase},s.x,s.z,s.heading,s.speed,rain,cabin)
      return ctx.sources.splice(before).map(n=>[reels.indexOf(reel.get(n.buffer)!),n.to.gain.value,n.playbackRate.value,n.to.to.pan.value,n.at-ctx.currentTime])
    },
    row:()=>[...beds.flatMap(values),mix.intake.frequency.value,mix.exteriorLevel.value,mix.exterior.frequency.value]
  }
}
const short=(v:number)=>+v.toPrecision(9)

// The buffers, 32 samples folded into one number so that a wrong one shows.
const fold=(a:Float32Array)=>Array.from({length:Math.ceil(a.length/32)},(_,i)=>{
  let sum=0
  a.subarray(i*32,i*32+32).forEach((v,k)=>sum+=v*(k+1))
  return +sum.toFixed(6)
})
const first=await listen()
const bus=(n:any)=>n===first.mix.mix?'Mix':n===first.mix.exterior?'Outside':n===first.mix.intake?'Intake':bus(n.to)
const tracks=first.beds.map(b=>{
  const f=b.hz?.node
  return {bus:bus(b.level.node.to),filter:f?[f.type,f.Q.value]:null,panned:!!b.pan,start:(b.level.node.from[0] as any).offset??0,first:first.values(b),reel:first.reel.get(b.level.node.from[0].buffer)??null}
})
const buffers=Object.fromEntries([...first.reel].filter(([,name])=>name!=='Glass').map(([b,name])=>[name,{length:b.length,sides:b.data.map(fold)}]))

// Made-up moments, from standing to sliding on every surface.
let seed=77
const random=()=>(seed=Math.imul(seed,1664525)+1013904223|0)/4294967296+.5
const four=(f:(i:number)=>number)=>[0,1,2,3].map(f).map(short)
const kinds=['road','paving','grass','water'] as const
const states=Array.from({length:600},(_,n)=>{
  const speed=short(n%9?(random()-.2)*45:0),calm=n%3?1:.15
  const s={
    speed,brake:short(random()<.4?0:random()),grounded:random()>.04,
    wheelSpeeds:four(()=>random()<.15?0:speed*(.8+.4*random())+(random()<.2?12*random():0)),
    wheelLoad:four(()=>random()<.1?0:random()*4200),
    wheelSurfaces:four(()=>random()<.6?0:Math.floor(4*random())),
    wheelGrip:four(()=>random()<.5?1:.6+.4*random()),
    slipRatios:four(()=>(random()-.5)*(random()<.2?2:.4)*calm),slipAngles:four(()=>(random()-.5)*calm),
    skids:four(()=>random()<.6?0:random()*calm)
  }
  const real={...s,wheelSurfaces:s.wheelSurfaces.map(i=>kinds[i])} as any,v=short(Math.abs(speed)*(1+.2*random()))
  return {...s,v,tyres:Object.values(tyreSound(real,v)),brakes:Object.values(brakeSound(real))}
})

// Whole drives. The Rust car repeats the inputs, so only the answers are kept.
type Drive={name:string;frames:number[];inputs:number[][];start:number[];wet:number;keys:boolean;car:string|null;setup:object}
const gz=(file:string)=>gunzipSync(readFileSync(file)),raw=(name:string)=>JSON.parse(gz('public/'+name+'.bg').toString())
const cells=((grid.east-grid.west)/16+1)*((grid.south-grid.north)/16+1)
const roads=new Roads(new Heights(decodeHeightfield(new Uint8Array(gz('public/map/terrain.bin')),cells),raw('map/levels')),raw('map/roads'),raw('map/outline'),raw('map/turns'))
const trams=new TramNetwork(roads,raw('trams/network'))
roads.railAt=(x,z,r,y)=>trams.near(x,z,r,y)
roads.potholes=new Potholes(roads)
// Throttle, brake, steering and handbrake from a second onwards, in a yard
// with a pothole, setts and four walls: what the streets above do not have.
const yard=[[0,0,0,0,0],[1,1,0,0,0],[8,0,1,0,0],[10.5,1,0,0,0],[15,.3,0,1,1],[17,1,0,0,0]]
const hole={size:.8,depth:.07,long:.9}
const yardGround:Ground=(x,z)=>{
  const u=(-z-15)/hole.long,v=(x-.66)/.5,r=u*u+v*v,dip=r<1?hole.depth*(1-r):0
  return dip?{y:-dip,surface:'road',pothole:hole,dip}:{y:0,surface:z<-60?'paving':'road'}
}
const walls=[[-50,30,-50,-150],[50,30,50,-150],[-50,30,50,30],[-50,-150,50,-150]]
  .map(([x1,z1,x2,z2],id):Collider=>({kind:'wall',id,x1,z1,x2,z2,y:-1,height:4}))
const answers=[]
async function drive(d:Drive,ground:Ground,near:Collider[],handbrake:number[]=[]){
  const car=await createPhysics(ground,()=>near)
  if(d.car)car.fit(chassisOf(shapeOf(d.car)))
  car.tune({...stock,...d.setup})
  car.reset(d.start[0],d.start[1],d.start[2],d.start[3])
  const ear=await listen(),rows:number[][]=[],hits:number[][]=[]
  let most=0
  for(let i=0;i<d.inputs[0].length;i++){
    const dt=d.frames[i%d.frames.length]
    const input:DriveInput={throttle:d.inputs[0][i],brake:d.inputs[1][i],steer:d.inputs[2][i],handbrake:!!handbrake[i],brakeOnly:true,digitalSteer:d.keys,digitalPedals:d.keys}
    car.step(dt,input)
    const s=car.state
    // Half of every drive from the seat, and a shower that comes and goes.
    const cabin=i%2000>=1000,rain=d.wet*Math.max(0,Math.sin(i/500))
    for(const h of ear.frame(dt,s,cabin,rain))hits.push([i,...h.map(short)])
    if(i%40===39)rows.push(ear.row().map(short))
    most=Math.max(most,s.speed)
  }
  console.log(d.name,rows.length,'rows',hits.length,'hits,',(3.6*most).toFixed(0),'km/h')
  answers.push({name:d.name,rows,hits})
  return ear
}
const real:Drive[]=JSON.parse(gz(fileURLToPath(new URL('./drive.json.gz',import.meta.url))).toString()).drives
let ear
for(const d of real){
  roads.wet=d.wet
  ear=await drive(d,(x,z,y)=>roads.potholes!.ground(x,z,y),[])
}
const at=(k:number)=>Array.from({length:32*60},(_,i)=>yard.findLast(row=>row[0]<=i/60)![k])
ear=await drive({name:'yard',frames:[1/60],inputs:[at(1),at(2),at(3)],start:[0,0,0,0],wet:1,keys:true,car:null,setup:{}},yardGround,walls,at(4))
const lags=ear.beds.map((b:any)=>['level','rate','hz','pan'].map(k=>b[k]?.lag??null))
const file=process.argv[2]??fileURLToPath(new URL('./sound.json.gz',import.meta.url))
const text=gzipSync(JSON.stringify({reels,tracks,lags,buffers,states,yard,drives:answers}),{level:9})
writeFileSync(file,text)
console.log(text.length,'bytes')
