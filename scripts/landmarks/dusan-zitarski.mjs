import {sites,plots} from './dusan-plots.mjs'
import {house, ink, milk, metal, range, sides, tint, cornice, ledge, stone,
  number, streetPlate, pane, balcony, ac, display, stock, projecting, pavement} from './dusan-kit.mjs'
import {between} from './kit.mjs'
const site=sites.zitarski
const ivory=0xe0ded7, stonework=0xd3d1ca, moulding=0xbebcb7, soot=0x413e39, zinc=0x7a7973

function balusters(m,x,y,w){
  if(!m.near)return
  ledge(m,ivory,x,y,.102,w+.234,.083,.112)
  ledge(m,tint(ivory,.87),x,y-.462,.073,w+.185,.071,.117)
  range(10,x-w*.468,x+w*.468,u=>{
    m.wall(0xb8b5ae,u,y-.227,.126,.071,.433)
    for(const s of sides)m.face(0xc2bfb9,[u-.059,y-.198+s*.168,.142],[u+.059,y-.198+s*.168,.142],
      [u+.033,y-.11+s*.168,.142],[u-.033,y-.11+s*.168,.142])
  })
}

function ironwork(m,x,b){
  const w=2.642
  balcony(m,x,b,w,{d:.907,sill:moulding,rail:0x28282a})
  if(!m.near)return
  ledge(m,ivory,x,b-.195,.043,w+.057,.115,.938)
  for(const s of sides){
    const u=x+s*.898
    ledge(m,ivory,u,b-.325,.034,.29,.21,.702)
    ledge(m,moulding,u,b-.462,.043,.211,.115,.429)
  }
  m.wall(0x242524,x,b+.79,1.028,2.554,.046)
  const iron=0x343333
  range(5,x-.959,x+.959,u=>{
    const flat=(p,q)=>m.face(iron,[u+p[0]-.017,b+p[1],1.012],[u+p[0]+.017,b+p[1],1.012],
      [u+q[0]+.017,b+q[1],1.012],[u+q[0]-.017,b+q[1],1.012])
    for(const s of sides){
      flat([0,.279],[.156*s,.465])
      flat([.156*s,.465],[0,.663])
    }
  })
}

// Shallow fluted attic panels and flower relief on both street elevations.
function relief(m,w,top,corner){
  ledge(m,0xd2d0c9,0,top-.475,.014,w,.924,.203)
  ledge(m,ivory,0,top-.961,.009,w,.13,.406)
  ledge(m,0xb6b3ac,0,top-1.107,.006,w,.163,.335)
  if(!m.near)return
  ledge(m,zinc,0,top,.019,w,.066,.256)
  ledge(m,ivory,0,top-.123,.087,w,.091,.177)
  if(corner)return
  const n=Math.round(w/3.878)
  for(let j=0;j<n;j++){
    const x=w*((j+.5)/n-.5),y=top-.531
    m.wall(moulding,x,y,.245,2.94,.583)
    m.wall(0xd9d7cf,x,y,.256,2.84,.511)
    for(const s of sides)for(let i=0;i<3;i++){
      const u=x+s*(.272+.396*i)
      m.tri(0xc8c5bf,[u-.142,y-.141,.28],[u+.166,y-.115,.28],[u+s*.128,y+.126,.291])
      m.tri(0xebe9e5,[u-.122,y-.107,.304],[u+.132,y-.086,.304],[u+s*.146,y+.145,.293])
    }
    m.box(ivory,x,y,.279,.128,.276,.036,'b')
  }
}

function stoneFace(m,w,top,corner=false){
  relief(m,w,top,corner)
  for(const [y,h,d,c] of [[.232,.718,.073,0x80796e],[4.212,.093,.171,moulding],
    [4.321,.113,.254,ivory],[4.411,.073,.166,moulding],[8.092,.078,.097,ivory]])
    ledge(m,c,0,y,.003,w,h,d)
  if(!m.near)return
  for(let i=0;i<6;i++)m.wall(0x8b8680,0,.673+.607*i,.031,w,.03)
  for(let i=0;i<13;i++)m.wall(0xaaa8a3,0,4.71+.536*i,.019,w,.019)
}

// Žitarski dom. In the photo the corner forms a narrow splayed pier,
// represented in the extract by a right angle. Trim just its visible shell.
function grainHouse(m){
  const top=13.338
  const ring=plots.zito.slice()
  const point=ring[7]
  ring.splice(7,1,between(point,ring[6],1.028/19.211),between(point,ring[8],1.029/27.095))
  const a=house(m,site,'zito',6,top,stonework,0x786152,2,ring)
  a.face(7,w=>{
    stoneFace(m,w,top,true)
    const copy='ЖИТАРСКИ ДОМ'
    for(const [i,ch] of Array.from(copy).entries()){
      if(ch===' ')continue
      ink(m,ch,0,11.59-i*.562,.076,.738,.423,0x252527,{lit:false,depth:.044,stretch:ch==='Ж'})
    }
    ink(m,'1927',0,4.886,.073,.745,.219,0x262629,{lit:false,depth:.03})
  })
  for(const side of [6,8])a.face(side,(w,at)=>{
    const cara=side===6,n=cara?5:7
    stoneFace(m,w,top)
    if(m.near){
      for(const s of [-1,1])m.box(moulding,s*(w/2-.243),7.933,.055,.064,6.876,.077,'b')
      m.box(zinc,cara?w/2-.118:-w/2+.171,6.637,.132,.119,12.79,.119,'b')
    }
    for(let k=0;k<n;k++){
      const x=w*((k+.5)/n-.5)
      const rail=(cara?k===2:k>=2&&k<=4)
      pane(m,x,6.403,1.991,2.412,{count:3,top:true,frame:0xf1f0ea,blind:(k+(cara?0:2))%4?.986:.162,
        blindColor:0xcacac5,glass:0x626462})
      balusters(m,x,5.04,2.047)
      pane(m,x,rail?9.723:10.044,1.938,rail?3.025:2.313,{frame:0xefefea,count:3,top:true,
        blind:k===n-2?.238:0,blindColor:0xc6bebb,glass:0x545c61})
      if(rail)ironwork(m,x,8.165)
      if(k===0||k===3)ac(m,x+1.462,7.121,.096)
      if(!cara&&k===3)continue
      const pharmacy=cara?k<3:k>4,bar=!cara&&k<=2
      const y=Math.max(.048,at(x))
      const props={bays:2,door:(cara?k===0:k===1)?1:-1,frame:0x353739,paneColor:0x4e5c62,transom:.837}
      if(pharmacy)props.art=stock(m,[0xf4e3bf,0x8cb9b3,0xc7dbd5,0xd4b59a,0xe1e4d8],8,3,.29,ivory)
      if(bar){
        props.art=stock(m,[0x994831,0xc97533,0x6e8b75,0x95acb8,0xb49d69],9,2,.362,0xb1884c,'bar')
        props.light=0xff9862
        props.paneColor=0x50393c
      }
      display(m,x,y,.048,w/n-.909,3.815-y,props)
      if(pharmacy&&cara&&k===1){
        m.wall(0x316267,x,3.391,.454,2.66,.629)
        ink(m,'Maelia',x,3.46,.478,2.114,.381,0xedf8dc,{font:'book',space:.043})
      }
      if(!cara&&k===2){
        m.wall(0x3e2a2e,x,3.405,.456,2.592,.548)
        ink(m,'NEW MONEY',x,3.428,.483,2.367,.278,0xffb564,{font:'serif',space:.086})
      }
    }
    if(cara){
      streetPlate(m,-w/2+.383,3.468,.461,'ЦАРА ДУШАНА')
      projecting(m,-.737,3.226,.666,.677,0x164c4b,()=>{
        m.lit(()=>{
          m.wall(0x53dd9a,0,0,.022,.563,.203)
          m.wall(0x54dc95,0,0,.035,.202,.563)
        })
      })
    }else{
      streetPlate(m,w/2-.351,3.481,.424,'ДОБРАЧИНА')
      const foot=at(0)
      display(m,0,foot,.057,2.488,3.961-foot,{door:1,frame:0x51463e,bays:3,transom:.576})
      number(m,1.45,2.87,.083,'43')
      ledge(m,0xa59d8b,0,foot+.056,.059,2.801,.115,.683)
      ledge(m,0xb4ab9f,0,foot+.173,.064,2.611,.127,.418)
    }
  })
  a.back(9,2,4,3.64,6.408)
  a.back(4,2,3,3.64,6.408)
  for(const side of [6,8])a.face(side,w=>{
    // The lower roof is hidden by the paneled attic. Set the ridges
    // behind both cornices so neither end projects onto a side street.
    const l=-w/2+.036,r=w/2-.036,h=top-.014
    const q=[l,h,-.023],s=[r,h,-.023],v=[l,h,-6.207],t=[r,h,-6.207]
    const u=[l+2.778,h+1.466,-3.119],k=[r-2.778,h+1.466,-3.119]
    stone(m,()=>{
      m.face(0x9e624a,q,s,k,u)
      m.face(0x8c5445,t,v,u,k)
      m.tri(0x975844,s,t,k)
      m.tri(0x955544,v,q,u)
    },6)
    if(m.near)m.rod(0x834e43,u,k,.076,5)
  })
  a.face(6,w=>{
    if(m.near)for(const x of [-5.771,w*.33]){
      m.box(0x746660,x,13.885,-1.994,.876,2.192,.809,'d')
      m.box(0x4b4743,x,15.019,-1.994,.943,.129,.936,'d')
    }
  })
}

function sideHouse(m){
  const top=15.968
  const a=house(m,site,'kuca',1,top,0xe1ded6,0x755d4e)
  a.face(1,(w,at)=>{
    cornice(m,w,top,0xe2dfd3,.387)
    ledge(m,0x918c85,0,.39,.006,w,1.144,.088)
    ledge(m,0xcac6bd,0,3.897,0,w,.163,.211)
    ledge(m,0xeceae4,0,4.05,0,w,.084,.275)
    for(let j=0;j<4;j++){
      range(5,-6.292,6.292,(x,i)=>{
        pane(m,x,5.42+j*2.822,i===2?2.067:1.67,1.972,{top:true,count:i===2?3:2,
          blind:(i+j*3)%6===2?.686:0,blindColor:i===1?0x937363:0xbbb497})
        if(j===0&&i===1||j===2&&i===4)ac(m,x-.746,4.221+j*2.822,.169)
      })
    }
    const entry=.053*w
    const y=at(entry)
    display(m,entry,y,.038,2.115,3.494-y,{door:0,bays:2,frame:0x695344,paneColor:0x363736,transom:.688})
    number(m,entry+1.286,2.617,.066,'74')
    if(m.near){
      for(const x of [-6.054,-2.811,4.059,6.619]){
        pane(m,x,2.238,1.54,2.358,{frame:milk,top:true,blind:x<0?.734:.109,blindColor:0xa9a59d})
        range(7,x-.811,x+.811,(u,k)=>{
          m.wall(0x5d5d56,u,2.23,.128,.036,2.392)
          if(k===1||k===5)for(const s of sides)m.rod(0x72716a,[u,2.563,.158],[u+s*.238,1.671,.154],.019,4)
        })
        m.wall(0x626460,x,1.381,.149,1.702,.043)
        ledge(m,0xc5bfb0,x,1.031,.093,1.897,.126,.209)
      }
      for(const x of [-7.828,7.828])m.box(0x968e83,x,7.698,.137,.109,15.332,.11,'b')
      for(const x of [-4.657,-1.016,3.039])m.wall(0xaba497,x,2.286,.031,.039,3.161)
    }
  })
  a.back(3,4,5,2.821,5.42)
}

function bakery(m){
  const top=21.584
  const a=house(m,site,'prva',1,top,0xccc4b4)
  a.face(1,(w,at)=>{
    cornice(m,w,top,0xd4cabc)
    ledge(m,0x867a6e,0,1.756,.008,w,4.059,.066)
    ledge(m,0xb2aaa2,0,3.873,.011,w,.279,.268)
    const door=-.01*w
    display(m,door,at(door),.081,2.635,3.384,{door:1,bays:2,frame:0x79614e})
    number(m,door+1.641,2.818,.123,'72')
    const x=.224*w
    display(m,x,.191,.141,4.151,2.467,{bays:3,door:2,frame:0xaa3325,
      art:stock(m,[0xe09d4d,0xebbc7e,0xb58649,0xd89b5a],9,3,.331,0xbd9a69,'bread'),light:0xffcd7a})
    ledge(m,0x9d3524,x,3.012,.14,4.566,.673,.296)
    ink(m,'ПРВА ПЕКАРА',x,3.018,.45,4.056,.383,0xffdf98)
    if(m.near){
      for(const side of sides)m.box(0xa93927,x+side*2.237,1.482,.434,.083,2.751,.202)
      for(const u of [-7.958,-4.34,8.143]){
        pane(m,u,2.161,2.021,2.357,{frame:0xb8b4a7,z:.103,count:3,top:true,blind:u>0?.833:.168})
        for(let k=-4;k<=4;k++)m.wall(0x373a39,u+.213*k,2.143,.236,.035,2.291)
      }
    }
    for(let j=0;j<5;j++){
      const y=5.874+3.376*j
      range(6,-8.106,8.106,(u,k)=>{
        const slab=k===1||k===4
        pane(m,u,y-(slab?.313:0),slab?2.419:1.842,slab?2.566:1.943,{top:true,
          count:slab?3:2,blind:(k+2*j)%7===4?.711:0,blindColor:0xbba68e})
        if(slab)balcony(m,u,y-1.48,3.074,{rail:zinc,panel:j===3?0x8c8272:0,glass:j===1&&k===4})
        if((k+3*j)%9===2)ac(m,u-.774,y-1.356,.095)
      })
    }
    if(m.near)for(const sx of sides){
      const x=sx*(w/2-.127)
      m.box(0x786d61,x,10.372,.141,.086,20.622,.108,'b')
    }
  })
  a.back(5,5,3,3.376,5.874)
  a.back(7,5,2,3.376,5.874)
}
export default function zitarski(m){
  bakery(m)
  sideHouse(m)
  grainHouse(m)
  pavement(m,site,20.705,74.39,16.81,17.061,9.344,10.057,true)
}
