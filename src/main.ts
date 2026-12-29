import {Session} from './online/session'
import {Lobby} from './online/lobby'
import '@fontsource-variable/manrope/index.css'
import '@fontsource/barlow-condensed/700.css'
import {Roads,read,clamp,inside,onMap,dist} from './geo'
import {RIM} from './area'
import {leavingZone} from './zone'
import {View,times} from './view'
import {Palette} from './materials'
import {City} from './city'
import {Garage,loadYugo} from './yugo'
import {chassisOf,measure,shapeOf} from './cars/shape'
import {createPhysics,type Collider,type Gear,type Transmission} from './physics'
import {loadFleet} from './fleet'
import {loadPeople} from './people'
import {StreetLife} from './street'
import {Grove} from './trees'
import {RoadControls} from './driver/road-controls'
import {Traffic} from './traffic'
import {loadTrams} from './trams'
import {DriveAudio} from './audio'
import {CabinInput} from './driver/interact'
import {Radio} from './radio'
import {TaxiShift,clock,shiftStart} from './taxi/dispatch'
import {heldUp} from './taxi/banter'
import {ShiftStatus} from './taxi/status'
import {CabMarkers} from './taxi/marker'
import {DashboardPhone} from './taxi/phone'
import {BetApp} from './betting/app'
import {minuteText} from './betting/match'
import {Curbside} from './taxi/curbside'
import {WreckScene} from './taxi/wreck'
import {CloudSave,type PatchApi} from './taxi/cloud'
import {Boards,type BoardApi} from './taxi/boards'
import {rebuildPrice,type ShiftBook} from './taxi/ledger'
import {standingLine} from './taxi/reputation'
import {KeyExchange} from './taxi/key-exchange'
import {TaxiPassenger} from './taxi/passenger'
import {Navigation,routeBetween} from './navigation'
import {CityMap} from './city-map'
import {Hud,cameras,$,set} from './hud'
import {Input,type Action} from './input'
import {GraphicsOffer} from './graphics-offer'
import {SlowPlay} from './render/slow-play'
import {Menu,settings,persist,modes,modeNames,type Preferences} from './menu'
import {Effects} from './effects'
import {Potholes} from './potholes'
import {brankoRoof,isInTunnel} from './spans/profiles'
import {Weather} from './weather'
import {Forecourt} from './fuel/forecourt'
import {PumpPanel,type PumpOffer} from './fuel/panel'
import {PumpSale} from './fuel/sale'
import {pumpGoals} from './fuel/bay'
import {burnRate,reserveLitres} from './fuel/tank'
import {bestChance,carOf,gearsOf,items,setupOf} from './garage/catalogue'
import {Refreshments} from './garage/refreshments'
import {stageFor} from './garage/showroom'
import {Glovebox,Shop} from './garage/shop'
import {Leaderboard} from './leaderboard'
import {solids} from './landmarks/solids'
import {StartScreen,type Career,type Controls} from './start-screen'
import {TestDrive} from './taxi/test-drive'
import type {FuelSite} from './fuel/sites'
import {handheld,toShop} from './device'
import {desktopTip} from './desktop-tip'
import {season,setSeason,snowCover} from './winter/season'
import {Decorations} from './winter/decorations'

const splash=$('splash')
function progress(n:number,label:string){
  $('bar').style.transform='scaleX('+n+')'
  set('status',label)
  set('pct',Math.round(n*100)+'%')
}
/** The game cannot go on. Say why, and offer to load it again. */
function stopped(reason:string){
  splash.hidden=false;set('status',reason)
  if(splash.querySelector('button'))return
  const button=document.createElement('button')
  button.textContent='Try again';button.className='subtle';button.onclick=()=>location.reload()
  splash.append(button)
}
async function run(){
  const tip=desktopTip()
  const canvas=$<HTMLCanvasElement>('world')
  const prefs=settings(),audio=new DriveAudio(),weather=new Weather()
  setSeason(prefs.newYear);weather.winter=season.on;weather.refresh()
  const palette=new Palette(),view=new View(palette,canvas)
  // Update the splash as each real asset arrives. Façade sheets are
  // individually decoded so a slower connection still shows progress.
  let loaded=0
  const advance=(weight:number)=>{
    loaded+=weight
    progress(.04+.34*loaded,'Loading Belgrade…')
  }
  async function asset<T>(promise:Promise<T>,weight:number){
    const result=await promise
    advance(weight)
    return result
  }
  advance(0)
  const [roads,car,fleet]=await Promise.all([
    asset(Roads.load(),.20),asset(loadYugo(),.13),asset(loadFleet(),.07),
    palette.load(portion=>advance(.40*portion)),asset(view.loadSky(0),.20)
  ])
  progress(.39,'Preparing the taxi…')
  if(prefs.quality!==1)view.setQuality(prefs.quality)
  if(prefs.quality<0)car.lighten(true)
  const city=new City(view.scene,roads,palette)
  // Overlap skyline construction and the second HDR decode with initial world loading.
  // Both used to execute synchronously during the first seconds at the wheel.
  const background=Promise.all([city.skyline().catch(console.warn),view.loadSky(1).catch(console.warn)])
  const grove=new Grove(palette)
  const props=new StreetLife(city)
  const effects=new Effects(view.scene,roads)
  const decorations=new Decorations(view.scene,city,palette)
  city.festive=decorations
  let network:Session|undefined
  const traffic=new Traffic(roads,fleet,city)
  const forecourt=new Forecourt(view.scene,roads,palette.solid)
  const [people,trams,stone,physics]=await Promise.all([loadPeople(city),loadTrams(city),read<number[][]>('./landmarks/solids.bg').then(o=>solids(o,roads.land)),createPhysics((x,z,y)=>(roads.potholes??roads).ground(x,z,y),nearby)])
  function nearby(x:number,z:number,r:number):Collider[]{
    const out=city.obstacles(x,z,r)
    for(const c of stone.within(x,z,r))out.push(c)
    network?.collide(x,z,r,out)
    traffic.colliders(x,z,r,out);people.colliders(x,z,r,out);props.collide(x,z,r,out);trams.colliders(x,z,r,out);forecourt.collide(x,z,r,out);decorations.collide(x,z,r,out)
    return out
  }
  city.trams=trams
  roads.railAt=trams.trackAt
  roads.potholes=new Potholes(roads)
  const state=physics.state
  view.scene.add(car.root,fleet.root,grove.root,people.root)
  let busy=false,first=true,menuState:'start'|'drive'|'pause'|'map'|'shop'|'bets'='drive',focusLost=false
  // Standing where the game put the taxi: at the start of a shift, or at
  // the kerb for a fare, until it first drives off. Nobody honks at that.
  let settled=true
  let parked=true,horn=false,wetTime=0,lastStreet='',streetTimer=0,rerender=true
  let lastSafe={x:319,z:-186,h:2.33,y:120}
  let warned=false
  /** Seconds the taxi has been on its roof. */
  let rolled=0
  /** Out on the old map, past the taxi zone. */
  let abroad=false
  // The pump bay the taxi stands in, and the job the attendant is doing.
  let station:FuelSite|undefined
  let service:{site:FuelSite;sale:PumpSale;restart:boolean}|undefined
  const hud=new Hud($('hud'),command)
  const radio=new Radio(hud.root,(label,tuning)=>car.arms.display(()=>car.radio(label,tuning)),(kind,value)=>car.arms.operate(kind,value))
  const note=(s:string)=>hud.notify(s)
  const nav=new Navigation(roads,note)
  const extras=new RoadControls()
  const taxi=new TaxiShift(roads,cue=>audio.cue(cue),()=>audio.voices)
  // The driver's own books. A test drive puts others in the taxi for a while,
  // and these wait untouched: only they are ever saved.
  const shift=taxi.book
  let test:TestDrive|undefined
  /** The real shift is out on the street, not put away for a test drive. */
  let onShift=true
  // Where Patch serves the game, a signed-in player's shift follows them
  // from one device to the next. Everyone else plays from this browser's copy.
  let accountChanged=()=>{}
  const patch=(window as {patch?:PatchApi&Partial<BoardApi>}).patch
  const cloud=new CloudSave(patch,shift,()=>accountChanged())
  await cloud.connect()
  const boards=new Boards(patch,shift,cloud,()=>shiftStatus.refresh())
  const atlas=new CityMap(roads,state,nav,()=>change('drive'),note,taxi,command)
  // What Žika sold the driver: the parts on the car, and what is being drunk.
  const fresh=new Refreshments(()=>tune())
  const tune=()=>physics.tune(setupOf(taxi.book.perks,fresh.rakija>0,fresh.coffee>0))
  const fitOut=()=>{
    if(!taxi.book.fitted.includes('beacon'))fresh.beacon=false
    adopt();tune();void showCar(taxi.book.car,taxi.book.fitted)
  }
  // The driver's own car on the road. The shop may have another one on show.
  const garage=new Garage(car)
  let driven='yugo',swapped=false,dented=false
  function adopt(){
    const id=taxi.book.car
    if(id===driven)return
    driven=id;swapped=true
    const shape=shapeOf(id)
    measure(shape);physics.fit(chassisOf(shape))
  }
  const dentCar=()=>{
    dented=true
    for(const [x,z,force] of taxi.book.dents)car.dent(x,z,force)
  }
  async function showCar(id:string,fitted:readonly string[]){
    const stays=car.shape.id===id
    if(stays)garage.stay()
    else{
      try{if(!await garage.bring(id))return}
      catch(e){
        console.error(e)
        note('Unable to bring that car round')
        return
      }
      dented=false
    }
    car.kit.show(fitted)
    if(!dented&&id===taxi.book.car)dentCar()
    rerender=true
  }
  /** Drive off in another car. It may not fit where the old one stood. */
  async function handOver(){
    if(!swapped||busy)return
    swapped=false
    await go(state.x,state.z,state.heading,false,state.y,false,true)
  }
  adopt();tune();swapped=false
  await showCar(taxi.book.car,taxi.book.fitted)
  if(season.on)car.festive(true)
  taxi.charm=()=>{
    const chance=Math.min(bestChance,taxi.book.perks.tips+fresh.chance+taxi.rapport)
    fresh.treat=false
    return chance
  }
  const stumped=new Set<string>()
  taxi.onSubject=(subject,known)=>{
    const name=items.find(i=>i.subject===subject)!.name
    if(known)hud.notify(name+' · The rider is impressed · Better chance of a tip',2600)
    // One hint for each subject is enough.
    else if(!stumped.has(subject)){stumped.add(subject);hud.notify(name+' · Read up on it at '+(handheld?'the shop':'Žika’s shop · J'),2900)}
  }
  let display:{angle:Parameters<typeof stageFor>[0];lamp:boolean;turn:number}|undefined
  const shop=new Shop(taxi.book,{
    preview:(fitted,angle,lamp,id)=>{
      void showCar(id,fitted)
      display={angle,lamp,turn:display?.turn??0}
    },
    changed:(_item,what)=>{
      fitOut()
      audio.till(what==='bought')
    },
    tied:()=>taxi.stage==='boarding'||taxi.stage==='riding'||taxi.stage==='leaving'?'Drop the rider off first':'',
    refused:()=>audio.till(false),
    close:()=>change('drive')
  })
  const bets=new BetApp(taxi.book,{placed:()=>audio.till(true),refused:()=>audio.till(false),close:()=>change('drive')})
  const leaderboard=new Leaderboard(boards,cloud)
  const online=network=new Session(view,hud.root,atlas)
  const accountEarn=shift.onEarn
  shift.onEarn=amount=>{accountEarn?.(amount);online.credit(amount)}
  traffic.taxis=online.nearby
  const lobby=new Lobby(async(room,name)=>{
    await toShift()
    if(canDrive())online.join(room,name)
  })
  const start=new StartScreen({online:()=>lobby.open(),shift:()=>void toShift(),test:()=>void toTest()},{on:()=>prefs.newYear,pick:on=>edit('newYear',on)})
  if(leaderboard.available)start.board=()=>leaderboard.show()
  const testClock=document.createElement('div')
  testClock.id='testClock';testClock.hidden=true
  testClock.innerHTML='<span>Test drive</span><b></b>'
  hud.root.append(testClock)
  const glovebox=new Glovebox(hud.root,command)
  const wreck=new WreckScene(view,canvas,()=>wreck.skip())
  const shiftStatus=new ShiftStatus(hud.root,taxi,command)
  const pump=new PumpPanel(hud.root,command)
  const passenger=new TaxiPassenger(view.scene,car,roads)
  const curbside=new Curbside(view.scene,city)
  const exchange=new KeyExchange(view.scene,car,roads,passenger)
  const markers=new CabMarkers(view.scene,roads)
  markers.root.userData.omitFromProbe=true
  const phone=new DashboardPhone(hud.root,car,roads,view,taxi,nav,command)
  const menu=new Menu(prefs,view,command,edit)
  shiftStatus.account=cloud;shiftStatus.boards=boards;shiftStatus.board=start.board
  void boards.send()
  menu.career=()=>{
    if(test)return {title:'Test drive · '+clock(test.left)+' left',detail:'Nothing here is saved. Your own shift is waiting.',home:'End test drive'}
    const b=taxi.book,state=cloud.state
    const saved=state==='saved'?'Saved to '+cloud.label:state==='offline'?'Saved in this browser · Patch is out of reach':state==='guest'?'Saved in this browser':''
    return {title:b.tier.name+' driver · '+standingLine(b.reputation),detail:[b.tier.perk,saved].filter(Boolean).join(' · '),
      keep:state==='guest'?()=>void cloud.signIn():undefined,home:'Start screen'}
  }
  accountChanged=()=>{void boards.send();shiftStatus.refresh();leaderboard.refresh();fitOut();if(menuState!=='shop'&&!first)void handOver();if(menuState==='pause')menu.sync()}
  const canDrive=()=>menuState==='drive'&&!first&&!busy&&!focusLost
  function release(){
    horn=false;audio.horn(false);extras.reset();view.highBeam=view.flashDark=false;taxi.book.flush(true)
  }
  window.addEventListener('pagehide',()=>{shift.flush(true);cloud.flush()})
  const input=new Input(canvas,canDrive,command,(dx,dy,mouse)=>view.drag(dx,dy,mouse),on=>{view.held=on},()=>{void audio.unlock().catch(()=>{})},()=>{release();cockpit.letGo()},selectGear,()=>prefs.transmission==='auto')
  const cockpit=new CabinInput(canvas,view,car,radio,canDrive,command)
  function syncSettings(){
    view.pipeline.motionBlur=prefs.motionBlur
    hud.hints=prefs.hints;hud.dress(prefs.newYear)
    audio.setMuted(prefs.muted);audio.setVoices(prefs.voices);radio.setMuted(prefs.muted)
    view.refreshTime()
    rerender=true
  }
  let lying=+season.on
  function celebrate(){
    setSeason(prefs.newYear)
    weather.winter=season.on;weather.refresh()
    // On the road the snow settles or melts, so the grip never changes under the wheels at once.
    if(!canDrive())lying=+season.on
    showWeather(0)
    // The start screen shows the street as it stands, so nothing here may wait for the next drive.
    decorations.show(season.on);decorations.refresh(state);car.festive(season.on)
    people.redress();radio.season()
    rerender=true
  }
  function showWeather(dt:number){
    roads.wet=palette.rain.value=weather.wet
    view.raining=weather.rain>.035
    view.overcast(weather.clouds)
    lying=clamp(lying+(season.on?dt:-dt)/3,0,1)
    snowCover.value=lying
    roads.snow=lying*(.78+.22*weather.snow)
    view.snowing=weather.snow>.05
  }
  function edit(key:keyof Preferences|'camera'|'time',value:number|string|boolean){
    if(key==='time'){online.setTime(+value);view.setTime(+value);view.automaticLights=true}
    else if(key==='camera'){view.mode=+value===0?0:1;view.reset()}
    else{
      Object.assign(prefs,{[key]:value})
      if(key==='transmission'){physics.setTransmission(value as Transmission);hud.showHints()}
      if(key==='hints')hud.showHints()
      if(key==='newYear')celebrate()
      if(key==='quality'){prefs.graphicsPicked=true;view.setQuality(prefs.quality);car.lighten(prefs.quality<0);city.replan()}
      persist(prefs)
    }
    syncSettings()
  }
  // A game that crawls asks once whether to go down to Low. It never does so on its own.
  const slowPlay=new SlowPlay()
  const graphicsOffer=new GraphicsOffer(hud.root,yes=>{
    prefs.lowAsked=true
    if(yes)edit('quality',-1)
    else{prefs.graphicsPicked=true;persist(prefs)}
    offerGraphics()
    canvas.focus({preventScroll:true})
    hud.notify(yes?'Low graphics on · Change it in Settings':'Graphics stay as they are · Change it in Settings',3000)
  })
  // Someone who picked Balanced or High keeps it unasked. Economy was picked to get rid of the crawl, so there Low is news.
  function offerGraphics(){
    graphicsOffer.show(slowPlay.offer&&!prefs.lowAsked&&(prefs.quality===0||prefs.quality>0&&!prefs.graphicsPicked),prefs.quality)
  }
  const controlsInUse=():Controls=>input.onPad?'pad':matchMedia('(pointer:coarse)').matches?'touch':'keys'
  function greet(){
    const career:Career={rides:shift.rides,dinars:shift.dinars,car:carOf(shift.car)?.name??'',busy:onShift&&taxi.active}
    if(test)start.report(test,career,controlsInUse());else start.welcome(career,controlsInUse())
  }
  function change(next:typeof menuState){
    const before=menuState
    if(before===next)return
    input.clear()
    menuState=next
    if(next==='start')online.leave()
    else if(next!=='drive')online.away()
    hud.root.hidden=next!=='drive'
    // A shift that was saved as a wreck has drawn its slip before the start screen opens.
    if(next!=='drive')shiftStatus.away()
    if(next==='drive'){
      canvas.focus({preventScroll:true})
    }
    menu.visible(next==='pause')
    if(next==='start'){
      greet()
      display={angle:'car',lamp:false,turn:0}
    }else if(before==='start'){
      start.hide();display=undefined
      view.present()
    }
    if(next==='map')atlas.open();else if(before==='map')atlas.hide()
    if(next==='bets')bets.open();else if(before==='bets')bets.hide()
    if(next==='shop'){
      if(test)shop.clock=clock(test.left)+' left'
      shop.open()
    }
    else if(before==='shop'){
      shop.hide();display=undefined
      view.present();fitOut()
      void handOver()
    }
    audio.pause(!canDrive());radio.pause(!canDrive())
    rerender=true
  }
  function photo(){
    const sign=markers.root.visible
    markers.root.visible=false
    try{view.draw(true)}finally{
      markers.root.visible=sign
    }
    canvas.toBlob(blob=>{
      if(!blob){note('Unable to save photo');return}
      const url=URL.createObjectURL(blob),el=document.createElement('a')
      el.href=url;el.download='Beograd-'+new Date().toISOString().slice(0,19).replaceAll(':','-')+'.png'
      el.click();setTimeout(()=>URL.revokeObjectURL(url),12000)
      if(menuState==='drive')note('Photo saved')
    },'image/png')
  }
  function selectGear(gear:Gear){
    if(!canDrive()||taxi.wrecked)return
    if(state.transmission==='auto')edit('transmission','manual')
    const error=physics.shift(gear,input.clutch)
    if(error)note(error)
  }
  function toggleFullscreen(){
    const f=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()
    f?.catch(()=>note('Full screen unavailable'))
  }
  let switching=false
  /** The driver has been at the wheel since the page opened. */
  let started=false
  /** Put these books in the taxi, with the car they own, where their shift begins or left off. */
  async function takeOver(book:ShiftBook){
    if(busy||switching)return false
    switching=true;start.wait(true)
    try{
      finishService();taxi.off()
      onShift=false
      taxi.book=book;shop.serve(book);bets.serve(book)
      fresh.clear();shiftStatus.reset()
      adopt();tune();swapped=false
      await showCar(book.car,book.fitted)
      const stop=book.rides?taxi.resumeStop:undefined
      if(!await go(stop?.x??shiftStart.x,stop?.z??shiftStart.z,stop?.heading??shiftStart.h,true,undefined,true))return false
      nav.clear();wreck.clear()
      car.repair();dentCar()
      view.automaticLights=true;view.setTime(2)
      view.mode=1
      // Mila's ride teaches the game. A driver who has had her aboard gets somebody else.
      if(book.rides||book.lastFare)taxi.resume(state)
      else taxi.first()
      return true
    }finally{switching=false;start.wait(false)}
  }
  /** Leave the start screen for the driver's own shift. */
  async function toShift(){
    if(busy||switching)return
    if(!onShift){
      if(!await takeOver(shift)){start.problem('Unable to load the street. Try again.');return}
      onShift=true;test=undefined
    }
    started=true
    testClock.hidden=true
    change('drive')
    view.reset(true)
    if(taxi.stage==='offer')audio.cue('request')
  }
  /** Ten minutes in any car. It opens at Žika's, with the clock standing still. */
  async function toTest(){
    if(busy||switching)return
    shift.flush(true)
    const next=new TestDrive()
    if(shift.career)next.book.lastFare=1+Math.floor(Math.random()*500)
    if(!await takeOver(next.book)){
      // Whatever is in the taxi now, the way back to the shift is through its own books.
      taxi.book=shift;shop.serve(shift);bets.serve(shift);test=undefined
      start.problem('Unable to load the street. Try again.')
      return
    }
    test=next
    testClock.hidden=false
    view.reset(true)
    change('shop')
  }
  function command(action:Action){
    if(leaderboard.open){leaderboard.command(action);return}
    if(busy||switching)return
    if(menuState==='start'){
      if(action==='fullscreen')toggleFullscreen()
      else if(action==='accept'||action==='pause'||action==='cancel'&&started&&onShift)void toShift()
      else if(action==='refuel')void toTest()
      // B on a controller. The C key has nothing to do here.
      else if(action==='camera'&&input.onPad)start.board?.()
      return
    }
    if(action==='home'){if(test)endTest();else change('start');return}
    if(taxi.wrecked){
      if(wreck.playing){if(action==='accept')wreck.skip()}
      // Enter takes the offer on the slip: a life, or the rebuild when the cash covers it.
      else if(action==='accept'&&taxi.book.canRevive)void reviveTaxi()
      else if(action==='accept'&&taxi.book.canRebuild)void rebuildTaxi()
      else if(action==='accept'||action==='restartShift')void beginShift(true)
      return
    }
    if(action==='restartShift'){change('drive');void beginShift(true);return}
    if(action==='station'){
      // Fuel and repairs are sold at the pumps: guide the driver to one.
      const near=forecourt.nearest(state)
      if(!near||taxi.active)return
      let route:ReturnType<typeof routeBetween>=null
      for(const goal of pumpGoals(near.site))if((route=routeBetween(roads,state,goal)))break
      if(!route){note('No road to '+near.site.name);return}
      nav.use(route);change('drive');note('Route to '+near.site.name)
      return
    }
    if(action==='refuel'&&menuState==='drive'&&!station&&taxi.press())return
    if(action==='refuel'||action==='repair'||action==='fix'){
      // The controller's X also calls the tow when the tank is empty.
      if(menuState==='drive'&&!taxi.locked&&(action!=='refuel'||!atPump()))serve(action==='refuel')
      return
    }
    if(menuState==='shop'){
      if(action==='cancel'||action==='shop'||action==='pause')change('drive')
      else if(action==='map'||action==='fullscreen'){if(action==='map')change('map')}
      else shop.command(action)
      if(action!=='fullscreen')return
    }
    if(menuState==='bets'){
      if(action==='cancel'||action==='bets'||action==='pause')change('drive')
      else if(action==='map')change('map')
      else if(action==='fullscreen')toggleFullscreen()
      else bets.command(action)
      return
    }
    if(action==='bets'){change('bets');return}
    if(action==='shop'){change('shop');return}
    if(action==='cancel'&&radio.open){radio.close();return}
    if(action==='cancel'||action==='pause'){
      change(menuState==='drive'?'pause':'drive');return
    }
    if(action==='map'){change(menuState==='map'?'drive':'map');return}
    if(action==='fullscreen'){
      toggleFullscreen();return
    }
    if(action==='photo'){if(menuState!=='map')photo();return}
    if(action==='accept'||action==='skip'){
      if(menuState!=='drive'||taxi.locked)return
      // At the pump Enter fills the tank, and with an empty one it calls a tow.
      if(action==='accept'&&atPump())return
      if(!taxi.active)phone.tap(action==='accept')
      if(action==='skip'){
        if(taxi.active)taxi.cancel()
        else if(taxi.stage==='offer')taxi.offer(state)
        else taxi.off()
      }else if(taxi.stage==='offer'){
        nav.clear();taxi.accept(state)
        hud.showHints()
      }else if(taxi.stage==='missed'){
        if(taxi.fare.intro)void beginShift(false,true)
        else if(taxi.deserted){nav.clear();taxi.offer(state)}
        else{taxi.stage='offer';taxi.accept(state)}
      }else if(!taxi.active){
        if(taxi.outside)note('No fares on the old map · Drive back to the taxi zone')
        else{nav.clear();taxi.offer(state)}
      }
      return
    }
    if(action==='free'){
      taxi.off();change('drive');note('Free drive · Enter for fares');return
    }
    if(menuState!=='drive')return
    switch(action){
      case 'rakija':case 'coffee':{
        if(fresh.left(action)>.9)break
        const rakija=action==='rakija'
        if(!taxi.book.use(action)){note((rakija?'No šljivovica left':'No coffee left')+' · '+toShop);break}
        fresh.take(action)
        audio.cue('bonus');note(rakija?'Živeli! The car feels lighter':'Strong coffee · Sharper hands')
        break
      }
      case 'treat':
        if(fresh.treat)note(taxi.fare.name+' already has a ratluk')
        else if(taxi.stage!=='riding')note('Ratluk is for a rider in the cab')
        else if(!taxi.book.use('treat'))note('No ratluk left · '+toShop)
        else{fresh.take('treat');audio.cue('bonus');note(taxi.fare.name+' takes a ratluk · Better chance of a big tip')}
        break
      case 'beacon':
        if(!taxi.book.fitted.includes('beacon')){note(taxi.book.owns('beacon')?'The blue light is in the garage':'Žika sells a blue light · '+toShop);break}
        fresh.beacon=!fresh.beacon
        note(fresh.beacon?'Blue light on · Traffic moves over':'Blue light off')
        break
      case 'fee':
        if(!taxi.press()&&taxi.stage==='riding'&&taxi.act?.open)note('Let him get over the last one')
        break
      case 'portrait':
        if(Math.abs(state.speed)>.5)note('Stop to see the driver')
        else view.reset(false,!view.portrait)
        break
      case 'center':view.center();break
      case 'console':
        if(Math.abs(state.speed)>2.5)note('Stop to inspect the dashboard')
        else{
          if(!view.inCabin)edit('camera',1)
          view.inspectConsole()
          if(view.consoleView)note('Click controls · Y to look up')
        }
        break
      case 'radio':radio.togglePanel();break
      case 'power':radio.power();break
      case 'tunePrev':radio.tune(-1);break
      case 'tuneNext':radio.tune(1);break
      case 'gearbox':{
        const i=(modes.indexOf(prefs.transmission)+1)%3
        edit('transmission',modes[i]);note(modeNames[i]);break
      }
      case 'upshift':case 'downshift':selectGear(clamp(state.gear+(action==='upshift'?1:-1),-1,gearsOf(taxi.book.car)) as Gear);break
      case 'restartTap':{
        if(taxi.book.dry){note(dryNote());break}
        if(state.stalled){
          physics.shift(0,1)
          physics.start(1)
          car.switches.ignition()
          note('Engine started · Neutral')
        }
        break
      }
      case 'starter':{
        if(taxi.book.dry){note(dryNote());break}
        const stopped=state.stalled,err=physics.start(input.clutch)
        if(stopped&&!err)car.switches.ignition()
        note(err||(stopped?'Engine started':'Engine running'));break
      }
      case 'time':edit('time',(view.time+1)%times.length);note(times[view.time]);break
      case 'newYear':edit('newYear',!prefs.newYear);note(prefs.newYear?'New Year mode on':'New Year mode off');break
      case 'sound':edit('muted',!prefs.muted);note(prefs.muted?'Sound off':'Sound on');break
      case 'camera':edit('camera',view.portrait?view.mode:(view.mode+1)%cameras.length);note(cameras[view.mode]);break
      case 'turnLeft':car.switches.select(-1);break
      case 'turnRight':car.switches.select(1);break
      case 'hazard':car.switches.select(2);break
      case 'lights':view.automaticLights=false;view.lights=!view.lights;car.switches.dipper(view.lights);note(view.lights?'Headlights on':'Headlights off');break
      case 'hud':hud.toggle();break
    }
  }
  // The games go on while the taxi is on the road. Goals come up on the phone.
  function followBets(dt:number){
    const {goals,result}=taxi.book.follow(dt)
    for(const {game:{match,score,good},goal} of goals)
      phone.flash({title:'GOAL  '+minuteText(goal.minute)+(good?'  ·  coming in':'  ·  not yet'),line:match.home.short+' '+score.join('–')+' '+match.away.short,good})
    if(!result)return
    const {pays,missed}=result
    bets.ended(result)
    phone.flash({title:pays?'SLIP WON':'SLIP LOST',line:pays?'+'+rsd(pays):missed===1&&result.games.length>1?'One match let you down':missed+' of '+result.games.length+' missed',good:!!pays},6)
    audio.till(!!pays)
    if(pays)hud.notify('Bethoven Bet · Your slip came in · +'+rsd(pays)+(test?' · Test drive only':''),3200)
  }
  const rsd=(n:number)=>n.toLocaleString('sr-Latn-RS')+' RSD'
  const priceTag=(n:number)=>taxi.book.trial?'Free':rsd(n)
  const dryNote=()=>'Out of fuel · '+(input.onPad?'X':handheld?'Tap the note':'Enter')+' to call a tow'
  // Enter at the pump. True when the key was used here.
  function atPump(){
    const b=taxi.book
    if(service){finishService();return true}
    if(station&&Math.abs(state.speed)<.6&&b.canRefuel){serve(true);return true}
    if(b.dry&&!station){tow();return true}
    return false
  }
  function serve(fuel:boolean){
    const b=taxi.book
    // The key that started the job stops it too.
    if(service){finishService();return}
    if(taxi.locked||taxi.wrecked)return
    if(!station){note(fuel?'Pull up at a gas station to refuel':'Pull up at a gas station for repairs');return}
    if(Math.abs(state.speed)>.6){note('Stop at the pump first');return}
    if(fuel){
      const sale=PumpSale.start(b,false)
      if(!sale){note(b.tankSize-b.fuel<2?'The tank is full':'Not enough cash for fuel');return}
      service={site:station,sale,restart:state.stalled&&prefs.transmission!=='clutch'}
    }else{
      if(!b.damage){note('Nothing to repair');return}
      const sale=PumpSale.start(b,true)
      if(!sale){note('Not enough cash for repairs');return}
      service={site:station,sale,restart:false}
    }
    hud.showHints()
    input.clear()
  }
  // The job is done, or the driver has had enough. Either way it is paid for.
  function finishService(){
    if(!service)return
    const {sale,restart}=service,b=taxi.book,cost=sale.paid?' · −'+rsd(sale.paid):''
    service=undefined
    sale.close()
    if(taxi.wrecked)return
    if(sale.repair){
      if(sale.amount){
        car.repair()
        dentCar()
      }
      note((b.damage?'Repaired to '+b.condition+'%':'Car repaired')+cost)
    }else{
      // An automatic that ran dry starts again by itself once there is fuel.
      if(restart&&state.stalled&&!b.dry&&!physics.start(1))car.switches.ignition()
      const litres=(sale.amount<9.95?sale.amount.toFixed(1):Math.round(sale.amount))+' L'
      note(cost||b.trial?(b.fuel>b.tankSize-.5?'Tank full':'Topped up')+' · +'+litres+cost:'The attendant spots you '+litres)
    }
    audio.cue('bonus');hud.showHints()
  }
  function tow(){
    const near=forecourt.nearest(state)
    if(!near||busy)return
    const site=near.site,cost=taxi.book.tow()
    go(site.x,site.z,site.heading,false,undefined,true,true).then(ok=>{
      if(ok)note('Towed to '+site.name+(cost?' · −'+rsd(cost):' · no charge this time'))
    })
  }
  async function beginShift(restart:boolean,retry=false){
    nav.clear()
    const stop=restart?taxi.savedStop:first&&taxi.book.rides?taxi.resumeStop:undefined
    const {x,z,h}=stop?{x:stop.x,z:stop.z,h:stop.heading}:shiftStart
    const ok=await go(x,z,h,true,undefined,true)
    if(!ok)return
    if(restart){
      taxi.restart(state)
      fresh.clear();fitOut()
      wreck.clear()
      view.automaticLights=true
      view.setTime(2)
      car.repair()
      view.mode=1;view.reset(true)
      radio.pause(false);audio.pause(false)
      hud.showHints()
      // The car bought since the save is gone too. Stand the old one on its own wheels.
      await handOver()
    }else if(first&&taxi.book.rides)taxi.resume(state)
    else{
      taxi.first()
      if(retry)taxi.accept(state)
    }
  }
  // The written-off taxi comes back from the workshop to the last street it
  // was driven on, with the shift's rides, cash and standing as they were.
  async function rebuildTaxi(){
    const p=lastSafe
    if(!await go(p.x,p.z,p.h,false,p.y)||!taxi.rebuild(state))return
    wreck.clear()
    car.repair()
    view.reset(true)
    radio.pause(false);audio.pause(false)
    audio.cue('bonus');note('Car rebuilt · −'+rsd(rebuildPrice))
  }
  // A life: the same car, sound again, on the same street with the same ride.
  async function reviveTaxi(){
    const p=lastSafe
    if(!await go(p.x,p.z,p.h,false,p.y,false,true)||!taxi.revive(state))return
    wreck.clear()
    car.repair()
    view.reset(true)
    radio.pause(false);audio.pause(false)
    if(test){note('A fresh car from Žika · The clock is running');return}
    const {lives}=taxi.book
    audio.cue('bonus');note('Back on the road · '+(lives?lives+(lives>1?' lives':' life')+' left':'No lives left'))
  }
  async function go(x:number,z:number,h?:number,intro=false,y?:number,exact=false,keepRide=false){
    if(busy)return false
    const p=roads.place(x,z,h,false,y)
    if(!p||!onMap(exact?x:p.x,exact?z:p.z,RIM+6)){note('Choose a street on the map');return false}
    if(exact){
      p.x=x;p.z=z;p.y=y??roads.land.at(x,z);p.heading=h??p.heading
    }
    finishService()
    if(!keepRide)taxi.off()
    online.away();busy=true;input.clear();audio.pause(true);radio.pause(true)
    const loading=window.setTimeout(()=>{splash.hidden=false},150)
    if(!first&&dist(p,state)>190){
      splash.hidden=false;progress(.12,p.road.name||'Beograd')
    }
    try{
      await city.prepare(p,n=>progress(first?.44+n*.13:.15+n*.8,p.road.name||'Preparing streets…'))
      physics.reset(p.x,p.y,p.z,p.heading)
      view.pipeline.reset(true)
      car.arms.reset(state.gear)
      parked=settled=true
      grove.update(city,p.x,p.z);trams.lay();props.update(0,state)
      traffic.reset(state);trams.reset(state,traffic.cars,traffic.density);people.reset(state,traffic.cars)
      if(keepRide)taxi.relocated(state)
      effects.reset();wetTime=streetTimer=rolled=0
      lastSafe={x:p.x,z:p.z,h:p.heading,y:p.y};warned=false;abroad=!inside(p.x,p.z)
      lastStreet=p.road.name
      view.reset(intro);view.lookingBack=false;rerender=true
      progress(first?.60:1,first?'Lighting the streets…':'Ready')
      return true
    }catch(e){
      console.error(e)
      if(first)throw e
      note('Unable to load that part of the city')
      return false
    }finally{
      busy=false;audio.pause(!canDrive());radio.pause(!canDrive())
      clearTimeout(loading)
      if(!first)splash.hidden=true
    }
  }
  // The taxi is gone, against a wall or under water. Play its last scene.
  function endShift(sunk:boolean){
    input.clear();nav.clear();radio.pause(true);car.switches.select(2)
    physics.killEngine();wreck.start(state,nearby,sunk)
  }
  // Only for a taxi off the edge of the map or below its streets, which has
  // no way to drive out. There is no control for it.
  function returnToRoad(message:string,back=false){
    const p=lastSafe
    go(p.x,p.z,back?p.h+Math.PI:p.h,false,p.y,false,true).then(ok=>{if(ok)note(message)})
  }
  syncSettings()
  physics.setTransmission(prefs.transmission)
  // Every shift starts with Mila or resumes at its last stop. Nothing in
  // the address or on the map places the taxi anywhere else.
  await beginShift(false)
  busy=true
  await background
  passenger.update(0,state,taxi.passenger,exchange.reach)
  trams.prime(state,view.time===2||weather.headlights)
  await view.pipeline.warmup(view.scene,view.camera,view.quality,n=>progress(.60+n*.24,'Lighting the streets…'))
  // The first draw uploads the city meshes and can block the main thread.
  // Commit the new status and bar transition to the compositor first.
  progress(.85,'Starting your shift…')
  if(!document.hidden)await new Promise<void>(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)))
  busy=false
  first=false
  audio.pause(!canDrive())
  function endTest(){
    wreck.clear();taxi.off()
    change('start')
  }
  function tick(dt:number){
    if(busy||focusLost)return
    const controls=input.poll(dt,physics.willStep(dt))
    if(!canDrive()){
      if(menuState==='map')online.map()
      if(menuState==='start'&&!switching&&start.how!==controlsInUse())greet()
      if((menuState==='shop'||menuState==='start')&&!busy&&!first)render(dt,true)
      else if(rerender&&menuState==='pause')render(0,false)
      return
    }
    if(test){
      const warn=test.run(dt,state.speed)
      testClock.lastElementChild!.textContent=clock(test.left)
      testClock.classList.toggle('low',test.left<=60)
      if(warn)hud.notify(warn>=60?'One minute of the test drive left':warn+' seconds left',2600)
      // A last crash plays out before the drive ends.
      if(!wreck.playing&&(test.over||taxi.wrecked)){endTest();return}
    }
    if(taxi.wrecked&&!wreck.playing){online.away();if(rerender)render(0,true);return}
    if(wreck.playing){
      dt=wreck.advance(dt)
      if(!wreck.playing){
        audio.pause(true)
        if(!test)render(0,true)
        else if(test.over)endTest()
        else void reviveTaxi()
        return
      }
      Object.assign(controls,{throttle:0,brake:.4,steer:0,clutch:1,brakeOnly:true,handbrake:false,
        horn:false,flash:false,nitro:false,lookBack:false})
    }
    const roomAge=online.clock(weather)
    if(roomAge===undefined){view.advanceTime(dt);weather.advance(dt)}
    else traffic.clock=roomAge-dt
    showWeather(dt)
    if(taxi.locked||service){
      controls.throttle=0;controls.brake=1;controls.steer=0;controls.clutch=1
      controls.brakeOnly=true;controls.handbrake=false
    }else if(taxi.walkout){
      // The rider wants out. The taxi comes to a stop, and the wheel stays with the player.
      controls.throttle=0;controls.brake=Math.max(controls.brake,.55);controls.clutch=1
      controls.brakeOnly=true;controls.nitro=false
    }
    if(service&&(station!==service.site||service.sale.run(dt)))finishService()
    controls.horn=controls.horn||cockpit.horn
    const hint=extras.prepare(dt,controls,taxi.book.nitro,taxi.locked)
    if(hint)note(hint)
    view.highBeam=extras.flashing
    view.flashDark=extras.dark
    if(extras.flashStarted)car.switches.flash()
    view.lookingBack=controls.lookBack
    horn=controls.horn
    // Leave the handbrake set until the first pedal input on a hill start.
    if(parked&&(controls.throttle>.03||controls.brake>.03||controls.handbrake||Math.abs(state.speed)>.6))parked=false
    if(parked&&state.transmission==='clutch')controls.handbrake=true
    physics.setPassenger(passenger.weightOnSeat)
    fresh.update(dt)
    // Whatever the rider was offered, it was for that ride.
    if(fresh.treat&&taxi.stage!=='riding'&&taxi.stage!=='leaving')fresh.treat=false
    const s=physics.step(dt,controls,taxi.book.nitro)
    if(physics.nitroUsed>0){
      taxi.book.spendNitro(physics.nitroUsed)
      if(!taxi.book.nitro)note('Nitro empty · '+toShop)
    }else taxi.book.flush()
    // The engine drinks from the tank, and stops when it is dry.
    const tank=taxi.book,had=tank.fuel
    tank.burn(burnRate(s)*dt)
    if(tank.dry&&!s.stalled)physics.cut()
    const nearPump=forecourt.nearest(s)
    if(had>0&&tank.dry)hud.notify(dryNote(),3200)
    else if(had>reserveLitres&&tank.lowFuel&&nearPump)hud.notify('Fuel low · '+nearPump.site.name+' is '+Math.round(nearPump.distance/10)*10+' m away',3200)
    shiftStatus.pump=nearPump&&{name:nearPump.site.name,distance:nearPump.distance}
    shiftStatus.pad=input.onPad
    forecourt.update(dt,s,palette.night.value,tank.fuel<tank.tankSize*.3||tank.condition<=60)
    const bayNow=forecourt.bay(s)
    if(bayNow!==station){station=bayNow;hud.showHints()}
    input.roadFeel(dt,s)
    for(const e of s.impacts){
      if(e.energy>0){
        if(!e.wheel)car.dent(e.localX,e.localZ,e.energy)
        view.shake(e.energy)
      }
    }
    traffic.impacts(s.impacts);people.impacts(s.impacts);props.impacts(s.impacts)
    const trafficLights=view.time===2||weather.headlights
    if(taxi.locked||service||station&&Math.abs(s.speed)<1)settled=true
    else if(Math.abs(s.speed)>2)settled=false
    const reply=traffic.update(dt,s,trafficLights,people.crossingUsers,{horn,flash:extras.flashStarted,waiting:settled,beacon:fresh.beacon})
    if(reply?.kind==='retort')audio.reply(reply,s)
    for(const honk of traffic.honks)audio.reply(honk,s,honk.kind)
    if(taxi.stage==='riding'&&!taxi.locked&&!taxi.walkout){
      const earned=taxi.passes.update(dt,s,traffic.cars,reply)
      if(earned){
        hud.notify('Clean pass · +'+earned+' RSD tip',1550)
        audio.cue('bonus')
      }
    }
    trams.update(dt,s,traffic.cars,traffic.clock,trafficLights)
    people.update(dt,s,traffic.cars,traffic.clock,car.arms.honking,
      taxi.pickup||taxi.stage==='offer'||taxi.stage==='boarding'?taxi.fare.pickup:taxi.stage==='leaving'?taxi.passenger:taxi.keys?taxi.via:undefined,extras.flashStarted)
    audio.shouts(people.fallen)
    if(people.struck&&taxi.dropTip())hud.notify('You hit a pedestrian · no tip for this ride',2600)
    audio.update(dt,s,controls.throttle,view.inCabin,traffic.cars,trams.vehicles,radio.mixLevel)
    city.update(s.x,s.z)
    grove.update(city,s.x,s.z);props.update(dt,s)
    decorations.update(dt,s)
    palette.trafficTime.value=traffic.clock
    const tunnel=isInTunnel(roads,s)
    view.pipeline.surfaces.lampSpill.shelter(tunnel,dt)
    if(view.automaticLights)view.lights=tunnel||view.time!==0||weather.headlights
    effects.update(dt,s,tunnel?0:weather.wet||(season.on?.3:0),view.time===2,wreck.sunk?999:taxi.book.severity,traffic.cars)
    if(nav.route&&(taxi.stage!=='off'||taxi.waiting))taxi.off()
    const stage=taxi.stage
    taxi.update(dt,s,passenger.approaching,{horn:controls.horn,radio:radio.powered,collecting:exchange.busy,
      stuck:heldUp(s,traffic.cars),retort:reply?.kind==='retort',rain:weather.rain>.1,night:view.time===2})
    if(taxi.stage==='receipt'&&stage!=='receipt'){
      const saved=taxi.book.justSaved&&!test
      if(taxi.bakshish)hud.notify('Bakšiš! '+taxi.fare.name+' leaves '+rsd(taxi.bakshish)+' on top'+(saved?' · Saved':''),2900)
      else if(saved)hud.notify('Saved · Get rekt and you start again from here',3600)
      // Say once that there is something to spend it on.
      else if(taxi.book.rides===1&&!taxi.book.parts.length)hud.notify((handheld?'Tap the shop button':'J opens Žika’s shop')+' · Rims, jelkice, rakija',3600)
    }
    if(!taxi.wrecked)followBets(dt)
    if(taxi.wrecked&&!wreck.playing){fresh.clear();car.writeOff();endShift(false)}
    markers.update(dt,taxi,s,hud.clean)
    nav.update(dt,s)
    streetTimer-=dt
    if(streetTimer<=0){
      const road=roads.snap(s.x,s.z,38,s.y,false,s.heading)
      lastStreet=road?.seg.road.name||'Beograd'
      streetTimer=.19
      // Said once on the way out and once on the way back, however the
      // street winds along the border.
      if(!taxi.wrecked){
        if(abroad?inside(s.x,s.z,30):!inside(s.x,s.z)){
          abroad=!abroad
          hud.notify(abroad?'Old map · No fares here, and the streets are less accurate':'Back in the taxi zone',abroad?4200:2600)
        }
        if(warned&&inside(s.x,s.z,185))warned=false
        // Only a driver with a ride has a reason to turn round.
        if(!warned&&!abroad&&taxi.active&&leavingZone(s)){
          warned=true;hud.notify('Taxi zone ends ahead',3000)
        }
      }
      if(road&&s.surface==='road'&&onMap(s.x,s.z,70)&&s.grounded&&!road.seg.road.tunnel&&road.seg.road.idx>=2&&dist(s,lastSafe)>30)lastSafe={x:s.x,z:s.z,y:s.y,h:s.heading}
    }
    if(taxi.wrecked){render(dt,true);return}
    wetTime=s.surface==='water'?wetTime+dt:0
    if(!onMap(s.x,s.z,RIM)){
      returnToRoad('The map ends here',true)
      return
    }
    if(wetTime>.78){taxi.drown();endShift(true);render(dt,true);return}
    // The taxi rolls back onto its wheels by itself. Wedged in where it
    // cannot, it goes back to the last street it was driven on.
    const lying=rolled
    rolled=s.overturned?rolled+dt:0
    if(lying<.7&&rolled>=.7)hud.notify('Rolled over · Back on your wheels in a moment',2600)
    if(rolled>10){
      returnToRoad('Back on the road')
      return
    }
    if(s.y<58){
      returnToRoad('Back on the road')
      return
    }
    render(dt,controls.handbrake)
  }
  // What the pump shows while the taxi stands in a bay.
  function pumpOffer(speed:number):PumpOffer|undefined{
    const b=taxi.book
    // The figure climbs while the pump runs.
    const tank=Math.ceil(b.fuel-1e-6)+' / '+b.tankSize+' L'
    const pad=input.onPad
    if(service){
      const {sale,site}=service
      return {station:site.name,tank,pad,busy:{repair:sale.repair,label:sale.repair?'Repairing':'Filling up',
        detail:sale.repair?'Condition '+b.condition+'%':'+'+sale.amount.toFixed(1)+' L',price:priceTag(sale.paid),done:sale.done}}
    }
    if(!station||Math.abs(speed)>1.6||taxi.locked||taxi.wrecked)return
    const room=b.tankSize-b.fuel,litres=Math.round(b.fuelOffer)
    return {station:station.name,tank,pad,
      fuel:b.fuelOffer>=1?{label:'Refuel',detail:'+'+litres+' L'+(b.fuelOffer<room-.5?' · all the cash covers':' · stop any time'),price:priceTag(b.fuelPrice),enabled:true}
        :b.fuelOnTheSlate?{label:'Refuel',detail:'A few litres on the slate',price:priceTag(0),enabled:true}
        :room>=2?{label:'Refuel',detail:'Not enough cash',price:priceTag(Math.ceil(room*b.litre)),enabled:false}
        :{label:'Tank full',detail:Math.round(b.fuel)+' of '+b.tankSize+' L',price:'',enabled:false},
      repair:b.damage?{label:'Repair',detail:!b.canRepair?'Not enough cash':b.condition+'% → '+Math.ceil(100*(b.health+b.repairOffer)/b.capacity)+'%'+(b.repairOffer<b.damage?' · all the cash covers':' · stop any time'),
        price:priceTag(b.canRepair?b.repairOfferPrice:b.repairPrice),enabled:b.canRepair}
        :{label:'No repairs needed',detail:'Condition 100%',price:'',enabled:false}}
  }
  function render(dt:number,handbrake:boolean){
    const s=physics.renderState
    if(view.portrait&&(Math.abs(s.speed)>.5||view.lookingBack))view.reset()
    // On other springs the body rides higher or lower over the same wheels.
    car.place(s,s.quaternion,wreck.depth)
    if(display){
      display.turn+=dt*.45
      const below=innerWidth<=760
      view.present(stageFor(display.angle,display.turn,below?.6:Math.min(450,innerWidth*.46)/innerWidth,below,car.shape))
      phone.stow()
    }
    // Nobody gets in or out while the driver is at the counter.
    const passing=menuState==='shop'||menuState==='start'?0:dt
    const rain=weather.rain&&!isInTunnel(roads,s)?weather.rain*(1-brankoRoof(s)):0
    // Flakes melt on the warm windscreen, and the wipers clear them now and then.
    const snow=weather.snow&&!isInTunnel(roads,s)?weather.snow*(1-brankoRoof(s)):0,melt=snow*.3
    effects.fall(dt,rain,snow,view.time===2);car.twinkle(dt,palette.night.value)
    car.update({...s,dt,horn,handbrake,aspect:view.camera.aspect,driverBusy:taxi.locked||taxi.wrecked||exchange.busy||s.impacts.length>0,damage:car.shape.id===driven?taxi.book.severity:0,inspecting:view.consoleView||view.tilt>.39&&view.orbit>.219,period:view.time,rain:rain||melt,wet:weather.wet,night:view.time===2,lights:view.lights,highBeam:view.highBeam,flashDark:view.flashDark,reverse:s.gear<0,cockpit:view.inCabin,vacant:view.stage?.vacant,beacon:display?display.lamp||fresh.beacon:fresh.beacon})
    curbside.update(passing,taxi,s)
    exchange.update(passing,s,taxi.exchange)
    passenger.update(passing,s,taxi.passenger,exchange.reach)
    car.passengerWindow(exchange.windowOpen,dt)
    car.door(passenger.doorOpen)
    audio.door(passenger.doorOpen,view.inCabin,car.windowFraction,car.arms.smoking.window)
    audio.voices?.position(view.inCabin,view.orbit)
    radio.speech(!!audio.voices?.talking,dt)
    car.forHire(taxi.free,palette.night.value)
    audio.horn(car.arms.honking)
    audio.instruments(car,s,rain,view.inCabin)
    if(canDrive())online.update(dt,s,car,audio,radio,fresh.beacon,taxi.free)
    view.pipeline.surfaces.roadLights.update(s,traffic.cars,trams.vehicles,view.lights,view.time===2||weather.headlights,view.quality,online.nearby)
    view.update(dt,s,car,city)
    if(menuState==='drive'){
      phone.update(dt,s,lastStreet)
      glovebox.update(taxi.book,fresh)
      shiftStatus.update(dt,s,wreck.playing)
      const offer=pumpOffer(s.speed)
      pump.show(offer)
      const b=taxi.book
      hud.update(dt,s,view,car.arms.honking,handbrake,car.arms.minuteOfDay,nav.step,
        offer?.busy?'Stop':offer?.fuel?.enabled?'Refuel':b.dry&&!station&&!taxi.locked?'Call a tow':taxi.active||taxi.outside&&taxi.stage==='off'?'':taxi.prompt)
    }
    view.pipeline.rearPass=view.inCabin&&car.renderMirror(view.renderer,view.scene,palette.mirror.captured)
    view.draw();rerender=false
  }
  // A phone short of memory takes the graphics away, and may not give them back.
  if(handheld)canvas.addEventListener('webglcontextlost',()=>{
    release();cloud.flush()
    busy=true;audio.pause(true);radio.pause(true)
    stopped('The phone stopped the graphics. Your last stop is saved.')
  })
  let prev=performance.now()
  document.addEventListener('visibilitychange',()=>{
    focusLost=document.hidden
    if(focusLost)online.away()
    audio.pause(!canDrive()||taxi.wrecked&&!wreck.playing);radio.pause(!canDrive()||taxi.wrecked)
    prev=performance.now()
    view.pipeline.reset()
    view.pipeline.budget.idle();slowPlay.idle()
  })
  window.addEventListener('resize',()=>{rerender=true})
  function frame(t:number){
    const elapsed=t-prev
    if(canDrive()&&!taxi.wrecked){
      view.pipeline.budget.observe(elapsed)
      slowPlay.observe(elapsed,view.pipeline.budget.lowest)
      offerGraphics()
    }else{view.pipeline.budget.idle();slowPlay.idle()}
    const dt=clamp(elapsed*.001,.0001,.065);prev=t
    tick(dt);requestAnimationFrame(frame)
  }
  tick(.016)
  busy=true
  progress(.96,'Starting your shift…')
  await view.pipeline.ready()
  progress(1,'Ready')
  await tip
  busy=false
  prev=performance.now()
  // The scripts that drive the game during development go straight to the wheel.
  if(!(import.meta.env.DEV&&navigator.webdriver)){change('start');render(0,true)}
  // Not before the start screen: a browser refuses music until the driver presses something.
  radio.pause(!canDrive())
  splash.hidden=true
  if(import.meta.env.DEV)Object.assign(window,{game:{go,online,shop,bets,fresh,fitOut,extras,cloud,taxi,phone,passenger,exchange,curbside,view,state,physics,car,city,roads,tick,input,keys:input.keys,traffic,trams,audio,radio,grove,wreck,props,people,slowPlay,effects,nav,atlas,hud,command,menu,start,toTest,toShift,get test(){return test},prefs,weather,edit,decorations}})
  requestAnimationFrame(frame);city.begin()
}
run().catch(e=>{
  stopped(String(e))
  console.error(e)
})
