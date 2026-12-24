/**
 * Brightness of the roof sign's bulb. `night` is the scene's own darkness,
 * 0 in the afternoon, .15 at golden hour and 1 at night, so the sign follows
 * the same fade as the street. The same bulb reads brighter after dark.
 */
export function signGlow(free:boolean,night:number){
  if(!free)return .055
  const k=Math.min(1,Math.max(0,night))
  return k<.15?.78+1.6*k:1.02+.48*(k-.15)/.85
}
