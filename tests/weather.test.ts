import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {Weather} from '../src/weather'
import {RainGlass} from '../src/wipers'
import {roads} from './roads'

test('clouds precede showers and the wet road outlasts the wipers',()=>{
  const w=new Weather(()=>.5)
  w.advance(40)
  assert.equal(w.rain,0)
  assert.equal(w.wet,0)
  assert.ok(w.clouds>0&&!w.headlights)
  w.advance(14)
  assert.ok(w.headlights&&w.rain===0)
  w.advance(5)
  assert.ok(w.rain>w.wet&&w.wet>0)
  w.advance(30)
  assert.ok(w.wet>.9&&w.clouds===1&&w.rain>.5)
  w.advance(52)
  assert.ok(w.wet>.9&&w.rain===0&&w.headlights)
  w.advance(36)
  assert.ok(w.wet>0&&w.wet<.6&&!w.headlights)
  assert.equal(w.clouds,0)
  w.advance(40)
  assert.equal(w.wet,0)
})

test('the forecast repeats with clear intervals and no sharp jumps',()=>{
  for(const value of [0,.42,.9999]){
    const w=new Weather(()=>value)
    let previous=[0,0,0],first=0,showers=0,dry=0
    for(let step=1;step<=3600*10;step++){
      w.advance(.1)
      const values=[w.clouds,w.rain,w.wet]
      for(const [i,x] of values.entries()){
        assert.ok(x>=0&&x<=1)
        assert.ok(Math.abs(x-previous[i])<.024)
      }
      if(w.rain>0&&!previous[1]){
        if(!first)first=step*.1
        else assert.ok(dry>=690,'expected a dry interval')
        showers++
        dry=0
      }
      if(!w.wet)dry++
      previous=values
    }
    assert.ok(first>=45&&first<=65.1)
    assert.ok(showers>=9)
  }
})

test('simulation time alone determines the weather',()=>{
  const forecast=()=>{
    let n=0
    return new Weather(()=>[.83,.22,.54,.12,.69][n++%5])
  }
  const a=forecast(),b=forecast()
  for(let i=0;i<135;i++){
    a.advance(10)
    for(let j=0;j<600;j++)b.advance(1/60)
    for(const k of ['clouds','rain','wet'] as const)assert.ok(Math.abs(a[k]-b[k])<1e-8)
    const snapshot=[a.rain,a.wet,a.clouds]
    for(const dt of [0,-10,NaN,Infinity])a.advance(dt)
    assert.deepEqual([a.rain,a.wet,a.clouds],snapshot)
  }
})

test('Terazije tunnel stays dry while its street above and Branko’s bridge lose grip',()=>{
  const prev=roads.wet
  try{
    for(const wet of [0,.35,.92,1]){
      roads.wet=wet
      const expected=1-.28*wet
      // Two decks at one horizontal coordinate, then the open river span.
      const x=40.057,z=-470.272
      const tunnel=roads.ground(x,z,107.42)
      const above=roads.ground(x,z,roads.land.at(x,z))
      const bridge=roads.ground(-1153.02,-522.355,85.12)
      assert.ok(above.y>tunnel.y+5)
      assert.equal(tunnel.grip,1)
      assert.equal(above.grip,expected)
      assert.equal(bridge.grip,expected)
    }
  }finally{roads.wet=prev}
})

test('automatic wipers pause longer in drizzle, finish their stroke and park',()=>{
  function interval(intensity:number){
    const blade=()=>new T.Mesh(new T.PlaneGeometry(.08,.04))
    const arms=[blade(),blade(),blade()]
    const glass=blade(),side=blade()
    const drops=new RainGlass(glass,side,arms,{value:1})
    const frame=(amount:number)=>drops.update(1/60,amount,false,0,true)
    let n=0
    do{frame(intensity);n++}while(drops.phase>0&&n<600)
    assert.ok(n>90&&n<600)
    for(let i=0;i<32;i++)frame(intensity)
    assert.ok(drops.phase>.2)
    for(let i=0;i<12*60;i++)frame(0)
    assert.equal(drops.phase,0)
    assert.equal(glass.children[0].visible,false)
    assert.equal(side.children[0].visible,false)
    const rest=new T.PlaneGeometry(.08,.04).getAttribute('position')
    for(const arm of arms)assert.deepEqual(arm.geometry.getAttribute('position').array,rest.array)
    drops.dispose()
    return n
  }
  assert.ok(interval(.16)>interval(.89)*2)
})
