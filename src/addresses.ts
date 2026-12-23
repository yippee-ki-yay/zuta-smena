// Hand-authored facade corrections keyed by the buildings in the source extract.
// Captured attributes affect the exterior mesh, including how individual tower bays are laid out.
// A negative id denotes an OSM multipolygon relation.
export interface Address {
  name:string; section:number; height:number; tint:number; roof?:boolean
  bay?:number; cornice?:boolean; ribs?:boolean; board?:string
}
export const addresses:Record<number,Address>={
  // The converted river warehouse hosts mapped restaurant frontages.
  38575551:{name:'Beton hala, Karađorđeva 2–4',section:10,height:5.9,tint:0xd4d3cf,roof:false,bay:7.8},
  393244051:{name:'TLD, Bulevar kralja Aleksandra 18',section:8,height:32.1,tint:0xd5ebff,roof:false,ribs:true,bay:7.5},
  192616479:{name:'Pelivan, Bulevar kralja Aleksandra 20',section:3,height:22.4,tint:0xf3ebe1,cornice:true},
  192616478:{name:'Ambasada Češke Republike',section:0,height:17.4,tint:0xfff2da,cornice:true,bay:10.4},
  192616480:{name:'Bulevar kralja Aleksandra 24',section:7,height:26,tint:0xfae8db,roof:false},
  192616481:{name:'Zadužbina Dragoljuba Marinkovića',section:0,height:20.5,tint:0xfff7ea,roof:true},
  192616494:{name:'Bulevar kralja Aleksandra 17',section:3,height:24.1,tint:0xf5eff1,cornice:true},
  393248146:{name:'Hotel Excelsior',section:3,height:26.1,tint:0xfff5ed,board:'MERCURE',cornice:true},
  192619089:{name:'Dom inženjera Srbije',section:4,height:22.6,tint:0xe9dbd2,roof:false},
  393068122:{name:'Agrarna banka',section:3,height:23.3,tint:0xf0e8de,cornice:true,ribs:true,bay:10.1},
  391994940:{name:'Trg Nikole Pašića 6',section:4,height:22.5,tint:0xe9e8df,roof:false},
  391994941:{name:'Trg Nikole Pašića 8',section:9,height:24.8,tint:0xefecdf,roof:false},
  812582412:{name:'Trg Nikole Pašića 10',section:9,height:25,tint:0xc3d8de,roof:false},
  391994942:{name:'Trg Nikole Pašića 12',section:9,height:24.5,tint:0xefdccc,roof:false},
  391994933:{name:'Dragoslava Jovanovića 13',section:8,height:23.8,tint:0xbcdbde,roof:false},
  39679534:{name:'Novi dvor',section:0,height:20,tint:0xffeedc,roof:true,cornice:true},
  389518634:{name:'Stari dvor',section:0,height:21.1,tint:0xf6f4e9,roof:true,cornice:true,ribs:true},
  393169170:{name:'Dom sindikata',section:9,height:34.6,tint:0xfff3e9,roof:false,board:'mts Dvorana',bay:8.8,ribs:true},
  391994937:{name:'Igumanova palata',section:4,height:24.8,tint:0xfff4e0,roof:false,ribs:true,cornice:true},
  391994938:{name:'Asikuracioni Đenerali',section:3,height:24,tint:0xf9e9d4,roof:false},
  391994936:{name:'Smederevska banka',section:0,height:21.8,tint:0xfff1eb,cornice:true},
  391994948:{name:'Palata Anker',section:0,height:15.4,tint:0xffe5b9,roof:true,cornice:true},
  391994949:{name:'Palata Atina',section:2,height:14.8,tint:0xffefe0,roof:true,cornice:true},
  392696060:{name:'Krsmanovićeva kuća',section:0,height:7.35,tint:0xffefdc,cornice:true,roof:true},
  393169169:{name:'Palata Penzionog fonda',section:4,height:27.5,tint:0xf7f4ee,roof:false,cornice:true},
  393169144:{name:'Robna kuća Beograd',section:9,height:37.3,tint:0xd3d0cb,roof:false,ribs:true},
  393169146:{name:'Hotel Kasina',section:0,height:27,tint:0xf8e7ce,roof:true,board:'KASINA'},
  393501870:{name:'Hotel Balkan',section:3,height:29.5,tint:0xf8efe5,roof:false,board:'BALKAN'},
  38539633:{name:'Palata Batinjol',section:3,height:26.8,tint:0xfff4e3,cornice:true},
  295686327:{name:'Hempro',section:9,height:28.5,tint:0xdee5eb,roof:false},
  295686325:{name:'Hotel Lumière',section:8,height:39.2,tint:0xddddeb,roof:false},
  169469883:{name:'Palata Albanija',section:4,height:53,tint:0xf5f0df,ribs:true,roof:false,bay:8.35},
  169469875:{name:'Dom štampe',section:9,height:36.6,tint:0xd7d6cb,roof:false,bay:6.3},
  23067279:{name:'Narodni muzej Srbije',section:0,height:21.8,tint:0xfad6b8,cornice:true,roof:true},
  39701812:{name:'Narodno pozorište',section:0,height:22.4,tint:0xfff7ef,roof:true,cornice:true},
  23070171:{name:'Ruski car',section:0,height:21.1,tint:0xfff0d4,roof:true,cornice:true},
  170353929:{name:'Palata Riunione',section:3,height:30.5,tint:0xe8e5dc,cornice:true,roof:false},
  170353928:{name:'Geca Kon',section:3,height:19.7,tint:0xf9f0e7,cornice:true},
  90624665:{name:'Courtyard Belgrade City Center',section:8,height:28.8,tint:0xd4dbe9,ribs:true,roof:false},
  392696979:{name:'B2 Balkanska',section:8,height:24.1,tint:0xdce7ee,roof:false,ribs:true},
  96940978:{name:'Centar No. 1',section:0,height:25.2,tint:0xfdf5ec,roof:true,cornice:true}
}
const brands:[RegExp,string,string,string?][]=[
  [/pelivan/i,'#faf4dc','#723025','ПЕЛИВАН'],[/poslastičar/i,'#523539','#f6d08c'],
  [/raiffeisen/i,'#ffdc05','#151410','Raiffeisen banka'],[/^aik\b/i,'#faf9f4','#16614d','AIK Bank'],
  [/alta bank/i,'#005152','#fffdf3','ALTA banka'],[/banca intesa|intesa/i,'#ec7327','#fffdf3','Banca Intesa'],
  [/otp banka/i,'#5ba531','#ffffff','otp banka'],[/nlb|komercijalna banka/i,'#412678','#ffffff','NLB Komercijalna banka'],
  [/addiko/i,'#d91d33','#fff','Addiko Bank'],[/erste/i,'#163b7a','#ffffff','ERSTE Bank'],
  [/unicredit/i,'#fbfbf4','#b62721','UniCredit Bank'],[/poštanska/i,'#143679','#ffdd00'],
  [/^pošta|\d{5} beograd/i,'#ffd020','#1a3059','ПОШТА'],[/menjačnica|menjačnice/i,'#ffcd2b','#13294c'],
  [/skroz dobra/i,'#85261c','#fff5dc','SKROZ DOBRA PEKARA'],[/^hleb/i,'#571e1c','#fff5dc'],
  [/lilly/i,'#f8f3ed','#2c5b94','Lilly'],[/^dm\b/i,'#fffaf1','#263d7a','dm'],[/benu/i,'#128571','#f4fdf9','BENU Apoteka'],
  [/apoteka|maelia|beovid/i,'#fcfaf5','#16885d'],[/^idea\b/i,'#e52620','#fff','IDEA'],[/maxi/i,'#ce1b31','#fff','MAXI'],
  [/aroma/i,'#731528','#fff','Aroma'],[/moj kiosk/i,'#d4241c','#fff','Moj KIOSK'],[/vulkan/i,'#9c1523','#fff','VULKAN'],
  [/mts\b/i,'#e12736','#fff'],[/yettel/i,'#001f38','#d5e700','Yettel'],[/^a1\b/i,'#e93528','#fff','A1'],
  [/starbaks|starbucks/i,'#164738','#f6fbf4','STARBUCKS'],[/mcdonald/i,'#21342b','#ffcb1d',"McDonald's"],
  [/^kafeterija/i,'#191e1e','#fff1d8','KAFETERIJA'],[/greenet/i,'#234125','#f7f6eb','Greenet'],
  [/burger|burrito/i,'#bf3528','#f7f2d2'],[/deichmann/i,'#179343','#fff','DEICHMANN'],
  [/zar[aа]$|max mara|^ovs$|massimo|dutti|^mango$|^reserved$/i,'#f4f0e9','#191c1d'],
  [/tudors|fly london|barbosa|^luna$|^rieker$/i,'#1c2027','#fff9ef'],
  [/telekom|mts dvorana/i,'#d5262f','#fff'],[/air serbia/i,'#203a71','#fff','AIR SERBIA'],
  [/^nis\b|gazprom/i,'#174873','#fff'],[/^lukoil/i,'#d02c21','#fff'],
  [/pozorište/i,'#171717','#eec797','ПОЗОРИШТЕ НА ТЕРАЗИЈАМА'],
]
export function livery(label:string,kind:number):[string,string,string]{
  for(const [re,bg,fg,nm] of brands)if(re.test(label))return[bg,fg,nm||label]
  const bg=['#852d27','#e5ede6','#173e37','#1d4670','#272629','#6d201b','#22334d','#171918','#ebebe6'][kind]||'#253447'
  return [bg,kind===1?'#108164':kind===8?'#1b2940':kind===2||kind===6?'#efd39e':'#fffaef',label]
}
