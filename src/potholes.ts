import {widened} from './kerbs'
import {Buckets,clamp,laneOffset,onSeg,random,type Road,type Roads,type XZ} from './geo'
import type {Builder} from './mesh'
import type {Ground} from './physics'
import {CRATER} from './physics/wheels'
import {isMouth} from './spans/portals'

/** A hole worn through the asphalt, an oval lying along the lane. */
export interface Pothole extends XZ {
  y:number
  /** Half length and half width in metres. */
  long:number
  wide:number
  depth:number
  /** Compass bearing of the long axis. */
  angle:number
  /** 0 for a chipped patch up to 1 for a crater. */
  size:number
}
/** Marks the holes in the batch of road paint. */
export const potholeKind=44
// The shader draws a ragged rim, so its panel reaches past the oval. Around a
// crater it also strews broken asphalt.
const margin=(hole:Pothole)=>hole.size<CRATER?1.5:1.95
/** Metres to one unit of vertex colour. */
const colourScale=1.5
/** Half length by size. Nothing lies between the two kinds, so the driver can
 * tell a harmless hole from one worth steering around. The shader reads the
 * size back out of the length. */
export const halfLength=(size:number)=>size<CRATER?.17+.36*size:.72+.8*(size-CRATER)

// Metres of lane to one hole. Side streets wait longest for new asphalt.
/** The new boulevard to the airport, laid by scripts/airport/boulevard.py. */
const fresh=new Set([398706809,1489506034,1505842267,1489506033,1545055104,1489506031,1489506032,1525826333,1547319307,1547319308,1547319309,1548130276,1548130277])
const spacing=(road:Road)=>road.idx>=6?115:80

function shape(rng:()=>number,big:boolean){
  const size=big?CRATER+.4*rng():.08+.36*rng()
  const long=halfLength(size)
  return {size,long,wide:long*(.66+.3*rng()),depth:.026+.058*size}
}

function* along(road:Road,roads:Roads):Generator<Pothole>{
  if(fresh.has(road.id)||road.idx<2||road.idx>=10||road.tunnel||road.bridge||road.bits&16||road.lanes<1||road.width<3.2||road.length<12)return
  const rng=random(road.id%2147483647)
  // Some streets were resurfaced lately and some never were.
  const gap=spacing(road)/road.lanes*(.62+1.1*rng())
  const zebras=road.points.filter(p=>p.signal)
  let i=0
  for(let d=gap*rng();d<road.length-1.5;d+=gap*(.35+1.3*rng())){
    const rev=!road.one&&road.lanes>1&&rng()<1-road.forward/road.lanes
    const lanes=rev?road.lanes-road.forward:road.forward||road.lanes
    const big=rng()<.24,pair=rng()<.27,side=rng()<.5?-1:1
    const lane=laneOffset(road,rev,Math.floor(rng()*lanes))*(rev?-1:1)
    for(let k=0;k<(pair?2:1);k++){
      const hole=shape(rng,big&&!k),s=d+k*(1.3+rng())
      // Wheels wear the asphalt, so most holes open in the two tracks.
      const off=lane+(k?-side:side)*.66+(rng()-.5)*.5
      while(i<road.segments.length-1&&road.segments[i].along+road.segments[i].length<s)i++
      const seg=road.segments[i],t=(s-seg.along)/seg.length
      if(seg.elevated||t<0||t>1||Math.abs(off)>road.width*.5-hole.wide-.35)continue
      const p=onSeg(seg,t,off)
      if(Math.abs(off)>road.width*.5+Math.min(0,widened(seg,p.x,p.z))-hole.wide-.2)continue
      if(zebras.some(z=>Math.hypot(z.x-p.x,z.z-p.z)<4.6)||!clear(roads,road,p,hole.long))continue
      yield {...p,y:roads.land.at(p.x,p.z),...hole,angle:seg.angle+(rng()-.5)*.7}
    }
  }
}

// Leave out junctions, decks overhead, tram rails and the tunnel mouths.
function clear(roads:Roads,road:Road,p:XZ,r:number){
  if(isMouth(p.x,p.z)||roads.railAt?.(p.x,p.z,1.25+r,roads.land.at(p.x,p.z)))return false
  for(const s of roads.grid.at(p.x,p.z)){
    if(s.road===road&&!s.elevated||s.road.idx<2&&!s.elevated)continue
    const t=clamp((p.x-s.a.x)*s.dx+(p.z-s.a.z)*s.dz,0,s.length)
    if(Math.hypot(p.x-s.a.x-t*s.dx,p.z-s.a.z-t*s.dz)<s.road.width*.5+r)return false
  }
  return true
}

/** The same holes in the same streets on every visit, for the wheels and for the eye. */
export class Potholes{
  readonly all:Pothole[]=[]
  private readonly grid=new Buckets<Pothole>(12)
  constructor(private readonly roads:Roads){
    for(const road of roads.roads)for(const hole of along(road,roads)){
      this.all.push(hole)
      this.grid.insert(hole,hole.x,hole.z,hole.x,hole.z,hole.long)
    }
  }
  within(x:number,z:number,r:number){return this.grid.within(x,z,r)}
  /** Road heights with the holes cut out of them. Only the taxi drives on these. */
  ground:Ground=(x,z,refY)=>{
    const g=this.roads.ground(x,z,refY)
    if(g.surface!=='road')return g
    for(const hole of this.grid.at(x,z)){
      const dip=dipAt(hole,x,z)
      // A bridge can carry another street over this one.
      if(dip&&Math.abs(hole.y-g.y)<.4)return {...g,y:g.y-dip,pothole:hole,dip}
    }
    return g
  }
}

/** Metres below the road at a point, 0 outside the hole. */
export function dipAt(hole:Pothole,x:number,z:number){
  const dx=x-hole.x,dz=z-hole.z,sin=Math.sin(hole.angle),cos=Math.cos(hole.angle)
  const u=(dx*sin-dz*cos)/hole.long,v=(dx*cos+dz*sin)/hole.wide
  const t=Math.min(1,(1-Math.sqrt(u*u+v*v))/.42)
  return t>0?hole.depth*t*t*(3-2*t):0
}

/** One panel over the road. Its colour carries the size and bearing to the shader. */
export function drawPothole(b:Builder,hole:Pothole,roads:Roads){
  const sin=Math.sin(hole.angle),cos=Math.cos(hole.angle),first=b.size
  const colour=[hole.long/colourScale,hole.wide/colourScale,(hole.angle/(2*Math.PI)%1+1)%1].map(n=>Math.round(n*255))
  // A crater spans more than one cell of the terrain. Follow its grades.
  const cells=hole.size<CRATER?1:4,reach=margin(hole)
  for(let i=0;i<=cells;i++)for(let j=0;j<=cells;j++){
    const u=(2*i/cells-1)*hole.long*reach,v=(2*j/cells-1)*hole.wide*reach
    const x=hole.x+u*sin+v*cos,z=hole.z-u*cos+v*sin
    b.pos.push(x,roads.land.at(x,z)+.036,z)
    b.norm.push(0,127,0);b.uv.push(u,v);b.col.push(...colour);b.tag.push(potholeKind)
    if(!i||!j)continue
    const c=first+i*(cells+1)+j,a=c-cells-2
    b.indices.push(a,a+cells+1,c,a,c,a+1)
  }
}

/** Fragment of the road paint material. Looks down into the hole along the
 * view ray, so the near wall hides the bottom until the taxi is close. */
export const potholeShader=`
  float bearing=vColor.b*6.2831853;
  vec2 radii=vColor.rg*${colourScale.toFixed(1)},ahead=vec2(sin(bearing),-cos(bearing)),across=vec2(cos(bearing),sin(bearing));
  float crater=step(.55,radii.x);
  float depth=.026+.058*clamp(mix((radii.x-.17)/.36,.6+(radii.x-.72)/.8,crater),0.,1.);
  // Slabs break away unevenly. Lobes give every hole its own outline and the
  // road's own scan, slightly blurred, chips the edge.
  float turn=atan(tex.y/radii.y,tex.x/radii.x),seed=bearing*7.+radii.x*41.;
  float ragged=smoothstep(.12,.32,texture2D(cracked,surfaceUV*.47,1.6).r);
  float edge=1.-length(tex/radii)+.12*sin(2.*turn+seed)+.1*sin(3.*turn+seed*2.3)+.065*sin(7.*turn+seed*4.1)+.24*(ragged-.5);
  // Tyres drag lumps of pale asphalt out of a crater and strew them around it,
  // thinner with distance. That ring is what shows from far down the street.
  // Single lumps blur away with distance, so close the gaps between them.
  float far=smoothstep(6.,16.,length(worldP-cameraPosition));
  vec2 panel=abs(tex)/(radii*1.95);
  float lumps=clamp(.55+.3*far+4.*(texture2D(cracked,surfaceUV*.83+seed).r-.255)+6.*(texture2D(cracked,surfaceUV*2.1+seed).r-.255),0.,1.);
  float spill=crater*smoothstep(-.78,-.12,edge)*(1.-smoothstep(.8,1.,max(panel.x,panel.y)));
  if(edge<-.13&&lumps<1.-spill)discard;
  vec3 ray=worldP-cameraPosition;
  vec2 lean=vec2(dot(ray.xz,ahead),dot(ray.xz,across))/max(-ray.y,.09*length(ray));
  // Step down the ray until it meets the bowl.
  float down=0.,floorAt=0.,rim=edge;
  for(int i=1;i<=7;i++){
    floorAt=depth*smoothstep(0.,.3,rim);
    if(down>=floorAt)break;
    down+=depth/7.;
    rim=edge+length(tex/radii)-length((tex+lean*down)/radii);
  }
  float fall=smoothstep(0.,.3,rim);
  vec2 hit=tex+lean*min(down,floorAt);
  vec2 spot=surfaceUV+ahead*(hit.x-tex.x)+across*(hit.y-tex.y);
  // Walls lean inward. Their slope is that of the bowl at the point seen.
  vec2 outward=hit/(radii*radii*max(.08,length(hit/radii)));
  float wall=clamp(rim/.3,0.,1.);
  float steep=depth*6.*wall*(1.-wall)/.3*step(.001,rim);
  vec3 gravel=finishAt(11.,spot*.71);
  vec3 stones=texture2D(cracked,spot*1.3).rgb;
  float pebble=smoothstep(.1,.34,stones.r);
  // Dark enough to pick out from the driver's seat in time to steer round.
  vec3 bottom=mix(vec3(.013,.0115,.01),vec3(.105,.096,.084),pebble*(.45+.55*ragged));
  // Crumbled asphalt around the lip is dry and pale, with a dark crack.
  float crumb=smoothstep(-.13,-.02,edge)*(1.-smoothstep(0.,.06,edge));
  vec3 lip=under*(1.+.3*crumb*(1.-.6*wet))*(1.-.62*smoothstep(-.07,0.,edge));
  vec3 rubble=mix(vec3(.075,.07,.063),vec3(.35,.33,.29)*(1.+.3*far),smoothstep(.12,.6,lumps))*(1.-.35*wet);
  lip=mix(lip,rubble,crater*smoothstep(.01,-.05,edge));
  // The deep ones fall away into black under the near wall.
  bottom*=1.-crater*(.5-.3*smoothstep(.3,1.,fall)+.35*far);
  diffuseColor.rgb=mix(lip,bottom*(1.-(.45+.3*crater)*wall*(1.-wall)*4.),step(0.,edge));
  if(edge>0.){
    slope=clamp(-(ahead*outward.x+across*outward.y)*steep,-.8,.8)+gravel.xy*1.5;
    roughnessFactor=.95;
    film=0.;
    // Rain stands in the bottom and turns it into a dark mirror.
    float pool=smoothstep(.55,.8,fall)*smoothstep(.12,.5,wet);
    diffuseColor.rgb*=1.-.55*pool-.2*wet;
    slope*=1.-.94*pool;
    slope+=pool*.05*finishAt(15.,spot*.9+seconds*vec2(.07,-.13)).xy;
    roughnessFactor=mix(roughnessFactor-.3*wet,.09,pool);
    film=max(wet*.4,pool);
  }
`
