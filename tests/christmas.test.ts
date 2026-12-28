import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import * as T from 'three'
import {Weather} from '../src/weather'
import {look} from '../src/people/ensemble'
import {Fabric} from '../src/people/model'
import {comingYear,season,setSeason,snowCover} from '../src/winter/season'
import {Snowfall} from '../src/winter/snowfall'
import {Santa,team} from '../src/winter/santa'
import type {Palette} from '../src/materials'
import type {Collider} from '../src/physics'
import {roads} from './roads'

test('New Year mode is off until the player picks it, whatever the date',()=>{
  assert.equal(season.on,false)
  const menu=readFileSync('src/menu.ts','utf8')
  assert.match(menu,/defaults:Preferences=\{.*newYear:false\}/)
  assert.doesNotMatch(readFileSync('src/winter/season.ts','utf8'),/getDate/)
  assert.equal(comingYear(new Date(2026,11,5)),2027)
  assert.equal(comingYear(new Date(2027,0,9)),2027)
})

test('lamps and flakes keep their size in the reflection around the taxi',()=>{
  // A cube camera draws upside down, so its vertical scale is negative. Without
  // abs() the lamps came out thousands of times too bright in the paint and trim.
  const eye=new T.CubeCamera(.18,244,new T.WebGLCubeRenderTarget(8))
  assert.ok((eye.children[0] as T.PerspectiveCamera).projectionMatrix.elements[5]<0)
  for(const f of ['lights','snowfall']){
    const src=readFileSync('src/winter/'+f+'.ts','utf8')
    assert.ok(src.includes('abs(projectionMatrix[1][1])'),f)
    assert.equal(src.split('projectionMatrix[1][1]').length,src.split('abs(projectionMatrix[1][1])').length,f)
  }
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
    // Switched on in the rain, the last of the water does not add to the snow.
    const snowy=above()
    roads.wet=1
    assert.equal(above(),snowy)
  }finally{roads.snow=roads.wet=0}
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

const wall=(x1:number,z1:number,x2:number,z2:number,top:number):Collider[]=>[{kind:'wall',id:'w',x1,z1,x2,z2,y:100,height:top-100,thickness:.16}]
const box=(r:number,top:number)=>[...wall(-r,-r,r,-r,top),...wall(r,-r,r,r,top),...wall(r,r,-r,r,top),...wall(-r,r,-r,-r,top)]
test('Santa is seen over a low house or beside a tall one, not through it',()=>{
  const palette={time:{value:0},night:{value:0}} as unknown as Palette,from={x:0,y:100,z:0}
  const sees=(walls:Collider[])=>new Santa(palette,()=>100,()=>walls).sees(from,300,0,160)
  assert.ok(sees([]));assert.ok(sees(wall(50,-20,50,20,108)));assert.ok(sees(wall(50,3,50,40,130)))
  assert.ok(!sees(wall(50,-20,50,20,130)))
})

test('Santa crosses the sky now and then, over the houses and never through a tower',()=>{
  const palette={time:{value:0},night:{value:0}} as unknown as Palette,from={x:0,y:100,z:0,heading:1}
  let tower=100,seed=.1
  const santa=new Santa(palette,()=>100,()=>wall(-500,-500,500,-500,tower),()=>seed=(seed*7.13+.31)%1)
  const step=(seconds:number,open=true)=>{for(let i=0;i<seconds*10;i++)santa.update(.1,from,open)}
  assert.equal(team.length,9)
  step(60,false);assert.ok(!santa.flying,'nobody sees him from a tunnel')
  assert.ok(new Santa(palette,()=>100,()=>[]).launch(from))
  assert.ok(!new Santa(palette,()=>100,(x,z)=>Math.hypot(x,z)<40?box(20,125):[]).launch(from),'the first time he waits for open sky')
  tower=260;step(20);assert.ok(!santa.flying,'a tower stands in the way')
  tower=100;step(.4);assert.ok(santa.flying&&santa.root.visible,'the first flight comes at once')
  let low=Infinity,near=Infinity,flight=0
  while(santa.flying&&flight<100){step(.1);flight+=.1;if(santa.flying){low=Math.min(low,santa.root.position.y);near=Math.min(near,santa.root.position.length())}}
  assert.ok(flight>15&&flight<20,`${flight}`);assert.ok(low>140,`${low}`);assert.ok(near<360,`${near}`)
  assert.equal(santa.root.visible,false)
  step(70);assert.ok(!santa.flying,'he takes his time')
  let more=0
  while(!santa.flying&&more<100){step(.1);more+=.1}
  assert.ok(more<85,`${more}`)
  santa.stop();assert.equal(santa.root.visible,false)
  step(.1);assert.ok(santa.flying,'and again when the mode is switched on again')
})

test('the sky follows the switch at once, while the game stands still',()=>{
  const w=new Weather(()=>.5)
  w.advance(w['duration']/2+50)
  const rain=w.rain
  assert.ok(rain>.3&&!w.snow)
  w.winter=true;w.refresh();assert.ok(w.snow>=.5);assert.equal(w.rain,0);assert.equal(w.wet,0)
  w.winter=false;w.refresh();assert.equal(w.snow,0);assert.equal(w.rain,rain)
  // The start screen draws, but nothing drives there. The flakes belong to the drawing.
  const src=readFileSync('src/main.ts','utf8'),draw=src.slice(src.indexOf('function render('),src.indexOf('view.draw()'))
  assert.match(draw,/effects\.fall\(dt,rain,snow/)
})
