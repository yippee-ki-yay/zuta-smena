import busRoutes from './traffic/bus-routes.json'
import {lowGraphics} from './render/low'
import type {Fall} from './traffic/tumble'
import * as THREE from 'three'
import { binaryAsset } from './transport'
import { decodeFleet } from './fleet-pack'
import dimensions from '../scripts/fleet/dimensions.json'
import { InstanceBounds,uploadInstances } from './render/instance-bounds'
import { roadShadow } from './fleet-shadow'
import {loadVehicleSurfaces,shadeVehicle,vehicleLayer} from './driver/surface'
import {fit} from './device'
import type {P} from './mesh'

/** Same order as the model and LOD chunks in fleet/vehicles.bin.gz. */
export const fleetDimensions = dimensions

export interface FleetCar {
  id: number
  type: number
  busBoard?: number
  contacts?: [P,P]
  x: number
  y: number
  z: number
  /** Heading clockwise from north, pitch nose up, then roll. All in radians. */
  heading: number
  pitch: number
  roll: number
  color: string
  braking: boolean
  parked?: boolean
  /** A two-wheeler on its side, with the rider thrown off. */
  fall?: Fall
  indicator?: -1|0|1
  blinking?: boolean
  warning?: boolean
  speed: number
  /** Cumulative wheel rotation in radians. */
  spin: number
}

const busModels=[4,17,18]
const capacity = 336

/** Fictional registrations, destination displays and little bits of signwriting. */
function vehicleAtlas() {
  const sheet = document.createElement('canvas')
  sheet.width = 2048
  sheet.height = 1024
  const g = sheet.getContext('2d')!
  const rect = (x:number,y:number,w:number,h:number,c:string) => {
    g.fillStyle = c
    g.fillRect(x,y,w,h)
  }
  const text = (label:string,x:number,y:number,w:number,h:number,color:string,font='Arial') => {
    g.font = 'bold ' + h + 'px ' + font
    g.fillStyle = color
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(label,x+w/2,y,w)
  }
  const shield = (x:number,y:number,w:number) => {
    rect(x,y,w,w*1.07,'#bc2434')
    rect(x+.41*w,y,.18*w,1.07*w,'white')
    rect(x,y+.39*w,w,.19*w,'white')
  }
  const letters = 'ABCDEFGHJKLMNPRSTUVZ'
  for (let i=0;i<160;i++) {
    const x=(i%16)*128,y=(i>>4)*32
    const code = i>=128 ? 'TX' : letters[i%letters.length]+letters[(i*17+3)%letters.length]
    const n = (i*1877+503)%8900+100
    rect(x,y,128,32,'#18141a')
    rect(x+1,y+2,126,28,'#f3f3eb')
    rect(x+2,y+2,11,28,'#12499a')
    text('SRB',x+2,y+22,11,5,'#fff')
    shield(x+41,y+8,8)
    text('БГ',x+41,y+21,8,6,'#961121')
    rect(x+1,y+27,126,2,'#cccfc8')
    for(const u of [13,124])rect(x+u,y+15,1.5,1.8,'#53565a')
    text(n+'-'+code,x+52,y+17,71,22,'#121217')
    text('BG',x+15,y+17,24,21,'#121217')
  }
  rect(0,320,2048,128,'#0c1012')
  // Eight displays per row. Rear signs sample just the number column.
  if(busRoutes.length>28)throw new Error('Bus displays exceed the vehicle atlas')
  for(const [i,{ref,to}] of busRoutes.entries()){
    const x=(i%8)*256,y=320+(i>>3)*32
    text(ref,x+4,y+17,40,30,'#ffbc43','monospace')
    text(to,x+51,y+17,199,24,'#ffb53e')
  }
  for(let i=0;i<4;i++) {
    rect(1024+i*160,416,158,32,'#ebebdf')
    text(String(3207+i*32),1028+i*160,433,150,29,'#26303a','monospace')
  }
  rect(1792,416,256,32,'#f8e5ae')
  text('BG',1799,433,64,23,'#bd2a3d')
  text('TAXI',1878,433,161,30,'#12151c')
  rect(0,448,256,128,'#f8f9f8')
  text('BG TAXI',20,516,216,50,'#313039')
  for(let i=0;i<15;i++) for(const y of [450,544]) {
    rect(i*17,y+(i%2)*13,17,13,'#282a30')
  }
  rect(256,448,128,128,'#f3f3e7')
  rect(269,469,102,89,'#1c487f')
  for(let i=0;i<3;i++)rect(277+i*31,486-(i%2)*10,25,47+(i%2)*10,'#f1eee2')
  rect(279,524,84,14,'#c93237')
  for(let i=0;i<3;i++)rect(276,543+i*6,87,3,'#f3f0da')
  rect(0,576,2048,320,'#15202a')
  for(let i=0;i<4;i++){
    const x=i*384
    const fade=g.createLinearGradient(0,576,0,896)
    fade.addColorStop(0,'#425362')
    fade.addColorStop(.48,'#293b48')
    fade.addColorStop(.88,'#18222a')
    fade.addColorStop(1,'#0c141d')
    g.fillStyle=fade
    g.fillRect(x,576,384,320)
    rect(x,681,384,4,'#ada16c')
    for(let j=0;j<3;j++){
      const offset=x+16+j*126
      rect(offset,659,6,224,'#88784c')
      if((j+i)%3!==2){
        g.fillStyle='#131c24'
        g.beginPath()
        g.ellipse(offset+52,782+((i*37+j*11)%42),24,32,0,0,Math.PI*2)
        g.fill()
        g.fillRect(offset+15,834,72,62)
      }
      rect(offset+31,680,2,22,'#b8ad8b')
      rect(offset+23,702,19,3,'#b8ad8b')
    }
    rect(x,706,384,8,'#121d25')
    rect(x+8,584,366,4,'#6a7b84')
    for(let j=0;j<4;j++)rect(x+j*90+12,588,44,280,'#adc0c809')
  }
  rect(1536,576,176,320,'#23323a')
  rect(1547,592,154,113,'#374955')
  rect(1547,710,154,16,'#20232a')
  for(const x of [1558,1679])rect(x,716,9,157,'#b89c49')
  rect(1558,749,130,6,'#b89c49')
  // The last three badges fit beside the round headlamp reflector.
  const badges=['AMG','G 63','V8 BITURBO','YARIS','Q3','35 TFSI','Volkswagen','LADA','NIVA 1600',
    'ZASTAVA','101','Golf','GTI']
  for(const [i,label] of badges.entries()){
    const x=i<10?1712+(i%2)*168:1836,y=i<10?576+Math.floor(i/2)*40:776+(i-10)*40
    g.save()
    g.clearRect(x,y,168,40)
    const dark=i===7||i===8
    if(dark)rect(x+1,y+1,166,38,'#121418')
    const chrome=g.createLinearGradient(x,y+3,x,y+38)
    chrome.addColorStop(0,'#dce2e7')
    chrome.addColorStop(.42,'#ffffff')
    chrome.addColorStop(.58,'#91999f')
    chrome.addColorStop(1,'#e5ecf2')
    const shift=i===0?23:0
    const shear=[0,1,2,3,8].includes(i)?.23:0
    g.translate(x+84+shift,y+21)
    g.transform(1,0,-shear,1,0,0)
    g.textBaseline='middle'
    g.textAlign='center'
    g.font=i===6?'italic bold 29px Georgia,serif':'bold 37px Arial,sans-serif'
    g.scale((144-shift*2)/g.measureText(label).width,1)
    g.fillStyle='#3d4249'
    g.fillText(label,.6,1.3)
    g.fillStyle=i===7?'white':chrome
    g.fillText(label,0,0)
    g.restore()
    if(i===0)for(let j=0;j<5;j++){
      g.fillStyle=chrome
      g.beginPath()
      const l=x+5+j*8,w=8-j
      g.moveTo(l,y+32);g.lineTo(l+w,y+32)
      g.lineTo(l+w+7,y+6);g.lineTo(l+7,y+6);g.fill()
    }
  }
  // Pressed-glass round headlamp. The flutes displace the silvered bowl's
  // reflected horizon. A shallow amber filament glows beneath the cap.
  const reflector=g.createImageData(116,116)
  for(let j=0;j<116;j++)for(let i=0;i<116;i++){
    const x=(i-57.5)/55.5,y=(j-57.5)/55.5,r=x*x+y*y
    const flute=Math.sin(58*x+1.7*y*x)
    const horizon=y+.16*x*x+.043*flute+.09*x
    const filament=Math.exp(-x*x*31-y*y*66)
    const shine=157+55*Math.tanh(horizon*12)-84*Math.pow(r,3)
      +49*Math.exp(-((horizon+.53)**2)*55)+56*Math.exp(-((horizon-.12)**2)*330)
      +19*flute+10*Math.sin(118*x)+10*Math.cos(61*y)+7*Math.sin(23*r)
    const k=(j*116+i)*4,data=reflector.data
    data[k]=shine-5+127*filament
    data[k+1]=shine+3+97*filament
    data[k+2]=shine+11+52*filament
    data[k+3]=255
  }
  g.putImageData(reflector,1714,778)
  rect(1767,837,11,1.6,'#fff4c9')
  for(let i=0;i<4;i++){
    rect(i*512,896,512,128,'#eeece7')
    rect(i*512,994,512,30,['#a13525','#236363','#31547e','#b95f24'][i])
    text(['DOSTAVA','PREVOZ','BG KURIR','SERVIS'][i],i*512+26,954,460,84,'#243344')
  }
  // The shaded cabin sits behind the live street reflection. Keep the body
  // depth-writing, so cars behind other cars need no alpha sorting.
  for (let i=0;i<4;i++){
    const x=896+i*256
    const wash=g.createLinearGradient(0,450,0,574)
    wash.addColorStop(0,'#0f1b25')
    wash.addColorStop(.21,'#3d5667')
    wash.addColorStop(.45,i===0||i===2?'#5a7781':'#456070')
    wash.addColorStop(.77,'#233342')
    wash.addColorStop(1,'#121d28')
    g.fillStyle=wash
    g.fillRect(x,448,256,128)
    g.save()
    g.beginPath()
    g.rect(x+2,450,252,124)
    g.clip()
    const line=(ax:number,ay:number,bx:number,by:number,width:number,color:string)=>{
      g.strokeStyle=color
      g.lineWidth=width
      g.beginPath()
      g.moveTo(x+ax,448+ay)
      g.lineTo(x+bx,448+by)
      g.stroke()
    }
    // Far-side pillars and the shadow of the headliner.
    rect(x,448,256,9,'#101823')
    rect(x,459,256,2,'#243341')
    if(i<2){
      line(0,93,40,11,9,'#1b2c3c')
      line(256,93,216,11,9,'#1b2c3c')
    }else{
      line(192,7,208,96,15,'#1b2c37')
    }
    for(const q of i<2 ? [x+65,x+191] : [x+121]) {
      const backrest=g.createLinearGradient(q-30,0,q+30,0)
      backrest.addColorStop(0,'#344858')
      backrest.addColorStop(.33,'#192431')
      backrest.addColorStop(.85,'#171f29')
      backrest.addColorStop(1,'#314550')
      g.fillStyle=backrest
      g.beginPath()
      g.roundRect(q-28,509,56,69,13)
      g.roundRect(q-17,483,34,24,6)
      g.fill()
      for(const k of [-9,8])rect(q+k,505,2,7,'#1b2630')
    }
    if(i===0){
      rect(x+126,452,4,21,'#1c2530')
      rect(x+109,466,39,10,'#151d24')
      rect(x+8,540,240,3,'#415363')
      g.strokeStyle='#101b22'
      g.lineWidth=4
      g.beginPath()
      g.ellipse(x+183,540,26,18,0,Math.PI,2*Math.PI)
      g.stroke()
    }
    rect(x,543,256,33,'#111b24')
    g.restore()
  }
  // Separate occupants from the parked, unoccupied seat artwork.
  g.clearRect(1920,448,128,128)
  for(let side=0;side<=1;side++){
    g.save()
    g.translate(1920+64*side,448)
    g.beginPath();g.rect(1,1,62,126);g.clip()
    const cloth=g.createLinearGradient(4,54,60,111)
    cloth.addColorStop(0,'#415362')
    cloth.addColorStop(.58,'#1e2935')
    cloth.addColorStop(1,'#121e2a')
    g.fillStyle=cloth
    g.beginPath()
    g.moveTo(1,128)
    g.lineTo(4,83)
    g.bezierCurveTo(5,64,17,68,22,57)
    g.lineTo(22,48);g.lineTo(42,48);g.lineTo(41,60)
    g.bezierCurveTo(46,69,59,63,62,86)
    g.lineTo(64,128);g.fill()
    const skin=g.createRadialGradient(23,31,1,32,38,21)
    skin.addColorStop(0,'#705d50')
    skin.addColorStop(.5,'#433c3a')
    skin.addColorStop(1,'#22272f')
    g.fillStyle=skin
    g.beginPath()
    g.moveTo(25,44);g.lineTo(37,44);g.lineTo(39,61);g.lineTo(30,69);g.lineTo(23,61)
    g.fill()
    g.beginPath()
    g.ellipse(30,38,12.4,17.5,-.14,0,Math.PI*2)
    g.fill()
    if(side){
      g.beginPath();g.moveTo(17,32);g.lineTo(11,43);g.lineTo(20,43);g.fill()
    }
    g.fillStyle='#182028'
    g.beginPath()
    g.moveTo(17,36);g.bezierCurveTo(13,10,46,14,43,36)
    g.lineTo(side?40:42,49);g.lineTo(side?30:41,31)
    g.lineTo(30,30);g.lineTo(23,28);g.lineTo(20,29);g.fill()
    g.fillStyle='#51463f'
    g.beginPath();g.ellipse(side?33:42,40,2,3.5,.2,0,Math.PI*2);g.fill()
    for(const x of side?[21]:[24,35]){
      g.fillStyle='#22262b'
      g.beginPath();g.ellipse(x,36,3.8,1.7,side?0:x===24?.17:-.17,0,Math.PI*2);g.fill()
      rect(x-2,36,1.7,.6,'#a79d91')
    }
    g.strokeStyle='#28262b'
    g.lineWidth=1.5
    g.beginPath();g.moveTo(side?18:25,47);g.quadraticCurveTo(26,49,side?23:34,47);g.stroke()
    if(!side){
      g.fillStyle='#302e2e'
      g.beginPath();g.moveTo(30,37);g.lineTo(29,44);g.lineTo(33,43);g.fill()
      g.strokeStyle='#50565b'
      g.beginPath();g.moveTo(19,58);g.lineTo(31,71);g.lineTo(41,58);g.stroke()
    }
    g.strokeStyle='#141f29'
    g.lineWidth=5
    g.beginPath();g.moveTo(54,63);g.lineTo(13,122);g.stroke()
    g.restore()
  }
  rect(384,448,256,128,'#242831')
  for(let i=0;i<2;i++){
    const x=448+i*117
    const halo=g.createRadialGradient(x,499,3,x,504,59)
    halo.addColorStop(0,'#535c68')
    halo.addColorStop(.15,'#f5f9fe')
    halo.addColorStop(.37,'#5e7386')
    halo.addColorStop(.51,'#f1f1e9')
    halo.addColorStop(.73,'#a7b2ba')
    halo.addColorStop(.78,'#343b44')
    halo.addColorStop(1,'#7d848b')
    g.fillStyle=halo
    g.fillRect(x-53,452,111,104)
    rect(x-22,478,21,8,'#ffffffb4')
  }
  rect(384,552,256,11,'#dfedff')
  const lamp=g.createLinearGradient(0,448,0,576)
  lamp.addColorStop(0,'#451c26')
  lamp.addColorStop(.13,'#ff7871')
  lamp.addColorStop(.32,'#cc1c10')
  lamp.addColorStop(.58,'#701819')
  lamp.addColorStop(.79,'#ff483b')
  lamp.addColorStop(1,'#77151a')
  g.fillStyle=lamp
  g.fillRect(640,448,256,128)
  for (let x=646;x<895;x+=9)rect(x,448,2,128,'#65091066')
  for (const y of [462,540,554]){
    rect(648,y-1,240,8,'#ff4133')
    for(let x=650;x<884;x+=12)rect(x,y,9,4,'#ffb177')
  }
  const map=fit(new THREE.CanvasTexture(sheet),1024)
  map.colorSpace=THREE.SRGBColorSpace
  map.anisotropy=4
  return map
}

// The encoded surface kind (scripts/fleet/build.mjs) controls tint, specularity,
// atlas lookup and emission. Wheel vertices carry the axle pivot in place of UV.
const common = `
attribute vec4 detail;
attribute vec4 perVehicle;
attribute vec2 priorRoll;
varying vec2 panelUV;
varying vec4 finish;
varying vec4 cabinEye;
uniform float night;
vec2 panel(vec4 tile, vec2 uv0) {
  vec2 px = tile.xy + vec2(2.) + uv0 * (tile.zw - vec2(4.));
  return vec2(px.x/2048., 1.-px.y/1024.);
}
`
const color = `
  vColor = color;
  int surface = int(detail.x+.5);
  vec2 uv0 = vec2(detail.y,1.-detail.z);
  float id = mod(perVehicle.w,128.);
  float board = floor((perVehicle.w+128.)/512.);
  vec2 displayOrigin = vec2(256.*mod(board,8.),320.+32.*floor(board/8.));
  float indicator = floor(perVehicle.w/128.)-4.*board;
  float runningLamps=perVehicle.z<0.?0.:night;
  float beam=perVehicle.z>1.5?2.6:runningLamps;
  float variant = mod(id,4.);
  finish = vec4(.667,.012,0.,float(surface));
  panelUV = vec2(-1.);
  cabinEye=vec4(0.);
  if(detail.w>.5&&color.g>.083)finish.xy=vec2(.34,.72);
  if (surface==1) {
    // Ambient occlusion on lower sills and a slightly different coat per car.
    vColor *= instanceColor*mix(.65,1.,smoothstep(.14,.86,position.y));
    finish.xy=vec2(.176+.012*variant,.238);
  }
  if (surface==2 || surface==16 || surface==17) finish.xy=vec2(.093,.021);
  if (surface==2) finish.z=.18*night;
  if (surface==3) finish.xy=vec2(.182,.806);
  if (surface==4){
    vColor=mix(vColor,vec3(.94,.022,.008),.62);
    finish.xyz=vec3(.184,.028,(perVehicle.z>-.5 && mod(perVehicle.z,2.)>.5)?4.4:.06+.88*runningLamps);
    panelUV=panel(vec4(640.,448.,256.,128.),uv0);
  }
  if (surface==5) {
    finish.xyz=vec3(.155,.047,.04+5.2*beam);
    panelUV=panel(vec4(384.,448.,256.,128.),uv0);
  }
  if (surface==6||surface==7) {
    float row = surface==6 ? floor(id/16.) : 8.+floor(mod(id,32.)/16.);
    panelUV=panel(vec4(mod(id,16.)*128.,row*32.,128.,32.),uv0);
    finish.xyz=vec3(.356,.054,.18*runningLamps);
  }
  if (surface==8) { panelUV=panel(vec4(1792.,416.,256.,32.),uv0); finish.z=.77*runningLamps; }
  if (surface==9) { panelUV=panel(vec4(displayOrigin,256.,32.),uv0); finish.z=.88; }
  if (surface==10) { panelUV=panel(vec4(displayOrigin,48.,32.),uv0); finish.z=.88; }
  if (surface==11) panelUV=panel(vec4(1024.+160.*variant,416.,158.,32.),uv0);
  if (surface==12) finish.z=.55*runningLamps;
  if (surface==13) finish.xyz=vec3(.183,.036,perVehicle.z<0.?0.:.5+1.9*runningLamps);
  if (surface==14) panelUV=panel(vec4(256.,448.,128.,128.),uv0);
  if (surface==15) panelUV=panel(vec4(0.,448.,256.,128.),uv0);
  if (surface==16) {
    float cell=variant;
    panelUV=panel(vec4(384.*cell,576.,384.,320.),uv0);
    finish.z=.77*runningLamps;
  }
  if (surface==17) {
    panelUV=panel(vec4(1536.,576.,176.,320.),uv0);
    finish.z=.56*runningLamps;
  }
  if (surface==18) panelUV=panel(vec4(512.*variant,896.,512.,128.),uv0);
  if(surface>=19 && surface<=22) {
    mat4 car=modelMatrix*instanceMatrix;
    cabinEye=vec4((cameraPosition-car[3].xyz)*mat3(car)-position,perVehicle.z<0.?0.:-detail.w);
    panelUV=uv0;
    // Slightly stronger privacy tint aft of the B pillar.
    bool privacy=surface==20 || surface==22;
    finish.xyz=vec3(.094,.012+.006*variant,night*(privacy?.19:.29));
    vColor*=privacy?.69:.94;
  }
  if(surface>=23 && surface<=35){
    float slot=float(surface-23);
    vec2 offset=slot<10.?vec2(1712.+168.*mod(slot,2.),576.+40.*floor(slot*.5)):vec2(1836.,776.+40.*(slot-10.));
    panelUV=panel(vec4(offset,168.,40.),uv0);
    finish.xyz=vec3(.168,.685,.10+.24*night);
  }
  if(surface==40 || surface==43){
    // A single round projector for older cars and circular headlamps.
    panelUV=panel(vec4(1714.,778.,116.,116.),uv0);
    finish.xyz=vec3(.16,.091,surface==40?.072+5.1*beam:.072+.04*runningLamps);
  }
  if(surface==41) finish.xy=vec2(.185,.038);
  if(surface==42){
    finish.xyz=vec3(.067,.903,.018);
  }
  // Keep the inner portion of the brake lamp lit while indicating.
  // The head and tail lens UVs run in opposite directions.
  if (indicator*position.x>0.) {
    if ((surface==4 && abs(position.x)>.25) || surface==5) {
      bool flip = (position.x<0.) == (surface==4);
      finish.w += .4*(flip ? 1.-uv0.x : uv0.x);
    }
    if(surface==12 || surface==41) {
      vColor=vec3(1.,.15,.002);
      finish.z=4.;
    }
  }
  mat2 rotationYZ=mat2(perVehicle.x,-perVehicle.y,perVehicle.y,perVehicle.x);
`

function vehicleMaterial(night:{ value:number }, atlas:THREE.Texture) {
  const material=new THREE.MeshStandardMaterial({vertexColors:true})
  material.onBeforeCompile = shader => {
    shader.uniforms.fleetAtlas = {value:atlas}
    shader.uniforms.night = night
    shader.vertexShader = common + shader.vertexShader
      .replace('#include <color_vertex>',color)
      .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
        if(detail.w>.5) objectNormal.yz=rotationYZ*objectNormal.yz;`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        vec3 motionLocal=transformed;
        if(detail.w>.5){
          transformed.yz=rotationYZ*(transformed.yz-detail.yz)+detail.yz;
          mat2 previousYZ=mat2(priorRoll.x,-priorRoll.y,priorRoll.y,priorRoll.x);
          motionLocal.yz=previousYZ*(motionLocal.yz-detail.yz)+detail.yz;
        }`)
    shader.fragmentShader = 'varying vec2 panelUV; varying vec4 finish; varying vec4 cabinEye; uniform sampler2D fleetAtlas;\n'
      + shader.fragmentShader
        .replace('#include <color_fragment>',`#include <color_fragment>
          if(finish.w>18.5 && finish.w<22.5){
            // Project the view ray onto two planes behind the glass. The
            // upholstery moves more than the driver. Reflections, heater
            // strips and painted pillars remain on the exterior surface.
            vec3 eye=normalize(cabinEye.xyz);
            bool side=finish.w>20.5, rear=abs(finish.w-20.)<.5;
            vec2 ray=vec2(side?-eye.z:rear?-eye.x:eye.x,eye.y);
            ray/=max(.59,side?abs(eye.x):abs(eye.z));
            float seat=round(finish.w)-19.;
            vec2 point=panelUV;
            if(side) point.x=.5+(vAutoP.z-(seat<2.5?.04:.97))*.90;
            vec2 inner=clamp(point+vec2(side?.39:.4,.45)*ray,0.,1.);
            vec2 cell=vec2(898.+256.*seat,450.)+inner*vec2(252.,124.);
            vec3 cabin=texture2D(fleetAtlas,vec2(cell.x/2048.,1.-cell.y/1024.)).rgb;
            if(cabinEye.w>.5){
              // All four panes share a single driver location in the
              // vehicle frame, including at the edge of the A pillar.
              vec3 offset=vAutoP-vec3(-.37,cabinEye.w,-.043);
              vec3 right=normalize(vec3(eye.z,0.,-eye.x));
              vec3 up=cross(eye,right);
              vec2 d=vec2(.5+dot(offset,right)*2.09,.30-dot(offset,up)*1.42);
              bool profile=abs(eye.x)>abs(eye.z);
              if(profile && eye.x>0.) d.x=1.-d.x;
              vec2 pix=vec2(profile?1986.:1922.,450.)+clamp(d,0.,1.)*vec2(60.,124.);
              vec4 occupant=texture2D(fleetAtlas,vec2(pix.x/2048.,1.-pix.y/1024.));
              occupant.rgb*=mix(vec3(.81,.96,1.05),vec3(1.19,.9,.73),(finish.y-.012)/.018);
              float inside=(1.-smoothstep(.45,.5,abs(d.x-.5)))*step(0.,dot(offset,eye));
              float occlusion=.91-.67*smoothstep(-.32,.72,max(eye.x,eye.z));
              cabin=mix(cabin,occupant.rgb,occupant.a*inside*occlusion);
            }
            if(rear){
              float wire=abs(fract(panelUV.y*10.)-.5);
              cabin*=1.-.20*(1.-smoothstep(0.,.10+fwidth(wire),wire));
            }
            diffuseColor.rgb*=cabin;
          } else if(panelUV.x>=0.) {
            vec4 label=texture2D(fleetAtlas,panelUV);
            if(finish.w>22.5 && finish.w<35.5 && label.a<.38) discard;
            diffuseColor.rgb*=label.rgb;
          }
          totalEmissiveRadiance=diffuseColor.rgb*finish.z;
#ifdef CITY_SNOW
  snowOpen=finish.w>18.5&&finish.w<22.5?0.:.78;
#endif
          if(finish.w>4.2 && finish.w<5.5) {
            float signalStrength=smoothstep(.236,.25,finish.w-floor(finish.w+.45));
            vec3 amber=vec3(1.,.135,.002);
            diffuseColor.rgb=mix(diffuseColor.rgb,amber,signalStrength);
            totalEmissiveRadiance=mix(totalEmissiveRadiance,amber*3.88,signalStrength);
          }`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=finish.x;')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=finish.y;')
    shadeVehicle(shader,'rubber',{
      wet:true,
      selector:`finish.x<.15?${vehicleLayer('glass')}:finish.y>.59?${vehicleLayer('metal')}:
        abs(finish.w-1.)<.5?vec4(0.,3.4,.018,.19):abs(finish.w-4.5)<1.?${vehicleLayer('prism')}:uVehicleGrade`
    })
    // Use the scene's HDR environment and the existing live street probe.
    // A neutral clear film adds a white highlight above dark metallic paint.
    shader.fragmentShader=shader.fragmentShader.replace('#include <lights_physical_fragment>',`
      #include <lights_physical_fragment>
      if(abs(finish.w-1.)<.5){
        material.specularColor+=vec3(.045);
      } else if(finish.x<.15 && finish.y<.1){
        material.specularColor=vec3(.155,.169,.181);
      }
    `)
  }
  material.customProgramCacheKey=()=> 'beograd-fleet-v6'
  return material
}

/** Read packed 0.5 mm coordinates, normals, RGB and panel parameters. */
function readModels(data: Uint8Array) {
  const view = new DataView(data.buffer,data.byteOffset,data.byteLength)
  const linear = Array.from({length:256}, (_,i) => new THREE.Color().setRGB(i/255,0,0,THREE.SRGBColorSpace).r)
  let cursor=0
  return Array.from({length:fleetDimensions.length*3},()=>{
    const count=view.getUint32(cursor,true), indexCount=view.getUint32(cursor+4,true)
    cursor+=8
    const p=new Float32Array(count*3), n=new Int8Array(count*3)
    const c=new Float32Array(count*3), detail=new Float32Array(count*4)
    let header=0
    for(let i=0;i<count;i++,cursor+=18) {
      for(let j=0;j<3;j++){
        p[i*3+j]=view.getInt16(cursor+j*2,true)/2000
        n[i*3+j]=view.getInt8(cursor+6+j)
        c[i*3+j]=linear[view.getUint8(cursor+9+j)]
      }
      detail[i*4]=view.getUint8(cursor+12)
      detail[i*4+1]=view.getInt16(cursor+14,true)/4096
      detail[i*4+2]=view.getInt16(cursor+16,true)/4096
      detail[i*4+3]=view.getUint8(cursor+13)
      if(detail[i*4]===19)header=Math.max(header,p[i*3+1])
    }
    // Non-rotating panes have a spare wheel flag. Store the driver's eye
    // height there once, with negative sign so no axle transform applies.
    for(let i=0;i<count;i++){
      if(detail[i*4]>=19&&detail[i*4]<=22)detail[i*4+3]=.177-header
    }
    const geo=new THREE.BufferGeometry()
    geo.setAttribute('position',new THREE.BufferAttribute(p,3))
    geo.setAttribute('normal',new THREE.BufferAttribute(n,3,true))
    geo.setAttribute('color',new THREE.BufferAttribute(c,3))
    geo.setAttribute('detail',new THREE.BufferAttribute(detail,4))
    geo.setIndex(new THREE.BufferAttribute(new Uint16Array(data.buffer,data.byteOffset+cursor,indexCount),1))
    cursor+=indexCount*2
    return geo
  })
}

function dynamic(geo: THREE.BufferGeometry, mat: THREE.Material) {
  const mesh = new THREE.InstancedMesh(geo,mat,capacity)
  // Slots compact as cars change LOD. Reproject by the agent's persistent ID.
  mesh.userData.motionIds=new Int32Array(capacity)
  mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  mesh.count=0
  mesh.visible=false
  return mesh
}

// Include mirrors, tyres through a full spin and roof furniture.
export function vehicleBounds(dim:typeof fleetDimensions[number]){
  return new THREE.Sphere(new THREE.Vector3(0,dim.height*.5,0),
    .5*Math.hypot(dim.width+.84,dim.height+.32,dim.length+.32))
}

// Each pole, its spring housing and contact shoe share one revolved mesh.
// A service has at most one vehicle per direction in the active traffic.
function trolleyPoles(){
  const profile=[[.14,0],[.14,.028],[.067,.044],[.067,.17],[.035,.18],[.032,.963],[.064,.97],[.064,1]]
  const geometry=new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),6)
  const mesh=new THREE.InstancedMesh(geometry,new THREE.MeshStandardMaterial({color:0x41474f,roughness:.65}),busRoutes.filter(r=>r.trolley).length*2)
  mesh.name='Trolleybus poles'
  mesh.visible=false
  return mesh
}
export class Fleet {
  readonly root = new THREE.Group()
  private readonly lights = { value:0 }
  private readonly labels = vehicleAtlas()
  private readonly material = vehicleMaterial(this.lights,this.labels)
  private readonly shadow = roadShadow(capacity)
  private readonly contact = dynamic(this.shadow.geometry,this.shadow.material)
  private readonly batches: InstanceBounds[]
  private readonly temp = new THREE.Object3D()
  private readonly tint = new THREE.Color()
  private readonly rolls = new WeakMap<FleetCar,number>()
  private readonly poles=trolleyPoles()
  private readonly pivot=new THREE.Vector3()
  private readonly axis=new THREE.Vector3()
  private readonly up=new THREE.Vector3(0,1,0)
  private readonly rod=new THREE.Object3D()

  constructor(models:THREE.BufferGeometry[]) {
    this.root.name='Traffic'
    this.batches = models.map((geo,i)=>{
      const mesh=dynamic(geo,this.material)
      mesh.userData.motionLocal=true
      mesh.name='Traffic '+Math.floor(i/3)+' / '+i%3
      mesh.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(capacity*3),3)
      mesh.instanceColor.setUsage(THREE.DynamicDrawUsage)
      geo.setAttribute('perVehicle',new THREE.InstancedBufferAttribute(new Float32Array(capacity*4),4)
        .setUsage(THREE.DynamicDrawUsage))
      geo.setAttribute('priorRoll',new THREE.InstancedBufferAttribute(new Float32Array(capacity*2),2)
        .setUsage(THREE.DynamicDrawUsage))
      mesh.castShadow=mesh.receiveShadow=i%3<2
      return new InstanceBounds(mesh,vehicleBounds(fleetDimensions[Math.floor(i/3)]))
    })
    this.contact.name='Traffic contact'
    this.root.add(...this.batches.map(g=>g.mesh),this.contact,this.poles)
  }

  /** Optional observer selects LOD by distance. Without it, pass nearest cars first. */
  update(cars: FleetCar[], night:boolean, observer?: {x:number,z:number}) {
    this.lights.value=night?1:0
    this.contact.count=0
    this.poles.count=0
    for(const {mesh} of this.batches)mesh.count=0
    const temp=this.temp
    for(let i=0;i<cars.length;i++){
      const car=cars[i], dim=fleetDimensions[car.type]
      if(!dim)continue
      const d=observer?(car.x-observer.x)**2+(car.z-observer.z)**2 : i*100
      // Rows of cars standing in the blok car parks pass on coarser models.
      const scale=(car.id<-1.99e9?.18:car.type===4?2.4:1)*(lowGraphics.on?.16:1)
      const level=d<484*scale?0:d<4356*scale?1:2
      // All three bodies share the type 4 collision envelope and wheelbase.
      const model=car.contacts?18:car.type===4?busModels[Math.abs(car.id)%busModels.length]:car.type
      const mesh=this.batches[model*3+level].mesh
      if(mesh.count>=capacity) continue
      temp.position.set(car.x,car.y,car.z)
      temp.rotation.set(car.pitch,-car.heading,car.roll,'YXZ')
      temp.scale.setScalar(1)
      temp.updateMatrix()
      if(car.contacts&&d<160**2){
        for(const [j,shoe] of car.contacts.entries()){
          this.pivot.set(j?.31:-.31,3.20,0).applyMatrix4(temp.matrix)
          this.axis.fromArray(shoe).sub(this.pivot)
          const length=this.axis.length()
          if(length>9||length<.5||this.poles.count>=this.poles.instanceMatrix.count)continue
          this.rod.position.copy(this.pivot)
          this.rod.quaternion.setFromUnitVectors(this.up,this.axis.normalize())
          this.rod.scale.set(1,length,1)
          this.rod.updateMatrix()
          this.poles.setMatrixAt(this.poles.count++,this.rod.matrix)
        }
      }
      const slot=mesh.count++
      mesh.setMatrixAt(slot,temp.matrix)
      mesh.userData.motionIds[slot]=car.id
      mesh.setColorAt(slot,this.tint.set(car.type===3?'#f3f2ee':car.color))
      const vehicle=mesh.geometry.getAttribute('perVehicle')
      // Reuse spare plate bits rather than another attribute or draw call.
      const plate=(Math.imul(car.id,211)+73)&127
      vehicle.setXYZW(slot,Math.cos(car.spin),Math.sin(car.spin),car.parked?-1:(car.braking?1:0)+(car.warning?2:0),
        plate+128*(car.blinking?(car.indicator??0):0)+512*(car.busBoard??0))
      const last=this.rolls.get(car)??car.spin
      mesh.geometry.getAttribute('priorRoll').setXY(slot,Math.cos(last),Math.sin(last))
      this.rolls.set(car,car.spin)
      if(this.contact.count<capacity){
        const twoWheels=dim.width<1
        // The shadow map darkens the road under one that lies on its side.
        if(car.fall)continue
        this.shadow.tile.setX(this.contact.count,twoWheels?(dim.radius>.3?1:2):0)
        // A leaning bike keeps both tyre patches on the road plane.
        if(twoWheels)temp.rotation.set(car.pitch,-car.heading,0,'YXZ')
        temp.scale.set(dim.width*1.5,1,dim.length*1.23)
        temp.position.y+=.032
        temp.updateMatrix()
        this.contact.userData.motionIds[this.contact.count]=car.id
        this.contact.setMatrixAt(this.contact.count++,temp.matrix)
      }
    }
    this.poles.visible=this.poles.count>0
    if(this.poles.visible){
      this.poles.computeBoundingSphere()
      uploadInstances(this.poles.instanceMatrix,this.poles.count)
    }
    for(const batch of this.batches){
      batch.update()
      const {mesh}=batch
      mesh.visible=mesh.count>0
      // The dark patch under each car has to do.
      mesh.castShadow=!lowGraphics.on
      if(!mesh.visible)continue
      uploadInstances(mesh.instanceMatrix,mesh.count)
      uploadInstances(mesh.instanceColor!,mesh.count)
      uploadInstances(mesh.geometry.getAttribute('perVehicle') as THREE.InstancedBufferAttribute,mesh.count)
      uploadInstances(mesh.geometry.getAttribute('priorRoll') as THREE.InstancedBufferAttribute,mesh.count)
    }
    this.contact.visible=this.contact.count>0
    if(this.contact.visible){
      uploadInstances(this.contact.instanceMatrix,this.contact.count)
      uploadInstances(this.shadow.tile,this.contact.count)
    }
  }

  dispose(){
    this.poles.geometry.dispose()
    this.poles.material.dispose()
    this.poles.dispose()
    for(const {mesh} of this.batches){
      mesh.geometry.dispose()
      mesh.dispose()
    }
    this.contact.dispose()
    this.shadow.geometry.dispose()
    this.shadow.material.map!.dispose()
    this.shadow.material.dispose()
    this.material.dispose()
    this.labels.dispose()
  }
}

export async function loadFleet(): Promise<Fleet> {
  // binaryAsset adds .gz on Patch. The development file is gzipped too.
  const path=import.meta.env.BASE_URL+'fleet/vehicles.bin'
  const [body]=await Promise.all([
    binaryAsset(import.meta.env.MODE==='patch'?path:path+'.gz'),loadVehicleSurfaces()
  ])
  return new Fleet(readModels(decodeFleet(new Uint8Array(body))))
}
