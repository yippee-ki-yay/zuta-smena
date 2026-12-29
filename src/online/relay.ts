import type {Server} from 'node:http'
import {WebSocketServer,WebSocket} from 'ws'
import {F,valid} from './protocol.ts'

type Driver={id:number,name:string,ws:WebSocket,pose?:Float32Array,alive:boolean,rides:number,earned:number}
type Room={drivers:Set<Driver>,time:number,start:number,changed:number}
export function relay(server:Server){
  const sockets=new WebSocketServer({noServer:true,maxPayload:256,perMessageDeflate:false})
  const rooms=new Map<string,Room>()
  let sequence=0
  server.on('upgrade',(req,socket,head)=>{
    if(!req.url?.startsWith('/drive?'))return
    const url=new URL(req.url,'http://localhost')
    if(url.pathname!=='/drive')return
    const code=url.searchParams.get('room')??''
    const name=url.searchParams.get('name')?.trim()??''
    const origin=req.headers.origin
    if(!/^[a-z0-9_-]{1,24}$/.test(code)||!/^[-\p{L}\p{N} _]{1,18}$/u.test(name)||
      !origin||!['https://','http://'].some(p=>origin===p+req.headers.host)||
      (process.env.GAME_ORIGIN&&origin!==process.env.GAME_ORIGIN)||sockets.clients.size>=128)
      return socket.destroy()
    sockets.handleUpgrade(req,socket,head,ws=>{
      const room:Room=rooms.get(code)??{drivers:new Set(),time:2,start:Date.now(),changed:0}
      const peers=room.drivers
      if(peers.size>=16){ws.close(4001,'Room full');return}
      rooms.set(code,room)
      const me:Driver={id:sequence=sequence%16000000+1,name,ws,alive:true,rides:0,earned:0}
      const join=(p:Driver)=>JSON.stringify({join:p.id,name:p.name,rides:p.rides,earned:p.earned})
      ws.send(JSON.stringify({self:me.id,time:room.time,changed:room.changed,age:Date.now()-room.start}))
      for(const p of peers){
        p.ws.send(join(me));ws.send(join(p))
        if(p.pose)ws.send(p.pose)
      }
      peers.add(me)
      let since=Date.now(),count=0,lastFar=0
      ws.on('error',()=>ws.terminate())
      ws.on('pong',()=>me.alive=true)
      ws.on('message',(data,binary)=>{
        const now=Date.now()
        if(now-since>=1000){since=now;count=0}
        if(++count>70){ws.close(1008);return}
        if(!binary){
          const msg=data.toString()
          if(msg==='ping')ws.send(JSON.stringify({age:now-room.start}))
          else if(/^score [0-9]{1,6} [0-9]{1,10}$/.test(msg)){
            const [,rides,earned]=msg.split(' ')
            me.rides=Number(rides);me.earned=Number(earned)
            const score=JSON.stringify({score:me.id,rides:me.rides,earned:me.earned})
            for(const p of peers)if(p!==me)p.ws.send(score)
          }else if(msg==='away'){
            if(me.pose)for(const p of peers)if(p!==me)p.ws.send(JSON.stringify({away:me.id}))
            me.pose=undefined
          }else if(/^time[012]$/.test(msg)){
            room.time=Number(msg[4]);room.changed=now-room.start
            for(const p of peers)p.ws.send(JSON.stringify({time:room.time,changed:room.changed}))
          }else ws.close(1008)
          return
        }
        if(!Buffer.isBuffer(data)||data.length!==F.length*4){ws.close(1008);return}
        const a=new Float32Array(F.length)
        new Uint8Array(a.buffer).set(data)
        if(!valid(a)){ws.close(1008);return}
        a[F.id]=me.id;me.pose=a
        const distant=now-lastFar>=500
        if(distant)lastFar=now
        for(const p of peers){
          if(p===me||p.ws.bufferedAmount>4096)continue
          if(!distant&&(!p.pose||(a[F.x]-p.pose[F.x])**2+(a[F.z]-p.pose[F.z])**2>250**2))continue
          p.ws.send(a)
        }
      })
      ws.on('close',()=>{
        peers.delete(me)
        if(!peers.size)rooms.delete(code)
        for(const p of peers)p.ws.send(JSON.stringify({leave:me.id}))
      })
    })
  })
  const timer=setInterval(()=>{
    for(const room of rooms.values())for(const p of room.drivers){
      if(!p.alive)p.ws.terminate()
      else {p.alive=false;p.ws.ping()}
    }
  },15000)
  timer.unref()
  server.once('close',()=>{clearInterval(timer);sockets.close()})
  return sockets
}
