import type {Object3D} from 'three'
import {Builder,type P} from '../mesh'
import {addBatch,type Palette} from '../materials'
import {site} from './runtime'

export const slavijaSwSites: ReturnType<typeof site>[]=[
  site('slavija-sw-futura','Nemanjina 38–42 · TC Futura',401.49,836.71,163,[393211321,393211322,393211323]),
  site('slavija-sw-bulevar','Bulevar oslobođenja 2–6 · Profi Optik',463.6,930.9,166,[393228435,393228436,393228437]),
  site('slavija-sw-stem','Nemanjina 46a · Stem',465.81,893.3,165,[393228434]),
  site('slavija-sw-caribic','Deligradska 1 · Caribic Pizza',453,881,155,[393228433]),
  site('slavija-sw-villa','McDonald’s Slavija',429.115,859.355,157,[203984028]),
]

export const slavijaSwBoxes:number[][]=[
  [424.97,870.36,-.84632,6.33,6.33,4.41],
  [428.87,873.86,-.84632,6.84,.4,2.68],
  [425.08,845.5,-2.41712,5.33,.22,2.67],
  [436.92,866.26,-.84632,2.32,1.14,.42],
  // Front counter, canopy legs and the two projecting ice-cream freezers.
  [461.526,876.923,-2.50332,3.58,.66,1.1],
  [464.45,877.816,-2.50332,.138,.138,3.26],
  [459.824,874.384,-2.50332,.138,.138,3.26],
  [449.29,876.491,2.23839,1.49,.797,1.98],
  [445.411,881.411,2.23839,1.49,.797,1.98],
  [477.349,946.246,-1.445,3.537,2.152,2.751],
]
export const slavijaSwTrees:number[][]=[
  [481.24,906.371,13.6,0],
  [478.329,928.872,16.48,0],
  [476.977,939.205,13.74,0],
  [474.79,957.161,15.19,0],
]
export function slavijaSwClear(x:number,z:number){
  if(x<374||x>487||z<805||z>965)return false
  // Suppress the six procedural street trees planted on this treeless frontage.
  if(z<889&&((x-475.97)**2+(z-882.33)**2<.29||(x-465.29)**2+(z-870.25)**2<.29
    ||(x-391.9)**2+(z-809.38)**2<.29||(x-402.52)**2+(z-818.98)**2<.29
    ||(x-430.07)**2+(z-841.13)**2<.29||(x-413.22)**2+(z-810.29)**2<.29))return true
  if(x>468&&z>899){
    // The mature plane tree row and the kiosk occupy a narrow strip between
    // the shopfronts and the tram stop. Keep the stop and footway available.
    if(Math.abs(x-477.349)<1.51&&Math.abs(z-946.246)<2.353)return true
    for(const [tx,tz] of slavijaSwTrees)if((tx-x)**2+(tz-z)**2<10.56)return true
  }
  // Keep the terrace, villa steps and Deligradska gate clear.
  const u=.661*(x-429.115)-.75*(z-859.355),v=.75*(x-429.115)+.661*(z-859.355)
  if(u> -14.8&&u<14.2&&v> -10.2&&v<13.2)return true
  // Keep the pizza counter clear on the square. Leave the crossing open.
  const a=.803*(x-459.585)+.596*(z-875.965),b=.596*(x-459.585)-.803*(z-875.965)
  return a> -7&&a<7.9&&b> -1.2&&b<3.85
}

// Shop interiors use the game's original commercial lighting atlas.
// Geometry in each record is local to the corresponding visible landmark.
const glazing=new WeakMap<Palette,ReturnType<Palette['wall']>>()
const windows: Record<string,number[][]>={
  // BEGIN BAKED OVERLAYS
  'slavija-sw-futura':[
    [-4.0906,-14.3955,-7.1722,-17.0142,-0.5452,2.588,19,0.025,0.975],
    [-7.7086,-17.5251,-9.59,-19.1239,-0.6845,2.91,38,0.025,0.975],
    [-10.3528,-19.7327,-15.4888,-24.0972,-0.7581,2.398,51,0.025,0.975],
    [-17.8438,-25.3184,-20.766,-24.8383,-0.8025,2.532,51,0.025,0.975],
    [-21.8116,-24.3286,-25.3567,-20.0027,-0.5034,2.626,51,0.025,0.975],
    [-25.8657,-19.3926,-29.229,-15.2887,-0.1419,2.893,45,0.025,0.975],
    [-30.0379,-14.3568,-31.3354,-12.7736,0.1981,3.051,38,0.025,0.975],
    [9.1974,-3.0006,6.8099,-5.0676,-0.2379,2.847,33,0.025,0.975],
    [6.4218,-5.4353,4.5212,-7.0807,-0.2965,2.701,34,0.025,0.975],
    [4.1473,-7.3899,0.1524,-10.8484,-0.3805,3.124,38,0.025,0.975],
    [-0.248,-11.2056,-2.3762,-13.0481,-0.4762,2.842,48,0.025,0.975],
    [20.7614,7.0533,16.4773,3.3437,-0.0316,2.386,37,0.025,0.975],
    [15.9094,2.8706,14.439,1.5974,-0.0991,2.992,38,0.025,0.975],
    [13.9689,1.152,9.9977,-2.2865,-0.1482,2.486,39,0.025,0.975],
  ],
  'slavija-sw-bulevar':[
    [11.2292,-11.7048,11.5479,-14.4363,-0.6566,2.0404,42,0.025,0.975],
    [11.4089,-15.4195,11.9019,-19.6458,-1.1632,2.285,48,0.025,0.975],
    [11.9984,-20.4556,12.2093,-22.2633,-1.4846,2.376,38,0.025,0.975],
    [10.5611,-8.0828,10.7889,-10.0356,-0.4535,2.452,38,0.025,0.975],
    [10.0201,-3.5927,10.439,-7.1834,-0.148,2.349,21,0.025,0.975],
    [8.8378,7.5298,9.7643,0.7861,0.4777,2.697,21,0.025,0.975],
    [8.3336,11.0085,8.6666,8.5843,0.8187,3.165,38,0.025,0.975],
    [7.0856,28.4907,7.4167,23.7703,1.4794,3.351,19,0.025,0.975],
    [7.4782,22.8929,7.6082,21.0405,1.3168,3.351,38,0.025,0.975],
    [7.6852,19.9422,8.1696,13.0361,1.1024,3.351,46,0.025,0.975],
  ],
  'slavija-sw-stem':[
    [9.5309,-4.6364,8.1833,-5.6955,-0.2727,3.196,38,0.025,0.975],
    [7.2287,-6.452,4.035,-8.962,-0.4096,3.289,21,0.025,0.975],
    [3.452,-9.3999,-0.3409,-12.3807,-0.635,2.409,21,0.025,0.975],
    [11.8959,-0.6391,10.2323,-3.8077,-0.0039,2.941,32,0.025,0.975],
    [11.1981,6.6508,12.0793,0.3693,0.4008,2.821,32,0.025,0.975],
    [10.8726,9.0715,11.1221,7.2929,0.8599,3.334,38,0.025,0.975],
    [10.2125,13.7052,10.783,9.6381,1.2051,3.396,42,0.025,0.975],
  ],
  'slavija-sw-caribic':[
    [10.7347,-2.2267,6.1152,-5.6538,-0.2174,2.738,51,0.025,0.975],
    [5.1076,-6.4012,3.5552,-7.5529,-0.2368,2.538,51,0.025,0.975],
    [1.8325,-8.557,0.1575,-8.557,-0.2706,3.119,51,0.025,0.975],
    [-1.1052,-7.4662,-2.0357,-6.2859,-0.0926,3.105,51,0.025,0.975],
  ],
  'slavija-sw-villa':[
    [6.816,7.3269,7.4409,6.6208,0.371,3.055,53,0.045,0.49],
    [7.4761,6.5811,8.101,5.8749,0.371,3.055,53,0.51,0.955],
  ],
  // END BAKED OVERLAYS
}
export function addSlavijaSwInteriors(obj:Object3D,id:string,palette:Palette){
  if(!id.startsWith('slavija-sw-')||!obj.children.length)return
  const surfaces=windows[id]
  if(!surfaces?.length)return
  const b=new Builder()
  for(const [x1,z1,x2,z2,bottom,top,kind,u0,u1] of surfaces){
    const a:P=[x2,bottom,z2],c:P=[x1,top,z1]
    // The original 17–24 sheet includes generic headers. The modeled façades
    // have individual signs, so keep just the glass and interior in these cells.
    const v1=kind>=17&&kind<=24?.742:.947
    b.quad(a,[x2,top,z2],c,[x1,bottom,z1],0xd4d6d9,kind,[u1,.044,u0,v1],.745)
  }
  let m=glazing.get(palette)
  if(!m){m=palette.wall();glazing.set(palette,m)}
  addBatch(obj.children[0],b.finish(),m)
}
