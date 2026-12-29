import type {BufferAttribute} from 'three'

/** Only the occupied prefix changes. Discard pending ranges from skipped draws. */
export function upload(attribute:BufferAttribute,count:number){
  attribute.clearUpdateRanges()
  if(count){
    attribute.addUpdateRange(0,count*attribute.itemSize)
    attribute.needsUpdate=true
  }
}
