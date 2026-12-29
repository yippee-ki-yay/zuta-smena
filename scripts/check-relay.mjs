// End-to-end local forwarding time, including the Node event loop and all
// client sockets. No renderer or internet transit is included.
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {createServer} from 'node:http'
import {setTimeout as delay} from 'node:timers/promises'
import {WebSocket} from 'ws'
import {F} from '../src/online/protocol.ts'
import {relay} from '../src/online/relay.ts'

const server=createServer(),wss=relay(server)
server.listen(0,'127.0.0.1')
await once(server,'listening')
const host='127.0.0.1:'+server.address().port
const size=16,frames=151,expected=frames*size*(size-1)
const durations=[],times=[]
try{
  const clients=await Promise.all(Array.from({length:size},async(_,i)=>{
    const ws=new WebSocket('ws://'+host+'/drive?name=c'+i+'&room=test',{origin:'http://'+host})
    ws.on('message',(data,binary)=>{
      if(binary)durations.push(performance.now()-times[data.readFloatLE(F.roll*4)])
    })
    await once(ws,'open')
    return ws
  }))
  const start=process.cpuUsage()
  for(let i=0;i<frames;i++){
    times.push(performance.now())
    for(const [j,ws] of clients.entries()){
      const a=new Float32Array(F.length)
      a[F.x]=j;a[F.qw]=1;a[F.roll]=i
      ws.send(a)
    }
    await delay(33)
  }
  for(let i=0;i<50&&durations.length<expected;i++)await delay(10)
  const cpu=process.cpuUsage(start)
  durations.sort((a,b)=>a-b)
  console.log({received:durations.length,expected,medianMs:durations[durations.length>>1],
    p95Ms:durations[Math.floor(durations.length*.95)],maxMs:durations.at(-1),cpu})
  assert.equal(durations.length,expected)
}finally{
  for(const client of wss.clients)client.terminate()
  server.close()
}
