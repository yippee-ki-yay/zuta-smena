# Passenger animation and curbside key exchange

The taxi passenger uses the on-foot character mesh and wardrobe with a separate seated pose, articulated wrists, planted feet, eyelids, gaze and speech. Hair and beard colors share a palette. Each passenger keeps the same appearance at pickup, in the car and at drop-off. The taxi and the key giver use passenger-specific mesh refinements so pedestrian draw costs stay unchanged.

## Integration

- Call `KeyExchange.update(dt,s,taxi.exchange)` before `TaxiPassenger.update(dt,s,taxi.passenger,exchange.reach)`. Pass the passenger as the optional fourth constructor argument to follow the actual receiving hand. The exchange reads the previous passenger pose as the key ring comes back into the car.
- Drive `car.passengerWindow(exchange.windowOpen,dt)` every tick and keep the taxi stopped while `exchange.busy`. The detour uses a negative elapsed time for waiting and then elapsed seconds from the stop. Removing the request after the lock clears lets the friend walk off.
- All seat and window targets are in Yugo coordinates, measured in metres. Positive X points right, positive Y points up and forward is negative Z. The ring centre at transfer is `[.670,1.126,-.094]`. The giver grips the top of the loop and Dušan cups the bottom.
- The visitor approaches for 0.832–3.946 seconds, presents the keys for 1.631 seconds and retraces the path for 1.040–3.629 seconds. The upper bound is 9.206 seconds. The passenger door stays closed.
- The boarding and exit sequences use the hinged passenger door and a separate approach timer. Both sequences last 3.5 seconds once the rider reaches the door. Mouth animation accepts the dialogue envelope and otherwise uses the procedural speech cycle.

## Check the scene

Start the development server on port 5173. With Chrome available run `node scripts/taxi/exchange.mjs` from the project root. The script forces the second fare to the Skadarlija stop, holds the car at the marker and advances the actual game in fixed steps. It checks dispatch timing, the passenger window, both grips and hand poses, departure and cleanup. It also checks for browser errors. Screenshots are written under `artifacts/exchange/` and include `handoff.jpg` from the driver’s seat, `detail.jpg` for the hand pose, `outside.jpg` for the curbside view and `receive.jpg` as the keys come inside.

The fixture controls the viewpoint and skips the drive to the stop. It does not measure route quality or frame rate. The hand poses use authored joint targets. Finger contact and the swinging keys are animated, and a small wrist crease can remain at tight camera angles. The visitor route clears the stopped Yugo but does not solve crowd motion or every nearby parked vehicle.
