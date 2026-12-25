import type {FaceName} from './facades'

// How each tower of Beograd na vodi is put together. A front is a row of
// strips: some bays of one face, a blank pier, a column of balconies. The row
// repeats until the front is full, so one line describes a whole building.
export type Rail='glass'|'bars'|'solid'
export interface Strip {
  face:FaceName|'wall';bays:number;width:number;color:number
  /** Distance the strip stands in front of the wall. */
  out?:number
  balcony?:Rail;round?:boolean
}
export interface Design {
  story:number
  main:Strip[]
  /** Fronts shorter than 13 m. */
  side?:Strip[]
  /** The storeys below `floors` use another front, closed by a cornice. */
  base?:{floors:number;main:Strip[];cornice:number}
  /** Storeys [from,to) painted darker. Negative numbers count from the top. */
  dark?:{at:[number,number][];color:number}
  /** Upper storeys behind a terrace, under a thin plate. */
  top?:{floors:number;inset:number;face:FaceName;color:number;plate:number}
  /** Open frame round the roof terrace. */
  crown?:{height:number;every:number;size:number;color:number}
  /** Slab edges all the way round, every so many storeys. */
  plates?:{out:number;height:number;every:number;color:number}
  /** Fins between the bays. */
  ribs?:{width:number;out:number;color:number}
  /** Separate terraces which move along the front from floor to floor. */
  decks?:{depth:[number,number];length:[number,number];gap:number;color:number;rail:Rail}
  /** Colour of the white line over the shops. Absent on works and sites. */
  fascia?:number
  /** Style of the street level in the common builder: 8 is glass, 12 a bare wall. */
  street?:number
}
const s=(face:Strip['face'],bays:number,width:number,color:number,more:Partial<Strip>={}):Strip=>({face,bays,width,color,...more})

const white=0xd3d5d3,slab=0xcfcac3,cream=0xcfc6b8,taupe=0x7d706a,mid=0x9a8d85,ochre=0xa87842,brick=0x7c4a3c,graphite=0x353b40,lines=0xdcdcd8
const terrace=(main:Strip[]):Design=>({story:3.05,main,
  plates:{out:.6,height:.45,every:1,color:white},decks:{depth:[1.8,2.6],length:[7,14],gap:4,color:white,rail:'glass'},
  top:{floors:1,inset:2.4,face:'glass',color:0xffffff,plate:0xc9ccca},crown:{height:3.4,every:2.6,size:.32,color:0xdfe0de},fascia:white})
const stripes:Design={story:3.5,main:[s('stripe',4,3.05,0x4d4139)],
  plates:{out:.22,height:.42,every:1,color:slab},decks:{depth:[1.5,1.7],length:[3.2,5],gap:5.2,color:slab,rail:'glass'},
  top:{floors:1,inset:1.6,face:'glass',color:0xffffff,plate:slab},fascia:0xd9d8d4}
const greige=(a:number,b:number,accent:number,round=false):Design=>({story:3.05,main:[
  s('punch',1,2.7,b),s('wall',1,4.4,a,{out:.7}),s('glass',1,1.8,0xffffff),s('door',1,3.6,a,{balcony:'bars',round}),s('punch',1,2.6,a),
  s('door',1,3.5,a,{balcony:'bars'}),s('punch',2,2.4,accent,{out:.35})],
  side:[s('punch',1,2.5,b),s('door',1,3.4,b,{balcony:'bars'}),s('wall',1,2.4,b)],fascia:0x5b544f})
const slate:Design={story:3.0,main:[s('door',1,3.6,0xc9c6c0,{balcony:'glass'}),s('punch',4,3.1,0xc9c6c0),s('wall',1,4.6,0x9ea3a6,{out:.8}),s('punch',1,2.8,0x3d434c)],
  side:[s('punch',2,2.8,0xc9c6c0),s('door',1,3.2,0xc9c6c0,{balcony:'glass'})],
  dark:{at:[[7,8],[-3,0]],color:0x3d434c},fascia:0xe2e2de}
const grid:Design={story:3.0,main:[s('tall',7,3,0xd9d6d1)],ribs:{width:1.05,out:.28,color:0xd9d6d1},
  top:{floors:1,inset:1.9,face:'glass',color:0xffffff,plate:0x8c8d8c},crown:{height:4,every:3,size:.95,color:0xd9d6d1},fascia:0xdedcd7}
const beige:Design={story:3.05,main:[s('door',1,3.2,0xc8b78f,{balcony:'bars'}),s('slot',5,2.7,0xc8b78f),s('door',1,3.2,0xc8b78f,{balcony:'bars'})],
  plates:{out:.16,height:.26,every:2,color:0xe3dfd3},top:{floors:2,inset:1.8,face:'ribbon',color:0x55565a,plate:0x4a4b4e},fascia:0xe3dfd3}
const loggia:Design={story:3.05,main:[s('frame',6,4.2,0xcfc6b9)],ribs:{width:.7,out:.42,color:0xcfc6b9},plates:{out:.42,height:.5,every:2,color:0xcfc6b9},
  top:{floors:1,inset:2,face:'glass',color:0xffffff,plate:0x9b958a},crown:{height:3.6,every:4.2,size:.6,color:0xcfc6b9},fascia:0xcfc6b9}
const lattice:Design={story:3.05,main:[s('door',1,2.7,graphite,{balcony:'glass'}),s('lattice',5,3.2,graphite),s('door',1,2.7,graphite,{balcony:'glass'})],
  ribs:{width:.45,out:.24,color:lines},top:{floors:2,inset:1.1,face:'glass',color:0xffffff,plate:0x8e9396},
  crown:{height:6.7,every:3.2,size:.45,color:lines},fascia:lines}
const quarter=(colors:number[],top:number):Design=>({story:3.15,main:colors.flatMap((c,i)=>[
  s('slot',i%2?5:7,2.55,c),s('door',1,3.6,c,{balcony:'solid'})]),
  side:[s('slot',4,2.6,colors[0])],top:{floors:1,inset:2,face:'ribbon',color:top,plate:0x4b4844},fascia:0xe0ddd8})
const brickwork=(upper:Strip[]):Design=>({story:3.1,main:upper,side:[s('slot',2,2.6,0xcfc0a8),s('door',1,3.6,0xcfc0a8,{balcony:'solid'})],
  base:{floors:3,main:[s('wall',1,1.6,brick,{out:.55}),s('door',1,4.4,0x3a3c40)],cornice:brick},
  top:{floors:1,inset:1.3,face:'glass',color:0xffffff,plate:0x3c3a38},fascia:0x6f4336})
const coral=[s('coral',3,2.7,0xcdb79c),s('door',1,3.6,0xcdb79c,{balcony:'solid'}),s('coral',6,2.7,0xcdb79c)]
const plain=[s('slot',4,2.6,0xcfc0a8),s('door',1,3.6,0xcfc0a8,{balcony:'solid'}),s('slot',2,2.6,0x6f5d50)]
const long=(band:number,end:number):Design=>({story:3.1,main:[s('ribbon',6,3.2,band),s('door',1,3.4,end,{balcony:'glass'})],side:[s('punch',2,3,end)],
  plates:{out:.2,height:.3,every:1,color:band},top:{floors:2,inset:2,face:'ribbon',color:end,plate:0x3a3a3c},fascia:end})
const works=(color:number,story:number):Design=>({story,main:[s('wall',2,14,color),s('ribbon',3,3.4,0x6f757a),s('wall',1,9,0xd9d9d5)],street:12})
const raw:Design={story:3.3,main:[s('raw',6,6.2,0xa9a49a)],plates:{out:.9,height:.3,every:1,color:0xa9a49a},street:12}
const pillar:Design={story:3.35,main:[s('ribbon',3,3,0xe3e5e5)],plates:{out:.55,height:.35,every:1,color:0xe9eae8},fascia:0xe3e5e5}

export const designs:Record<number,Design|Design[]>={
  // Riviera, Perla and Terasis: white terraces.
  1507560700:terrace([s('terrace',12,3.1,white)]),
  1507560693:terrace([s('terrace',7,3.1,white),s('glass',2,2,0xffffff,{out:.68}),s('terrace',9,3.1,white)]),
  777469775:terrace([s('terrace',9,3.1,white)]),
  // Residences, one of them stepping down from the river.
  609544187:stripes,609544186:stripes,
  // Arcadia and Aurora, Verde and Akva.
  708474050:greige(cream,taupe,mid),708474051:greige(cream,taupe,cream),971199267:greige(cream,taupe,ochre),971199268:greige(cream,mid,ochre,true),
  585508426:slate,585508425:slate,
  // Arija and Tera, Simfonija, Metropolitan.
  792924604:grid,792924605:grid,945758810:beige,945758809:beige,769134711:loggia,
  // Eden, Nika, Iris, Talija.
  1320110601:lattice,1320110600:lattice,1290425114:lattice,1320110602:lattice,
  // Kings Park and Kvins Park, the four Kvartet blocks, Lumia, Eterna, Sensa, Eho.
  1284485026:[quarter([0x8f3b30,0x8f3b30],0x45484b),quarter([0x8f3b30,0x45484b],0x45484b),quarter([0x8f3b30],0x45484b)],
  1284485027:quarter([0xcdc5b7],0x8c7355),
  1120767024:quarter([0xdedbd5,0xa59c8e,0xdedbd5],0x7d6540),1120767023:quarter([0xdedbd5],0x7d6540),
  1198786569:quarter([0xdedbd5,0x8f3b30,0xa59c8e],0x45484b),1198786568:quarter([0xdedbd5,0x45484b],0x7d6540),
  1198786567:quarter([0xdedbd5],0x7d6540),1198786566:quarter([0xdedbd5,0x7f3a33,0xdedbd5],0x45484b),
  1274626416:quarter([0x7c4438,0xa59c8e],0x45484b),1274626417:quarter([0xa59c8e,0xdedbd5],0x45484b),
  // Sole, Libera and Skala: brick bases, coral ribs on the tall ends.
  1089718596:[brickwork(coral),brickwork(plain),brickwork(plain)],1064826231:[brickwork(coral),brickwork(plain)],
  1064826230:[brickwork(coral),brickwork(plain),brickwork(plain),brickwork(plain)],
  1418757261:{story:3.1,main:[s('slot',8,2.8,0xb3a797),s('door',1,3.4,0xb3a797,{balcony:'bars'})],ribs:{width:.55,out:.3,color:0xb3a797},
    top:{floors:2,inset:1.8,face:'ribbon',color:0x4a4744,plate:0x3d3b39},fascia:0x4a3f38},
  // K-District in Donji Dorcol.
  1304513018:long(0xcfc7b6,0x35363a),997745081:long(0xcfc7b6,0x35363a),687649306:long(0xcfc7b6,0x35363a),
  1435994879:long(0xcfc7b6,0x45464a),1435994880:long(0xcfc7b6,0x45464a),1154526061:long(0xb79c86,0x6d4a3b),
  877291861:long(0xcfc7b6,0x45464a),1475122601:quarter([0xdedbd5],0x45484b),
  // The rounded towers above the Mostar junction.
  1039198985:pillar,640639582:pillar,
  // Two frames south of the Gazela, the heating plant on Dunavski kej and its tank.
  1435677582:raw,1532608938:raw,624079750:works(0x565c61,6.6),
  624079752:{story:5,main:[s('wall',1,6,0x98a7b3)],street:12}
}
