// Cut the ground straight below the ends of every deck.
//
//   node --import tsx scripts/spans/ends.mjs [--dry]
//
// tiles.py closes a street with a round end below the bridge that carries it
// on. Where the deck comes down to the street, the kerb round that end and the
// pavement behind it stood up through the lanes. This draws the lanes of the
// deck for as long as it lies close to the ground, and ends.py takes them out of
// the pavement in public/map/s. The deck brings its own kerbs, so the ones of
// the map stop where it begins. A second run changes nothing. Run it after
// tiles.py, kerbs.mjs or levels.mjs.
import {writeFileSync,mkdirSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {loadRoads} from '../roads.mjs'
import {flareAt} from '../../src/geo.ts'
import {frame} from '../../src/spans/sections.ts'
import {cuts} from '../../src/spans/profiles.ts'
/** Clear of the ground by more than a kerb, even on the coarse terrain grid. */
const CLEAR=.45,STEP=.5,MOST=60
const roads=loadRoads(),sites=[]
const deck=s=>!!s&&s.elevated&&!cuts.has(s)
for(const r of roads.roads){
  if(r.tunnel)continue
  r.segments.forEach((first,i)=>{
    if(!deck(first))return
    for(const k of [1,-1]){
      // k points into the deck from the end that is looked at.
      if(deck(r.segments[i-k]))continue
      const left=[],right=[]
      let along=0,done=false
      for(let j=i;deck(r.segments[j])&&!done;j+=k){
        const s=r.segments[j],p=frame(s),n=Math.max(1,Math.ceil(s.length/STEP))
        for(let q=0;q<=n;q++){
          const d=(k>0?q:n-q)*s.length/n,half=r.width/2+flareAt(s,d)
          const [x,y,z]=p(d,0,0),a=p(d,-half,0),b=p(d,half,0)
          if(y-Math.max(...[[x,z],[a[0],a[2]],[b[0],b[2]]].map(([u,v])=>roads.land.at(u,v)))>=CLEAR||along>MOST){done=true;break}
          left.push([+a[0].toFixed(3),+a[2].toFixed(3)]);right.push([+b[0].toFixed(3),+b[2].toFixed(3)])
          if(q<n)along+=s.length/n
        }
      }
      if(left.length>1&&along>.4)sites.push({road:r.id,name:r.name,along:+along.toFixed(1),left,right})
    }
  })
}
mkdirSync('.cache',{recursive:true})
writeFileSync('.cache/ends.json',JSON.stringify(sites))
console.log(sites.length,'ends of decks,',Math.round(sites.reduce((n,s)=>n+s.along,0)),'m close to the ground')
process.exitCode=spawnSync('.venv/bin/python',['scripts/spans/ends.py',...process.argv.slice(2)],{stdio:'inherit'}).status??1
