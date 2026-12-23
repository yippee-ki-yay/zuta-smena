import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Course} from '../src/traffic'
import {stopLine} from '../src/pavement'
import {random} from '../src/geo'
import {roads} from './roads'

test('Braće Jugovića traffic obeys right, shared and left arrows approaching Francuska',()=>{
  const seg=roads.byId.get(676055081)!.segments[1]
  assert.equal(seg.road.turns,'left|left;through|right')
  const exits=[new Set([508373018]),new Set([56693126,1157414120]),new Set([1157414120])]
  for(const [lane,want] of exits.entries()){
    const choices=new Set<number>()
    for(let seed=1;seed<=160;seed++){
      const route=new Course(roads,seg,.5,false,lane,random(seed),false)
      choices.add(route.line[2].path.seg.road.id)
    }
    assert.deepEqual(choices,want)
  }
  const setback=stopLine(seg.b,seg)
  assert.ok(setback>=5&&setback<5.5,'the lead car must leave the box clear')
})

test('a left turn at Kneza Miloša exits via a through lane instead of circling the intersection',()=>{
  const entry=roads.byId.get(150899574)!.segments[0]
  for(let seed=1;seed<=160;seed++){
    const route=new Course(roads,entry,.4,false,3,random(seed),false)
    const turn=route.line.slice(2,5).map(point=>[point.path.seg.road.id,point.lane])
    assert.deepEqual(turn,[[289953739,3],[365056147,1],[197158264,1]])
  }
})

test('a sharp turn into the shared lane from Svetozara Markovića needs no arrow tags',()=>{
  const entry=roads.byId.get(392188660)!.segments[0]
  const route=new Course(roads,entry,.45,false,0,random(73),false)
  const turn=route.line.find(p=>p.path.seg.road.id===674384714)
  assert.ok(turn?.path.rev)
  assert.equal(turn.path.seg.road.lanes,1)
  assert.equal(turn.lane,0)
})
