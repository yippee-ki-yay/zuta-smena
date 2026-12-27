import type {CarId} from '../cars/shape'
import type {Setup} from '../physics/types'
import {rapportGain,type Subject} from '../taxi/knowhow'

// Everything Žika sells. Prices are weighed against a fare of roughly 650
// RSD: the bits for the mirror pay for themselves in a few rides, the big
// parts take an evening. A wreck takes back whatever was bought since the
// save, unless the driver has a life to spend or the cash for a rebuild.
export type Category='cars'|'wheels'|'engine'|'body'|'paint'|'cabin'|'show'|'talk'|'drinks'
/** Parts that go in the same place. Only one of them is on the car at a time. */
export type Slot='rims'|'tyres'|'springs'|'spoiler'|'bumper'|'tree'|'paint'
/** Where the showroom camera stands to look at a part. */
export type Angle='car'|'wheel'|'rear'|'front'|'roof'|'side'|'mirror'|'dash'|'middle'|'lever'|'shelf'|'seats'|'hands'

export interface Perks{
  /** Chance of a big tip on a decent ride, 0 to 1. */
  tips:number
  /** Tyre grip, against 1. */
  grip:number
  /** How much of the grip lost to rain is still lost. */
  wet:number
  /** Rolling resistance, against 1. */
  rolling:number
  steer:number
  /** Time taken by a gear change, against 1. */
  shift:number
  torque:number
  /** Newtons for each (m/s)², pressing the car onto the road. */
  downforce:number
  /** Stiffness against body roll, and of the springs themselves, against 1. */
  antiRoll:number
  spring:number
  /** Share of the grip lost on cobbles and grass that comes back. */
  rough:number
  /** Metres the body sits above the stock height. */
  lift:number
  /** Extra body strength. .25 takes a quarter more punishment. */
  armour:number
  /** Extra seconds of nitro and extra litres in the tank. */
  nitro:number
  tank:number
  /** RSD off a litre. */
  cheaper:number
  /** What only another car changes: air resistance, gearing and brakes against 1. */
  drag:number
  gearing:number
  /** Forward gears. The Yugo has four, and another car names what it has on top. */
  gears:number
  brakes:number
  /** An engine that keeps the front tyres from spinning. */
  traction:number
  /** Share a rider pays on top for a better car. */
  fare:number
}
export interface Item{
  id:string
  category:Category
  name:string
  /** What it is called over the counter. */
  local:string
  about:string
  price:number
  slot?:Slot
  angle:Angle
  perks?:Partial<Perks>
  /** Welded, plumbed or wired in. It is not coming off again. */
  permanent?:boolean
  /** A thing to use up, and not a part. */
  supply?:Supply|'life'
  /** Fills the nitro bottle that is in the car. Sold by the second, so the price here is for an empty stock bottle. */
  refill?:boolean
  /** A respray in this colour. */
  colour?:string
  /** Something the driver knows, and not a part. Learned for good. */
  subject?:Subject
  /** A whole car, for the one the driver has now and the difference. */
  car?:CarId
  class?:string
}
export type Supply='rakija'|'coffee'|'treat'

export const categories:readonly {id:Category;name:string;local:string}[]=[
  {id:'cars',name:'Cars',local:'Auto-plac'},
  {id:'wheels',name:'Wheels',local:'Točkovi i trap'},
  {id:'engine',name:'Engine',local:'Motor i gorivo'},
  {id:'body',name:'Body',local:'Limarija'},
  {id:'paint',name:'Paint',local:'Farbanje'},
  {id:'cabin',name:'Cabin',local:'Kabina'},
  {id:'show',name:'Show',local:'Šou program'},
  {id:'talk',name:'Talk',local:'Znanje'},
  {id:'drinks',name:'Kafana',local:'Za poneti'}
]

/** The colour the taxi came in, and goes back to for free. */
export const taxiYellow='#ffbd16'
/** The colour of the car with these parts on. */
export const colourOf=(fitted:readonly string[])=>fitted.map(id=>itemOf(id)?.colour).find(Boolean)??taxiYellow

/** Seconds a glass or a cup lasts. */
export const rakijaSeconds=60
export const coffeeSeconds=90
export const treatChance=.25
export const pocket=9

export const items:readonly Item[]=[
  {id:'rims-star',category:'wheels',slot:'rims',angle:'wheel',name:'Chrome five-spokes',local:'Hromirane petokrake',price:1400,perks:{tips:.1},
    about:'Polished until you can see the whole of Bulevar in them.'},
  {id:'rims-mesh',category:'wheels',slot:'rims',angle:'wheel',name:'Gold mesh',local:'Zlatna mreža',price:1900,perks:{tips:.11},
    about:'Gold centres, chrome lip. Straight off a wedding convoy.'},
  {id:'rims-neon',category:'wheels',slot:'rims',angle:'wheel',name:'Neon turbines',local:'Neonke',price:3200,perks:{tips:.13},
    about:'Black blades with two rings of light. Best after dark.'},
  {id:'rims-spin',category:'wheels',slot:'rims',angle:'wheel',name:'Chrome spinners',local:'Spineri',price:4500,perks:{tips:.16},
    about:'You stop at the light. They do not.'},
  {id:'tyres-rain',category:'wheels',slot:'tyres',angle:'wheel',name:'Rain tyres',local:'Gume M+S',price:1200,perks:{grip:.02,wet:.45},
    about:'Deep grooves. A shower takes less than half the grip it used to.'},
  {id:'tyres-sport',category:'wheels',slot:'tyres',angle:'wheel',name:'Sport tyres',local:'Sportske gume',price:1600,perks:{grip:.07,rolling:.72},
    about:'Soft and light. Less drag on the straight, shorter stops at the end of it.'},
  {id:'tyres-slick',category:'wheels',slot:'tyres',angle:'wheel',name:'Semi-slicks',local:'Polusliks',price:3400,perks:{grip:.13,rolling:.6,wet:1.25},
    about:'Hill-climb rubber from Avala. Glorious in the dry, nervous in the rain.'},
  {id:'springs-lift',category:'wheels',slot:'springs',angle:'side',name:'Big suspension',local:'Visoki trap',price:2600,perks:{antiRoll:2.1,spring:.72,rough:.45,lift:.055},
    about:'Long travel for holes, kerbs and tram tracks. Leans less and holds the cobbles.'},
  {id:'springs-low',category:'wheels',slot:'springs',angle:'side',name:'Lowered springs',local:'Spušten trap',price:2200,perks:{antiRoll:2.6,spring:1.4,grip:.03,lift:-.035,tips:.04},
    about:'Flat through the corners and very good looking. You will feel every coin on the road.'},
  {id:'gloves',category:'wheels',angle:'hands',name:'Racing gloves',local:'Trkačke rukavice',price:700,perks:{steer:.05},
    about:'Red leather. The wheel answers 5% sharper, or so the gloves say.'},

  {id:'shifter',category:'engine',angle:'lever',name:'Short shifter',local:'Kratki menjač',price:1100,perks:{shift:.6},
    about:'Gear changes in a little over half the time, in any gearbox mode.'},
  {id:'exhaust',category:'engine',angle:'rear',name:'Sport exhaust',local:'Sportski auspuh',price:2400,perks:{torque:.1},
    about:'Twin chrome pipes and a filter that breathes. 10% more pull at all revs.'},
  {id:'nitro-fill',category:'engine',refill:true,angle:'shelf',name:'Nitro refill',local:'Dopuna azota',price:240,
    about:'Tops up the bottle you have. You pay 40 RSD for each second you have used.'},
  {id:'nitro',category:'engine',angle:'shelf',name:'Big nitro bottle',local:'Velika boca',price:2200,permanent:true,perks:{nitro:4},
    about:'Ten seconds of nitro in place of six. Comes full.'},
  {id:'plin',category:'engine',angle:'rear',name:'Gas conversion',local:'Ugradnja plina',price:5500,permanent:true,perks:{tank:28,cheaper:8},
    about:'A plin tank next to the petrol one. 60 litres on board, at 7 RSD a litre and not 15.'},

  {id:'wing-lip',category:'body',slot:'spoiler',angle:'rear',name:'Roof lip',local:'Krilce',price:600,perks:{downforce:.3},
    about:'The neat one, in the colour of the car, with a third brake light.'},
  {id:'wing-rally',category:'body',slot:'spoiler',angle:'rear',name:'Rally wing',local:'Reli krilo',price:1700,perks:{downforce:.65,tips:.03},
    about:'Two uprights and a proper blade. Steadier the faster you go.'},
  {id:'wing-gt',category:'body',slot:'spoiler',angle:'rear',name:'GT wing',local:'Daska za peglanje',price:3200,perks:{downforce:1.1,tips:.06},
    about:'Wide enough to iron on. Presses the car into the road at speed.'},
  {id:'plates',category:'body',slot:'bumper',angle:'front',name:'Steel bumper plates',local:'Ojačani branici',price:1800,perks:{armour:.25},
    about:'Tread plate, bolted on front and back. A quarter more body to lose.'},
  {id:'bullbar',category:'body',slot:'bumper',angle:'front',name:'Bull bar',local:'Kengur branik',price:3600,perks:{armour:.5},
    about:'For all the kangaroos on Slavija. Half as much body again.'},
  {id:'life',category:'body',supply:'life',angle:'side',name:'Extra life',local:'Još jedan život',price:2000,
    about:'For the day you get rekt. Žika beats the car straight and you drive on from the same street, with the rider, the cash and all your parts.'},

  {id:'paint-cream',category:'paint',slot:'paint',angle:'side',name:'Cream',local:'Krem',price:800,colour:'#f6dec3',
    about:'The colour of every Yugo that belonged to a schoolteacher.'},
  {id:'paint-white',category:'paint',slot:'paint',angle:'side',name:'White',local:'Bela',price:800,colour:'#dfe5e6',
    about:'What most Belgrade taxis wear. Shows every splash by lunchtime.'},
  {id:'paint-red',category:'paint',slot:'paint',angle:'side',name:'Red',local:'Crvena',price:1000,colour:'#e52a17',
    about:'Feels about ten kilometres an hour faster. It is not.'},
  {id:'paint-blue',category:'paint',slot:'paint',angle:'side',name:'Danube blue',local:'Dunav plava',price:1000,colour:'#185386',
    about:'Bluer than the Danube has been in years.'},
  {id:'paint-olive',category:'paint',slot:'paint',angle:'side',name:'Olive',local:'Maslinasta',price:1000,colour:'#48624a',
    about:'There was half a barrel left over. Do not ask from where.'},
  {id:'paint-graphite',category:'paint',slot:'paint',angle:'side',name:'Graphite',local:'Grafit',price:1400,colour:'#30353c',
    about:'For the driver who wants a black limousine and has a taxi.'},

  {id:'tree',category:'cabin',slot:'tree',angle:'mirror',name:'Little pine',local:'Jelkica, bor',price:180,perks:{tips:.06},
    about:'Hangs from the mirror. The cab smells of a forest, and only of a forest.'},
  {id:'trees',category:'cabin',slot:'tree',angle:'mirror',name:'Bunch of pines',local:'Tri jelkice',price:650,perks:{tips:.1},
    about:'Pine, vanilla and new car, all at once. Riders remember it.'},
  {id:'deodorant',category:'cabin',angle:'dash',name:'Deodorant',local:'Dezodorans',price:150,perks:{tips:.04},
    about:'For the driver. Hour ten of a shift is no joke.'},
  {id:'smokes',category:'cabin',angle:'dash',name:'Better cigarettes',local:'Bolje cigarete',price:350,perks:{tips:.05},
    about:'Slim, brown and imported. Smells less like a bus station.'},
  {id:'dice',category:'cabin',angle:'mirror',name:'Fuzzy dice',local:'Plišane kockice',price:300,perks:{tips:.04},
    about:'They swing through the corners. Double six, always.'},
  {id:'dog',category:'cabin',angle:'dash',name:'Nodding dog',local:'Kuca klimavac',price:450,perks:{tips:.05},
    about:'Agrees with everything the rider says.'},
  {id:'icon',category:'cabin',angle:'middle',name:'Icon of Saint Nicholas',local:'Ikona Svetog Nikole',price:400,perks:{tips:.05},
    about:'He looks after travellers. In this traffic he works overtime.'},
  {id:'cross',category:'cabin',angle:'mirror',name:'Hanging cross',local:'Krst na brojanici',price:250,perks:{tips:.04},
    about:'A gold cross on a knotted black prayer rope. Hangs from the mirror, next to whatever else is there.'},
  {id:'leopard',category:'cabin',angle:'seats',name:'Leopard seat covers',local:'Leopard presvlake',price:1300,perks:{tips:.08},
    about:'Pure polyester. Nobody has ever complained.'},

  {id:'beacon',category:'show',angle:'roof',name:'“Police” light',local:'Rotacija',price:7500,
    about:'A blue rotating lamp with a magnet. Switch it on and traffic ahead moves over. Do not ask where it came from.'},
  {id:'neon',category:'show',angle:'side',name:'Underglow',local:'Neon ispod auta',price:2600,perks:{tips:.07},
    about:'Violet light on the road under the sills. The nineties never left.'},
  {id:'fake-taxi',category:'show',angle:'rear',name:'FAKE TAXI sticker',local:'Nalepnica',price:100,
    about:'Does nothing at all. The meter is real, though.'},

  {id:'know-gossip',category:'talk',subject:'gossip',permanent:true,angle:'seats',name:'Gossip',local:'Tračevi',price:500,
    about:'A stack of old magazines from the hairdresser’s. Who, with whom, and in whose car.'},
  {id:'know-football',category:'talk',subject:'football',permanent:true,angle:'seats',name:'Football',local:'Fudbal',price:600,
    about:'How to explain every defeat. The referee features heavily.'},
  {id:'know-medicine',category:'talk',subject:'medicine',permanent:true,angle:'seats',name:'Medicine',local:'Medicina',price:700,
    about:'Draughts, rakija and grandmothers. No diploma, but nobody has asked for one.'},
  {id:'know-politics',category:'talk',subject:'politics',permanent:true,angle:'seats',name:'Politics',local:'Politika',price:800,
    about:'Agree with everyone, promise nothing. Works in a taxi too.'},
  {id:'know-conspiracy',category:'talk',subject:'conspiracy',permanent:true,angle:'seats',name:'Conspiracy theories',local:'Teorije zavere',price:900,
    about:'Who has the button for the traffic lights, and where the metro really is. You did not hear it from Žika.'},
  {id:'know-law',category:'talk',subject:'law',permanent:true,angle:'seats',name:'Law',local:'Pravo',price:1000,
    about:'Three semesters, second-hand. Enough for fences, landlords and parking fines.'},
  {id:'know-theology',category:'talk',subject:'theology',permanent:true,angle:'seats',name:'Theology',local:'Teologija',price:1200,
    about:'Which saint does parking, and whether swearing on Gazela counts. For the longer rides.'},

  {id:'rakija',category:'drinks',supply:'rakija',angle:'side',name:'Šljivovica',local:'Domaća, od strica',price:150,
    about:'Plum brandy from somebody’s uncle. The car goes 10% faster for a minute.'},
  {id:'coffee',category:'drinks',supply:'coffee',angle:'side',name:'Turkish coffee',local:'Domaća kafa',price:90,
    about:'Strong enough to stand a spoon in. Steering is 8% sharper for a minute and a half.'},
  {id:'treat',category:'drinks',supply:'treat',angle:'side',name:'Ratluk for the rider',local:'Ratluk i voda',price:60,
    about:'Rose lokum and a glass of water. 25% better chance of a big tip on this ride.'}
]
const byId=new Map(items.map(i=>[i.id,i]))
export const itemOf=(id:string)=>byId.get(id)

// The yard behind the shop. Žika takes the driver's car for part of the
// price, so each step up costs about as much as the last one did.
export const cars:readonly (Item&{car:CarId})[]=[
  {id:'car-yugo',car:'yugo',category:'cars',angle:'car',class:'Classic',name:'Yugo 45',local:'Zastava Yugo 45',price:2500,
    about:'The one it all started with. Nobody has ever stolen one twice.'},
  {id:'car-octavia',car:'octavia',category:'cars',angle:'car',class:'Classic',name:'Škoda Octavia',local:'Škoda Oktavija, prva serija',price:6500,
    perks:{fare:.05,tips:.02,torque:.25,gearing:.96,gears:1,drag:.92,grip:.04,brakes:1.08,antiRoll:1.15,armour:.1,tank:18},
    about:'Half the rank at the bus station drives one. 480,000 km, first owner, so he says.'},
  {id:'car-cactus',car:'cactus',category:'cars',angle:'car',class:'City',name:'Citroën C4 Cactus',local:'Citroën C4 Cactus',price:8500,
    perks:{fare:.08,tips:.04,torque:.35,gearing:.94,gears:1,drag:.94,grip:.05,brakes:1.12,rough:.3,spring:.85,armour:.35,tank:13,traction:1},
    about:'Air cushions on the doors, for Belgrade parking. Rides over tram tracks like a sofa.'},
  {id:'car-p408',car:'p408',category:'cars',angle:'car',class:'City',name:'Peugeot 408',local:'Peugeot 408 fastback',price:12000,
    perks:{fare:.13,tips:.06,torque:.6,gearing:.9,gears:4,drag:.84,grip:.09,steer:.03,brakes:1.17,shift:.7,antiRoll:1.25,armour:.2,tank:20,traction:1},
    about:'Claws in front, claws behind. Riders ask if it is electric. Say yes.'},
  {id:'car-rav4',car:'rav4',category:'cars',angle:'car',class:'Comfort',name:'Toyota RAV4',local:'Toyota RAV4 hibrid',price:18000,
    perks:{fare:.2,tips:.08,torque:.7,gearing:.9,gears:2,drag:.96,grip:.08,wet:.7,brakes:1.17,rough:.5,shift:.5,antiRoll:1.2,armour:.5,tank:23,traction:1},
    about:'Kerbs, cobbles, Karaburma after rain. It does not notice any of them.'},
  {id:'car-giulia',car:'giulia',category:'cars',angle:'car',class:'Comfort',name:'Alfa Romeo Giulia',local:'Alfa Romeo Giulia',price:22000,
    perks:{fare:.22,tips:.1,torque:1.15,gearing:.85,gears:4,drag:.86,grip:.17,steer:.08,brakes:1.28,shift:.45,antiRoll:1.6,armour:.25,tank:26,traction:1},
    about:'You will take the long way round Kalemegdan just to hear it. The rider pays by the metre.'},
  {id:'car-a6',car:'a6',category:'cars',angle:'car',class:'Premium',name:'Audi A6',local:'Audi A6',price:32000,
    perks:{fare:.33,tips:.16,torque:1.1,gearing:.83,gears:3,drag:.85,grip:.15,wet:.75,brakes:1.28,shift:.4,antiRoll:1.45,armour:.35,tank:41,traction:1},
    about:'Government plates used to be on it. Do not look in the glovebox.'},
  {id:'car-eclass',car:'eclass',category:'cars',angle:'car',class:'Premium',name:'Mercedes-Benz E-Class',local:'Mercedes E-klasa',price:36000,
    perks:{fare:.4,tips:.2,torque:1.05,gearing:.83,gears:5,drag:.88,grip:.14,rolling:.85,brakes:1.28,shift:.4,antiRoll:1.35,armour:.45,tank:34,traction:1},
    about:'The taxi every other taxi wants to be. Riders sit in the back and lower their voices.'}
]
export const carOf=(id:string)=>cars.find(c=>c.car===id)
/** Forward gears of a car. */
export const gearsOf=(id:string)=>4+(carOf(id)?.perks?.gears??0)
/** Everything on the shelves, for the shop window. */
export const catalogue:readonly Item[]=[...cars,...items]
/** What Žika gives for a car, in perfect condition. */
export const tradeShare=.6


const multiplied=['wet','rolling','shift','antiRoll','spring','drag','gearing','brakes'] as const
/** Nobody tips on every ride. */
export const bestChance=.9
export function perksOf(fitted:readonly string[],car='yugo'):Perks{
  const sum:Perks={tips:0,grip:1,wet:1,rolling:1,steer:1,shift:1,torque:1,downforce:0,antiRoll:1,spring:1,rough:0,lift:0,armour:0,nitro:0,tank:0,cheaper:0,
    drag:1,gearing:1,gears:4,brakes:1,traction:0,fare:0}
  for(const p of [carOf(car)?.perks,...fitted.map(id=>itemOf(id)?.perks)]){
    if(!p)continue
    for(const [k,v] of Object.entries(p) as [keyof Perks,number][]){
      if((multiplied as readonly string[]).includes(k))sum[k]*=v
      else sum[k]+=v
    }
  }
  sum.tips=Math.min(bestChance,sum.tips)
  return sum
}
/** The parts on the car after this one is put on or taken off. */
export function refit(fitted:readonly string[],id:string,on:boolean){
  const slot=itemOf(id)?.slot
  const rest=fitted.filter(k=>k!==id&&!(on&&slot&&itemOf(k)?.slot===slot))
  return on?[...rest,id]:rest
}

/** What the running gear needs to know, with whatever the driver has drunk. */
export function setupOf(p:Perks,rakija=false,coffee=false):Setup{
  return {grip:p.grip,wet:p.wet,rolling:p.rolling,steer:p.steer+(coffee?.08:0),shift:p.shift,
    // A tenth more speed against the air needs a third more power. Share it
    // between a keener engine and a slipperier car.
    torque:p.torque*(rakija?1.25:1),drag:p.drag*(rakija?.82:1),
    downforce:p.downforce,antiRoll:p.antiRoll,spring:p.spring,rough:Math.min(.8,p.rough),
    gearing:p.gearing,gears:p.gears,brakes:p.brakes,traction:p.traction}
}

const pct=(n:number)=>Math.round(n*100)+'%'
/** What a part does, in the few words that fit on its label. */
export function perkLabels(item:Item):string[]{
  if(item.supply)return [{rakija:'+10% speed · '+rakijaSeconds+' s',coffee:'+8% steering · '+coffeeSeconds+' s',treat:'+'+pct(treatChance)+' tip chance · 1 ride',life:'Drive on after a wreck'}[item.supply]]
  if(item.refill)return ['Fills the bottle','40 RSD a second']
  if(item.subject)return ['+'+pct(rapportGain)+' tip chance when it comes up']
  if(item.colour)return ['Full respray']
  if(item.car){
    const p=item.perks
    if(!p)return ['Where everyone starts']
    return ['+'+pct(p.fare!)+' fares','+'+pct(p.tips!)+' tips','+'+pct(p.torque!)+' pull',gearsOf(item.car)+' gears']
  }
  const p=item.perks??{},out:string[]=[]
  if(p.tips)out.push('+'+pct(p.tips)+' tip chance')
  if(p.grip)out.push('+'+pct(p.grip)+' grip')
  if(p.rolling)out.push('−'+pct(1-p.rolling)+' rolling drag')
  if(p.wet)out.push(p.wet<1?'−'+pct(1-p.wet)+' rain slip':'+'+pct(p.wet-1)+' rain slip')
  if(p.antiRoll)out.push('Less body roll')
  if(p.rough)out.push('+'+pct(p.rough)+' hold on cobbles')
  if(p.steer)out.push('+'+pct(p.steer)+' steering')
  if(p.shift)out.push(pct(1-p.shift)+' quicker shifts')
  if(p.torque)out.push('+'+pct(p.torque)+' pull')
  if(p.nitro)out.push('+'+p.nitro+' s nitro')
  if(p.tank)out.push('+'+p.tank+' L tank')
  if(p.cheaper)out.push('−'+p.cheaper+' RSD a litre')
  if(p.downforce)out.push(p.downforce<.5?'Some downforce':p.downforce<1?'More downforce':'Most downforce')
  if(p.armour)out.push('+'+pct(p.armour)+' body strength')
  if(item.id==='beacon')out.push('Traffic moves over')
  if(!out.length)out.push('Just for fun')
  return out
}
