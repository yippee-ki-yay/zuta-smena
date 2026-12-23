import {site} from './runtime'
import fence from './blok30.fence.json'

// South from Blok 30 past Novi Merkator. Blok 32 is west of Bulevar
// umetnosti, Blok 29 east. Each side streams independently.
export const blok30Sites:ReturnType<typeof site>[]=[
  site('blok30-centar','Blok 32 · Zorana Đinđića 125',-3804.7,-1073,226,[
    914935803,914935802,914935801,914935800,914935799
  ]),
  site('blok30-vrt','Blok 32 · Zorana Đinđića 123',-3833.6,-968,203,[
    418136850,418136851,418136848,418136849,486618172,486618173,486618174,486618175
  ]),
  site('blok30-banka','ALTA banka · Zorana Đinđića 121 i Bulevar umetnosti 10–12',-3716.9,-958.7,234,[
    391760203,204414071,411122134
  ]),
  site('blok30-telekom','Telekom Srbija · Bulevar umetnosti 16a–18',-3802.4,-840.6,213,[-2740750,204171787]),
  site('blok30-red','Blok 29 · Bulevar umetnosti 17–23a',-3610.3,-862.3,226,[
    508449117,508449115,508449113,508449112,723883317,508449108,508449106,508449105,508449103,508449110
  ]),
  site('blok30-trg','Blok 29 · Bulevar umetnosti 27',-3686.3,-761,205,[-2720563,1161030230,1161030231]),
  site('blok30-crkva','Hram Svetog Dimitrija · Omladinskih brigada 3',-3895,-1130,217,[203986609,769134719])
]

// Fence in surface tile -8_-3. The two gaps align with the surveyed
// north and west paths. The same segments drive the landmark bake.
export const blok30Boxes:number[][]=fence.map(([x,z,u,v])=>[
  (x+u)*.5,(z+v)*.5,Math.atan2(v-z,u-x),Math.hypot(u-x,v-z),.241,1.87
])

// Small trees frame the north aisle without obscuring the entrance or
// sitting on the paths. The garden surface stands slightly above the curb.
const street=Math.atan2(.533,.846)
export const blok30Trees:number[][]=[
  [-323,208.1,3.64],[-313,208.7,3.26],[-302,208.1,2.93],
  [-287,208.4,3.12],[-281,208.1,2.91],[-273,208.7,3.69]
].map(([u,v,h])=>[
  -3500+Math.cos(street)*u-Math.sin(street)*v,
  -1180+Math.sin(street)*u+Math.cos(street)*v,h,.086
])
