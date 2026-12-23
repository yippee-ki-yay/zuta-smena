// Ustanička 127c. Origin at the head of stair way 1073116700.
// Two broader elevations have eight hotel rooms per row. The short walls
// expose concrete either side of a narrow ribbon of stair / suite windows.
import {pi,range} from './kit.mjs'
import {sign} from './lettering.mjs'
import {canopyLetters} from './vozdovac-letters.mjs'

const cream=0xc9c3b4,stone=0xc7c7c3,pier=0x79766d,frame=0x544f49,metal=0xb8bcc0
const dark=0x2b3031,brown=0x754938,shadow=0x373333,border=0x929494,lip=0x63605a
const wh=2.84,plinth=5.185,table=plinth+17*wh,roof=table+4.05
const signage='HOTEL SRBIJA'

function room(m,x,y,w,i,f){
  const unit=(i*71+f*29+i*f*73)%17
  const open=unit===4||unit===6||unit===11||unit===15
  const band=w*.91
  const y0=y+1.91
  m.wall(frame,x,y0,.075,band,1.715)
  const lit=[0x977355,0xae916a,0xb6935b,0xb0a58c,0x97734a]
  const colour=open?lit[(f+i)%5]:[0x607279,0x586368,0x47535c,0x485358,0x6f7c7e][(unit+3)%5]
  const pane=()=>m.wall(colour,x,y0,.098,band-.12,1.58)
  if(open)m.lit(pane)
  else m.reflect(pane)
  m.wall(m.shade(stone,.035),x,y+.508,.077,band,1.005)
  const track=x+(i%2?-1:1)*(band*.285)
  m.wall(0x343c40,track,y0,.131,.067,1.61)
  m.wall(0x62686a,x,y+1.05,.127,band,.068)
  if(!m.near)return
  m.wall(0x413e3d,x,y+.06,.099,band,.063)
  m.wall(0x514b47,x,y+wh-.085,.1,band,.084)
  m.wall(0x6b6562,x,y0,.125,.046,1.62)
  const left=x-band*.435
  if(unit%3!==1) {
    const width=.13+.068*(unit%7),x0=left+.5*width
    m.wall(open?0xdcc6a3:0x958f86,x0,y0,.109,width,1.53)
    for(let k=0;k<3;k++)m.wall(open?0xad936f:0x736e68,x0+(k-1)*width*.25,y0,.117,.025,1.47)
  }
  if(unit%3===1||unit%5===2) {
    const u=x+band*.307
    m.box(0xb3b2a9,u,y+.72,.273,.824,.54,.39,'b')
    m.wall(0x7b7770,u-.044,y+.72,.479,.586,.414)
    for(let k=-2;k<3;k++)m.wall(0xb5b4af,u-.044,y+.72+k*.076,.494,.568,.039)
    m.wall(0x344356,u+.306,y+.85,.492,.13,.08)
    m.rod(0x69635d,[u-.28,y+.414,.36],[u-.28,y+.216,.087],.028,4)
    m.rod(0x69635d,[u+.28,y+.414,.36],[u+.28,y+.216,.087],.028,4)
  }
}

function rooms(m,w,count){
  const span=w/count
  if(m.near){
    for(let f=0;f<17;f++)range(count,-w*.5+span*.5,w*.5-span*.5,(x,i)=>room(m,x,plinth+f*wh,span,i,f))
    range(count+1,-w*.5,w*.5,(x,i)=>{
      m.box(pier,x,(plinth+table)*.5,.101,span*.085,17*wh,.218,'btd')
      m.wall(0x978f85,x,(plinth+table)*.5,.227,span*.059,17*wh)
    })
  }else{
    for(let f=0;f<17;f++){
      m.reflect(()=>m.wall(0x556065,0,plinth+1.92+wh*f,.08,w,1.6))
      m.wall(0xa9a9a6,0,plinth+.5+wh*f,.08,w,1.)
    }
    range(count+1,-w*.5,w*.5,x=>m.wall(pier,x,(plinth+table)*.5,.21,.32,17*wh))
  }
}

function crown(m,w,word){
  const a=table
  m.reflect(()=>m.wall(0x4c626a,0,a+2.04,.02,w-.7,2.36))
  m.box(0x7b7d7b,0,a+.47,.04,w,.72,.14,'b')
  m.box(0x9b9790,0,a+3.58,.04,w,.86,.14,'b')
  m.wall(shadow,0,a+3.17,.127,w,.122)
  const n=Math.floor(w/1.54)
  range(n+1,-w*.5+.33,w*.5-.33,(x,i)=>{
    if(m.near)m.box(0x696866,x,a+1.99,.141,.102,2.34,.19,'btd')
    if(i%3===2)m.lit(()=>m.wall(0xc39d6e,x-w/n*.5,a+2.887,.078,w/n-.21,.133))
  })
  if(word){
    const size=w>30?1.76:1.34
    range(7,-size*5.5,size*5.5,x=>{
      m.box(dark,x,roof+size*.71,-1.72,.085,size*1.39,.093)
      if(m.near)m.rod(frame,[x,roof+.02,-2.88],[x,roof+size*1.33,-1.72],.05,4)
    })
    m.box(dark,0,roof+.27,-1.72,size*12.8,.09,.14)
    m.box(dark,0,roof+size*1.13,-1.72,size*12.1,.065,.1)
    if(m.near)m.lit(()=>sign(m,0xf1e7d4,signage,0,roof+.37,-1.59,size,.117,0,1.039))
  }
}

function entrance(m){
  // Paired red runners cross both the risers and the treads. Chamfered
  // nosings and strips on the handrails pick up passing headlights.
  const red=0x96232c
  m.box(0x625955,0,.496,.412,7.18,2.04,.991,'d')
  m.reflect(()=>m.wall(0x2a383b,0,2.99,.125,6.54,3.52))
  // The reception beyond the dark sliders is visible in the lower panes.
  m.wall(0x876447,0,2.065,.142,6.432,.936)
  m.wall(0x372d27,0,2.497,.158,6.42,.092)
  for(const x of [-2.33,-.762,.762,2.33]){
    m.wall(0x5b4336,x,3.29,.149,1.414,1.07)
    m.lit(()=>m.wall(0xd0a871,x,3.697,.157,1.414,.069))
    m.wall(0xb18660,x-.361,3.244,.158,.156,.832)
    m.wall(0x453930,x-.117,3.241,.168,.098,.832)
  }
  for(let k=-4;k<=4;k++)m.box(metal,k*.805,3.014,.172,k===0?.155:.058,3.33,.102,'btd')
  for(const h of [1.537,2.55,2.68,3.761,4.673])m.wall(h===2.55?0xbba787:metal,0,h,.234,6.5,h===2.55?.115:.045)
  for(const side of [-1,1]){
    for(const x of [.73,2.487])m.rod(0xd1b989,[x*side,2.285,.289],[x*side,2.916,.289],.029,7)
    m.wall(0x343831,side*3.363,3.17,.12,.532,1.17)
    m.wall(0x373531,side*3.379,3.99,.13,.56,.41)
    m.wall(0xcab07e,side*3.378,4,.149,.418,.09)
    m.lit(()=>m.wall(0xddad71,1.56*side,4.41,.171,2.873,.158))
    for(const z of [1.16,3.996]){
      m.box(0xa3a8aa,side*3.505,2.074,z,.553,5.38,.516,'d')
      for(const y of [1.49,2.783,4.058])m.wall(0x6c7275,side*3.505,y,z+.269,.555,.02)
      m.box(lip,side*3.505,3.449,z+.303,.12,.38,.13)
      m.lit(()=>m.wall(0xffcf97,side*3.505,3.459,z+.377,.101,.236))
    }
    m.rod(0x454547,[side*3.194,2.52,.694],[side*3.194,.938,4.164],.052,7,.052,true)
    for(const z of [1.05,2.49,3.95])m.rod(0x6e6b63,[side*3.194,2.834-z*.455,z],[side*3.194,1.9-z*.455,z],.034,5)
  }
  for(let i=0;i<10;i++){
    const y=1.477-.154*i,z=1.038+.321*i
    m.box(i%2?0x89817c:0x938580,0,y-.319,z,6.396,.638,.325,'bd')
    m.box(0xbebbb1,0,y-.016,z+.151,6.4,.033,.038,'bd')
    for(const side of [-1,1]){
      m.box(red,1.431*side,y+.008,z,1.588,.027,.343,'bd')
      m.wall(red,1.431*side,y-.064,z+.183,1.588,.167)
    }
  }
  m.box(0xc2bcae,0,4.855,2.48,10.03,.278,5.067,'b')
  m.box(0x8d1e29,0,4.912,2.495,10.11,.119,5.119,'b')
  m.box(0x413838,0,5.002,2.501,10.07,.039,5.086,'b')
  for(const z of [.77,1.73,2.698,3.674,4.541])for(const x of [-2.69,-1.562,-.545,.545,1.562,2.69]){
    if(Math.abs(x)>2&&z>4)continue
    m.drum(0x969289,x,4.663,z,.118,.146,8)
    m.lit(()=>m.drum(0xffd19b,x,4.581,z,.099,.034,8))
  }
  // Built-up white block letters on a metal backing rail.
  for(const h of [5.146,5.724])m.box(shadow,0,h,4.835,9.074,.071,.072)
  canopyLetters(m)
  for(const s of [-1,1]){
    const x=s*4.361,z=4.015
    m.box(0xbebfb6,x,.141,z,.93,1.03,.878,'d')
    m.box(0x453b36,x,.662,z,.833,.047,.779)
    m.drum(0x635444,x,1.132,z,.061,1,7)
    for(let k=0;k<6;k++)m.ball(m.shade(0x365132,.235),x+.08*Math.sin(k*2.9),.884+.187*k,z,.243-k*.022,.251,.235-k*.02,7,4)
  }
}

function annex(m){
  m.dressed(()=>{
    m.box(cream,13.39,1.84,-18.063,5.38,6.64,40.315,'d')
    m.box(0xb6ada2,25.17,1.875,-26.401,18.218,6.71,17.04,'d')
  },9)
  m.box(lip,13.39,5.204,-18.055,5.623,.246,40.55,'d')
  m.box(lip,25.17,5.315,-26.4,18.41,.235,17.32,'d')
  m.at(25.18,0,-17.82,0,()=>{
    m.reflect(()=>m.wall(0x455755,0,2.722,.09,17.79,3.37))
    range(11,-8.916,8.916,x=>m.box(0x818180,x,2.723,.151,.141,3.51,.15,'btd'))
    m.box(0xc0b6a6,0,4.698,.63,18.38,.213,1.293)
    m.lit(()=>m.wall(0xcd9f68,0,4.115,.123,17.91,.132))
  })
  m.reflect(()=>m.wall(0x4b5552,13.369,2.45,2.159,4.92,3.736))
  if(m.near){
    for(const x of [11.352,12.33,13.35,14.37,15.35])m.box(metal,x,2.61,2.205,.093,4.11,.13,'btd')
    for(const z of [-25.92,-30.223,-32.331])m.box(0x807f75,22.474,5.722,z,3.649,.93,1.85,'d')
    m.box(0x444346,13.406,4.463,2.312,4.876,.678,.32)
    m.lit(()=>sign(m,0xbcb4a0,'RESTORAN',13.406,4.302,2.496,.314,.123))
  }
}

export default function hotel(m){
  m.at(0,0,0,-.04475,()=>{
    m.dressed(()=>{
      m.box(cream,-.46,(table-1.8)*.5,-17.503,22.34,table+1.8,35.008,'d')
      m.box(brown,3.39,(table-.99)*.5,-36.58,5.604,table+.99,3.33,'d')
    },9)
    for(const s of [-1,1]){
      m.at(-.46+s*11.179,0,-17.499,-s*pi/2,()=>rooms(m,34.873,8))
      m.at(-.46,0,-17.494+s*17.507,s>0?0:pi,()=>rooms(m,8.754,2))
    }
    m.box(shadow,-.46,table-.259,-17.55,22.722,.482,35.681)
    m.box(0x7c7a78,-.46,table+2.02,-17.693,24.494,4.061,38.72)
    m.box(0xbebfbf,-.46,roof,-17.693,24.814,.24,39.034)
    m.box(0x787572,-.46,roof+.124,-17.693,24.26,.106,38.443,'d')
    m.box(0x807976,3.417,roof+.745,-33.699,5.69,1.456,7.917,'d')
    for(const s of [-1,1]){
      m.at(-.46+s*12.25,0,-17.693,-s*pi/2,()=>crown(m,38.716,true))
      m.at(-.46,0,-17.693+s*19.364,s>0?0:pi,()=>crown(m,24.48,s>0))
    }
    for(const x of [-10.5,9.1]){
      m.rod(0x474a4b,[x,roof,-4],[x,roof+4.58,-4],.078,5)
      m.lit(()=>m.drum(0xee4522,x,roof+4.58,-4,.096,.206,6))
    }
    annex(m)
    if(m.near)entrance(m)
    else{
      m.box(0x554f45,0,.72,1.76,6.5,1.6,3.91)
      m.box(0xa4988e,0,4.939,2.505,10,.372,5.06)
      m.reflect(()=>m.wall(0x40504e,0,2.766,.092,6.63,3.89))
    }
  })
}
