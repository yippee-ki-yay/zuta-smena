/** A side on the coupon. The names are bent on purpose: anyone who follows
 * football knows who is meant, and no real club plays these games. Two plain
 * colours stand in for a crest. */
export interface Club{name:string;short:string;colours:[string,string];strength:number}
export interface League{name:string;clubs:readonly Club[];games:number}
const club=(name:string,short:string,a:string,b:string,strength:number):Club=>({name,short,colours:[a,b],strength})

export const zvezdica=club('Crvena Zvezdica','Zvezdica','#d8232f','#ffffff',84)
export const partizanac=club('Partizanac','Partizanac','#17181a','#ffffff',78)
export const leagues:readonly League[]=[
  {name:'Super Ligica',games:2,clubs:[
    zvezdica,partizanac,
    club('Vojvodinka','Vojvodinka','#d8232f','#ffffff',70),
    club('Čukarica Hill','Čukarica','#17181a','#ffffff',67),
    club('Bačka Topolica','Topolica','#1f5fc4','#ffffff',69),
    club('Radnik Niš','Radnik','#d8232f','#ffffff',61),
    club('Novi Bazar','N. Bazar','#1f5fc4','#ffffff',63),
    club('OFK Beograđanin','Beograđanin','#3f8fe0','#ffffff',62),
    club('Napred Kruševac','Napred','#d8232f','#17181a',57),
    club('Spartak Subota','Subota','#1f5fc4','#ffffff',56)
  ]},
  {name:'Premijer Ligica',games:2,clubs:[
    club('Manchester Untied','Untied','#d8232f','#ffd23c',80),
    club('Manchester Siti','Siti','#7cc4ee','#ffffff',89),
    club('Liverpooly','Liverpooly','#c01727','#ffffff',88),
    club('Arsenalo','Arsenalo','#e02a30','#ffffff',89),
    club('Chelski','Chelski','#1c45b4','#ffffff',83),
    club('Tottenham Hotspurs','Hotspurs','#ffffff','#1a2450',79),
    club('Newcastle Untied','Newcastle','#17181a','#ffffff',80),
    club('Aston Vanilla','Vanilla','#7b1f45','#8fc6ea',79)
  ]},
  {name:'Evropa',games:2,clubs:[
    club('Real Madrit','Madrit','#ffffff','#e2b548',90),
    club('Barselona','Barselona','#1f3f97','#b3203f',89),
    club('Atletiko Madrit','Atletiko','#d8232f','#ffffff',83),
    club('Bajern Minga','Bajern','#d5152c','#ffffff',89),
    club('Borusija Dortmunt','Dortmunt','#ffdc22','#17181a',81),
    club('Juventos','Juventos','#17181a','#ffffff',81),
    club('Inter Milanče','Milanče','#1a4bb0','#17181a',86),
    club('Napolitanka','Napolitanka','#2a9be0','#ffffff',83),
    club('PSŽ','PSŽ','#152a5c','#d8232f',90),
    club('Galatasaraj','Galatasaraj','#e8a11c','#a3182e',78),
    club('Olimpijakoš','Olimpijakoš','#d8232f','#ffffff',76),
    club('Ajaks Amsterdam','Ajaks','#ffffff','#d1202f',74)
  ]}
]
