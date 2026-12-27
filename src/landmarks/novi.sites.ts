import {inOval,underDeck} from '../motorway/crossings'
import * as THREE from 'three'
import {site,type Landmark} from './runtime'
import {noviWestBoxes,noviWestClear} from './novi-west.sites'
import {noviCenterClear} from './novi-center.sites'
import {west65Clear} from './west65.sites'
import {noviEastClear} from './novi-east.sites'

// Two plumes with a ring of low clusters and inward arches. Launch time,
// lateral speed and pressure stay independent per droplet.
function fountainJets(congress:boolean){
  const positions:number[]=[],flights:number[]=[]
  function jet(x:number,z:number,dx:number,dz:number,peak:number,n:number){
    const duration=Math.sqrt(8*peak/9.81)
    for(let i=0;i<n;i++){
      const phase=2.39997*i+z+x
      const t=duration*(.89+.11*Math.sin(phase*1.674))
      const spread=.08+.147*((i*7)%13)/12
      positions.push(x,congress?.495:.39-z*.01,z)
      flights.push(dx/t+Math.cos(phase)*spread,dz/t+Math.sin(phase)*spread,t,(i+.14*Math.sin(i))/n)
    }
  }
  if(congress){
    for(let i=0;i<18;i++){
      const a=i*Math.PI/9,s=Math.sin(a),c=Math.cos(a)
      jet(.437*s,.437*c,.566*s,.566*c,5.628,127)
    }
  }else for(const v of [-18.73,12.91]){
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3
      jet(.07*Math.sin(a),v+.07*Math.cos(a),.36*Math.sin(a),.36*Math.cos(a),7.35,139)
    }
    for(let i=0;i<8;i++){
      const a=Math.PI*i/4,u=5.218*Math.sin(a),z=5.218*Math.cos(a)
      jet(u,v+z,-u*.95,-z*.95,4.821,103)
      for(let j=0;j<5;j++){
        const b=j*.4*Math.PI,s=Math.sin(b),c=Math.cos(b)
        jet(u+.292*s,v+z+.292*c,.317*s,.317*c,1.931,43)
      }
    }
  }
  const geometry=new THREE.BufferGeometry()
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3))
  geometry.setAttribute('flight',new THREE.Float32BufferAttribute(flights,4))
  geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,3,-3),27)
  const material=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{sec:{value:0},height:{value:720}},
    vertexShader:`
      attribute vec4 flight;
      uniform float sec, height;
      varying float opacity, light;
      void main(){
        float age=fract(sec/flight.z+flight.w);
        float t=age*flight.z;
        vec3 pos=position+vec3(t*flight.x,4.905*t*(flight.z-t),t*flight.y);
        vec4 mv=modelViewMatrix*vec4(pos,1.0);
        gl_Position=projectionMatrix*mv;
        float size=(.069+.039*age)*height*abs(projectionMatrix[1][1])/max(-mv.z,.001);
        gl_PointSize=clamp(size,1.,max(1.,.014*height));
        opacity=(.58-.24*age)*min(1.,size);
        light=.124*sin(t*13.27+flight.w*133.);
      }`,
    fragmentShader:`
      varying float opacity, light;
      void main(){
        float alpha=opacity*(1.-smoothstep(.08,.50,length(gl_PointCoord-.5)));
        gl_FragColor=vec4(vec3(.716,.863,.94)+light,alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  const spray=new THREE.Points(geometry,material)
  spray.name='Water jets'
  spray.rotation.y=congress?-savaAngle:-sivAngle
  if(congress)spray.position.set(-96.91*sc-96.992*ss,0,-96.91*ss+96.992*sc)
  spray.onBeforeRender=renderer=>{
    material.uniforms.height.value=renderer.getRenderTarget()?.height??renderer.domElement.height
    material.uniforms.sec.value=performance.now()*.001
  }
  return spray
}
function fountain(landmark:Landmark,congress=false){
  const build=landmark.build
  landmark.build=async()=>{
    const object=await build()
    if(object instanceof THREE.LOD&&!object.getObjectByName('Water jets'))object.levels[0].object.add(fountainJets(congress))
    return object
  }
  return landmark
}

export const noviSites = [
  fountain(site('novi-siv-pool','Fontana ispred Palate Srbije',-2652.7,-994.65,258,[])),
  site('novi-hotel','Crowne Plaza Beograd',-2045.6,69.4,303,[
    203161795,1109046497,1384331110,1384331111,1384331112
  ]),
  site('novi-blue','Sava Centar • Plava dvorana',-2128.7,209.8,233,[
    1384308588,166811342,1109041834,1384308589,1384308590,1384308591,1384308592,1384308593
  ]),
  fountain(site('novi-sava','Sava Centar • Kongresni centar',-2224.3,92.7,292,[
    203161878,203161796,203161798,203161799,1385165078,1384340074,1384340075,
    1384340076,1384340077,1384340078,1384340079,1384340080,1384340081,1384340082,
    1384340083,1384340084,1384340085
  ]),true),
  site('novi-usce','Ušće Shopping Center',-1800.4,-594.3,293,[38460862,1111552574,1111552575,1111552576,1349586046]),
  site('novi-siv','Palata Srbije',-2584.5,-1130,336,[-20501339,1500769491,1500769490,1500769489,1500769486,1500769485,883180950]),
  site('novi-arena','Beogradska arena',-3054.4,-458.6,298,[146854025]),
]

// Avoid clipping bridge stairs with inferred lamps, trees or bins. A service
// road runs under each pedestrian approach and must stay open.
const arenaAngle=32*Math.PI/180, ac=Math.cos(arenaAngle), as=Math.sin(arenaAngle)
const sivAngle=31.48*Math.PI/180, pc=Math.cos(sivAngle), ps=Math.sin(sivAngle)
const usceAngle=32.86*Math.PI/180,uc=Math.cos(usceAngle),us=Math.sin(usceAngle)
const savaAngle=32.82*Math.PI/180,sc=Math.cos(savaAngle),ss=Math.sin(savaAngle)
const hotelAngle=32.66*Math.PI/180,hc=Math.cos(hotelAngle),hs=Math.sin(hotelAngle)
export function noviClear(x:number,z:number) {
  if(underDeck(x,z)||inOval(x,z)||west65Clear(x,z)||noviWestClear(x,z)||noviCenterClear(x,z)||noviEastClear(x,z))return true
  if(Math.abs(x+3054.4)<171&&Math.abs(z+458.6)<171){
    const u=Math.abs(ac*(x+3054.4)+as*(z+458.6))
    const v=-as*(x+3054.4)+ac*(z+458.6)
    if((u<73&&Math.abs(v)<58)||(u<33&&v> -102&&v<116)||(u<21&&v> -151&&v<=-102)||(u<108&&Math.abs(v)<16))return true
  }
  if(Math.abs(x+2584.5)<265&&Math.abs(z+1130)<253){
    const u=pc*(x+2584.5)+ps*(z+1130)
    const v=-ps*(x+2584.5)+pc*(z+1130)
    if((u> -60&&u<82&&v> -20&&v<196)||(u> -163&&u<192&&v>4&&v<110)||
       (u> -26&&u<58&&v> -77&&v<=-20)||(u> -130&&u<166&&v> -72&&v<=4))return true
  }
  if(Math.abs(x+1800.4)<155&&Math.abs(z+594.3)<155){
    const u=uc*(x+1800.4)+us*(z+594.3)
    const v=-us*(x+1800.4)+uc*(z+594.3)
    if(u> -110&&u<8&&v>46&&v<93)return true
  }
  if(Math.abs(x+2224.3)<186&&Math.abs(z-92.7)<192){
    const u=sc*(x+2224.3)+ss*(z-92.7)
    const v=-ss*(x+2224.3)+sc*(z-92.7)
    if((u> -81&&u< -20&&v>18&&v<73)||(u+96.91)**2+(v-96.99)**2<14.1**2||
       (u+94.8)**2+(v-128.23)**2<6.1**2||
        (u> -37&&u<38&&v> -128&&v<117)||(u>45&&u<112&&v> -101&&v< -77))return true
  }
  if(Math.abs(x+2128.7)<155&&Math.abs(z-209.8)<155){
    const u=sc*(x+2128.7)+ss*(z-209.8)
    const v=-ss*(x+2128.7)+sc*(z-209.8)
    if(u> -20&&u<116&&v> -51&&v<43)return true
  }
  if(Math.abs(x+2045.6)<128&&Math.abs(z-69.4)<131){
    const u=hc*(x+2045.6)+hs*(z-69.4)
    const v=-hs*(x+2045.6)+hc*(z-69.4)
    if((u>11&&u<41&&v> -32&&v<23)||(u>54&&u<62&&v> -11&&v<69))return true
  }
  return false
}

// x, z, heading, width, length, height
export const noviBoxes:number[][]=[...noviWestBoxes]
function arenaBox(u:number,v:number,w:number,d:number,h:number){
  noviBoxes.push([-3054.4+ac*u-as*v,-458.6+as*u+ac*v,arenaAngle,w,d,h])
}
arenaBox(0,95,60.3,36.94,6.417)
arenaBox(0,-85.63,10.97,4.76,5.6)
for(const a of [-1,1]){
  arenaBox(a*12.8,-93.231,14.55,10.21,6.43)
  arenaBox(a*15.427,-117.62,3.14,7.57,3.48)
  for(const b of [-1,1]){
    arenaBox(a*99.81,b*10.43,10.88,9.15,6.24)
    arenaBox(a*(b<0?4.93:28.68),-79,.913,.913,6.39)
  }
}

// A single collider around the palace outline would block four carriageways
// beneath the canopies. Approximate the solid volumes and piers separately.
function sivBox(u:number,v:number,w:number,d:number,h:number,angle=0){
  noviBoxes.push([-2584.5+pc*u-ps*v,-1130+ps*u+pc*v,sivAngle+angle,w,d,h])
}
sivBox(14,2.9,80.4,48.7,17.8)
sivBox(14,28.29,76,2.54,5)
sivBox(14.98,-48,26,16.2,5)
sivBox(-103.15,-4,15.8,78.9,30.5,.273)
sivBox(-90.91,-83.5,16.08,81.29,30.5,-.034)
sivBox(-50.74,-39.8,65.86,13.73,30.5,.121)
sivBox(14.06,-33.99,69.7,14.13,30.5,.009)
sivBox(78.17,-35.78,66.79,14.46,30.5,-.075)
sivBox(127.21,2.15,16.77,76.61,30.5,-.253)
sivBox(119.56,-77.93,16.61,82.43,30.5,.066)
sivBox(-133.57,34.89,58,27.8,5.5,.265)
sivBox(164.38,37.73,58,27.8,5.5,-.237)
for(const s of [-1,1]){
  sivBox(13.96+s*28.59,40.56+s*.24,23.5,1.67,1)
  for(const x of [23.33,37.414])sivBox(13.96+s*x,40.56+s*.24,.98,.98,5)
}
for(const [u,v] of [[-124.32,-30.5],[-119.84,-43.54],[-118.336,-53.79],[-120.6,-67.04],[156.93,-26.91],[151.85,-38.45],[150.74,-50.76],[153.59,-62.91]])sivBox(u,v,.651,.651,5)
for(const x of [-9.85,5.919,24.762,40.74])sivBox(x,-68.5+.025*x,.74,.74,5)
for(let i=0;i<6;i++)sivBox(12.49,122.93+10.43*i,18.315+i*1.39,10.55,.67)
for(const [n,x1,x2,z1,z2] of [[15,-43.06,-44.97,116.51,182.05],[14,68.47,67.69,118.16,178.94]]){
  for(let i=0;i<n;i++)sivBox(x1+(x2-x1)*i/(n-1),z1+(z2-z1)*i/(n-1),.18,.18,9.66)
}

function savaBox(u:number,v:number,w:number,d:number,h:number){
  noviBoxes.push([-2224.3+sc*u-ss*v,92.7+ss*u+sc*v,savaAngle,w,d,h])
}
savaBox(-94.8,128.23,5.23,5.23,34.2)
savaBox(-.87,-1.15,60.04,226.37,21.7)
savaBox(-2.04,119.97,24.16,16.13,9.37)
savaBox(-33.54,-51.95,21.8,152.47,10.76)
savaBox(38.07,-27.87,33.5,105.82,14.72)
savaBox(35.8,-97.83,29.72,33.45,10.72)
savaBox(33.35,68.67,30.81,87.53,10.75)
savaBox(41.69,-121.39,25.69,13.83,5.43)
savaBox(-17.29,-120.87,7.89,12.91,16.17)
savaBox(12.64,-121.39,7.72,13.72,16.15)
savaBox(-40.12,44.82,21.27,23.82,4.5)
for(const s of [-1,1]){
  savaBox(-71.085,44.821+s*18.942,8.196,5.83,3.86)
  for(const v of [1.57,16.66])savaBox(-40.395-v,44.821+s*14.161,.81,.81,4)
}
for(const u of [62.62,67.07,92.42,96.86]){
  savaBox(u,u===62.62||u===92.42?-82.03:-94.74,.868,1,5)
}
// Short tangent boxes keep collision close to the circular pool.
for(let i=0;i<14;i++){
  const a=i*Math.PI/7
  savaBox(-96.91-12.46*Math.sin(a),96.99+12.46*Math.cos(a),5.706,.94,.69)
  noviBoxes[noviBoxes.length-1][2]+=a
}

function hotelBox(u:number,v:number,w:number,d:number,h:number){
  noviBoxes.push([-2045.6+hc*u-hs*v,69.4+hs*u+hc*v,hotelAngle,w,d,h])
}
hotelBox(-8.27,-8.37,16.3,120.1,42.3)
hotelBox(-8.33,64.39,15.57,25.99,10.7)
hotelBox(-28.84,-2.42,15.28,45.64,10.1)
hotelBox(-22.37,27.67,13.2,14.22,10.2)
hotelBox(-18.97,-51.27,5.96,51.07,10.6)
hotelBox(-7.71,-72.73,28.77,8.81,9.4)
hotelBox(10,4.77,20.46,61.64,9.52)
hotelBox(17.79,-5.12,6.92,30.19,5.3)
hotelBox(11.32,-32.95,23.22,14.01,9.7)
hotelBox(8.56,-49.69,17.42,19.47,9.44)
hotelBox(3.36,-63.83,6.73,8.96,8.96)
hotelBox(8.37,39.61,16.88,7.94,9.56)
hotelBox(4.69,47.41,9.6,7.94,8.85)
for(let i=0;i<6;i++)hotelBox(36.018,-20.29+i*6.064,.53,.53,5.18)
for(let i=0;i<20;i++)hotelBox(58.427+.197*i/19,-7.017+i*72.661/19,.16,.16,8.3)
