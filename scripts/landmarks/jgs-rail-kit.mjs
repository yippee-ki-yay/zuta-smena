// Fixed world datum for all four portions of the approach. Each portion
// has its own terrain sample, so local y=0 would cause steps at LOD seams.
import {ground} from './ground.mjs'
import {cream,steel,silver,amber,dark,sides} from './jgs-kit.mjs'

export const datum=83.5, axis=.57
export const level=(x,z)=>datum-ground(x,z)-.115
export const tracks=[-33.9,-26.9,-13.7,-6.4,7.2]
export const islands=[[-39.1,5.1],[-20.5,7.22],[.59,7.27],[11.85,4.95]]
export const concrete=0xa3a5a0,edgeStone=0xc3c8c6
const bed=0x686562

// Deck spans the existing Antifašističke borbe divided road and the car
// park access lanes to the west. No intermediate supports in either gap.
export function viaduct(m,start,end,piers,gantries){
  const x0=(start+end)/2,len=end-start
  m.dressed(()=>m.box(concrete,x0,-.73,-14.25,len,1.46,57.32,'lr'),9)
  m.box(bed,x0,.031,-14.25,len,.071,56.96,'lrd')
  for(const [z,w] of islands){
    m.box(edgeStone,x0,.331,z,len,.634,w,'lrd')
    if(m.near){
      for(const side of sides){
        m.box(0xe4bb49,x0,.66,z+side*(w*.5-.613),len,.022,.196,'drl')
      }
    }
  }
  for(const z of [-42.8,14.32]){
    m.box(0x7e8786,x0,.235,z,len,.62,.207,'lr')
    m.box(steel,x0,1.539,z,len,.096,.094,'lr')
    if(m.near)m.box(silver,x0,1.157,z,len,.058,.063,'lr')
    const panels=Math.ceil(len/(m.near?5.1:14))
    for(let i=0;i<panels;i++){
      m.box(steel,start+(i+.5)*len/panels,.986,z,.067,1.1,.087,'dt')
    }
  }
  for(const z of tracks){
    if(m.near){
      m.box(0x5c544c,x0,.088,z,len,.052,2.79,'lrd')
      for(const a of sides)m.box(0x4a403b,x0,.148,z+.7175*a,len,.112,.085,'lrd')
    }
    m.box(dark,x0,-1.63,z,len,.49,1.57,'lrt')
    m.box(0x4f5255,x0,5.966,z,len,.041,.044,'lr')
  }
  for(const x of piers){
    m.box(0x969c9a,x,-1.982,-14.25,1.985,.768,54.9,'t')
    for(const z of [-37,-14,10.36]){
      m.dressed(()=>m.box(0x999a91,x,-6.08,z,1.448,7.891,2.02,'td'),9)
      if(!m.near)continue
      m.box(edgeStone,x,-2.46,z,1.854,.46,3.87,'t')
      m.box(0x8f958d,x,-2.831,z,1.667,.43,2.784,'td')
      m.lit(()=>m.box(0xffe5b5,x+1.142,-1.998,z+2.1,1.76,.145,.286,'t'))
    }
  }
  for(const x of gantries){
    // Catenary portals only over the running lines. Keep the station
    // canopy ridge and the platform clearance clear of steelwork.
    for(const z of [-41.94,13.8]){
      m.box(steel,x,4.24,z,.236,7.248,.246,'d')
      if(m.near)m.box(cream,x,1.182,z,.482,1.101,.557,'d')
    }
    m.box(steel,x,7.693,-14.1,.202,.224,56.65)
    if(m.near)m.box(silver,x,7.164,-14.1,.152,.138,56.65)
    for(const z of tracks){
      m.box(dark,x,6.753,z,.094,1.52,.074,'td')
      if(m.near){
        for(const d of sides){
          m.rod(steel,[x,7.676,z+d*1.425],[x,7.16,z],.04,4)
        }
        m.drum(0x624b3d,x,6.77,z,.143,.508,5)
        m.box(steel,x,6.07,z,.088,.072,1.92)
      }
    }
  }
  if(m.near)for(const z of [-42.92,14.43]){
    m.box(dark,x0,-.632,z,len,.126,.099,'lr')
    for(let x=start+5;x<end;x+=25.15){
      m.box(0x555d60,x,-.728,z,.081,1.32,.118,'dt')
      m.lit(()=>m.box(amber,x-1.4,-.27,z,.583,.074,.124))
    }
  }
}
