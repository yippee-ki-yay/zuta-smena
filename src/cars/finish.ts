import * as T from 'three'
import type {Shape} from './shape'

// The surfaces of the bought cars. They share the Yugo's paint, chrome,
// rubber and glass (src/driver/coachwork.ts). What differs is where the
// sills, rims, lamps and panes are, and that goes in as uniforms so that all
// seven cars run on the same shader programs.
export const declare=`
  uniform vec4 uBody,uShelter,uBox;
  uniform vec3 uHinge,uTail;
  varying vec2 vPane;
`
export const place='vPane=uv;'
export const hinged=place+'vAutoP+=uHinge;'
export function dimensions(s:Shape){
  return {
    uBody:{value:new T.Vector4(s.half,s.lift,s.rim,s.sign[1]-1.51)},
    uShelter:{value:new T.Vector4(s.crown[0][2]+.1,s.backTop[2],s.roof-.07,s.belt)},
    uBox:{value:new T.Vector4(s.wide-.10,s.roof-.13,s.stern,s.plate[1]+.07)},
    uHinge:{value:new T.Vector3(...s.hinge)},
    uTail:{value:new T.Vector3(s.lamp.x,s.lamp.y,s.lamp.z)}
  }
}
export const wheel=`
  // Rubber outside the bead, alloy or black glass inside it.
  float rim=1.-smoothstep(uBody.z-.004,uBody.z+.004,length(vAutoP.yz));
  float steel=rim*smoothstep(.06,.17,diffuseColor.g);
  metalnessFactor=.02+.80*steel;
  roughnessFactor=clamp(mix(mix(.758,.36,rim),.262,steel)+coatVariation,.12,.95);
  diffuseColor.rgb*=1.-.15*uVehicleRain*(1.-rim);
`
export const wheelSelector=(metal:string)=>`length(vAutoP.yz)<uBody.z?${metal}:uVehicleGrade`
export const paint=`
  float sill=(1.-smoothstep(.225,.56,vAutoP.y+uBody.y))*smoothstep(uBody.x-.28,uBody.x-.07,abs(vAutoP.x));
  float grime=sill*(.05+.11*coat.y)*(1.-.69*uVehicleRain);
  roughnessFactor+=grime;
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.081,.057),grime);
  coatVariation=coatVariation*.6+grime*.61;
`
/** Dry inside the seals of the closed doors, under the roof. */
export const exposure=`1.-(1.-smoothstep(0.,.02,abs(vAutoP.x)-mix(uBody.x-.075,.62,smoothstep(-.06,.02,vAutoP.y-uShelter.w))))*
  step(uShelter.x,vAutoP.z)*step(vAutoP.z,uShelter.y)*step(.505,vAutoP.y)*step(vAutoP.y,uShelter.z)`
export const glass=`
  // Each pane carries its number and its own coordinates: 0 the windscreen,
  // 1 the rear window, 2 and 4 the doors, 5 the quarter light, 6 the corner
  // ahead of the mirror, and 8 more on the right.
  float id=floor(vPane.x),pane=id>7.5?id-8.:id;
  float hatch=step(.5,pane)*step(pane,1.5);
  float privacy=step(3.5,pane)*step(pane,5.5);
  float side=step(1.5,pane)*(1.-privacy);
  float tint=gl_FrontFacing?(.60*hatch+.50*privacy+.13*side):0.;
  roughnessFactor=mix(roughnessFactor,.061+.16*coatVariation,gl_FrontFacing?1.:0.);
  vec2 q=abs(vec2(fract(vPane.x)-.02,vPane.y)*vec2(2.0833,2.)-1.);
  float band=smoothstep(.93,.985,max(q.x,q.y));
  tint=mix(tint,.955,hatch*band);
  diffuseColor.a=mix(diffuseColor.a,1.,tint);
`
export const cover=`
  float tint=0.;
  roughnessFactor=.07+.3*coatVariation;
`
export const headlights=`
  // Projectors, reflectors and light guides are modelled one by one. The
  // brighter a piece is painted, the more of the lamp's light it sends out.
  float source=smoothstep(.10,.78,dot(diffuseColor.rgb,vec3(.3,.5,.2)));
  totalEmissiveRadiance*=.02+1.12*source*source;
`
export const rear=`
  float source=max(diffuseColor.r,diffuseColor.g);
  float guide=smoothstep(.16,.62,source);
  float grid=cos(vAutoP.x*785.398)*(1.-smoothstep(.001,.006,fwidth(vAutoP.x)));
  diffuseColor.rgb*=1.+.09*grid;
  totalEmissiveRadiance*=(.16+2.25*guide)*(.72+.61*coat.y);
  roughnessFactor=.12+coatVariation;
`
export const diffuser=`
  totalEmissiveRadiance*=.72+.61*coat.y;
  vec2 lamp=vec2(vAutoP.x,vAutoP.y-1.511-uBody.w);
  float tube=exp(-dot(lamp*vec2(3.1,14.),lamp*vec2(3.1,14.)));
  float foot=1.-smoothstep(1.433,1.466,vAutoP.y-uBody.w);
  totalEmissiveRadiance*=(.52+1.26*tube)*(1.-.54*foot);
`
/** Number plate bulbs, and the red the lamps throw on the trim around them. */
export const bumper=`
  if(vAutoP.z>uBox.z-.35&&vAutoP.y<uTail.y+.12){
    vec2 xy=vec2(abs(vAutoP.x),vAutoP.y);
    vec2 bulb=xy-vec2(.16,uBox.w);
    float plate=(1.-smoothstep(.27,.31,xy.x))*step(vAutoP.y,uBox.w);
    float running=smoothstep(.03,.32,uHeadLight);
    outgoingLight+=diffuseColor.rgb*vec3(1.,.93,.82)*running*plate*.5/(1.+dot(bulb,bulb)*112.);
    vec3 delta=vec3(xy.x,vAutoP.yz)-uTail;
    delta.x=max(0.,abs(delta.x)-.08);
    float bounce=(.12+.88*max(0.,vAutoN.y))/(1.+dot(delta,delta)*150.);
    outgoingLight+=vec3(.16,.003,.001)*uTailLight*bounce;
  }
`
// scripts/cars/core.py marks what each piece of trim is made of in its first
// UV component, in eighths: 0 plastic, 1 black gloss, 2 metal, 3 leather,
// 4 cloth, 5 wood, 6 perforated leather, 7 suede.
const made='int made=int(floor(vPane.x*8.+.5));'
/** Window surrounds and lamp borders in black gloss, among the rubber. */
export const seals=`
  ${made}
  if(made==1){
    roughnessFactor=.13+.35*coatVariation;
    normal=normalize(mix(normal,nonPerturbedNormal,.85));
  }
`
/** Satin metal, among the chrome. */
export const satin=`
  ${made}
  if(made==2){
    roughnessFactor=.36+.6*coatVariation;
    diffuseColor.rgb*=.86;
  }
`
/** Colour of the trim. Defines `fabric`, which picks the woven relief. */
export const upholstery=`
  ${made}
  vec3 face=abs(vAutoN);
  vec2 flat2=face.y>max(face.x,face.z)?vAutoP.xz:face.x>face.z?vAutoP.zy:vAutoP.xy;
  if(made==5){
    // Open-pored veneer, cut along the dash and the doors.
    float along=face.x>.7?vAutoP.z:vAutoP.x;
    float across=vAutoP.y-.55*vAutoP.z*step(face.x,.7);
    float cloud=texture2D(uCabinGrain,vec2(along*.55,across*2.6)).r-.5;
    float figure=sin(across*230.+cloud*16.+1.7*sin(along*6.1+across*21.));
    float pores=texture2D(uCabinGrain,vec2(along*2.1,across*31.)).b-.5;
    float near=1.-smoothstep(.35,1.4,fwidth(across*230.));
    diffuseColor.rgb*=1.+.30*figure*near+1.1*cloud+1.35*pores;
  }else if(made==2){
    float brushed=texture2D(uCabinGrain,vec2(flat2.x*.8,flat2.y*42.)).r-.5;
    diffuseColor.rgb*=1.+.55*brushed;
  }else if(made==6){
    // Rows of pinholes, until they are too small to see.
    vec2 q=flat2*vec2(178.,206.);
    q.x+=.5*mod(floor(q.y),2.);
    float hole=1.-smoothstep(.16,.27,length(fract(q)-.5));
    float close=1.-smoothstep(.25,.75,length(fwidth(q)));
    diffuseColor.rgb*=1.+trim.r*.30-mix(.13,.80*hole,close);
  }else if(made==4){
    float melange=trim.b*1.25+trim.g*.55;
    diffuseColor.rgb*=1.+melange;
    fabric=1.;
  }else if(made==7){
    diffuseColor.rgb*=1.+.75*trim.r+.35*trim.b;
  }else if(made==3){
    diffuseColor.rgb*=1.+.42*trim.r;
  }else if(made==0){
    fabric=TRIM==0?smoothstep(uCloth.y,uCloth.y+.07,vAutoP.y):0.;
    diffuseColor.rgb*=1.+mix(trim.r*.34,trim.b*.69,fabric);
  }
`
/** How the same trim takes the light. */
export const lustre=`
  float knob=metalness>.2?step(.092,diffuseColor.g)*(1.-step(.121,vAutoP.y)):0.;
  if(made==1){
    roughnessFactor=.11+.25*coatVariation;metalnessFactor=.02;
    normal=normalize(mix(normal,nonPerturbedNormal,.9));
  }else if(made==2){
    // Brushed, and in the shade of the roof: it must not mirror the street.
    roughnessFactor=clamp(.46+.5*coatVariation,.3,.7);metalnessFactor=TRIM==1?.76:.42;
    normal=normalize(mix(normal,nonPerturbedNormal,.75));
  }else if(made==5){
    roughnessFactor=clamp(.44+.5*coatVariation,.3,.7);metalnessFactor=.02;
  }else if(made==3||made==6){
    roughnessFactor=clamp(.50+coatVariation,.34,.8);metalnessFactor=.02;
  }else if(made==4||made==7){
    roughnessFactor=.95;metalnessFactor=0.;
    // The nap catches the light at its edges.
    float edge=1.-saturate(dot(normalize(vViewPosition),normal));
    diffuseColor.rgb*=1.+(made==7?.55:.22)*edge*edge;
  }else{
    roughnessFactor=mix(clamp(mix(.62,.92,fabric)+coatVariation,.40,1.),.272,knob);
    metalnessFactor=mix(.02,.761,knob);
  }
`
export const lustreGrade=(cloth:string,smooth:string)=>`made==4||made==7||fabric>.5?${cloth}:made==1||made==2||made==5?${smooth}:uVehicleGrade`
