import rings from './slavija-nozzles.json' with {type:'json'}
import {rad} from './kit.mjs'

export default function slavija(m) {
  const granite=0x73767b,iron=0x484c59,n=m.near?136:48
  m.lathe(granite,0,0,0,[[16.55,-2.5],[16.55,.06],[16.29,.109],[16.22,.109],[16.22,.76],[16.14,.807],[15.98,.807],[15.98,.68],[0,.68]],n)
  m.reflect(()=>m.drum(0x416972,0,.716,0,15.989,.052,n))
  m.lathe(0x746f62,0,0,0,[[19.75,-.25],[19.75,.047],[19.54,.047],[19.54,.006]],n)
  m.lathe(0x948978,0,0,0,[[16.89,-.25],[16.89,.039],[16.47,.039]],n)
  m.radial(6,18.9,0,()=>{
    m.rod(iron,[0,-.22,0],[0,11.36,0],.176,m.near?10:5,.091)
    m.rod(iron,[0,10.74,0],[0,11.68,1.23],.062,6,.049)
    m.rod(iron,[0,11.68,1.23],[0,11.91,3.78],.052,6,.043)
    m.box(iron,0,11.91,3.96,.41,.164,.98)
    if(!m.near)return
    m.lit(()=>m.box(0xfff4de,0,11.82,4,.342,.027,.75))
    m.drum(0x545660,0,.36,0,.243,.79,10,.203)
    for(const y of [.76,2.31,5.75,6.4,6.71,7.9,10.61])
      m.drum(0x81838a,0,y,0,.191-y*.007,.114)
    m.rod(iron,[0,6.97,0],[0,7.25,1.35],.035,5)
    m.rod(iron,[0,7.25,1.35],[0,7.6,0],.026,5)
    // Small paired tricolours on the lamp standards.
    for(const side of [-1,1]){
      m.rod(0x575a62,[0,5.42,0],[side*.997,6.14,0],.029,5)
      for(let i=0;i<3;i++)m.box([0xc43738,0x152e52,0xe8e6da][i],side*.72,5.79-i*.215,0,.62,.213,.028)
    }
    m.box(0x484f56,.137,6.18,.13,.32,.256,.176)
    m.box(0xe3dabe,.158,6.185,.228,.236,.155,.035)
    // Attachment to the outer contact network. A slightly sagging span is
    // continuous with a dropper over the outer transit lane.
    for(const dx of [-1,1]){
      m.rod(0x363c44,[0,6.6,0],[dx*5.68,6.13,9.1],.016,4)
      m.rod(0x363c44,[dx*5.68,6.13,9.1],[dx*10.1,5.97,15.94],.016,4)
      m.rod(0x484943,[dx*10.1,5.97,15.94],[dx*10.1,5.48,15.94],.022,4)
      m.drum(0x686660,dx*10.1,5.945,15.94,.072,.14,6)
    }
  },-134.5*rad)
  if(!m.near)return
  m.lathe(0x4c4b50,0,0,0,[[16.392,.127],[16.392,.181],[16.232,.183],[16.232,.301],[16.195,.301]],n)
  m.radial(120,16.205,.476,()=>m.box(0x4c4c50,0,0,0,.026,.61,.044))
  m.radial(75,16.21,.712,()=>m.box(0xdadbd1,0,0,0,.173,.049,.036))
  m.radial(4,17.89,.037,()=>{
    m.box(0xbdb8a8,0,0,0,1.73,.056,1.38)
    m.box(0x504f4e,0,.025,0,1.54,.054,1.21)
    for(let j=-5;j<=5;j++)m.box(0x6e7374,0,.058,j*.098,1.48,.023,.044)
  },.32)
  for (const [count,radius] of rings) {
    m.radial(count,radius,.748,()=>{
      m.drum(0x3d4d51,0,0,0,radius<1?.076:.128,.045,7)
      m.drum(0xc4c7b7,0,.056,0,.041,.076,6,.036)
    })
  }
}
