// One wind for the whole city: trees, washing, awnings, flowers and loose leaves.
// Only plain functions, so that a test in src/wind.rs can run them by themselves.
// src/wind.rs has `wind` again and keeps the clock.

/// Seconds after which the clock starts again. Everything here turns a whole
/// number of times in them, so nobody sees it. Times are shares of it, 0 to 1.
const ROUND: f32 = 512.0;

/// Between -1 and 1, and 1 at every whole number: a cosine without its cost.
fn wave(x: f32) -> f32 {
    let f = abs(fract(x) * 2.0 - 1.0);
    return f * f * (6.0 - 4.0 * f) - 1.0;
}

/// The wind at a place, along x and z; 1 is a strong gust. `way` is where it
/// blows to. `force`: what always blows, and what the gusts add.
/// Gusts are wide bent fronts that travel with the wind at 5 m a second.
fn wind(at: vec2<f32>, way: vec2<f32>, t: f32, force: vec2<f32>) -> vec2<f32> {
    let along = dot(at, way);
    let over = dot(at, vec2(-way.y, way.x));
    let bent = along + 9.0 * wave(over / 67.0 + t * 11.0);
    let slow = wave(bent / 170.0 - t * 15.0);
    let middle = wave(bent / 61.0 + over / 140.0 - t * 42.0);
    let quick = wave(bent / 23.0 - over / 51.0 - t * 111.0);
    let s = clamp(0.4 + 0.36 * slow + 0.27 * middle + 0.13 * quick, 0.0, 1.0);
    let veer = 0.3 * wave(along / 90.0 + over / 40.0 - t * 19.0);
    return (way + vec2(-way.y, way.x) * veer) * (force.x + force.y * s * s * (3.0 - 2.0 * s));
}

struct Plant {
    /// Metres, and how wide its crown is drawn.
    tall: f32,
    wide: f32,
    /// World x and z of its foot.
    foot: vec2<f32>,
    /// 0 a tree, 1 a hedge or bush, 2 a willow, 3 slender.
    nature: u32,
}
struct Moved {
    /// Metres away from where it stands in still air.
    by: vec3<f32>,
    /// And how the leaves have turned, in radians round this.
    turn: vec3<f32>,
}

/// What the fourth number of a corner's twig says: the spray's number from 0 to 1,
/// below zero for one that hangs and 0 for bark, and how far it reaches from its
/// twig in a tree one unit high. Mirrors `twigs` in src/grove.rs.
fn spray(code: f32) -> vec2<f32> {
    let n = round(abs(code) * 32767.0);
    return vec2(sign(code) * fract(n / 512.0), floor(n / 512.0) / 63.0 * 0.7);
}

/// `x`, but what goes beyond `a` counts less and less and never adds more than `b`.
fn held(x: f32, a: f32, b: f32) -> f32 {
    let over = max(x - a, 0.0);
    return min(x, a) + b * over / (over + b);
}

/// How a point of a tree moves. `p` counts from the foot, `arm` from the twig that
/// holds this spray of leaves, in metres and along the world; bark has none. `own` is
/// the spray's number from 0 to 1, below zero for one that hangs, and `reach` how many
/// metres it is long: the same for all its corners. `leafy` lets the leaves rest far away.
/// A spray moves as one stiff piece about its twig, and the twig as the bough at
/// that place, so nothing comes apart.
fn sway(p: vec3<f32>, arm: vec3<f32>, own: f32, reach: f32, plant: Plant, way: vec2<f32>, t: f32, force: vec2<f32>, leafy: f32) -> Moved {
    let stiff = plant.nature == 1u;
    let curtain = plant.nature == 2u;
    let slender = plant.nature == 3u;
    let twig = p - arm;
    let h = max(twig.y, 0.0) / plant.tall;
    let seed = fract(dot(plant.foot, vec2(0.1371, 0.2317)));

    // The stem bends from the foot up, a tall one slowly, each in its own time.
    let beat = floor(clamp(3.0 / plant.tall, 0.17, 0.9) * ROUND + seed * 47.0);
    let gust = wind(plant.foot, way, t, force);
    let supple = select(select(0.011, 0.024, slender), 0.001, stiff);
    let lean = supple * (gust * (1.0 + 0.4 * wave(t * beat + seed * 7.0)) + vec2(-gust.y, gust.x) * 0.35 * wave(t * (beat + 23.0) + seed * 3.0));
    // What bends sinks, and what stands beside the stem tips with it.
    var by = vec3(lean.x, 0.0, lean.y) * h * h * plant.tall;
    by.y = -2.0 * h * dot(lean, twig.xz) - 0.667 * dot(lean, lean) * h * h * h * plant.tall;
    var turn = vec3(lean.y, 0.0, -lean.x) * 2.0 * h;

    // Boughs swing round the stem and nod, more the further they reach. The
    // front of a gust gets to one side of a crown before the other.
    let here = wind(plant.foot + twig.xz, way, t, force);
    let g = max(dot(here, way), 0.0);
    let size = max(plant.tall, plant.wide);
    let out = vec2(-twig.z, twig.x) / size;
    let r2 = dot(out, out);
    let limb = floor(beat * 2.3) + 9.0;
    let q = twig / size;
    let loose = select(select(1.0, 1.35, curtain), 0.04, stiff) * clamp(h * (2.0 - h), 0.0, 1.0) * min(size, 14.0);
    let around = loose * (0.13 * dot(out, here) + 0.024 * g * wave(t * limb + seed * 5.0 + q.x * 0.6 + q.y * 0.25));
    let nod = loose * g * r2 * (0.06 * wave(t * (limb + 37.0) + seed * 11.0 + q.z * 0.6 - q.y * 0.3) - 0.02);
    by += vec3(out.x * around, nod, out.y * around);

    // Leaves lean with the wind and flutter about their twig; curtains swing.
    // A long spray sways slowly and turns less, so that the tips of the large ones of
    // far trees go no further than those of the small ones near by. The tremble of
    // single leaves on top of it is quick and tiny. Bark has nothing to do here.
    if own != 0.0 && leafy > 0.0 {
        let a = abs(own);
        let hang = select(1.0, -1.0, own < 0.0);
        let pace = floor(ROUND * select((0.5 + 0.45 * a) / sqrt(clamp(reach, 0.4, 5.0)), 0.3 + 0.16 * a, curtain));
        let soft = leafy * select(1.0, 0.5, stiff) * select(1.0 / max(reach, 1.0), 1.0, curtain);
        let one = wave(t * pace + a * 17.0 + seed);
        let two = wave(t * (pace + 61.0) + a * 5.3 + 0.37);
        let three = wave(t * (pace - 57.0) + a * 29.0 + seed * 3.0) + 0.2 * wave(t * (1300.0 + floor(600.0 * a)) + a * 41.0);
        turn += soft * (vec3(here.y, 0.0, -here.x) * hang * 0.17 * (1.0 + 0.6 * one)
            + g * vec3(way.x * 0.11 * two, 0.1 * three, way.y * 0.11 * two));
    }
    let once = cross(turn, arm);
    by += once + 0.5 * cross(turn, once);
    return Moved(by, turn);
}

/// Washing on a line, the fringe of an awning, flowers in a box. `drop` is how many
/// metres it hangs below what holds it, below zero how far it stands above, and
/// from 9 an awning's canvas, 10 more than it gives. `out` points from the house.
/// Gives the way it moves and the angle it swings out by.
fn hung(drop: f32, out: vec2<f32>, at: vec2<f32>, way: vec2<f32>, t: f32, force: vec2<f32>) -> vec4<f32> {
    let w = wind(at, way, t, force);
    let g = max(dot(w, way), 0.0);
    let line = vec2(-out.y, out.x);
    let along = dot(at, line);
    let slow = wave(t * 290.0 + along * 0.43);
    if drop > 9.0 {
        return vec4(0.0, (drop - 10.0) * g * (0.5 + 0.8 * slow), 0.0, 0.0);
    }
    let quick = wave(t * 905.0 + along * 1.1 - drop * 0.8);
    if drop < 0.0 {
        let bend = -drop * (w * (0.16 + 0.1 * slow) + line * g * 0.09 * quick);
        return vec4(bend.x, 0.0, bend.y, 0.0);
    }
    // The house stops what is blown against it. There it slaps and lifts instead.
    let push = 0.3 * dot(w, out);
    let wall = max(-push, 0.0);
    let steady = max(push, 0.0) - 0.05 * wall / (wall + 0.05) + 0.35 * wall;
    let swing = held(-held(-steady - g * (0.17 * slow + 0.07 * quick), 0.05, 0.08), 0.4, 0.15);
    let side = drop * 0.09 * dot(w, line) * (1.0 + 0.5 * slow);
    let far = drop * (swing - swing * swing * swing / 6.0);
    return vec4(out.x * far + line.x * side, 0.5 * drop * swing * swing, out.y * far + line.y * side, swing);
}

struct Loose {
    /// Its middle, from the foot of the tree it comes from.
    at: vec3<f32>,
    size: f32,
    /// Two angles, in turns.
    roll: f32,
    spin: f32,
}
/// One leaf on its way down. `k` is its number, `times` how often it has fallen
/// before and `u` how far it has got this time, 0 to 1.
fn adrift(k: f32, times: f32, u: f32, tall: f32, wide: f32, way: vec2<f32>, force: vec2<f32>) -> Loose {
    let luck = fract(vec4(0.6180, 0.7549, 0.5698, 0.3247) * (k + 1.0) + vec4(0.4143, 0.2361, 0.7321, 0.6458) * times);
    let reach = wide * 0.42 * sqrt(luck.x);
    // Slow at first, then steady. It swings to and fro and the wind takes it along.
    let fallen = max(u, 0.0);
    let y = tall * (0.45 + 0.4 * luck.z) * (1.0 - 1.25 * fallen * fallen / (fallen + 0.12));
    let side = 0.34 * wave(u * (5.0 + 3.0 * luck.w) + luck.y);
    let gone = u * (1.5 + 15.0 * (force.x + 0.45 * force.y));
    let flat = reach * vec2(wave(luck.y), wave(luck.y + 0.25)) + way * gone + vec2(-way.y, way.x) * side;
    let shown = smoothstep(0.0, 0.03, u) * smoothstep(0.02, 0.2, y);
    return Loose(vec3(flat.x, y, flat.y), shown, u * (4.0 + 5.0 * luck.w) + luck.x, u * (1.5 + 2.0 * luck.z) + luck.y);
}
