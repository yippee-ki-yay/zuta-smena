import type {XZ} from '../geo'

// Surveyed street lines in map metres. The normal points from the road
// into the property. Offsets include space for trim and the footway.
// The model generators and the taxi's wall outlines use the same cuts.
type Line = [x:number,z:number,nx:number,nz:number,offset:number]
const gardos:Line=[-3868,-4206.5,.711,.703,4.15]
const strma:Line=[-3868,-4206.5,.645,-.764,4.1]
const veslarska:Line=[-3776.9,-4217.3,.64,.768,4.05]
const lines=new Map<number,Line[]>()
function front(ids:number[],...cuts:Line[]){
  for(const id of ids)lines.set(id,cuts)
}
front([403186090,403186091,403186092,403186093,403186095,403186096],gardos)
front([1167438680,1167438681],strma,[-3868,-4206.5,-.711,-.703,4])
front([403224778],[-3855.5,-4272.5,.61,.79,4.1],[-3853.1,-4273.1,-.61,.79,4.1])
front([403223539],[-3840.5,-4263.3,.61,-.79,4])
front([1337437886],[-3776.9,-4217.3,-.64,-.768,4.05])
front([403186086,403186087,403186088,403186089],veslarska)
front([403186085],[-3776.6,-4202.6,.894,-.447,4.2])
front([403186792],[-3776.6,-4202.6,-.894,.447,4.25])
// Upper Gardoš and the side street between Kej 37 and 39.
front([403223555],[-3945.0,-4360.6,0.5623,-0.8269,3.73])
front([403285918],[-3949.3,-4363.6,-0.5722,0.8201,3.73],[-3953.7,-4365.0,-0.3032,0.9529,3.73])
front([403285920],[-3928.0,-4347.3,-0.5941,-0.8044,3.73])
front([403230242,403230230,403230228,403230226],[-3924.9,-4265.6,0.824,-0.5666,3.73])
front([403223549],[-3898.1,-4320.5,.718,-.696,4.39])
front([403230237],[-3891.8,-4314.0,-0.7278,0.6858,3.73])
front([403230250,403230251],[-3872.2,-4293.2,-0.7292,0.6843,3.73])
front([403230236,1236673215],[-3853.9,-4273.7,-0.6078,-0.7941,3.73])
front([403285905],[-4037.2,-4266.6,0.7766,0.63,3.73])
front([403230223],[-3881.6,-4252.5,-0.6038,-0.7972,3.73])
front([403285907],[-4050.1,-4250.7,0.8378,0.546,3.73])
front([403224782],[-3868.0,-4206.5,0.6453,-0.7639,3.73])
front([403224790],[-3886.2,-4187.6,-0.7656,-0.6433,3.73],[-3886.2,-4187.6,-0.6766,0.7363,3.73])
front([403224793],[-3886.2,-4187.6,-0.7656,-0.6433,3.73])
front([403186097,403186098],[-3886.2,-4187.6,0.7656,0.6433,3.73])
front([403224792],[-3904.6,-4165.7,-0.7668,-0.6419,3.73])
front([403230207],[-4002.6,-4151.5,-0.6238,-0.7816,3.73])
front([403224796],[-3911.3,-4158.0,-0.7012,-0.7129,3.73])
front([403230204],[-4020.6,-4139.7,-0.5145,-0.8575,3.73])
front([403224797],[-3923.5,-4146.0,-0.6675,-0.7446,3.73])
front([403232740],[-3911.3,-4158.0,0.7012,0.7129,3.73])
front([403081718],[-3654.6,-4151.9,-0.3824,-0.924,3.73])
front([403085175],[-3640.8,-4158.7,0.442,0.897,3.73])
// Glavna. Allow for the corner bay on Dubrovačka and the stepped northern
// pavement. The pharmacy's rear wing borders the turning end of Dositejeva.
front([402717290],[-3836.8,-3800.7,-.837,.548,6.03])
front([395354642],[-3745.3,-3656.4,.484,.875,3.02])
front([402354548,402354550],[-3958.5,-3959.1,-.766,.643,7.32])
front([402847665],[-4034.9,-4039.4,-.39,.921,5.59])
front([402354547],[-3916.5,-3979.4,-.529,-.849,3.46])
// The garage on the approach to UKCS and both ends of the Đeram market.
front([436421134],[-351.7,1197,.764,.645,3.42],[-315.1,1163.7,-.655,.756,2.55])
front([762869547,762869548,762869568],[2155.9,1035.3,-.864,-.503,4.85])
// Residential towers along the cross streets of Jurija Gagarina.
front([185368669],[-6746.7,1309.5,.877,-.48,4.13])
front([185368657],[-6907,1436.7,.879,-.477,4])
front([185368692],[-6830.3,1373.1,-.875,.484,4.13])
front([359383931],[-5374.4,889.5,-.99,.143,4.13])
front([391553413],[-5478.6,898,.99,-.143,4.13])
front([391553409],[-5571.4,944,.986,-.167,4.13])
front([38967752,38967756],[-3048.9,-1377,-.84,-.543,4.23])
front([39000526],[-2138.1,-537.2,-.54,.842,3.66])
// Resavska and the west return of Narodna banka.
front([394120438],[605,82.1,.767,.642,1.68])
front([393651889],[375,718,.7735,.6338,-54.55])
// Car wash shutter and the Hilton garage ramp.
front([302947850],[-5375.4,744.5,-.977,.213,.72])
front([393233957],[523.6,616.7,-.74,-.672,.76])
export function setback(id:number,x:number,z:number){
  // Opposing gates at Prote Mateje 10.
  if(id===393230622){
    if(Math.hypot(x-658.7,z-790.6)<4)return [x-.49,z-.4]
    if(Math.hypot(x-650.4,z-783.9)<4)return [x+.49,z+.4]
  }
  // Two short hospital drives end opposite one another in the notch
  // of the podium. Set just the two returns back along their side walls.
  if(id===-13104412){
    if(Math.hypot(x+298,z-1254.6)<.1||Math.hypot(x+308.3,z-1245.8)<.1)return [x+.92,z-1.08]
    if(Math.hypot(x+299,z-1235.1)<.1||Math.hypot(x+289.2,z-1243.6)<.1)return [x-1.64,z+1.92]
  }
  for(const [a,b,u,v,d] of lines.get(id)??[]){
    const move=Math.max(0,d-(x-a)*u-(z-b)*v)
    x+=u*move
    z+=v*move
  }
  return [x,z]
}

export function setbackRings(id:number,rings:XZ[][]){
  if(!lines.has(id)&&id!==393230622&&id!==-13104412)return rings
  return rings.map(ring=>ring.map(p=>{
    const [x,z]=setback(id,p.x,p.z)
    return {x,z}
  }))
}

// Short service ways touch the survey outline at a shutter or end on
// a bend. Recess only the affected wall, keeping the neighbouring wings
// and the rest of the plot in place. Indices refer to the outer ring.
const driveways=new Map<number,[start:number,end:number,dx:number,dz:number][]>([
  // Parking off Požeška 31a and the service drive west of Kijevska.
  [1316807679,[[4,5,-.26,-1.26]]],
  [1235919166,[[4,5,1.31,.37]]],
  // Radnička 15, the south return on the delivery lane.
  [1193331094,[[8,0,.29,-.48]]],
  // Garage returns between the two Paunova driveways.
  [399049138,[[9,10,-.32,.12],[11,12,.32,-.12]]],
  // Turn into the southern arm of Kedrova above TC Vidikovac.
  [404713875,[[21,22,-.14,.24]]],
  // Tight corners on Devetog maja in Kaluđerica and Kritska in Mali Mokri Lug.
  [438200033,[[3,4,.43,-.17],[5,0,.43,-.17]]],
  [438202893,[[1,2,-.27,.09]]],
  [422806086,[[4,5,.55,.28]]],
  // Garage mouths at the ends of service roads south of Šumice and east of Rudo.
  [152969959,[[11,12,.09,-1.12]]],
  [1091669386,[[0,1,1.03,-.01],[4,5,-.79,.24]]],
  // Recess the returns at the dead ends off Gardoška, Dositejeva and the quay.
  [1082136807,[[0,1,.74,.46]]],
  [403081728,[[8,9,.11,-.32],[10,0,.11,-.32]]],
  [403232755,[[3,4,-.32,-.65],[5,0,-.27,-.5]]],
  [402424589,[[3,4,.38,.74],[5,6,.23,.4]]],
  [395693103,[[1,2,-.36,0]]],
  [395693105,[[5,6,-.36,0]]],
  [392848436,[[3,0,.39,-.38]]],
  [393183179,[[5,6,.49,-.43],[3,4,-.45,.4]]],
  [391994941,[[6,0,.24,-.76],[1,2,-.29,.75]]],
  [393183186,[[1,2,-.39,.4],[3,0,.37,-.4]]],
  [37053362,[[5,6,-.53,.66]]],
  [1287071434,[[1,2,.11,1.23]]],
  [268079013,[[9,10,-.86,.09]]],
])

/** These walls go by their number in the outline, so nobody may redraw it. */
export const numbered=new Map([...driveways].map(([id,shifts])=>[id,Math.max(...shifts.flatMap(([a,b])=>[a,b]))]))

export function recessDriveway(id:number,ring:XZ[]){
  const shifts=driveways.get(id)
  if(!shifts)return
  for(const [start,end,dx,dz] of shifts){
    for(const i of [start,end]){
      ring[i].x+=dx
      ring[i].z+=dz
    }
  }
}
