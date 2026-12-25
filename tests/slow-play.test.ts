import assert from 'node:assert/strict'
import {test} from 'node:test'
import {SlowPlay} from '../src/render/slow-play'

const run=(play:SlowPlay,seconds:number,fps:number,lowest=true)=>{
  for(let i=0;i<seconds*fps;i++)play.observe(1000/fps,lowest)
}
const warm=()=>{const play=new SlowPlay();run(play,31,60,false);return play}

test('a game that crawls is offered Economy only after 20 seconds in a row',()=>{
  const play=warm()
  run(play,17,5)
  assert.equal(play.offer,false)
  run(play,6,5)
  assert.equal(play.offer,true)
})

test('a playable frame rate never brings the offer up',()=>{
  for(const fps of [18,25,30,60]){
    const play=warm()
    run(play,600,fps)
    assert.equal(play.offer,false,fps+' frames a second')
  }
})

test('loading at the start does not count',()=>{
  const play=new SlowPlay()
  run(play,29,5)
  assert.equal(play.offer,false)
  run(play,120,30)
  assert.equal(play.offer,false)
})

test('a slow spell that ends or is broken by a menu starts the count again',()=>{
  const play=warm()
  for(let i=0;i<5;i++){run(play,15,5);run(play,5,30)}
  assert.equal(play.offer,false)
  for(let i=0;i<5;i++){run(play,15,5);play.idle()}
  assert.equal(play.offer,false)
})

test('long stalls between good frames are not a slow game',()=>{
  const play=warm()
  for(let i=0;i<60;i++){play.observe(1500,true);run(play,.5,30)}
  assert.equal(play.offer,false)
})

test('the resolution goes down before anyone is asked',()=>{
  const play=warm()
  run(play,120,5,false)
  assert.equal(play.offer,false)
})

test('the offer goes away by itself when the game picks up',()=>{
  const play=warm()
  run(play,25,5)
  assert.equal(play.offer,true)
  play.idle()
  assert.equal(play.offer,true)
  run(play,6,40)
  assert.equal(play.offer,true)
  run(play,8,40)
  assert.equal(play.offer,false)
})
