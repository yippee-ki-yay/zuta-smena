import {test,type TestContext} from 'node:test'
import assert from 'node:assert/strict'
import {setImmediate} from 'node:timers/promises'
import {PassengerVoices} from '../src/audio/voices'

const rider={id:1,female:true}
function setup(t:TestContext){
  const requests=new Map<string,()=>void>()
  t.mock.method(globalThis,'fetch',(url:string)=>new Promise<Response>(resolve=>{
    requests.set(url.split('/').at(-1)!,()=>resolve(new Response(new ArrayBuffer(1))))
  }))
  const starts:{offset:number;end:()=>void}[]=[]
  const param=()=>({value:0,linearRampToValueAtTime(){},cancelScheduledValues(){},setTargetAtTime(){}})
  const node=()=>({context:ctx,connect(){},disconnect(){}})
  const ctx={
    currentTime:0,state:'running',sampleRate:600,resume:t.mock.fn(async()=>{}),
    createGain:()=>({...node(),gain:param()}),
    createBiquadFilter:()=>({...node(),frequency:param(),Q:param()}),
    createStereoPanner:()=>({...node(),pan:param()}),
    createBufferSource:()=>({...node(),playbackRate:param(),onended:()=>{},stop(){},
      start(_when:number,offset:number){starts.push({offset,end:this.onended})}}),
    createBuffer:(_:number,n:number)=>({duration:n/600}),
    decodeAudioData:async()=>({duration:2,sampleRate:600,getChannelData:()=>new Float32Array(1200)})
  }
  const voices=new PassengerVoices(node() as unknown as AudioNode)
  const load=async(...files:string[])=>{
    for(const file of files)requests.get(file+'.mp3')!()
    await setImmediate()
  }
  return {ctx,voices,starts,load}
}

test('lines start in order without waiting for later downloads and recover a lost ended event',async t=>{
  const {ctx,voices,starts,load}=setup(t)
  const captions:number[]=[]
  voices.say(rider,['work','d-work'],false,i=>captions.push(i))
  voices.say(rider,['hello'],false,()=>captions.push(2))
  await load('f-hello')
  assert.equal(voices.talking,true)
  assert.equal(voices.riderTalking,false)
  assert.deepEqual(captions,[])
  await load('f-work')
  assert.deepEqual(captions,[0])
  await load('d-work')
  ctx.currentTime=2.2
  voices.update(.05)
  assert.deepEqual(captions,[0,1])
  starts[0].end()
  assert.equal(voices.riderTalking,false)
  starts[1].end()
  assert.deepEqual(captions,[0,1,2])
  starts[2].end()
  assert.equal(voices.talking,false)
})

test('pause holds queued audio and resumes mid-line without starting the caption twice',async t=>{
  const {ctx,voices,starts,load}=setup(t)
  const captions:number[]=[]
  voices.say(rider,['hello','smile'],false,i=>captions.push(i))
  voices.pause(true)
  await load('f-hello','f-smile')
  voices.update(10)
  assert.deepEqual(captions,[])
  voices.pause(false)
  ctx.currentTime=.75
  voices.pause(true)
  ctx.currentTime=10
  voices.pause(false)
  assert.equal(starts[1].offset,.75)
  starts[0].end()
  assert.deepEqual(captions,[0])
  starts[1].end()
  assert.deepEqual(captions,[0,1])
})

test('a suspended output resumes automatically or releases the captions without late playback',async t=>{
  const {ctx,voices,load,starts}=setup(t)
  const captions:number[]=[]
  ctx.state='suspended'
  voices.say(rider,['work','d-work'],false,i=>captions.push(i))
  await load('f-work','d-work')
  voices.update(.05)
  assert.deepEqual(captions,[])
  assert.equal(ctx.resume.mock.callCount(),1)
  ctx.state='running'
  voices.update(.05)
  assert.deepEqual(captions,[0])
  voices.update(1.6)
  assert.equal(voices.talking,false)
  ctx.currentTime=5
  starts[0].end()
  assert.deepEqual(captions,[0])
})

test('a stalled download times out once and an urgent line supersedes all pending speech',async t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  const {voices,load,starts}=setup(t)
  const captions:string[]=[]
  voices.say(rider,['work'],false,()=>captions.push('old'))
  voices.say(rider,['hello'],true,()=>captions.push('fallback'))
  await load('f-work')
  assert.deepEqual(captions,[])
  t.mock.timers.tick(3100)
  await setImmediate()
  assert.deepEqual(captions,['fallback'])
  starts[0].end()
  await load('f-hello')
  assert.equal(starts.length,1)
  assert.equal(voices.talking,false)
})
