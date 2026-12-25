import anchors from './anchors.json'

type XYZ=readonly [number,number,number]
/** One wiper and the pane it follows. */
export interface Sweep{
  rear:boolean
  /** Up the glass, and out of it. */
  along:XYZ;normal:XYZ
  /** Height of the pane over its own plane, as a polynomial in the distance from the centre line and up the glass. */
  fit:readonly number[]
  /** Swept band, measured from the pivot, and the angle of a stroke. */
  reach:readonly [number,number];turn:number;pivot:XYZ
}
/**
 * The measurements of a car that the game fits lamps, shadows, wipers and
 * Žika's parts to. They are in cabin metres: the driver's seat, wheel and
 * pedals are in the same place in every car, and the body is around them.
 * scripts/cars writes them next to each model.
 */
export interface Shape{
  id:string
  /** Height of the cabin floor over the Yugo's, and the middle of the axles behind the Yugo's. */
  lift:number;shift:number
  wheelbase:number;track:number;radius:number;rim:number;tyreWidth:number
  nose:number;stern:number;half:number
  hinge:XYZ
  /** Half the width of the cabin at the door card. */
  wide:number
  belt:number;bonnet:number;roof:number
  sign:XYZ;plate:XYZ
  mirror:{x:number;y:number;z:number;yaw:number;out:number;w:number;h:number}
  head:{x:number;y:number;z:number}
  lamp:{x:number;y:number;z:number}
  exhaust:XYZ|null
  mask:XYZ
  /** Distance of the bumpers at a few widths. */
  front:readonly (readonly [number,number])[];back:readonly (readonly [number,number])[]
  /** Rearmost surface by height, at 0, .15, .3, .45 and .6 m from the middle. */
  tail:readonly (readonly [number,readonly number[]])[]
  /** Centre line of the glasshouse from the bonnet to the tail, and its edge. */
  crown:readonly XYZ[];rails:readonly XYZ[]
  screenTop:XYZ;backTop:XYZ;backBase:XYZ
  /** A separate boot, and not a tailgate. */
  boot:boolean
  wipers:readonly Sweep[]
  /** Instruments: the panel, two dials (x, y, radius) in it and the display between them. The Yugo has its own. */
  cluster?:{look:string;at:readonly number[];size:readonly number[];dials:readonly (readonly number[])[];middle:readonly number[];needle:string}
  /** Displays elsewhere on the dash. */
  screens?:readonly {kind:string;at:readonly number[];size:readonly number[];tilt:number;yaw:number}[]
  /** Colour of the light along the dash and the doors. */
  ambient?:string|null
}

/** The Zastava, whose own fittings are written into the game. */
export const yugo:Shape={
  id:'yugo',lift:0,shift:0,wheelbase:2.15,track:1.32,radius:.275,rim:.1675,tyreWidth:.145,
  nose:-1.785,stern:1.73,half:.77,hinge:[.73,.605,-.648],wide:.70,belt:.884,bonnet:.86,roof:1.375,
  sign:[0,1.51,.262],plate:[0,.601,1.66],
  mirror:{x:.865,y:.945,z:-.494,yaw:.28,out:.042,w:.065,h:.038},
  head:{x:.575,y:.58,z:-1.76},lamp:{x:.602,y:.6,z:1.663},exhaust:[-.322,.184,1.688],mask:[.246,.609,1.6546],
  front:[[0,-1.785],[.3,-1.785],[.6,-1.779],[.75,-1.735]],back:[[0,1.73],[.6,1.728],[.75,1.717]],
  tail:[],crown:[],rails:[],screenTop:[0,1.33,-.27],backTop:[0,1.34,1.2],backBase:[0,.9,1.6],boot:false,wipers:[]
}
const table=anchors as unknown as Record<string,Shape>
export type CarId='yugo'|'octavia'|'cactus'|'p408'|'rav4'|'giulia'|'a6'|'eclass'
export const shapeOf=(id:string):Shape=>table[id]??yugo

/**
 * How much bigger the taxi is than the Yugo that traffic, trams, passengers
 * and falling signposts were first measured against. All zero for the Yugo.
 */
export const cab={
  longer:0,wider:0,taller:0,
  /** Further to the bumpers from the middle of the axles. */
  ahead:0,behind:0,
  /** The same bumpers seen from the cabin, and the axles' middle there. */
  nose:0,tail:0,shift:0,lift:0,
  halfBase:1.075,halfTrack:.66,
  /** The passenger's door, outwards and forwards of the Yugo's. */
  door:0,hinge:0,
  /** Its handle, along the door and up, from where the Yugo's is. */
  grip:0,raise:0,
  /** The engine against the Yugo's: how deep it runs, and how much of it is heard. */
  pitch:1,loud:1
}
const engines:Record<string,readonly [number,number]>={
  eclass:[.76,.55],a6:[.78,.6],rav4:[.88,.6],giulia:[.82,1.05],p408:[.95,.7],octavia:[.9,.95],cactus:[1.06,.8]
}
/** Door handles of the bought cars: metres behind the front axle, and above the road. */
const handles:Record<string,readonly [number,number]>={
  eclass:[1.52,.80],a6:[1.52,.775],rav4:[1.40,.93],giulia:[1.50,.765],p408:[1.42,.815],octavia:[1.36,.775],cactus:[1.38,.86]
}
export function measure(s:Shape){
  cab.shift=s.shift;cab.lift=s.lift
  cab.nose=s.nose-yugo.nose;cab.tail=s.stern-yugo.stern
  cab.ahead=-(cab.nose-s.shift);cab.behind=cab.tail-s.shift
  // The others see a box about the axles, as long as the longer end asks for.
  cab.longer=s===yugo?0:2*Math.max(s.shift-s.nose,s.stern-s.shift)-3.5
  cab.wider=2*(s.half-yugo.half)
  cab.taller=s.roof+s.lift-yugo.roof
  cab.halfBase=s.wheelbase/2;cab.halfTrack=s.track/2
  cab.door=s.hinge[0]-yugo.hinge[0];cab.hinge=s.hinge[2]-yugo.hinge[2]
  ;[cab.pitch,cab.loud]=engines[s.id]??[1,1]
  const handle=handles[s.id]
  cab.grip=handle?s.shift-s.wheelbase/2+handle[0]-s.hinge[2]-.963:0
  cab.raise=handle?handle[1]-s.lift-.808:0
}

const lerp=(a:number,b:number,t:number)=>a+(b-a)*Math.min(1,Math.max(0,t))
/** Value at x in a table of [x, value] rows. */
export function read(rows:readonly (readonly [number,number])[],x:number){
  let i=1
  while(i<rows.length-1&&x>rows[i][0])i++
  const [a,p]=rows[i-1],[b,q]=rows[i]
  return lerp(p,q,(x-a)/(b-a))
}
/** Height of the roof or the glass, off the centre line. */
export function top(s:Shape,x:number,z:number){
  const at=(line:readonly XYZ[],k:0|1)=>read(line.map(p=>[p[2],p[k]] as const),z)
  const edge=at(s.rails,0),fall=at(s.crown,1)-at(s.rails,1)
  return at(s.crown,1)-fall*Math.min(1.4,Math.abs(x)/edge)**2
}
const widths=[0,.15,.3,.45,.6]
/** Rearmost point of body, lid or rear window. */
export function rear(s:Shape,x:number,y:number){
  const row=(k:number)=>read(widths.map((w,i)=>[w,s.tail[k][1][i]] as const),Math.abs(x))
  let i=1
  while(i<s.tail.length-1&&y>s.tail[i][0])i++
  return lerp(row(i-1),row(i),(y-s.tail[i-1][0])/(s.tail[i][0]-s.tail[i-1][0]))
}
/** Where a spoiler stands: the end of the roof on a tailgate, the edge of the lid on a boot. */
export function perch(s:Shape){
  const lid=s.boot||s.stern-s.backBase[2]>.2
  if(!lid){
    const z=s.backTop[2]-.03
    return {lid,z,y:top(s,0,z)}
  }
  // The top edge of the lid, just before it drops to the lamps.
  const edge=s.tail.filter(r=>r[0]<s.backBase[1]-.004).at(-1)!
  return {lid,z:edge[1][0]-.03,y:lerp(edge[0],s.backBase[1],.03/(edge[1][0]-s.backBase[2]))}
}
/** The body as the physics meets it, from the middle of the axles at road level. */
export function chassisOf(s:Shape){
  return {
    halfBase:s.wheelbase/2,halfTrack:s.track/2,front:s.nose-s.shift+.022,back:s.stern-s.shift-.02,half:s.half,
    belt:s.belt+s.lift-.06,roof:s.roof+s.lift,roofFront:s.screenTop[2]-s.shift,roofBack:s.backTop[2]-s.shift-.12
  }
}
