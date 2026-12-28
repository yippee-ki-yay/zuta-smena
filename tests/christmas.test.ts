import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {Weather} from '../src/weather'
import {look} from '../src/people/ensemble'
import {Fabric} from '../src/people/model'
import {comingYear,festive,preferred,season,setSeason,snowCover} from '../src/winter/season'
import {Snowfall} from '../src/winter/snowfall'
import {roads} from './roads'

test('the season runs from the first of December to the Orthodox New Year',()=>{
  const on=(m:number,d:number)=>festive(new Date(2026,m,d,12))
  assert.deepEqual([on(10,30),on(11,1),on(11,31),on(0,1),on(0,14),on(0,15),on(6,1)],[false,true,true,true,true,false,false])
  assert.equal(comingYear(new Date(2026,11,5)),2027)
  assert.equal(comingYear(new Date(2027,0,9)),2027)
})

test('the calendar decides until the player does',()=>{
  const december=new Date(2026,11,20),july=new Date(2026,6,1)
  assert.deepEqual(preferred({},december),{christmasPicked:false,christmas:true})
  assert.equal(preferred({christmas:true},july).christmas,false,'a value nobody chose follows the date')
  for(const christmas of [true,false])for(const date of [december,july])
    assert.deepEqual(preferred({christmas,christmasPicked:true},date),{christmasPicked:true,christmas})
})

test('winter turns every shower into snow and leaves the other seasons alone',()=>{
  const winter=new Weather(()=>.5),plain=new Weather(()=>.5)
  winter.winter=true
  let most=0,least=1
  for(let i=0;i<300;i++){
    winter.advance(1);plain.advance(1)
    assert.equal(winter.rain,0);assert.equal(winter.wet,0);assert.equal(plain.snow,0)
    most=Math.max(most,winter.snow);least=Math.min(least,winter.snow)
  }
  assert.ok(least>=.3&&most>.8&&most<=1,`${least} to ${most}`)
})

test('snow is slippery, worse off the road, and stays out of the tunnel',()=>{
  const x=40.057,z=-470.272
  const above=()=>roads.ground(x,z,roads.land.at(x,z)).grip,below=()=>roads.ground(x,z,107.42).grip
  const dry=above()
  try{
    roads.snow=1
    assert.ok(above()<dry-.25&&above()>.5,`${above()}`)
    assert.equal(below(),1)
  }finally{roads.snow=0}
  assert.equal(above(),dry)
})

test('some of the crowd put on a Santa hat, in the season only',()=>{
  const share=()=>{
    let n=0
    for(let seed=1;seed<=800;seed++)if(look(seed).colors[Fabric.Tip*4+3])n++
    return n/800
  }
  const before=[...look(77).colors]
  assert.equal(share(),0)
  try{
    setSeason(true)
    assert.equal(snowCover.value,1);assert.ok(season.on)
    assert.ok(Math.abs(share()-.3)<.06,`${share()}`)
  }finally{setSeason(false)}
  assert.equal(snowCover.value,0);assert.equal(share(),0)
  assert.deepEqual([...look(77).colors],before,'the everyday crowd is the same afterwards')
})

test('no flakes are drawn without snow',()=>{
  const s=new Snowfall()
  s.update(.016,0,true);assert.equal(s.points.visible,false)
  s.update(.016,.5,true);assert.equal(s.points.visible,true)
  s.points.geometry.dispose()
})

test('the Christmas station has all its recordings',()=>{
  const src=readFileSync('src/radio.ts','utf8'),files=[...src.matchAll(/\.\/audio\/winter\/([a-z-]+\.mp3)'}/g)].map(m=>m[1])
  assert.equal(files.length,3)
  for(const f of [...files,'jingle-1.mp3','jingle-2.mp3','jingle-3.mp3'])assert.ok(existsSync('public/audio/winter/'+f),f)
})
