import type * as T from 'three'
import type {Roads} from './geo'
import type {Palette} from './materials'
import {BridgeBoards} from './spans/signs'
import {preparePiers} from './spans/model'
import {ada} from './spans/ada'
import {branko,gazela,savski} from './spans/sava'
import {pancevo} from './spans/danube'
import {oldRail,newRail} from './spans/rail'
import {motorwaySigns} from './motorway/signs'

/** Main river spans stay visible outside the streaming radius of road tiles. */
export function addSpans(scene:T.Scene,roads:Roads,palette:Palette){
  preparePiers(roads)
  const boards=typeof document==='undefined'?null:new BridgeBoards()
  for(const build of [branko,savski,gazela,newRail,oldRail,ada,pancevo]){
    const m=build(roads)
    boards?.add(m)
    m.mount(scene,palette)
  }
  boards?.mount(scene,palette)
  if(boards)motorwaySigns(scene,roads,palette)
}
