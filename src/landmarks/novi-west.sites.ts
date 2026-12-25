import {site,type Landmark} from './runtime'

// See the matching notes in scripts/landmarks/nbw-*.md.
export const noviWestSites:Landmark[]=[
  site('nbw-avenue','Airport City Business Avenue',-4720,-130,260,[1283683676,1455138432,1432619634]),
  site('nbw-airport','Airport City Belgrade · promenada',-4865,-190,230,[208252021,208233383,208252022,208252024]),
  site('nbw-airport-west','Airport City Belgrade · Blok 65',-5060,-300,230,[208252020,208252023,520622018,431220557,864918136,208252690]),
  site('nbw-televizorka-a','Televizorka · Milutina Milankovića 112–118',-3700,-247,175,[558889430,558889432,558889434,558889435]),
  site('nbw-televizorka-b','Televizorka · Milutina Milankovića 102–110',-3618,-198,175,[558889436,558889438,558889440,558889441,558889442]),
  site('nbw-televizorka-c','Televizorka · Milutina Milankovića 94–100',-3528,-145,175,[558889444,558889446,558889447,558889448]),
  site('nbw-hala','Hala sportova Ranko Žeravica',-4243.5,-1962.5,210,[204171742]),
  site('nbw-orao','Rastavljeni avion Orao',-5211.5,-465.2,120,[]),
  site('nbw-fontana','Fontana · Pariske komune 13',-4029,-1721,170,[199775263]),
  site('nbw-soliter','Soliter i lamela · Pariske komune 18',-4126,-1871,210,[411176387,411176385,411176386]),
  site('nbw-dom-a','Studentski grad · domovi 1 i 2',-4810,-1748,170,[170650268,170650260]),
  site('nbw-dom-b','Studentski grad · domovi 3 i 4',-4840,-1645,170,[170650267,170650265]),
  site('nbw-dom-c','Studentski grad · domovi 5 i 6',-4865,-1535,170,[170650258,170650266]),
  site('nbw-dom-d','Studentski grad · domovi 7 i 8',-4715,-1480,170,[170650264,170650262]),
  site('nbw-kultura','Dom kulture Studentski grad',-4722,-1626,150,[170674316,170674317]),
]

export const noviWestBoxes:number[][]=[
  // Fenced aeroplane, mosaic fountain and its high cup, then the two pools.
  [-5211.5,-465.2,.68,6.4,14.2,2],[-4011,-1739.5,0,8.4,7.4,.7],
  [-4906,-213.6,1.326,9.2,9.2,.77],[-5000,-272.4,1.326,8,8,.77]
]

/** Paved ground and open aprons which street planting has to leave alone. */
export function noviWestClear(x:number,z:number){
  if(x>-3500||x<-5260||z>-60)return false
  if(Math.hypot(x+5211.5,z+465.2)<10||Math.hypot(x+4011,z+1739.5)<8)return true
  // The walk through Airport City, from the avenue to its four towers.
  const u=(x+4824)*-.857+(z+165)*-.515,v=(x+4824)*-.515-(z+165)*-.857
  if(u>-40&&u<268&&Math.abs(v)<13)return true
  // Gaps between the groups of trees before the Televizorke, so that the
  // facade can be seen from Milutina Milankovića.
  const a=(x+3725)*.842+(z+267)*.539,b=(z+267)*.842-(x+3725)*.539
  if(a>-12&&a<266&&b>7&&b<64&&(a+12)%46<29)return true
  // The same along Pariske komune: the hall, then the tower and its podium.
  const p=(x+4243.5)*.857+(z+1962.5)*.515,q=(z+1962.5)*.857-(x+4243.5)*.515
  if(p>-16&&p<30&&q>0&&q<58||p>94&&p<182&&q>10&&q<56&&(p-94)%34<18||Math.hypot(x+4078,z+1822)<26)return true
  return Math.hypot(x+4243.5,z+1962.5)<41||x>-4216&&x<-4180&&Math.abs(z+1950)<13
}
