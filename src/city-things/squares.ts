import {random,type Heights} from '../geo'
import type {Builder,P} from '../mesh'

type Placement=[x:number,z:number,yaw:number]
// Set the seats back from the footpaths on Terazijska terasa. The back
// of each bench faces the lawn, leaving the paths and stairs open.
export const terrace:Placement[]=[]
for(const [x,z,u,v,side] of [
  [-130,-373,-112,-379,1],[-112,-379,-66,-364,1],[-57,-360,-34,-378,1],
  [-113,-355,-97,-321,-1],[-104,-360,-82,-338,-1],[-97,-321,-76,-328,-1],
  [-120,-313,-100,-272,-1]
]){
  const a=Math.atan2(v-z,u-x),count=Math.round(Math.hypot(u-x,v-z)/16)
  for(let i=0;i<count;i++){
    const t=(i+.5)/count
    terrace.push([x+(u-x)*t-Math.sin(a)*side*2.1,z+(v-z)*t+Math.cos(a)*side*2.1,a+(side>0?Math.PI:0)])
  }
}

// Alternating lanterns beside the pedestrian axis. Include both entrances
// from Terazije and the square, where there is no road to seed lamps.
export const promenade:Placement[]=[]
for(const [x,z,u,v] of [[-6,-544,-55,-647],[-55,-647,-233,-854],[-233,-854,-278,-898],
  [-278,-898,-440,-1032],[-440,-1032,-532,-1117],[41,-630,17,-657],[17,-657,-37,-609],[-2,-680,-50,-637],[11,-520,-6,-544]]){
  const a=Math.atan2(v-z,u-x),count=Math.round(Math.hypot(u-x,v-z)/16)
  for(let i=0;i<count;i++){
    const t=(i+.5)/count,off=i%2?3.6:-3.6
    promenade.push([x+(u-x)*t-Math.sin(a)*off,z+(v-z)*t+Math.cos(a)*off,a])
  }
}

// The two promenades meet at Proleće. Alternate sides and leave the
// crossing itself free. Continue down to the paths on Topličin venac.
export const prolece:Placement[]=[]
for(const [x,z,u,v,off] of [
  [-445,-754,-397,-798,3.2],[-386,-808,-333,-854,3.1],[-333,-854,-278,-898,3.1],
  [-390,-807,-425,-875,2.8],[-425,-875,-456,-938,2.6],
  [-400,-795,-400,-763,2.1],[-399,-784,-359,-713,2.2],[-417,-751,-377,-731,2.1],
  [-440,-750,-405,-708,5.2]
]){
  const a=Math.atan2(v-z,u-x),n=Math.round(Math.hypot(u-x,v-z)/15)
  for(let i=0;i<n;i++){
    const t=(i+.5)/n,d=off*(i%2?1:-1)
    prolece.push([x+(u-x)*t-Math.sin(a)*d,z+(v-z)*t+Math.cos(a)*d,a])
  }
}

// Park Ćirila i Metodija spans four tiles. Keep the paths, stairs and
// entrances to the underground station open. Seats face the path.
export const vukSeats:Placement[]=[],vukLights:Placement[]=[]
for(const [x,z,u,v,side] of [
  [1476,485,1436,527,-1],[1476,485,1521,550,1],[1479,522,1459,560,1],
  [1479,522,1536,607,-1],[1516,553,1457,604,1],[1457,604,1530,658,-1],
  [1443,594,1444,555,-1],[1484,624,1520,583,1],[1412,579,1439,597,-1]
]){
  const a=Math.atan2(v-z,u-x),n=Math.round(Math.hypot(u-x,v-z)/19)
  for(let i=0;i<n;i++){
    const t=(i+.5)/n,dx=Math.cos(a),dz=Math.sin(a)
    const px=x+(u-x)*t-dz*side*2.25,pz=z+(v-z)*t+dx*side*2.25
    vukSeats.push([px,pz,a+(side>0?Math.PI:0)])
    vukLights.push([px+dx*3.7,pz+dz*3.7,a])
  }
}

// Autokomanda. Two crescents of flowers and evergreen shrubs around
// the tram reservation. Keep the centre open for both tracks.
const cx=461.2,cz=2488.1
export const islandLights:Placement[]=[]
for(let i=0;i<6;i++){
  const a=i*Math.PI/3-.52
  islandLights.push([cx+19*Math.cos(a),cz+19*Math.sin(a),a])
}
export function islandBeds(m:Builder,land:Heights){
  const rng=random(881442249)
  for(const side of [-1,1]){
    const at=(angle:number,r:number,h:number):P=>{
      const x=cx+side*r*Math.cos(angle),z=cz+side*r*Math.sin(angle)
      return [x,land.at(x,z)+h,z]
    }
    // Low dark foliage, with a band of red and cream flowers outside.
    for(let i=0;i<13;i++){
      const a=-1.55+i*.16,r=12.8+rng()*.65
      const [x,y,z]=at(a,r,0),h=.82+rng()*.78
      m.tube([x,y-.1,z],[x,y+h*.67,z],1.05,0x375332,8,1.3)
      m.tube([x,y+h*.67,z],[x,y+h,z],1.3,i%2?0x587338:0x496733,8,.01)
    }
    const colors=[0xab3040,0xcc4445,0x95283b,0x62773b,0xe9d6a0]
    const row=(i:number)=>Array.from({length:9},(_,j)=>at(-1.64+i*.025,14.2+j*.34,
      j===0||j===8||i===0||i===83?.025:.23+rng()*.19))
    let prev=row(0)
    for(let i=1;i<=83;i++){
      const next=row(i)
      for(let j=0;j<8;j++)m.quad(prev[j],next[j],next[j+1],prev[j+1],
        j===0||j===7?0x516633:j>=5?colors[4]:colors[Math.floor(rng()*4)])
      prev=next
    }
  }
}
