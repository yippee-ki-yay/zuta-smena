import {petarFootings} from '../../src/landmarks/petar-footings.ts'
import {house,pane,ledge,cornice,number,hip,range,sides,ac,milk,pi} from './dusan-kit.mjs'
import {entry} from './petar-shop.mjs'

const site=[-357,-1284],plaster=0xc8b398,cream=0xdfd4be,stoneGrey=0x968b7d
const iron=0x464643,walnut=0x604b38,olive=0x4a5643

// The mapped kerb is on the opposite side only. Fit the near pavement to
// each frontage, keeping its outer lip at least 1.45 m from the lane.
function walk(m,w,at){
  const n=Math.ceil(w/.938),d=w/n
  for(let j=0;j<n;j++){
    const x=(j+.5)*d-w/2,b=at(x,.4)
    m.box(j%2?0xa9a59b:0xada99f,x,b-.08,.306,d-.009,.173,.628,'bd')
    m.box(0xc3bcad,x,b-.095,.694,d-.009,.202,.142,'bd')
  }
}

function cellar(m,x,b,w){
  m.wall(0x363b3b,x,b+.432,.16,w,.617)
  if(!m.near)return
  range(6,x-w*.421,x+w*.421,u=>m.wall(iron,u,b+.432,.171,.027,.594))
  for(const h of [.238,.594])m.wall(0x79766e,x,b+h,.191,w,.028)
}

function wallBase(m,w,c,top){
  ledge(m,c,0,-.562,.013,w,3.256,.082)
  ledge(m,0xa69886,0,1.095,.053,w,.117,.11)
  ledge(m,cream,0,top,.061,w,.147,.214)
  if(m.near){
    range(Math.round(w/1.173),-w/2+.206,w/2-.207,x=>m.wall(0x786f62,x,.514,.102,.014,1.013))
    for(const x of [-w/2+.107,w/2-.206])m.rod(0x69635a,[x,-.079,.198],[x,top+.173,.201],.062,7)
  }
}

function blossom(m,x,y,z,r){
  if(!m.near)return
  for(let i=0;i<6;i++){
    const a=i*pi/3,p=t=>[x+r*Math.cos(a+t),y+r*Math.sin(a+t),z]
    m.tri(cream,[x,y,z+.071],p(-.438),p(.438))
  }
  m.ball(0xbf9d71,x,y,z+.069,r*.341,r*.319,.058,6,3)
}

function four(m){
  // The university survey identifies a Secession treatment here.
  // The scrolls and flower reliefs are original, scaled to these five bays.
  const p=petarFootings[38575541]
  const a=house(m,site,'four',2,8.371,0xbba88b,0x805644,2,p)
  a.face(2,(w,at)=>{
    walk(m,w,at)
    wallBase(m,w,stoneGrey,4.158)
    cornice(m,w,8.36,cream,.296)
    range(5,-5.414,5.417,(x,i)=>{
      const c=i===2
      if(!c){
        pane(m,x,2.562,1.542,2.32,{top:true,frame:walnut,z:.079})
        cellar(m,x,at(x),1.093)
      }
      const y=6.024
      pane(m,x,y,1.522,2.376,{top:true,frame:i===3?milk:walnut,z:.109,blind:i===0?.406:0})
      ledge(m,cream,x,4.716,.082,1.939,.132,.202)
      m.arch(cream,x,7.106,.217,.862,.441,.124,.082,10)
      if(m.near){
        blossom(m,x,7.526,.251,.184)
        for(const s of sides){
          ledge(m,cream,x+s*.921,5.989,.059,.134,2.339,.127)
          m.arch(0xb9986b,x+s*.52,4.608,.146,.178,.156,.041,.024,7,0,pi,2*pi)
        }
        blossom(m,x,4.573,.157,.121)
      }
    })
    const x=-.449,b=at(x)
    m.archFill(0x45352c,x,3.042,.124,.934,.767,15,3.091)
    m.arch(cream,x,3.04,.268,.924,.775,.184,.106,14,3.103)
    entry(m,x,b,1.746,3.055,0x563c2d,.162)
    if(m.near)for(let i=1;i<7;i++){
      const t=i*pi/7
      m.rod(0x917657,[x,3.019,.182],[x+.891*Math.cos(t),3.034+.745*Math.sin(t),.186],.021,4)
    }
    number(m,x+1.339,b+2.521,.123,'4')
    ledge(m,cream,0,8.424,.016,4.541,.187,.219)
    m.archFill(plaster,0,8.456,.199,1.652,.686,14)
    m.arch(cream,0,8.432,.288,1.649,.679,.111,.087,13)
    blossom(m,0,8.736,.226,.289)
  })
  a.back(0,2,2,3.512,2.527)
  a.back(6,2,2,3.512,2.527)
  hip(m,[a.plan[2],a.plan[3],a.plan[4],a.plan[1]],a.base+8.328,1.693,0,0x9a5b42)
}

function rail(m,x,y,w){
  ledge(m,0x968977,x,y-.072,.036,w,.172,.563)
  ledge(m,iron,x,y+.91,.521,w,.062,.089)
  if(!m.near)return
  range(Math.round(w/.199),x-w/2+.052,x+w/2-.052,u=>m.wall(iron,u,y+.462,.556,.029,.891))
  for(const h of [.141,.72])m.wall(iron,x,y+h,.568,w,.029)
  for(const s of sides){
    const u=x+s*(w/2-.046)
    m.box(iron,u,y+.909,.288,.054,.058,.55)
    m.box(iron,u,y+.463,.28,.037,.898,.043)
    m.rod(stoneGrey,[u,y-.542,.116],[u,y-.139,.513],.094,4)
  }
}

function six(m){
  const p=petarFootings[38575542]
  const a=house(m,site,'six',1,11.078,0xb6a789,0x765444,9,p)
  a.face(1,(w,at)=>{
    walk(m,w,at)
    wallBase(m,w,0x948778,4.068)
    cornice(m,w,11.087,0xc6bba3,.349)
    const x=-1.354
    entry(m,x,at(x),1.913,2.898,olive,.139)
    ledge(m,0xc1b6a2,x,3.161,.101,2.509,.19,.291)
    ledge(m,stoneGrey,x,3.03,.053,2.374,.085,.443)
    number(m,x+1.269,2.11,.147,'6')
    for(const s of sides)ledge(m,0xb5ac92,x+s*1.105,1.577,.038,.167,3.051,.216)
    for(const [i,u] of [-7.259,-4.291,1.629,4.495,7.357].entries()){
      pane(m,u,2.533,1.622,2.137,{frame:i===1?olive:milk,top:true,z:.082})
      cellar(m,u,at(u),1.181)
      if(m.near)range(6,u-.706,u+.706,t=>m.wall(iron,t,2.146,.182,.029,1.298))
    }
    range(6,-7.24,7.312,(u,i)=>{
      for(let j=0;j<2;j++){
        const balcony=j===0&&(i===2||i===3)||j===1&&(i===0||i===5)
        const y=5.957+3.348*j
        pane(m,u,y,1.779,balcony?2.665:2.06,{count:3,top:true,frame:i===4?olive:milk,
          blind:[0,.579,0,.104,.613,.293][(i+3*j)%6],blindColor:0x927761,z:.075})
        ledge(m,0xcec3b0,u,y+1.268,.047,2.046,.113,.131)
        if(j===1&&balcony)rail(m,u,y-1.333,2.196)
      }
    })
    rail(m,.037,4.622,5.289)
    if(m.near){
      for(const u of [-1.57,1.22]){
        m.box(0x87624b,u,4.808,.344,1.069,.266,.228)
        range(6,u-.402,u+.402,t=>m.ball(m.shade(0x62733b,.219),t,4.954,.349,.15,.155,.123,6,3))
      }
      ac(m,-5.783,5.148,.099)
      ac(m,5.956,8.587,.062)
    }
  })
  a.back(3,3,2,3.336,2.473)
  for(const i of [4,9])a.back(i,3,1,3.334,2.482)
  hip(m,[a.plan[0],a.plan[1],a.plan[2],a.plan[3]],a.base+11.022,1.517,1,0x94553e)
}

export default function zmajaOdNocaja(m){
  four(m)
  six(m)
}
