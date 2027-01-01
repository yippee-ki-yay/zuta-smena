//! The fare: waits at the kerb and waves, gets in by the passenger's door,
//! rides along and walks away. From src/taxi/passenger.ts and passenger-path.ts.
mod pose;

use crate::{
    crowd::{Crowd, Features, Rider},
    drive::{Taxi, Town, facing},
    work::Work,
};
use bevy::prelude::*;
use pose::{Act, ease, reverse_time, seat_load};
use std::sync::Arc;
use zuta_sim::{
    Ground, Surface,
    figure::Look,
    look,
    roads::{TaxiGround, js::Random},
    taxi::{Duty, dispatch::Passenger as Request},
};

/// How far the passenger's door stands open, 0 to 1, for the car.
#[derive(Resource, Default)]
pub struct Fare {
    pub door: f32,
    look: Arc<Look>,
    /// One number for each rider, so that nobody inherits another's last pose.
    body: u64,
    id: i64,
    stage: Option<Duty>,
    seen: bool,
    act: Act,
    elapsed: f32, clock: f32, talk: f32, speak: f32, mouth: Option<f32>, stare: Vec2, lean: f32, nod: f32, last_heading: f32, face: f32, hail: f32, belt: f32,
    wait: Vec3, preferred: Vec3, avoided: bool,
    route: CabPath,
    approach: f32, pending: f32, along: f32, turn: f32, exit: Transform, pickup_yaw: f32, post: f32, distance: f32, last: Vec3,
}
fn blend(rate: f32, dt: f32) -> f32 { 1. - (-rate * dt).exp() }
fn delta(a: f32, b: f32) -> f32 { (b - a).sin().atan2((b - a).cos()) }
fn toward(a: f32, b: f32, t: f32) -> f32 { a + delta(a, b) * t }
fn flat(v: Vec3) -> f32 { v.x.hypot(v.z) }

// ---- round the car ----

/// A little clear of the bumpers and doors, in metres from the middle of the car.
const FRONT: f32 = -2.244;
const BACK: f32 = 2.239;
const SIDE: f32 = 1.183;
fn blocked(a: Vec3, b: Vec3) -> bool {
    let (mut u, mut v) = (0f32, 1f32);
    for (a, b, low, high) in [(a.x, b.x, -SIDE + 0.01, SIDE - 0.01), (a.z, b.z, FRONT + 0.01, BACK - 0.01)] {
        let d = b - a;
        if d.abs() < 0.00001 {
            if a < low || a > high { return false }
            continue;
        }
        let (entry, exit) = ((low - a) / d, (high - a) / d);
        (u, v) = (u.max(entry.min(exit)), v.min(entry.max(exit)));
        if u >= v { return false }
    }
    true
}
fn outside(mut q: Vec3) -> Vec3 {
    if q.x.abs() >= SIDE || q.z <= FRONT || q.z >= BACK { return q }
    let d = SIDE - q.x.abs();
    if q.z - FRONT < d { q.z = FRONT } else if BACK - q.z < d { q.z = BACK } else { q.x = if q.x < 0. { -SIDE } else { SIDE } }
    q
}
/// The shortest way between rider and door that does not lead through the car.
#[derive(Default)]
struct CabPath { points: Vec<Vec3>, length: f32 }
impl CabPath {
    fn new(from: Vec3, to: Vec3) -> Self {
        let v = |x, z| Vec3::new(x, 0., z);
        let p = [outside(from), outside(to), v(SIDE, BACK), v(SIDE, FRONT), v(-SIDE, BACK), v(-SIDE, FRONT)];
        let (mut cost, mut prev, mut known) = ([f32::INFINITY; 6], [0usize; 6], [false; 6]);
        cost[0] = 0.;
        while let Some(k) = (0..6).filter(|k| !known[*k]).min_by(|a, b| cost[*a].total_cmp(&cost[*b])) {
            if k == 1 { break }
            known[k] = true;
            for j in 0..6 {
                let d = cost[k] + flat(p[j] - p[k]);
                if !known[j] && d < cost[j] && !blocked(p[k], p[j]) { (cost[j], prev[j]) = (d, k) }
            }
        }
        if !cost[1].is_finite() { (cost[1], prev[1]) = (flat(p[1] - p[0]), 0) }
        let (mut points, mut i) = (vec![p[1]], 1);
        while i != 0 { i = prev[i]; points.insert(0, p[i]) }
        CabPath { points, length: cost[1] }
    }
    fn go_on(&mut self, end: Vec3) {
        let Some(last) = self.points.last() else { return };
        let next = CabPath::new(*last, end);
        self.length += next.length;
        self.points.extend(&next.points[1..]);
    }
    fn point(&self, mut d: f32) -> Vec3 {
        for w in self.points.windows(2) {
            let l = flat(w[1] - w[0]);
            if d <= l { return w[0].lerp(w[1], (d / l.max(0.001)).clamp(0., 1.)) }
            d -= l;
        }
        self.points.last().copied().unwrap_or_default()
    }
    fn yaw(&self, d: f32) -> f32 {
        let (a, b) = (self.point(d - 0.267), self.point(d + 0.313));
        (a.x - b.x).atan2(a.z - b.z)
    }
}

// ---- what they wear ----

/// The street's own wardrobe, with bags and phones put away before getting
/// into the small front seat, or the costume of a rider with a story.
pub fn outfit(id: i64, female: bool, cast: Option<&str>) -> Look {
    use look::Fabric as F;
    let mut seed = (id as i32).wrapping_add(73).wrapping_mul(0x49d05333);
    let mut l = look::look(seed as f64);
    while l.female != female {
        seed = seed.wrapping_add(1);
        l = look::look(seed as f64);
    }
    const TONES: [u32; 16] = [
        0x251b18, 0x35231f, 0x704328, 0x2f1d17, 0x704f3b, 0x544540, 0x934b34, 0x4b2d22, 0x392622, 0x2e1f17, 0x6c655f, 0xb38e62, 0x472d1f, 0x2f2824, 0x806547, 0xd0b38d,
    ];
    let data = &mut l.colors;
    if !female {
        let tone = if id == 2 { 0x342520 } else { TONES[(Random::new((seed ^ 0x324593) as i64).next() * 16.) as usize] };
        for (slot, f) in [(F::Hair, 1.), (F::LongHair, 1.03), (F::TiedHair, 0.98), (F::Beard, 0.87)] {
            let k = slot as usize * 4;
            for (to, c) in data[k..k + 3].iter_mut().zip(look::linear(tone)) { *to = (c * f) as f32 }
        }
        if id == 2 { data[F::Beard as usize * 4 + 3] = 1. }
    }
    for slot in [F::Bag, F::Tag, F::Backpack, F::Buckle, F::Phone, F::Screen, F::Cup, F::Shopper] { data[slot as usize * 4 + 3] = 0. }
    // Coat tails and skirts hang from someone upright. In the seat the matching trousers show instead.
    if data[F::Style as usize * 4 + 3] != 0. {
        let k = F::Drape as usize * 4;
        data.copy_within(k..k + 3, F::Trousers as usize * 4);
    }
    (data[F::Drape as usize * 4 + 3], data[F::Boot as usize * 4 + 3]) = (0., 0.);
    data[F::Style as usize * 4 + 3] = 0.;
    (l.phone, l.habit) = (false, Default::default());
    if let Some(who) = cast { costume(&mut l.colors, who) }
    l
}
fn costume(data: &mut [f32], who: &str) {
    use look::Fabric as F;
    fn dye(data: &mut [f32], slots: &[F], hex: u32) {
        for slot in slots {
            let k = *slot as usize * 4;
            for (to, c) in data[k..k + 3].iter_mut().zip(look::linear(hex)) { *to = c as f32 }
            data[k + 3] = 1.;
        }
    }
    fn hide(data: &mut [f32], slots: &[F]) { for s in slots { data[*s as usize * 4 + 3] = 0. } }
    /// Another colour for hair that is there, whatever its length.
    fn tint(data: &mut [f32], hex: u32) {
        for slot in [F::Hair, F::LongHair, F::TiedHair] {
            let shown = data[slot as usize * 4 + 3];
            dye(data, &[slot], hex);
            data[slot as usize * 4 + 3] = shown;
        }
    }
    hide(data, &[F::Collar, F::Lapel, F::Scarf, F::Hat, F::Fold, F::Brim, F::Hoodie, F::Zip, F::ChestPatch, F::Pattern, F::Bobble]);
    data[F::Style as usize * 4] = if who == "gane" { 1. } else { 0. };
    data[F::Shape as usize * 4 + 3] = if who == "nigel" { 2. } else { 0. };
    match who {
        "gane" => {
            // Yesterday's suit, open, with the tie still on and a nose that has had enough.
            for (slots, hex) in [(&[F::Top, F::Sleeve][..], 0x5b4a3a), (&[F::Lapel], 0x66543f), (&[F::Collar, F::Shirt], 0xe9e3cf), (&[F::Tie], 0x8d2430),
                (&[F::Trousers, F::Cuff], 0x3a352f), (&[F::Skin], 0xdf9478), (&[F::Nose], 0xd37a66), (&[F::Lips], 0x9a4a44)] { dye(data, slots, hex) }
            tint(data, 0x6a625b);
            dye(data, &[F::Beard], 0x6a625b);
            hide(data, &[F::Glasses, F::Lens]);
        }
        "nigel" => {
            // A sun hat, a loud shirt and a day's worth of sunburn.
            for (slots, hex) in [(&[F::Top, F::Sleeve][..], 0x1f8f9a), (&[F::Shirt], 0xf4e9c8), (&[F::Collar], 0xf0c04a), (&[F::Trousers, F::Cuff], 0xc7b48a),
                (&[F::Hat], 0xe9dcb8), (&[F::Brim], 0xe0d0a4), (&[F::Fold], 0xb0453a), (&[F::Skin], 0xee8f78), (&[F::Nose], 0xe57c68), (&[F::Lips], 0xb05a50),
                (&[F::Glasses], 0x2a2623), (&[F::Lens], 0x56453c)] { dye(data, slots, hex) }
            tint(data, 0xd6cfc2);
            hide(data, &[F::Beard]);
        }
        "jovana" => {
            // The veil hangs where long hair would.
            for (slots, hex) in [(&[F::Top, F::Shirt, F::Shoe][..], 0xf7f2ea), (&[F::Trousers, F::Cuff], 0xf4eee4), (&[F::Belt], 0xe9d9c4), (&[F::Hair], 0x3a271d),
                (&[F::LongHair], 0xfbf8f2), (&[F::Lips], 0xb0303a), (&[F::Earrings], 0xf3e6c8)] { dye(data, slots, hex) }
            dye(data, &[F::TiedHair], 0x3a271d);
            hide(data, &[F::Sleeve, F::Glasses, F::Lens]);
        }
        "lana" => {
            for (slots, hex) in [(&[F::Top, F::Sleeve][..], 0xc6f03c), (&[F::Shirt], 0x1c1c22), (&[F::Hoodie], 0xb4dc30), (&[F::Trousers, F::Cuff], 0x23232b),
                (&[F::Hair, F::LongHair], 0xe85aa5), (&[F::Lips], 0xd2356e), (&[F::Earrings], 0xffd76a)] { dye(data, slots, hex) }
            hide(data, &[F::TiedHair, F::Glasses, F::Lens]);
        }
        _ => {
            for (slots, hex) in [(&[F::Top, F::Sleeve, F::Shirt][..], 0xe9a7a0), (&[F::Trousers, F::Cuff], 0x4a5568), (&[F::Hair, F::TiedHair], 0x6b442a)] { dye(data, slots, hex) }
            // Nine months, near enough.
            data[F::Build as usize * 4] = 1.01;
            hide(data, &[F::LongHair, F::Glasses, F::Lens]);
        }
    }
}

// ---- getting in and out ----

struct Place<'a> { ground: TaxiGround<'a>, car: Transform, s: &'a zuta_sim::car::VehicleState }
impl Place<'_> {
    fn street(&self, p: Vec3) -> f32 { self.ground.0.ground(p.x as f64, p.z as f64, p.y as f64).y as f32 }
    /// The road under a point beside the car, in the car's own frame.
    fn beside(&self, x: f32, z: f32) -> f32 {
        let p = self.car.transform_point(Vec3::new(x, 0., z));
        let q = self.car.rotation;
        let y = self.ground.0.ground(p.x as f64, p.z as f64, self.car.translation.y as f64).y as f32;
        (y - p.y) / (1. - 2. * (q.x * q.x + q.z * q.z)).max(0.55)
    }
    fn local(&self, p: Vec3) -> Vec3 { self.car.rotation.inverse() * (p - self.car.translation) }
    /// Dry paving within reach of the door.
    fn curb(&self, x: f64, z: f64, heading: f64, drop: bool) -> Vec3 {
        let (sn, cs) = heading.sin_cos();
        let (side0, forward0) = if drop { (2.413, -0.938) } else { (2.4, 1.3) };
        let mut best = (f64::INFINITY, Vec3::new((x + 2.31 * cs) as f32, self.s.y as f32, (z + 2.31 * sn) as f32));
        for side in [side0, 2.126, 2.754, 3.032, 3.318, 3.619] {
            for forward in if drop { &[-0.938, -0.517, 0.166][..] } else { &[1.3, 0.671, 1.66, -0.011] } {
                let (px, pz) = (x + cs * side + sn * forward, z + sn * side - cs * forward);
                let g = self.ground.ground(px, pz, self.s.y);
                let weight = match g.surface { Surface::Water => continue, Surface::Paving => 0., Surface::Grass => 3.1, _ => 7.2 };
                let score = weight + (side - side0).abs() + (forward - forward0).abs() * 0.491;
                if score < best.0 { best = (score, Vec3::new(px as f32, g.y as f32, pz as f32)) }
            }
        }
        best.1
    }
}
/// The outside end of the way to the door.
const DOOR: Vec3 = Vec3::new(1.287, 0., 0.682);
const GONE: f32 = 5.894;
impl Fare {
    /// The rider is still walking up to the car.
    pub fn approaching(&self) -> bool { self.stage == Some(Duty::Boarding) && self.pending > 0.001 }
    /// The share of their weight that rests on the seat.
    pub fn weight(&self) -> f64 {
        match self.stage {
            Some(Duty::Riding) => 1.,
            Some(Duty::Boarding) => seat_load(self.elapsed) as f64,
            Some(Duty::Leaving) => seat_load(reverse_time(self.elapsed)) as f64,
            _ => 0.,
        }
    }
    fn start(&mut self, p: &Place, r: &Request) {
        let wait = p.curb(r.x, r.z, r.heading, false);
        *self = Fare {
            look: Arc::new(outfit(r.id, r.female, r.cast)), body: self.body + 1, id: r.id, wait, preferred: wait,
            face: -r.heading as f32 + 1.947, clock: (r.id as f32 * 0.13187) % 27., along: r.heading as f32, last_heading: p.s.heading as f32, ..default()
        };
        self.act.size(&self.look);
    }
    fn enter(&mut self, p: &Place, r: &Request) {
        (self.stage, self.elapsed, self.distance, self.post) = (Some(r.stage), 0., 0., 0.);
        if r.stage == Duty::Boarding {
            let from = outside(p.local(self.wait));
            self.route = CabPath::new(from, DOOR);
            self.approach = (self.route.length - 2.31).max(0.);
            self.pending = self.approach / 1.991;
            self.pickup_yaw = self.face + p.s.heading as f32;
            self.last = from;
        } else if r.stage == Duty::Leaving {
            let away = p.local(p.curb(r.x, r.z, r.heading, true));
            self.last = DOOR;
            self.route = CabPath::new(DOOR, away);
            let along = (p.s.heading - r.heading) as f32;
            self.route.go_on(away + Vec3::new(-along.sin() * 9., 0., -along.cos() * 9.));
        }
    }
    fn waiting(&mut self, dt: f32, p: &Place, cast: Option<&str>) -> Transform {
        let car = p.car.translation;
        // Step aside for a cab that pulls up on the waiting mark itself.
        if flat(self.wait - car) < 7. || self.avoided {
            let mut at = p.local(self.preferred);
            self.avoided = at.x.abs() < 1.34 && at.z > -2.49 && at.z < 2.37;
            if self.avoided { at.x = if p.local(self.wait).x < 0. { -1.379 } else { 1.379 } }
            let target = p.car.transform_point(at);
            let far = flat(target - self.wait);
            self.wait = self.wait.lerp(target, (2.616 * dt / far.max(0.001)).min(1.));
            self.wait.y = p.street(Vec3 { y: car.y, ..self.wait });
        }
        let to = car - self.wait;
        let r = flat(to);
        let target = (-to.x).atan2(-to.z);
        self.face = toward(self.face, target, blend(2.3, dt));
        let gaze = delta(self.face, target).clamp(-1.07, 1.07);
        let attention = (1. - ease(83., 125., r)) * (0.168 + 0.832 * ease(-0.884, -0.29, (self.clock * 1.639).sin()));
        self.hail += (attention - self.hail) * blend(5.94, dt);
        // A man who has been drinking since yesterday does not stand quite still.
        let sway = if cast == Some("gane") { 0.3 * (self.clock * 1.13).sin() + 0.14 * (self.clock * 2.31).sin() } else { 0. };
        let at = self.wait;
        self.act.walk(Vec2::ZERO, self.face + sway, 0., 0., gaze - sway * 0.5, self.hail, &|x, z| p.street(at + Vec3::new(x, 0., z)) - at.y);
        Transform::from_translation(at)
    }
    fn boarding(&mut self, dt: f32, p: &Place) {
        let t = self.elapsed;
        let distance = self.approach - 1.991 * self.pending + (self.route.length - self.approach) * (t / 0.951).clamp(0., 1.);
        let at = self.route.point(distance);
        let step = flat(at - self.last);
        self.distance += step;
        self.last = at;
        let yaw = toward(toward(self.pickup_yaw, self.route.yaw(distance), ease(0., 0.537, distance)), 1.092, ease(0.49, 0.917, t));
        let floor = |x, z| p.beside(x, z);
        if t <= 1.002 {
            self.act.walk(Vec2::new(at.x, at.z), yaw, self.distance, step / dt.max(0.001), 0., self.hail * (1. - ease(0., 0.574, distance)) * (1. - ease(0., 0.357, t)), &floor);
        }
        self.act.board(t, &floor);
        self.door = pose::swing(t);
    }
    fn seated(&mut self, dt: f32, p: &Place, cast: Option<&str>) {
        let s = p.s;
        let moving = if s.grounded { ((s.speed.hypot(s.side_speed) / 1.3) as f32).min(1.) } else { 0. };
        let forward = (s.longitudinal_g as f32 * 0.081 * moving).clamp(-0.151, 0.097);
        let lateral = (-s.lateral_g as f32 * 0.09 * moving).clamp(-0.124, 0.124);
        self.nod += (forward - self.nod) * blend(6.73, dt);
        self.lean += (lateral - self.lean) * blend(6.33, dt);
        for hit in s.impacts.iter().filter(|h| dt > 0. && h.id.is_some() && h.energy > 0.) {
            let kick = hit.energy / hit.local_x.hypot(hit.local_z).max(0.3);
            self.nod = (self.nod + (hit.local_z * kick * 0.15) as f32).clamp(-0.151, 0.097);
            self.lean = (self.lean - (hit.local_x * kick * 0.12) as f32).clamp(-0.124, 0.124);
        }
        let loose = if cast == Some("gane") { 1. } else { 0. };
        self.act.ride(1., self.talk, self.lean * (1. + loose * 0.7) + loose * 0.06 * (self.clock * 0.9).sin(), self.nod + loose * (0.035 + 0.05 * (self.clock * 0.57).sin()));
    }
    fn after_door(&mut self) -> (Vec3, f32) {
        let walking = (self.elapsed + self.post - 2.418).max(0.);
        let d = 1.385 * (walking - 0.095 * (walking / 0.19).min(1.));
        let (a, b) = (self.route.point(d - 0.197), self.route.point(d + 0.324));
        self.distance = d;
        (self.route.point(d), toward(1.061, (a.x - b.x).atan2(a.z - b.z), ease(0., 0.514, walking)))
    }
    fn leaving(&mut self, p: &Place) {
        let t = reverse_time(self.elapsed);
        let (at, yaw) = self.after_door();
        let floor = |x, z| p.beside(x, z);
        if t <= 1.002 { self.act.walk(Vec2::new(at.x, at.z), yaw, self.distance, 1.385 * ease(0., 0.231, self.distance), 0., 0., &floor) }
        self.act.board(t, &floor);
        self.door = pose::swing(t);
        self.exit = p.car;
    }
    /// The taxi has gone. They walk on for a few steps.
    fn walk_on(&mut self, dt: f32, p: &Place) -> Option<Transform> {
        if self.stage != Some(Duty::Leaving) || self.elapsed < 2.49 || self.post >= GONE { self.stage = None; return None }
        self.post += dt;
        self.clock += dt;
        let (at, yaw) = self.after_door();
        let mut feet = self.exit.transform_point(Vec3 { y: 0., ..at });
        feet.y = p.street(feet);
        self.act.begin(self.clock);
        self.act.walk(Vec2::ZERO, yaw - self.last_heading, self.distance, 1.385, 0., 0., &|x, z| p.street(feet + Vec3::new(x, 0., z)) - feet.y);
        Some(Transform::from_translation(feet))
    }
    /// Nobody came, or the driver cancelled. They set off along the pavement, away from the cab.
    fn give_up(&mut self, dt: f32, p: &Place) -> Option<Transform> {
        if !self.seen || self.post >= GONE { self.stage = None; return None }
        if self.post == 0. {
            let to = p.car.translation - self.wait;
            self.turn = if to.x * self.along.sin() - to.z * self.along.cos() > 0. { std::f32::consts::PI - self.along } else { -self.along };
            self.distance = 0.;
        }
        self.post += dt;
        self.clock += dt;
        self.face = toward(self.face, self.turn, blend(4.2, dt));
        self.hail *= 1. - blend(5.94, dt);
        let speed = 1.385 * ease(0.25, 1.1, self.post);
        self.distance += speed * dt;
        self.wait -= Vec3::new(self.face.sin(), 0., self.face.cos()) * speed * dt;
        self.wait.y = p.street(self.wait);
        let at = self.wait;
        self.act.begin(self.clock);
        self.act.walk(Vec2::ZERO, self.face, self.distance, speed, 0., self.hail, &|x, z| p.street(at + Vec3::new(x, 0., z)) - at.y);
        Some(Transform::from_translation(at))
    }
    /// Lips that talk, lids that blink, and eyes that wander: to the driver in
    /// talk, else to the road, the dials and the street outside.
    fn face(&mut self, dt: f32) -> Features {
        let t = self.clock;
        let flap = 0.47 + 0.33 * (t * 31.27).sin() + 0.187 * (t * 19.03).sin() + 0.21 * (t * 49.11).sin();
        // Eyes rest on one thing for a second or so, then jump.
        let beat = t * 0.78 + 0.35 * (t * 0.37).sin();
        let luck = |k: f32| ((beat.floor() * 12.9898 + k).sin() * 43758.547).fract().abs();
        let seated = self.stage == Some(Duty::Riding);
        let ahead = if seated { -self.act.turned.clamp(-0.6, 0.6) * 0.45 * (1. - self.talk) + 0.12 * self.talk } else { 0. };
        let still = 1. - 0.65 * self.talk;
        let target = Vec2::new(ahead + (luck(0.) - 0.5) * 0.75 * still, (luck(3.) - 0.56) * 0.3 * still);
        self.stare += (target - self.stare) * blend(26., dt);
        let jump = (target - self.stare).length();
        let blink = (1. - ((t + (0.428 * t).sin() * 0.64).rem_euclid(3.949) - 0.501).abs() * 11.).max(0.).max((jump * 2.2 - 0.9).clamp(0., 0.6));
        Features {
            mouth: self.mouth.unwrap_or(self.speak * flap.clamp(0., 1.)),
            blink: blink.min(1.), gaze: self.stare, grip: [self.act.grip[1], self.act.grip[0]],
        }
    }
    /// One frame. Where the rider's frame is, if they are to be seen.
    fn step(&mut self, dt: f32, p: &Place, request: Option<&Request>) -> Option<Transform> {
        self.door = 0.;
        let Some(r) = request else { return if self.stage == Some(Duty::Pickup) { self.give_up(dt, p) } else { self.walk_on(dt, p) } };
        if self.stage.is_none() || self.id != r.id || self.post > 0. { self.start(p, r) }
        if self.stage != Some(r.stage) { self.enter(p, r) }
        self.clock += dt;
        if self.approaching() { self.pending = (self.pending - dt).max(0.) } else { self.elapsed += dt }
        let street = matches!(r.stage, Duty::Offer | Duty::Pickup);
        self.seen = !street || flat(self.wait - p.car.translation) < 183.;
        if !self.seen { return None }
        let talk = r.talking as u8 as f32;
        self.speak += (talk - self.speak) * blend(19., dt);
        self.mouth = r.mouth.map(|m| m as f32);
        self.talk += (talk - self.talk) * blend(if r.talking { 4.136 } else { 2.59 }, dt);
        self.act.begin(self.clock);
        let at = if street { self.waiting(dt, p, r.cast) } else {
            match r.stage { Duty::Boarding => self.boarding(dt, p), Duty::Riding => self.seated(dt, p, r.cast), _ => self.leaving(p) }
            p.car
        };
        let strapped = match r.stage { Duty::Riding => true, Duty::Boarding => self.elapsed > 3.1, Duty::Leaving => reverse_time(self.elapsed) > 3.1, _ => false };
        self.belt = (self.belt + dt / if strapped { 0.35 } else { -0.35 }).clamp(0., 1.);
        self.last_heading = p.s.heading as f32;
        Some(at)
    }
}

pub fn live(time: Res<Time>, town: Res<Town>, taxi: Res<Taxi>, work: Res<Work>, mut fare: ResMut<Fare>, mut crowd: ResMut<Crowd>) {
    step(time.delta_secs(), &town, &taxi, &work, &mut fare, &mut crowd);
}
pub fn step(dt: f32, town: &Town, taxi: &Taxi, work: &Work, fare: &mut Fare, crowd: &mut Crowd) {
    let s = &taxi.state;
    let car = Transform { translation: Vec3::new(s.x as f32, s.y as f32, s.z as f32), rotation: facing(s), ..default() };
    let place = Place { ground: TaxiGround(&town.roads), car, s };
    let request = work.shift.passenger();
    crowd.rider = fare.step(dt, &place, request.as_ref()).map(|at| {
        let bones = fare.act.solve(&fare.look);
        let inside = matches!(fare.stage, Some(Duty::Boarding | Duty::Riding | Duty::Leaving)) && fare.post == 0.;
        Rider {
            id: (1 << 60) + fare.body, look: fare.look.clone(), at, bones, hands: fare.act.hands(&fare.look, &bones),
            face: fare.face(dt), aboard: inside as u8 as f32, belted: ease(0., 1., fare.belt), shown: 1. - ease(4.74, 5.861, fare.post),
        }
    });
}
