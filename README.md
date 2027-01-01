# Žuta Smena · Belgrade Taxi

Take a yellow Yugo 45 through Belgrade. Accept a fare on the VOZI phone, pull up at the right curb, then follow the passenger's directions. A clean trip earns more dinars, even when you're late. People may change the plan on the way.

[Play Žuta Smena](https://01a29fc0a8df759b9a1ed79cb37fc3fb-production.patchusercontent.com/)

![The yellow Yugo at the Delta City crossing at night](docs/jurija-gagarina.webp)

*In-game view of Jurija Gagarina. Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).*

The link opens the game itself. It is also public on [Patch](https://patch.gg/games/yippee/zuta-smena), where anyone can find and play it. The source is free for noncommercial use: see [Licence](#licence). Files under `artifacts/` are recordings and test results that the scripts write locally. They are not in this repository or the game download.

## Play locally

Use Node.js 22.12+ or 24 and a desktop browser with WebGL 2 and hardware acceleration. The included browser assets include the city, car, people, dialogue and music. Playing requires no map key, paid account, Blender installation or model downloads.

```sh
npm ci
npm run dev
```

Open [the local game](http://127.0.0.1:5173/). For the optimized local build, run `npm run build`, then `npm run preview -- --port 4173 --strictPort` and open [the preview](http://127.0.0.1:4173/). Serve the folder over HTTP. Opening `index.html` as a file prevents the browser from loading the city worker and compressed tiles.

## Start screen

After loading, the game explains a ride in three steps and the main controls, and offers two ways to play. **Esc**, then **Start screen**, brings it back during a shift.

- **Start your shift**, or **Continue your shift** when there is a save. Rides earn dinars, dinars buy cars and parts, and progress is saved.
- **Test drive**: ten minutes in any car with any parts, all free at Žika's shop, where it starts. The clock runs only while driving. Fares work as usual and their pay is shown, but it counts for nothing. A wrecked car is replaced on the spot. The drive ends with a list of the cars and parts tried and what they cost in a real shift. **Esc**, then **End test drive**, stops it early.

A test drive has its own books (`src/taxi/test-drive.ts`) that are never written to the browser or to a Patch account. The real shift's cash, car, parts, damage and reputation are untouched. Starting one in the middle of a ride ends that ride, as reloading the page does, and the shift resumes at its last completed stop.

On a dev server, browsers driven by scripts skip the start screen. `game.command('home')` opens it there.

## First trip

1. Press **Enter** on **Start your shift**. It begins at 22:00 in the driver's seat on Bulevar kralja Aleksandra. The headlights come on automatically. The phone is on the dash above the radio. Press **Enter** or tap **Accept** for Mila.
2. Ease forward about 27 m and brake in the yellow bay at Madera. Wait for the passenger to get in.
3. After she boards, aim to reach Narodna skupština in 64 seconds. Follow the arrows and the phone. Brake in the green bay and wait for the receipt. Press **Enter** for the next fare.

Every rider expects you to reach the pickup in time. Once they're aboard, check the phone.

- **Target** (80% of offers) gives you a time to aim for. The fare drops gradually after zero. Taking 50% longer costs 25% of the fare. At twice the target time the deduction stops at 50%.
- **Rush** (10%) means a hard deadline. If the clock runs out, the rider asks you to stop, leaves without paying and costs you reputation.
- **No hurry** (10%) pays the full fare however long the trip takes.

Watch the driving tip on the phone. Passengers may comment on hard braking and sharp turns, but those maneuvers no longer reduce the driving tip or cost stars. Crashes still cost stars.

The driving tip is 18% of the quote for five stars or 8% for four, rounded to the nearest 10 RSD. At three stars or fewer the driving tip is gone.

Arriving late doesn't reduce the tip. For example, take 80 seconds on Mila's trip and you lose 56 RSD on time. A smooth five-star drive earns 80 RSD, bringing the total to 474 RSD before other bonuses.

The bottom strip shows the controls needed for the current drive. The Yugo starts in automatic.

| Control | Action |
| --- | --- |
| Enter | Accept a fare. At a pump, fill the tank. |
| R | Repair the Yugo at a gas station |
| W / S | Accelerate / brake and reverse |
| A / D | Steer |
| Q / E | Shift down / up. This switches to manual with an assisted clutch. |
| Space | Handbrake. Hold it while steering to drift through a corner |
| H / F | Honk / flash the high beams |
| W + N | Use nitro while accelerating |
| M | Open the VOZI phone and map, or find a gas station |
| Shift + M | Open Bethoven Bet on the phone. The street waits meanwhile. |
| J | Open Žika's shop for parts, drinks and nitro refills. The street waits meanwhile. |
| 5 / 6 / 7 | Drink a šljivovica, drink a coffee or offer the rider ratluk |
| 8 | Switch the "police" light on or off |
| 9 | Add a fee when Nigel, the English tourist, is in the cab |
| Esc, P | Open Settings and pause the game |

<details>
<summary>More shortcuts</summary>

| Control | Action |
| --- | --- |
| C | Switch between the driver's seat and chase view |
| Shift + C | See the driver while stopped. Drag to look around him. Press C or move off to return. |
| Mouse drag, Z, B, Y | Hold a mouse button and drag to look around, recenter, look back or glance down at the console. A plain click presses what is under the pointer and never moves the view. |
| 1–4, 0, minus | Choose a gear, neutral or reverse. Stop before reversing. **E** reaches the higher gears of the other cars. |
| G, Shift, I | Cycle transmission, hold the clutch in clutch mode or start the engine |
| Backspace | Skip an offer or cancel an active ride |
| V, K, [ and ] | Open the radio, switch it on or off, or change songs |
| Comma, period, slash | Left indicator, right indicator or hazards |
| T, L | Cycle the time of day or override automatic headlights |
| Alt + Enter, O, U, X | Fullscreen, mute, hide the display or save a photo |

</details>

Money, damage, dents, fuel, nitro, completed stops and personal records are saved in this browser when local storage is available. Reloading resumes at the last completed stop. Old shifts ending outside the current map resume on Bulevar kralja Aleksandra with the same earnings and condition. A taxi that leaves the map is put back on the road with its damage. Driving into the river writes off the car at once, however good its condition. When it is written off, the street turns gray and the camera pulls back before the end-of-shift slip. Press Enter to cut the scene short. The slip then offers the ways on. A life bought from Žika puts the car back on the same street with the ride, the cash and all parts as they were. Without one, 3,000 RSD in hand rebuilds the car, and the shift carries on with the rest of the cash. The last way is to start over.

The game saves the shift every third ride, once it is paid. Starting over goes back to the latest save: its last stop, the cash, the car and the parts owned then, in sound condition with a full tank. Anything bought later is gone. A driver who is wrecked before the third ride starts again with Mila, a plain Yugo and an empty pocket. Career totals and reputation are always kept.

Reputation is the driver's standing with the dispatcher. Five stars earn three points, three stars one, one star costs a point, and a missed fare costs two. There are four tiers: Rookie, Regular from 10 points, Trusted from 40 and Legend from 120. Their fares pay 10%, 20% and 30% more than a Rookie's. Regular adds long hauls across town, which pay 15% over the meter, and Trusted and Legend add premium riders who pay half as much again. A tier once reached is kept.

## Cab conversations

Some riders compliment a smooth stretch or complain about a hard stop or sharp turn. Each ordinary passenger has a 40% chance to make one such remark if there's a quiet moment, with at least 75 seconds between remarks across rides. Each of the four passenger voices has eight recorded reactions with English captions. See the [recording sheet](docs/driving-voices.md) and [voice model CSV](docs/driving-voices.csv).

From the first ride, passengers can chat about politics, football, gossip, medicine, conspiracy theories, law and theology. Each passenger has their own questions, and the driver has answers and stories of his own. These conversations cost nothing and leave the odds of a tip unchanged. The exchanges are in `src/taxi/knowhow.json`, with captions in `src/taxi/dialogue.json` and a [recording script](docs/know-how-voices.md).

## Riders with a story

From the fourth ride on, every third call is one of five riders who change how the ride is driven.

| Rider | What to do |
| --- | --- |
| Gane, drunk | Drive gently or he is sick on the seats. Stop for air when he asks. The radio helps. |
| Nigel, English tourist | Press 9, X on a controller, or tap the meter slip to add absurd fees. Stop before he gets suspicious. |
| Jovana, runaway bride | Keep moving. The wedding convoy is behind you. |
| Lana, influencer | Put on a show for her live stream. More viewers, bigger tip. |
| Marija, in labour | Drive fast, but gently during each contraction. |

All their lines are voiced and captioned. The characters, the full script and the file names are in [docs/new-riders.md](docs/new-riders.md).

## Žika's shop

Press **J** or the shop button to spend the shift's dinars. The car turns to show each part before you pay. Parts stay through a rebuild or a life but not through starting over, which brings back only what was owned at the save. They can be taken off and put back for free. Two parts for the same place, such as two sets of rims, swap over.

A clean ride can end with a *bakšiš*: 60% of the fare on top, at least 150 RSD. A stock Yugo never gets one. Each item below that mentions tips adds to the chance, up to 90%.

| Shelf | What is on it |
| --- | --- |
| Cars | Seven cars to trade the Yugo for. See below |
| Wheels | Four sets of flashy rims (+10% to +16% tips), rain, sport and semi-slick tyres, big suspension, lowered springs, racing gloves (+5% steering) |
| Engine | Short shifter, sport exhaust, nitro refills, a ten-second nitro bottle, and a plin conversion: 28 more litres at 7 RSD in place of 15 |
| Body | Three spoilers (the car comes without one), steel bumper plates (+25% strength), a bull bar (+50%), and an extra life for 2,000 RSD |
| Paint | Six resprays: cream, white, red, Danube blue, olive and graphite. Taxi yellow is always free to go back to |
| Cabin | Jelkice, deodorant, better cigarettes, fuzzy dice, a nodding dog, an icon of Saint Nicholas, a hanging cross and leopard seat covers, all for tips |
| Show | A blue rotating light that moves traffic ahead out of the way, underglow and a FAKE TAXI sticker |
| Kafana | Šljivovica (about 10% more top speed for a minute), coffee (sharper steering for 90 seconds) and ratluk (+25% tips on this ride) |

On Patch, a signed-in player's shift is also saved to their Patch account and follows them to other devices. Nobody has to sign in: the pause menu and the end-of-shift slip offer it, and guests keep playing from the save in their browser.

Patch also ranks signed-in players on two leaderboards: **Best shift**, the most ever grossed in one shift, and **Earned this week**, which adds up every fare and starts again on Monday (UTC). **Leaderboard** on the start screen and on the end-of-shift slip lists the top hundred of each with the player's own line marked, for guests too, and the slip shows the player's place on both. What a guest earns this week waits in their browser and counts if they sign in before the week is over. Test drives never count. The game reports its own scores (`src/taxi/boards.ts`), so a determined cheat can fake one. Take it down with `pch game leaderboard yippee/zuta-smena <board> --remove <player>`.

### Bethoven Bet

The green **BET** button on the VOZI phone, **Shift + M**, or the left bumper with the map button opens the driver's betting app. Six football games are on the coupon. Back 1, X or 2 on as many as you like, stake 50 to 1,000 RSD of the shift's cash, and every pick has to come in. One slip plays at a time.

The games run for two and a half minutes of driving, and only while driving. Goals come up on the phone, whose button shows the minute. The slip is settled at the final whistle, and winnings are cash like any other. They are not fares, so neither leaderboard counts them.

Odds and scores come from the same goal model (`src/betting/match.ts`), and the bookmaker keeps 7% on every pick, so a long slip loses more on average. A slip pays 50,000 RSD at most. The result is drawn when the slip is paid for and saved with it: reloading the page changes nothing, and starting over neither refunds a stake nor takes back a win.

In a test drive every bet is free and nothing won is kept.

The clubs, games and odds are made up. The names are deliberate bends of well-known ones, with two plain colours in place of a crest, and no club or bookmaker has any connection with the game. It is all in-game dinars, which cannot be bought or cashed out.

### Cars

Žika takes the car you drive as part of the price: 60% of what it costs new, less up to half of that for damage. The parts move over to the next car. Trading down pays the difference back. A car bought after the save is lost by starting over. Cars cannot be changed with a rider on board.

| Car | Class | Price in RSD | Fares | Tip chance | 0–100 km/h | Top speed | Gears |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Yugo 45 | Classic | 2,500 | | | 17 s | 142 km/h | 4 |
| Škoda Octavia, first series | Classic | 6,500 | +5% | +2% | 14 s | 157 km/h | 5 |
| Citroën C4 Cactus | City | 8,500 | +8% | +4% | 13 s | 160 km/h | 5 |
| Peugeot 408 | City | 12,000 | +13% | +6% | 11 s | 182 km/h | 8 |
| Toyota RAV4 | Comfort | 18,000 | +20% | +8% | 10 s | 180 km/h | 6 |
| Alfa Romeo Giulia | Comfort | 22,000 | +22% | +10% | 9 s | 197 km/h | 8 |
| Audi A6 | Premium | 32,000 | +33% | +16% | 9 s | 199 km/h | 7 |
| Mercedes-Benz E-Class | Premium | 36,000 | +40% | +20% | 9 s | 198 km/h | 9 |

The bigger cars also brake harder, hold more fuel and take more damage. The RAV4 and the Cactus shrug off kerbs and potholes. Each has its own cabin: a cloth and plastic dash with round clocks in the Octavia, leather straps and a travel trunk in the Cactus, two deep tubes and red hide in the Giulia, two touch screens and grey oak in the A6, and one wide screen over walnut and quilted leather in the E-Class. The instruments, displays, seats and steering wheels are different in every car.

Every car has its own gearbox too, from the Yugo's four gears to nine in the E-Class. In automatic, the cars from the yard change up early when the driver eases off and drop a gear or two when the pedal goes down. In manual, keys **1** to **4** pick the lower gears and **E** and **Q** reach the rest.

`scripts/cars` models all seven in Blender, with the cabins in `interiors.py`, and `src/cars` fits them to the game and draws their displays.

## Narodna radio

The radio is on when a shift starts, tuned to **Turbo**. Press **V** to open it. **Narodna**, **Turbo**, **Rap** and the original cassette under **Tape** have their own buttons, with the arrows or **[** and **]** to change songs. **K** switches the radio on or off without opening it. Your own files, and live FM outside the Patch build, are under the fold at the bottom. Each band remembers the last song during the session. Conversations in the cab briefly lower the music. The engine mix makes space for the radio while it is audible.

| Song | Style | Time |
|---|---|---|
| [Gagarinovo kolo](public/audio/narodna/gagarinovo-kolo.mp3) | Accordion-led kolo | 2m 02s |
| [Do zore na Savi](public/audio/narodna/do-zore-na-savi.mp3) | Starogradska ballad | 2m 28s |
| [Žuti taksi](public/audio/narodna/zuti-taksi.mp3) | Folk pop | 2m 14s |

The three instrumentals were generated for this game with OpenAI Sound and edited for consistent levels and radio fades. Narodna also carries eleven sung folk songs, and Turbo and Rap have eleven songs each. The newest four open each station. Those thirty-three have original Serbian lyrics and were generated with Google Lyria 4 ([track list](public/audio/radio/tracks.txt)). Each of the three stations has two fictional hosts who greet you, talk between songs and introduce the next one. After one song they run a longer segment, after the next a quick exchange. Listeners phone in to *Kafanski telefon* on Narodna, *Ljubavna hitna* on Turbo and *Otvorena linija* on Rap, and there are classified ads, a horoscope and the neighbourhood news. The display names the segment. **]** skips to the next song. The Serbian script, voices and mix are in [dj.py](scripts/radio/dj.py) and [shows.py](scripts/radio/shows.py). All the music and speech is served with the game. The first song loads when you start driving.

## Night traffic

- Tap **F** for two headlight flashes. Hold to repeat. The lights go dark between pulses and resume their previous setting afterward. Drivers ahead can signal and move right, or hug the curb where there is room. A flash reaches roughly 55 m. Parked vehicles, blocked lanes and crossing traffic can prevent a move. **H** honks and can get a reply. Watch the indicators before passing. Impatient drivers sometimes overtake, exceed the limit or creep through a red when the junction looks clear.
- Hold the accelerator and tap **N** for a short burst. Hold **N** for a longer run. The shot adds 30% more torque than the first kit, worth about 21 km/h in three seconds of third gear. In first and second the front tyres set the limit. The bottle holds six seconds. Press **J** and pick **Nitro refill** on the Engine shelf to spend 40 RSD per second used, up to 240 RSD for an empty stock bottle. Braking cuts the boost.
- With a passenger aboard, pass a responding car or use nitro to overtake a moving vehicle within six seconds. A clean pass earns 40 RSD, up to three per trip. Collect the tip at the destination. Parked vehicles, Glovo cyclists and Wolt scooters do not earn tips.
- The Yugo now starts with 4,000 points of health, twice the earlier 2,000, so the same knock costs half the percentage. Old saves retain their condition percentage and dents. Have it repaired at a gas station before it reaches zero or start a fresh shift after a write-off.
- Signposts, bollards, benches, parking meters, cabinets, parked scooters and bikes, and repair barriers break off when hit above about 11 km/h. The Yugo loses a little speed and some health and drives on. Slower than that they hold firm. Lamp posts, traffic lights, trees, kiosks and bus shelters always do. Broken pieces are back in place once the taxi is 230 metres away.
- Hit a Glovo cyclist or Wolt scooter above about 6 km/h and the machine goes down, the rider comes off and the order spills out of the pack. The taxi hardly slows, but the hit still costs some health and annoys a passenger. A lighter tap only makes the rider wobble and stop.
- About half the pedestrians notice a taxi that is about to hit them and leap or roll out of the way at the last moment. The rest freeze. Honk or flash the lights in good time and those in the way step aside. Hit one above about 6 km/h and they go flying, lie there for a moment and get up again. The Yugo loses some health, and a rider aboard leaves no tip for that trip. Everyone still dodges the other traffic. They cry out as they are hit, and then have something to say about it. Couriers do too. Turn voices off in Settings to silence them. The words are in `src/people/shouts.json`.
- The asphalt has potholes, more of them in side streets than on the boulevards. Each one jolts the car and tugs the steering towards the wheel that dropped in. Most are small and never cost any health. The craters do: they are up to two metres long, ringed with pale broken asphalt that shows from far down the street, and taking one above 25 km/h costs about half a percent at 50 km/h and more the faster you go. Slow down or steer around them. They stay in the same places from shift to shift and fill with water when it rains.
- Belgrade traffic has woken up. Drivers cruise a little over the limit and close up the gaps, and four in ten are the impatient kind who jump the green, squeeze a late amber and swap lanes to get past. Sit at a green light, dawdle or block a lane and the car behind lets you know: first a tap, then a double with the headlights, then a hand flat on the horn. Bump someone, cut in too close or come down the wrong side and you will hear about that too. Nobody honks while a fare is getting in or out, at a red light, or when you are giving way.

## Gas stations

Eighty-eight of Belgrade's filling stations sell fuel and repairs, each where OpenStreetMap places it: NIS Petrol, OMV, MOL, Lukoil, EKO, Gazprom, Knez Petrol and the smaller names. Every one has a pump island and a name sign beside its forecourt lane, under the mapped canopy where there is one. Their colours are picked by the game and are not the chains' own.

- Stop in the marked bay beside the pumps and a panel offers the two jobs with their prices. **Enter** fills the tank and **R** repairs the car. The meter counts up as they work. Press the same key again to stop, and you pay only for the litres or the repairs done so far. Both can also be clicked or tapped.
- The Yugo carries 32 litres, enough for about an hour of town driving, so one stop every few fares is plenty. A litre costs 15 RSD and a full tank about one good fare. With less cash the pump sells, or repairs, what the money covers. Hard acceleration at high revs and nitro use the most.
- The third gauge beside the money shows the tank. Below four litres it turns amber, a pin marks the nearest pump and the hint names it with the distance. The phone map shows every station, and its fuel button sets a route to the nearest.
- An empty tank stops the engine. **Enter** calls a tow to the nearest pump for up to 300 RSD. A driver with no money left is lent six litres.
- Repairs are now sold at the pumps instead of on the phone, at the same price as before. A new shift starts with a full tank, and so do saves from earlier versions.

`node --import tsx scripts/fuel/stations.mjs` rebuilds the pump bays in `src/fuel/sites.ts` from the map's fuel stations. It keeps pumps out of buildings and streets and skips a station with no room for a bay.

On a standard gamepad, click the left stick for the horn, press the upper face button (Y) for the high beams and click the right stick while accelerating for nitro. Hold the left bumper and press Y to accept a ride. At a pump, press the left face button (X) to fill the tank, or hold the left bumper and press X to repair. X again stops either job. With an empty tank X calls the tow.

## Behind the wheel

**C** switches between the driver's seat and chase view. Hold a mouse button and drag to look around. The pointer is a free cursor: the view turns the way the mouse moves and waits for you while the button is held. A press that stays within a few pixels is always a click, so the cab controls and the phone can be clicked without the view shifting. On a touch screen, drag a finger across the view to look and tap to work the controls.

The driver lifts two fingers to the horn pad and keeps his wrist behind the knuckles. During a tight turn he loosens his grip as a spoke passes underneath. The cabin wheel turns up to about 143° each way. This animation leaves the front tyre angles and handling unchanged.

Wait at the first offer for about seven seconds to see the driver take a drag. He rolls down the left window, exhales and flicks the ash outside. The gesture repeats at irregular intervals while parked or cruising steadily. Steering, braking hard or using the controls takes priority. He only glances toward the window when parked. Reduced motion turns off the smoke, flying ash and automatic glance.

The arms use fixed-length upper arms and forearms, with a moving shoulder and a small delay in each elbow's response. The wrist flexes as the fingers change grip. The round steel watch follows the same patch of skin as the forearm turns. It shares the game clock, pauses with the shift and glows at night.

The driver is the man in the [opening illustration](public/textures/zuta-smena.webp): bald, with silver temples, gold aviators, a toothpick, a white singlet and a teal towel. He is sculpted in `scripts/yugo_driver.py`. Rebuild the Yugo and seated character together with `blender -b --factory-startup --python-exit-code 1 -P scripts/yugo.py`. The same command paints his skin into `public/yugo/driver.webp`. The single Driver mesh uses one UV channel for the finish and for how far each part follows the head, and a second for the skin, cloth and lenses. The game adds the animated arms, hands and watch.

Run `node scripts/driver/hands.mjs` and `node scripts/driver/forearm.mjs` to rebuild the nine hand poses and skin texture. The watch is built in Three.js. With Vite running and FFmpeg on the path, `node scripts/driver/film.mjs --gestures` records the preview at 60 fps with the game's audio.

## Driving the Yugo

Tap **A** or **D** to make a small correction. Hold to take a tight turn. The wheel reaches its stop in about a fifth of a second, so the nose turns in as the key goes down, and at town speeds the driver keeps more lock: the taxi turns inside a 5 m radius at 20 km/h. At higher speeds the driver uses smaller steering angles and can wind on more opposite lock if the rear breaks loose. Steering, braking and acceleration all draw on the grip at each tyre. Try easing off the accelerator if the nose runs wide. Pull **Space** with the wheel turned to drift: the rear locks and breaks loose, and as long as you hold the key the driver works the lever and the front wheels to keep the car sideways at up to about 30° (`src/physics/drift.ts`). Steer less for a smaller angle or the other way to swing the tail across. Let go of Space to straighten out. With **S** held as well the rear stays locked, which spins the car around.

Hard braking now leaves rubber on the road and makes itself heard: a full stop from any speed howls at the tyres and lays a pair of dark stripes that stay for a few minutes, while the handbrake, a locked or spinning wheel and a fast bend taken at the limit each leave their own marks. The Yugo's worn brakes rush under the pedal and squeal over the last metres of a stop, and all of it is softer in the rain.

On a phone or tablet the game first says that it plays best on a computer, once per browser. To fit in a phone's memory it then runs with half-size textures, a shorter view and Economy graphics (`src/device.ts`). If the phone still drops the 3D view, a screen offers to start again. Computers are not affected.

**W** and **S** build pedal pressure gradually. Keyboard and touch braking include a threshold assist. With a standard gamepad, use the left stick, right and left triggers, D-pad up and down to shift, and the bottom face button for the handbrake. Full trigger pressure can lock the wheels. Supported controllers can vibrate on a shift, skid, bump or impact. Switching to the keyboard or enabling reduced motion turns that feedback off.

**Racing wheels** — Plug in the wheel, start a drive and press **Esc → Wheel**. Press a wheel button to wake the device, then select it. If it does not appear, try **Connect USB** in a desktop browser with [WebHID](https://developer.chrome.com/docs/capabilities/hid). Direct USB access needs a secure page or localhost and permission from the browser. A game embedded on another site may have restricted device access.

1. Center the wheel, take your feet off the pedals and click **Bind** beside Steering. Turn all the way right, then all the way left and return to center.
2. Bind each pedal separately by pressing it fully and releasing it. For standalone pedals, switch the device selector first. Inverted axes and two pedals on opposite halves of one axis are supported.
3. Open **Buttons & paddles** to assign shifts, horn, handbrake and other actions. Check the live bars and button lights. Click an assignment to redo it or **×** to clear it.
4. Adjust dead zone and sensitivity under **Steering & feedback**. The default steering keeps the driving assists. **Direct steering** gives full lock at any speed and leaves countersteering to you. Use **Settings → Manual + clutch** for a clutch pedal.

Bindings save in this browser. Reconnect direct USB devices after reloading. Release the throttle once after resuming or reconnecting. Uncheck **Racing wheel** to disable the bindings.

**Centering force** is experimental and opt-in each session. Bind steering through **Connect USB** on a compatible Logitech G27 or G29 in native mode. The light spring varies with speed and front tyre grip. Press **F8** to switch it off. Reduced motion disables it. Other devices can still use the controller vibration effects if the browser exposes a compatible actuator.

The gearbox starts in automatic. **S** brakes to a stop. Keep holding it for a second, or let go and press it again, to reverse, or press **G** to change mode. Manual mode lifts the throttle for upshifts and matches revs on downshifts. Full clutch mode leaves both to the driver. The Yugo's four ratios and final drive follow [FIA homologation form 5244](https://historicdb.fia.com/sites/default/files/car_attachment/1479135651/homologation_form_number_5244_group_a.pdf#page=8). The [Yugo 45 S specifications](https://www.autoweek.nl/auto/1024/yugo-45-s/) provide engine, turning circle and acceleration targets. The taxi's engine makes a fifth more torque than the stock car. A level run through the gears in the simulator takes about 17.5 seconds from 0 to 100 km/h with the driver alone, against 21.7 for the standard 45, and it tops out near 148 km/h.

If the taxi ends up on its roof or either side, wait a moment. Once it has come to rest it rolls back onto its wheels where it lies, free of charge, with the ride and its clock still running. If it is wedged in and cannot, it is put back on the last street it was driven on.

The 120 Hz model calculates spring and damper forces, weight transfer, wheel rotation and combined tyre slip at each corner. An open differential drives the front wheels. The display interpolates the last two poses for the car, camera and wheels. The car with its driver weighs 775 kg in the simulation. Boarding adds a nominal 70 kg as the rider settles into the seat. The seated pair is modelled as balanced left to right. Tyre curves, suspension, mass distribution and assists are game tuning estimates. Braking distances in the viewer describe this simulation on a flat road.

## Brankov most and Jurija Gagarina

![Karađorđeva and the masonry pier in Savamala](docs/savamala.webp)

*Game reconstruction. Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).*

Drive to Karađorđeva to take the uphill branch under the bridge. The masonry pier separates it from the street by the river. The upper lanes meet Brankova at grade. Across the Sava, Bulevar Mihajla Pupina climbs over both lanes of Sajmište. [Bridge notes and checks](scripts/spans/README.md) describe the terrain corrections and photographic references.

Drive to Jurija Gagarina for the shops and tram platforms at Belvil. The 34 additions between the station and Blok 45 include Delta City, A Blok, the old Blok 70 market, Pijaca Blok 44, Petica and the fuel stations. The market appears in its pre-fire form. The bus station combines several stages of construction. See the [site notes](scripts/landmarks/README.md) for reference dates and approximations.

## Drive the new streets

The [model notes](scripts/landmarks/README.md) document the mapped outlines, photographs and approximations for each stretch.

Press **M** between fares and search in Latin or Cyrillic, then set a route and drive there. The game always uses the normal shift start or the saved stop. The address takes no street, and the map does not move the taxi.

| District | Streets to search for |
|---|---|
| Savamala | Karađorđeva |
| City centre | Vasina, Studentski trg, PMF passage, Uzun Mirkova, Kolarčeva, Makedonska, Nušićeva, Francuska |
| Dorćol | Kralja Petra, Cara Dušana |
| Novi Beograd | Jurija Gagarina, Šest kaplara, Mihajla Pupina, Novi Merkator, Bulevar umetnosti, Zorana Đinđića |

## Quarters and the Sava waterfront

East of the Sava each ordinary house takes its walls, roof and balconies from its neighbourhood, height and place in the street. Vračar has rendered blocks from the sixties and newer ones clad in stone, Senjak and Dedinje have villas behind garden walls, and Karaburma has self-built family houses. The choice hangs on the map number of the house, so it never changes. The [quarter notes](scripts/quarters.md) list the 15 families.

Drive to Bulevar Vudroa Vilsona to see Beograd na vodi, with its towers, building sites and cranes. Linijski park, the Dorćol marina and the estate on Dunavski kej lie by the Danube. The [waterfront notes](scripts/landmarks/waterfront.md) describe both the towers and the baked models beside them. New landmarks include [Saborna crkva, the Patriarchate and Geozavod](scripts/landmarks/old-town.md), and [BIGZ, the Clinical Centre and the Prokop station](scripts/landmarks/sava-hills.md).

## City trees and street furniture

The streets of the old city have rows of planes, limes, maples and other trees, in pits, beds or mown strips. Streets seen in recent pictures follow them for species and side. The other rows follow a rule and are not observed. The [tree notes](scripts/trees.md) say which is which.

Kiosks, bus shelters, parking plates, containers, bollards, street name blades and trolleybus wires follow photographs from 2023 to 2026. Setts and cobbles run across the streets that have them. Light pieces come off when the Yugo hits them. The [street notes](scripts/city-things.md) list what no dated picture confirms, such as the zone borders.

## Weather and driving area

Every shift starts at 22:00. The first shower builds after 45–65 seconds of active play. The wipers, rain sounds, headlights, visibility and reflections follow the weather. Rain eases before the road dries, so leave extra braking room. The wipers park inside tunnels. Opening the map or pausing freezes the simulation and the weather.

**New Year** is an optional look of the city: snow, bare trees, the lights of Belgrade, Santa hats and a decorated taxi. Click the Santa hat on the start screen, or beside the camera and shop buttons while you drive, to turn it on or off. On the road the snow settles and melts over about three seconds, so the grip changes gradually. It is off until you do, whatever the date. Snow replaces the rain and the streets are slippery, so brake early. Riders allow a little more time. The radio gets a fifth station, **Božić**. [What follows the real city and what is made up](docs/christmas.md).

**M** opens the area overview. The yellow border encloses Novi Beograd, the centre, Dorćol, Banovo brdo, western Karaburma and parts of Vračar and Voždovac. Fares use the original 112 stops. The [map expansion](docs/east-belgrade.md) adds 66 stops for free driving only, including Gardoš, Cvetkova pijaca, Mali Mokri Lug, Kaluđerica and Rakovica. Try searching for **Cvetkova pijaca**, **Мали Мокри Луг** or **Kaludjerica**. The three Sava road crossings stay in service. The map zooms to the trip while you have a passenger. Search works with Latin or Cyrillic names. Set a route or pay for repairs between fares. The map does not move the taxi: every street is reached by driving there.

The streets beyond the yellow line are gray and open for free driving. Search for **Airport**, **BEG** or **Aerodrom** to plan a route to [Aerodrom Nikola Tesla](scripts/landmarks/airport.md). The airport includes the terminal, both runways, the control towers and Muzej vazduhoplovstva. The [airport boulevard](scripts/airport/README.md#the-boulevard) is complete in the game. In Surčin and other [outlying districts](scripts/gray/README.md), look for village shops, fenced gardens and overhead power lines.

An open offer leaves the phone at the border and comes back with the taxi. A rider already aboard stays in the car. The outermost districts, including Borča and Resnik, have no gas stations of their own, so an empty tank means a tow back to the zone. At the very edge of the map the game puts the taxi back on its last street, facing inward where the street allows.

## Graphics

In **Settings → Time of day**, select **Afternoon**, **Golden hour** or **Night** to keep that light across shifts and reloads on this device. Choose **Auto** to resume cycling from the current light. Auto starts new shifts at night and changes every five minutes of active play, with a gradual fade over the last 45 seconds. Press **T** to skip ahead in Auto or change the saved time in a fixed mode.

Press **Esc** to change **Graphics**, **Motion blur** or the time of day. Motion blur follows the system’s reduced-motion preference until you set it yourself. Use **X** for a clean PNG with eight subpixel samples and the shutter effect off on HDR-capable hardware.

As you drive, the map workers group dense buildings into smaller areas within each 512 m tile. Each camera, mirror and headlight can skip areas outside its view. The groups share the original vertex buffers and include the full extent of overhanging roofs and balconies.

| Setting | What changes |
| --- | --- |
| Low | For computers on which even Economy crawls. Under half the pixels, a shorter view, shadows only near the taxi, simpler people, cars, trees and hands, no contact shading and empty mirrors. |
| Economy | Lower display resolution, 1024 px directional shadows, lighter contact shading and sky reflections. Skips live street probes, headlight shadows and planar reflections. |
| Balanced · default | 2048 px shadows, shadowed low beams, a local street cubemap and projected wet-road or river reflections. |
| High | Up to 3.84 million output pixels, 3072 px directional shadows, 1024 px headlamp shadows, denser contact sampling and sharper reflections. |

Changing Graphics reuses compiled lighting programs. Economy releases both headlight shadow buffers. The renderer measures sustained frame times and can scale the 3D buffers while keeping the interface and driving controls at their standard resolution. The resolution gradually recovers when the load drops. If the game still runs under 15 frames a second for 20 seconds of driving in a row, it asks once whether to switch to Low. It never switches by itself, and it does not ask a driver who picked Balanced or High.

Landmarks farther than the detailed models are joined into parts of 768 m, one mesh for each finish (`src/landmarks/skyline.ts`). A view down a long street takes two to three times fewer draws than with every site drawn by itself. A site steps out of its part while its detailed model is up. The phone and instrument displays are protected from shutter blur. The cabin and chase view share the same lighting and exposure.

The renderer filters HDR skies for ambient light and glossy reflections. Night uses a moonlit treatment of the cloud panorama. Normal, roughness and cavity data describe materials from street level to the Yugo’s instruments, skin and clothes. A local cubemap samples the surrounding city. A planar pass handles wet streets and water. Belgrade’s slopes, the number of light sources, and the refresh rate make those reflections approximate. Contact shadows combine shadow maps with short screen-space rays and depth-based occlusion. The final image uses atmospheric scattering, temporal reprojection, bloom, per-pixel velocity blur and an ACES filmic display transform. The game does not require ray-tracing hardware.

WebGL 2 without a renderable floating-point framebuffer uses the direct rendering path with mapped surfaces, directional and local lighting, and simplified reflections. Temporal filtering, screen-space occlusion, bloom and velocity blur require the HDR path. The game uses one shared rear camera for the three mirror panes.

## Patch build

Version 0.32.1 adds airliners landing, taxiing and taking off at Nikola Tesla Airport. The airport pin now leads to the upper departures lane. The motorway has fresh asphalt where the road was missing, and the outside lane opens gradually after the airport underpass. The new areas remain open for free driving only. Taxi rides still use the original 112 stops.

Version 0.32.0 opens Aerodrom Nikola Tesla, the airport boulevard and Surčin for free driving. Press **M** and select **Aerodrom Nikola Tesla** to navigate to departures. Search also accepts **Airport**, **BEG** and **Аеродром**. Taxi rides stay inside the original yellow line and use the same 112 stops.

Version 0.31.1 lets the taxi out when a tram has stopped right beside it. After five seconds the tram backs up just far enough to open the way ahead, waits for the taxi to leave and carries on. It stays put if anyone is behind it.

Version 0.31.0 opens Zemun, Zvezdara, Mali Mokri Lug, Kaluđerica, Rakovica and more of southern Belgrade for free driving. It also updates Ada Ciganlija, Banovo brdo and Dedinje. Use **M** to search for a destination. Rides stay inside the original yellow line and use the same 112 stops.

Version 0.30.4 keeps traffic moving through busy crossings. Drivers wait at the light until their whole vehicle fits beyond the crossing, and those already inside clear it first. Cars, buses and trams that block each other now creep out or back up to let the others through. Trams take turns where their tracks cross, join or bend close together, and stop for a taxi standing too close to the rails. [Signalled crossings](scripts/slavija/traffic.md#signalled-crossings) has the checks.

Version 0.30.3 gives 90 bridges on the wider map new heights, so no car drives into the concrete of a bridge above it. Ground no longer covers the lanes on ramps and bridges, streets run level onto their bridges, and four yard lanes keep clear of the ramps beside them. [One set of levels](scripts/spans/README.md#one-set-of-levels) has the details.

Version 0.30.2 clears the ground that covered the ramps of the underpass between Cvijićeva and Dimitrija Tucovića. Openings for ramps are now painted last, so no footway can fill them in.

Version 0.30.1 keeps a single signal head on the approach side of each crossing and removes repeated stops at closely spaced lights on the same approach. The zebra crossings remain.

Version 0.30.0 adds trolleybus 28 between Studentski trg and Zvezdara, grass near the taxi, and quieter engine audio. There are more benches and trees around Vukov spomenik, new evening lighting at Proleće and improvements to [16 other parks and walks](scripts/park-walks.md), including Tašmajdan, Ušće and the plateau by the Temple of Saint Sava.

Version 0.29.0 smooths road surfaces and lane markings across the map, including Radnička, Brankova and the motorway ramps in Novi Beograd. Closely spaced traffic lights now share a stop point where they control the same crossing. The update adds benches at Terazijska terasa and evening lighting around Knez Mihailova.

Version 0.28.2 gets a taxi stuck on either side back onto its wheels once it comes to rest. The ride and its clock keep running.

Version 0.28.1 gives a faster taxi more room before another driver changes lanes in front of it. Drivers who have already pulled ahead keep moving when the taxi catches up from behind.

Version 0.28.0 adds racing wheel and pedal bindings under **Esc → Wheel**. Traffic follows the kerb past parked cars and leaves more room at busy crossings. Gane tolerates brief taps on the brake and recovers faster when the ride is smooth.

Version 0.27.0 adds [15 Patch achievements](docs/achievements/README.md). Regular shifts record progress, including guest rides. Sign in to claim awards on Patch and open its trophy menu to see them. Test drives do not count. Existing saves get credit for milestones they prove. Passenger challenges unlock when the ride pays.

The active keys, descriptions and uploaded icon IDs for `yippee/zuta-smena` are in `scripts/patch/achievements.json`. Keep keys stable across releases. Patch shares the list across releases and retires omitted keys. The artwork is built separately with Blender using `scripts/achievements/collectibles.py`, then packaged with `node scripts/achievements/package.mjs`.

Version 0.26.2 turns off driving tip and star penalties for braking and steering. Passengers still react to hard stops and sharp turns, and crashes still cost stars.

Version 0.26.1 restores the missing links from Braće Krsmanović and Svetozara Radića to the roundabout by the Zadruga, fixes two-way traffic there and removes extra traffic lights near Saborna crkva. Bristol Park has trees and paths, and a construction fence surrounds the former bus station site. Dialogue captions now follow the start of each line, and a stalled recording no longer holds up the conversation.

Version 0.26.0 features three bus designs across 13 mapped Belgrade lines, with directional signs and stops. Settings now remember a fixed time of day, and Auto has longer transitions. Narodna, Turbo and Rap gain 12 songs, 12 song introductions, 18 longer segments and 15 short exchanges between the hosts.

Version 0.25.2 brings 32 new passenger reactions to smooth driving, hard stops and sharp turns. Repeated hard braking and sharp cornering now cost stars even on a crash-free ride. A single brief stop can still earn five stars.

Version 0.25.1 gives oncoming drivers turns on narrow streets. Cars wait for the last vehicle to clear, leave room for traffic to exit at junctions and follow coordinated lights at skewed crossings.

Version 0.25.0 gives each passenger a pace. Only Rush rides fail at zero. Standard fares fall gradually by up to half, and No hurry riders pay in full. The phone shows how hard braking, sharp turns and crashes affect your driving tip. The receipt lists that bonus separately from any late deduction.

Version 0.24.6 uses less memory while driving, especially on Low. Buildings share more of their geometry, the skyline stores lighting data once per landmark and the renderer releases unused buffers. Phones can release each full-size façade image as soon as the game has copied its smaller version. Your graphics settings, saved shift and car handling stay the same.

Version 0.24.5 lets passengers bring up all seven conversation topics on ordinary rides from the start. Žika no longer sells the Talk shelf, and these conversations no longer affect tips.

Version 0.24.4 makes driving smoother, especially on rainy nights. The main camera, mirrors and reflections now share one update of the scene per frame. The game skips drawing hidden parts of the city and calculating light from headlights that cannot reach the surface. Preparing sound effects while the game loads shortens the pause on the first input. Graphics settings, traffic and handling stay the same.

Version 0.24.3 makes the Discord link work on Patch. The game runs there in a frame that cannot open a tab, so the link did nothing. It now copies the invite and says so, and shows the address if it cannot copy.

Version 0.24.2 links the game's Discord server from the start screen and from the bottom of the settings menu, for bug reports, ideas and records. It holds everything in 0.24.1, which fixed roads, kerbs and blocked passages and fitted buildings and landmarks to sloping streets. Since 0.24.1 the releases carry the subjects of the Talk shelf too.

Version 0.24.0 makes the handbrake drift. Hold **Space** and steer, and the tail swings out and stays out at an angle set by the steering, where it used to spin the car within a second. Let go to straighten out, or press the brake as well to spin around. It works with touch and a gamepad too, and Space has joined the keys along the bottom of the screen. The subjects of the Talk shelf are on `main` but not in this release.

Version 0.23.0 puts Bethoven Bet on the driver's phone: six made-up football games a coupon, backed with the shift's dinars. The games run for two and a half minutes of driving, and goals come up on the phone. Bets are free in a test drive, where nothing won is kept. In Automatic, a held brake now keeps the taxi still for a second before it selects reverse. The subjects of the Talk shelf are on `main` but not in this release.

Version 0.22.0 adds a New Year mode. The Santa hat on the start screen and among the driving buttons puts it on and takes it off, and it is off until the player picks it. Snow falls and lies on streets, roofs and bare trees, and the roads are slippery. Knez Mihailova, Trg republike and Trg Nikole Pašića get lights and decorations after pictures of December 2026, and the street lamps carry stars and snowflakes. The taxi wears antlers, a red nose and strings of lights, some pedestrians a Santa hat, and the radio has a Christmas station. Santa crosses the sky with his reindeer every couple of minutes. The driver on the bridge loading screen sits at the wheel on the left. The subjects of the Talk shelf are on `main` but not in this release.

Version 0.21.0 brings the streets closer to photographs of Belgrade. Daylight is clearer, asphalt is mid-grey, lawns vary, and twice as many cars are parked. Novi Beograd has fewer trees, strips of grass at the kerb and eighteen more modelled offices and institutions. Brankov most has its own lamps and railings, and the rivers are teal under a clear sky. The steps, terraces, pedestals and planters of the landmarks stop the taxi, the staircase of the Skupština included. A taxi stuck on its roof rolls back onto its wheels. The subjects of the Talk shelf are on `main` but not in this release.

Version 0.20.6 lets a wrecked shift start again after the page is reopened. The slip at the end of a shift used to appear over the start screen, where its buttons did nothing. Now it waits until the driver continues the shift.

Version 0.20.5 makes the walls of the city solid. Retaining walls, fortress walls and guard rails used to be scenery that a taxi drove through, as above the loop of Brankov most. They now stop it, with gaps where a street or an alley passes. The taxi also stops at the railing beside an underpass ramp instead of halfway into it, and the wall of the ramp on Tadeuša Košćuška no longer runs across the lanes at its top. Hedges still give way.

Version 0.20.4 saves the shift every third ride. Until now only the third ride of a shift saved it, so a wreck could take back any number of rides, along with the cash, parts and cars that came after. Starting over now costs the ride in progress and at most two finished ones.

Version 0.20.3 gives riders about 10% more time. That covers ordinary, rush and story rides and those with an added stop. Mila's opening ride goes from 58 to 64 seconds. The time to reach a waiting rider is unchanged.

Version 0.20.2 tidies up the road paint and the bridges. Lane lines no longer double up or break off at bridges, slip roads and merges, and zebras, stop lines and turn arrows keep clear of each other. The bridge junction by Ada is one level surface with no railings in the middle of it, and the railing round the ovals at the Arena is closed. Motorway guardrails end cleanly at slip roads, and asphalt no longer shows through the grass on most banks.

Version 0.20.1 repairs the roads. Lane lines run on through every street without jumps, kerbs ease over where a street changes width, and nothing stands in the lanes any more: no houses, and no loose kerbs where a bridge meets the street. Bridge ends are smooth, railings show from further off, and oncoming traffic no longer locks up as often where the two halves of a street join.

Version 0.20.0 draws the distant city in far fewer steps, with the same picture. Low graphics are new, for computers on which even Economy crawls: under half the pixels of Balanced, a shorter view and simpler people, cars and trees. When the game stays under 15 frames a second for 20 seconds of driving it asks once whether to switch to Low, and changes nothing until the driver answers. A Leaderboard button on the start screen and the end-of-shift slip opens the top hundred of both boards.

Version 0.19.1 asks whether to switch to Economy graphics when the game stays under 15 frames a second for 20 seconds of driving. Nothing changes until the driver answers, and it does not ask again.

Version 0.19.0 raises the gray streets around Medaković to the detail of the city: Medaković I, II and III, Konjarnik, Braće Jerković and TC Stadion with its football ground on the roof. A dotted white line on the map marks them. They are free to drive and have no fares.

Version 0.18.3 gives riders about 15% more time. That covers ordinary, rush and story rides and those with an added stop. Mila's opening ride goes from 50 to 58 seconds. The time to reach a waiting rider is unchanged.

Version 0.18.2 keeps the taxi out of the stonework of Brankov most. The walkways of the river bridges hold a car and have a solid outer rail, and walls close the gaps beside the bridge at Zeleni venac and in Crnogorska, where a car could get stuck for good.

Version 0.18.1 is the first public release. Its files are those of 0.18.0.

Version 0.18.0 ranks signed-in players on two boards, by best shift and by what they earn each week, and the slip at the end of a shift shows their place. The driver is remodelled after the man on the opening screen, and his right arm keeps clear of the wheel and the phone. The radio is on from the start of a shift, tuned to Turbo, and each of its three stations has two new songs. Žika's shop sells an icon of Saint Nicholas for the dashboard and a cross for the mirror.

Version 0.17.0 rebuilds the seven cars of Žika's yard, each with its own cabin, instruments and gearbox, from five gears in the Octavia to nine in the E-Class. Five riders have rides of their own, fully voiced: Gane, Nigel, Jovana, Lana and Marija. Some pedestrians leap or roll out of the way at the last moment, and those who are hit cry out and complain, as the couriers do. The game fits on phones, though it plays best on a computer.

Version 0.16.0 opens with a start screen that explains a ride and the controls. It offers the saved shift or a ten-minute test drive, where every car and part is free and nothing is saved. The wider map of the first versions is back around the taxi zone, in gray: free to drive, less accurate and without fares. Riders give you half the time they used to, so shortcuts matter. Couriers fall off their bikes and spill the order when the taxi hits them. Pedestrians can be knocked down too, which costs the ride's tip, and they clear the way for a honk or a flash.

Version 0.15.0 opens a car yard at Žika's shop with seven cars to trade the Yugo for, from a Škoda Octavia to a Mercedes E-Class. The shift is saved once the third ride is paid, and starting over goes back to that save, without anything bought since. An extra life for 2,000 RSD carries on after a wreck with the same ride, cash and parts. Belgrade east of the Sava is reworked from recent photographs, with new facades, trees and landmarks, among them Saborna crkva, Geozavod, BIGZ and the Prokop station. Passengers have 49 more lines and repeat themselves far less.

Version 0.14.0 rebuilds Novi Beograd. Each blok has its own facades, lawns, courts, paths and rows of trees, West 65 and other landmarks are modelled, and the motorway runs in its real cut under the boulevards. Bridges, overpasses and underpasses across the city share one set of levels. The driver and passengers have about 150 new lines, with remarks about potholes, crashes and rain, and each of the four passengers has subjects of their own.

Version 0.13.0 sells paint jobs at Žika's shop: cream, white, red, Danube blue, olive and graphite. The car shows each colour before it is paid for, and going back to taxi yellow is free. The Settings screen is rebuilt out of the cab's own switches and lamps. The colour, traffic and pedestrian controls and the Free drive and Save a photo buttons are gone from it. X still saves a photo.

Version 0.12.0 cuts ride times by about half. A rider whose time runs out now makes the driver stop, gets out and walks away without paying, and the next call is somebody else. The craters that cost condition are bigger, darker and ringed with pale broken asphalt, while small potholes stay harmless and look it. The phone sits above the radio, clear of the door mirror, and nitro refills are sold at Žika's shop. Black blocks no longer spread over wet streets.

Version 0.11.1 leaves the driver's arms out of the shop's views of the cabin. They stuck out from between the leopard seats.

Version 0.11.0 opens Žika's shop, where dinars buy rims, tyres, engine parts, spoilers, cabin extras and stickers, along with rakija, coffee and ratluk for the glovebox. Clean rides can end with a big tip. The streets have potholes, and signposts, benches and other small street furniture break when the Yugo hits them. The driver has a reputation with the dispatcher, a wrecked Yugo can be rebuilt, and a signed-in player's shift is saved to their Patch account. The pump sells part of a tank or part of a repair. Condition and nitro are large lit bars. The approach to Brankov most is repaired. Every shift starts at the usual place or the last completed stop, and neither the map nor the address moves the taxi.

Version 0.10.0 adds fuel, with refuelling and repairs at 41 of Belgrade's gas stations. The in-game display is now a taximeter with three dials, a printed slip and a yellow road sign. The gearbox starts in automatic, and the radio plays as soon as it is turned on. Wrecking the Yugo or driving it into the river plays a closing scene before the shift ends, and the recover command is gone.

Version 0.9.2 rebuilds the road levels at Autokomanda. The motorway runs in a cutting under the interchange, and the flyover clears the link at its southern end, each with a lorry's headroom.

Version 0.9.1 models thirteen more places, among them the Partizan stadium, Sajam Hala 1, Novo groblje, Vukov spomenik, Tašmajdan and its pools, the Zeleni venac, Bajlonijeva and Đeram markets, and Autokomanda. Pedestrians have new shapes, clothes, phones and conversations. The steering is sharper, the tyres leave skid marks, and cars and people catch the light of the street lamps they pass. The covered lane on Dvadeset sedmog marta is open to traffic.

Version 0.8.4 gives nearby apartments different shutter colours and heights, window boxes, trailing ivy and laundry. Drive to Dubrovačka in Dorćol to see the balconies.

Version 0.8.3 added Turbo and Rap alongside Narodna, Serbian radio hosts and new cab dialogue. Press **V** to choose a station.

Version 0.8.2 adds 3D air conditioners, projecting window frames, shutters and balcony railings to nearby apartments. Drive to Dubrovačka in Dorćol for a street-level view of the new details.

Version 0.8.1 adds recessed entrances, raised signs and detailed window frames. Drive to Maxi Go on Bulevar Vudroa Vilsona with pedestrians enabled to see shoppers walk through the automatic doors and browse the aisles.

The Patch edition includes the Narodna, Turbo and Rap stations, three original cassette tracks and local audio files. Its build step verifies compression against the original Yugo, traffic models, skies and elevation grid before writing the manifest. The local build also has optional live Serbian radio presets that contact their broadcasters only when selected.

```sh
PCH_VERSION=0.32.1 npm run build:patch
npx --yes --ignore-scripts @patchgg/cli@2.10.0 validate artifacts/patch
npx --yes --ignore-scripts @patchgg/cli@2.10.0 check artifacts/patch --models --seconds 10
```

The two leaderboards are defined in `scripts/patch/stats.json` and the text of the game's Patch page in `scripts/patch/listing.md`. Send changes with `pch game settings yippee/zuta-smena --stats scripts/patch/stats.json` and `pch project update yippee/zuta-smena --description-file scripts/patch/listing.md`. A board's order and how it keeps scores are fixed once it has any. `pch dev yippee/zuta-smena artifacts/patch/game` plays a build against Patch's sandbox, where `?test=1` is a signed-in test player whose scores never reach the real boards.

Supply a fresh version when preparing an update. `scripts/patch/build.mjs` sets the channel to **public** and stages only `artifacts/patch/game` and the manifest `artifacts/patch/patch.json` for distribution. The checks above do not publish. Publishing puts the game live for everyone once Patch's file checks pass, and a published release cannot be taken down. Publishing the browser build leaves the separate source repository on Patch untouched. The direct Patch game address works for guests.

## Verification

```sh
npm test
node scripts/fleet/check.mjs
node --import tsx scripts/fleet/deliveries.mjs 20
node --import tsx scripts/dynamics/handling.mjs
node --import tsx scripts/dynamics/slalom.mjs
node --import tsx scripts/dynamics/budget.mjs
node --import tsx scripts/landmarks/validate.mjs
node --import tsx scripts/landmarks/jgs-check.mjs
node --import tsx scripts/spans/check.mjs
node --import tsx scripts/spans/clearance.mjs
node scripts/spans/branko.mjs
node --import tsx scripts/landmarks/vasina-check.mjs
node --import tsx scripts/taxi/stops.mjs --dry --all-pairs
CHECK=1 node --import tsx scripts/slavija/traffic.mjs 90 1
```

Browser checks require local Google Chrome. With the dev server listening on port 5173, run the following.

```sh
node scripts/road-rage.mjs
node scripts/gear-radio.mjs
node scripts/fleet/streets.mjs --gagarina
node scripts/fleet/streets.mjs
node scripts/driver/fit.mjs --hz=120 --tag=driver
node scripts/driver/fit.mjs --hz=40 --aspect=1.29 --tag=narrow
node scripts/driver/horn-contact.mjs --hz=120 --sweep
node --import tsx scripts/driver/spokes.mjs .cache/wrist/fit/driver/frames.json --tips --mm=2 --strict
node scripts/driver/drag-fit.mjs --hz=120 --tag=drag
node scripts/driver/dynamics.mjs
node scripts/driver/dynamics.mjs --variable
node scripts/driver/details.mjs
node scripts/driver/check.mjs
node scripts/driver/cabin.mjs
node scripts/dynamics/controls.mjs
node scripts/taxi/first-fare.mjs
node scripts/taxi/test-drive.mjs http://127.0.0.1:4173/ # plays a build
node scripts/taxi/journey.mjs --shots
node scripts/taxi/journey.mjs --resume --shots
node scripts/taxi/crash.mjs
node scripts/taxi/area.mjs
node --import tsx scripts/landmarks/streets-drive.mjs
node --import tsx scripts/landmarks/streets-clearance.mjs
node --import tsx scripts/landmarks/streets-clearance.mjs --near bajloni,tasmajdan,autokomanda
node --import tsx scripts/landmarks/streets-clearance.mjs --next # every lane around Medaković
node --import tsx scripts/spans/drive-next.mjs # 31 km through the same part
node --import tsx scripts/taxi/boundary.mjs
node --import tsx scripts/taxi/stops-drive.mjs --all --depart
node scripts/render/weather.mjs --complete
node scripts/render/drive.mjs wet-drive 1 1 storm 35
QUALITY=1 node scripts/render/cost.mjs wet-cost
node scripts/render/ranges.mjs
```

The storm run drives the opening fare with fully wet roads for 35 seconds in Balanced mode. Look in `artifacts/render/wet-drive` for a frame log, the driving view, the range of resolution scales and frame times while moving. The cost check groups draw calls and triangle counts by view and lighting pass.

The slalom check repeats four steering cycles at 25, 50, 70, 90, 110 and 130 km/h on a flat test surface. It pairs left and right runs and varies the road grip, passenger load, stick travel and frequency. It checks how the car settles when the stick returns to centre. Measurements and units are in `artifacts/dynamics/current/slalom.json`.

The handling script writes the latest measurements and paths to `artifacts/dynamics/current`. The comparison baseline in `artifacts/dynamics/before` was recorded using the same script and the 0.4.0 physics module. To recapture it from a separate working tree use `node --import tsx scripts/dynamics/handling.mjs artifacts/dynamics/before /path/to/0.4.0/src/physics.ts`. To rebuild the offline viewer, run `node scripts/dynamics/car-sprite.mjs`, `node scripts/dynamics/replay.mjs` and `node scripts/dynamics/verify-replay.mjs`. To record the film, run `node --import tsx scripts/dynamics/film.mjs` and then `node scripts/dynamics/encode.mjs` with FFmpeg installed. The extra files stay outside the hosted game.

The `--depart` check loads a passenger at each curb, holds first gear for two seconds at full throttle and applies the brake. It repeats the sequence at full road wetness. It checks for rollback and drift, wheel contact, settling after a stop, and collisions with buildings and street furniture. Moving traffic is excluded so each pair uses the same obstacles. The measurements for each stop go to `artifacts/zone/curbs/report.json`.

To refresh the local tour after making changes, run `LIGHT=night node --import tsx scripts/taxi/scenery.mjs` for street views. The assembly, stadium and Piramida shots in `artifacts/zone/streets` are separate captures from the fare recording and the two landmark checks. Use `node --import tsx scripts/taxi/tour.mjs` to embed the captures and map in one file, then `node scripts/taxi/tour-check.mjs` to test map pins, images and navigation at five screen sizes.

The virtual driver uses steering, pedals, horn and manual shifts against live traffic. It logs contacts, vehicle damage, route errors and payouts. The first command tests four different traffic-light phases at two speeds. Set `SPEEDS` to try others, in metres per second. The third starts with one paid trip. The collision test verifies deformation across a page reload, total loss and a new shift. With the optimized preview on port 4173, use `node scripts/walkthrough.mjs` and `node scripts/taxi/cabin.mjs --prod` for keyboard, touch and layout tests. To test a separately hosted game in a clean Chrome profile, run `node scripts/patch/play.mjs GAME_URL --guest` with its direct game URL. Use `node scripts/patch/fare.mjs GAME_URL --boost` to finish the first fare as a guest inside its 50 seconds, pay for a partial refill and check the new balance after reloading. Both commands use temporary browser profiles.

The ranges check draws the same view twice and compares the buffers pixel for pixel with and without clipping hidden triangles and instances. It checks the camera, motion, surfaces, shadow maps and, where enabled, mirrors, the wet street and six reflection faces. Set `QUALITY` to test a different preset. Add `--slavija` for dense traffic or `--touch --winter` for a phone view in snow.

To check the graphics presets, time controls, camera cuts, motion vectors, photo capture and live frame times, use the same dev server.

```sh
node scripts/render/settings.mjs
node scripts/render/quality.mjs switch-check --cold
node scripts/render/stability.mjs stability
node scripts/render/city.mjs http://127.0.0.1:5173/ 1
node scripts/render/route.mjs http://127.0.0.1:5173/ route perf
node scripts/render/route.mjs http://127.0.0.1:5173/ fallback ldr
node scripts/render/slow-play.mjs http://127.0.0.1:5173/
node scripts/render/drive.mjs night-drive 1 1 dry 35
node scripts/render/drive.mjs rain-drive 2 2 rain 35
node scripts/render/drive.mjs storm-drive 1 1 storm 35
```

The driving benchmark uses the game’s normal animation loop and a virtual gamepad. Arguments are the result folder, quality index, pixel ratio, weather and duration in seconds. The `storm` case uses the same intense forecast every time, keeping the pavement fully wet throughout the 35-second route. Results in `artifacts/render` include frame intervals, actual buffer sizes, a screenshot and any browser errors. The comparison viewer comes from `scripts/render/gallery.mjs` captures of two builds. Run `node scripts/render/compare.mjs previous latest` with aligned sets to rebuild it. For the two traffic releases, use `node scripts/render/compare.mjs night053 done060 --traffic`.

Run `node scripts/patch/benchmark.mjs GAME_URL` to compare a cold visit with a reload. This creates a temporary browser profile and saves only filenames and timing data under `.cache/bench/`.

For a fixed-step first-fare recording, run `WISH=10 WIDTH=1600 HEIGHT=1000 node scripts/slavija/browser.mjs --taxi --film` against the dev server, followed by `node scripts/taxi/film.mjs` with FFmpeg installed. Output goes to `artifacts/Zuta-Smena.mp4`.

For the local radio film, use `node scripts/fleet/streets.mjs --gagarina --film` with FFmpeg on PATH or supply its executable in `FFMPEG`. For either gallery see the [capture guide](scripts/landmarks/README.md).

## City and credits

The city adds 6,563 shallow, recessed shop bays with displays and lighting by business type. A further 251 bays on constrained sites retain flat displays. These are visual approximations seen from the pavement. The 305 narrow planted medians come from the shipped road graph and terrain tiles. Run `python3 scripts/median-beds.py` with Shapely 2 to rebuild `src/median-beds.json` when rebuilding the road map. The automated clearance check tests both the clipped lawn edges and the raised kerbs against lane widths.

The map uses a December 2026 [OpenStreetMap](https://www.openstreetmap.org/copyright) extract and Copernicus terrain and height data. The 176.05 km² detailed area has 112,658 mapped building footprints, 123,774 searchable places and addresses, and 178 mapped stops. The 463 individually modelled sites replace 1,433 building and building-part outlines and include monuments, landscaping and public spaces. The full 524 km² map extends west through Surčin. Landmark models, real mapped business names, numbered entrances, procedural blocks and painted textures share the same street graph. Individual façades, interiors, missing heights, traffic timing and some signs are approximations. Local traffic and people can occasionally queue, clip or take unusual turns. The simulation is unsuitable for real navigation.

The development source of the boundary is `src/area.json`. For an expansion on the existing atlas, follow the [incremental map build](docs/east-belgrade.md#incremental-map-build). To recompile after adjusting it, run `.venv/bin/python scripts/focus.py .cache/focus/wide .cache/focus/new-map` with the original wide atlas as input and an unused staging directory. Install the staged directory as `public/map`, preserving the wide source outside the public tree. Then run `node scripts/old-map.mjs .cache/focus/wide` to put the old map back around the city, `node --import tsx scripts/kerbs.mjs` once to ease the kerbs where streets change width, `node --import tsx scripts/setbacks.mjs` to cut back houses that stand in the path of a car, and `.venv/bin/python scripts/median-beds.py`. Regenerate affected stops and heights before building. The browser loads the compiled files directly.

- [Data, projection, sources and licences](public/map/README.txt)
- [Landmarks and visual references](scripts/landmarks/README.md)
- [Taxi stops and route checks](scripts/taxi/stops.md)
- [Pedestrians](scripts/people/README.md)
- [Generated art prompts](scripts/TEXTURES.md) and [texture files](public/textures/)
- [Sound credits](public/audio/credits.txt), [synthetic Serbian voices](public/audio/voices.txt) and [original music](public/audio/tapes.txt)

The title illustration and selected architecture and shop textures were made with built-in OpenAI image generation. The scene uses Three.js, Rapier, custom vehicle and crowd code, and baked geometry. Regenerating source assets is optional. Geodata preprocessing dependencies are listed in `scripts/requirements.txt`.

## Licence

You may use, change and share Žuta Smena for noncommercial purposes. Selling it or using it commercially needs permission.

- Code: [PolyForm Noncommercial 1.0.0](LICENSE.md)
- Original art, models, music, voices and text: [CC BY-NC 4.0](LICENSE-ASSETS.txt)
- Map data: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0

[LICENSING.md](LICENSING.md) says what each licence covers and lists the other third-party material. Business names, car makes and logos belong to their owners, who have no connection with the game.
