import type {Destination} from './navigation'
import {dist,inside,onMap,read,type Roads,type XZ} from './geo'
import {landmarks} from './landmarks'
import {stops} from './taxi/stops'

// Arrival points are chosen on a street with a view of each landmark.
// The exact curb lane and ground elevation are resolved from the road graph.
const pick=(title:string,detail:string,x:number,z:number,heading:number,alias=''):Destination=>({title,detail,x,z,heading,alias,landmark:true})
function curb(id:string,title?:string,alias=''){
  const p=stops.find(a=>a.id===id)!
  return pick(title||p.title,p.district+' · '+p.street,p.x,p.z,p.heading,alias)
}
// Curb points for the street guide and the map search. Each resolves to a
// driveable lane through Roads.place, even on divided boulevards.
export const streetStarts=new Map<string,Destination>([
  ['kolarceva',pick('Kolarčeva','Trg republike · Terazije',38.2,-595.4,.36,'Beogradski sat Naumović Lindt')],
  ['makedonska',pick('Makedonska','Dom omladine · Trg Politika',210.08,-632.25,1.72,'Radio Beograd Grmeč Radio česma')],
  ['francuska',pick('Francuska','Trg republike · Skadarlija',104.825,-761.83,.85,'Bioskop Balkan Dom vojske')],
  ['nusiceva',pick('Nušićeva','Centar · Dečanska',259.7,-522.15,.98,'Nusiceva')],
  ['vasina',pick('Vasina','Vase Čarapića · Trg republike',2.87,-771.58,-.73,'Vase Čarapića Delfi Lutrija Štark')],
  ['studenti',pick('Studentski trg','Rektorat · Kolarac',-161.02,-951.36,-.8,'Kapetan Mišino zdanje plato Square Nine')],
  ['prolaz',pick('Prolaz kroz PMF','Studentski trg 12–16 · od Simine',-17.62,-1065.3,-2.34,'Hemijski Matematički fakultet Akademski park tunel')],
  ['uzun',pick('Uzun Mirkova','Kinoteka · Rajićeva',-305.25,-1082.43,-.8,'Stara Realka Etnografski muzej Pariska 22')],
  ['petar',pick('Kralja Petra','Dorćol · Od Uzun Mirkove',-343,-1149,.766,'Crna Ovca Parfimerija Sava Luff')],
  ['dorcol',pick('Dubrovačka','Dorćol · Dubrovačka 6a',62,-1591,.645,'Dubrovačka Dorcol apartments')],
  ['dusan',pick('Cara Dušana','Dorćol · Kralja Petra',-29.192,-1509.945,2.236,'Žitarski dom Greenet Dunav')],
  ['merkator',pick('Novi Merkator','Novi Beograd · Blok 30',-3527.85,-1112.7,.58,'Mercator centar')],
  ['umetnosti',pick('Bulevar umetnosti','Novi Beograd · Blok 29',-3658,-907,.57,'Umetnosti 27')],
  ['zorana',pick('Bulevar Zorana Đinđića','Novi Beograd · Blok 32',-3648.1,-1050.7,2.15,'Zorana Djindjica Comtrade')],
  ['pupin',pick('Bulevar Mihajla Pupina','Novi Beograd · YU Biznis Centar',-3510,-1450,2.13,'Yu poslovni centar Zijin')],
  ['savamala',pick('Karađorđeva','Savamala · Ispod Brankovog mosta',-720.2,-545.3,-.407,'Karadjordjeva Crnogorska Savski kej Brankov most podvožnjak')],
  ['gagarina',pick('Jurija Gagarina','Novi Beograd · Belvil i Delta City',-4048.11,625.76,-1.51,'Jurija Gagarina Belville Blok 67 Delta Siti A Blok Jedro')],
  ['maxi',pick('Bulevar Vudroa Vilsona','Maxi Go · Slatko Srce',-764.78,612.16,-2.499,'market supermarket waterfront')],
  ['neznanog-junaka',pick('Neznanog junaka','Dedinje · Kružni tok',-72.5,3683,-.8,'RTV Pink Dedinje Maxi')],
  ['pozeska',pick('Požeška','Banovo brdo · Jugoplastika',-3628.77,3668.87,.416,'Jugoplastika Požeška 67a')],
  ['kaplari',pick('Šest kaplara','Novi Beograd · Blok 21',-2024.59,-505.14,-2.568,'Milentija Popovića Ušće')],
])
export const drives=[
  pick('Narodna skupština','Trg Nikole Pašića',319,-186,2.33,'parliament national assembly skupstina'),
  pick('Trg republike','Stari grad',39,-589,0,'republic square national museum pozorište'),
  pick('Hram Svetog Save','Vračar',567,1234,1.62,'temple church saint sava'),
  pick('Brankov most','Sava',-1238,-516,1.5,"Branko's bridge"),
  pick('Beograd na vodi','Savski venac',-725,478,3.28,'belgrade waterfront kula beograd galerija'),
  pick('Terazije','Hotel Moskva',46,-461,3,'moscow hotel terazijska česma'),
  pick('Slavija','Bulevar oslobođenja',499,943,0,'fountain fontana trg slavija'),
  pick('Genex','Novi Beograd',-4205,-962,5.23,'geneks western gate zapadna kapija'),
  pick('Kalemegdan','Pariska',-504,-1165,3.88,'fortress pobednik savska kapija'),
  pick('Most na Adi','Ada Ciganlija',-2785,1005,2.98,'ada bridge'),
  curb('banovo','Banovo brdo','Požeška pijaca Čukarica'),
  pick('Beogradska arena','Novi Beograd',-3003,-674,5.28,'štark stark arena'),
  pick('Beograđanka','Kralja Milana',214,293,1.3,'palata beograd'),
  pick('Terazijski tunel','Zeleni venac',-121,-457,1.5,'terazije tunnel'),
  pick('Vukov spomenik','Zvezdara',1386,549,.83,'vuk karadzic'),
  curb('bogoslovija','Bogoslovija','Toblerone'),
  pick('Most Gazela','Sava',-1793,614,2.2,'highway bridge gazelle'),
  pick('Tašmajdan','Bulevar kralja Aleksandra',610,58,5.39,'sveti marko park post office'),
  pick('Sava centar','Novi Beograd',-2337,177,1.68,'sava center'),
  curb('dorcol-plac','Dorćol','dorcol platz plac donji dorcol'),
  curb('genex','Novi Beograd','New Belgrade NBG'),
  curb('ada-mall'),curb('roda'),curb('pionir',undefined,'Pionir'),
  curb('stara-karaburma','Karaburma','Stara Karaburma'),
  curb('blok-45','Blok 45'),curb('blok-70','Blok 70'),
  curb('piramida'),curb('bas',undefined,'BAS Blok 42'),
  curb('tesla','Muzej Nikole Tesle','Vračar Tesla Museum'),
  curb('marakana',undefined,'Marakana crvena zvezda'),
  curb('autokomanda'),curb('vozdovac','Voždovac','pijaca'),
  curb('srbija'),curb('kalenic','Vračar','Kalenić pijaca'),
  curb('olimp','Zvezdara','SC Olimp sportski centar'),curb('cvetko',undefined,'Cvetko pijaca Zvezdara'),
  curb('opservatorija',undefined,'Volgina Zvezdarska šuma observatory'),
  curb('kbc-zvezdara'),curb('zvezdara-teatar'),curb('ustanicka'),
  curb('konjarnik','Konjarnik','Pijaca Konjarnik'),
  curb('mirijevski-venac','Mirijevo','Mirijevski venac'),curb('mirijevo'),curb('pijaca-mirijevo'),curb('mirijevo-4'),
  curb('mali-mokri-lug','Mali Mokri Lug','MML ambulanta Bosanska'),curb('mml-crkva',undefined,'Svetog Trifuna'),curb('dragojlo'),
  curb('kaludjerica','Kaluđerica','Kaluderica centar'),curb('pijaca-kaludjerica'),
  curb('dz-kaludjerica'),curb('kaludjerica-okretnica'),
  curb('magistrat','Zemun','Magistratski trg'),curb('gardos',undefined,'Milenijumska kula Kula Gardoš'),
  curb('gimnazija'),curb('z-pijaca'),curb('zemunski-kej',undefined,'Zemunski kej'),curb('saran'),
  curb('muhar'),curb('kbc-zemun'),curb('stadion-zemun'),curb('dz-zemun'),curb('teleoptik'),
  curb('zemun-stanica'),curb('galenika'),curb('altina'),
  curb('rakovica','Rakovica','Opština Rakovica'),curb('stanica-rakovica'),curb('dz-rakovica'),
  curb('vidikovac','Vidikovac','Pijaca Vidikovac'),curb('tc-vidikovac'),curb('miljakovac'),
  curb('kanarevo','Kanarevo brdo'),curb('knezevac'),curb('labudovo'),curb('petlovo','Petlovo brdo'),
  curb('medakovic','Medaković','Medak III pijaca'),curb('medakovic-2'),curb('stadion',undefined,'Zaplanjska FK Voždovac'),
  curb('brace-jerkovic','Braće Jerković'),curb('stepa'),curb('veliki-mokri-lug','Veliki Mokri Lug','VML'),curb('vml-okretnica'),
  curb('banjica'),curb('pijaca-banjica','Banjica','Pijaca Banjica'),curb('kumodraz','Kumodraž'),
  curb('kumodraz-2'),curb('jajinci'),curb('spomen-park'),curb('dedinje'),curb('stari-kosutnjak'),
  curb('zarkovo','Žarkovo'),curb('hala-zarkovo'),curb('kosutnjak','Košutnjak','Bazeni'),curb('filmski'),
  curb('bele-vode','Bele vode'),curb('cerak'),
  pick('Ada Ciganlija','Kameni grad · Glavni ulaz',-3489.16,2396.51,.0114,'kameni grad Ada ulaz'),
  pick('Savsko jezero','Ada Ciganlija · Vidikovac',-3504.18,2416.97,-2.98,'gejzir Ada pontoni lake'),
  pick('Plaža Ada','Severna obala · Druga kuća',-4332.92,2336.26,-1.884,'ada plaza beach'),
  pick('Makiška strana','Savsko jezero · Obrenovački drum',-5992.65,3358.51,-2.164,'Makiš Ada'),
  pick('Ada · Zapadna brana','Savsko jezero',-6861.15,3646.11,2.494,'ada brana taložnik'),
  curb('kc-cukarica',undefined,'teatar na brdu'),
  pick('Opština Čukarica','Šumadijski trg',-3492.91,3040.61,-2.085,'pošta čukarica'),
  ...streetStarts.values(),
]
// Navigate to the public departures lane, not the centre of the terminal.
export const airport=pick('Aerodrom Nikola Tesla','Departures · Surčin',-13366.1,-1120.8,-.574)
const surcin=pick('Surčin','Vojvođanska',-15004,2110,1.33)
export const mapDestinations=[airport,...drives,surcin]

const alphabet='абвгдђежзијклљмнњопрстћуфхцчџш'
const latin='a b v g d dj e z z i j k l lj m n nj o p r s t c u f h c c dz s'.split(' ')
export const clean=(s:string)=>s.toLowerCase().replace(/[а-яђјљњћџ]/g,c=>latin[alphabet.indexOf(c)]||c)
 .replaceAll('đ','dj').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim()
type RecordIndex={value:Destination,key:string}
type RawPlace=[string,string,number,number]
export class PlaceBook {
 private primary:RecordIndex[]=[]
 private entries:RawPlace[]=[]
 private keys:string[]=[]
 private loading?:Promise<void>
 constructor(roads:Roads){
   const groups=new Map<string,{x:number,z:number}[]>(),beyond:typeof groups=new Map()
   const add=(value:Destination)=>{
     if(onMap(value.x,value.z,26))this.primary.push({value,key:clean(value.title+' '+(value.alias||''))})
   }
   mapDestinations.forEach(add)
   for(const key of ['airport','beg','belgrade airport','nikola tesla airport','belgrade nikola tesla airport'])
     this.primary.push({value:airport,key})
   for(const lm of landmarks){
     if(mapDestinations.some(p=>p.title===lm.name))continue
     add({title:lm.name,detail:'Landmark',x:lm.x,z:lm.z,landmark:true})
   }
   for(const r of roads.roads){
     if(!r.name||r.points.length<2)continue
     const center=r.points[r.points.length>>1]
     if(!onMap(center.x,center.z,26))continue
     const list=inside(center.x,center.z,26)?groups:beyond
     if(!list.has(r.name))list.set(r.name,[])
     list.get(r.name)!.push(center)
   }
   // A street that reaches the detailed area is listed there. One that does not
   // is on the old map alone.
   for(const [title,points] of beyond)if(!groups.has(title))groups.set(title,points)
   for(const [title,points] of groups){
     const x=points.reduce((a,b)=>a+b.x,0)/points.length,z=points.reduce((a,b)=>a+b.z,0)/points.length
     const node=points.reduce((a,b)=>dist(a,{x,z})<dist(b,{x,z})?a:b)
     add({title,detail:'Street',x:node.x,z:node.z})
   }
 }
 load(){
   return this.loading??=this.index('places').then(()=>{
     // The old map's addresses join the search once they arrive. The city's
     // own do not wait for them.
     this.index('places-old').catch(console.warn)
   })
 }
 private async index(file:string){
   const entries=await read<RawPlace[]>('./map/'+file+'.bg'),keys:string[]=[]
   while(keys.length<entries.length){
     const end=Math.min(keys.length+7200,entries.length)
     for(let i=keys.length;i<end;i++)keys.push(clean(entries[i][0]))
     await new Promise<void>(resolve=>setTimeout(resolve,0))
   }
   this.keys=this.keys.concat(keys);this.entries=this.entries.concat(entries)
 }
 search(query:string,from:XZ){
   const key=clean(query).replace(/^ul(ica)? /,'')
   if(!key)return mapDestinations
   const exactNumber=/\d$/.test(key)
   const results:{dest:Destination,rank:number}[]=[]
   const add=(k:string,record:RawPlace|undefined,primary?:Destination)=>{
     const at=k.indexOf(key)
     if(at<0||at>0&&key.length<2)return
     const x=primary?primary.x:record![2],z=primary?primary.z:record![3]
     const tag=primary?.detail??record![1]
     const exact=k===key||!!primary?.alias&&clean(primary.title)===key
     // A long set of aliases must not penalise an exact street title.
     const rank=(at?8+Math.min(9,at*.42):0)+(exact?0:4+Math.min(.85,(k.length-key.length)*.045))
       +(primary?.landmark?-2.2:primary?-1.4:tag==='Address'?(exactNumber?-.35:1.5):.2)
       +Math.min(2,Math.hypot(from.x-x,from.z-z)/4500)+(inside(x,z)?0:2.5)
     if(results.length>=16&&rank>=results[results.length-1].rank)return
     const dest=primary??{title:record![0],detail:tag,x,z}
     if(results.some(r=>r.dest.title.toLowerCase()===dest.title.toLowerCase()&&dist(r.dest,dest)<225))return
     results.push({dest,rank})
     results.sort((a,b)=>a.rank-b.rank)
     if(results.length>16)results.pop()
   }
   for(const r of this.primary)add(r.key,undefined,r.value)
   if(key.length>1)for(let i=0;i<this.entries.length;i++)if(this.keys[i].includes(key))add(this.keys[i],this.entries[i])
   return results.map(v=>v.dest)
 }
}
