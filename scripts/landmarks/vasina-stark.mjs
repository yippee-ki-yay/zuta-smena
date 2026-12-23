// Vasina 3 has a restored white street facade and an unpainted return on
// the narrow lane beside the museum. The difference is intentional.
import {section,retail,sash,balcony,drain,ac,mould,crown,light,iron,night,stone,cream,range,ink,both,tint} from './vasina-kit.mjs'
export default function build(m){
  section(m,'stark',plot=>{
    const row=plot(393499249,{c:0xebe5d6,h:20.33,ref:6,roof:0x8d6454})
    row.side(6,7,F=>{
      const {w,l,r}=F
      crown(F,20.33,light,.226)
      retail(F,[
        ['Штарк',4.93,'beauty',0xf1dfc3,0xa43128,{font:'serif',italic:.06,lit:false}],
        ['DIOPTA OUTLET',8.41,'optics',0xa3ce37,0x383030,{font:'narrow',lit:false,cap:.734}],
        ['3',1.96,'portal',0x948473,light,{number:'3'}],
        ['TT CUTS',4.96,'shop',0x553a2f,cream,{font:'book',space:.163}]],3.692)
      for(let j=0;j<5;j++)range(5,l+2.031,r-2.031,(x,k)=>{
        const y=5.45+3.241*j
        sash(m,x,y,.021,1.931,j===1?2.161:1.691,{n:3,frame:0xe6e3dc,trim:0xdaccb5,
          blind:j===0&&k===0?.81:(k*13+j)%7===2?.72:j>1?.17:0,pediment:j===1})
        if(j===1)balcony(m,x,4.32+3.25,.071,2.431,'stone',.802,0xe7dfd1)
        if(m.near&&[3,7,8,12,15,17,23].includes(5*j+k))ac(m,x-1.418,y-.416,.082,.81)
      })
      drain(m,l+.214,F.b+.3,F.h)
      mould(m,0,3.824,.029,w,.132,.264,0xd3cbb8)
    })
    row.side(5,6,F=>{
      const {w,l,r,y}=F
      m.wall(0x766b64,0,9,.016,w,22.5)
      retail(F,[['',7,'portal',0x80756c,cream,{}],['TAZÉ',8.4,'bakery',0xc12b27],['TAZE TOPLO',6,'bakery',0x952519],['',3,'portal',0xd8ccae]],3.69,.058)
      range(7,l+1.71,r-1.62,(x,k)=>{
        for(let j=0;j<5;j++){
          const u=x+(k%2?.32:-.17),t=5.45+3.241*j
          sash(m,u,t,.04,k%2?1.6:1.04,1.743,{frame:0xaea697,trim:0x93897c,n:2})
          if(j===0&&k%3===1&&m.near)ac(m,u+1,t-.26,.09)
        }
      })
      drain(m,r-.133,y(r),20)
      if(m.near)mould(m,r-1.69,3.74,.031,3.25,.283,.545,0xe4dfcd)
    })
    row.rear([0,2,4],5)
    const bir=plot(119738803,{h:15.88,c:0xbba991,finish:2,ref:2,roof:0x9c5e46})
    bir.side(2,3,F=>{
      crown(F,15.88,0xdbc6ac)
      retail(F,[['5',2,'portal',0x8a7c6c,cream,{number:'5'}],['Biryani Central',8.3,'cafe',0x433029,0xffc563,{font:'serif',project:true,short:'BC',awning:0x704031}],['',5.4,'shop',0x8a776a]],4.019)
      const {l,r,w}=F
      mould(m,0,4.181,.012,w,.287,.238,0xcbb69e)
      for(let j=0;j<3;j++)range(5,l+1.79,r-1.79,(x,k)=>{
        const y=6.03+3.748*j
        sash(m,x,y,0,1.563,2.165,{frame:0xe0dbcf,trim:0xd5c0a5,fan:true,brow:j===0,pediment:j===0&&k===2,reveal:true})
        if(k===2&&j<2)balcony(m,x,y-1.146,.145,2.825,'metal')
      })
      for(const s of both)mould(m,s*(w/2-.367),10.13,.013,.515,11.602,.132,0xdbc8ad)
    })
    bir.rear([0],4)
    const food=plot(119738810,{c:0xbaada1,h:15.453,ref:8,roof:0x8e5a41})
    food.side(8,9,F=>{
      const {l,r,h,w}=F
      crown(F,h,0xe0d7bd)
      retail(F,[['Good Appetite',10,'bakery',0x463932,0xffebbf,{font:'book',project:true,short:'GA',awning:0x37322b}],['7',2.413,'portal',0x97866e,light,{number:'7'}],['',6.32,'shop',0x966d59],['',5.5,'portal',0x84766e]],3.84)
      mould(m,0,3.96,.012,w,.269,.27,0xd4c6b9)
      for(let i=0;i<3;i++)range(8,l+1.812,r-1.82,(x,j)=>{
        const y=5.658+i*3.584
        sash(m,x,y,.05,1.661,2.003,{frame:0xe1d8c9,reveal:i===0,fan:true,brow:i===1&&j>1&&j<6,blind:(i*9+j)%5===1?.412:0})
        if((j===2||j===5)&&i===1)balcony(m,x,y-1.131,.104,2.556,'metal',.779)
      })
      for(const s of both)drain(m,s*(w*.5-.15),0,15.27)
    })
    food.rear([0,2,4,6,11],4)
  })
}
