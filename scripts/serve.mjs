import {createServer} from 'node:http'
import {accessSync} from 'node:fs'
import sirv from 'sirv'
import {relay} from '../src/online/relay.ts'
accessSync('dist/index.html')
const server=createServer(sirv('dist',{etag:true,gzip:true,brotli:true}))
relay(server)
server.on('upgrade',(req,socket)=>{if(!req.url?.startsWith('/drive?'))socket.destroy()})
server.listen(Number(process.env.PORT||8080),process.env.HOST||'127.0.0.1',()=>console.log('Žuta smena listening',server.address()))
