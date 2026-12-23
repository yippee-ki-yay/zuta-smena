import {loadRoads} from './roads.mjs'
const r=loadRoads()
const points=process.argv.slice(2).map(a=>a.split(',').map(Number))
for(const [x,z,h=1.4] of points){
 const p=r.place(x,z,h)
 if(!p)console.log('no street at',x,z)
 else console.log([x,z].join(','),'→',p.road.name,p.road.id,p.x.toFixed(1),p.z.toFixed(1),(p.heading<0?p.heading+Math.PI*2:p.heading).toFixed(2),p.road.one?'→':'↔',p.road.lanes)
}
