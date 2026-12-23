import {sites,plot} from './petar-plots.mjs'
import {slabs,entry,stripe,scents,display} from './petar-shop.mjs'
import {range,sides,number,streetPlate,ledge,pane,ac,cornice,stock,balcony,ink,metal,milk,pi,projecting} from './dusan-kit.mjs'

const site=sites.royal
const granite=0x929293,sand=0xc2ac8e,dark=0x312d29,frame=0x443c34,brass=0xb89555,light=0xffecd2
const fragrance=[0xb9b3a5,0xd3af76,0xac8f48,0xb78046,0xe0ccaa]

function royal(m){
  const a=plot(m,site,'royal',0,30.751,sand,0x666462)
  a.face(0,(w,at)=>{
    const pitch=(w-.932)/6
    ledge(m,granite,0,2.847,.006,w,8.586,.146)
    // The hotel's six long ribbons alternate two tones of render. The top
    // floor sits behind an extended eave. Granite continues up to level two.
    range(6,-pitch*2.5,pitch*2.5,(x,i)=>{
      ledge(m,0x897a6e,x,18.743,.017,1.573,23.127,.075)
      for(let j=0;j<7;j++){
        pane(m,x,8.788+3.296*j,1.532,1.743,{frame,z:.104,count:1,sill:false,glass:(i+2*j)%3===1?0x595c63:0x596471,
          blind:i===4&&j===2||j===0&&i===5?.862:.076,blindColor:0xbcb29f})
      }
      pane(m,x,29.656,1.512,1.291,{frame,z:.104,sill:false,count:1})
    })
    range(7,-3*pitch,3*pitch,x=>ledge(m,sand,x,17.975,.041,pitch-1.571,21.442,.444))
    ledge(m,0x564c45,0,28.826,.027,w,.266,.573)
    cornice(m,w,30.751,0x6e6259,.812)
    if(m.near){
      for(let j=0;j<11;j++)m.wall(0x78777a,0,.137+.623*j,.167,w,.018)
      for(let i=0;i<11;i++)m.wall(0x737378,(i-5)*w/11,3.574,.166,.019,7.064)
    }
    for(const x of [-5.786,0,5.786]){
      const width=x===0?5.36:3.577
      pane(m,x,5.248,width,2.398,{frame,z:.179,count:x===0?3:2,sill:false})
      if(x===0)continue
      const b=at(x)
      display(m,x,b+.183,.187,width,3.477-b,{frame:dark,bays:2,paneColor:0x64503d,transom:.761,
        art:stock(m,[0x4b422a,0xb3a279,0xa08444,0x392f25],9,2,.421,0x8d6b3f,'bar')})
    }
    display(m,0,.012,.182,5.636,3.674,{bays:5,door:2,frame:dark,paneColor:0x5c5145,transom:1.144})
    ledge(m,dark,0,6.972,.113,w+.033,.682,1.478)
    if(m.near){
      ledge(m,0x5c5145,0,6.996,1.585,w+.074,.65,.092)
      ink(m,'ROYAL  INN',.431,7.077,1.711,7.486,.657,0xfff4e5,{font:'serif',depth:.069,space:.151})
      m.box(0x231e1b,-4.063,7.106,1.778,1.091,.912,.246)
      ink(m,'R',-4.079,7.094,1.932,.692,.664,light,{font:'serif'})
      for(let i=0;i<8;i++)m.lit(()=>m.box(light,(i-3.5)*1.916,6.621,1.111,.259,.043,.255,'t'))
      const x=2.957
      m.box(dark,x,10.113,.949,.311,5.197,1.068)
      for(const s of sides)m.at(x+s*.167,10.113,.949,-s*pi/2,()=>{
        for(const [i,c] of [...'ROYAL INN'].entries())if(c!==' ')ink(m,c,0,2.171-i*.534,.014,.706,.449,light,{font:'serif'})
      })
      ledge(m,dark,0,3.648,.149,6.599,.219,1.777)
      ledge(m,brass,0,3.549,1.843,6.646,.039,.112)
      ink(m,'ROYAL INN',0,3.054,.598,2.721,.324,light,{font:'serif'})
      for(const x of [-2.928,2.928]){
        ledge(m,dark,x,1.593,.216,.189,3.942,.483)
        ledge(m,brass,x,1.948,.704,.143,.749,.057)
        m.lit(()=>m.wall(light,x,1.972,.778,.087,.623))
      }
      for(let k=0;k<4;k++){
        const x=(k-1.5)*.314
        for(let l=0;l<5;l++){
          const a=2*pi*l/5,b=2*pi*(l+2)/5
          m.tri(brass,[x,2.739,.622],[x+Math.sin(b)*.138,2.739+Math.cos(b)*.138,.622],[x+Math.sin(a)*.138,2.739+Math.cos(a)*.138,.622])
        }
      }
      number(m,-3.537,2.235,.176,'56')
    }
  })
  a.back(4,8,4,3.293,5.288)
  a.back(3,5,6,3.297,15.392)
}

// The rounded bays on #54 are visible at the right of the hotel photos.
function aroma(m){
  const a=plot(m,site,'aroma',0,19.697,0xbaa48c,0x765e52)
  a.face(0,(w,at)=>{
    cornice(m,w,19.697,0xc8b499)
    for(let j=0;j<5;j++){
      const y=5.233+j*3.061
      for(const x of [-1.287,1.287])pane(m,x,y,1.578,1.851,{frame:0x605247,top:true,blind:j===2?.58:0})
      for(const x of [-4.836,4.836]){
        m.drum(0xb7a18d,x,y,-1.184,2.084,3.07,m.near?21:9)
        m.drum(0x806f5d,x,y-1.455,-1.184,2.171,.185,m.near?21:9)
        for(const k of [-1,0,1]){
          const t=k*.498
          m.at(x,0,-1.184,t,()=>pane(m,0,y,.965,1.811,{frame:0x635246,z:2.077,count:1,top:true,sill:false,blind:k===-1&&j===2?.89:.03}))
        }
      }
      if(j%2)balcony(m,0,y-1.239,4.224,{d:.881,rail:0x5a4633})
    }
    ac(m,2.566,10.787)
    ledge(m,0xbba890,0,3.681,.029,w,.229,.463)
    const x=1.396,b=at(x)
    display(m,x,b,.061,9.993,2.767,{frame:0x5e6059,bays:7,door:4,transom:.353,paneColor:0x657065,
      art:stock(m,[0xc87834,0x6e9b52,0xcfc068,0x416468,0xb43c2f,0x7f6545],29,4,.386)})
    entry(m,-5.222,at(-5.222),2.214,3.096,0x6d665a)
    number(m,-3.903,2.221,.071,'54')
    ledge(m,0x5f882e,x,b+3.106,.079,10.121,.595,.428)
    if(m.near){
      ink(m,'aroma',x,b+3.137,.537,3.362,.415,0xfffde7,{font:'bold'})
      ink(m,'MARKET',x+2.128,b+3.096,.537,1.461,.187,0xe9f1cf,{font:'narrow'})
      projecting(m,-3.5,3.083,.672,.608,0x588536,()=>ink(m,'aroma',0,0,.019,.604,.129,0xf6f4d9))
    }
  })
  a.back(7,4,4,3.061,5.259)
  a.back(6,5,4,3.061,5.259)
}

function pastries(m){
  return (x,b,z,w)=>{
    const icing=[0xd79493,0xc7ac69,0xab926d,0x985952,0xebe0c3]
    for(let j=0;j<3;j++){
      const y=b+.624+j*.401
      ledge(m,0xb38f73,x,y,z,w-.144,.051,.05)
      m.lit(()=>m.wall(0xf1cd96,x,y-.038,z+.044,w-.219,.014))
      for(let i=0;i<17;i++){
        const u=x+w*(i-8)/17
        const d=icing[(i+j*3)%icing.length]
        m.wall(0x73452a,u,y+.101,z+.032,.293,.15)
        m.wall(0xe5cca5,u,y+.105,z+.047,.294,.024)
        m.wall(d,u,y+.186,z+.043,.308,.054)
        m.archFill(0xe6c4a5,u-.068,y+.212,z+.053,.073,.05,7)
        m.archFill(0xb83e2a,u+.044,y+.212,z+.051,.035,.043,6)
      }
    }
  }
}

function cakes(m){
  const a=plot(m,site,'pasteli',0,21.853,0xbfb49c,0x756e64)
  for(const i of [0,5])a.face(i,(w,at)=>{
    const n=i===0?4:11
    cornice(m,w,21.853,0xddd1c0,.367)
    ledge(m,0x988773,0,3.876,.027,w,.276,.227)
    ledge(m,0xd5c7ae,0,18.352,.026,w,.212,.143)
    range(n,-w/2+1.586,w/2-1.586,(x,k)=>{
      for(let j=0;j<5;j++){
        const y=5.869+j*3.517,polished=j===4,deep=i===5&&k%4===2&&j<4
        pane(m,x,y,polished?1.48:1.768,deep?2.399:2.039,{top:!polished,frame:0xddd8c6,blind:[.082,.72,.023,.301,0][(j+k*2)%5]})
        if(deep)balcony(m,x,y-1.256,2.694,{d:.745,rail:metal,sill:0xc9b99d})
        if(m.near&&j===0)ledge(m,0xd4c8b1,x,y+1.239,.066,2.169,.141,.124)
      }
      if(k%3===1)ac(m,x+1.173,8.327+k%2*7.046)
    })
    if(i===0){
      const x=1.544,b=at(x)
      display(m,x,b,.066,8.782,3.036,{frame:0x2b3231,bays:6,door:4,transom:.515,
        paneColor:0x55483b,art:scents(m,fragrance,33,4,0x675135)})
      ledge(m,0x282928,x,b+3.315,.026,8.963,.552,.38)
      if(m.near)ink(m,'metropoliten',x,b+3.33,.438,5.287,.298,0xfff7e1,{font:'book',space:.067})
      entry(m,-4.475,at(-4.475),2.369,3.103,0x474539)
      number(m,-3.076,2.196,.094,'52')
      streetPlate(m,5.052,4.424,.051,'КРАЉА ПЕТРА')
      return
    }
    for(const [x,w] of [[-14.243,6.281],[-9.065,3.008],[13.213,5.765]]){
      display(m,x,at(x)+.144,.053,w,3.106,{frame:0x423c33,bays:w<4?2:4,transom:.496,paneColor:0x51493e,
        art:scents(m,fragrance,Math.round(w*2.714),3,0x604a3d)})
    }
    entry(m,-6.511,at(-6.511),1.739,3.142,0x655344)
    number(m,-5.46,2.167,.071,'9')
    for(const [x,w,pink] of [[-1.706,7.081,true],[6.435,6.966,false]]){
      const c=pink?0xca9e97:0x553033,b=at(x)
      const art=pink?pastries(m)
        :stock(m,[0x563628,0x443f33,0xae9858,0x43492c],18,4,.428,0x664534,'bar')
      display(m,x,b,.071,w,2.867,{frame:pink?0xd8b5a9:0x422e2a,bays:5,door:2,art,transom:.514})
      ledge(m,c,x,b+3.204,.051,w+.126,.611,.446)
      if(m.near)ink(m,pink?'Pasteli  Cake Shop':'VINA MOSAICA',x,b+3.225,.531,w*.757,.33,0xfff4de,{font:'serif'})
      if(pink)stripe(m,x,b+2.867,.224,w,1.186,c,milk)
    }
    streetPlate(m,-16.129,4.436,.062,'ЗМАЈА ОД НОЋАЈА')
  })
  a.back(4,5,3,3.517,5.869)
}

export default function hotel(m){
  royal(m)
  aroma(m)
  cakes(m)
  slabs(m,site,-95.487,-82.904,7.079,7.182,3.314,3.267)
  slabs(m,site,-82.904,-53.402,7.182,7.753,3.267,3.236)
}
