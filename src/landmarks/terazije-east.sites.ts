import * as THREE from 'three'
import { site, type Landmark } from './runtime'

// The renovated pool has low side jets and larger plumes near the ends.
// Launch velocities are fixed per spray and gravity supplies the fall.
function spray(){
  const pos:number[]=[], params:number[]=[]
  function emitter(x:number,z:number,h:number,vx:number,vz:number,n:number){
    const life=Math.sqrt(8*h/9.81)
    for(let i=0;i<n;i++){
      const spin=i*2.399+z+x
      const spread=.13+.38*(i%9)/8
      pos.push(x,.418,z)
      params.push(vx+Math.sin(spin)*spread,vz+Math.cos(spin)*spread,life*(.8+.2*Math.sin(spin*.8)),i/n)
    }
  }
  for(const s of [-1,1]){
    for(let j=0;j<39;j++)emitter(-25.7+j*51.4/38,s*2.304,.44,0,-s*.71,18)
    for(let j=0;j<6;j++)emitter(s*25.8,0,2.6-j*.163,.21*Math.sin(j),.21*Math.cos(j),79)
  }
  const g=new THREE.BufferGeometry()
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3))
  g.setAttribute('jet',new THREE.Float32BufferAttribute(params,4))
  g.boundingSphere=new THREE.Sphere(new THREE.Vector3(),31.5)
  const mat=new THREE.ShaderMaterial({
    uniforms:{clock:{value:0},height:{value:720}},
    transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec4 jet;
      uniform float clock,height;
      varying float opacity;
      void main(){
       float age=fract(jet.w+clock/jet.z);
       float t=age*jet.z;
       vec3 p=position+vec3(t*jet.x,4.905*t*(jet.z-t),t*jet.y);
       vec4 camera=modelViewMatrix*vec4(p,1.);
       gl_Position=projectionMatrix*camera;
       float size=(.074+.054*age)*height*abs(projectionMatrix[1][1])/max(-camera.z,.001);
       gl_PointSize=clamp(size,1.,max(1.,.012*height));
       opacity=(.55-.21*age)*min(1.,size);
      }`,
    fragmentShader:`
      varying float opacity;
      void main(){
        float alpha=opacity*(1.-smoothstep(.08,.49,length(gl_PointCoord-.5)));
        gl_FragColor=vec4(.69,.84,.93,alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  const bubbles=new THREE.Points(g,mat)
  bubbles.name='Pašić fountain'
  bubbles.rotation.y=-42.43*Math.PI/180
  bubbles.onBeforeRender=(r)=>{
    mat.uniforms.clock.value=performance.now()*.001
    mat.uniforms.height.value=r.getRenderTarget()?.height??r.domElement.height
  }
  return bubbles
}

const square=site('terazije-east-square','Trg Nikole Pašića',261.13,-263.08,139,[89810543])
const buildSquare=square.build
square.build=async()=>{
  const model=await buildSquare()
  if(model instanceof THREE.LOD&&!model.getObjectByName('Pašić fountain'))model.levels[0].object.add(spray())
  return model
}

export const eastSites:Landmark[]=[
  square,
  site('terazije-east-hempro', 'Hempro', 16.505, -476.17, 145, [295686327]),
  site('terazije-east-fond', 'Palata Penzionog fonda • Pozorište na Terazijama', 125.23, -290.78, 169, [393169169]),
  site('terazije-east-sindikat', 'Dom sindikata • mts Dvorana', 183.19, -338.69, 196, [393169170]),
  site('terazije-east-27', 'Terazije 27', 107.975, -338.28, 134, [393169148]),
  site('terazije-east-kasina', 'Hotel Kasina', 97.145, -370.06, 155, [393169146]),
  site('terazije-east-rkb', 'Robna kuća Terazije', 79.14, -421.25, 147, [393169144]),
]
