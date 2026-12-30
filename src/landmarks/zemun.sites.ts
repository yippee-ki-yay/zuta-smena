import {site} from './runtime'
import {centreClear,centreBoxes,civicTrees} from './zemun-centre'
import {parkClear,parkBoxes,parkTrees} from './zemun-park'

const angle=-25.8*Math.PI/180, c=Math.cos(angle), s=Math.sin(angle)
const cx=-3975.75,cz=-4257.90

// Keep parking, pavement walkers and scattered trees outside the walled
// courtyard. The adjacent streets and all four taxi stopping areas stay open.
export function zemunClear(x:number,z:number){
  if(centreClear(x,z)||parkClear(x,z))return true
  if(x> -3834&&x< -3782&&z< -4169&&z> -4222){
    const u=(x+3806.54)*.898794-(z+4198.31)*.438371
    const v=(x+3806.54)*.438371+(z+4198.31)*.898794
    if(u> -25.35&&u<16.15&&v> -16&&v<16.51)return true
  }
  if(x> -3738&&x< -3707&&z< -4220&&z> -4259){
    const u=(x+3722.08)*.6374-(z+4236.49)*.7705
    const v=(x+3722.08)*.7705+(z+4236.49)*.6374
    if(u> -10.2&&u<7.3&&v> -7&&v<10.4)return true
  }
  if(x< -4010||x> -3944||z< -4292||z> -4226)return false
  const u=(x-cx)*c+(z-cz)*s, v=(z-cz)*c-(x-cx)*s
  return u> -20&&u<18&&v> -19&&v<22
}
export const zemunTrees:number[][]=[
  ...civicTrees.map(t=>[...t,0]),
  ...parkTrees,
  [-3819.694,-4179.656,10.84,0],
  [-3805.313,-4186.670,8.74,0],
  [-3789.573,-4195.459,8.75,0],
  [-3818.991,-4205.589,13.79,0],
  [-3805.048,-4213.501,12.89,0],
  [-3825.875,-4187.767,9.36,0],
  [-3993.82,-4241.9,10.4,0],[-3983.15,-4242.14,8.7,0],
  [-3988.81,-4263.65,9.3,0],
]
export const zemunBoxes:number[][]=[
  ...centreBoxes,
  ...parkBoxes,
  [-3819.289,-4174.492,-.453786,6.14,.536,1.7],
  [-3807.155,-4180.410,-.453786,13.94,.536,1.7],
  [-3791.822,-4187.888,-.453786,14.46,.536,1.7],
]
// The game ground descends about 5 m over the former fortress, where the
// foot plateau sits above the street. Keep cars outside that pedestrian area.
for(const [u,v,w,d,h] of [[.41,1.61,33.7,34.92,2.1],[-15.39,-16.49,7.4,7.4,2.04],
  [18.45,-16.17,7.5,7.5,2.32],[-16.39,18.34,7.54,7.54,1.66],[18.51,19.89,7.4,7.4,2.2]]){
  zemunBoxes.push([cx+u*c-v*s,cz+u*s+v*c,angle,w,d,h])
}
export const zemunSites:ReturnType<typeof site>[]=[
  site('zemun-posta','Pošta Zemun i Špirtina kuća',-3754,-3661,210,[380972114,395354645,395354644,304190984,403304895]),
  site('zemun-glavna','Glavna i Kuća sa sunčanim satom',-3821,-3762,206,[402717290,304190985,395354642,380781934,380781931,1220001890,379961361,379960422,379960421,378663768,402717291,407091231,308098729]),
  site('zemun-opera','Madlenianum i severna Glavna',-3924,-3930,223,[359633617,359634320,359634319,359634318,402717293,-12325543,402354548,402354549,402354550,402847667,402847665,402354557,1088847108,402354558,402354547,955455924,402392350,402392352,955455923,402392354]),
  site('zemun-magistrat','Magistrat i Gradska opština Zemun',-3684,-3801,210,[308103240,380570474]),
  site('zemun-trg','Magistratski trg i Zavetni krst',-3691,-3864,205,[951242104,380571718,378467099,402349219,401033993,951242103,401033995,401033997,401268483,401268484,401268485,401268486]),
  site('zemun-pijaca','Zemunska pijaca · Masarikov trg',-3636,-3881,212,[]),
  site('zemun-veliki','Veliki trg i crkva Uznesenja Blažene Djevice Marije',-3656,-3935,224,[308102476,308102474,378317020,951242111,378467096,378467102,402333735,402332606,402332609,402332611,402332613,402332615,1238040334,951242109]),
  site('zemun-gimnazija','Zemunska gimnazija',-3877.5,-3499.1,216,[-9388021]),
  site('zemun-ivan','Crkva Svetog Ivana Krstitelja i Antuna',-3869,-3615.6,206,[402835780]),
  site('zemun-nemanjina','Nemanjina 1–13 · Muzička škola Kosta Manojlović',-3840,-3540,175,[398575544,398575545,398575546,398575547,398395894,397466334,397466330]),
  site('zemun-park','Gradski park · Nemanjina',-3863,-3550,175,[1237776425]),
  site('zemun-nikola','Nikolajevska crkva',-3806.54,-4198.31,245,[390827437]),
  site('zemun-gardos','Milenijumska kula i Zemunska tvrđava',cx,cz,266,[403091486,709316521]),
  site('zemun-ulice','Gardoška i Sinđelićeva',-3835,-4240,187,[403186090,403186091,403186092,403186093,403186095,403186096,403223526,403223529,403223530,403223531,403223535,403223536,403223537,403223539,403224772,403224773,403224774,403224775,403224776,403224777,403224778,1167438680,1167438681,1337437886]),
  site('zemun-kej','Njegoševa i Fruškogorska',-3765,-4180,185,[227907143,227907381,403081722,403081723,403081724,403081725,403081732,403118325,403118326,403118347,403118348,403118349,403186071,403186072,403186081,403186082,403186083,403186084,403186085,403186086,403186087,403186088,403186089,403186792]),
  site('zemun-saran','Restoran Šaran',-3722.08,-4236.49,154,[403186070]),
]
zemunBoxes.push([-3719.119,-4225.914,-.87965,1.113,.781,1.18])
zemunBoxes.push([-3716.976,-4228.504,-.87965,1.113,.781,1.18])
zemunBoxes.push([-3712.152,-4234.336,-.87965,1.113,.781,1.18])
zemunBoxes.push([-3714.628,-4230.341,-.87965,.144,.144,6.57])
zemunBoxes.push([-3712.819,-4232.528,-.87965,.144,.144,6.57])

// The two city wall polylines are represented by the broken ramparts and
// four hollow bastions around the tower. No other type 6 way crosses here.
export function zemunBarrier(x:number,z:number){
  return x> -4002&&x< -3945&&z> -4286&&z< -4229
}
