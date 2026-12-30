import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,statSync} from 'node:fs'
import {Presenter,greetings,talks,shows,hosts,type Hosted} from '../src/dj'

const bands=Object.keys(hosts) as Hosted[]
const file=(url:string)=>'public/'+url.slice(2)
const source=readFileSync('src/radio.ts','utf8')
const songs:Record<Hosted,string[]>={
  narodna:source.match(/\.\/audio\/(?:narodna|radio\/folk)\/[\w-]+\.mp3/g)!,
  turbo:source.match(/\.\/audio\/radio\/turbo\/[\w-]+\.mp3/g)!,
  rap:source.match(/\.\/audio\/radio\/rap\/[\w-]+\.mp3/g)!
}

test('every song, greeting and piece of banter has a recorded clip',()=>{
  assert.deepEqual(bands.map(b=>songs[b].length),[14,11,11])
  for(const band of bands){
    const p=new Presenter()
    p.opening(band,songs[band][0],false)
    for(const song of songs[band])assert.ok(statSync(file(p.opening(band,song,true)!)).size>20000,song)
    const heard=new Set(Array.from({length:talks*2},()=>p.talk(band)))
    assert.equal(heard.size,talks+shows[band].length)
    for(const url of heard)assert.ok(statSync(file(url)).size>(url.includes('/show-')?250000:60000),url)
    for(let i=0;i<greetings;i++)assert.ok(statSync(file(new Presenter(()=>i/greetings).opening(band,'',false)!)).size>20000)
  }
})
test('segments take turns with banter, and each uses its whole pack before repeating',()=>{
  const p=new Presenter(),heard=Array.from({length:talks*80},()=>p.talk('rap'))
  assert.ok(heard.every((url,i)=>url.includes(i%2?'/talk-':'/show-')))
  for(const [kind,size] of [['show',shows.rap.length],['talk',talks]] as const){
    const said=heard.filter(url=>url.includes('/'+kind+'-'))
    for(let i=0;i+size<=said.length;i+=size)assert.equal(new Set(said.slice(i,i+size)).size,size)
    for(let i=1;i<said.length;i++)assert.notEqual(said[i],said[i-1])
  }
  // Each station keeps its own place.
  assert.match(p.talk('turbo'),/turbo\/show-/)
  assert.match(p.talk('rap'),/rap\/show-/)
  assert.match(p.talk('turbo'),/turbo\/talk-/)
})
test('winter jingles replace some banter but never a segment',()=>{
  const p=new Presenter(),heard=Array.from({length:12},()=>p.talk('narodna',true))
  assert.deepEqual(heard.map(url=>url.match(/show|talk|jingle-\d/)![0]),
    ['show','jingle-1','show','talk','show','jingle-2','show','talk','show','jingle-3','show','talk'])
  for(const url of heard)assert.ok(statSync(file(url)).size>60000)
})
test('the display names the segment on the air',()=>{
  const p=new Presenter()
  assert.equal(p.title('narodna','./audio/radio/dj/narodna/show-4.mp3'),'Mali oglasi')
  assert.equal(p.title('rap','./audio/radio/dj/rap/talk-4.mp3'),hosts.rap)
})
test('a station greets once and a skipped song is introduced once',()=>{
  const p=new Presenter(),[a,b]=songs.turbo
  assert.match(p.opening('turbo',a,false)!,/turbo\/hello-/)
  assert.match(p.opening('turbo',b,false)!,/intro-uplata/)
  assert.equal(p.opening('turbo',b,false),undefined)
  assert.match(p.opening('turbo',b,true)!,/intro-uplata/)
  assert.match(p.opening('rap',songs.rap[0],false)!,/rap\/hello-/)
})
