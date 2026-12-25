import * as T from 'three'
import {random} from '../geo'
import {shadeVehicle,vehicleLayer} from '../driver/surface'
import type {Schedule} from './network'
import {fit} from '../device'

function atlas(services:Schedule[]){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=2048
  const ctx=canvas.getContext('2d')!
  const rect=(x:number,y:number,w:number,h:number,col:string)=>{ctx.fillStyle=col;ctx.fillRect(x,y,w,h)}
  const text=(x:number,y:number,w:number,size:number,color:string,s:string)=>{
    ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+size+'px Arial'
    ctx.fillText(s,x,y,w)
  }
  const rounded=(x:number,y:number,w:number,h:number,r:number,color:string)=>{
    ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()
  }
  const rng=random(87070)
  // Route and fleet identifiers stay attached to a runner around both turns.
  for(let i=0;i<12;i++){
    const v=services[i],y=i*64
    const dest=v?.destination.replace(/\s*[/(].*/,'').toLocaleUpperCase('sr')||'ГСП'
    rect(0,y,886,64,'#100f0c')
    text(49,y+35,79,58,'#ffb940',v?.ref||'')
    rect(101,y+9,3,46,'#88582d')
    text(417,y+35,610,51,'#ffb940',dest)
    text(823,y+35,97,61,'#ffb940',v?.ref||'')
    for(let x=0;x<886;x+=4)rect(x,y,1,64,'#0004')
    for(let q=0;q<64;q+=4)rect(0,y+q,886,1,'#0005')
    text(961,y+33,123,59,'#fffbdb',String(301+(i*47)%137))
    text(1104,y+33,125,53,'#fffbdb',String(1501+(i*17)%30))
  }
  // GSP's connected Cyrillic monogram, reconstructed as paths for the badge.
  ctx.save()
  ctx.translate(1460,82);ctx.scale(2.62,2.20)
  ctx.strokeStyle='#fff';ctx.lineWidth=3.3
  for(const r of [28,33]){
    ctx.beginPath();ctx.arc(0,0,r,.19,Math.PI*2-.09,false);ctx.stroke()
  }
  for(const s of [-1,1]){
    ctx.save();ctx.scale(s,1)
    for(const j of [-1,1]){
      rect(25,j*22-1.7,53,3.4,'white')
      rect(32,j*16.5-1.6,46,3.2,'white')
    }
    rect(64,-16,3.4,32,'white');rect(70,-16,3.4,32,'white')
    if(s>0){rect(38,-16,3.3,32,'white');rect(44,-16,3.3,32,'white')}
    else rect(36,-16,3.3,13,'white')
    ctx.restore()
  }
  ctx.restore()
  text(1460,248,378,131,'white','CAF')
  rect(1760,0,172,172,'#135aa5')
  text(1846,93,137,120,'white','♿')

  // Depth-writing passenger compartments with guide rails, cords, frosted
  // ceiling lamps, riders and seats behind tinted windows.
  for(let i=0;i<6;i++){
    ctx.save();ctx.translate(i*338,778)
    const wash=ctx.createLinearGradient(0,0,0,262)
    wash.addColorStop(0,'#323739');wash.addColorStop(.32,'#a29f89')
    wash.addColorStop(.36,'#6a7a81');wash.addColorStop(.78,'#25393f');wash.addColorStop(1,'#101f26')
    ctx.fillStyle=wash;ctx.fillRect(0,0,338,262)
    rect(0,15,338,6,'#bebfb1');rect(0,22,338,12,'#686a67')
    for(const j of [17,166,311])rect(j,76,7,159,'#3d4345')
    rect(0,81,338,8,'#394045')
    rect(0,41,338,6,'#4f5050')
    for(const j of [94,228]){
      rect(j,45,3,26,'#46342c');rounded(j-11,67,25,19,9,'#ccb780');rounded(j-6,72,15,10,5,'#5a605c')
    }
    for(const j of [49,180,283]){
      if(rng()>.53){
        const tall=rng()>.76
        const y=tall?93:150+14*rng(),width=tall?29:24
        const color=['#463f42','#1b2c3b','#8c6952','#4a5a53','#50504e'][Math.floor(rng()*5)]
        rounded(j-width,y-width,2*width,width*2.55,21,'#7c5749')
        rounded(j-width-3,y-width-8,2*width+3,width*1.37,13,'#332822')
        rounded(j-52,y+25,100,150,26,color)
        rounded(j-37,y+50,70,130,15,'#1c25294f')
      }
      rounded(j-40,198,90,89,16,'#632c27')
      rounded(j-30,208,68,7,4,'#946151')
    }
    rect(134,24,6,240,'#c7a764');rect(136,24,1,240,'#f7df83')
    ctx.restore()
  }
  for(const j of [0,1,2,3]){
    const t=j<2,x=192*j
    rect(x,1068,192,844,t?'#e8dec7':'#15191b')
    for(const [y,h] of t?[[1083,254],[1364,392]]:[[1086,730]]){
      rounded(x+11,y,170,h,16,'#0b0d0e');rounded(x+18,y+9,156,h-18,12,'#33414b')
      rect(x+45,y+11,6,h-22,'#283339')
      rect(x+119,y+20,5,h-31,'#9b854d')
      rect(x+19,y+45,154,8,'#43515c')
      if(t)rect(x+91,y+3,8,h-5,'#191b1c')
      else{
        rect(x+21,y+373,152,7,'#95875c')
        rect(x+17,y+408,156,39,'#75848b')
        rect(x+17,y+623,156,18,'#2b343a')
        rect(x+17,y+649,156,7,'#293539')
      }
    }
    if(t)rect(x+6,1807,179,91,'#cebfa9')
    rect(x+3,1068,5,844,'#282624');rect(x+183,1068,6,844,'#191b1c')
    rect(x+14,1896,160,8,'#232627')
  }
  // Entrance steps behind the leaves.
  rect(778,1068,402,844,'#292523')
  rect(806,1110,340,464,'#544d45');rect(810,1125,333,298,'#354552')
  rect(811,1253,331,6,'#161b1f');rect(932,1125,8,328,'#1b2931')
  for(const j of [801,981,1148])rect(j,1103,9,551,'#e6ab45')
  for(let i=0;i<4;i++){rect(792,1631+i*68,373,24,'#504843');rect(792,1638+i*68,373,5,'#c2ab68')}
  // Windscreen and cab. Visor, operator and the partition behind the seat.
  const glass=ctx.createLinearGradient(0,1072,0,1912)
  glass.addColorStop(0,'#405267');glass.addColorStop(.4,'#52616d');glass.addColorStop(1,'#172530')
  ctx.fillStyle=glass;ctx.fillRect(1200,1068,804,844)
  rect(1324,1150,452,718,'#202e39');rect(1348,1162,406,586,'#394a55')
  rect(1579,1162,11,592,'#27323a');rect(1264,1100,664,30,'#293746')
  rect(1684,1212,13,558,'#c58d43');rect(1697,1212,6,558,'#655b3e')
  const oval=(x:number,y:number,w:number,h:number,paint:string|CanvasGradient)=>{
    ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2)
    ctx.fillStyle=paint;ctx.fill()
  }
  const poly=(points:number[],paint:string)=>{
    ctx.beginPath();ctx.moveTo(points[0],points[1])
    for(let i=2;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1])
    ctx.closePath();ctx.fillStyle=paint;ctx.fill()
  }
  rounded(1359,1394,194,348,40,'#17232c')
  rounded(1394,1339,132,135,21,'#192730')
  const jacket=ctx.createLinearGradient(1343,1472,1524,1599)
  jacket.addColorStop(0,'#546379');jacket.addColorStop(1,'#243342')
  oval(1456,1599,143,164,jacket)
  poly([1422,1417,1481,1418,1490,1456,1457,1480,1415,1453],'#6b4e40')
  poly([1411,1436,1457,1479,1437,1509,1394,1468],'#65778c')
  poly([1487,1439,1456,1479,1485,1504,1504,1463],'#536380')
  poly([1458,1479,1472,1491,1477,1612,1463,1608,1451,1489],'#223146')
  const face=ctx.createRadialGradient(1478,1384,12,1457,1384,85)
  face.addColorStop(0,'#a17e63');face.addColorStop(.55,'#785948');face.addColorStop(1,'#3b342f')
  oval(1459,1382,51,69,face)
  oval(1409,1385,7,13,'#624d42');oval(1507,1385,7,13,'#715649')
  poly([1409,1384,1403,1344,1412,1321,1441,1305,1462,1305,1496,1316,1510,1336,
    1508,1384,1492,1343,1447,1339,1426,1345],'#2d2c2d')
  for(const i of [1436,1482]){
    oval(i,1377,16,4,'#423733');oval(i+1,1384,9,3,'#372f2e')
    oval(i+1,1384,2,1,'#b6ac99')
  }
  poly([1455,1383,1452,1406,1468,1404,1463,1401],'#554034')
  oval(1461,1420,14,2.4,'#4c3d39')
  rect(1200,1682,804,237,'#16222c')
  rounded(1313,1596,301,147,31,'#1a252e');rect(1710,1480,122,155,'#23333d')
  rect(1716,1485,109,146,'#273844')
  poly([1200,1092,1434,1092,1690,1834,1494,1834],'#a8c3de0c')
  poly([1458,1092,1524,1092,1792,1834,1722,1834],'#a8c3de0a')
  rect(1200,1078,804,51,'#202b38')
  const map=fit(new T.CanvasTexture(canvas),1024)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return map
}
export function finish(services:Schedule[],night:{value:number}){
  const skin=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide})
  const map=atlas(services)
  skin.customProgramCacheKey=()=> 'gsp-carriage-pbr'
  skin.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{n:night,badge:{value:map}})
    const common=`varying vec2 panel;
      varying vec4 option;
      varying float panelType;
    `
    s.vertexShader=common+'attribute float kind,priorDoors; attribute vec4 labels;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 motionLocal=transformed;
      panel=uv; panelType=kind; option=labels;
      if(kind>9.5&&kind<13.5){
        float open=labels.y;
        float push=kind<11.5?(kind<10.5?-uv.x:(1.-uv.x))*.714:(kind<12.5?-.66:.66);
        transformed.x+=.069*min(1.,open*4.);
        transformed.z+=push*open;
        motionLocal.x+=.069*min(1.,priorDoors*4.);
        motionLocal.z+=push*priorDoors;
      }
    `)
    s.fragmentShader=common+`
      uniform sampler2D badge;
      uniform float n;
      vec3 imageRect(float x,float y,float w,float h){
        vec2 q=(vec2(x,y)+vec2(panel.x,1.-panel.y)*vec2(w,h))/2048.;
        return texture2D(badge,vec2(q.x,1.-q.y)).rgb;
      }
    `+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float k=floor(panelType+.1);
      float row=option.x*64.,num=option.w*64.;
      vec3 emit=vec3(0.);
      float glass=0.;
      if(k==1.){
        diffuseColor.rgb=imageRect(1204.,1074.,796.,830.);
        glass=.88;
        emit=diffuseColor.rgb*n*.27*vec3(1.,.79,.49);
      }else if(k==2.){
        float seed=mod(floor(panel.x),6.);
        vec2 coord=vec2((seed*338.+3.+fract(panel.x)*332.)/2048.,1.-(780.+(1.-panel.y)*256.)/2048.);
        diffuseColor.rgb=texture2D(badge,coord).rgb;
        glass=1.;
        emit=diffuseColor.rgb*n*.62*vec3(1.,.893,.61);
      }else if(k==3.){
        emit=vec3(1.,.86,.693)*(.37+3.*n);
      }else if(k==4.){
        emit=vec3(1.,.026,.01)*(.13+n*.825+option.z*1.43);
      }else if(k==5.||k==9.){
        diffuseColor.rgb=k==5.?imageRect(3.,row+2.,733.,60.):imageRect(768.,row+2.,111.,60.);
        emit=diffuseColor.rgb*(.77+.91*n);
      }else if(k==6.||k==7.||k==16.||k==17.){
        vec3 ink=k==6.?imageRect(1244.,4.,432.,156.):k==7.?imageRect(896.,num+2.,127.,60.):
          k==17.?imageRect(1041.,num+2.,130.,60.):imageRect(1263.,188.,396.,116.);
        if(ink.r<.13)discard;
        diffuseColor.rgb=ink;emit=ink*.057;
      }else if(k==8.){
        diffuseColor.rgb=imageRect(1763.,3.,166.,166.);
      }else if(k>=10.&&k<=13.){
        diffuseColor.rgb=imageRect((k-10.)*192.+1.,1072.,190.,834.);
        glass=k>11.5?.88:.42;
        if(k>11.5||diffuseColor.r<.135)emit=diffuseColor.rgb*.6*n*vec3(1.,.85,.51);
      }else if(k==14.){
        diffuseColor.rgb=imageRect(781.,1070.,389.,838.);
        emit=diffuseColor.rgb*(.82+n*.4);
      }else if(k==15.){
        diffuseColor.rgb*=.34+.52*step(.38,fract(panel.y*13.));
      }
      totalEmissiveRadiance+=emit;
      float cover=k==3.||k==4.?1.:0.;
      float rubber=k==15.||k==0.&&max(diffuseColor.g,diffuseColor.r)<.037?1.:0.;
      float hardware=k==0.&&abs(diffuseColor.r-diffuseColor.g)<.035&&rubber<.5?1.:0.;
    `).replace('#include <roughnessmap_fragment>',`
      float roughnessFactor=mix(.358,.748,rubber);
      roughnessFactor=mix(roughnessFactor,.203,cover);
      roughnessFactor=mix(roughnessFactor,.129,glass);
    `).replace('#include <metalnessmap_fragment>',`
      float metalnessFactor=mix(.068,.707,hardware)*(1.-rubber)*(1.-glass);
    `)
    shadeVehicle(s,'lacquer',{
      wet:true,
      selector:`glass>.4?${vehicleLayer('glass')}:rubber>.5?${vehicleLayer('rubber')}:
        hardware>.5?${vehicleLayer('metal')}:cover>.5?${vehicleLayer('prism')}:uVehicleGrade`
    })
  }
  return skin
}
