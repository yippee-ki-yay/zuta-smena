import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {WebSocket} from 'ws'
import {relay} from '../src/online/relay.ts'
import {F,L,valid,transit} from '../src/online/protocol.ts'

function pose(){
  const packet=new Float32Array(F.length)
  packet[F.qw]=1;packet[F.flags]=L.horn|L.high;packet[F.track]=5
  return packet
}

test('prediction handles clock rollover and bounds delayed packets',()=>{
  assert.equal(transit(60010,59990),20)
  assert.equal(transit(10,15),0)
  assert.equal(transit(901234,0),250)
})

test('invalid poses, flags and model references are rejected',()=>{
  assert.ok(valid(pose()))
  const speaking=pose()
  speaking[F.speech]=5; speaking[F.offset]=1.25; speaking[F.rate]=1.025
  assert.ok(valid(speaking))
  for(const [index,value] of [[F.speech,-1],[F.speech,.5],[F.offset,-1],[F.rate,10]]){
    const p=speaking.slice();p[index]=value;assert.ok(!valid(p))
  }
  for(const [index,value] of [[F.x,NaN],[F.qw,0],[F.volume,1.1],[F.model,8],[F.flags,512],[F.vx,Infinity]]){
    const p=pose();p[index]=value;assert.ok(!valid(p))
  }
})

test('room isolation, server identity, late joins, away, clock and disconnect', {timeout:5000}, async t=>{
  const server=createServer(),wss=relay(server)
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const addr=server.address()
  assert.ok(addr&&typeof addr==='object')
  const host='127.0.0.1:'+addr.port
  t.after(()=>{for(const socket of wss.clients)socket.terminate();server.close()})
  function open(room:string){
    const socket=new WebSocket('ws://'+host+'/drive?name=Taxi&room='+room,{origin:process.env.GAME_ORIGIN||'http://'+host})
    const messages:any[]=[]
    socket.on('message',(data,binary)=>messages.push(binary?new Float32Array(Uint8Array.from(data as Buffer).buffer):JSON.parse(data.toString())))
    return {socket,messages,async next(){
      if(!messages.length)await once(socket,'message')
      return messages.shift()
    }}
  }
  const a=open('a'),id=(await a.next()).self
  const other=open('b');await other.next()
  const packet=pose();packet[0]=555;a.socket.send(packet);a.socket.send('time1')
  assert.equal((await a.next()).time,1)
  const b=open('a')
  assert.equal((await b.next()).time,1)
  assert.equal((await b.next()).join,id)
  const snapshot=await b.next()
  assert.equal(snapshot[0],id);assert.equal(snapshot[F.flags],packet[F.flags])
  assert.equal(snapshot[F.track],5)
  const bid=(await a.next()).join
  b.socket.send(pose());assert.equal((await a.next())[0],bid)
  a.socket.send('away');assert.equal((await b.next()).away,id)
  a.socket.close();assert.equal((await b.next()).leave,id)
  assert.equal(other.messages.length,0)
  b.socket.send(new Uint8Array(4));assert.equal((await once(b.socket,'close'))[0],1008)
})
