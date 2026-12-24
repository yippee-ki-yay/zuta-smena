# Pedestrians

All character meshes, clothing, poses, animation, appearance data and behaviour are original procedural work for this project. They use the game's Three.js renderer. There are no downloaded character models, scans, motion captures or textures.

Routes use the game's existing data from © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under ODbL. Mapped footways have priority. Where mapping is sparse, the simulation infers space on paved strips along local streets and checks the ground mask and nearby colliders. Crossings use the same mapped road nodes and clock as the road markings and traffic lights.

## Bodies, clothes and activity

`src/people/model.ts` sculpts one body per sex at three levels of detail, wearing the whole wardrobe. `look(seed)` casts an outfit (T-shirt, knit, hoodie, shirt, puffer, coat, blazer, tracksuit, leather jacket, dress or skirt), a build, a face, hair and a habit. Each person's choices are a row in one small texture. The vertex shader fits the shared mesh from that row and skips the joints of garments the person is not wearing. Lapels, plackets, plaid, denim wear and track stripes are painted in the fragment shader.

`src/people/gestures.ts` runs phone calls, texting, photos, coffee, shopping bags, pockets, folded arms and conversations. Friends take turns to speak using the shared clock. The free hand gestures, the jaw moves and the listener nods. A person puts the phone away to run from a car.

Keep these limits when adding clothes. The tests enforce the triangle counts.

- Six body draws per camera, one for each sex and level of detail. Add shapes to the shared mesh rather than new meshes or materials.
- At most 14,000, 5,800 and 700 triangles at the three levels.
- Shadow maps, mirrors, wet-road reflections and the reflection probe draw the next simpler body from the same buffers.

These are fictional people. Appearance, crowd size, paths chosen and pedestrian activity are simulated. The crowd is local to the car. The character controller avoids vehicles and moves clear of contact. It does not simulate pedestrian injuries or ragdoll physics. It does not model interior spaces or dedicated bridge decks. Signal and obstacle behaviour depends on the underlying map.

## Verification

From the repository root, run the following.

```sh
node --import tsx --test scripts/people/people.test.ts
node_modules/.bin/tsc --noEmit
```

The tests cover valid mesh and rig attributes, animation at each level of detail, walls, curb clearance, traffic signals, a horn response and a simulated car approaching a walker.

With the dev server running on port 5173 and Chrome installed, the following checks render appearance variations and run four local simulations. Set `GAME_URL` to override the origin.

```sh
node scripts/people/render.mjs
PEOPLE_SECONDS=140 node scripts/people/check.mjs '[null,[55,-680],[817,1038],[-3986,-1245]]'
```

Each studio pose is `[people, rotation, phase, first seed, distance, pace, eye distance, activity, clock, aim height]`. The activity can be `own`, `call`, `text`, `photo`, `coffee`, `pocket`, `bag` or `chat`, for example `node scripts/people/render.mjs '[[6,0.2,0,0,0,0,0,"chat"]]'`.

The four simulation locations cover the opening scene, Trg Republike, Molerova and Bulevar Zorana Đinđića. Diagnostics use a temporary second crowd inside the test browser and advance traffic in 1/30 second steps. Every half second the checker samples the crowd for water, building, unmarked road, car and pedestrian overlap. It checks all crossing starts against the car signals. Timing figures cover crowd updates and pose preparation, excluding GPU rendering, traffic and city streaming. The displacement counter labelled `stuck` also includes people waiting, returning to their starting position or stopping to talk. Screenshots are written to `.cache/people/`.

