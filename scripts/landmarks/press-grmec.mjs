
import {
  parcel,cutback,pressFootings,bays,ledge,cornice,pitched,pilaster,crown,rear,shops,sash,ink,rail,solid,
  trim,stone,bone,iron,steel,glass,both,pi,cooler,roofRoom,punched
} from './press-kit.mjs'
const centre=[329,-592]
function diningRoom(m,w,g){
  const mahogany=0x543429
  bays(w,3,(x,b,i)=>{
    const low=g(x),h=4.019-low,span=b-.786
    m.at(x,low,0,0,()=>{
      m.box(mahogany,0,h*.5,.127,span,h,.282,'b')
      m.reflect(()=>m.wall(0x9a9283,0,h-.586,.302,span-.296,.742))
      if(m.near){
        // Three dark wood shopfronts, pleated net curtains and script on glass.
        m.lit(()=>m.wall(0x766a5b,0,h*.454,.315,span-.27,h-.662))
        bays(span-.278,13,(t,k,q)=>{
          const angle=q*1.63
          m.lit(()=>m.wall(m.shade(0x9c9181,.114),t,h*.436,.349+.032*Math.sin(angle),k,h-.987))
        },0)
        for(const s of both){
          m.box(mahogany,s*span*.249,.407,.321,span*.44,.668,.123,'b')
          m.box(0x6a4134,s*span*.249,.437,.389,span*.355,.41,.053,'b')
        }
        m.box(mahogany,0,h-1.161,.392,span,.216,.121,'b')
        if(i===0){
          for(let j=0;j<=4;j++)m.wall(mahogany,-span*.314,1.02+.426*j,.436,.812,.049)
          for(const j of [-.156,-.296,-.434])m.wall(mahogany,span*j,1.529,.436,.056,2.596)
        }
        const tx=i===0?.382:0
        ink(m,'Грмеч',tx,1.986,.433,1.867,.431,bone,{font:'serif',slant:.205})
        m.arch(bone,tx,1.987,.446,1.063,.565,.043,.016,18,0,-pi*.585,pi*.51)
        m.box(trim,0,.097,.355,span+.26,.191,.709,'bd')
      }
    })
  },.166)
  if(!m.near)return
  m.at(-w*.168,3.438,.937,pi*.5,()=>{
    m.box(iron,.077,.606,0,1.623,.082,.083)
    m.rod(iron,[0,0,-.073],[0,0,.073],.631,18,.631,true)
    for(const a of [0,pi])m.at(0,0,0,a,()=>{
      ink(m,'Грмеч',0,.011,.107,1.052,.29,bone,{font:'serif',slant:.205})
      m.arch(bone,0,.019,.12,.464,.307,.028,.012,12,0,-pi*.544,pi*.563)
    })
  })
}
function grmec(m){
  const limestone=0xaba195,plaster=0xc2b6a6
  parcel(m,centre,393068177,[2,3],23.191,limestone,(front,side)=>{
    front((w,g)=>{
      const d=w*.453
      for(let i=0;i<8;i++)ledge(m,w,.636+.479*i,.078,.034,0x6c655b)
      m.at((w-d)*-.5,0,0,0,()=>diningRoom(m,d,g))
      m.at(d*.5,0,0,0,()=>shops(m,w-d,g,[
        [2,'32',0x53443a],[9,'Dunav osiguranje',0x233c58,bone,'bank'],
        [5,'Silk Noodles',0x8a2e23,bone,'glass',{sign:{font:'serif'}}]
      ]))
      bays(w,8,(x,b,j)=>{
        if(j>0)pilaster(m,x-b*.5,7.604,18.758,.534,plaster,.389,3)
        for(let r=0;r<5;r++){
          const y=6.232+3.674*r
          sash(m,x,y,.093,2.139,r<4?2.377:1.87,{parts:3,frame:0xc2b7a6,blinds:.257})
          if(r<2)crown(m,x,y+1.306,.144,2.584,.493,trim,j%2===0)
          if(r===1)ledge(m,2.443,y-1.236,.303,.183,stone,x)
          if(m.near&&((r+1)*5+j)%9===0)cooler(m,x+.602,y-1.083,.226)
        }
        if(m.near&&j%2===0){
          const l=x+b*.5
          m.box(0x938676,l,4.646,.467,6.921,.317,1.043,'b')
          m.box(0x796d5e,l,5.597,.885,6.926,.163,.267,'b')
          bays(6.829,20,u=>m.drum(0xc1b39e,l+u,5.139,.878,.126,.774,5,.065),.106)
          for(const s of both)m.box(0x897e70,l+s*3.314,5.156,.472,.252,.938,.931,'b')
        }
      })
      ledge(m,w,4.374,.419,.237,trim)
      cornice(m,w,19.336,plaster,.661,true)
      cornice(m,w,23.211,trim,.495)
    })
    rear(m,side,[[0,1]],5,3.674)
  })
}
function jewellers(m){
  const ochre=0x897965
  parcel(m,centre,393068176,[3,4],15.93,ochre,(front,side)=>{
    front((w,g)=>{
      shops(m,w,g,[
        [3,'Holy beans',0x38291f,0xffe9be,'glass'],[4,'Стефановић',0x46342e,0xffedba,'jewelry',{sign:{font:'serif'}}],
        [3,'Halo Leskovac',0x723926,bone,'bakery'],[3,'Vino i tako to...',0x472932,bone,'glass',{sign:{font:'narrow'}}]
      ])
      punched(m,w,6.412,3.719,3,4,{width:.66,parts:2,height:2.532,frame:0xb9afa3,ac:.165})
      for(let j=0;j<2;j++)solid(m,0,4.886+j*3.719,w*.55,0x998771,.826)
      for(const s of both)pilaster(m,s*(w*.5-.436),4.313,15.627,.659,trim,.291,3)
      cornice(m,w,15.949,trim,.441)
      pitched(m,w,16.061,3.94,0x795a48,1.681)
    })
    rear(m,side,[[0,1],[1,2]],3,3.719)
  })
}
function lantern(m){
  const zinc=0x698176
  m.lathe(zinc,0,11.728,-2.892,[[4.171,0],[3.731,.582],[2.186,4.482],[2.217,4.689],[0,4.689]],4,pi*.25,false)
  m.rod(iron,[0,14.082,-.915],[0,14.151,-.356],.569,12,.503,true)
  m.rod(0x4d6155,[0,14.116,-.37],[0,14.144,-.305],.361,10,.347,true)
  if(!m.near)return
  m.box(zinc,0,16.401,-2.898,3.334,.145,3.292)
  for(let i=0;i<4;i++)m.at(0,0,-2.895,i*pi*.5,()=>{
    for(const y of [16.746,16.985])m.box(iron,0,y,1.494,3.166,.04,.056)
    bays(3.027,7,(x,b,j)=>{
      m.box(iron,x,16.794,1.496,.04,j%3?.402:1.061,.052)
      m.ball(iron,x,17.138,1.496,.076,.076,.076,5,3)
    },0)
  })
  for(const s of both)m.rod(0x829486,[s*2.742,12.106,-.055],[s*1.518,16.201,-1.367],.077,5)
  m.gable(0xcebea4,0,11.747,.213,3.321,1.135,.473)
  for(const s of both)m.ball(0xd3c4aa,s*1.754,12.061,.22,.419,.392,.251,8,4)
}
function smederevac(m){
  const shell=0xd1c8b8,stonework=0xe5d9c4, relief=0xb3a68d
  cutback(m,centre,393068168,[4,6],11.717,shell,6.033,()=>pressFootings[393068168],(front,side)=>{
    const facade=(w,g,n,kind,recess=0)=>{
      const z=-recess
      m.at(0,0,z,0,()=>{
        m.box(0xc8c0b2,0,2.04,.046,w,6.646,.185,'b')
        for(let k=0;k<9;k++)ledge(m,w,.458+k*.562,.162,.031,0x716d61)
        bays(w,n,(x,b,j)=>{
          const arch=kind==='corner'||kind==='bank'&&j===0
          const low=g(x),h=3.565-low
          if(arch){
            m.reflect(()=>m.archFill(0x4e4f49,x,3.533,.264,.96,1.036,11,h))
            m.arch(trim,x,3.551,.439,.99,1.067,.165,.298,12,h+.445)
          }else{
            sash(m,x,1.923+low*.5,.146,b*.66,3.205-low,{frame:0x766d61,parts:2,blinds:.11})
            if(kind==='bank'){
              m.box(0xbb4034,x,4.038,.192,b*.701,1.012,.139,'b')
              ink(m,'Addiko Bank',x,4.042,.304,b*.605,.27,bone,{font:'book'})
            }
          }
          if(m.near)for(const s of both)m.box(shell,x+s*(b*.5-.17),2.121,.182,.318,6.023,.163,'btd')
        },.233)
      })
      m.at(0,0,z,0,()=>ledge(m,w,5.408,recess?.154:.431,.366,0xb09e85))
      bays(w,n,(x,b,j)=>{
        const tw=kind==='corner'?1.989:b*.476
        sash(m,x,7.914,.155,tw,3.169,{parts:2,frame:0x674839,blinds:.383})
        ledge(m,tw+.353,6.239,.479,.213,0xaa9579,x)
        if(m.near){
          for(const s of both){
            m.box(stonework,x+s*(tw*.5+.088),7.931,.17,.142,3.318,.313,'b')
            m.rod(relief,[x+s*.455,9.947,.188],[x+s*.499,9.947,.394],.263,8,.211,true)
            for(let q=0;q<3;q++)m.rod(relief,[x+s*.065,9.913,.383],[x+s*(.192+q*.173),10.316,.336],.065,4,.098)
          }
          if(j!==0){
            const u=x-b*.5
            m.wall(relief,u,8.068,.171,.616,2.958)
            for(const s of both)for(let k=0;k<4;k++){
              const y=6.866+.554*k
              m.rod(stonework,[u,y,.272],[u+s*.334,y+.453,.352],.05,5,.136)
            }
          }
          if(kind==='lane'&&(j===1||j===3))cooler(m,x,6.592,.284,.767)
        }
      },.286)
      cornice(m,w,11.658,0xc8b99c,.609,true)
    }
    front((w,g)=>facade(w,g,5,'bank'))
    side(3,4,(w,g)=>{
      facade(w-.719,g,1,'corner',.185)
      rail(m,0,5.991,.223,w*.843,iron,.999,.566)
      ink(m,'Addiko Bank',0,4.97,.329,3.578,.398,0xcb3734)
      lantern(m)
    })
    side(2,3,(w,g)=>facade(w,g,5,'lane',.594))
    side(1,2,(w,g)=>facade(w,g,4,'lane',.773))
    rear(m,side,[[7,8]],2,4.334,3.366)
  },2)
}
export default function build(m){grmec(m);jewellers(m);smederevac(m)}
