import {tileAt} from '../geo'

// Main paths traced in map metres. The signed setback picks a verge.
// Keep the formal axes clear, especially the flower beds on Tašmajdan
// and the two parallel walks at Ušće. See scripts/park-walks.md.
type Walk=[x:number,z:number,u:number,v:number,setback:number]
type Style='iron'|'slim'|'globe'
type Plan={style:Style;spacing:number;seats:boolean;walks:Walk[]}
const plans:Record<string,Plan>={
  // Existing benches surround the two circles in Akademski park.
  studenti:{style:'iron',spacing:20,seats:false,walks:[
    [-204,-1076,-167,-1041,2.6],[-191,-1092,-153,-1056,-2.6],
    [-176,-1106,-108,-1042,2.5],[-138,-1042,-117,-1022,-2.5],
    [-151,-1027,-128,-1006,2.6],[-224,-1056,-204,-1076,-2.5]]},
  pionirski:{style:'iron',spacing:19,seats:true,walks:[
    [326,-24,371,-80,2.4],[371,-80,374,-113,-4.8],[332,-86,375,-45,-4.4],
    [326,-24,357,-7,5.8],[357,-7,383,-13,5.1],[381,26,405,2,-4.3],[341,-4,381,26,4.7]]},
  manjez:{style:'iron',spacing:18,seats:true,walks:[
    [247,526,313,585,-2.4],[260,584,283,557,-2.4],[313,585,290,610,-2.4],
    [199,582,260,584,-2.5],[290,610,302,670,2.5],[273,499,376,585,2.4],[313,585,348,615,2.6]]},
  tasmajdan:{style:'slim',spacing:23,seats:false,walks:[
    [752,-2,935,156,9.5],[752,-2,935,156,-9.5],[721,12,826,104,2.4]]},
  mali:{style:'globe',spacing:19,seats:true,walks:[
    [1115,119,1099,239,2.3],[1099,239,1194,270,2.4],[1048,243,1073,198,2.4],
    [1073,198,1092,178,-2.4],[1131,193,1142,225,2.4],[1107,299,1194,270,-2.4]]},
  karadjordje:{style:'iron',spacing:19,seats:true,walks:[
    [461,1391,461,1475,2],[457,1520,477,1584,2.4],[477,1584,504,1690,-2.5],
    [487,1754,444,1633,2.5],[457,1571,490,1593,-2.2],[503,1612,519,1654,-2.4]]},
  cubura:{style:'globe',spacing:18,seats:true,walks:[
    [1168,1382,1183,1383,2.3],[1183,1383,1219,1398,2.4],[1219,1398,1293,1404,-2.4],
    [1293,1404,1335,1434,2.4],[1226,1398,1236,1450,2.3],[1328,1367,1295,1398,-2.2]]},
  kalemegdan:{style:'iron',spacing:24,seats:true,walks:[
    [-552,-1133,-577,-1111,2.7],[-584,-1097,-605,-1082,2.6],[-615,-1061,-665,-1017,2.5],
    [-640,-1183,-610,-1203,5.4],[-610,-1203,-508,-1298,-6.1],
    [-610,-1203,-508,-1298,6.1],[-754,-1133,-839,-1254,11.5]]},
  usce:{style:'slim',spacing:24,seats:true,walks:[
    [-1906,-1146,-1649,-1175,2.6],[-1898,-1159,-1644,-1188,-2.6]]},
  hajd:{style:'globe',spacing:25,seats:true,walks:[
    [-958,2157,-853,2138,-2.2],[-853,2138,-771,2140,2.2],[-771,2140,-686,2134,-2.2],
    [-855,1896,-825,2112,2.2]]},
  topcider:{style:'slim',spacing:23,seats:true,walks:[
    [-1445,3258,-1473,3299,2.3],[-1473,3299,-1601,3244,-2.4],[-1601,3244,-1609,3231,2.4],
    [-1624,3243,-1657,3249,2.4],[-1659,3414,-1676,3376,2.4]]},
  // Benches on the inland side of the quay face the Sava.
  savski:{style:'slim',spacing:24,seats:true,walks:[
    [-5360,1537,-5473,1546,2.5],[-5473,1546,-5533,1552,2.5],[-5533,1552,-5656,1571,2.5],
    [-5656,1571,-5803,1608,2.5]]},
  sumice:{style:'slim',spacing:24,seats:true,walks:[
    [2226,2524,2272,2592,2.5],[2272,2592,2299,2660,2.4],[2299,2660,2316,2693,-2.5],
    [2255,2615,2363,2651,-2.4],[2209,2516,2339,2577,2.5]]},
  princip:{style:'iron',spacing:19,seats:true,walks:[
    [-135,270,-17,262,-2.5],[-28,275,61,351,-2.5],[-104,341,-52,276,-2.4],[-57,210,-107,269,2.4]]},
  pancic:{style:'globe',spacing:18,seats:false,walks:[
    [254,-1590,276,-1595,-2.4],[284,-1602,304,-1612,-2.4],[310,-1608,338,-1638,2.5],
    [338,-1638,395,-1661,2.4],[341,-1700,324,-1644,-2.5],[317,-1642,298,-1674,-2.5]]}
}

type Place={park:string;x:number;z:number;yaw:number;kind:Style|'seat'}
export const parkWalks=new Map<string,Place[]>()
for(const [park,{walks,style,spacing,seats}] of Object.entries(plans)){
  const placed:Place[]=[]
  for(const [x,z,u,v,d] of walks){
    const a=Math.atan2(v-z,u-x),c=Math.cos(a),s=Math.sin(a)
    const length=Math.hypot(u-x,v-z),count=Math.max(1,Math.round(length/spacing))
    const place=(at:number,kind:Place['kind'])=>{
      const px=x+c*at-s*d,pz=z+s*at+c*d
      const seat=kind==='seat'
      if(placed.some(p=>(p.x-px)**2+(p.z-pz)**2<((p.kind==='seat')===seat?12:3)**2))return
      const item={park,x:px,z:pz,yaw:a+(seat&&d>0?Math.PI:0),kind}
      const key=tileAt(px,pz)
      if(!parkWalks.has(key))parkWalks.set(key,[])
      parkWalks.get(key)!.push(item)
      placed.push(item)
    }
    for(let i=0;i<count;i++){
      const at=(i+.5)*length/count
      place(at,style)
      if(seats&&i%2===0&&at+6<length)place(at+4,'seat')
    }
  }
}
