import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readdirSync,readFileSync} from 'node:fs'
import {Shouting,criesOf,remarksOf,streetVoice,streetVoices} from '../src/audio/bystanders'
import cast from '../src/taxi/cast.json'
import words from '../src/people/shouts.json'

const recorded=(folder:string)=>new Set(readdirSync(new URL('../public/audio/'+folder,import.meta.url)).map(f=>f.replace('.mp3','')))
test('every shout that can come up is recorded, and nothing else is',()=>{
  const wanted=streetVoices.flatMap(who=>[...criesOf(who),...remarksOf(who)])
  assert.deepEqual([...recorded('street')].sort(),wanted.sort())
  // Every remark has a man and a woman to say it.
  for(const key of Object.keys(words.remarks))for(const sex of ['f','m'])assert.ok(wanted.some(c=>c===sex+'-'+key||c===sex+'2-'+key),key)
})
test('nobody repeats a remark until the others have been heard',()=>{
  let n=0
  const s=new Shouting(()=>(n=(n*16807+11)%2147483647)/2147483647)
  for(const who of streetVoices){
    const own=remarksOf(who),fresh=new Shouting(()=>.4),said=own.map(()=>fresh.next(who).remark)
    assert.equal(new Set(said).size,own.length)
  }
  // Whoever is hit, two people in a row never say the same thing.
  let last=''
  for(let i=0;i<200;i++){
    const who=streetVoice({female:i%3>0,seed:i*7}),{cry,remark}=s.next(who)
    assert.ok(criesOf(who).includes(cry)&&remarksOf(who).includes(remark))
    const line=remark.split('-')[1]
    assert.notEqual(line,last);last=line
  }
})
test('every line and sound of the five riders is recorded under the name the game asks for',()=>{
  for(const line of Object.keys(cast)){
    const file=new URL('../public/audio/dialogue/'+line+'.mp3',import.meta.url)
    assert.ok(existsSync(file),line)
    assert.ok(readFileSync(file).length>2000,line)
  }
})
