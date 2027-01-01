import {mixture,type Kind,type Mix} from './species'

// Street trees east of the Sava, after dashcam and street pictures of 2020 to
// 2025, a university survey of 2023 and an aerial of about spring 2025. What is
// seen, measured or only assumed for each street is told in scripts/trees.md.

export type Box=[west:number,north:number,east:number,south:number]
export interface Row {
  kinds:Mix
  /** Lowest and highest tree of the row, and the distance between two. */
  h:[number,number];gap:number
  /** Compass side of the street; both if absent. */
  side?:string
  /** The side which faces this point, for the edge of a park. */
  facing?:[number,number]
  /** Only inside this part of the street. */
  at?:Box
  /** Trees in a mown strip behind the kerb instead of pits in the paving. */
  grass?:boolean
  /** From the kerb to the stem: .85 in a narrow footway, 2.3 where people pass on both sides. */
  off?:number
  /** Share of the places without a tree. */
  holes?:number
  /** Share of old trees left over from an earlier row, and their height. */
  old?:[number,number]
  /** Radians by which the row leans over the street. */
  lean?:number
  /** Where the survey has every tree, no more are added. */
  mapped?:boolean
  /** Between the two carriageways. The kerb rows leave that side bare. */
  median?:boolean
  /** A second, looser row this far behind the kerb. */
  behind?:boolean
}
export const PIT=.85,WIDE=2.3,VERGE=1.35
const row=(kinds:string,h:[number,number],gap:number,rest:Omit<Row,'kinds'|'h'|'gap'>={}):Row=>({kinds:mixture(kinds),h,gap,...rest})
const g=true

/** Every row of a street. A street that is listed without a row stays bare. */
export const streets:Record<string,Row[]>={
  'Bulevar kralja Aleksandra':[
    row('plane',[16,19],7.5,{at:[600,-60,960,400],side:'ne',off:WIDE}),
    row('plane',[11,14],7,{at:[600,-60,1700,1300],off:WIDE}),
    row('plane',[13,16],7,{at:[1700,500,2200,1300],side:'s',off:WIDE}),
    row('maple, linden',[5,7],12,{at:[1700,500,2200,1300],side:'n',off:WIDE,holes:.3}),
    row('plane 3, linden',[10,14],9,{at:[2200,700,6000,2600],off:WIDE})],
  'Bulevar oslobođenja':[
    row('plane',[16,21],8,{at:[380,1250,480,1830],side:'e',grass:g,old:[.25,9]}),
    row('plane 3, linden',[12,16],8,{at:[380,1640,480,1830],side:'w',grass:g}),
    row('linden, maple',[8,11],9,{at:[380,860,560,1250],off:WIDE,holes:.3}),
    row('plane',[16,20],14,{at:[420,2540,560,2980],grass:g}),
    row('plane 2, linden 2, maple',[10,14],10,{at:[400,2980,1200,6000],grass:g,holes:.25})],
  'Bulevar despota Stefana':[
    row('maple 8, plane, pagoda',[7,10],8,{at:[100,-1100,1450,-600],holes:.15,old:[.12,14]}),
    row('maple 8, plane, pagoda',[7,10],16,{at:[1450,-1100,2050,-600]}),
    row('maple 3, poplar 2, pagoda 2',[8,14],13,{at:[2050,-1200,3200,-500],grass:g,holes:.35})],
  'Bulevar vojvode Putnika':[
    row('purple',[7,9],8,{at:[-1260,1840,-900,2230],grass:g}),
    row('linden 3, maple 2, chestnut',[15,20],9,{at:[-1260,1840,-900,2230],behind:g,off:9}),
    row('linden 3, maple 2, chestnut',[10,14],10,{grass:g,holes:.25})],
  'Nemanjina':[
    row('pagoda 7, maple 3',[8,11],5.5,{at:[-235,200,60,560],off:WIDE,lean:.06,holes:.1}),
    row('pagoda 7, maple 3',[8,11],5.5,{at:[300,700,445,860],off:WIDE,lean:.06,holes:.1})],
  'Kneza Miloša':[
    row('linden 4, maple 3, chestnut 2, pagoda 2',[8,10],16,{at:[60,-60,480,480],side:'se',off:WIDE,old:[.35,14]}),
    row('linden 4, maple 3, chestnut 2, pagoda 2',[8,10],24,{at:[60,-60,480,480],side:'nw',off:WIDE,old:[.35,14]}),
    row('linden 4, maple 4, chestnut',[9,11],8,{off:WIDE,holes:.08})],
  'Krunska':[
    row('linden 3, maple 2',[5,7],9,{at:[765,500,875,610],median:g,grass:g}),
    row('linden 3, maple 2',[11,14],8,{side:'sw',holes:.15})],
  'Beogradska':[row('maple 3, plane, linden',[7,10],9,{holes:.25})],
  'Takovska':[row('linden 3, maple 2',[7,10],9,{side:'nw'})],
  'Južni bulevar':[
    row('linden 3, plane, maple',[6,8],9,{at:[820,1800,1000,2100],grass:g}),
    row('linden 3, plane, maple',[12,15],9,{at:[1000,1700,1500,2100],grass:g}),
    row('linden 3, plane, maple',[8,12],10,{grass:g,holes:.2})],
  'Ruzveltova':[
    row('plane, linden',[14,17],25,{side:'nw',off:WIDE}),
    row('spruce',[10,14],9,{side:'se',behind:g,off:7,holes:.3})],
  'Starine Novaka':[row('maple',[7,9],16,{at:[1230,-200,1560,120],side:'s'})],
  'Karađorđeva':[row('upright 3, maple',[5,7],6,{at:[-860,-910,-735,-605],side:'w'})],
  'Savski trg':[row('upright 2, maple',[5,7],6,{mapped:g})],
  'Makedonska':[row('maple 6, scorched 3, linden',[6,9],8)],
  'Svetogorska':[],
  'Kraljice Natalije':[row('maple',[6,8],9,{side:'ne'})],
  'Pariska':[row('plane 3, maple 4, linden 3',[12,18],10,{side:'nw',grass:g})],
  'Cvijićeva':[row('stubs 6, plane',[6.5,8],8,{holes:.2})],
  'Braće Jugovića':[row('maple 9, pagoda',[9,12],7,{lean:.08})],
  'Džordža Vašingtona':[row('plane',[15,18],9,{off:WIDE})],
  'Profesora Mihaila Đurića':[
    row('plane 3, linden 2',[14,17],9,{side:'w',grass:g}),row('plane 3, linden 2',[12,15],18,{side:'e',grass:g})],
  'Draže Pavlovića':[row('pagoda, maple',[8,11],22)],
  // The two green tunnels, with crowns that meet over the road.
  'Kneza Danila':[row('maple, linden',[13,16],6,{lean:.05})],
  'Stanoja Glavaša':[row('maple, linden',[13,15],6,{lean:.05})],
  'Dalmatinska':[row('pagoda',[11,14],7,{lean:.05})],
  'Nebojšina':[
    row('linden 5, maple 3, plane 2',[14,16],9,{side:'w'}),row('linden 5, maple 3, plane 2',[7,10],7,{side:'e'})],
  'Krušedolska':[row('maple 7, linden 3',[10,13],7,{side:'n',off:WIDE}),row('pine',[10,12],12,{side:'s',off:WIDE})],
  'Ustanička':[
    row('maple 6, linden 3, chestnut',[9,12],7,{grass:g}),
    row('maple 4, linden 3, chestnut, pagoda',[10,14],9,{behind:g,off:8,holes:.35})],
  'Vojvode Stepe':[row('pagoda 3, maple 3, linden 4',[7,12],20)],
  'Bulevar kneza Aleksandra Karađorđevića':[
    row('plane 15, linden 4',[12,15],8,{side:'e',grass:g}),
    row('plane 2, linden 3, maple 4',[14,17],9,{side:'w',behind:g,off:5}),
    row('plane, linden',[12,15],8,{side:'w',grass:g,holes:.45})],
  'Bulevar kralja Aleksandra I Karađorđevića':[row('pagoda, maple',[5,7],20,{side:'e'})],
  'Bulevar Vudroa Vilsona':[
    row('upright',[6,8],9,{median:g,grass:g}),row('upright 5, plane',[7,10],7,{grass:g})],
  'Bulevar vojvode Bojovića':[row('pagoda 5, maple 3, poplar 2',[10,16],11,{grass:g,holes:.25})],
  'Trg Nikole Pašića':[row('maple 3, linden 2',[6,12],9,{side:'sw',off:WIDE})],
  'Dimitrija Tucovića':[row('maple',[7,10],30,{side:'s'})],
  'Dr Milutina Ivkovića':[
    row('plane',[15,19],8,{side:'n',off:WIDE}),row('pagoda',[7,10],6,{side:'s',behind:g,off:4,holes:.25})],
  'Taškentska':[row('upright',[7,8],9,{median:g,grass:g})],
  'Požeška':[row('linden 5, plane 3, maple 2',[7,9],14,{off:WIDE,holes:.3,old:[.35,13]})],
  'Hercegovačka':[row('upright 7, plane 3',[6,8],8,{off:WIDE})],
  'Vožda Đorđa Stratimirovića':[row('plane 3, upright 2',[7,9],8,{grass:g})],
  'Ljutice Bogdana':[
    row('linden 7, pagoda 3',[13,16],8,{at:[-160,2980,400,3420],side:'nw',off:WIDE}),
    row('linden 7, pagoda 3',[6,8],8,{at:[-160,2980,400,3240],side:'se'}),
    row('linden 7, pagoda 3',[9,14],9,{holes:.2})],
  'Bore Stankovića':[row('upright 3, maple 2',[6,8],7,{at:[700,1290,830,1400]})],
  'Vlajkovićeva':[],'Kondina':[],'Patrijarha Varnave':[],'Skadarska':[],'Kralja Petra':[],'Uzun Mirkova':[],
  'Trg Slavija':[],'Balkanska':[],'Milovana Milovanovića':[],
  'Petra Kočića':[row('linden 3, maple 2',[7,10],7,{grass:g,off:.8,holes:.08})],
  'Hadži-Melentijeva':[row('pagoda 2, linden 3',[7,14],18,{side:'s'})],
  'Ljermontova':[row('linden 3, maple 2',[11,14],7,{off:WIDE})],
  'Rimska':[row('linden 3, maple 2',[9,13],9,{off:WIDE,holes:.15})],
  'Kralja Milana':[row('maple 3, linden 2',[5,7],8,{holes:.3,old:[.2,10]})],
  'Terazije':[row('plane, linden',[7,12],5,{mapped:g})],
  'Cara Uroša':[row('maple',[5,8],6,{at:[-240,-1720,60,-1440],side:'w'})],
  'Hilandarska':[row('maple',[6,8],10,{side:'s'})],
  'Simina':[row('maple',[8,11],12,{side:'sw'})],
  'Cetinjska':[row('maple',[6,9],10,{side:'w'})],
  'Kneginje Ljubice':[row('stubs',[6,8],14)],
  'Studentski trg':[row('maple 9, plane',[7,10],6.5,{facing:[-165,-1055]})],
  'Dunavski kej':[
    row('ash 3, maple',[4,6],8.5,{side:'s'}),row('poplar 3, pagoda, maple 2, ash 2',[10,16],10,{side:'n',behind:g,off:6,holes:.35})],
  'Dubrovačka':[row('maple',[8,9],110,{side:'w'})],
  'Cara Dušana':[
    row('linden 5, maple 3, plane 2',[10,12],8,{side:'s',off:WIDE}),row('linden 5, maple 3, plane 2',[8,11],14,{side:'n',off:WIDE})],
  'Birčaninova':[row('chestnut, linden',[10,14],7,{off:WIDE})],
  'Maksima Gorkog':[row('maple 3, linden 2',[9,13],10,{holes:.25})],
  'Mileševska':[row('linden 3, maple 2',[7,10],6.5)],
  'Visokog Stevana':[row('linden 3, maple 2',[7,10],6.5)],
  'Žorža Klemansoa':[row('maple',[6,8],6,{mapped:g})],
  'Mije Kovačevića':[
    row('plane 2, linden 2, maple',[14,18],7,{side:'e',off:WIDE}),row('upright, maple',[5,7],6,{side:'w',off:WIDE})],
  'Višnjička':[row('maple 7, poplar 3',[6,14],30,{side:'s',off:WIDE})],
  'Dobračina':[row('linden, maple',[9,13],8)]
}
/** Single trees that stand by themselves in an otherwise bare street. */
export const singles:[x:number,z:number,kind:Kind,h:number][]=[
  [-421,-1198,'plane',14],[-90,90,'chestnut',6],[-140,107,'pagoda',13],[-133,101,'pagoda',8],[-146,113,'pagoda',8]
]
// Every other street draws one main species for its whole length. Only the
// share of the maples comes from a count.
/** By the roads of the villages. */
export const country:Mix=mixture('fruit 35, linden 20, birch 12, spruce 10, maple 15, ash 8')
export const common:Mix=mixture('maple 33, linden 22, plane 15, chestnut 10, ash 8, pagoda 12')

export interface Park {
  at:Box;kinds:Mix;h:[number,number]
  /** Trees on each 8 m square of open lawn, on top of the surveyed ones. */
  more:number
}
// Shares inside the parks are a proposal: no inventory was found.
const park=(at:Box,kinds:string,h:[number,number],more:number):Park=>({at,kinds:mixture(kinds),h,more})
export const parks:Park[]=[
  // The upper town of Kalemegdan is open lawn with few trees.
  park([-986,-1673,-636,-1370],'chestnut 25, linden 25, plane 15, maple 15, pine 8, spruce 6',[11,17],0),
  park([-1099,-1968,-353,-991],'chestnut 25, linden 25, plane 15, maple 15, pine 8, spruce 7, pagoda 5',[14,20],.3),
  park([635,-100,1042,274],'linden 18, maple 17, chestnut 20, plane 15, pine 8, spruce 7, birch 8, pagoda 7',[9,20],.3),
  park([1006,120,1220,342],'linden 2, maple 2, chestnut 2, plane, pine',[11,17],.3),
  // Evergreen groups on Dorćol and taller shade at Studentski trg.
  park([265,-1665,386,-1580],'pine 3, spruce 2, linden 4, maple 3',[9,15],.22),
  park([-224,-1105,-118,-1004],'chestnut 4, linden 4, maple 2, plane',[11,17],.19),
  park([1380,475,1575,660],'linden 5, maple 3, chestnut 3, plane 2',[9,15],.22),
  park([425,1379,532,1784],'linden 4, maple 3, chestnut 2, plane 2',[12,18],.4),
  park([192,465,415,686],'plane 2, chestnut 3, linden 3, maple 3',[14,20],.35),
  park([247,-141,452,65],'linden 35, chestnut 25, maple 15, ash 15, spruce 10',[12,20],.3),
  park([-1833,2918,-1313,4013],'plane 3, pine 3, spruce 3, maple 3, linden 2',[14,22],.08),
  park([-1232,1775,-520,2305],'oak 4, maple 4, linden, ash',[14,18],.55),
  park([1166,1361,1347,1449],'linden 2, maple 2, chestnut 2, spruce',[12,16],.2)
]
export const meadow:Park={at:[0,0,0,0],kinds:mixture('linden 30, maple 28, chestnut 14, plane 8, ash 8, pine 6, spruce 4, birch 5'),h:[9,16],more:0}
export const wood:Park={at:[0,0,0,0],kinds:mixture('oak 5, maple 4, linden 3, ash 3, pagoda 2, pine'),h:[12,18],more:0}

/** Avenues inside the parks: a line, how many rows and how far apart, the trees and their spacing. */
export const walks:{line:number[];rows:number[];kind:Kind;h:[number,number];gap:number}[]=[
  // Planes stand between and beside the two walks of Hajd park.
  {line:[-855,1896,-825,2112,-817,2172],rows:[-6.2,0,6.2],kind:'plane',h:[20,24],gap:6},
  // Old lindens on both sides of the gravel walk to the monument of 1806.
  {line:[461,1391,461,1475],rows:[-3.9,3.9],kind:'linden',h:[18,22],gap:5.5},
  // Clipped cones beside the Sava promenade of Kalemegdan.
  {line:[-690,-1014,-758,-1107,-826,-1207,-862,-1256],rows:[-3.8,3.8],kind:'cone',h:[2.3,2.7],gap:6}
]
