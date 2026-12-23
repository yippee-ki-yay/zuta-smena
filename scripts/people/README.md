# Pedestrians

All character meshes, clothing, poses, animation, appearance data and behaviour are original procedural work for this project. They use the game's Three.js renderer. There are no downloaded character models, scans, motion captures or textures.

Routes use the game's existing data from © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under ODbL. Mapped footways have priority. Where mapping is sparse, the simulation infers space on paved strips along local streets and checks the ground mask and nearby colliders. Crossings use the same mapped road nodes and clock as the road markings and traffic lights.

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

The four simulation locations cover the opening scene, Trg Republike, Molerova and Bulevar Zorana Đinđića. Diagnostics use a temporary second crowd inside the test browser and advance traffic in 1/30 second steps. Every half second the checker samples the crowd for water, building, unmarked road, car and pedestrian overlap. It checks all crossing starts against the car signals. Timing figures cover crowd updates and pose preparation, excluding GPU rendering, traffic and city streaming. The displacement counter labelled `stuck` also includes people waiting, returning to their starting position or stopping to talk. Screenshots are written to `.cache/people/`.

