// The half of pier C next to the hall.
import {C_EAST,shell,gates,roof,stand} from './airport-terminal-kit.mjs'
export const site=[-13436,-1272]
export default function pier(m){
  const hall=shell(m,site,C_EAST,11.6,(w,g,i)=>gates(m,w,g,i))
  roof(m,site,hall,[[-12150,6020,14,6,2.4],[-12105,6020,9,7,2],[-12060,6020,16,6,2.6],[-12010,6012,10,8,2.2]])
  // Fingers of the pier stand 86 m apart.
  stand(m,site,-12131,6000,'e','a319','serbia',[-12112,6004])
  stand(m,site,-12086,6000,'e','a320','serbia',[-12068,6026])
  stand(m,site,-12040,6000,'e','a320','green',[-12023,6022])
}
