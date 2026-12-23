import {range,rad} from './kit.mjs'
import {edge,inset,sash,cooler,letters,sides,ivory,amber,silver,steel,rail,doorway,rear,rounded} from './terazije-east-detail.mjs'
import {display} from './storefront.mjs'

const facade=0xc5b6aa,header=0xd1c4b8,fillet=0xd6d1c1,window=0x718396
const plan=[[65.76,-446.75],[79.14,-421.25],[93.82,-379.98],[105.53,-384.11],[100.69,-397.16],[109.73,-401.48],[104.36,-412.4],[96.08,-408.36],[91.22,-419.66],[102.51,-425.59],[98,-434.43],[87.43,-429.04],[75.3,-451.5]]
const setIn=(p,n)=>inset(p,n,(p[0]<78?62.32:70.4)*rad)
const floor=[...[0,1,2].map(i=>setIn(plan[i],2.87)),...plan.slice(3)]
const penthouse=[...[0,1,2].map(i=>setIn(plan[i],2.296)),...plan.slice(3)]
function retroLettering(m,x,y,z,w,label){
  if(label==='DM'){
    m.wall(0x31558e,x,y+.081,z,w*.422,.873)
    m.lit(()=>rounded(m,'dm',x-.044,y-.171,z+.041,.581,0xf5eee8,.152,.157,.21))
    m.wall(0xe3c744,x,y-.363,z+.061,w*.422,.173)
    m.wall(0xcc3b25,x,y-.483,z+.078,w*.379,.111)
  }else if(label==='DEICHMANN'){
    m.box(0x228152,x,y,z,w*.911,1.06,.073,'b')
    m.lit(()=>letters(m,label,x,y,z+.082,.505,w*.872,0xf2f1e9,.175))
  }else if(label==='OVS'){
    letters(m,'OVS',x,y,z,.694,w*.676,0x4a4c4c,.073)
  }else if(label==='METRO'){
    m.box(0x942a2a,x,y,z,w*.806,.874,.066,'b')
    m.lit(()=>letters(m,'METRO',x,y,z+.053,.473,w*.702,ivory,.153,.129))
  }else if(label==='CARUSO'){
    m.lit(()=>letters(m,'CARUSO',x,y,z,.423,w*.886,0xffead5,.144,.108))
  }
}
function shopBay(m,x,w,label,index,door=false){
  m.at(x,0,-2.783,0,()=>{
    const c=label==='OVS'?0xe5dfd8:label==='DEICHMANN'?0x303a36:0x443b36
    m.box(c,0,4.244,.623,w,2.448,1.265,'b')
    if(door){
      doorway(m,0,.043,1.119,w-.171,3.133)
      if(m.near){
        const col=label==='OVS'?0xab3a26:label==='DM'?0x234571:label==='METRO'?0x86222a:0x127451
        m.lit(()=>{
          m.wall(col,-.273*w,1.792,1.263,.629,.853)
          letters(m,'RADNO',-.273*w,2.067,1.312,.084,.528,ivory,.11)
          letters(m,'09 21',-.273*w,1.861,1.311,.092,.522,ivory,.122)
          m.wall(0xf8ece2,-.273*w,1.628,1.311,.443,.022)
          m.wall(0xf8ece2,-.273*w,1.539,1.311,.292,.018)
        })
      }
    }
    else if(m.near){
      m.at(0,.052,0,0,()=>{
        if(label==='OVS'&&index%2===0){
          m.lit(()=>m.wall(index===0?0xa8ced3:0xd9b4a1,0,1.575,1.256,w-.094,2.815))
          letters(m,'OVS',0,1.739,1.312,1.145,w*.782,0x3e5353,.052)
          letters(m,'COLLECTION',0,.823,1.311,.155,w*.761,0x3e5353,.088)
        }else if(label==='OVS')display(m,w,index,1.257)
        else {
          m.lit(()=>m.wall(0xb39575,0,1.5,.149,w,3.015))
          const shelves=label==='DM'?5:4
          range(shelves,.439,2.317,(y,k)=>{
            m.box(0x635548,0,y,.599,w-.088,.082,.648)
            m.lit(()=>m.wall(0xffe4b0,0,y+.047,.941,w-.15,.037))
            range(label==='DM'?9:5,-w*.372,w*.372,(u,j)=>{
              const col=m.shade([0x9d5140,0xe2dace,0x465761,0x3d3436,0x8a6c5c][(index+j+k)%5],.153)
              if(label==='DM'){
                const h=.184+.097*m.random()
                m.box(col,u,y+h*.5+.04,.621,.211,h,.167)
              }else{
                const flip=(index+k+j)%2?1:-1
                m.box(col,u-.118*flip,y+.18,.637,.196,.197,.178,'bd')
                m.box(col,u+.061*flip,y+.135,.644,.323,.115,.178,'bd')
                m.box(0xe0d9cc,u+.006,y+.071,.643,.471,.049,.196,'b')
              }
            })
          })
        }
      })
    }else m.wall(0x45494b,0,1.637,1.264,w,3.075)
    if(m.near){
      for(const s of sides)m.box(0xb4b3ad,s*(w*.5-.044),1.641,1.258,.096,3.245,.108)
      m.lit(()=>m.wall(0xffe5b7,0,3.101,1.277,w-.081,.048))
      retroLettering(m,0,4.123,1.315,w,label)
    }
  })
}
function arcade(m,w,n,left){
  const d=w/n
  for(let i=0;i<n;i++){
    const x=-w*.5+d*(i+.5)
    const label=left?(i<n-1?'OVS':'DM'):i<2?'DM':i<5?'METRO':'DEICHMANN'
    shopBay(m,x,d,label,i,left?i===2||i===n-1:i===2||i===5||i===8)
  }
  if(!m.near)return
  for(let j=0;j<=n;j++)if(j%2||j===0||j===n){
    const x=(j-n*.5)*d
    m.drum(0xa8a194,x,2.571,-.289,.349,5.813,10)
    m.drum(0x696663,x,.209,-.289,.386,.617,10)
    m.drum(0xcfc5b6,x,5.251,-.289,.403,.25,10)
  }
  // Columns and glass doors are recessed behind the deep travertine fascia.
  m.box(0x605853,0,5.357,-.257,w,.117,1.277,'b')
  m.dressed(()=>m.box(0xc2b5a9,0,6.065,-.831,w,1.395,2.259,'b'),9)
  if(!left){
    retroLettering(m,-w*.392,6.091,.387,5.4,'DM')
    const red=0xbb1e29,x=-w*.127
    m.lit(()=>{
      m.tri(red,[x-3.45,6.551,.413],[x-2.99,5.572,.413],[x-2.494,6.551,.413])
      letters(m,'Б',x-2.971,6.241,.462,.327,.381,ivory,.114)
      letters(m,'БЕОГРАД',x+.42,6.044,.425,.634,6.1,red,.18,.17)
    })
    m.box(0x57382c,-.18,8.213,.264,4.421,1.353,.149,'b')
    retroLettering(m,-.18,8.211,.389,4.109,'CARUSO')
    retroLettering(m,w*.362,6.077,.388,7.671,'DEICHMANN')
  }
  range(n,-w/2+d/2,w/2-d/2,x=>m.lit(()=>m.wall(amber,x,5.34,-.621,.839,.062)))
}
function wing(m,w,left){
  const n=left?7:11,d=w/n
  arcade(m,w,n,left)
  m.dressed(()=>m.box(facade,0,21.441,.022,w,23.226,.129,'bdt'),9)
  m.reflect(()=>m.wall(0x658597,0,8.311,.087,w,3.205))
  if(m.near){
    range(n*2+1,-w/2,w/2,x=>m.box(0xdddcd1,x,8.326,.164,.089,3.267,.095,'b'))
    m.wall(0xe5e2da,0,8.244,.215,w,.062)
    for(let j=0;j<2*n;j++){
      const x=(j+.5)*d*.5-w*.5
      if(m.random()<.41)m.lit(()=>m.wall(amber,x,8.942,.15,d*.32,.043))
    }
  }
  for(let j=0;j<n;j++){
    const x=(j+.5)*d-w*.5
    const rib=0xbdb2a6
    if(m.near){
      m.box(rib,x-d*.5,21.646,.257,.141,23.478,.356,'b')
      m.box(header,x,10.069,.22,d-.123,.284,.351,'b')
    }
    for(let k=0;k<6;k++){
      const y=12.133+k*3.641
      if(m.near){
        // Six continuous bands with independent blinds and individual compressor units.
        m.dressed(()=>m.wall(m.shade(facade,.046),x,y-1.787,.118,d-.074,1.804),9)
        for(const s of sides){
          sash(m,x+s*d*.245,y,.122,d*.479,1.831,{parts:2,frame:0xbab9b0,blinds:.41,blindCol:0xbebeba,cross:true,sill:false,color:window})
          if(m.random()<.414)cooler(m,x+s*d*.285,y-1.222,.197,.681+m.random()*.231)
        }
        m.box(fillet,x,y-.987,.217,d-.128,.067,.169,'b')
        m.box(fillet,x,y+.962,.216,d-.121,.061,.17,'b')
      }else m.reflect(()=>m.wall(m.shade(window,.125),x,y,.233,d-.164,1.848))
    }
  }
  if(!left){
    m.box(facade,-w*.04,10.862,.42,14.804,1.659,.717,'b')
    if(m.near)range(7,-w*.04-6.7,-w*.04+6.7,x=>m.wall(0x8b7566,x,10.804,.799,.044,1.428))
  }
  m.box(steel,0,32.092,.326,w,.167,.816,'b')
  m.box(header,0,32.468,.209,w,.642,.398,'b')
  m.box(silver,0,32.934,.236,w,.192,.484,'b')
  if(!m.near)return
  // Recessed upper terrace and its slatted metal sunshade.
  for(const k of [0,.447,.914])m.box(rail,0,33.047+k,.037,w,.05,.063)
  range(n+1,-w/2,w/2,x=>{
    m.box(rail,x,33.498,.019,.057,1.025,.052)
    m.box(0xb6afa4,x,34.28,-1.964,.122,2.962,.261)
    m.box(0xd8cdc2,x,35.356,-.7,.167,.136,3.834)
  })
  if(left)for(let j=0;j<n;j++)m.wall(0x45413e,(j+.5)*d-w*.5,34.263,-2.137,d-.149,1.93)
  for(let j=0;j<(left?6:4);j++)m.box(fillet,0,35.399,-2+j*.477,w,.105,.13)
}
export default function rkb(m){
  m.at(-79.14,0,421.25,0,()=>{
    m.dressed(()=>{
      m.plan(0x796c61,floor,-1.67,5.348,0xaa9e90)
      m.plan(facade,plan,5.349,32.854,0x77746d)
      m.plan(header,penthouse,32.844,35.051,0x979085)
    },9)
    m.dressed(()=>m.plan(0xab9e91,[[65.76,-446.75],[79.14,-421.25],[93.82,-379.98],...floor.slice(0,3).reverse()],5.315,5.546),3)
    edge(m,plan[0],plan[1],w=>wing(m,w,true))
    edge(m,plan[1],plan[2],w=>wing(m,w,false))
    edge(m,plan[12],plan[0],w=>{
      for(let i=0;i<7;i++)for(let j=0;j<3;j++)sash(m,(j-1)*w*.31,8.315+i*3.67,.146,w*.264,1.811,{frame:fillet,sill:false})
      m.wall(0x555250,0,2.728,.061,w,5.416)
    })
    rear(m,plan,[[3,4],[4,5],[5,6],[6,7],[7,8],[8,9],[9,10],[10,11],[11,12]],7,3.616,8.474)
  })
}
