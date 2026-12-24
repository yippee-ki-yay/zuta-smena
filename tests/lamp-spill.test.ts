import test from 'node:test'
import assert from 'node:assert/strict'
import {LampSpill} from '../src/render/lamp-spill'
import {lampHeader,lampPool,lampCandela} from '../src/lighting'
import {signGlow} from '../src/taxi/sign'

const lamps={uniforms:{lampLight:{value:null},lampOrigin:{value:null}}}
const night={value:1}
const spill=()=>new LampSpill({lamps,night} as never)
const body='void main(){vec3 outgoingLight=vec3(0.);\n#include <opaque_fragment>\n}'
const program=(fragmentShader:string,taxi=true)=>({uniforms:taxi?{worldToTaxi:{value:null}}:{},fragmentShader,vertexShader:''}) as never as
  {uniforms:Record<string,{value:unknown}>,fragmentShader:string,vertexShader:string}

test('cars, trams and people get the street-lamp lookup once, ahead of the final colour',()=>{
  const s=spill(),p=program(body)
  s.inject(p as never)
  assert.equal(p.uniforms.lampLight,lamps.uniforms.lampLight)
  assert.equal(p.uniforms.lampOrigin,lamps.uniforms.lampOrigin)
  assert.equal(p.uniforms.spillNight,night)
  assert.equal(p.uniforms.spillGain,s.gain)
  assert.equal(s.gain.value,1)
  assert.equal(p.fragmentShader.split('#include <opaque_fragment>').length,2)
  assert.ok(p.fragmentShader.indexOf('outgoingLight+=material.diffuseColor*pool')<p.fragmentShader.indexOf('#include <opaque_fragment>'))
  assert.ok(p.fragmentShader.indexOf('vec3 lampSpill(vec3 point)')<p.fragmentShader.indexOf('void main'))
  assert.match(p.fragmentShader,/uniform float spillNight,spillGain;/)
  // The real lamps' fade is measured against the strength CityLighting gives them.
  assert.ok(p.fragmentShader.includes(`pointLights[i].color.r/(${lampCandela}.*spillNight)`))
})
test('the street, trees and landmarks keep their own lamp lookup and are not lit twice',()=>{
  const own=lampHeader+body.replace('#include','outgoingLight+=streetPool(vec3(0.));\n#include')
  const p=program(own)
  spill().inject(p as never)
  assert.equal(p.fragmentShader,own)
  assert.equal(p.uniforms.spillGain,undefined)
})
test('materials without the taxi frame or a final colour step are left alone',()=>{
  const bare=program(body,false)
  spill().inject(bare as never)
  assert.equal(bare.fragmentShader,body)
  const depth=program('void main(){}')
  spill().inject(depth as never)
  assert.equal(depth.fragmentShader,'void main(){}')
})
test('the shared lookup reads darkness from the uniform its caller names',()=>{
  assert.match(lampHeader,/vec3 streetPool\(vec3 point\)\{\s*if\(night<\.015\)/)
  const other=lampPool('lampSpill','spillNight')
  assert.match(other,/vec3 lampSpill\(vec3 point\)\{\s*if\(spillNight<\.015\)/)
  assert.doesNotMatch(other,/[^l]night[<*]/)
  assert.equal(other.replaceAll('lampSpill','streetPool').replaceAll('spillNight','night'),lampHeader)
})
test('the lamp light fades out under cover and returns in the open, within a second',()=>{
  const s=spill()
  for(let i=0;i<12;i++)s.shelter(true,.05)
  assert.equal(s.gain.value,0)
  s.shelter(true,.05)
  assert.equal(s.gain.value,0)
  s.shelter(false,.1)
  assert.ok(s.gain.value>0&&s.gain.value<1)
  for(let i=0;i<12;i++)s.shelter(false,.05)
  assert.equal(s.gain.value,1)
})
test('the roof sign is lit only while free, brighter after dark, and never steps as dusk falls',()=>{
  for(const night of [0,.15,.5,1])assert.equal(signGlow(false,night),.055)
  assert.ok(Math.abs(signGlow(true,0)-.78)<1e-9)
  assert.ok(Math.abs(signGlow(true,.15)-1.02)<1e-9)
  assert.ok(Math.abs(signGlow(true,1)-1.5)<1e-9)
  let last=signGlow(true,0)
  for(let k=1;k<=200;k++){
    const now=signGlow(true,k/200)
    assert.ok(now>=last&&now-last<.02,`step at ${k/200}`)
    last=now
  }
  assert.equal(signGlow(true,-1),signGlow(true,0))
  assert.equal(signGlow(true,3),signGlow(true,1))
})
