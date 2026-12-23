import {sites,plot} from './petar-plots.mjs'
import {slabs,entry,stripe,gowns,display} from './petar-shop.mjs'
import {range,number,ledge,pane,hip,cornice,stock,ac,streetPlate,metal,milk,balcony,ink} from './dusan-kit.mjs'
const site=sites.hamel

function gifts(m){
  const a=plot(m,site,'gift',2,7.781,0xd2b18b,0x87533f)
  hip(m,a.plan,a.base+7.781,1.985)
  a.face(2,(w,at)=>{
    cornice(m,w,7.781,0xe3ccb1)
    ledge(m,0xdbc3a7,0,3.609,.047,w,.225,.13)
    range(4,-4.901,4.901,(x,i)=>{
      pane(m,x,5.617,1.47,2.061,{frame:0xeee1c8,top:true,blind:i===3?.46:.08})
      ledge(m,0xf0dec6,x,6.848,.021,1.891,.177,.174)
      if(m.near)for(const s of [-1,1])ledge(m,0xe4cdb1,x+s*.874,5.624,.021,.147,2.274,.077)
    })
    streetPlate(m,-5.427,3.996,.051,'КРАЉА ПЕТРА')
    entry(m,-4.19,at(-4.19),2.524,3.148,0x504239)
    const x=1.879,b=at(x)
    display(m,x,b,.051,8.442,2.768,{frame:0x4c4138,door:3,bays:6,transom:.426,art:stock(m,[0xcb7a38,0xae3f36,0x427c78,0x857552,0x699f91,0xbc805d],22,3,.398)})
    ledge(m,0x603d31,x,b+3.065,.026,8.496,.559,.424)
    if(m.near){
      ink(m,'Gift ShowRoom',x-.984,b+3.065,.479,4.216,.33,0xffe1a4,{font:'serif'})
      ink(m,'POKLON SA IDEJOM',x+2.798,b+3.039,.481,2.437,.166,0xf3eece,{font:'narrow'})
      for(let i=0;i<5;i++){
        const u=x-3.537+i*1.417
        m.wall(0xd3a756,u,b+2.564,.381,.155,.131)
        m.wall(0xf2dca9,u,b+2.57,.395,.031,.145)
        m.wall(0xf2dca9,u,b+2.604,.399,.165,.028)
      }
    }
    number(m,-2.616,b+2.151,.097,'65')
  })
  a.face(3,(w,at)=>{
    range(4,-5.351,5.351,(x,i)=>{
      pane(m,x,5.617,1.583,2.061,{top:true,blind:i===1?.526:.083})
      pane(m,x,at(x)+1.994,1.744,1.913,{frame:0x78614b})
    })
    cornice(m,w,7.781)
  })
  a.back(0,2,4,3.511,1.945)
}

function atelier(m){
  const a=plot(m,site,'giftSide',2,7.539,0xbfb9ac,0x986145)
  a.face(2,(w,at)=>{
    const alder=0x544035,rose=0xd9b0a4
    for(let i=-1;i<=1;i++){
      pane(m,i*2.782,5.486,1.697,2.096,{top:true,frame:0x8e7765,blind:i===0?.64:.192})
      ledge(m,0xede1c5,i*2.782,4.257,.037,2.047,.142,.194)
    }
    cornice(m,w,7.539)
    ledge(m,0xd1c8bb,0,3.574,.047,w,.173,.174)
    const x=-.139,b=at(x)
    display(m,x,b,.05,7.896,2.796,{bays:5,door:2,frame:alder,paneColor:0x635344,transom:.324,art:gowns(m,[0x39494d,0xb89074,0x535749,0x704331,0x6a585d,0xc59788])})
    stripe(m,x,b+3.383,.114,7.962,1.33,rose,0xebd5be)
    if(m.near){
      ledge(m,0xead8c4,x,b+2.957,1.359,2.697,.361,.134)
      ink(m,'L’ATELIER',x,b+2.957,1.52,2.416,.219,0x432e25,{font:'serif',lit:false})
    }
    number(m,4.174,2.136,.078,'67')
  })
  a.back(0,2,3,3.563,1.942)
}

function hamel(m){
  const a=plot(m,site,'hamel',2,24.701,0xbca998,0x59544f)
  a.face(2,(w,at)=>{
    const slab=0xab8b7a
    cornice(m,w,24.701,0xd1bea6,.525)
    ledge(m,0x54453e,0,1.626,.001,w,4.341,.081)
    for(let i=0;i<7;i++){
      const b=3.945+i*2.899
      ledge(m,slab,0,b,.076,w,.264,.129)
      for(let j=0;j<6;j++){
        const x=-9.53+j*3.812,loggia=j===0||j===5||i===6
        pane(m,x,b+1.407,loggia?2.812:2.486,loggia?2.321:1.632,{count:3,frame:0xe4ddd6,
          blind:[0,.514,.023,0,.836,.086,.186][(i*3+j)%7],blindColor:(j+i)%3?0xae9a86:0xedd5b1})
        if(loggia){
          balcony(m,x,b+.229,3.45,{panel:slab,rail:0x66574c,d:.993,glass:i===4||i===1&&j===5})
          if(m.near)ledge(m,0x846958,x,b+.687,.992,3.431,.102,.146)
        }
      }
      if(i%2===1)ac(m,i%3?3.929:-3.924,b+1.098)
    }
    entry(m,1.165,at(1.165),2.064,3.297,0x65544c,.098)
    number(m,2.398,2.182,.116,'69')
    const x=-5.584,b=at(x)
    display(m,x,b,.137,10.241,3.077,{bays:7,door:3,frame:0x211f22,paneColor:0x444147,transom:.374,
      art:gowns(m,[0x91766c,0x21232d,0x874747,0x252122,0xd7bba1,0x3a333c,0x24242a,0xa28578])})
    ledge(m,0x262425,x,b+3.365,.112,10.452,.576,.436)
    if(m.near)ink(m,'HAMEL',x,b+3.348,.576,4.188,.337,0xfbf1dd,{font:'book',space:.224})
    for(const u of [4.548,8.795]){
      const b=at(u)
      display(m,u,b+.162,.137,3.971,3.024,{bays:3,frame:metal,door:u<5?1:-1,art:gowns(m,[0xb09777,0x696366,0x968681])})
    }
  })
  a.back(0,7,7,2.898,5.312)
  a.back(3,5,4,2.898,11.105)
}

export default function showrooms(m){
  gifts(m)
  atelier(m)
  hamel(m)
  slabs(m,site,-97.952,-85.019,-5.947,-6.192,-3.187,-3.192)
  slabs(m,site,-85.019,-53.301,-6.192,-6.308,-3.192,-3.208)
}
