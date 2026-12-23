import {site,edges,door,ink,glass,lamp,silver,cream,white,steel,amber,dark,sides} from './jgs-kit.mjs'
import {parking} from './jgs-parking-kit.mjs'

export default function sgs(m){
  const s=site(m,-3038,770)
  for(let j=0;j<3;j++){
    const p=s.building(484878709+j).p
    m.plan(steel,p,-1.5,7.815,0x424a50)
    edges(m,p,(i,w)=>{
      if(i===0&&j>0||i===2&&j<2)return
      m.box(0xd2d3d1,0,7.15,.144,w+.138,1.36,.295,'b')
      m.box(0x9cabae,0,.111,.144,w+.088,.757,.344,'b')
      for(const y of [1.921,5.432]){
        glass(m,j===1?0x4c646f:0x37515c,0,y,.138,w-.48,2.532)
        m.box(cream,0,y+1.591,.218,w+.045,.809,.36,'b')
        m.wall(silver,0,y+.573,.201,w,.075)
        if(m.near)for(let k=-3;k<=3;k++)m.box(steel,w*k/7,y,.117,.088,2.631,.341,'btd')
      }
      for(const d of sides)m.box(0xc4c6c8,d*(w/2-.285),3.456,.184,.479,8.286,.592,'bd')
      if(i%2===1){
        door(m,2.724,.286,2.71,2.177)
        m.box(dark,2.722,2.937,.997,4.194,.189,2.122,'b')
        lamp(m,amber,2.712,2.896,2.071,3.744,.058)
        if(j===2){
          m.box(0xf1efea,-2.012,3.558,.368,6.669,1.279,.197,'b')
          ink(m,'SGS',-2.02,3.556,.516,3.537,.877,dark,{stretch:true,lit:false})
          lamp(m,0xff9043,-2.022,3.139,.536,5.992,.083)
          ink(m,'7 B',-4.676,1.68,.337,1.216,.432,white)
        }else if(j===1){
          m.box(0x253961,0,7.26,.4,w-.758,1.076,.211,'b')
          ink(m,'INTRACOM TELECOM',0,7.288,.544,10.667,.587,white,{stretch:true})
          ink(m,'7 V',-4.676,1.68,.337,1.216,.432,white)
        }else ink(m,'7 G',-4.676,1.68,.337,1.216,.432,white)
      }
    })
  }
  parking(m,s,-3055.43,760.61,.002,10,3.284)
}
