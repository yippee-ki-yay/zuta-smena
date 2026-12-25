// East end of the deck at Prokop: four office houses and the low rust-red
// screen that rises away from the station front.
import {lerp} from './kit.mjs'
import {site,rounded,strip} from './shl-kit.mjs'
import {platform,offices,fins,track,deck,datum} from './shl-prokop-kit.mjs'

const X=-415,Z=1870,place=site(X,Z),{p,zero}=place,D=datum-zero+.9
const blocks=[[[-414.3,1917.5],[-398.7,1892],[-376.7,1905.5],[-392.4,1930.9]],[[-468.8,1884.1],[-453.1,1858.6],[-432.1,1871.4],[-447.8,1896.9]],[[-387.1,1873.1],[-373.2,1850.7],[-351.2,1864.2],[-365.1,1886.6]],[[-441.4,1839.7],[-427.6,1817.3],[-406.4,1830.3],[-420.3,1852.7]]].map(b=>b.map(p))

export default function prokopEast(m){
  platform(m,place,'east','asphalt')
  blocks.forEach((b,i)=>offices(m,b,D,{screen:s=>i<2&&s.na[1]>.8}))
  const at=track([[-486,1884.5],[-459.5,1901.2]].map(p)),foot=deck([-473,1893])-zero
  fins(m,at,at.total,()=>foot+1,t=>foot+lerp(6.5,9.5,t),{pitch:.56})
  const [a,b]=[at(0),at(1)];strip(m,0x2f3638,rounded([[a[0],a[1]],[b[0],b[1]],[b[0]-b[2]*.5,b[1]-b[3]*.5],[a[0]-a[2]*.5,a[1]-a[3]*.5]]),foot-.6,foot+1)
}
