import {L} from '../online/protocol'
import {cab} from '../cars/shape'
import {BICYCLE,SCOOTER} from '../traffic/kinds'
import * as T from 'three'
import dimensions from '../../scripts/fleet/dimensions.json'
import type {VehicleState} from '../physics'
import type {Agent} from '../traffic'
import type {Tram} from '../trams/service'

type Source={x:number,y:number,z:number,heading:number,pitch:number}
type Pair={cost:number,source:T.Vector4,axis:T.Vector4}

// The Yugo has its own shadowed low beams. Reserve two pairs for its stop
// and reversing lights. Share the other slots between cars, buses and trams.
// The number of light uniforms stays fixed as vehicles enter and leave.
const limit=10
const radius=51
const vectors=(n:number)=>Array.from({length:n},()=>new T.Vector4())
const fall=(n:number)=>{
  const t=Math.max(0,Math.min(1,n))
  return t*t*(3-2*t)
}

export class RoadLights{
  readonly count={value:0}
  private toCab={value:new T.Matrix4()}
  readonly sources={value:vectors(limit)}
  readonly axes={value:vectors(limit)}
  private rear=new T.Vector3()
  private direction=new T.Vector3()
  private pool:Pair[]=[]
  private list:Pair[]=[]
  private seek=new T.Vector3()

  private candidate(car:Source,length:number,width:number,high:boolean,front:boolean,intensity:number){
    const angle=Math.sin(car.heading),north=-Math.cos(car.heading)
    const rise=Math.sin(car.pitch),flat=Math.cos(car.pitch)
    const dir=front?1:-1,offset=dir*(length*.5+.027),height=high?.84:.625
    const x=car.x+angle*(offset*flat-height*rise),y=car.y+height*flat+rise*offset,
      z=car.z+north*(offset*flat-height*rise)
    // Also consider light that will fall on the road in front of the lamp.
    const projection=(this.seek.x-x)*angle+(this.seek.z-z)*north
    const carry=front?Math.max(0,Math.min(8,projection)):Math.min(0,Math.max(-1,projection))
    const cost=Math.hypot(x+carry*angle-this.seek.x,y-this.seek.y,z+carry*north-this.seek.z)
    if(cost>=radius)return
    const n=this.list.length
    const pair=this.pool[n]??(this.pool[n]={source:new T.Vector4(),axis:new T.Vector4(),cost:0})
    pair.cost=cost
    pair.source.set(x,y,z,intensity)
    pair.axis.set(dir*angle*flat,dir*rise,dir*north*flat,(front?-1:1)*width*.354)
    this.list.push(pair)
  }
  update(s:VehicleState,cars:Agent[],trams:Tram[],lamps:boolean,litTraffic:boolean,q:number,peers:readonly (Source&{flags:number,width:number,length:number})[]=[]){
    const src=this.sources.value,axes=this.axes.value
    this.toCab.value.makeRotationFromQuaternion(s.quaternion).setPosition(s.x,s.y,s.z).invert()
    let n=0
    if(lamps||s.braking||s.gear<0){
      const p=this.rear.set(0,.58,1.752+cab.behind).applyQuaternion(s.quaternion)
      const f=this.direction.set(0,0,1).applyQuaternion(s.quaternion)
      if(lamps||s.braking){
        src[n].set(s.x+p.x,s.y+p.y,s.z+p.z,s.braking?-5.6:-.94)
        axes[n++].set(f.x,f.y,f.z,.633)
      }
      if(s.gear<0){
        src[n].set(s.x+p.x,s.y+p.y,s.z+p.z,18)
        axes[n++].set(f.x,f.y,f.z,.503)
      }
    }
    this.list.length=0
    if(q&&(peers.length||litTraffic||cars.some(c=>c.warning))){
      this.seek.set(s.x,s.y,s.z)
      for(const p of peers){
        const f=p.flags
        if(f&(L.head|L.high))this.candidate(p,p.length,p.width,false,true,f&L.high?2260:880)
        if(f&(L.stop|L.head))this.candidate(p,p.length,p.width,false,false,f&L.stop?-5.6:-.94)
        if(f&L.reverse)this.candidate(p,p.length,p.width,false,false,18)
      }
      for(const c of cars){
        if(!litTraffic&&!c.warning||c.parked||c.fall||c.type===BICYCLE||Math.abs(c.x-s.x)>68||Math.abs(c.z-s.z)>68)continue
        const {width,length,height}=dimensions[c.type]
        const moped=c.type===SCOOTER
        this.candidate(c,length,moped?.07:width,moped||height>2,true,c.warning?2260:moped?365:880)
        if(litTraffic)this.candidate(c,length,moped?.14:width,height>2,false,(c.braking?-5.6:-.94)*(moped?.42:1))
      }
      if(litTraffic)for(const t of trams){
        const first=t.sections[0],last=t.sections.at(-1)
        if(first)this.candidate(first,first.length,first.width,true,true,1380)
        if(last)this.candidate(last,last.length,last.width,true,false,t.brake?-7:-1.6)
      }
      this.list.sort((a,b)=>a.cost-b.cost)
      const capacity=q===2?8:5
      // Ease out the last pair before it loses its slot to a closer light.
      const edge=this.list[capacity]?.cost??radius
      for(let i=0;i<Math.min(this.list.length,capacity);i++){
        const p=this.list[i]
        const weight=fall((radius-p.cost)/14)*(.985*fall((edge-p.cost)/5)+.015)
        if(weight<.006)continue
        src[n].copy(p.source)
        src[n].w*=weight
        axes[n++].copy(p.axis)
      }
    }
    this.count.value=n
  }
  inject(p:T.WebGLProgramParametersWithUniforms){
    const token='#include <lights_fragment_begin>'
    if(!p.fragmentShader.includes(token))return
    Object.assign(p.uniforms,{roadLightCount:this.count,roadLightSource:this.sources,roadLightAxis:this.axes,worldToTaxi:this.toCab})
    p.fragmentShader=`
      uniform int roadLightCount;
      uniform highp mat4 worldToTaxi;
      uniform highp vec4 roadLightSource[${limit}],roadLightAxis[${limit}];
    `+p.fragmentShader.replace(token,token+physical)
  }
}

// Use the material's own GGX response. A pair has two distinct centres at
// bumper distance. Its beams merge into a single lobe further down the road.
// One BRDF evaluation per pair, no additional shadow draws or texture reads.
const physical=`
  #if defined(RE_Direct)
  if(roadLightCount>0&&vViewPosition.z<83.){
    vec3 receiver=cameraPosition-vViewPosition*mat3(viewMatrix);
    for(int k=0;k<${limit};k++){
      if(k>=roadLightCount)break;
      vec4 lamp=roadLightSource[k];
      vec3 ray=receiver-lamp.xyz;
      float d2=dot(ray,ray);
      bool brake=lamp.w<0.;
      vec4 axis=roadLightAxis[k];
      bool beam=axis.w<0.;
      float span2=beam?784.:(brake?30.:64.);
      if(d2>span2)continue;
      float reach=dot(ray,axis.xyz);
      if(reach<.018)continue;
      vec3 lateral=normalize(vec3(-axis.z,0.,axis.x));
      float side=dot(ray,lateral);
      float split=abs(axis.w)*smoothstep(.023,.38,abs(side))*(1.-smoothstep(2.,6.,reach));
      ray-=lateral*sign(side)*split;
      float sq=max(.001,dot(ray,ray));
      vec3 toward=ray*inversesqrt(sq);
      float forwardCos=dot(toward,axis.xyz);
      float distribution=smoothstep(.015,.52,forwardCos);
      if(beam){
        if(forwardCos<.65)continue;
        float v=dot(toward,cross(lateral,axis.xyz));
        float h=dot(toward,lateral);
        float cut=1.-smoothstep(-.029,.057,v-.026*smoothstep(.01,.28,h));
        distribution=smoothstep(.65,.92,forwardCos)*(.023+.977*cut)*
             exp2(-8.9*h*h-21.*(v+.082)*(v+.082));
      }
      float edge=max(0.,1.-d2*d2/(span2*span2));
      float intensity=abs(lamp.w)*edge*edge*distribution/(sq+(beam?92.:.43));
      // A soft, opaque hull lets high rays through the windows but stops
      // lights behind us illuminating the pedals or shining through the car.
      // Work in the moving taxi's frame to follow roll, pitch and yaw.
      if(beam&&intensity>.002){
        vec3 endPoint=(worldToTaxi*vec4(receiver,1.)).xyz-vec3(0.,.528,0.);
        vec3 line=mat3(worldToTaxi)*ray;
        vec3 inv=mix(vec3(-1.),vec3(1.),step(0.,line))/max(abs(line),vec3(.00001));
        vec3 mid=endPoint*inv;
        vec3 halfSpan=vec3(.716,.301,1.538)*abs(inv);
        vec3 first=mid-halfSpan,last=mid+halfSpan;
        float entry=max(max(first.x,first.y),max(first.z,0.));
        float exitAt=min(min(last.x,last.y),min(last.z,1.));
        float inside=(exitAt-entry)*sqrt(sq);
        intensity*=1.-.991*smoothstep(.005,.22,inside);
      }
      if(intensity<.0005)continue;
      IncidentLight vehicleLamp;
      vehicleLamp.visible=true;
      vehicleLamp.direction=mat3(viewMatrix)*(-toward);
      vehicleLamp.color=(brake?vec3(1.,.012,.003):vec3(1.,.87,.679))*intensity;
      RE_Direct(vehicleLamp,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
    }
  }
  #endif
`
