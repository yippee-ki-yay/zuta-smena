import * as T from 'three'
import {Builder,unit,type P} from '../mesh'
import {count} from './flights'
import {geometry} from '../materials'

// Twin-engine narrow-body, in metres about the main wheels. X forward, Z starboard.
const white=0xf3f5fa,alloy=0xb6c0cb,glass=0x162333,tyre=0x202129
function body(blue:number,red:number){
  const b=new Builder()
  // Stations along the pressure shell, including the upswept tail cone.
  const shell=[
    [-17,4.7,0],[-14,4.5,.74],[-11,4.05,1.36],[-7,3.7,1.91],
    [14.5,3.7,1.91],[16.3,3.63,1.79],[17.7,3.37,1.47],[19,3.13,.99],[19.86,3.05,.47],[20,3.05,0]
  ]
  // All rings lie in parallel planes, even where the centre rises. Share
  // their vertices so the belly and tail join without any seams.
  const sides=32
  shell.forEach(([x,y,r],i)=>{
    const [a,h,u]=shell[Math.max(i-1,0)],[c,k,v]=shell[Math.min(i+1,shell.length-1)]
    for(let j=0;j<sides;j++){
      const t=j*2*Math.PI/sides,dy=Math.sin(t),dz=Math.cos(t)
      const n=unit([(u-v+(h-k)*dy)/(c-a),dy,dz])
      b.vert([x,y+r*dy,r*dz],n,0,0,white,0)
      if(i){
        const q=i*sides+j,w=i*sides+(j+1)%sides
        b.indices.push(q-sides,q,w,q-sides,w,w-sides)
      }
    }
  })
  for(const side of [-1,1]){
    // Wrap the cockpit panes over the slope of the nose.
    const pane=(angle:number,top:boolean):P=>{
      const f=Math.sin(angle),x=top?15.3+2.84*f:16.6+2.49*f
      const k=x<16.3?4:x<17.7?5:x<19?6:7
      const [a,h,u]=shell[k],[c,y,v]=shell[k+1],t=(x-a)/(c-a),r=u+(v-u)*t+.043
      return [x,h+(y-h)*t+r*f,side*r*Math.cos(angle)]
    }
    for(let j=1;j<8;j++){
      const a=j*Math.PI/16+(j===4 ? .038:0),c=(j+1)*Math.PI/16-(j===7 ? .032:0)
      b.quad(pane(a,true),pane(c,true),pane(c,false),pane(a,false),glass)
    }
    for(let i=0;i<30;i++){
      const x=-6.4+i*.69
      if(i===11||i===12)continue
      b.box(x,4.06,side*1.883,.31,.41,.067,glass)
    }
    for(const x of [-6.87,1.5,14.23]){
      b.box(x,3.88,side*1.9,.66,1.42,.04,alloy)
      b.box(x,3.88,side*1.93,.54,1.31,.04,white)
      b.box(x,4.06,side*1.96,.21,.26,.03,glass)
    }
    b.box(3.5,3.52,side*1.91,21.8,.21,.04,blue)
    b.box(3.5,3.34,side*1.89,21.8,.1,.05,red)
    // Swept wing, outer panel, upturned tip and horizontal tail.
    function panel(a:P,c:P,d:P,e:P,thick:number,col:number){
      const down=([x,y,z]:P):P=>[x,y-thick,z]
      b.quad(a,c,d,e,col)
      b.quad(down(e),down(d),down(c),down(a),alloy)
      b.quad(a,down(a),down(c),c,alloy)
      b.quad(e,d,down(d),down(e),alloy)
    }
    const p=(x:number,y:number,z:number):P=>[x,y,side*z]
    panel(p(5,2.67,1),p(2.1,2.93,7),p(-2.5,2.93,7),p(-3.3,2.67,1),.39,alloy)
    panel(p(2.1,2.93,7),p(-3,3.9,17),p(-4.27,3.9,17),p(-2.5,2.93,7),.2,0xdfe4ed)
    b.quad(p(-3,3.9,17),p(-4.5,6.19,17.8),p(-5,6.19,17.8),p(-4.27,3.9,17),blue)
    panel(p(-10.6,4.35,.25),p(-14.8,5.1,6.3),p(-16,5.1,6.3),p(-14.8,4.35,.25),.17,alloy)
    // Pylon, nacelle, polished lip, recessed fan and exhaust.
    b.box(3.45,2.78,side*5.57,3,.88,.31,alloy)
    const engine=(x:number,u:number,r:number,s:number,col:number)=>b.tube(p(x,1.85,5.57),p(u,1.85,5.57),r,col,20,s)
    engine(1.45,2.6,.41,.72,glass)
    engine(2.5,3.6,.81,1.1,blue)
    engine(3.6,5.45,1.1,1.07,blue)
    engine(5.45,5.71,1.07,.99,alloy)
    engine(5.71,5.36,.99,.88,glass)
    engine(5.36,5.35,.88,0,0x10151b)
    engine(5.35,5.58,.27,.03,alloy)
    const fin=(x:number,y:number)=>p(x,y,.1)
    b.quad(fin(-7,5.25),fin(-13.1,11.85),fin(-15.15,11.85),fin(-14.5,4.7),blue)
    b.quad(p(-10.3,8.3,.12),p(-11.4,9.55,.12),p(-15,10.45,.12),p(-14.9,9.55,.12),white)
    b.quad(p(-9.84,7.76,.13),p(-10.3,8.3,.13),p(-14.9,9.55,.13),p(-14.89,9.04,.13),red)
  }
  return geometry(b.finish())
}

function undercarriage(){
  const b=new Builder()
  for(const [x,z,r] of [[0,-3.65,.59],[0,3.65,.59],[13,0,.41]]){
    b.tube([x,2.5,z],[x,r,z],.12,alloy)
    for(const side of [-1,1]){
      const u=z+side*.09,v=z+side*.46
      b.tube([x,r,u],[x,r,v],r,tyre,12)
      b.tube([x,r,v],[x,r,v+side*.02],r,tyre,12,.01)
      b.tube([x,r,v+side*.03],[x,r,v+side*.04],r*.53,alloy,12,.01)
    }
  }
  return geometry(b.finish())
}

export function fleet(){
  const shells=[body(0x143673,0xe0383c),body(0x127c8e,0xf4b141),body(0xb12739,0x253562)]
  const wheels=undercarriage(),paint=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.56})
  function lights(points:P[],colour:number,size:number){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3))
    return new T.Points(g,new T.PointsMaterial({color:new T.Color(colour).multiplyScalar(5),size}))
  }
  const port=lights([[-3,4,-17.1]],0xff1610,.65),starboard=lights([[-3,4,17.1]],0x10ff58,.65)
  const flash=lights([[-3,4,-17.2],[-3,4,17.2],[-17,4.7,0]],white,1.5)
  const landing=lights([[4.1,2.6,-3],[4.1,2.6,3]],0xffedd6,1.2)
  return Array.from({length:count},(_,i)=>{
    const root=new T.Mesh(shells[i%3],paint),gear=new T.Mesh(wheels,paint)
    root.name='Airliner '+(i+1)
    root.castShadow=gear.castShadow=true
    const strobe=flash.clone(),beams=landing.clone()
    root.add(gear,port.clone(),starboard.clone(),strobe,beams)
    return {root,gear,strobe,beams}
  })
}
