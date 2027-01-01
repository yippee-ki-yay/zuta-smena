import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {avenue,quayBoxes} from '../src/landmarks/zemun-river'
import {centreBoxes,civicTrees,standBoxes} from '../src/landmarks/zemun-centre'
import {inFootprints,inRing,CURB,closestT,d2Seg,d2Line,rings,decode,type RawBuilding} from '../src/geo'
import {widened} from '../src/kerbs'
import {landmarks} from '../src/landmarks'
import {roads,raw} from './roads'
import {Builder} from '../src/mesh'
import {tunnel} from '../src/spans/tunnels'
import {streetLevel} from '../src/landmarks/ground-plans'

// Inspect the shipped geometry, including trim that projects beyond a
// cadastral outline. Keep the glass check to actual window elevations,
// since other sites have continuous glazing behind stairs and terraces.
const streets=[
  'ded-pink','ded-centar','ded-vile','ded-park','ded-institut',
  'poz-sumarski','poz-pijaca','poz-park','poz-dom','poz-pionir','poz-jugo','poz-lokali','poz-kijevska','poz-jug',
  'ada-ulaz','ada-jezero','ada-plaza','ada-makis','ada-kultura','ada-opstina',
  'south-vma','south-bazeni','south-pijaca','south-soliteri','south-banjica',
  'rak-opstina','rak-zdravlje','rak-borska','rak-miljakovac','rak-vidikovac','rak-industrija',
  'lug-bosanska','lug-trifun','lug-dragojlo','lug-pijaca','lug-petra',
  'istok-rudo','istok-cvetko','vozdovac-sumice','vozdovac-ustanicka',
  'zemun-setaliste','zemun-aleja','zemun-stepenice','zemun-sindja','zemun-visoka','zemun-terase','zemun-luka',
  'zemun-pijaca',
  'zemun-posta','zemun-glavna','zemun-opera','zemun-magistrat','zemun-trg','zemun-veliki',
  'zemun-gimnazija','zemun-nemanjina','zemun-ivan','zemun-park',
  'shl-kcs','zemun-ulice','zemun-kej','petar-zmaj','vasina-pmf','slavija-nw-bank',
  'slavija-ne-park','terazije-east-square','jgw-45','jgw-70','jgw-70west',
  'djeram','yubc-trg','kaplari-kafa','madera-vulkan',
]
const windows=[
  'ded-pink','ded-centar','ded-vile','ded-park','ded-institut',
  'poz-sumarski','poz-pijaca','poz-park','poz-dom','poz-pionir','poz-jugo','poz-lokali','poz-kijevska','poz-jug',
  'ada-plaza','ada-makis','ada-kultura','ada-opstina',
  'south-vma','south-bazeni','south-pijaca','south-soliteri','south-banjica',
  'rak-opstina','rak-zdravlje','rak-borska','rak-miljakovac','rak-vidikovac','rak-industrija',
  'lug-bosanska','lug-trifun','lug-dragojlo','lug-pijaca','lug-petra',
  'istok-rudo','istok-cvetko','vozdovac-sumice','vozdovac-ustanicka',
  'zemun-sindja','zemun-visoka','zemun-terase','zemun-luka',
  'zemun-posta','zemun-glavna','zemun-opera','zemun-magistrat','zemun-trg','zemun-veliki',
  'zemun-gimnazija','zemun-nemanjina','zemun-ivan','zemun-park',
  'nemanjina-court','nemanjina-railway','nemanjina-stari','nemanjina-puk',
  'nemanjina-office','nemanjina-msp','nemanjina-labour','nemanjina-vlada',
  'vasina-filoloski','vasina-rektorat','vasina-kolarac','hram-library','slavija-nw-bank',
  'tehnicki','francuska-dom','slavija-east-court','dorcol-gale',
  'nemanjina-general-b','spoj-court','spoj-dace',
  'posta','muzej','vasina-pmf','novi-sava','novi-hotel','novi-arena','royal-new','royal-old',
]

// These façades also contain full-height shopfronts and recessed doorways.
// Their basement and courtyard window rows are 1.38–1.66 m high before trimming.
const lowWindows=['francuska-plovput','pozoriste','vasina-rajiceva','vasina-stark']

test('landmark façades clear the kerb and uphill windows clear the pavement',async t=>{
  const fetch=globalThis.fetch
  t.after(()=>{globalThis.fetch=fetch})
  globalThis.fetch=async path=>new Response(readFileSync('public/'+path))
  const bad=new Map<string,string>()
  for(const id of new Set([...streets,...windows,...lowWindows])){
    const site=landmarks.find(l=>l.id===id)!
    const model=await site.build() as T.LOD
    const base=roads.land.at(site.x,site.z)+.115-CURB
    const lowOnly=lowWindows.includes(id)
    let panes=0
    for(const {object} of model.levels)object.traverse(o=>{
      if(!(o instanceof T.Mesh))return
      const glass=o.material.userData.landmarkFinish===1&&(windows.includes(id)||lowOnly)
      const street=streets.includes(id)
      if(!glass&&!street)return
      const g=o.geometry as T.BufferGeometry,p=g.getAttribute('position'),index=g.index
      if(!index)return
      const height=new Float32Array(p.count)
      for(let i=0;i<p.count;i++){
        const x=site.x+p.getX(i),z=site.z+p.getZ(i)
        height[i]=base+p.getY(i)-roads.land.at(x,z)
      }
      for(let i=0;i<index.count;i+=3){
        const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2)
        const lo=Math.min(height[a],height[b],height[c]),hi=Math.max(height[a],height[b],height[c])
        if(glass){
          if(lowOnly){
            const ys=[p.getY(a),p.getY(b),p.getY(c)]
            if(Math.max(...ys)-Math.min(...ys)>1.7)continue
          }
          panes++
          if(lo<-.08&&hi>.22)bad.set(id+' glass',lo.toFixed(2)+' m')
        }
        if(!street||lo>2.3||hi<.2)continue
        // Include long walls with both ends outside the height of a taxi.
        for(const [u,v] of [[a,b],[b,c],[c,a]]){
          const dx=p.getX(v)-p.getX(u),dz=p.getZ(v)-p.getZ(u),dy=p.getY(v)-p.getY(u)
          const n=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dz),Math.abs(dy))/.45))
          for(let j=0;j<n;j++){
            const x=site.x+p.getX(u)+dx*j/n,z=site.z+p.getZ(u)+dz*j/n
            const h=base+p.getY(u)+dy*j/n-roads.land.at(x,z)
            if(h<.2||h>2.3)continue
            for(const s of roads.grid.at(x,z)){
              if(s.road.idx<2||s.road.tunnel)continue
              const t=closestT(s,x,z)
              if(s.elevated&&Math.abs(roads.height(s,t)-roads.land.at(x,z))>2.3)continue
              const gap=Math.sqrt(d2Seg(s,x,z,t))-s.road.width/2-widened(s,x,z)
              if(gap<.2)bad.set(id+' '+s.road.id,gap.toFixed(2)+' m at '+x.toFixed(1)+', '+z.toFixed(1))
            }
          }
        }
      }
    })
    if(windows.includes(id)||lowOnly)assert.ok(panes>0,id)
  }
  assert.deepEqual([...bad],[])
})

test('Zemun trees, planters and market counters stay outside the surrounding buildings',()=>{
  const plans:[number,number][][]=[]
  for(const i of [-8,-7])for(const j of [-8,-7]){
    for(const b of raw('map/b/'+i+'_'+j) as RawBuilding[]){
      const loop=streetLevel(b[0],rings(b[5]).map(r=>decode(r,i*512,j*512)))[0]
      if(loop)plans.push(loop.map(p=>[p.x,p.z]))
    }
  }
  const inside=inFootprints(plans)
  for(const [x,z] of [...civicTrees,...avenue])assert.ok(!inside(x,z),'Tree at '+x+', '+z)
  for(const [x,z,a,w,d] of [...centreBoxes,...quayBoxes]){
    const steps=Math.ceil(w/.7)
    for(let k=0;k<=steps;k++)for(const v of [-d/2,0,d/2]){
      const u=w*(k/steps-.5)
      assert.ok(!inside(x+Math.cos(a)*u-Math.sin(a)*v,z+Math.sin(a)*u+Math.cos(a)*v),'Object at '+x+', '+z)
    }
  }
  for(const [x,z,a,w] of standBoxes){
    for(const [u,v] of civicTrees){
      const along=Math.abs((u-x)*Math.cos(a)+(v-z)*Math.sin(a))
      const across=Math.abs((v-z)*Math.cos(a)-(u-x)*Math.sin(a))
      assert.ok(along>w/2+.3||across>1.8,'Tree under canopy at '+u+', '+v)
    }
  }
})

test('the post office, ministries, Požeška and Dedinje keep their covered drives open',()=>{
  for(const [id,tile,ways] of [
    [-8889429,'1_-1',[1590680291,1590680296]],
    [914393316,'0_6',[1262022104]],
    [404314490,'-7_6',[1331094589]],
    [393218399,'0_1',[1504094299]],
  ] as const){
    const [i,j]=tile.split('_').map(Number)
    const block=(raw('map/b/'+tile) as RawBuilding[]).find(b=>b[0]===id)!
    const walls=streetLevel(id,rings(block[5]).map(r=>decode(r,i*512,j*512)))
    for(const way of ways){
      const s=roads.byId.get(way)!.segments[0]
      for(let k=0;k<=20;k++){
        const x=s.a.x+s.dx*s.length*k/20,z=s.a.z+s.dz*s.length*k/20
        const distance=Math.sqrt(Math.min(...walls.flatMap(r=>r.map((a,j)=>d2Line(x,z,a,r[(j+1)%r.length])))))
        assert.ok(distance>2.6&&distance<3.2,way+' wall at '+distance)
      }
    }
  }
})

test('YUBC tunnel walls stop behind both surface street kerbs',()=>{
  for(const id of [1110818371,1110818372]){
    const road=roads.byId.get(id)!
    for(const end of [false,true]){
      const s=end?road.segments.at(-1)!:road.segments[0]
      const node=end?s.b:s.a
      const street=node.links.filter(q=>!q.road.tunnel)
      assert.equal(street.length,2)
      const mesh=new Builder()
      let gap=Infinity
      tunnel(s,roads,mesh,mesh,mesh,mesh,w=>{
        if(w.kind!=='wall')return
        for(const q of street)for(const [x,z] of [[w.x1,w.z1],[w.x2,w.z2]]){
          gap=Math.min(gap,Math.sqrt(d2Seg(q,x,z))-q.road.width/2-w.thickness!/2)
        }
      })
      assert.ok(gap>.8&&gap<2.2,id+' portal clearance '+gap)
    }
  }
})

test('the Rudo loop passes between both ground wings of each tower',()=>{
  for(const [id,way] of [[263734204,741651782],[263734205,741651780],[263734207,1221740109]]){
    const walls=[id,-10*id-1].flatMap(key=>streetLevel(key,[]))
    assert.equal(walls.length,2)
    for(const s of roads.byId.get(way)!.segments)for(let k=0;k<=20;k++){
      const x=s.a.x+s.dx*s.length*k/20,z=s.a.z+s.dz*s.length*k/20
      for(const ring of walls){
        const gap=Math.sqrt(Math.min(...ring.map((a,i)=>d2Line(x,z,a,ring[(i+1)%ring.length]))))-s.road.width/2
        assert.ok(gap>.3,way+' wall clearance '+gap)
      }
    }
  }
})

test('VMA service drives end outside the hospital and the footpath encloses lawn',()=>{
  const plot=(raw('map/b/1_9') as RawBuilding[]).find(b=>b[0]===270242952)!
  const outline=rings(plot[5])[0],ring=decode(outline,512,4608)
  for(const id of [287857396,429958422,429958421]){
    const p=roads.byId.get(id)!.points.at(-1)!
    const distance=Math.sqrt(Math.min(...ring.map((a,i)=>d2Line(p.x,p.z,a,ring[(i+1)%ring.length]))))
    assert.ok(!inRing((p.x-512)*10,(p.z-4608)*10,outline)&&distance>2.25&&distance<4,`VMA drive ${id}`)
  }
  const [,,areas,paths]=raw('map/s/1_10')
  assert.ok(paths.some(([k,,p]:[number,number,number[]])=>k===0&&p[0]===911&&p[1]===208))
  for(const [kind,shape] of areas)if(kind===6){
    const cover=rings(shape)
    assert.ok(!inRing(1620,1000,cover[0]),'grass inside the VMA walking loop')
  }
})
