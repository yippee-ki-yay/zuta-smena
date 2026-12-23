import * as T from 'three'
import type {Look} from '../people/ensemble'
import {Bone,Fabric} from '../people/model'
import {random} from '../geo'

const {abs,sin,cos,PI}=Math
const V=T.Vector3
type Point=[number,number,number]
type Detail='skin'|'eye'|'iris'|'lips'|'brow'|'hair'
const finish:Record<Detail,Fabric>={skin:Fabric.Skin,eye:Fabric.Whites,iris:Fabric.Eyes,lips:Fabric.Lips,brow:Fabric.Hair,hair:Fabric.Hair}

/** The pedestrian's small eye and lip ellipsoids are replaced by fitted
 * surfaces for the driver's close-range view. Keep brows, lashes, hair and
 * highlights on the same rig and in the same render batch as the body. */
export function replaceAtCloseRange(slot:Fabric,x:number,y:number,z:number){
  return slot===Fabric.Eyes||slot===Fabric.Whites||
    (slot===Fabric.Hair&&abs(x)<.058&&y>1.622&&y<1.668&&z<-.066)||
    ((slot===Fabric.Lips||slot===Fabric.Nose)&&y<1.577&&y>1.55&&z<-.085)
}

export function passengerFace(g:T.BufferGeometry,l:Look){
  const palette=(i:Fabric)=>new T.Color().fromArray(l.colors,i*4)
  const show=(i:Fabric)=>l.colors[4*i+3]>.5
  const rng=random(l.seed^45271)
  const hair=palette(Fabric.Hair),skin=palette(Fabric.Skin),lip=palette(Fabric.Lips)
  const vanilla=new T.Color(0xf3dfce),sepia=new T.Color(0x382521)
  const lash=hair.clone().lerp(sepia,.86).multiplyScalar(.63)
  const brow=hair.clone().lerp(sepia,.58).multiplyScalar(.67)
  const iris=new T.Color([0x53352a,0x596445,0x4f6873,0x624137,0x514033][Math.floor(rng()*5)])
  const pupil=new T.Color(0x1a1416),black=new T.Color(0x451e23)
  const highlights=hair.clone().lerp(new T.Color(0xffedce),l.female?.034:.009)
  const v:number[]=[],col:number[]=[],jaw:number[]=[],blink:number[]=[],eyes:number[]=[]
  const surfaces:Fabric[]=[]
  const elements:number[]=[],base=g.getAttribute('position').count
  const count=()=>v.length/3
  const vertex=(q:Point,k:T.Color,type:Detail,spoken=0)=>{
    const [x,y,z]=q
    v.push(x,y,z)
    surfaces.push(finish[type])
    col.push(k.r,k.g,k.b)
    jaw.push(0,spoken,spoken*.21)
    const wink=type==='eye'||type==='iris'
    blink.push(0,wink?(1.638-y)*.947:0,wink?.0005:0)
    eyes.push(type==='iris'?-.0028:0,0,0)
    return base+count()-1
  }
  function patch(m:number,n:number,pt:(u:number,j:number,i:number)=>number){
    for(let j=0;j<n;j++)for(let i=0;i<=m;i++){
      const k=pt(i/m,j,i),a=k-(m+1)
      if(i&&j)elements.push(a-1,a,k,a-1,k,k-1)
    }
  }
  function strand(points:Point[],width:number,color:T.Color,type:Detail='hair',tip=.09){
    const curve=new T.CatmullRomCurve3(points.map(p=>new V(...p)))
    const samples=points.length*2+1,n=5
    const ref=new V(0,0,1),a=new V(),b=new V()
    for(let j=0;j<=samples;j++){
      const u=j/samples,p=curve.getPoint(u),t=curve.getTangent(u)
      a.crossVectors(t,ref).normalize()
      if(a.lengthSq()<.1)a.set(1,0,0)
      b.crossVectors(t,a).normalize()
      const r=width*(.27+.73*sin(PI*(.19+.81*u)))*(1-u+tip*u)
      for(let i=0;i<n;i++){
        const q=p.clone().addScaledVector(a,r*cos(i*PI*2/n)).addScaledVector(b,r*sin(i*PI*2/n))
        const k=vertex(q.toArray(),color,type)
        if(j){
          const q=k+(i===n-1?1-n:1)
          elements.push(k-n,q-n,q,k-n,q,k)
        }
      }
    }
  }

  for(const s of [-1,1]){
    const front=(x:number)=>-.0961+(abs(x)-.031)*.274
    const lid=skin.clone().multiplyScalar(.73)
    const baseColor=vanilla.clone().lerp(skin,.103)
    const upper:Point[]=[],lower:Point[]=[],crease:Point[]=[]
    patch(14,6,(u,j)=>{
      const x=s*.031+(u-.5)*.029
      const curve=sin(PI*u),lift=(abs(x)-.031)*.064
      const y=1.638+lift+(.0057-.0099*j/5)*curve
      const z=front(x)+.0031*(1-curve)+.0015*((j-2.5)/2.5)**2
      if(j===0){
        upper.push([x,y,z-.00065])
        crease.push([x,y+.0029,z+.0011])
      }
      if(j===5)lower.push([x,y,z-.00033])
      return vertex([x,y,z],baseColor.clone().multiplyScalar(.64+.32*curve-.08*abs(j-2.5)),'eye')
    })
    // Slightly recessed irises and a pin of reflected sky on each pupil.
    const disc=(x0:number,y0:number,rx:number,ry:number,depth:number,c:T.Color)=>{
      const n=14
      const center=vertex([x0,y0,front(x0)-depth-.00036],c,'iris')
      for(let j=0;j<n;j++){
        const x=x0+rx*sin(j*2*PI/n),y=y0+ry*cos(j*2*PI/n)
        const p=vertex([x,y,front(x)-depth],c.clone().multiplyScalar(1-.32*cos(j*2*PI/n)),'iris')
        elements.push(center,p,j===n-1?center+1:p+1)
      }
    }
    const x=s*.0307
    disc(x,1.638,.00482,.00477,.00098,lash)
    disc(x,1.638,.00412,.00428,.00149,iris)
    disc(x,1.638,.00237,.00269,.00201,pupil)
    disc(x-.00137,1.6394,.000892,.000843,.00263,vanilla)
    for(const j of [-1,1]){
      patch(14,3,(u,k)=>{
        const x=s*.031-j*(u-.5)*.029
        const y=1.638+(abs(x)-.031)*.064+j*(.0051*sin(PI*u)+k*.0026)
        const z=front(x)+.0031*(1-sin(PI*u))-.0004+.004*k
        return vertex([x,y,z],k===0?lid:skin,k===0?'eye':'skin')
      })
    }
    strand(upper,l.female?.00148:.00113,lash,'eye',.67)
    strand(crease,.00111,lid,'eye',.45)
    strand(lower,.00075,lid,'eye',.55)
    // Brows taper toward the temple. Use a warmer, darker shade than hair.
    for(let k=0;k<3;k++){
      const d=.00165*k
      strand([[s*.015,1.655+d,-.101],[s*.022,1.658+d,-.1],[s*.034,1.659+d,-.096],[s*.045,1.658+d,-.088],[s*.053,1.655+d,-.081]],.00172,brow,'brow',.39)
    }

    if(!show(Fabric.Hat)){
      const long=l.female&&show(Fabric.LongHair)
      const n=long?9:l.female?4:6
      for(let j=0;j<n;j++){
        const offset=(j-n*.5)*.004
        const c=(j%4===0?highlights:hair).clone().multiplyScalar(.81+rng()*.513)
        const points:Point[]=[
          [s*(.013+offset),1.757,-.027+offset],
          [s*(.047+offset*.371),1.713,-.075+offset],
          [s*(.071+offset*.125),1.678,-.054+offset],
          [s*(.079+offset*.196),1.635,-.032+offset],
          [s*(.081+offset*.169),1.607,-.013+offset]
        ]
        if(!l.female){
          points[1]=[s*(.047+offset*.371),1.722,-.061+offset]
          points[2]=[s*(.074+offset*.125),1.681,-.041+offset]
          points[3]=[s*(.078+offset*.166),1.651,-.021+offset]
          points[4]=[s*(.074+offset*.102),1.610,-.015+offset*.68]
        }
        if(long)points.push([s*(.09+offset*.257),1.541,.004+offset],[s*(.094+offset*.293),1.489,.019+offset],[s*(.083+offset*.294),1.431+rng()*.04,.038+offset])
        strand(points,.004+rng()*.003,c)
      }
      if(!l.female){
        for(let i=0;i<7;i++){
          const f=i/6,shade=(i%2?highlights:hair).clone().multiplyScalar(.75+rng()*.42)
          strand([[s*(.025+.044*f),1.710-.049*f,-.088+.051*f],
            [s*(.03+.041*f),1.744-.038*f,-.052+.037*f],
            [s*(.022+.055*f),1.765-.04*f,.002+.016*f],
            [s*(.018+.041*f),1.74-.043*f,.074-.014*f],
            [s*(.015+.025*f),1.672-.021*f,.092-.016*f]],.0063,shade)
        }
      }
    }
  }
  const line=lip.clone().multiplyScalar(.83)
  const skinLip=lip.clone().lerp(skin,.205)
  // Wet line, upper lip, a narrow band of teeth and a rounded lower lip.
  const rows:[number,number,T.Color,number][]=[
    [.0056,-.006,skin,.00057],[.0039,.0015,skinLip,.0007],[.0027,.0031,lip,.0012],[.0007,.0036,line,.0011],
    [.00051,.0036,vanilla,.0009],[.00044,.0036,vanilla,-.0016],
    [.00041,.0037,black,-.0019],[-.0003,.0037,black,-.0072],
    [-.00031,.0037,line,-.0073],[-.0023,.0036,skinLip,-.0077],[-.0048,.0011,line,-.0073],[-.0066,-.007,skin,-.0071]
  ]
  patch(16,rows.length,(u,j)=>{
    const [dy,dz,c,open]=rows[j]
    const x=(u-.5)*.044
    const shape=sin(PI*u)**.79
    const y=1.566+5*x*x+dy*shape-.0006*(j<3?Math.exp(-x*x/.000018):0)
    const z=-.1027+8*x*x-dz*shape
    return vertex([x,y,z],c,'lips',open*shape)
  })

  // Hand profiles in wrist coordinates. Ring centres follow two sets of
  // finger joints, relaxed and closed around the key ring. Recompute the
  // cross-section frame along each digit so the curved fingertips keep
  // their volume and normals in the tight close-up.
  const wrist=count(),curl=Array(v.length).fill(0) as number[]
  type Ring=[x:number,d:number,z:number,rx:number,rz:number]
  for(const s of [-1,1]){
    const x=s*(l.female?.205:.221),size=l.female?.91:1
    const axis=new V(0,0,1)
    function surface(open:Ring[],closed:Ring[]=open,n=10){
      function points(profile:Ring[]){
        const p=profile.map(([dx,d,z])=>new V(x+s*dx*size,.85-d,-.057+z*size))
        return profile.map((row,j)=>{
          const dir=new V().subVectors(p[Math.min(j+1,p.length-1)],p[Math.max(j-1,0)]).normalize()
          const a=new V().crossVectors(axis,dir).normalize()
          const b=new V().crossVectors(dir,a).normalize()
          return Array.from({length:n},(_,k)=>{
            const theta=k*2*PI/n
            return p[j].clone().addScaledVector(a,cos(theta)*row[3]*size).addScaledVector(b,sin(theta)*row[4]*size)
          })
        })
      }
      const rest=points(open)
      const grip=s<0||closed===open?rest:points(closed)
      for(let j=0;j<open.length;j++)for(let k=0;k<n;k++){
        const p=rest[j][k],q=grip[j][k]
        curl.push(q.x-p.x,q.y-p.y,q.z-p.z)
        const shade=.97+.048*cos(k*2*PI/n)*s-(j===0?.15:0)
        const i=vertex(p.toArray(),skin.clone().multiplyScalar(shade),'skin')
        const r=i+(k===n-1?1-n:1)
        if(j)elements.push(i-n,r-n,r,i-n,r,i)
      }
    }
    surface([
      [0,-.025,0,.009,.011],[0,-.016,0,.017,.023],[0,-.004,0,.020,.028],
      [0,.008,0,.021,.031],[0,.027,-.002,.021,.034],[0,.048,-.003,.019,.039],
      [0,.071,-.003,.016,.039],[0,.084,-.005,.013,.036],[0,.092,-.006,.008,.032],[0,.094,-.006,0,0]
    ],undefined,14)
    for(let j=0;j<4;j++){
      const r=[.0101,.0097,.0091,.0082][j]
      const z=[-.0306,-.0108,.0081,.0251][j]
      const d=[.079,.081,.078,.07][j]
      const h=[.072,.079,.071,.062][j]
      const finger=(k:number,f:number,q:number,spread=0):Ring=>[k,d+h*f,z+spread,r*q,r*q*.972]
      const free:Ring[]=[
        finger(.002,-.03,.92),finger(.002,.103,1.17),finger(.001,.321,1),finger(0,.471,1.02),
        finger(-.003,.573,.923),finger(-.006,.711,.878),finger(-.009,.821,.884),
        finger(-.012,.918,.806),finger(-.014,.971,.535),finger(-.015,1,0)
      ]
      const grasp:Ring[]=[
        finger(.002,-.03,.92),finger(.003,.12,1.17),finger(.004,.275,1),finger(.002,.387,1.02),
        finger(-.002,.477,.923),finger(-.011,.546,.878),finger(-.023,.579,.884),
        finger(-.033,.521,.806),finger(-.038,.412,.638),finger(-.039,.327,0)
      ]
      surface(free,grasp)
    }
    const base:Ring[]=[[-.009,.018,-.019,.009,.011],[-.011,.036,-.027,.014,.015],[-.014,.052,-.039,.014,.013]]
    surface([...base,[-.015,.067,-.047,.012,.012],[-.016,.082,-.052,.011,.01],
      [-.018,.095,-.053,.01,.01],[-.02,.104,-.052,.007,.007],[-.021,.107,-.051,0,0]],
      [...base,[-.024,.065,-.039,.012,.012],[-.029,.078,-.031,.011,.011],
        [-.03,.086,-.021,.01,.01],[-.029,.091,-.013,.007,.007],[-.028,.094,-.009,0,0]])
  }
  const original=(k:string)=>g.getAttribute(k).array
  const normCount=count()
  const a=new Uint16Array(normCount*4),w=new Float32Array(normCount*4)
  for(let i=0;i<normCount;i++){a[i*4]=i<wrist?Bone.Head:Bone.Count+Number(v[3*i]>0);w[i*4]=1}
  const extend=(k:string,extra:ArrayLike<number>,n:number)=>{
    const out=new Float32Array(original(k).length+extra.length)
    out.set(original(k));out.set(extra,original(k).length)
    g.setAttribute(k,new T.BufferAttribute(out,n))
  }
  extend('position',v,3)
  extend('color',col,3)
  extend('skinWeight',w,4)
  const joints=new Uint16Array(base*4+a.length)
  joints.set(original('skinIndex'));joints.set(a,base*4)
  g.setAttribute('skinIndex',new T.BufferAttribute(joints,4))
  const idx=new Uint16Array(g.index!.count+elements.length)
  idx.set(g.index!.array);idx.set(elements,g.index!.count)
  g.setIndex(new T.BufferAttribute(idx,1))
  g.morphAttributes.position=[jaw,blink,eyes,curl].map((delta,i)=>{
    const f=new Float32Array(base*3+delta.length)
    if(i<2)f.set(g.morphAttributes.position![i].array)
    f.set(delta,base*3)
    return new T.BufferAttribute(f,3)
  })
  g.deleteAttribute('normal')
  g.computeVertexNormals()
  const rest=g.getAttribute('position'),normals=g.getAttribute('normal')
  const posed=rest.clone(),shift=g.morphAttributes.position[3]
  for(let i=base+wrist;i<rest.count;i++)
    posed.setXYZ(i,rest.getX(i)+shift.getX(i),rest.getY(i)+shift.getY(i),rest.getZ(i)+shift.getZ(i))
  const delta=normals.clone()
  g.setAttribute('position',posed)
  g.setAttribute('normal',delta)
  g.computeVertexNormals()
  for(let i=0;i<rest.count;i++)
    delta.setXYZ(i,delta.getX(i)-normals.getX(i),delta.getY(i)-normals.getY(i),delta.getZ(i)-normals.getZ(i))
  const zero=new T.BufferAttribute(new Float32Array(rest.count*3),3)
  g.morphAttributes.normal=[zero,zero,zero,delta]
  g.setAttribute('position',rest)
  g.setAttribute('normal',normals)
  return surfaces
}

