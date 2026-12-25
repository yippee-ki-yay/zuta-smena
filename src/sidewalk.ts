import {oldCity} from './city-things/lists'
import {woltPrint} from './delivery-print'
import { random } from './geo'
import { Builder, type P, type UV, UP, unit } from './mesh'
import { Signs, signQuad } from './signs'

const tyre=0x1c1c20, rubber=0x292b2e, graphite=0x3c3f44, alloy=0xadb1ad
const turn=2*Math.PI

/** Small objects share the block's two existing mesh batches and its enamel
 * sheet. Each local frame is right/up/forward in metres along the kerb. */
function frame(m: Builder,labels: Builder,signs: Signs,x:number,y:number,z:number,a:number){
  const c=Math.cos(a),s=Math.sin(a)
  const p=(r:number,h:number,f:number):P=>[x+c*r+s*f,y+h,z+s*r-c*f]
  const side=(r:number,h:number,f:number)=>unit([r*c+f*s,h,r*s-f*c])
  function box(r:number,h:number,f:number,w:number,H:number,d:number,col:number,yaw=0,k=0){
    m.box(...p(r,h,f),w,H,d,col,a+yaw,k)
  }
  function tube(start:P,end:P,rad:number,color:number,edges=6,top=rad,surface=0){
    m.tube(p(...start),p(...end),rad,color,edges,top,surface,.78)
  }
  function label(r:number,h:number,f:number,w:number,H:number,rotation:number,uv:UV){
    signQuad(labels,...p(r,h,f),w,H,a+rotation,uv)
  }
  // Thin annulus or a lathed tyre. Continuous normals keep the edge from
  // faceting in a passing headlamp.
  function ring(r:number,h:number,f:number,radius:number,thick:number,depth:number,color:number,n=22,k=0){
    const slices=thick>.025?7:4
    for(let i=0;i<=n;i++){
      const theta=i*turn/n,sn=Math.sin(theta),cs=Math.cos(theta)
      for(let j=0;j<=slices;j++){
        const t=(j+.5)*turn/slices,ct=Math.cos(t),st=Math.sin(t)
        const R=radius+thick*st
        const q=m.size
        m.vert(p(r+depth*ct,h+cs*R,f+sn*R),side(ct,cs*st,sn*st),i/n,j/slices,color,k)
        if(i&&j)m.indices.push(q-slices-2,q-1,q-slices-1,q-slices-1,q-1,q)
      }
    }
  }
  // Loft a shell along a short stack of elliptic sections. Each section is
  // [distance along the bike, height, half width, half height].
  function shell(profile:number[][],color:number,k=0){
    const count=14
    for(let i=0;i<profile.length;i++){
      const [f,h,w,H]=profile[i]
      for(let j=0;j<=count;j++){
        const t=turn*j/count
        const r=Math.sin(t),up=Math.cos(t)
        const [af,ah,aw,at]=profile[Math.max(0,i-1)]
        const [bf,bh,bw,bt]=profile[Math.min(i+1,profile.length-1)]
        const taper=-((bh-ah+up*(bt-at))*up+(bw-aw)*r*r)/Math.max(.001,bf-af)
        const q=m.size
        m.vert(p(r*w,h+up*H,f),side(r,up,taper),j/count,i/(profile.length-1),color,k,.82+.18*up)
        if(i&&j)m.indices.push(q-count-2,q-count-1,q-1,q-1,q-count-1,q)
      }
    }
  }
  return {box,tube,p,ring,label,shell,signs,m}
}
type Frame=ReturnType<typeof frame>

function courier({box,tube,ring,label,shell,signs}:Frame,blue:boolean){
  const paint=blue?0x03a9cc:0x444952,caseColor=0x00b3dc
  for(const z of [-.633,.642]){
    ring(0,.233,z,.18,.053,.061,tyre)
    ring(0,.233,z,.143,.012,.052,alloy,18,14)
    tube([-.069,.233,z],[.069,.233,z],.052,graphite,11)
    tube([-.063,.233,z],[-.069,.233,z],.096,0x767e81,12,.096,14)
    for(let i=0;i<6;i++){
      const t=i*turn/6
      tube([0,.233,z],[0,.233+.146*Math.sin(t),z+.146*Math.cos(t)],.019,alloy,5,.012,14)
    }
    for(const s of [-1,1]){
      tube([s*.084,.224,z],[s*.067,.61,z-.125],.022,graphite,7,.014)
      tube([s*.092,.218,z],[s*.092,.397,z-.057],.024,alloy,7,.023,14)
    }
  }
  // Swingarm, silencer and pillion pegs.
  tube([-.104,.227,-.68],[-.117,.213,-.219],.077,graphite,9,.102)
  tube([.162,.336,-.949],[.157,.207,-.304],.05,0x85898a,9,.041,14)
  tube([.162,.336,-.954],[.162,.341,-.957],.04,tyre,9,.001)
  for(const s of [-1,1])tube([s*.07,.257,-.234],[s*.226,.267,-.25],.02,rubber)
  box(0,.269,.08,.348,.077,.741,paint)
  box(0,.318,.085,.341,.023,.717,rubber)
  shell([[-.98,.607,.028,.04],[-.87,.567,.182,.11],[-.62,.551,.209,.144],[-.31,.53,.211,.217],[-.114,.482,.186,.202],[.025,.446,.116,.096]],paint)
  shell([[-.925,.699,.054,.022],[-.801,.733,.188,.065],[-.412,.723,.22,.073],[-.17,.695,.178,.061],[-.048,.702,.019,.009]],rubber)
  shell([[.21,.431,.11,.102],[.335,.564,.168,.283],[.452,.649,.221,.271],[.598,.7,.181,.202],[.656,.727,.015,.038]],paint)
  shell([[.37,.465,.031,.028],[.551,.488,.092,.048],[.71,.487,.088,.043],[.842,.435,.012,.008]],paint)
  box(0,.613,-.959,.273,.081,.043,0x942423)
  box(0,.479,-.948,.17,.119,.023,rubber)
  label(0,.485,-.966,.156,.1,0,signs.slot('scooter-plate',c=>{
    c.fillStyle='#f3f0d6';c.fillRect(0,0,256,64)
    c.fillStyle='#1c2328';c.font='bold 27px Arial';c.textAlign='center'
    c.fillText('BG  ▪  31',128,27);c.fillText('744',128,56)
  }))
  for(const s of [-1,1]){
    tube([0,.963,.373],[s*.357,1.018,.341],.02,graphite,7)
    tube([s*.238,1.006,.349],[s*.387,1.02,.341],.024,tyre,7)
    tube([s*.22,1.016,.357],[s*.32,1.205,.39],.009,0x8d9192,5,.008,14)
    box(s*.326,1.215,.39,.125,.072,.042,rubber,s*.24)
    box(s*.326,1.215,.37,.112,.061,.006,0xa2b0b6,s*.24,14)
    box(s*.172,.76,.559,.051,.038,.092,0xd37d22)
  }
  tube([0,.79,.413],[0,.978,.374],.061,graphite)
  tube([0,.961,.357],[0,.97,.537],.092,paint,12,.102)
  tube([0,.973,.539],[0,.973,.555],.091,0xd6d0b0,12,.074,14)
  box(0,.785,-.825,.44,.043,.486,graphite)
  box(0,1.017,-.826,.492,.42,.478,caseColor)
  for(const h of [.834,1.161,1.222])box(0,h,-.826,.51,.026,.493,rubber)
  for(const s of [-1,1]){
    box(.244*s,1.007,-.825,.017,.389,.032,rubber)
    box(.222*s,1.01,-1.062,.025,.382,.018,rubber)
  }
  const art=signs.slot('wolt',c=>{
    c.fillStyle='#00b3dc';c.fillRect(0,0,256,64)
    woltPrint(c,9,3,238,58)
  })
  box(0,.868,-1.067,.405,.015,.009,0xcad3c6)
  label(0,1.015,-1.074,.38,.158,0,art)
  for(const s of [-1,1]){
    box(.246*s,.868,-.826,.008,.015,.422,0xcad3c6)
    label(.256*s,1.015,-.829,.364,.151,s*Math.PI/2,art)
  }
  tube([-.095,.243,-.292],[-.263,.008,-.317],.013,graphite)
}

function cityBike(f:Frame,color:number){
  const {tube,ring,box}=f
  for(const d of [-.53,.53]){
    ring(0,.344,d,.329,.018,.019,rubber,22)
    ring(0,.344,d,.307,.01,.013,alloy,22,14)
    for(let i=0;i<10;i++){
      const t=i*turn/10
      tube([i%2?.033:-.033,.344,d],[0,.344+.305*Math.sin(t),d+.305*Math.cos(t)],.0026,0x747a78,3)
    }
    tube([-.056,.344,d],[.056,.344,d],.024,graphite,6)
  }
  for(const s of [-1,1]){
    tube([s*.045,.344,-.53],[s*.033,.293,-.089],.013,color,5)
    tube([s*.045,.344,-.53],[s*.018,.79,-.208],.012,color,5)
    tube([s*.046,.344,.53],[s*.021,.707,.389],.015,graphite,6,.019)
    tube([s*.07,.296,-.094],[s*.07,.296+.139*s,-.094],.012,alloy,5)
    box(s*.12,.296+.139*s,-.094,.092,.025,.078,rubber)
  }
  ring(.046,.298,-.096,.094,.013,.012,graphite,12)
  for(const h of [-.078,.078])tube([.045,.3+h,-.092],[.045,.344+.33*h,-.53],.006,tyre,4)
  tube([0,.293,-.089],[0,.855,-.224],.019,color)
  tube([0,.293,-.089],[0,.71,.39],.026,color)
  tube([0,.735,-.186],[0,.786,.354],.018,color)
  tube([0,.807,-.209],[0,.969,-.249],.016,alloy,6,.016,14)
  tube([0,.692,.398],[0,.884,.327],.021,color)
  tube([0,.884,.327],[0,1.02,.373],.014,alloy)
  tube([-.283,1.022,.367],[.283,1.022,.367],.015,graphite)
  box(0,.964,-.262,.16,.046,.219,0x482918)
  box(0,.91,-.372,.073,.034,.024,0xb63327)
}
function rack({tube}:Frame){
  for(const x of [-.11,.38]){
    for(const z of [-.379,.379])tube([x,-.029,z],[x,.775,z],.026,alloy,7,.023,14)
    tube([x,.762,-.387],[x,.762,.387],.024,alloy,7,.024,14)
  }
}


// Pole-mounted parking instructions and a low ticket cabinet.
function parking(f:Frame,zone:number){
  const {box,tube,label,signs}=f
  const col=[0xc63936,0xe6ad26,0x3c956e][zone]
  tube([0,-.06,0],[0,2.46,0],.037,0x8e948f,7)
  box(0,2.18,-.043,.505,.53,.03,0x909492)
  label(0,2.18,-.062,.5,.51,0,signs.icon('park'))
  box(0,1.702,-.047,.506,.284,.04,0xd1d1cb)
  label(0,1.705,-.072,.49,.255,0,signs.slot('sms'+zone,c=>{
    c.fillStyle='#f0f0e6';c.fillRect(0,0,256,64)
    c.fillStyle=['#bf352e','#d3a00f','#468860'][zone];c.fillRect(0,0,256,22)
    c.textAlign='center';c.font='bold 19px Arial';c.fillStyle='white';c.fillText('ЗОНА  '+(zone+1),128,18)
    c.fillStyle='#262831';c.font='bold 28px Arial';c.fillText('SMS 911'+(zone+1),128,46)
    c.font='bold 13px Arial';c.fillText('ПАРКИНГ СЕРВИС',128,61)
  }))
  box(0,.09,0,.412,.223,.39,0x55585a)
  box(0,.724,0,.355,1.13,.305,graphite)
  box(0,1.341,0,.395,.128,.347,col)
  box(0,1.133,-.157,.325,.247,.026,0x12171b)
  box(0,1.167,-.176,.246,.091,.014,0xacc2b6)
  box(0,.788,-.16,.262,.066,.019,tyre)
  box(0,.786,-.177,.196,.024,.016,alloy)
  for(const i of [-1,0,1])box(i*.082,1.067,-.171,.046,.033,.023,[0xbf5230,0xa6aaa8,0x649668][i+1])
  box(0,.323,-.158,.324,.101,.023,col)
}
function cabinet(f:Frame,tint:number){
  const {box,label,signs}=f
  box(0,.071,0,.602,.179,.387,0x565450)
  box(0,.721,0,.58,1.124,.368,tint)
  box(0,1.29,0,.621,.07,.41,0x858781)
  box(0,.72,-.185,.53,1.063,.033,0x4c5350)
  box(0,.724,-.203,.508,1.032,.026,tint)
  box(.187,.765,-.226,.023,.139,.022,graphite)
  for(let i=0;i<6;i++)box(0,.298+.042*i,-.223,.328,.021,.026,0x666d6d)
  const art=signs.slot('caution',c=>{
    c.fillStyle='#e6bb3e';c.fillRect(0,0,256,64)
    c.fillStyle='#272725';c.font='bold 27px Arial';c.textAlign='center'
    c.fillText('⚡  ОПАСНО',128,29);c.font='bold 19px Arial';c.fillText('ВИСОКИ НАПОН',128,55)
  })
  label(-.024,.986,-.219,.282,.144,0,art)
  box(-.071,.715,-.218,.196,.073,.011,0xedeee7,-.016)
  box(-.084,.704,-.226,.127,.024,.01,0x596166,-.025)
  box(.294,.592,.064,.013,.153,.095,0xcdc1a6)
}
function repairs(f:Frame){
  const {box,tube,label,signs}=f
  for(const side of [-1,1]){
    const x=side*.45
    box(x,.058,0,.304,.105,.439,rubber)
    box(x,.609,0,.058,1.083,.051,0x9b9c91)
    box(x,1.23,0,.079,.122,.064,graphite)
    tube([x,1.234,0],[x,1.341,0],.066,0xef7728,8,.056)
  }
  for(const h of [.323,.983]){
    box(0,h,0,1.253,.218,.06,0xe6dfcf)
    const paint=signs.slot('barrier',c=>{
      c.fillStyle='#e8e4da';c.fillRect(0,0,256,64)
      c.fillStyle='#af372e'
      for(let x=-20;x<260;x+=54){
        c.beginPath();c.moveTo(x,0);c.lineTo(x+27,0);c.lineTo(x+57,64);c.lineTo(x+30,64);c.fill()
      }
    })
    for(const side of [-1,1])label(0,h,side*.033,1.244,.205,side<0?0:Math.PI,paint)
  }
  for(const [x,z] of [[-.32,.6],[.496,.693]]){
    box(x,.032,z,.337,.06,.337,rubber,.08)
    for(let i=0;i<5;i++)tube([x,.06+i*.113,z],[x,.06+(i+1)*.113,z],.15-i*.024,i%2?0xe3dfd0:0xcf5532,10,.15-(i+1)*.024)
  }
}

const footprints={
  cabinet:[.61,.41,1.32],courier:[.71,2.03,1.17],bike:[.92,1.89,1.05],
  parking:[.41,.42,2.46],repair:[1.22,1.49,1.25],
}
type Prop=keyof typeof footprints
/** Kilograms the car feels as each one breaks off its mount. */
const weights:Record<Prop,number>={cabinet:110,courier:90,bike:22,parking:65,repair:40}
const sizes=Object.keys(footprints) as Prop[]

// Only a handful of anchored details in front of the school, restaurant and
// park. The delivery bike stays behind the line of the tram supports.
const forecourt:[number,number,number,Prop][]=[
  [5.26,3.79,-.49,'courier'],[14.9,2.78,1.42,'cabinet'],[-4.81,4.39,.12,'bike'],
]
interface Placement {
  /** Called before anything of a new object is drawn. */
  begin:()=>void
  add:(x:number,y:number,z:number,heading:number,w:number,d:number,h:number,mass:number)=>void
  inside:(x:number,z:number)=>boolean
  clear:(x:number,z:number,margin:number)=>boolean
  ground:(x:number,z:number)=>number
  paving:(x:number,z:number)=>boolean
}

/** A packed group per streamed block. Caps are conservative even at an
 * exceptionally dense junction. Occupancy is registered before traffic. */
export class Sidewalk {
  private counts={cabinet:0,bike:0,courier:0,parking:0,repair:0}
  constructor(private model:Builder,private labels:Builder,private signs:Signs,private shade:Builder,private site:Placement){
    const yaw=-.8755057
    for(const [forward,right,spin,prop] of forecourt){
      const x=792.042+Math.sin(yaw)*forward+Math.cos(yaw)*right
      const z=204.236-Math.cos(yaw)*forward+Math.sin(yaw)*right
      if(this.site.inside(x,z))this.place(x,z,yaw+spin,prop,37291)
    }
  }
  private place(x:number,z:number,yaw:number,prop:Prop,seed:number){
    const y=this.site.ground(x,z),rng=random(seed)
    const [w,d,h]=footprints[prop]
    this.site.begin()
    const f=frame(this.model,this.labels,this.signs,x,y,z,yaw)
    const shadow=(r:number,t:number):P=>{
      const [a,,b]=f.p(r,0,t)
      return [a,this.site.ground(a,b)+.031,b]
    }
    this.shade.quad(shadow(-w,d),shadow(-w,-d),shadow(w,-d),shadow(w,d),0xffffff,0,undefined,1,UP)
    switch(prop){
      case 'courier':courier(f,rng()<.46);break
      case 'bike':rack(f);cityBike(f,[0x566252,0xd18931,0xa35536,0x517385][Math.floor(rng()*4)]);break
      case 'parking':parking(f,Math.hypot(x,z)<920?0:Math.hypot(x,z)<1750?1:2);break
      case 'cabinet':cabinet(f,rng()<.5?0x737f74:0x73766f);if(oldCity(x))f.label(0,.52,-.236,.44,.22,0,this.signs.tag(seed%8));break
      case 'repair':repairs(f);break
    }
    this.counts[prop]++
    this.site.add(x,y,z,yaw,w,d,h,weights[prop])
  }
  offer(x:number,z:number,heading:number,seed:number,marked:boolean){
    const {site}=this
    if(x< -5300||x>1800||z< -2570||z>1740||!site.inside(x,z)||!site.paving(x,z))return
    const rng=random(seed)
    // East of the Sava the signs of the parking zones have their own rows.
    const own=oldCity(x),ticket=marked&&!own&&rng()<.52
    const prop=ticket?'parking':sizes[Math.floor(rng()*sizes.length)]
    const quota={cabinet:9,bike:5,courier:3,parking:5,repair:1}
    if(this.counts[prop]>=quota[prop]||prop==='parking'&&(!marked||own)||prop==='repair'&&rng()>.38)return
    const yaw=prop==='parking'?heading-.993:prop==='courier'?heading+.53*(rng()-.5):heading
    const [w,d]=footprints[prop],y=site.ground(x,z)
    const c=Math.cos(yaw),s=Math.sin(yaw)
    if(!site.clear(x,z,.63))return
    for(const u of [-w*.56,w*.56])for(const v of [-d*.56,d*.56]){
      const ax=x+u*c+v*s,az=z+u*s-v*c
      if(!site.paving(ax,az)||!site.clear(ax,az,.44)||Math.abs(site.ground(ax,az)-y)>.044)return
    }
    this.place(x,z,yaw,prop,seed+14466)
  }
}
