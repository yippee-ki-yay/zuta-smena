import * as T from 'three'
import {clamp} from '../geo'

/** Neutral standing pose. Lengths in metres, facing down the local -Z axis. */
export const enum Bone {
  Hips, Chest, Head,
  LThigh, LShin, LFoot, RThigh, RShin, RFoot,
  LBicep, LForearm, RBicep, RForearm, Count
}
export const enum Fabric {
  Skin, Nose, Lips, Hair, Eyes, Whites, Top, Trousers, Shoe, Sole,
  Zip, Sleeve, Band, Hoodie, Backpack, Buckle, Glasses, Lens, Hat,
  Beard, Shirt, Bag, Phone, Earrings, Belt, ChestPatch, Tag, LongHair, TiedHair, Pattern, Glove,
  Drape, Collar, Lapel, Scarf, Brim, Fold, Boot, Cuff, Shopper, Cup, Screen, Mouth, Tie,
  // Folded end of a Santa hat, over the crown of a beanie.
  Tip, Bobble,
  // Not surfaces. These palette entries carry each person's tailoring:
  // Build (belly, trouser cut, jacket volume, hem), Shape (face width, jaw,
  // hair length, baldness), Style (top, trousers, finish) and Act (speech,
  // right and left finger curl, light from a phone screen).
  Build, Shape, Style, Act, Count
}
/** Style codes painted by the crowd shader on the shared garment shapes. */
export const enum TopStyle {Plain, Blazer, Open, Buttoned}
export const enum LegStyle {Plain, Denim, Track}
export const enum Finish {Knit, Puffer, Leather, Wool}
export const enum Weave {Band=1, Breton, Check}
export type Skin = [Bone, Bone, number]
export type SkinFn = number|((y:number, x:number, z:number)=>Skin)
export type Profile = [y:number, width:number, depth:number, x?:number, z?:number, ao?:number]
export type Sculptor=(x:number,y:number,z:number,angle:number,i:number)=>[number,number,number,number?]
const PI=Math.PI
const blend=(a:Bone,b:Bone,start:number,end:number)=>(y:number):Skin=>[a,b,clamp((y-start)/(end-start))]

export class Body {
  vertices:number[]=[]
  rig:number[]=[]
  shade:number[]=[]
  indices:number[]=[]
  /** Wall vertex behind each duplicated cap vertex. */
  seams=new Map<number,number>()
  constructor(public lod:number){}
  get near(){return this.lod===0}
  get far(){return this.lod===2}
  count(n:number){return this.near?n:this.far?Math.max(4,Math.round(n*.25)):Math.max(5,Math.round(n*.56))}
  loft(p:Profile[], slot:Fabric,bind:SkinFn,segments=12,edit?:Sculptor) {
    const n=this.count(segments)
    const idx=this.vertices.length/3
    for(let j=0;j<p.length;j++){
      const [y,r,d,x=0,z=0,ao=1]=p[j]
      for(let i=0;i<n;i++){
        const a=i*PI*2/n
        let u=x+Math.sin(a)*r,v=y,w=z-Math.cos(a)*d,t=1
        if(edit)[u,v,w,t=1]=edit(u,v,w,a,j)
        const [b0,b1,blend]:Skin=typeof bind==='number'?[bind,bind,0]:bind(v,u,w)
        this.vertices.push(u,v,w)
        this.rig.push(b0,b1,blend,slot)
        this.shade.push(Math.round(clamp(ao*t,0,1)*255))
        if(j){
          const l=idx+(j-1)*n+i,k=idx+(j-1)*n+(i+1)%n
          this.indices.push(l,l+n,k+n,l,k+n,k)
        }
      }
    }
    // Duplicate flat cap rings so cuffs, hems and hairlines have clean normals.
    const cap=(start:number)=>{
      if(this.far)return start
      const at=this.shade.length
      for(let j=start;j<start+n;j++){
        this.vertices.push(this.vertices[j*3],this.vertices[j*3+1],this.vertices[j*3+2])
        this.rig.push(this.rig[j*4],this.rig[j*4+1],this.rig[j*4+2],this.rig[j*4+3])
        this.shade.push(this.shade[j])
        this.seams.set(this.shade.length-1,j)
      }
      return at
    }
    const top=cap(idx+(p.length-1)*n),bottom=cap(idx)
    for(let j=1;j<n-1;j++)this.indices.push(bottom,bottom+j,bottom+j+1,top,top+j+1,top+j)
  }
  oval(x:number,y:number,z:number,r:number,h:number,d:number,color:Fabric,skin:SkinFn,n=10,edit?:Sculptor) {
    const rows=this.count(n)*.49+1
    const p:Profile[]=[]
    for(let j=0;j<=Math.ceil(rows);j++){
      const a=(j/Math.ceil(rows)-.5)*PI
      p.push([y+h*Math.sin(a),r*Math.cos(a),d*Math.cos(a),x,z,.89+.11*Math.sin(a)])
    }
    this.loft(p,color,skin,n,edit)
  }
  slab(x:number,y:number,z:number,w:number,h:number,d:number,c:Fabric,b:SkinFn){
    this.loft([[y-h*.5,w*.5,d*.5,x,z,.7],[y+h*.5,w*.5,d*.5,x,z,1]],c,b,4,
      (u,v,p,a)=>[x+(Math.sin(a+PI/4)>0?1:-1)*w*.5,v,z-(Math.cos(a+PI/4)>0?1:-1)*d*.5])
  }
  bake(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.vertices,3))
    g.setAttribute('rig',new T.Float32BufferAttribute(this.rig,4))
    g.setAttribute('shade',new T.Uint8BufferAttribute(this.shade,1,true))
    g.setIndex(this.indices);g.computeVertexNormals();g.computeBoundingSphere()
    return g
  }
}

export function face(g:Body,female:boolean){
  const H=Bone.Head,C=Bone.Chest
  const neck=blend(C,H,1.48,1.565)
  const scale=female?.93:1
  g.loft([[1.446,.07,.069,0,.012,.57],[1.512,.051,.056,0,.003,.68],[1.59,.059,.07,0,-.005,.52]],Fabric.Skin,neck)
  const structure:Profile[]=g.far?
    [[1.526,.044,.071,0,-.027,.73],[1.598,.077,.098,0,-.01],[1.694,.078,.093],[1.755,.048,.069]]:
    [[1.518,.022,.022,0,-.077,.6],[1.528,.04,.044,0,-.058,.77],[1.549,.059,.078,0,-.024,.88],
    [1.58,.07,.091,0,-.011],[1.615,.078,.096,0,-.009],[1.644,.077,.095,0,-.003,.9],
    [1.668,.077,.1,0,-.004],[1.711,.072,.088,0,0],[1.74,.055,.067]]
  g.loft(structure,Fabric.Skin,H,24,(x,y,z,a,i)=>{
    const front=Math.max(0,Math.cos(a)),r=Math.abs(x)
    const jaw=(female?.945:1)*(.99+.10*front)
    const eye=Math.exp(-(((r-.032)/.018)**2+((y-1.644)/.013)**2))
    const cheek=Math.exp(-(((r-.044)/.022)**2+((y-1.615)/.025)**2))
    const nose=Math.exp(-((r/.013)**2))*Math.exp(-(((y-1.619)/.031)**2))
    return [x*jaw,y,z+front*(eye*.004-cheek*.007-nose*.009),1-eye*front*.32]
  })
  g.loft([[1.648,.0805,.096,0,.003,.64],[1.711,.0815*(female?.98:1),.101,0,0],[1.744,.066,.082,0,0],[1.768,.023,.029,0,0]],Fabric.Hair,H,g.far?28:20,
   (x,y,z,a,i)=>{
     const front=Math.cos(a),edge=Math.pow(1-i/3,2)
     const cover=Math.max(0,-front)*(i<2?.017:.005)
     return [x*(1.03+.02*Math.sin(a*7)),y+edge*(front*.05-(1-front)*(female?.029:.021)-.012*Math.abs(Math.sin(a))+.004*Math.sin(a*2)),z+cover+Math.sin(a*4)*.003, .89+.1*Math.sin(a*7+i*.2)]
   })
  if(g.far){
    if(female)g.loft([[1.478,.083,.065,0,.064],[1.643,.085,.084,0,.023]],Fabric.LongHair,H,12)
    g.loft([[1.672,.092,.111],[1.766,.066,.082]],Fabric.Hat,H,20)
    return
  }
  g.loft([[1.59,.008,.006,0,-.107,.68],[1.594,.014,.011,0,-.11,.82],[1.6,.013,.014,0,-.112],[1.634,.008,.009,0,-.101],[1.652,.01,.009,0,-.094]],Fabric.Nose,H,10)
  for(const side of [-1,1]){
    const s=side
    g.oval(s*.077*scale,1.606,-.001,.011,.030,.019,Fabric.Nose,H)
    if(g.near){
      g.oval(s*.082*scale,1.607,-.007,.007,.02,.01,Fabric.Nose,H)
      g.oval(s*.009,1.594,-.118,.0035,.0022,.0026,Fabric.Lips,H,8)
      g.oval(s*.031,1.638,-.092,.014,.0048,.0039,Fabric.Whites,H,12,
        (x,y,z)=>[x,y+Math.max(0,Math.abs(x)-.029)*.07,z+(Math.abs(x)-.031)*.21])
      g.oval(s*.031,1.638,-.0955,.0043,.0048,.0023,Fabric.Eyes,H,10)
      g.oval(s*.031,1.6385,-.0976,.002,.003,.001,Fabric.Hair,H)
      g.oval(s*.033,1.643,-.093,.016,.0017,.002,Fabric.Hair,H,10,
        (x,y,z)=>[x,y-8*(Math.abs(x)-.032)**2,z+(Math.abs(x)-.031)*.18])
    }else g.oval(s*.031,1.64,-.091,.012,.0038,.0033,Fabric.Eyes,H,8)
    g.oval(s*.034,1.658,-.096,.021,.0037,.0042,Fabric.Hair,H,12,
       (x,y,z)=>[x,y-12*(Math.abs(x)-.037)**2,z+(Math.abs(x)-.031)*.43])
    g.oval(s*.036,1.638,-.104,.031,.022,.006,Fabric.Glasses,H,12)
    g.oval(s*.036,1.638,-.108,.029,.019,.005,Fabric.Lens,H,12)
    g.slab(s*.073,1.644,-.054,.004,.005,.107,Fabric.Glasses,H)
    if(female)g.oval(s*.082,1.58,-.009,.006,.007,.006,Fabric.Earrings,H)
  }
  g.slab(0,1.643,-.109,.019,.004,.004,Fabric.Glasses,H)
  g.oval(0,1.566,-.103,.023,.0034,.0045,Fabric.Lips,H,14,(x,y,z)=>[x,y+x*x*5,z+x*x*10])
  if(g.near){
    g.oval(0,1.562,-.104,.018,.0028,.0022,Fabric.Nose,H)
    // Hidden behind the closed lower lip. Speech stretches it down to the jaw.
    g.oval(0,1.562,-.0985,.0165,.0028,.004,Fabric.Mouth,H,10,(x,y,z)=>[x,y,z+x*x*10])
  }
  if(female){
    // Curved side locks leave the face exposed. A pair of tapered masses frame the back.
    for(const s of [-1,1]){
      g.loft([[1.416,.016,.032,s*.071,.061,.59],[1.484,.041,.069,s*.069,.071,.72],[1.56,.036,.073,s*.06,.05],[1.64,.027,.067,s*.064,.021],[1.716,.022,.064,s*.056,-.001],[1.744,.011,.034,s*.041,-.009]],Fabric.LongHair,H,14,
        (x,y,z,a,i)=>[x+.007*Math.sin(y*34+a*.25),y+Math.sin(4*a)*.012*(1-i/5),z-.008*Math.cos(a*5),.84+.14*Math.cos(a*9+i*.18)])
    }
    g.loft([[1.45,.045,.02,0,.106,.7],[1.558,.077,.041,0,.084],[1.695,.078,.071,0,.046],[1.736,.067,.051,0,.037]],Fabric.LongHair,H,14)
    g.oval(0,1.657,.11,.053,.054,.051,Fabric.TiedHair,H,14)
    g.loft([[1.375,.011,.018,.027,.166,.61],[1.442,.032,.032,.012,.159],[1.537,.039,.049,.007,.149],[1.61,.03,.029,0,.135],[1.657,.041,.039,0,.126]],Fabric.TiedHair,H,12,
      (x,y,z,a)=>[x+.007*Math.sin(y*37),y,z,.84+.15*Math.sin(a*5)])
  }else {
    g.oval(.008,1.738,-.032,.069,.034,.058,Fabric.LongHair,H,16,
      (x,y,z,a)=>[x+(y-1.742)*.22,y-.006*Math.sin(a*2),z,.89+.1*Math.cos(a*5)])
    g.loft([[1.511,.026,.024,0,-.073,.59],[1.531,.048,.053,0,-.054,.82],[1.55,.066,.084,0,-.022],[1.582,.074,.092,0,-.008]],Fabric.Beard,H,18,
     (x,y,z,a,i)=>[x,y+Math.pow(i/3,3)*(.06*(1-Math.abs(Math.cos(a)))-.029*Math.max(0,Math.cos(a))),z-.008*Math.max(0,Math.cos(a))])
    g.oval(0,1.58,-.106,.031,.006,.0034,Fabric.Beard,H,10)
  }
  g.loft([[1.668,.091,.11,0,0,.8],[1.714,.089,.111],[1.754,.067,.085],[1.779,.024,.029]],Fabric.Hat,H,16)
  g.oval(0,1.673,-.114,.084,.007,.068,Fabric.Brim,H,18,(x,y,z)=>[x,y-.016*(x/.084)**2,z])
  // Turned-up rib of a beanie. It shares the cap's crown and clears the brows.
  g.loft([[1.668,.091,.109,0,.004,.72],[1.677,.097,.116,0,.004],[1.71,.097,.116,0,.002],[1.718,.088,.107,0,0,.8]],Fabric.Fold,H,18)
  g.loft([[1.75,.071,.089],[1.784,.052,.062,.016],[1.799,.022,.028,.078]],Fabric.Tip,H,8)
  g.oval(.094,1.783,0,.025,.025,.025,Fabric.Bobble,H,6)
}

export function leg(g:Body,s:number,female:boolean){
  const a=s<0?Bone.LThigh:Bone.RThigh,k=a+1,f=a+2
  const skin=(y:number):Skin=>y>.78?[a,Bone.Hips,clamp((y-.83)*6.8)]:y>.29?[k,a,clamp((y-.442)*7.8)]:[f,k,clamp((y-.05)*12)]
  const hip=female?.088:.082, x=s*hip
  const slim=female?.89:1
  const rings:Profile[]=g.far?[
    [.095,.047,.059,x],[.305,.059,.058,x,.01],[.487,.054,.06,x,-.01],[.66,.067,.082,x],[.886,.09,.097,x],[.973,.076,.102,x]]:
    [[.089,.036,.052,x],[.159,.043,.052,x,.003],[.25,.047,.056,x,.009],[.343,.058,.068,x,.018],[.412,.055,.061,x,.011],
    [.455,.051,.063,x,0,.87],[.499,.052,.061,x,-.006],[.536,.059,.064,x,-.009,.96],[.592,.061,.066,x,.003],
    [.694,.072,.082,x,.002],[.788,.079,.101,x,.004],[.878,.088,.107,x*.98,.003],[.914,.081,.105,x*.94,.006],[.948,.07,.095,x*.9,.003]]
  const style:Sculptor=(u,y,z,angle,i)=>{
    const wave=.0026*Math.sin(y*47+angle*2)*clamp((1-y)*4)
    return [x+(u-x)*(y>.68?1:slim)+wave,y,z+wave*1.3,.95+.045*Math.cos(5*angle)-.18*Math.max(0,-Math.sin(angle)*s)]
  }
  g.loft(rings,Fabric.Trousers,skin,14,style)
  if(!g.far){
    g.loft([[.101,.043,.055,x,.004,.7],[.112,.051,.064,x,.002,.82],[.151,.051,.064,x,.003],[.156,.046,.058,x,.004,.7]],Fabric.Cuff,skin,12,style)
  }
  // Ankle boots pulled over slim trousers or tights.
  g.loft(g.far?[[.08,.05,.066,x,.004],[.262,.061,.069,x,.01]]:
    [[.078,.048,.067,x,.002,.7],[.13,.05,.062,x,.004],[.19,.056,.065,x,.006,.93],[.256,.062,.07,x,.01],[.266,.058,.066,x,.01,.6]],Fabric.Boot,skin,12)
  // Heel, midsole and toe box all sit on the same sole in the rest pose.
  g.loft([[.003,.049,.118,x,-.056,.51],[.013,.055,.135,x,-.063,.8],[.035,.058,.139,x,-.065]],Fabric.Sole,f,16,
   (u,y,z,t)=>[u+.009*s*Math.sin(t*.5)*Math.sin(t),y+.012*clamp((-z-.137)*18),z])
  g.loft(g.far?[[.03,.056,.131,x,-.066],[.09,.04,.08,x,-.016]]:
    [[.03,.056,.14,x,-.064,.73],[.054,.056,.138,x,-.062],[.067,.052,.12,x,-.053],[.083,.051,.08,x,-.011],[.111,.047,.068,x,-.003,.87],[.138,.039,.057,x,0,.65]],Fabric.Shoe,f,16,
   (u,y,z)=>[u,y+.013*clamp((-z-.138)*17),z])
  if(g.near){
    for(let i=0;i<4;i++){
      const y=.072+i*.009
      g.slab(x,y,-.127+i*.013,.064,.005,.006,Fabric.Sole,f)
    }
    g.slab(x,.063,.067,.053,.02,.006,Fabric.Tag,f)
  }
}

export function arm(g:Body,s:number,female:boolean){
  const A=s<0?Bone.LBicep:Bone.RBicep,B=A+1
  const skin=(y:number):Skin=>y>1.29?[A,Bone.Chest,clamp((y-1.385)*5.5)]:[B,A,clamp((y-1.078)*9.8)]
  const armWidth=female?.80:.93
  const x=s*(female?.205:.221)
  const p:Profile[]=g.far?
    [[.861,.034,.037,x,-.045],[1.033,.049,.049,x,-.015],[1.20,.042,.05,x,.014],[1.38,.044,.056,x*.88,0],[1.43,.008,.02,x*.725,0]]:
    [[.844,.026,.034,x,-.058],[.897,.031,.037,x,-.05],[.985,.039,.049,x,-.029],[1.057,.044,.055,x,-.005],
    [1.117,.04,.047,x,.015,.89],[1.158,.043,.048,x,.016],[1.208,.043,.050,x*.986,.011],[1.254,.045,.054,x*.968,.004],[1.346,.044,.056,x*.922,.001],
    // The sleeve closes to a small crown tucked under the slope of the shoulder.
    [1.39,.043,.055,x*.866,.002],[1.417,.033,.046,x*.80,.004],[1.431,.004,.014,x*.715,.006]]
  const shape:Sculptor=(u,y,z,t,i)=>[u,y,z,.99-.22*Math.max(0,-s*Math.sin(t))]
  g.loft(p.slice(0,g.far?3:8).map(([y,r,d,x,z,t])=>[y,r*armWidth,d*armWidth,x,z,t]),Fabric.Skin,skin,12,shape)
  const sleeve = (part:Profile[])=>part.map(([y,r,d,x,z,t]):Profile=>[y,(r+.011)*armWidth,(d+.011)*armWidth,x,z,t])
  g.loft(sleeve(p.slice(g.far?2:6)),Fabric.Top,skin,14,shape)
  g.loft(sleeve(p.slice(0,g.far?3:7)),Fabric.Sleeve,skin,14,
    (u,y,z,a,j)=>[u+.001*Math.cos(a*3+j),y,z+.001*Math.cos(y*54+a),.95+.046*Math.sin(a*4+j)])
  if(!g.far){
    g.loft([[.857,.031,.041,x,-.054,.7],[.866,.037,.046,x,-.052],[.914,.038,.048,x,-.046],[.921,.035,.046,x,-.045,.72]],Fabric.Sleeve,B,10)
    if(s===-1)g.loft([[.858,.036,.043,x,-.054],[.882,.038,.047,x,-.05]],Fabric.Band,B,12)
  }
  const palm:Profile[]=[[.72,.014,.024,x,-.065,.78],[.762,.018,.036,x,-.066],[.792,.021,.043,x,-.068],[.83,.024,.039,x,-.062],[.862,.025,.031,x,-.052]]
  g.loft(palm,Fabric.Skin,B,10)
  if(g.near){
    for(let i=0;i<4;i++){
      g.oval(x+s*.006,.736-(i===1?.009:0),-.095+i*.019,.013,.042,.010,Fabric.Skin,B,7,(u,v,w)=>[u-s*Math.pow((v-.758)*7,2)*.048,v,w])
    }
    g.oval(x-s*.014,.785,-.107,.015,.041,.016,Fabric.Skin,B,10)
    if(s===-1)g.slab(x-.033,.871,-.054,.012,.033,.032,Fabric.Band,B)
  }
  if(s===1){
    if(!g.far)g.slab(x-.014,.744,-.079,.012,.146,.073,Fabric.Phone,B)
    g.slab(x-.0215,.744,-.079,.003,.136,.066,Fabric.Screen,B)
  }else{
    // Stand the paper cup along the thumb, upright once the forearm lifts.
    if(!g.far)g.loft([[-.03,.027,.027,0,0,.86],[.045,.034,.034],[.05,.037,.037,0,0,.13],[.063,.034,.034,0,0,.2]],Fabric.Cup,B,14,
      (u,y,z)=>[x+.044+u,.766+z,-.066-y])
    // A paper shopping bag with two short handles below the fingers.
    g.slab(x-.01,.52,-.07,.105,.30,.27,Fabric.Shopper,B)
    if(g.near)for(const d of [-1,1]){
      g.slab(x-.01+d*.032,.704,-.128,.004,.076,.007,Fabric.Shopper,B)
      g.slab(x-.01+d*.032,.704,-.012,.004,.076,.007,Fabric.Shopper,B)
      g.slab(x-.01+d*.032,.742,-.07,.004,.007,.123,Fabric.Shopper,B)
    }
  }
}

/** Clothes sit lower at the throat than at the nape. */
const neckline=(y:number,a:number)=>.034*Math.max(0,Math.cos(a))**2*clamp((y-1.43)/.05)
export function torso(g:Body,female:boolean){
  const C=Bone.Chest,H=Bone.Hips,skin=blend(H,C,.985,1.294)
  if(!g.far)g.loft(female?[[.842,.132,.086,0,.012,.67],[.916,.166,.115,0,.011,.76],[.99,.146,.107,0,.005],[1.04,.134,.099,0,.003]]:
    [[.842,.133,.084,0,.012,.67],[.916,.163,.113,0,.009,.76],[.99,.151,.112,0,.003],[1.04,.146,.107,0,.003]],Fabric.Trousers,H,16)
  // The trapezius slopes into the neck. Arms supply the width past the ribs.
  const body:Profile[]=female?(g.far?
    [[.9,.196,.146,0,.007,.72],[1.1,.139,.106],[1.3,.16,.128,0,-.008],[1.43,.146,.092,0,.004],[1.487,.067,.063]]:
    [[.905,.182,.130,0,.008,.62],[.93,.185,.132,0,.007],[.975,.173,.125,0,.005],[1.03,.153,.112,0,.003],
     [1.095,.139,.104,0,.002,.93],[1.155,.142,.107,0,.001],[1.22,.15,.113],[1.262,.156,.116,0,0],[1.3,.16,.116],
     [1.345,.162,.112],[1.392,.162,.104,0,.002],[1.424,.151,.094,0,.005],[1.447,.124,.082,0,.008],
     [1.468,.091,.071,0,.007],[1.487,.067,.062,0,.006,.7]]):(g.far?
    [[.9,.196,.146,0,.005,.72],[1.1,.16,.12],[1.35,.178,.124],[1.434,.162,.098,0,.006],[1.488,.073,.066]]:
    [[.905,.18,.130,0,.005,.62],[.93,.184,.133,0,.005],[.975,.178,.13,0,.003],[1.03,.169,.125,0,.002],
     [1.095,.162,.12,0,.001,.93],[1.155,.164,.12],[1.22,.171,.122],[1.27,.176,.123],[1.32,.179,.123],
     [1.365,.182,.12],[1.402,.18,.112,0,.003],[1.43,.166,.1,0,.007],[1.452,.136,.085,0,.01],
     [1.471,.099,.074,0,.008],[1.488,.073,.065,0,.006,.7]])
  const edit:Sculptor=(x,y,z,a,j)=>{
    // Soft drag lines gather over the waist. Hems stay level.
    const loose=clamp((y-.94)*9)*clamp((1.44-y)*8)
    const wrinkle=loose*(.0034*Math.sin(a*5+9*y)+.0022*Math.sin(7*a+j))
    const front=Math.max(0,Math.cos(a))
    const bust=female?.031*front*Math.exp(-(((Math.abs(x)-.064)/.05)**2+((y-1.292)/.052)**2)):0
    return [x+wrinkle,y-neckline(y,a),z+wrinkle-bust,.955+.043*Math.sin(a*6+j*.2)-.21*Math.pow(Math.abs(Math.sin(a)),8)*Math.exp(-(((y-1.31)/.11)**2))]
  }
  g.loft(body,Fabric.Top,skin,22,edit)
  // One cloth tube serves skirts, dresses and coat tails. The crowd shader
  // shortens or flares it and drapes it between the two moving thighs.
  g.loft(g.far?[[.5,.196,.196,0,.006,.8],[.84,.205,.18,0,.006],[1.045,female?.158:.176,female?.125:.138,0,.003]]:
    [[.5,.176,.174,0,.008,.62],[.512,.181,.18,0,.008],[.66,.182,.17,0,.008],[.8,.184,.156,0,.008],[.905,.182,.142,0,.007],
     [.975,female?.171:.177,female?.127:.134,0,.005],[1.045,female?.152:.17,female?.114:.128,0,.003]],Fabric.Drape,
     (y):Skin=>[H,Bone.LThigh,clamp((.96-y)*2.4)*.92],20,
     (x,y,z,a)=>{const fold=clamp((.93-y)*3)*.0065*Math.cos(a*9);return [x+Math.sin(a)*fold,y,z-Math.cos(a)*fold,.95+.07*Math.cos(a*9)*clamp((.95-y)*3)]})
  if(!g.far){
    g.loft([[1.466,.083,.077,0,.004,.69],[1.486,.074,.069,0,.005],[1.497,.063,.062,0,.004]],Fabric.Shirt,C,18,(x,y,z,a)=>[x,y-neckline(y,a),z])
    g.loft([[.972,.16,.119,0,.004,.75],[.998,.158,.118,0,.004]],Fabric.Belt,H,16)
    // Shirt collar, puffer neck or coat collar, open at the throat.
    g.loft([[1.452,.098,.081,0,.009,.7],[1.482,.08,.076,0,.008],[1.512,.071,.073,0,.011],[1.519,.066,.068,0,.011,.6]],Fabric.Collar,C,16,
      (x,y,z,a,i)=>{const front=Math.max(0,Math.cos(a))**3;return [x*(1+.06*front*i),y-front*(.014+.05*i/3),z-front*.003*i]})
    g.loft([[1.462,.094,.09,0,.004,.68],[1.482,.101,.099,0,.001],[1.513,.094,.094,0,-.001,.94],[1.536,.079,.083,0,-.001],[1.54,.068,.072,0,0,.6]],Fabric.Scarf,C,18,
      (x,y,z,a)=>[x,y+.007*Math.sin(a*2+.5),z+.004*Math.cos(a*6),.92+.08*Math.cos(a*6)])
    g.loft([[1.2,.031,.007,.045,-.148,.8],[1.31,.034,.011,.044,-.155],[1.42,.032,.015,.036,-.128],[1.492,.028,.018,.026,-.096]],Fabric.Scarf,C,8)
    const depth=(y:number)=>{
      let i=1;while(i<body.length-1&&body[i][0]<y)i++
      const [y0,,d0,,z0=0]=body[i-1],[y1,,d1,,z1=0]=body[i],t=clamp((y-y0)/(y1-y0))
      return z0-d0+t*(z1-d1-z0+d0)
    }
    const bust=(y:number)=>female?.021*Math.exp(-(((y-1.292)/.052)**2)):0
    // The zip ends where the lowered neckline does, not in front of the throat.
    g.loft(body.filter((_,i)=>i>0&&(g.near||i%2===1)).map(([y]):Profile=>[y-neckline(y,0),.006,.004,0,depth(y)-.006]),Fabric.Zip,skin,6)
    for(const s of [-1,1]){
      const notch:Profile[]=[1.205,1.3,1.392,1.4,1.468].map((y,i)=>
        [y,[.005,.018,.031,.022,.017][i],.004,s*[.012,.036,.061,.056,.064][i],depth(y)-bust(y)-.005+[0,0,.004,.004,.012][i],i?1:.8])
      g.loft(notch,Fabric.Lapel,C,8)
      g.oval(s*.058,1.424,-.083,.019,.06,.025,Fabric.Hoodie,C,10,
         (x,y,z)=>[x+s*(y-1.42)*.5,y,z+(y-1.47)*.33])
      g.oval(s*.05,1.462,.062,.085,.052,.08,Fabric.Hoodie,C,10)
      if(g.near){
        for(const [y,h,w] of [[1.386,.13,.005],[1.323,.023,.009]])
          g.slab(s*.026,y,depth(y)-bust(y)-.007,w,h,.005,Fabric.Hoodie,C)
      }
    }
    g.slab(-.08,1.355,depth(1.355)-bust(1.355)*.6-.001,.036,.016,.008,Fabric.ChestPatch,C)
  }
  // Backpack follows shoulder sway, shoulder straps follow the chest contour.
  g.loft([[1.003,.117,.059,0,.169,.64],[1.037,.152,.083,0,.175],[1.285,.14,.088,0,.167],[1.377,.101,.056,0,.154],[1.396,.058,.029,0,.133]],Fabric.Backpack,C,16)
  if(!g.far){
    g.loft([[1.06,.098,.032,0,.244,.75],[1.094,.119,.038,0,.246],[1.194,.114,.033,0,.24],[1.214,.075,.028,0,.231]],Fabric.Backpack,C,12)
    for(const s of [-1,1]){
      const strap:Profile[]=[[1.119,.019,.018,s*.165,.037],[1.22,.019,.021,s*.157,-.043],[1.37,.021,.013,s*.119,female?-.11:-.104],[1.44,.021,.018,s*.112,-.08],[1.466,.023,.04,s*.11,.003],[1.44,.021,.026,s*.11,.088],[1.352,.017,.016,s*.112,.148]]
      g.loft(strap,Fabric.Backpack,C,8)
      g.slab(s*.124,1.34,female?-.128:-.117,.033,.026,.006,Fabric.Buckle,C)
    }
    g.slab(0,1.168,.278,.062,.02,.007,Fabric.Tag,C)
    g.oval(.202,1.013,.009,.058,.121,.112,Fabric.Bag,skin,12)
    g.loft([[1.054,.014,.016,.217,.008],[1.24,.016,.014,.135,-.096],[1.367,.016,.015,.051,female?-.139:-.13],[1.44,.015,.014,-.079,-.092],[1.474,.017,.019,-.1,.012]],Fabric.Bag,C,8)
  }
}
function sculpt(body:Body,female:boolean){
  face(body,female);torso(body,female)
  for(const s of [-1,1]){leg(body,s,female);arm(body,s,female)}
}
export function bodyMesh(female:boolean,lod:number) {
  const body=new Body(lod)
  sculpt(body,female)
  return body.bake()
}
export interface CrowdMesh{geometry:T.BufferGeometry;visible:number;shadow:number}
/** The street camera draws the first `visible` indices. Shadow maps draw the
 * rest: the next simpler level of detail in the same buffers, so a coarser
 * silhouette needs neither another mesh nor another draw call. */
export function crowdMesh(female:boolean,lod:number):CrowdMesh{
  const body=new Body(lod)
  sculpt(body,female)
  const visible=body.indices.length
  if(lod<2){body.lod=lod+1;sculpt(body,female)}
  const geometry=body.bake()
  // Loose clothes swell along these directions. A hem's flat cap follows its
  // wall, or the two would part. The spare byte replaces the shade attribute.
  const normal=geometry.getAttribute('normal'),swell=new Int8Array(normal.count*4)
  for(let i=0;i<normal.count;i++){
    const k=body.seams.get(i)??i
    swell.set([normal.getX(k)*127,normal.getY(k)*127,normal.getZ(k)*127,body.shade[i]*127/255].map(Math.round),i*4)
  }
  geometry.deleteAttribute('shade')
  geometry.setAttribute('swell',new T.Int8BufferAttribute(swell,4,true))
  geometry.setDrawRange(0,visible)
  return {geometry,visible,shadow:body.indices.length-visible}
}
