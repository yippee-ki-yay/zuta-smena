import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,statSync} from 'node:fs'
import {Presenter,greetings,talks,hosts,type Hosted} from '../src/dj'

const bands=Object.keys(hosts) as Hosted[]
const file=(url:string)=>'public/'+url.slice(2)
const source=readFileSync('src/radio.ts','utf8')
const songs:Record<Hosted,string[]>={
  narodna:source.match(/\.\/audio\/(?:narodna|radio\/folk)\/[\w-]+\.mp3/g)!,
  turbo:source.match(/\.\/audio\/radio\/turbo\/[\w-]+\.mp3/g)!,
  rap:source.match(/\.\/audio\/radio\/rap\/[\w-]+\.mp3/g)!
}

test('every song, greeting and piece of banter has a recorded clip',()=>{
  assert.deepEqual(bands.map(b=>songs[b].length),[10,7,7])
  for(const band of bands){
    const p=new Presenter()
    p.opening(band,songs[band][0],false)
    for(const song of songs[band])assert.ok(statSync(file(p.opening(band,song,true)!)).size>20000,song)
    for(let i=0;i<talks;i++)assert.ok(statSync(file(p.talk(band))).size>60000)
    for(let i=0;i<greetings;i++)assert.ok(statSync(file(new Presenter(()=>i/greetings).opening(band,'',false)!)).size>20000)
  }
})
test('banter uses the whole pack before repeating, and never twice in a row',()=>{
  const p=new Presenter(),heard=Array.from({length:talks*40},()=>p.talk('rap'))
  for(let i=0;i<heard.length;i+=talks)assert.equal(new Set(heard.slice(i,i+talks)).size,talks)
  for(let i=1;i<heard.length;i++)assert.notEqual(heard[i],heard[i-1])
})
test('a station greets once and a skipped song is introduced once',()=>{
  const p=new Presenter(),[a,b]=songs.turbo
  assert.match(p.opening('turbo',a,false)!,/turbo\/hello-/)
  assert.match(p.opening('turbo',b,false)!,/intro-nedostupan/)
  assert.equal(p.opening('turbo',b,false),undefined)
  assert.match(p.opening('turbo',b,true)!,/intro-nedostupan/)
  assert.match(p.opening('rap',songs.rap[0],false)!,/rap\/hello-/)
})
