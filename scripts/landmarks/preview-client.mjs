import * as THREE from 'three'
import { landmarks } from '../../src/landmarks.ts'
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
document.body.appendChild(renderer.domElement)
renderer.setSize(window.innerWidth,window.innerHeight)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=THREE.PCFSoftShadowMap
const camera=new THREE.PerspectiveCamera(47,window.innerWidth/window.innerHeight,.25,2000)
const scene=new THREE.Scene()
scene.background=new THREE.Color(0x91c4e5)
const sky=new THREE.HemisphereLight(0xe0efff,0xffe6ce,1.61)
const light=new THREE.DirectionalLight(0xffebce,2.3)
light.position.set(-110,145,138)
light.castShadow=true
light.shadow.mapSize.set(2048,2048)
Object.assign(light.shadow.camera,{left:-125,right:125,top:125,bottom:-125,far:480})
light.shadow.bias=-.00009
light.shadow.normalBias=.055
scene.add(light,sky)
const ground=new THREE.Mesh(new THREE.PlaneGeometry(1600,1600),new THREE.MeshLambertMaterial({color:0xb1a9a1}))
ground.rotation.x=-Math.PI/2
ground.receiveShadow=true
scene.add(ground)
let obj,index
window.show=async(spec)=>{
  const key=spec.split(',')[0]
  const [x=0,y=15,z=100,X=0,Y=20,Z=0,fov=47,angle=0,lamp=-110,sun=138]=spec.split(',').slice(1).map(Number)
  if(index!==key){
    if(obj)scene.remove(obj)
    obj=await (landmarks.find(site=>site.id===key) || landmarks[key]).build()
    scene.add(obj)
    index=key
  }
  camera.fov=fov
  camera.updateProjectionMatrix()
  obj.rotation.y=angle*Math.PI/180
  light.position.set(lamp,145,sun)
  camera.position.set(x,y,z)
  camera.lookAt(X,Y,Z)
  renderer.render(scene,camera)
  console.log('Triangles',renderer.info.render.triangles)
  return obj.name
}
