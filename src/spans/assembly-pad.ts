import {inRing,rings,type RawSurface,type Shape} from '../geo'

// Shared positions for the model and its baked contact occlusion.
export const yardAngle=.1631
export const stocks=[[-1172,-378,6],[-1176,-339,7],[-1185,-292,7],[-1191,-249,5],[-1200,-196,6]]
export const cranes=[[-1129,-347,-1.68,26,41,0xdda135],[-1146,-244,-1.31,31,33,0xd98437]]
export const offices=Array.from({length:6},(_,i)=>[-1170+i*4.45,-446])
export const stores=Array.from({length:7},(_,i)=>[-1170+i*4.13,-409])

// OSM way 568798322 occupies the left bank between the two bridges.
// Use the original clipped polygon rather than painting over the river.
// The lower blue band selects the works surface on this tile only.
export function assemblyPad(ctx:OffscreenCanvasRenderingContext2D,areas:RawSurface[2],ox:number,oz:number,path:(ctx:OffscreenCanvasRenderingContext2D,shape:Shape)=>void){
  if(ox!==-1536||oz!==-512)return
  const site=areas.find(([type,shape])=>type===5&&inRing((-1110-ox)*10,(-348-oz)*10,rings(shape)[0]))
  if(!site)return
  ctx.save()
  path(ctx,site[1]);ctx.clip('evenodd')
  ctx.translate(-ox,-oz)
  ctx.fillStyle='#d9da4c'
  ctx.fillRect(-1233,-511,188,385)
  const line=(points:number[],w:number,color:string)=>{
    ctx.beginPath();ctx.moveTo(points[0],points[1])
    for(let i=2;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1])
    ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke()
  }
  // Access ways 75214597, 953581505 and Obala jasenovačkih žrtava.
  const route=[-1093,-453,-1093,-427,-1097,-350,-1107,-275,-1126,-180,-1136,-135]
  const edge=[-1056,-473,-1056,-433,-1060,-348,-1064,-315,-1071,-274,-1081,-223,-1100,-142]
  line(route,9,'#75ed4c');line(route,6.4,'#378b4c')
  line(edge,4.8,'#96ff4c');line(edge,3.6,'#5dae4c')
  const west=[-1178,-461,-1179,-415,-1189,-302,-1209,-171,-1168,-151,-1132,-151]
  const access=[-1130,-443,-1122,-400,-1123,-332,-1147,-206,-1156,-160]
  for(const track of [west,access,[-1181,-433,-1126,-433,-1055,-447],[-1185,-320,-1125,-314],[-1199,-220,-1146,-211]]){
    line(track,9,'#98934c');line(track,6.9,'#83b74c')
    for(const x of [-1.26,1.26]){
      const horizontal=Math.abs(track.at(-2)!-track[0])>Math.abs(track.at(-1)!-track[1])
      line(track.map((u,i)=>u+(i%2===+horizontal?x:0)),.74,'#85684c')
    }
  }
  // Static indirect occlusion under the prefabricated span on trestles.
  const bed=[-1079,-423,-1118,-186]
  for(const [width,alpha] of [[43,'22'],[38,'33'],[34,'54'],[27,'64']] as const)line(bed,width,'#62394c'+alpha)
  function shade(x:number,z:number,w:number,d:number,yaw:number){
    ctx.save()
    ctx.translate(x,z);ctx.rotate(yaw)
    for(const [size,alpha] of [[1.55,'30'],[.81,'57'],[.32,'9c']] as const){
      ctx.fillStyle='#41294c'+alpha
      ctx.fillRect(-w*.5-size,-d*.5-size,w+size*2,d+size*2)
    }
    ctx.restore()
  }
  for(const [x,z,yaw] of cranes)shade(x,z,4.8,8.6,yaw)
  for(const [x,z,n] of stocks)for(let i=0;i<n;i++)shade(x+i*6.02,z,3.75,22.5,yardAngle)
  for(const [x,z] of [...offices,...stores])shade(x,z,2.74,11.98,.05)
  line([-1188,-460,-1137,-459],1.5,'#4e434c')
  line([-1122.42,-453.14,-1059.09,-453.47],1.5,'#4e434c')
  ctx.restore()
}
