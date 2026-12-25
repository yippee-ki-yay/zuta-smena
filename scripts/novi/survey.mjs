// Compile the parts of the OpenStreetMap survey that only Novi Beograd uses:
// the outlines of the bloks, sports courts and playgrounds.
// Run from the repository root with the cached extract in .cache:
//   node scripts/novi/survey.mjs
import {readFileSync,writeFileSync} from 'node:fs'

const rows=readFileSync('.cache/areas.ndjson','utf8').trim().split('\n').map(line=>JSON.parse(line))
const west=-1450
const round=v=>Math.round(v*10)/10
const area=p=>Math.abs(p.reduce((n,[x,z],i)=>{const [u,v]=p[(i+1)%p.length];return n+x*v-u*z},0))/2
// Drop points that move an outline by less than `slack` metres.
function simplify(p,slack){
  const [a,b]=[p[0],p.at(-1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])
  let far=0,at=0
  for(let i=1;i<p.length-1;i++){
    const d=l<.01?Math.hypot(p[i][0]-a[0],p[i][1]-a[1]):Math.abs((b[0]-a[0])*(a[1]-p[i][1])-(a[0]-p[i][0])*(b[1]-a[1]))/l
    if(d>far){far=d;at=i}
  }
  return far<=slack?[a,b]:[...simplify(p.slice(0,at+1),slack).slice(0,-1),...simplify(p.slice(at),slack)]
}
// Works yards, depots and open building land. Everything else is lawn.
const yards=new Set(['35','40','41','42','43','51','52','53','54','58','66','67','68','69'])
const latin={а:'a',б:'b',ц:'c'}
const bloks=[]
for(const [,p,,t] of rows){
  const name=t.name??''
  if(t.building||t.landuse==='grass'||p[0][0]>west||!/^(Блок |А блок|West 65)/.test(name))continue
  const id=name==='А блок'?'A':name==='West 65'?'W65':name.replace('Блок ','').replace(/[абц]$/,c=>latin[c])
  if(!/^(A|W65|\d+[abc]?)$/.test(id)||area(p)<9000)continue
  bloks.push({id,yard:yards.has(id),ring:simplify(p,2).slice(0,-1).flat().map(Math.round)})
}
// A small blok inside a larger one takes precedence.
const size=b=>area(Array.from({length:b.ring.length/2},(_,i)=>[b.ring[2*i],b.ring[2*i+1]]))
bloks.sort((a,b)=>size(a)-size(b))

// kind: 0 basketball, 1 small football or multi-sport on asphalt, 2 tennis,
// 3 grass pitch, 4 playground
const courts=[]
for(const [id,p,,t] of rows){
  if(p[0][0]>west||p[0][0]<-7700||p[0][1]<-3000||p[0][1]>2500)continue
  const sport=t.sport??'',play=t.leisure==='playground'
  if(t.leisure!=='pitch'&&!play)continue
  const a=area(p)
  if(a<60||a>9000)continue
  const kind=play?4:/tennis|padel/.test(sport)?2:/grass|turf/.test(t.surface??'')||a>1900?3:
    /soccer|futsal|handball|multi/.test(sport)?1:/basketball/.test(sport)||a<620?0:1
  courts.push([id,kind,...simplify(p,.4).slice(0,-1).flat().map(round)])
}
writeFileSync('src/novi/bloks.json',JSON.stringify(bloks).replaceAll('},{','},\n{')+'\n')
writeFileSync('src/novi/courts.json',JSON.stringify(courts).replaceAll('],[','],\n[')+'\n')
console.log(bloks.length,'bloks',courts.length,'courts',[0,1,2,3,4].map(k=>courts.filter(c=>c[1]===k).length))
console.log(bloks.map(b=>b.id).join(' '))
