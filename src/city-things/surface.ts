// Stones and slabs for the ground shader. They are drawn from the position
// alone, with no texture, and fade to their mean tone before the joints get
// thinner than a pixel. `foot` is the size of that pixel on the ground.
export const stoneHeader=`
  vec2 stoneHash(vec2 p){
    vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));
    a+=dot(a,a.yzx+33.33);
    return fract((a.xx+a.yz)*a.zy);
  }
  // Cut stones in courses along x. Returns the share of open joint.
  float coursed(vec2 q,vec2 size,float gap,float foot,out vec2 bump,out float tone){
    float row=floor(q.y/size.y);
    vec2 at=vec2(q.x/size.x+.5*mod(row,2.)+.24*stoneHash(vec2(row,7.)).x,q.y/size.y);
    vec2 u=fract(at)-.5,rim=(.5-abs(u))*size;
    float fade=1.-smoothstep(.22,.8,foot/size.y);
    bump=sign(u)*(1.-smoothstep(vec2(gap*.5),vec2(gap*.5+.16*size.y),rim))*fade;
    tone=mix(.5,stoneHash(vec2(floor(at.x),row)).x,fade);
    float open=1.-(1.-gap/size.x)*(1.-gap/size.y);
    return mix(open,1.-smoothstep(gap*.35,gap*.65+foot,min(rim.x,rim.y)),fade);
  }
  // River stones, the nearest of the scattered centres around the point.
  float rounded(vec2 p,float foot,out vec2 bump,out float tone){
    vec2 q=p/.17,cell=floor(q),f=q-cell,to=vec2(0.),id=cell;
    float fade=1.-smoothstep(.25,.9,foot/.17),a=9.,b=9.;
    bump=vec2(0.);tone=.5;
    if(fade<=0.)return .3;
    for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){
      vec2 g=vec2(i,j),r=g+.12+.76*stoneHash(cell+g)-f;
      float d=dot(r,r);
      if(d<a){b=a;a=d;to=r;id=cell+g;}else b=min(b,d);
    }
    bump=-to*.62*fade;
    tone=mix(.5,stoneHash(id+3.).y,fade);
    return mix(.3,1.-smoothstep(.04,.24+foot*3.,sqrt(b)-sqrt(a)),fade);
  }
  vec3 stoneStreet(vec2 p,vec3 bed,float rim,float kerb,float foot,float wet,out vec2 bump,out float grit,out float water){
    float old=texture2D(cracked,p*.043).r,dirt=texture2D(cracked,p*.29).r,tone,open;
    vec3 face,joint;
    if(bed.b>.463){
      float a=bed.r*3.14159265,c=cos(a),s=sin(a);
      vec2 tilt;
      // Courses run across the street.
      open=coursed(vec2(c*p.y-s*p.x,c*p.x+s*p.y),vec2(.125,.105),.012,foot,tilt,tone);
      bump=.5*vec2(c*tilt.y-s*tilt.x,c*tilt.x+s*tilt.y);
      face=vec3(.2,.197,.187)*(.7+.6*tone);
      joint=vec3(.062,.057,.05);
    }else{
      open=rounded(p,foot,bump,tone);
      face=mix(vec3(.17,.155,.138),vec3(.39,.325,.262),tone);
      // Sand and a little grass between the stones.
      joint=mix(vec3(.16,.135,.1),vec3(.085,.1,.05),smoothstep(.2,.34,old));
    }
    // Soil settles along the kerb and in the hollows.
    float soil=max(clamp(1.-kerb*1.15,0.,.62),1.-smoothstep(.24,.42,rim));
    vec3 paving=mix(face,joint,max(open,soil))*(.72+.95*old)*(.8+.75*dirt);
    float hollow=smoothstep(.2,.36,old);
    water=wet*(.35+.5*open+.3*hollow);
    grit=mix(.74+.16*open,.3,wet*(.5+.3*hollow));
    bump*=1.-.45*wet;
    return paving*(1.-.36*wet);
  }
`
/** Finishes of the footways, laid over the slabs. `ctrl` and `pave` are the
 * names in the ground shader of materials.ts. */
export const footwayShader=`
  // A texel shared with a stone street has lost its red, and says nothing.
  // One shared with grass still has the plain blue of patched asphalt.
  float mark=near.b*max(step(.9,near.r),step(abs(near.b-.361),.012));
  if(mark>.05&&hard>.01){
    float blotch=texture2D(cracked,p*.021).g,grain=texture2D(cracked,p*.31).r;
    vec2 tilt=vec2(0.);float tone=.5,open;
    if(mark>.3){
      // Patched asphalt.
      float grit,water;
      vec3 tar=lanePaving(p,rain,seconds,0.,tilt,grit,water)*(1.28+.9*blotch);
      cover=mix(cover,tar,hard);
      slope=mix(slope,tilt,hard);roughnessFactor=mix(roughnessFactor,grit,hard);film=mix(film,water,hard);
    }else if(mark>.17){
      // Small concrete blocks, 20 by 10 cm.
      open=coursed(vec2(.77*p.x+.64*p.y,.77*p.y-.64*p.x),vec2(.2,.1),.006,foot,tilt,tone);
      cover=mix(cover,vec3(.23,.212,.2)*(.8+.4*tone)*(1.-.5*open)*(.76+.95*blotch)*(.82+.6*grain),hard);
      slope=mix(slope,.22*vec2(.77*tilt.x-.64*tilt.y,.64*tilt.x+.77*tilt.y),hard);
    }else{
      // Granite slabs across the street, with a band of light setts between.
      vec2 q=vec2(.79*p.x-.61*p.y,.61*p.x+.79*p.y);
      float band=step(fract(q.y/4.6),.07);
      open=band>.5?coursed(q,vec2(.09,.08),.012,foot,tilt,tone):coursed(q,vec2(.78,.4),.007,foot,tilt,tone);
      vec3 granite=mix(vec3(.19,.187,.178),vec3(.33,.31,.27),band)*(.8+.4*tone);
      cover=mix(cover,granite*(1.-.55*open)*(.8+.8*blotch)*(.86+.45*grain),hard);
      slope=mix(slope,.18*vec2(.79*tilt.x+.61*tilt.y,.79*tilt.y-.61*tilt.x),hard);
      roughnessFactor=mix(roughnessFactor,.62-.3*rain,hard);
    }
  }
`
