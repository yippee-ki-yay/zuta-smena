import * as T from 'three'
import {SlavijaRun,length,line,project} from './slavija'
import type {Roads} from './geo'
import type {VehicleState} from './physics'
import {icon} from './icons'
import {$,set} from './hud'
import './challenge.css'

// One transparent pass for the directions painted over the street. Depth testing
// allows traffic to occlude them. They disappear with the HUD and in photos.
function directions(roads:Roads){
  const vertices:number[]=[],params:number[]=[]
  for(let i=5;i<line.length-1;i+=5){
    const a=line[i-1],p=line[i],b=line[i+1]
    const angle=Math.atan2(b.x-a.x,a.z-b.z)
    const dx=Math.sin(angle),dz=-Math.cos(angle)
    const point=(x:number,z:number,edge:number)=>{
      const u=p.x-dz*x+dx*z,v=p.z+dx*x+dz*z
      vertices.push(u,roads.land.at(u,v)+.115,v)
      params.push(i*length/(line.length-1),edge)
    }
    for(const side of [-1,1]){
      const quad=(w:number,d:number,e:number)=>{
        point(0,d,e);point(w*side,d-1.06,e);point(0,d-.75,e)
        point(w*side,d-1.06,e);point(w*side,d-1.81,e);point(0,d-.75,e)
      }
      quad(1.13,.95,1)
    }
  }
  const end=project({x:424,z:808}).index
  const p=line[end]
  for(let i=-7;i<7;i++)for(let j=0;j<3;j++){
    const add=(u:number,v:number)=>{
      const x=p.x+.333*(u-v),z=p.z-.333*(v+u)
      vertices.push(x,roads.land.at(x,z)+.095,z)
      params.push(length-18,(i+j)%2===0?2:3)
    }
    add(i,j);add(i,j+1);add(i+1,j);add(i,j+1);add(i+1,j);add(i+1,j+1)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('mark',new T.Float32BufferAttribute(params,2))
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    uniforms:{distanceAlong:{value:0},now:{value:0}},
    vertexShader:`attribute vec2 mark;
    varying vec2 param;
    void main(){
      param=mark;
      gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`uniform float distanceAlong,now;
    varying vec2 param;
    void main(){
      float d=param.x-distanceAlong;
      bool arrow=param.y<1.5;
      vec3 tint=arrow ? vec3(1.,.207,.016) : param.y<2.5?vec3(.025,.03,.04):vec3(1.);
      float f=arrow?smoothstep(2.,10.,d)*(1.-smoothstep(28.,50.,d))*(.58+.14*sin(d*.21-now*3.8)):smoothstep(-6.,0.,d)*.8;
      if(f<.01)discard;
      gl_FragColor=vec4(tint,f);
      #include <colorspace_fragment>
    }`
  })
  const mesh=new T.Mesh(geo,mat)
  mesh.visible=false
  mesh.name='Slavija guidance'
  return mesh
}

export class Challenge {
  run=new SlavijaRun()
  panel=document.createElement('section')
  markings:ReturnType<typeof directions>
  private current=''
  private bar:HTMLElement
  constructor(root:HTMLElement,roads:Roads,scene:T.Scene,again:()=>void,leave:()=>void){
    this.markings=directions(roads);scene.add(this.markings)
    this.panel.id='mission'
    this.panel.hidden=true
    this.panel.innerHTML=`<span id="missionIcon" aria-hidden="true"></span>
      <div role="status"><h2 id="missionTitle">Survive Slavija</h2><span id="missionTip"></span></div>
      <button id="missionRetry" title="Restart challenge (R)" aria-label="Restart challenge" hidden>${icon('undo',18)}<span>Retry</span></button>
      <button id="missionExit" title="Free drive" aria-label="Leave challenge for free drive">${icon('close',16,2.6)}</button>
      <div class="run-progress"><div></div></div>`
    root.append(this.panel)
    this.bar=this.panel.querySelector('.run-progress>div')!
    $('missionExit').onclick=leave
    $('missionRetry').onclick=again
  }
  stop(){
    this.run.cancel()
    this.panel.hidden=true
    this.markings.visible=false
  }
  update(dt:number,s:VehicleState,clean:boolean){
    const m=this.run
    m.update(dt,s)
    const off=m.status==='off',won=m.status==='won',lost=m.status==='failed'
    if(this.panel.hidden!==off)this.panel.hidden=off
    this.markings.visible=m.active&&!clean
    if(off)return
    if(this.current!==m.status){
      this.current=m.status
      this.panel.dataset.state=m.status
      $('missionRetry').hidden=!lost&&!won
      set('missionTitle',won?'Slavija survived':lost?'Try Slavija again':'Survive Slavija')
      $('missionIcon').innerHTML=icon(won?'destination':lost?'mechanic':'circle',29,2.1)
    }
    set('missionTip',m.info)
    this.bar.style.transform='scaleX('+(won?1:m.along/length).toFixed(3)+')'
    this.markings.material.uniforms.distanceAlong.value=m.along
    this.markings.material.uniforms.now.value=m.elapsed
  }
}
