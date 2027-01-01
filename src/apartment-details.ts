import {shopPoint,moulding,type ShopFace} from './frontage-trim'
import {Builder,colorScale} from './mesh'
import {random} from './geo'
import {dressBalcony,flowerBox} from './balcony'

export interface ApartmentFace extends ShopFace {
  floor:number;story:number;floors:number;style:number;start:number;phase:number;repeats:number
  balcony?:{at:number;width:number}
  tint:number;stone:number;gaps:[number,number][]
}

// Measured on a 434-unit square per facade, from the top left. Each
// sheet has two different rows, sometimes offset from the storey line.
interface Layout {
  bays:number[][];rows:number[][];divisions?:number
}
export const layouts:Record<number,Layout>={
  0:{bays:[[45,114],[182,251],[319,388]],rows:[[275,401,315],[64,185,104]]},
  1:{bays:[[46,115],[188,257],[330,399]],rows:[[270,402,316],[51,168,98]]},
  2:{bays:[[45,112],[184,251],[324,391]],rows:[[295,418,332],[58,194,100]]},
  3:{bays:[[40,122],[181,262],[320,402]],rows:[[295,421,337],[50,193,97]]},
  4:{bays:[[28,119],[173,262],[317,406]],rows:[[261,396,300],[41,176,81]],divisions:3},
  5:{bays:[[23,122],[321,416]],rows:[[257,365],[49,156]]},
  6:{bays:[[22,118],[315,411]],rows:[[246,365],[44,162]]},
  7:{bays:[[14,113],[149,293],[321,420]],rows:[[241,369],[36,161]]},
  11:{bays:[[72,160],[282,372]],rows:[[258,380],[36,164]]}
}
export function hasApartmentDetails(style:number,story:number,tile:number){
  return Object.hasOwn(layouts,style)&&story>=2.25&&story<=5.1&&tile>=4.9&&tile<=14
}

// The equipment sits clear of the wall on two steel brackets. The fan,
// blades and guard are geometry so the grille stands off the rotor.
function condenser(m:Builder,s:ShopFace,x:number,y:number,w:number,h:number,side:number,pipe:number,pipeX?:number){
  const body=[0xd2d1c9,0xbcbdb7,0xd9d5c6,0xc6cbcd][Math.abs(Math.round(x*3+y))%4],steel=0x878880,dark=0x292e30
  const point=(u:number,v:number,z:number)=>shopPoint(s,x+u,y+v,z)
  const part=(u:number,v:number,a:number,b:number,d:number,e:number,c:number)=>
    moulding(m,s,x+u-a/2,x+u+a/2,y+v-b/2,y+v+b/2,d,e,c,65)
  const a=w*.5,b=h*.5
  part(0,-b+.075,w*.81,.075,.004,.041,steel)
  for(const u of [-w*.31,w*.31]){
    part(u,-b+.064,.046,.29,0,.055,steel)
    part(u,-b-.041,.05,.038,.024,.397,steel)
    part(u,-b-.011,.065,.025,.14,.345,dark)
  }
  const outlet=side*(a+.016)
  part(outlet,-.07,.042,.18,.145,.247,steel)
  m.tube(point(outlet,-.085,.201),point(outlet,-.085,.048),.024,0xb2b0a2,6)
  if(pipe){
    const riser=pipeX===undefined?outlet:pipeX-x
    m.tube(point(outlet,-.085,.048),point(riser,-.085,.048),.022,0xbeb6a7,6)
    m.tube(point(riser,-.085,.048),point(riser,pipe,.048),.022,0xbeb6a7,6)
    part(riser,pipe,.088,.07,.002,.077,steel)
  }
  // The slim side grilles are visible when passing along the pavement.
  for(const sign of [-1,1])for(let i=0;i<5;i++){
    const u=(a+.002)*sign,z=.126+.027*i
    m.quad(point(u,-b*.61,z),point(u,b*.65,z),point(u,b*.65,z+.012),point(u,-b*.61,z+.012),0x454c49,65)
  }
  const center=shopPoint(s,x,y,.235)
  m.box(center[0],y,center[2],w,h,.306,body,s.angle,65)
  part(0,b-.012,w+.012,.026,.075,.398,0xe9e6db)
  part(0,.017-b,w-.007,.024,.386,.396,steel)
  part(side*a*.51,0,.011,h-.021,.387,.394,steel)
  part(side*a*.735,b*.54,.10,.035,.387,.398,0x365468)
  part(side*a*.83,b*.54,.029,.035,.398,.403,0xac4835)
  for(let i=0;i<6;i++)part(side*a*.74,(i-5)*.026,.115,.009,.388,.394,0x696f70)
  const r=Math.min(h*.422,w*.331),cx=-side*w*.111
  const polar=(t:number,r:number,d:number)=>point(cx+Math.cos(t)*r,Math.sin(t)*r,d)
  const ring=(rad:number,width:number,d:number,color:number,steps:number)=>{
    for(let i=0;i<steps;i++){
      const t=i*2*Math.PI/steps,u=(i+1)*2*Math.PI/steps
      m.quad(polar(t,rad,d),polar(u,rad,d),polar(u,rad+width,d),polar(t,rad+width,d),color,65)
    }
  }
  const hub=point(cx,0,.391)
  for(let i=0;i<20;i++){
    const t=Math.PI*i/10,u=Math.PI*(i+1)/10
    m.tri(hub,polar(u,r,.391),polar(t,r,.391),0x10171b)
    if(i%5===0)m.quad(polar(t,.03,.396),polar(t+.95,.045,.397),polar(t+.39,r*.94,.40),polar(t-.39,r*.82,.396),0x505757,65)
    if(i%2===0)m.quad(polar(t,.021,.414),polar(t+.11,.021,.414),polar(t+.022,r,.414),polar(t-.015,r,.414),steel,65)
  }
  ring(r-.009,.019,.413,steel,20)
  for(const k of [.37,.57,.78])ring(k*r,.005,.417,0x717777,16)
  ring(.001,.036,.419,0x596463,12)
}

// A pale slatted roller on the concrete sheet can be painted to match
// each flat. When raised, fill the old printed blind with clean glazing.
function shutter(m:Builder,s:ApartmentFace,l:number,r:number,b:number,t:number,printed:number,
  shade:number,drop:number,col:number){
  const p=(x:number,y:number,d:number)=>shopPoint(s,x,y,d)
  const stop=t-.04-(t-b-.1)*drop
  if(stop>printed+.006){
    // Two unobstructed double casements, one with lace and one with plants.
    const lace=shade>.5
    const u=s.start+Math.floor(l*s.repeats/s.len),v=Math.floor(s.phase+(t-s.floor)/(s.story*2))
    m.quad(p(l,b,.014),p(l,t,.014),p(r,t,.014),p(r,b,.014),s.tint,lace?7:6,
      lace?[u+.731,v+.643,u+.947,v+.88]:[u+.053,v+.157,u+.271,v+.391],.85)
  }
  if(drop===0)return stop
  const a=l+.016,c=r-.016,top=t-.012
  moulding(m,s,a,c,stop,top,.053,.107,col,65,'rail')
  // Keep slat pitch in metres even on fully lowered shutters.
  const count=Math.ceil((top-stop)/.86)
  for(let k=0;k<count;k++){
    const y=stop+(top-stop)*k/count,h=stop+(top-stop)*(k+1)/count
    m.quad(p(a,y,.111),p(a,h,.111),p(c,h,.111),p(c,y,.111),col,6,
      [.063,.762,.263,.762+(h-y)*.126],.95)
  }
  moulding(m,s,a,c,stop-.021,stop+.012,.052,.136,colorScale(col,.73),65)
  return stop
}

export function apartmentDetails(m:Builder,s:ApartmentFace){
  const {style,floor,story,floors,phase,repeats,len,stone}=s
  const layout=layouts[style],tile=len/repeats
  if(!hasApartmentDetails(style,story,tile))return
  // The atlas sampler in materials.ts discards .7% on either side and .9% vertically.
  const padX=434*.007,spanX=434-2*padX,spanY=217*(1-2*.009)
  // Coordinates distinguish faces which happen to share an atlas offset.
  const seed=Math.imul(Math.round(s.x*10),73856093)^Math.imul(Math.round(s.z*10),19349663)^s.start
  const modern=style>=5
  const finishes=modern?[0xc3c4c0,0x909994,0xd8d6c7,0x9ea8ab]:style>=3?[0x504038,0x483a31,0x624c3c]:[0xdad5c8,0xbeb8a7]
  const frame=finishes[(seed>>>0)%finishes.length]
  const rollers=style===7?[0x505963,0x465569,0x617574,0xc3bda7]:[0xf8f6ed,0xc3c8cb,0xa39c8d,0x78928c]
  const railColor=[0x535d5a,0x6d635a,0x404850,0x8a8e85][(seed>>>8)%4]
  const p=(x:number,y:number,d:number)=>shopPoint(s,x,y,d)
  const trim=(a:number,b:number,y:number,h:number,d:number,color:number,axis:'post'|'rail'|'block'='block')=>
    moulding(m,s,a,b,y,h,0,d,color,modern?65:0,axis)
  // Keep the decorated stone and worn paint on the projecting surfaces.
  // Sample the exact same UV rectangle as the wall under each piece.
  const facing=(a:number,b:number,y:number,h:number,d:number)=>{
    m.quad(p(a,y,d),p(a,h,d),p(b,h,d),p(b,y,d),s.tint,style+1,
      [s.start+a/tile,phase+(y-floor)/(2*story),s.start+b/tile,phase+(h-floor)/(2*story)],.85)
  }
  // A downpipe with stand-off bands, clear of the first column of windows.
  if(len>5&&s.start%3!==1&&!s.gaps.some(([l])=>l<.22)&&tile*(layout.bays[0][0]-padX)/spanX>.24){
    const x=.091,d=.119,end=floor+story*floors-.06
    const metal=0x686965
    m.tube(p(x,floor+.37,d),p(x,end,d),.057,metal,8,.057,65)
    m.tube(p(x,floor+.37,d),p(x,floor+.15,.246),.057,metal,8,.057,65)
    for(let i=0;i<Math.min(floors,6);i++){
      const y=floor+story*i+.71
      m.tube(p(x,y,d),p(x,y+.063,d),.067,0x999890,8,.067,65)
      moulding(m,s,x-.028,x+.028,y+.004,y+.058,0,d,metal)
    }
  }
  for(let level=0;level<Math.min(4,floors);level++){
    const upper=(level+Math.round(phase*2))%2
    const [top,base,bar]=layout.rows[upper]
    const bottom=floor+story*level
    const Y=(v:number)=>bottom+story*(217+(upper?0:spanY)-v)/spanY
    const free=(a:number,b:number)=>a>=.015&&b<=len-.015&&(level>0||!s.gaps.some(([l,r])=>a<r&&b>l))
    if(level&&s.balcony){
      const {at,width}=s.balcony
      dressBalcony(m,s,at-width/2,at+width/2,bottom+.146,bottom+.94,1,seed,level)
    }
    for(let i=0;i<repeats;i++){
      const stack=seed+Math.imul(i,104729)
      const X=(v:number)=>tile*(i+(v-padX)/spanX)
      for(const [j,[left,right]] of layout.bays.entries()){
        const l=X(left),r=X(right),b=Y(base),t=Y(top),mid=(r+l)/2
        if(r-l<.64||l<.098||r>len-.098)continue
        if(!free(l-.083,r+.083)){
          // An entrance can replace part of a bay on a narrow frontage.
          if(!level&&s.gaps.length)for(const [a,end] of [[l,r],[r,l]]){
            const sign=Math.sign(end-a)
            const edge=sign>0?Math.min(r,...s.gaps.filter(g=>g[0]>l).map(g=>g[0])):Math.max(l,...s.gaps.filter(g=>g[1]<r).map(g=>g[1]))
            const start=a-sign*.072,stop=edge-sign*.02
            const left=Math.min(start,stop),right=Math.max(start,stop)
            if(sign*(stop-start)<.41||!free(left,right))continue
            trim(left,right,b-.09,b,.23,frame)
            trim(left,right,t-.04,t+.035,.09,frame)
            trim(a-.049,a+.049,b,t-.04,.09,frame,'post')
          }
          continue
        }
        const depth=modern?.098:.134
        const sill=modern?0xbbb9ae:colorScale(stone,.79)
        trim(l-.076,r+.076,b-.09,b,.235,sill)
        trim(l-.049,r+.049,b,b+.052,.146,frame)
        trim(l-.049,r+.049,t-.04,t+.035,depth,frame)
        for(const x of [l,r])trim(x-.049,x+.049,b+.052,t-.04,depth,frame,'post')
        if(!modern){
          const w=Math.min(.2,l-.004,len-r)
          if(w>.07&&free(l-w,r+w)){
            for(const x of [l-w,r+.05]){
              const end=x+w-.05
              trim(x,end,b,t,depth-.015,sill,'post')
              facing(x,end,b,t,depth-.011)
            }
            trim(l-w,r+w,t,t+.11,.176,sill)
            facing(l-w,r+w,t,t+.11,.18)
          }
        }
        let blind=0
        if(style===7&&j!==1)blind=j===0?(upper?106:300):(upper?123:315)
        if(style===5)blind=j===0?(upper?108:0):(upper?65:331)
        if(style===6)blind=j===0?(upper?109:302):(upper?0:337)
        if(style===11)blind=upper?84:312
        const rng=random(stack+level*4099+j*193)
        const original=blind?Y(blind):t-.04
        let stop=original
        const roll=rng()
        if((modern||style===4)&&(blind||roll<.31)){
          // Keep some original windows. Else vary the drop independently
          // from the finish, which is usually shared across the building.
          const drop=[0,.12,.26,.39,.54,.66,.81,.97][Math.floor(rng()*8)]
          const col=rollers[rng()<.57?(seed>>>12)%3:Math.floor(rng()*rollers.length)]
          stop=shutter(m,s,l,r,b,t,original,rng(),drop,col)
        }
        const underUnit=style===7&&!upper&&!j
        if(!underUnit&&level>0&&stop-b>.58&&rng()<.17){
          const w=Math.min(.86,(r-l)*.61)
          flowerBox(m,s,mid,b+.052,.179,w,rng)
        }
        const n=layout.divisions??(style===7&&j===1?3:2)
        for(let k=1;k<n;k++){
          const x=n===2?mid:l+(r-l)*k/n
          trim(x-.035,x+.035,b+.05,stop,.059,frame,'post')
        }
        if(bar&&Y(bar)<stop)trim(l+.05,r-.05,Y(bar)-.038,Y(bar)+.038,.073,frame,'rail')
        if(style===11&&free(l-.39,r+.39)){
          for(const a of [l-.39,r+.05]){
            trim(a,a+.34,b,t,.13,0x523b2a)
            facing(a,a+.34,b,t,.136)
          }
        }
      }
      if(style===5||style===6){
        const l=X(149),r=X(286)
        if(free(l,r)){
          const h=Y(style===5?(upper?156:363):(upper?159:361))
          const reach=level===0?.17:.64
          const base=Math.max(bottom+.012,h-.83)
          trim(l,r,base,h,reach,0x8d877b)
          facing(l,r,base,h,reach+.005)
          const metal=railColor
          for(const x of [l+.036,(l+r)/2,r-.036]){
            moulding(m,s,x-.017,x+.017,h,h+.38,reach-.046,reach-.012,metal)
          }
          for(const y of [h+.18,h+.37]){
            moulding(m,s,l,r,y,y+.032,reach-.055,reach,metal)
            for(const x of [l,r-.032])moulding(m,s,x,x+.032,y,y+.032,0,reach,metal)
          }
          dressBalcony(m,s,l,r,h,h+.37,reach,seed,level,i)
        }
      }
      // Continue the adjacent glass or plaster across the original printed
      // unit. Otherwise a second fan is revealed at glancing angles.
      const patch=(left:number,right:number,top:number,base:number,u:number,v:number,offset=0)=>{
        const a=X(left),b=X(right),y=Y(base),t=Y(top)
        m.quad(p(a,y,.008),p(a,t,.008),p(b,t,.008),p(b,y,.008),offset?colorScale(s.tint,.83):s.tint,style+1,
          [s.start+X(u)/tile,phase+(y-floor)/(2*story)+offset,s.start+X(v)/tile,phase+(t-floor)/(2*story)+offset],.73)
      }
      if(style===7&&!upper&&free(X(80),X(144))){
        patch(84,112,310,360,22,48)
        patch(112,144,310,365,116,144,.49)
        const w=Math.min(1.08,tile*.115)
        condenser(m,s,X(113),Y(332),w,Math.min(.61,story*.174),1,.388*story,X(121))
      }else if(style===5&&!upper&&free(X(70),X(136))){
        patch(74,131,367,411,26,73)
        condenser(m,s,X(101),Y(385),Math.min(1.05,tile*.112),Math.min(.52,story*.151),1,0)
      }else if(style===5&&upper&&free(X(247),X(302))){
        patch(254,297,42,81,244,253)
        condenser(m,s,X(275),Y(60),Math.min(.95,tile*.096),Math.min(.55,story*.153),-1,0)
      }else if((style===3||style===4)&&level&&tile>=8.4&&free(X(114),X(176))&&(s.start+level*7+i*3)%5===1){
        condenser(m,s,X(146),bottom+1.31,.81,.53,-1,.84)
      }
    }
  }
}
