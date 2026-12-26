import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import {Boards,bestShift,isoWeek,thisWeek,type BoardApi,type Entry} from '../src/taxi/boards'
import {CloudSave,type PatchApi} from '../src/taxi/cloud'
import {ShiftBook} from '../src/taxi/ledger'
import {TestDrive} from '../src/taxi/test-drive'

async function withStorage(run:(items:Map<string,string>)=>Promise<void>){
  const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage'),items=new Map<string,string>()
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    setItem:(k:string,s:string)=>items.set(k,s),getItem:(k:string)=>items.get(k)??null,removeItem:(k:string)=>items.delete(k)}})
  try{await run(items)}finally{
    if(old)Object.defineProperty(globalThis,'localStorage',old)
    else Reflect.deleteProperty(globalThis,'localStorage')
  }
}
/** Patch as the game sees it: one board keeps the best, the other adds up. */
function patch(signedIn:boolean){
  const api={
    signedIn,down:false,total:37,entries:[] as Entry[],values:{[bestShift]:0,[thisWeek]:0} as Record<string,number>,posts:[] as [string,number][],
    getPlayer:async():Promise<{id:string;name:string}|null>=>api.signedIn?{id:'p1',name:'Mila'}:null,
    signIn:async()=>{api.signedIn=true;return {id:'p1',name:'Mila'}},
    saves:{get:async()=>null,update:async(_:string,change:(now:unknown)=>unknown)=>change(null)},
    score:async(stat:string,value:number):Promise<number>=>{
      assert.ok(api.signedIn,'a guest posts nothing')
      if(api.down)throw Error('unreachable')
      api.posts.push([stat,value])
      return api.values[stat]=stat===bestShift?Math.max(api.values[stat],value):api.values[stat]+value
    },
    leaderboard:async(stat:string,options?:{around?:'me';limit?:number}):Promise<{total:number;entries:Entry[];me?:{rank:number;value:number}|null}>=>{
      if(api.down)throw Error('unreachable')
      // Patch says where the player stands only when it is asked to look around them.
      if(!options?.around)return {total:api.total,entries:api.entries}
      assert.ok(api.signedIn,'a guest has no place to look around')
      return {total:api.total,entries:[],me:api.values[stat]?{rank:4,value:api.values[stat]}:null}
    }
  } satisfies PatchApi&BoardApi&Record<string,unknown>
  return api
}
const settle=()=>new Promise(resolve=>setTimeout(resolve,5))
const monday=Date.UTC(2026,11,21,9)

test('fares reach both boards, and the slip can say where the driver stands',()=>withStorage(async()=>{
  const b=new ShiftBook(),api=patch(true),cloud=new CloudSave(api,b,undefined,0)
  await cloud.connect()
  let seen=0
  const boards=new Boards(api,b,cloud,()=>seen++,()=>monday)
  // Three at once, as fast as they can come, and none is lost or doubled.
  b.credit(500,5);b.credit(300,4);b.credit(200,3)
  await boards.look()
  assert.deepEqual(api.values,{[bestShift]:1000,[thisWeek]:1000})
  assert.deepEqual([boards.best,boards.week,seen],[{rank:4,value:1000,total:37},{rank:4,value:1000,total:37},1])
  // A new shift earns for the week. The best one stands.
  b.writeOff();b.restart();b.credit(400,5)
  await boards.look()
  assert.deepEqual(api.values,{[bestShift]:1400,[thisWeek]:1400},'three rides were saved, so the shift goes on from there')
  const {length}=api.posts
  await boards.send()
  assert.equal(api.posts.length,length,'nothing new, nothing sent')
}))
test('a guest\'s week waits in the browser and counts once they sign in',()=>withStorage(async items=>{
  const b=new ShiftBook(),api=patch(false),cloud=new CloudSave(api,b,undefined,0)
  await cloud.connect()
  const guest=new Boards(api,b,cloud,undefined,()=>monday)
  b.credit(500,5);b.credit(250,5)
  await guest.look()
  assert.deepEqual([api.posts,guest.week],[[],undefined])
  // Patch loads the game again after a sign-in.
  api.signedIn=true
  const again=new ShiftBook(),signed=new CloudSave(api,again,undefined,0)
  await signed.connect()
  await new Boards(api,again,signed,undefined,()=>monday).send()
  assert.deepEqual(api.values,{[bestShift]:750,[thisWeek]:750})
  assert.equal(items.has('zuta-smena.week.v1'),false)
}))
test('fares paid while Patch is out of reach are posted later, but not to another week',()=>withStorage(async()=>{
  const b=new ShiftBook(),api=patch(true),cloud=new CloudSave(api,b,undefined,0)
  await cloud.connect()
  let now=monday
  const boards=new Boards(api,b,cloud,undefined,()=>now)
  api.down=true
  b.credit(500,5)
  await boards.look()
  assert.equal(boards.best,undefined)
  api.down=false
  b.credit(100,5)
  await boards.send()
  assert.deepEqual(api.values,{[bestShift]:600,[thisWeek]:600})
  api.down=true
  b.credit(900,5)
  await settle()
  api.down=false;now+=7*864e5
  await boards.send()
  assert.deepEqual(api.values,{[bestShift]:1500,[thisWeek]:600})
}))
test('the leaderboard lists the drivers for everyone, and finds the player\'s own place',()=>withStorage(async()=>{
  const row=(rank:number,id:string,value:number)=>({rank,value,player:{id,name:id}})
  const guestApi=patch(false),book=new ShiftBook(),guest=new CloudSave(guestApi,book,undefined,0)
  await guest.connect()
  guestApi.entries=[row(1,'p2',900),row(2,'p1',500)]
  assert.deepEqual(await new Boards(guestApi,book,guest).page(bestShift),{entries:guestApi.entries,total:37,me:undefined})
  const api=patch(true),b=new ShiftBook(),cloud=new CloudSave(api,b,undefined,0)
  await cloud.connect()
  const boards=new Boards(api,b,cloud,undefined,()=>monday)
  api.entries=guestApi.entries
  assert.deepEqual((await boards.page(bestShift)).me,{rank:2,value:500},'on the list')
  // Off the end of the list, Patch is asked. The latest fare is posted first.
  api.entries=[row(1,'p2',900)]
  b.credit(300,5)
  assert.deepEqual((await boards.page(thisWeek)).me,{rank:4,value:300})
  api.total=1;api.values[bestShift]=0
  assert.equal((await boards.page(bestShift)).me,undefined,'all are listed, and the player is not among them')
  api.down=true
  await assert.rejects(boards.page(bestShift))
  assert.equal(new Boards(undefined,b,cloud).available,false)
}))
test('a test drive, and a page without boards, post nothing',()=>withStorage(async()=>{
  const b=new ShiftBook(),api=patch(true),cloud=new CloudSave(api,b,undefined,0)
  await cloud.connect()
  new Boards(api,b,cloud)
  new TestDrive().book.credit(5000,5)
  await settle()
  assert.deepEqual(api.posts,[])
  const {score,leaderboard,...older}=api
  const plain=new ShiftBook()
  for(const page of [undefined,older])await new Boards(page,plain,cloud).look()
  assert.equal(plain.onEarn,undefined)
}))
test('weeks turn over on Monday in UTC, across the new year too',()=>{
  const weeks=[[2026,11,20,23],[2026,11,21,0],[2027,0,3,23],[2027,0,4,0]].map(([y,m,d,h])=>isoWeek(Date.UTC(y,m,d,h)))
  assert.deepEqual(weeks,['2026-W51','2026-W52','2026-W53','2027-W01'])
})
test('the boards the game posts to are the ones set up on Patch',()=>{
  const stats=JSON.parse(readFileSync(new URL('../scripts/patch/stats.json',import.meta.url),'utf8')) as Record<string,string>[]
  assert.deepEqual(stats.map(s=>[s.key,s.order,s.keep,s.period,s.writes]),
    [[bestShift,'desc','best','none','players'],[thisWeek,'desc','sum','week','players']])
})
