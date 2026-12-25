import {rgb} from '../mesh'

// Facades of Beograd na vodi, drawn by the wall shader from a handful of
// numbers instead of a photo sheet: one bay by one storey holds one window.
// The vertex colour is the wall, so a tower can change its render from one
// strip to the next inside a single face kind.
//
// x0 and x1 are the edges of the window within the bay, sill and head within
// the storey. A window can run over `join` storeys with dark spandrels. band
// is the height of the floor strip, panel the width of the cladding beside
// the window, shift the part of a bay by which every second storey moves.
export interface Face {
  name:string;x:[number,number];sill:number;head:number;join:number;band:number;panel:number;shift:number
  bandColor:number;panelColor:number;mullions:number
}
export const faces:Face[]=[
  {name:'glass',x:[.025,.975],sill:.06,head:.965,join:1,band:.03,panel:0,shift:0,bandColor:0x59636b,panelColor:0x33383d,mullions:2},
  {name:'terrace',x:[.05,.72],sill:.16,head:.985,join:1,band:.15,panel:.25,shift:.5,bandColor:0xd3d5d3,panelColor:0x33383d,mullions:2},
  {name:'stripe',x:[.27,.74],sill:.155,head:.93,join:1,band:.15,panel:0,shift:.45,bandColor:0xcfcac3,panelColor:0x4d4139,mullions:2},
  {name:'punch',x:[.27,.73],sill:.3,head:.86,join:1,band:0,panel:0,shift:0,bandColor:0xb9b2a6,panelColor:0x7d706a,mullions:2},
  {name:'tall',x:[.19,.81],sill:.1,head:.97,join:4,band:0,panel:0,shift:0,bandColor:0xd9d6d1,panelColor:0x2b2f36,mullions:1},
  {name:'lattice',x:[.22,.66],sill:.3,head:.86,join:1,band:.105,panel:0,shift:0,bandColor:0xdcdcd8,panelColor:0x353b40,mullions:2},
  {name:'slot',x:[.2,.6],sill:.09,head:.93,join:1,band:.0,panel:.2,shift:0,bandColor:0xd6d2ca,panelColor:0x8c7355,mullions:1},
  {name:'coral',x:[.3,.7],sill:.14,head:.88,join:1,band:0,panel:0,shift:0,bandColor:0xb0523a,panelColor:0xb0523a,mullions:1},
  {name:'ribbon',x:[.0,1.],sill:.36,head:.9,join:1,band:.0,panel:0,shift:0,bandColor:0xcfc7b6,panelColor:0x35363a,mullions:3},
  {name:'frame',x:[.09,.91],sill:.1,head:.93,join:2,band:0,panel:0,shift:0,bandColor:0xe3dfd3,panelColor:0x4f4b45,mullions:3},
  {name:'door',x:[.06,.94],sill:.03,head:.87,join:1,band:.12,panel:0,shift:0,bandColor:0xd9d6d1,panelColor:0x2e2d2c,mullions:2},
  // Unfinished floors: open bays without glass.
  {name:'raw',x:[.04,.96],sill:.06,head:.93,join:1,band:.06,panel:0,shift:0,bandColor:0xa9a49a,panelColor:0x5f5b55,mullions:1}
]
export const WATERFRONT=140
export type FaceName='glass'|'terrace'|'stripe'|'punch'|'tall'|'lattice'|'slot'|'coral'|'ribbon'|'frame'|'door'|'raw'
export const face=(name:FaceName)=>WATERFRONT+faces.findIndex(f=>f.name===name)

const n=faces.length,RAW=face('raw')-WATERFRONT,CORAL=face('coral')-WATERFRONT,LATTICE=face('lattice')-WATERFRONT
const list=(f:(v:Face)=>number)=>faces.map(v=>f(v).toFixed(3)).join(',')
const vec=(f:(v:Face)=>number[])=>faces.map(v=>`vec4(${f(v).map(q=>q.toFixed(3)).join(',')})`).join(',')
const colors=(f:(v:Face)=>number)=>faces.map(v=>`vec3(${rgb(f(v)).map(q=>q.toFixed(4)).join(',')})`).join(',')
export const waterfrontHeaders=`
  const vec4 bwWindow[${n}]=vec4[](${vec(f=>[...f.x,f.sill,f.head])});
  const vec4 bwLayout[${n}]=vec4[](${vec(f=>[f.join,f.band,f.panel,f.shift])});
  const float bwMullions[${n}]=float[](${list(f=>f.mullions)});
  const vec3 bwBand[${n}]=vec3[](${colors(f=>f.bandColor)});
  const vec3 bwPanel[${n}]=vec3[](${colors(f=>f.panelColor)});
  // The part of a pixel w wide which lies between a and b.
  float span(float u,float a,float b,float w){return clamp((u-a)/w+.5,0.,1.)*clamp((b-u)/w+.5,0.,1.);}
  vec3 waterfrontWall(int k,vec3 wall,out vec3 finish,out float glazing){
    vec4 hole=bwWindow[k],plan=bwLayout[k];
    vec2 g=vec2(tex.x,tex.y*2.),w=clamp(fwidth(g),.003,1.);
    float storey=floor(g.y+.0001),v=g.y-storey;
    float along=g.x+plan.w*mod(storey,2.),bay=floor(along),u=along-bay;
    vec3 flat_=roomSeed(vec2(bay,storey)+vec2(3.,float(k)*7.));
    float across=span(u,hole.x,hole.y,w.x),spandrel=0.,up;
    if(plan.x>1.5){
      // Windows of several storeys joined into one tall slot.
      float part=mod(storey,plan.x)+v;
      up=span(part,hole.z,plan.x-1.+hole.w,w.y);
      spandrel=up*(1.-span(v,.16,.97,w.y));
    }else up=span(v,hole.z,hole.w,w.y);
    float window=across*up;
    vec3 paint=wall;
    float grain=texture2D(stone,vec2(g.x*.9,g.y*.8)).r;
    paint*=.86+.55*grain;
    paint=mix(paint,bwPanel[k]*(.9+.3*flat_.z),plan.z>0.?up*span(u,hole.y,hole.y+plan.z,w.x):0.);
    if(k==${CORAL}){
      // Coral ribs round fields of three bays and four storeys.
      float rib=max(1.-span(fract(g.x/3.),.05,.95,w.x/3.),1.-span(fract(g.y*.25),.045,.955,w.y*.25));
      paint=mix(paint,bwBand[k],rib);window*=1.-rib;
    }
    if(plan.y>0.){
      float strip=1.-span(v,plan.y,2.,w.y);
      paint=mix(paint,bwBand[k]*(.8+.8*grain),strip);window*=1.-strip;
    }
    if(k==${LATTICE}){
      float rib=1.-span(u,.07,.93,w.x);
      paint=mix(paint,bwBand[k],rib);window*=1.-rib;
    }
    // Glass behind a thin dark frame, set back so its head and side are in shade.
    vec2 local=vec2((u-hole.x)/(hole.y-hole.x),(v-hole.z)/(hole.w-hole.z));
    float cell=fract(local.x*bwMullions[k]),bar=w.x*bwMullions[k]/(hole.y-hole.x);
    float frame=max(1.-span(cell,.045,.955,bar),1.-span(local.y,.03,.97,w.y/(hole.w-hole.z)));
    float curtain=step(.55,flat_.x)*step(flat_.y*.8+.12,abs(local.x-step(.5,flat_.z)));
    vec3 glass=mix(vec3(.021,.03,.04),vec3(.06,.088,.115),flat_.y);
    glass=mix(glass,vec3(.27,.255,.235)*(.7+.5*flat_.z),curtain*.62);
    float shade=(1.-.55*smoothstep(.82,1.,local.y))*(1.-.3*smoothstep(.9,1.,local.x));
    vec3 opening=mix(glass*shade,vec3(.032,.034,.037),frame*.85);
    opening=mix(opening,bwPanel[k]*.8,spandrel);
    if(k==${RAW}){
      // The light falls a little way in, over the slab and a grey back wall.
      opening=bwPanel[k]*(.24+.5*(1.-smoothstep(0.,.55,v))+.35*step(.7,flat_.x))*(.8+.5*grain);
      glazing=0.;
    }else glazing=window*(1.-frame*.85)*(1.-spandrel);
    // Beyond a pixel per window both tones settle to their mean.
    paint=mix(paint,opening,window);
    float lip=window>.5?0.:smoothstep(.0,.05,hole.z-v)*(1.-smoothstep(.05,.12,hole.z-v))*across;
    paint*=1.-.12*lip;
    finish=vec3(0.,0.,mix(.82,mix(.5,.085,1.-curtain*.35),glazing));
    return paint;
  }
`
export const waterfrontShade=`
    float glazing;
    patina=waterfrontWall(int(c)-${WATERFRONT},diffuseColor.rgb,sheet,glazing);
    diffuseColor.rgb=vec3(1.);
    metalnessFactor=glazing*.3;
    if(night>.01&&glazing>.01)totalEmissiveRadiance+=night*windowLight(10.,glazing,patina);
`
export const isWaterfrontFace=`c>=${WATERFRONT}.&&c<${WATERFRONT+n}.`
