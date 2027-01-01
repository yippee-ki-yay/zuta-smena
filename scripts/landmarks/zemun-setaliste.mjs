import {promenade} from './zemun-river-kit.mjs'
import {statue} from '../../src/landmarks/zemun-river.ts'
import {iron,brass,sides} from './zemun-kit.mjs'
import {pi} from './kit.mjs'

// Sibinjanin Janko. Four bowed ribs meet above the victory bell.
function janko(m){
  const bronze=0x925d42,patina=0x47423b
  for(let i=0;i<4;i++)m.box(i===3?0x7e7772:0xa79f96,0,.19*i-.064,0,5-i*.47,.375,5-i*.47)
  for(const a of [0,pi/2]){
    m.at(0,0,0,a+.785,()=>{
      m.arch(iron,0,5.35,0,1.94,1.93,.169,.207,16,4.87)
      for(const s of sides)m.box(iron,s*2.02,.85,0,.33,.46,.36)
    })
  }
  m.rod(brass,[0,7.23,0],[0,8.29,0],.047)
  m.rod(brass,[-.326,7.93,0],[.326,7.93,0],.05)
  m.rod(iron,[0,6.43,0],[0,7.36,0],.05)
  m.lathe(patina,0,5.92,0,[[0,0],[.42,0],[.277,.207],[.223,.503],[0,.58]],12)
  m.ball(brass,0,5.86,0,.091,.099,.09,6,4)
  m.box(0x645b53,0,.789,0,1.61,.387,1.51)
  m.at(0,.978,0,0,()=>{
    for(const s of sides){
      const x=s*.289,z=s*.145
      m.rod(patina,[x,0,z],[x,.93,z],.124,7,.19)
      m.rod(bronze,[x,.93,z],[s*.2,1.73,0],.19,7,.245)
      m.ball(patina,x,.095,z+.119,.146,.136,.293,8,4)
      m.ball(bronze,x,.915,z+.091,.197,.199,.153,8,4)
    }
    m.lathe(bronze,0,0,0,[[.536,1.288],[.343,1.872],[.514,2.413],[.406,2.566],[.163,2.659]],10)
    m.ball(bronze,0,2.917,0,.276,.383,.301,10,7)
    m.ball(patina,0,3.07,-.059,.31,.257,.311,9,5)
    for(const s of sides){
      m.ball(patina,s*.148,2.804,.253,.171,.067,.079,7,4)
      const elbow=[s*.685,1.923,.122],wrist=s>0?[.872,1.47,.34]:[-.27,1.926,.533]
      m.rod(bronze,[s*.433,2.445,0],elbow,.188,7,.125)
      m.rod(bronze,elbow,wrist,.148,7,.108)
      m.ball(bronze,...wrist,.132,.144,.126,7,4)
      for(let i=0;i<3;i++)m.drum(patina,s*(.484+i*.047),2.423-i*.104,0,.206,.058,7)
    }
    m.rod(brass,[-.267,1.493,.55],[-.267,4.087,.55],.042)
    m.rod(brass,[-.524,2.215,.55],[-.011,2.215,.55],.039)
    m.rod(bronze,[.77,.11,.39],[.866,1.415,.39],.091,6,.512)
  })
}

export default function walk(m){
  const place=promenade(m,[-3460,-3902],0,[
    [-3459,-3996,2.52,0x4894c4],[-3456,-3992,2.71,0xbf5142],[-3451,-3987,2.23,0x496d89],
    [-3430,-3940,2.84,0x31739a],[-3427,-3935,2.46,0x3e816a],[-3425,-3930,2.78,0x6081b5],
    [-3422,-3884,2.61,0x305a92],[-3419,-3878,2.56,0xc6ceca],[-3407,-3846,2.61,0x4b7199],
  ])
  place.pose(...statue,-1.99,()=>janko(m))
}
