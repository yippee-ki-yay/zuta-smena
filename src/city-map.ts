import {$,set} from './hud'
import {icon,button} from './icons'
import {asLL,dist,inside,onMap,type Roads,type XZ} from './geo'
import {PlaceBook,drives} from './places'
import {lengthLabel,routeBetween,type Destination,type Navigation} from './navigation'
import {clock,approach,type TaxiShift} from './taxi/dispatch'
import {amount} from './taxi/status'
import type {Action} from './input'
import type {VehicleState} from './physics'
import {Chart} from './chart'
import {fuelSites} from './fuel/sites'
import {nearestSite} from './fuel/bay'
import './city-map.css'

/** What a place is, and whether it lies out on the old map. */
const kindOf=(d:Destination)=>d.detail+(inside(d.x,d.z)?'':' · Old map')

export class CityMap {
  private root=document.createElement('section')
  private chart?:Chart
  private book?:PlaceBook
  private input:HTMLInputElement
  private results:Destination[]=[]
  private loading=false
  private resize=new ResizeObserver(()=>{if(!this.root.hidden)this.chart?.resize()})
  constructor(
    private roads:Roads,
    private player:VehicleState,
    private nav:Navigation,
    close:()=>void,
    private note:(s:string)=>void,
    private taxi:TaxiShift,
    private command:(action:Action)=>void
  ){
    this.root.id='atlas';this.root.hidden=true
    this.root.setAttribute('aria-label','City map')
    this.root.innerHTML=`<canvas id="cityChart" aria-label="Drag to pan the map, click a location to choose it"></canvas>
      <div class="map-dim"></div>
      <div class="map-close">${button('mapClose','close','Close city map (M)')}</div>
      <div class="map-tools">
        ${button('zoomIn','plus','Zoom in')}
        ${button('zoomOut','minus','Zoom out')}
        ${button('findMe','locate','Centre on the taxi')}
      </div>
      <details id="drivers" hidden><summary>Room standings</summary><div></div></details>
      <aside id="mapShelf">
        <div class="shelf-title"><h2><i>VOZI</i> City map</h2><span id="mapPay"></span></div>
        <section id="mapTrip">
          <div id="mapTripTop"><b id="mapAction"></b><span id="mapTime"></span></div>
          <strong id="mapFare"></strong>
          <div id="mapRequest"></div>
          <div id="offerActions"><button type="button" id="mapAccept"></button><button type="button" id="mapReject">Skip</button></div>
        </section>
        <button type="button" id="mapRepair"><span></span><strong></strong></button>
        <label class="finder">${icon('search',19)}<input id="find" type="search" autocomplete="off" placeholder="Street, address or place" aria-label="Search streets, addresses or places"></label>
        <div class="map-list">
          <div class="list-title"><b id="listTitle">Places to drive</b><span id="resultCount"></span></div>
          <div id="picks"></div>
        </div>
        <article id="selection" hidden>
          <div class="selected-head"><div><small id="placeType"></small><h3 id="placeTitle"></h3></div>${button('deselect','close','Clear selection')}</div>
          <div id="placeInfo"></div>
          <div class="plan-actions"><button type="button" id="setRoute" class="primary">${icon('route',16)} Set route</button></div>
        </article>
        <button id="clearRoute" type="button" class="subtle" hidden>${icon('close',15)} End navigation</button>
        <div class="map-foot"><span id="mapTip">Pick a street on the map or search above.</span>
        <a href="https://www.openstreetmap.org/copyright" rel="noopener" target="_blank">© OpenStreetMap contributors</a></div>
      </aside>`
    document.body.append(this.root)
    this.input=$<HTMLInputElement>('find')
    this.input.addEventListener('input',()=>{this.deselect();this.list()})
    this.input.addEventListener('focus',()=>{if(innerWidth<=715)this.root.classList.add('searching')})
    this.input.addEventListener('blur',()=>{if(innerWidth<=715)setTimeout(()=>this.root.classList.remove('searching'),140)})
    this.input.addEventListener('keydown',ev=>{
      if(ev.code==='Enter'||ev.code==='ArrowDown'){
        ev.preventDefault()
        if(ev.code==='Enter'&&this.results.length)this.select(this.results[0],true)
        else $('picks').querySelector('button')?.focus()
      }
    })
    $('mapClose').onclick=close
    $('mapAccept').onclick=()=>{
      const active=taxi.active
      close()
      if(!active)command('accept')
    }
    $('mapReject').onclick=()=>{
      if(this.taxi.active&&!$('mapReject').classList.contains('confirm')){
        set('mapReject','End ride?')
        $('mapReject').classList.add('confirm')
        return
      }
      close();command('skip')
    }
    $('mapRepair').onclick=()=>this.command('station')
    $('zoomIn').onclick=()=>this.chart?.zoom(1.58)
    $('zoomOut').onclick=()=>this.chart?.zoom(1/1.58)
    $('findMe').onclick=()=>this.chart?.locate()
    $('deselect').onclick=()=>{this.deselect();this.list()}
    $('clearRoute').onclick=()=>{
      this.nav.clear();this.deselect();this.list()
      $('clearRoute').hidden=true
    }
    $('setRoute').onclick=()=>{
      if(!this.chart?.route||taxi.active)return
      this.nav.use(this.chart.route)
      close()
      this.note('Route to '+this.chart.route.destination.title)
    }
    this.resize.observe(this.root)
  }
  drivers(rows:{name:string,rides:number,earned:number,point?:Destination}[]){
    const panel=$('drivers'),list=panel.querySelector('div')!
    panel.hidden=!rows.length
    if(!this.chart)return
    this.chart.drivers=rows.flatMap(row=>row.point?[row.point]:[])
    this.chart.invalidate()
    while(list.children.length>rows.length)list.lastElementChild!.remove()
    rows.forEach(({name,rides,earned,point},i)=>{
      let button=list.children[i] as HTMLButtonElement
      if(!button){
        button=document.createElement('button');button.type='button';list.append(button)
      }
      const text=name+' · '+rides+(rides===1?' ride':' rides')+' · '+amount(earned)
      if(button.textContent!==text)button.textContent=text
      button.disabled=!point
      button.onclick=()=>{if(point){this.select(point,true);panel.removeAttribute('open')}}
    })
  }
  get visible(){return !this.root.hidden}
  open(){
    this.root.hidden=false
    this.chart??=new Chart($<HTMLCanvasElement>('cityChart'),this.roads,(p,value)=>this.click(p,value))
    this.book??=new PlaceBook(this.roads)
    this.loading=true
    this.book.load().then(()=>{this.loading=false;if(this.visible&&this.input.value)this.list()})
      .catch(()=>{this.loading=false;this.list()})
    this.trip()
    this.baseRoute(true)
    this.input.value=''
    $('clearRoute').hidden=!this.nav.route
    $('selection').hidden=true
    this.root.classList.remove('has-choice','searching')
    this.list()
  }
  hide(){this.root.hidden=true;this.input.blur()}
  private baseRoute(fit:boolean){
    const t=this.taxi,a=t.fare,chart=this.chart!
    const offer=t.stage==='offer',current=t.target||(offer?a.pickup:undefined)
    const p=this.player
    const route=current?t.rides.route||approach(this.roads,p,current):this.nav.route
    const next=offer||t.pickup||t.stage==='boarding'?a.pickup:t.via
    chart.future=next?approach(this.roads,{...next,y:this.roads.land.at(next.x,next.z)},a.drop)??undefined:undefined
    chart.center(p,route??undefined)
    if(current){
      chart.selection={...current,detail:current.street}
      if(fit&&offer)chart.overviewPosition()
      else if(fit)chart.fit([p,current,...(route?.points||[]),...(chart.future?.points||[])])
    }
  }
  private trip(){
    const t=this.taxi,a=t.fare,b=t.book
    this.root.classList.toggle('on-duty',t.active)
    set('mapPay',amount(b.dinars))
    const cost=$<HTMLButtonElement>('mapRepair')
    // Fuel and repairs are sold at the pumps. The phone finds the nearest.
    const pump=nearestSite(fuelSites,this.player)
    cost.hidden=!pump||!b.damage&&!b.lowFuel||t.active
    cost.disabled=false
    cost.querySelector('span')!.textContent=(b.lowFuel?b.damage?'Fuel and repairs':'Fuel':'Repairs · '+b.condition+'%')+' at '+(pump?.site.name??'')
    cost.querySelector('strong')!.textContent=pump?lengthLabel(pump.distance):''
    cost.title='Set a route to the nearest gas station'
    $('mapTrip').hidden=t.stage==='off'&&!!this.nav.route
    set('mapAction',t.stage==='offer'?a.name+' · '+amount(a.price):t.active?t.stopText:t.stage==='receipt'?'Trip complete':t.stage==='missed'?t.reason:'Free drive')
    set('mapTime',t.active?t.locked?'':clock(t.remaining):t.stage==='offer'?clock(a.duration):b.rides+' rides')
    set('mapFare',t.active||t.stage==='offer'?a.pickup.title+' → '+a.drop.title:t.stage==='receipt'?'+'+amount(t.charge+t.tip):'Beograd')
    set('mapRequest',t.via?'Via '+t.via.title:t.messageFor?t.message:t.stage==='riding'&&t.story.active?t.story.label:t.stage==='offer'?lengthLabel(a.distance)+' · '+(a.urgent?'Rush fare':'Standard fare'):t.active?'Timer paused while the map is open':'')
    set('mapAccept',t.active?'Back to the taxi':t.prompt)
    set('mapReject',t.active?'Cancel ride':t.stage==='offer'?'Skip':'Dismiss')
    $('mapReject').hidden=t.locked||t.walkout||t.stage==='off'
    $('mapReject').classList.remove('confirm')
    set('mapTip',t.active?'Finish your fare before changing routes.':'Fares stay inside the yellow line. The gray streets are free to drive. The white line marks the part around Medaković that is as detailed as the city.')
  }
  private list(){
    const raw=this.input.value
    const main=raw.trim().length===0
    this.results=main?drives:this.book!.search(raw,this.player)
    const picks=$('picks')
    picks.replaceChildren()
    set('listTitle',main?'Places to drive':'Search results')
    set('resultCount',this.loading&&!main?'Searching…':String(this.results.length))
    if(!this.results.length){
      const empty=document.createElement('p')
      empty.textContent=this.loading?'Loading the address index…':'No matches. Try another spelling or choose a point on the map.'
      picks.append(empty)
    }
    for(const d of this.results){
      const b=document.createElement('button')
      b.type='button';b.className='place-row'
      b.innerHTML=`<span class="place-icon">${icon(d.landmark?'landmark':'pin',18)}</span><span class="place-copy"><b></b><small></small></span><span class="place-away"></span>${icon('arrow',14)}`
      b.querySelector('b')!.textContent=d.title
      b.querySelector('small')!.textContent=kindOf(d)
      const dx=dist(this.player,d)
      b.querySelector('.place-away')!.textContent=dx<19?'Here':lengthLabel(dx)
      b.onclick=()=>this.select(d,true)
      b.addEventListener('keydown',e=>{
        if(e.code==='ArrowDown'||e.code==='ArrowUp'){
          e.preventDefault()
          const el=e.code==='ArrowDown'?b.nextElementSibling:b.previousElementSibling
          if(el instanceof HTMLElement)el.focus()
          else if(e.code==='ArrowUp')this.input.focus()
        }
      })
      picks.append(b)
    }
  }
  private click(p:XZ,value?:Destination){
    if(!onMap(p.x,p.z,26)){
      set('mapTip','Choose a street on the map.')
      return
    }
    const q=this.roads.snap(p.x,p.z,550,undefined,true)
    if(!q)return
    const coords=asLL(p)
    this.select(value??{title:q.seg.road.name||'Map pin',detail:coords.lat.toFixed(5)+'° N · '+coords.lon.toFixed(5)+'° E',x:p.x,z:p.z},false)
  }
  private deselect(){
    this.baseRoute(true)
    $('selection').hidden=true
    this.root.classList.remove('has-choice')
    for(const b of this.root.querySelectorAll('.place-row'))b.classList.remove('selected')
  }
  private select(d:Destination,fit:boolean){
    this.input.blur();this.root.classList.remove('searching')
    const map=this.chart!
    const s=this.player
    const route=routeBetween(this.roads,s,d)
    map.future=undefined
    const here=route&&route.distance<16&&dist(s,d)<22
    map.route=route??undefined
    map.selection=d
    if(fit){
      if(route)map.fit([...route.points,d])
      else map.fit([s,d])
    }else map.invalidate()
    this.root.classList.add('has-choice')
    $('selection').hidden=false
    set('placeTitle',d.title)
    set('placeType',kindOf(d))
    const point=this.roads.place(d.x,d.z,d.heading)
    const label=point?.road.name
    const access=label&&label!==d.title?' · '+label:''
    const info=!point?'No road close enough':here?'You’re here':route?lengthLabel(route.distance)+' by road'+access:'Route unavailable'+access
    set('placeInfo',info)
    $<HTMLButtonElement>('setRoute').disabled=this.taxi.active||!route||!!here
    this.root.querySelectorAll('.place-row').forEach((row,i)=>row.classList.toggle('selected',this.results[i]===d))
  }
}
