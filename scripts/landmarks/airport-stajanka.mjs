// Remote stands on Apron B, opposite the terminal.
import {parked} from './airport-hangar-kit.mjs'
export const site=[-13055,-945]
export default function apron(m){
  const yaw=1.0143+Math.PI
  ;[[-96,'atr','serbia'],[-58,'atr','serbia'],[-14,'a320','yellow'],[34,'a319','serbia'],[86,'a320','green']].forEach(([t,type,col])=>parked(m,site,-2,t,yaw,type,col))
}
