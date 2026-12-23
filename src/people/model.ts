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
  Beard, Shirt, Bag, Phone, Earrings, Belt, ChestPatch, Tag, LongHair, TiedHair, Pattern, Glove, Count
}
type Skin = [Bone, Bone, number]
type SkinFn = number|((y:number, x:number, z:number)=>Skin)
type Profile = [y:number, width:number, depth:number, x?:number, z?:number, ao?:number]
type Sculptor=(x:number,y:number,z:number,angle:number,i:number)=>[number,number,number,number?]
const PI=Math.PI
const blend=(a:Bone,b:Bone,start:number,end:number)=>(y:number):Skin=>[a,b,clamp((y-start)/(end-start))]

class Body {
  vertices:number[]=[]
  rig:number[]=[]
  shade:number[]=[]
  indices:number[]=[]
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

function face(g:Body,female:boolean){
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
  g.loft([[1.648,.074*scale,.091,0,.003,.64],[1.711,.081*scale,.101,0,0],[1.744,.066,.082,0,0],[1.768,.023,.029,0,0]],Fabric.Hair,H,g.far?28:20,
   (x,y,z,a,i)=>{
     const front=Math.cos(a),edge=Math.pow(1-i/3,2)
     const cover=Math.max(0,-front)*(i<2?.017:.005)
     return [x*(1.03+.03*Math.sin(a*7)),y+edge*(front*.052-(1-front)*.029-.016*Math.abs(Math.sin(a))+.011*Math.sin(a*2)),z+cover+Math.sin(a*4)*.004, .89+.1*Math.sin(a*7+i*.2)]
   })
  if(g.far){
    if(female)g.loft([[1.478,.083,.065,0,.064],[1.643,.085,.084,0,.023]],Fabric.LongHair,H,12)
    return
  }
  g.loft([[1.59,.008,.006,0,-.107,.68],[1.594,.014,.011,0,-.11,.82],[1.6,.013,.014,0,-.112],[1.634,.008,.009,0,-.101],[1.652,.01,.009,0,-.094]],Fabric.Nose,H,10)
  for(const side of [-1,1]){
    const s=side
    g.oval(s*.077*scale,1.606,-.001,.011,.030,.019,Fabric.Nose,H)
    if(g.near){
      g.oval(s*.082*scale,1.607,-.007,.007,.02,.01,Fabric.Lips,H)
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
  if(g.near)g.oval(0,1.562,-.104,.018,.0028,.0022,Fabric.Nose,H)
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
    g.oval(.011,1.735,-.037,.069,.041,.058,Fabric.LongHair,H,16,
      (x,y,z,a)=>[x+(y-1.742)*.35,y-.006*Math.sin(a*2),z,.89+.1*Math.cos(a*5)])
    g.loft([[1.511,.026,.024,0,-.073,.59],[1.531,.048,.053,0,-.054,.82],[1.55,.066,.084,0,-.022],[1.582,.074,.092,0,-.008]],Fabric.Beard,H,18,
     (x,y,z,a,i)=>[x,y+Math.pow(i/3,3)*(.06*(1-Math.abs(Math.cos(a)))-.029*Math.max(0,Math.cos(a))),z-.008*Math.max(0,Math.cos(a))])
    g.oval(0,1.58,-.106,.031,.006,.0034,Fabric.Beard,H,10)
  }
  g.loft([[1.668,.091,.11,0,0,.8],[1.714,.089,.111],[1.754,.067,.085],[1.779,.024,.029]],Fabric.Hat,H,16)
  g.oval(0,1.673,-.114,.084,.007,.068,Fabric.Hat,H,18,(x,y,z)=>[x,y-.016*(x/.084)**2,z])
}

function leg(g:Body,s:number,female:boolean){
  const a=s<0?Bone.LThigh:Bone.RThigh,k=a+1,f=a+2
  const skin=(y:number):Skin=>y>.78?[a,Bone.Hips,clamp((y-.83)*6.8)]:y>.29?[k,a,clamp((y-.442)*7.8)]:[f,k,clamp((y-.05)*12)]
  const hip=female?.088:.082, x=s*hip
  const slim=female?.89:1
  const rings:Profile[]=g.far?[
    [.095,.047,.059,x],[.305,.059,.058,x,.01],[.487,.054,.06,x,-.01],[.66,.067,.082,x],[.886,.09,.097,x],[.973,.076,.102,x]]:
    [[.089,.036,.052,x],[.159,.043,.052,x,.003],[.25,.047,.056,x,.009],[.343,.058,.068,x,.018],[.412,.055,.061,x,.011],
    [.455,.051,.063,x,0,.87],[.499,.052,.061,x,-.006],[.536,.059,.064,x,-.009,.96],[.592,.061,.066,x,.003],
    [.694,.072,.082,x,.002],[.788,.079,.101,x,.004],[.878,.092,.109,x,.003],[.914,.089,.109,x,.006],[.948,.078,.098,x,.003]]
  const style:Sculptor=(u,y,z,angle,i)=>{
    const wave=.0033*Math.sin(y*53+angle*3)
    return [x+(u-x)*(y>.68?1:slim)+wave,y+Math.sin(2*angle)*.002,z+wave*1.3,.95+.045*Math.cos(5*angle)-.18*Math.max(0,-Math.sin(angle)*s)]
  }
  g.loft(rings,Fabric.Trousers,skin,14,style)
  if(!g.far){
    g.loft([[.106,.042,.051,x,.004,.7],[.135,.048,.066,x,.001,.76],[.154,.051,.065,x,.003],[.196,.047,.061,x,.006,.85],[.243,.048,.06,x,.008]],Fabric.Trousers,skin,12,style)
    if(g.near){
      g.slab(x,.904,.112,.089,.067,.007,Fabric.Trousers,skin)
      g.slab(x,.933,.117,.086,.006,.005,Fabric.Trousers,skin)
      for(let j=0;j<2;j++)g.oval(x,.161+j*.036,-.052,.028,.004,.006,Fabric.Trousers,skin,8)
    }
  }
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

function arm(g:Body,s:number,female:boolean){
  const A=s<0?Bone.LBicep:Bone.RBicep,B=A+1
  const skin=(y:number):Skin=>y>1.29?[A,Bone.Chest,clamp((y-1.385)*5.5)]:[B,A,clamp((y-1.078)*9.8)]
  const armWidth=female?.80:.93
  const x=s*(female?.205:.221)
  const p:Profile[]=g.far?
    [[.861,.034,.037,x,-.045],[1.033,.049,.049,x,-.015],[1.20,.044,.053,x,.014],[1.401,.058,.07,x*.88,0],[1.464,.042,.049,x*.8,0]]:
    [[.844,.026,.034,x,-.058],[.897,.031,.037,x,-.05],[.985,.039,.049,x,-.029],[1.057,.044,.055,x,-.005],
    [1.117,.04,.047,x,.015,.89],[1.158,.043,.048,x,.016],[1.208,.047,.053,x*.986,.011],[1.254,.051,.058,x*.968,.002],[1.351,.052,.062,x*.947,.001],
    [1.415,.056,.067,x*.86,.001],[1.449,.046,.055,x*.814],[1.47,.029,.039,x*.77]]
  const shape:Sculptor=(u,y,z,t,i)=>[u,y,z,.99-.22*Math.max(0,-s*Math.sin(t))]
  g.loft(p.slice(0,g.far?3:8).map(([y,r,d,x,z,t])=>[y,r*armWidth,d*armWidth,x,z,t]),Fabric.Skin,skin,12,shape)
  const sleeve = (part:Profile[])=>part.map(([y,r,d,x,z,t]):Profile=>[y,(r+.011)*armWidth,(d+.011)*armWidth,x,z,t])
  g.loft(sleeve(p.slice(g.far?2:6)),Fabric.Top,skin,14,shape)
  g.loft(sleeve(p.slice(0,g.far?3:7)),Fabric.Sleeve,skin,14,
    (u,y,z,a,j)=>[u+.001*Math.cos(a*3+j),y,z+.001*Math.cos(y*54+a),.95+.046*Math.sin(a*4+j)])
  if(!g.far){
    g.loft([[.857,.031,.041,x,-.054,.76],[.883,.037,.045,x,-.051],[.925,.04,.05,x,-.045]],Fabric.Sleeve,B,10)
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
  if(!g.far&&s===1)g.slab(x-.014,.766,-.081,.015,.146,.073,Fabric.Phone,B)
}

function torso(g:Body,female:boolean){
  const C=Bone.Chest,H=Bone.Hips,skin=blend(H,C,.985,1.294)
  const w=female?.89:1,waist=female?.85:1
  g.loft([[.842,.133,.084,0,.012,.67],[.916,.169,.113,0,.009,.76],
    [.99,.151,.112,0,.003],[1.04,.146,.107,0,.003]],Fabric.Trousers,H,16)
  const body:Profile[]=g.far?
    [[.971,.164,.122,0,.005,.72],[1.119,.153,.114],[1.389,.201*w,.118],[1.458,.194*w,.09],[1.501,.069,.069]]:
    [[.963,.161,.121,0,.004,.66],[.98,.165,.124,0,.003,.84],[1.011,.163,.122,0,.003],
     [1.05,.157*waist,.118,0,.002,.9],[1.087,.154*waist,.118,0,.001],[1.159,.16*waist,.119],
     [1.228,.168*w,.122],[1.273,.174*w,.118,0,0,.9],[1.322,.183*w,female?.134:.12,0,female?-.011:0],
     [1.37,.195*w,female?.132:.119,0,female?-.01:0],[1.415,.207*w,.116,0,.002],
     [1.466,.203*w,.104,0,.009],[1.49,.136*w,.082,0,.008],[1.504,.075,.065,0,.007,.7]]
  const edit:Sculptor=(x,y,z,a,j)=>{
    const wrinkle=.004*Math.sin(a*5+4*y)+.0027*Math.sin(7*a+j)
    return [x+wrinkle,y+.006*Math.sin(a*3+j*.54),z+wrinkle,.955+.043*Math.sin(a*6+j*.2)-.23*Math.pow(Math.abs(Math.sin(a)),8)*Math.exp(-(((y-1.35)/.12)**2))]
  }
  g.loft(body,Fabric.Top,skin,22,edit)
  if(!g.far){
    g.loft([[1.471,.078,.078,0,.001,.69],[1.494,.075,.07,0,.004],[1.513,.063,.064,0,.003]],Fabric.Shirt,C,18)
    g.loft([[.929,.163,.122,0,.005,.75],[.954,.166,.124,0,.005]],Fabric.Belt,H,16)
    // Ribbed hem and a front strip following the chest profile.
    g.loft([[.913,.175,.13,0,.005,.65],[.943,.177,.139,0,.005],[.98,.171,.132,0,.004],[1.011,.164,.121,0,.003]],Fabric.Top,skin,22,edit)
    const zip=body.map(([y,r,d,x=0,z=0]):Profile=>[y,.007,.004,0,z-d-.007])
    g.loft(zip,Fabric.Zip,skin,6)
    for(const s of [-1,1]){
      g.oval(s*.062,1.437,-.087,.02,.064,.027,Fabric.Hoodie,C,10,
         (x,y,z)=>[x+s*(y-1.43)*.57,y,z+(y-1.48)*.33])
      g.oval(s*.054,1.475,.057,.093,.057,.088,Fabric.Hoodie,C,10)
      if(g.near){
        g.slab(s*.026,1.404,female?-.148:-.126,.005,.136,.005,Fabric.Zip,C)
        g.slab(s*.026,1.338,female?-.148:-.126,.009,.023,.01,Fabric.Zip,C)
      }
    }
    g.slab(-.082,1.366,female?-.134:-.11,.041,.018,.008,Fabric.ChestPatch,C)
    if(g.near)g.slab(-.081,1.353,female?-.133:-.108,.027,.004,.008,Fabric.ChestPatch,C)
  }
  // Backpack follows shoulder sway, shoulder straps follow the chest contour.
  g.loft([[1.003,.117,.059,0,.169,.64],[1.037,.152,.083,0,.175],[1.285,.14,.088,0,.167],[1.377,.101,.056,0,.154],[1.396,.058,.029,0,.133]],Fabric.Backpack,C,16)
  if(!g.far){
    g.loft([[1.06,.098,.032,0,.244,.75],[1.094,.119,.038,0,.246],[1.194,.114,.033,0,.24],[1.214,.075,.028,0,.231]],Fabric.Backpack,C,12)
    for(const s of [-1,1]){
      const strap:Profile[]=[[1.119,.019,.018,s*.165,.037],[1.22,.019,.021,s*.157,-.043],[1.37,.021,.013,s*.121,female?-.128:-.101],[1.467,.021,.019,s*.118,-.086],[1.495,.023,.043,s*.126,.003],[1.454,.021,.026,s*.116,.091],[1.352,.017,.016,s*.112,.148]]
      g.loft(strap,Fabric.Backpack,C,8)
      g.slab(s*.124,1.34,female?-.139:-.114,.033,.026,.006,Fabric.Buckle,C)
    }
    g.slab(0,1.168,.278,.062,.02,.007,Fabric.Tag,C)
    g.oval(.202,1.013,.009,.058,.121,.112,Fabric.Bag,skin,12)
    g.loft([[1.054,.014,.016,.217,.008],[1.24,.016,.014,.135,-.096],[1.367,.016,.015,.051,-.144],[1.456,.015,.014,-.079,-.1],[1.502,.017,.019,-.112,.014]],Fabric.Bag,C,8)
  }
}
export function bodyMesh(female:boolean,lod:number) {
  const body=new Body(lod)
  face(body,female);torso(body,female)
  for(const s of [-1,1]){leg(body,s,female);arm(body,s,female)}
  return body.bake()
}
