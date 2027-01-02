//! Numbers for what a picture can not show: feet that stay put, joints within
//! their limits, heads and bodies that turn no faster than people do.
use super::{life::{Around, Lives, What, turn}, pose::{self, *}};
use bevy::math::{Affine3A, Vec3};
use std::sync::Arc;
use zuta_sim::{figure::{Activity, Figure, Habit, Hand, Hold}, look::look};

const DT: f64 = 1. / 60.;
fn someone(seed: u32) -> Figure {
    let look = look(seed as f64);
    Figure { id: seed as u64 + 1, look: Arc::new(look), activity: Some(Activity::default()), ..Default::default() }
}
/// Walk, stop, turn, walk again, trot: what the simulation asks of everyone.
fn script(a: &mut Figure, t: f64) {
    let want = match t % 14. { s if s < 4. => 1.25, s if s < 7. => 0., s if s < 9.5 => 0.8, s if s < 11. => 2.62, _ => 1.4 };
    // Stops come at once, starts do not.
    a.pace = if want < a.pace { want } else { (a.pace + 3.1 * DT).min(want) };
    let to = if t % 14. > 5.5 { 2.1 } else { 0. } + 0.3 * (t * 0.7).sin();
    a.heading += (to - a.heading).clamp(-4.85 * DT, 4.85 * DT);
    a.head_turn += ((t * 1.3).sin() * 0.9 - a.head_turn).clamp(-2.65 * DT, 2.65 * DT);
    a.x += a.heading.sin() * a.pace * DT;
    a.z -= a.heading.cos() * a.pace * DT;
    a.phase = (a.phase + a.pace * DT / a.look.stride) % 1.;
}
fn place(how: &Pose, a: &Figure) -> Affine3A { super::stand(a, how).compute_affine() }

#[test]
fn feet_and_joints() {
    let (mut slide, mut low, mut high) = (0f32, 0f32, 0f32);
    let (mut spin, mut nod, mut bend, mut back) = (0f32, 0f32, 0f32, 0f32);
    let mut told = (String::new(), String::new());
    let (mut slid, mut stance, mut worst) = (0f64, 0usize, 0f32);
    for seed in 0..60 {
        let mut a = someone(seed * 131);
        let mut lives = Lives::default();
        let mut last: Option<([(Vec3, Vec3); 2], f32, f32, [Vec3; 2], [bool; 2])> = None;
        for i in 0..1700 {
            let t = i as f64 * DT;
            if i > 0 { script(&mut a, t) }
            let around = Around { clock: t, rain: 0., taxi: None };
            lives.begin(t);
            let how = lives.pose(&a, &around);
            let at = place(&how, &a);
            let l = lives.of(a.id).unwrap().clone();
            let sole = [(L_FOOT, -1f32), (R_FOOT, 1.)].map(|(k, s)| {
                let p = |z: f32| (at * how.bones[k]).transform_point3(Vec3::new(s * 0.085, 0.005, z));
                (p(0.07), p(-0.17))
            });
            let down = [0, 1].map(|k| l.feet[k].air < 0.);
            // A knee that jumps shows here.
            let knees = [L_FOOT - 1, R_FOOT - 1].map(|k| (at * how.bones[k]).transform_point3(Vec3::new(0., 0.51, 0.)));
            for (k, s) in sole.iter().enumerate() {
                low = low.min(s.0.y.min(s.1.y));
                high = high.max(s.0.y.max(s.1.y));
                let thigh = how.bones[if k == 0 { L_THIGH } else { R_THIGH }].matrix3;
                let shin = how.bones[if k == 0 { L_THIGH } else { R_THIGH } + 1].matrix3;
                let angle = thigh.y_axis.dot(shin.y_axis).clamp(-1., 1.).acos();
                bend = bend.max(angle);
                // A knee never bends forwards.
                back = back.max(shin.y_axis.dot(thigh.z_axis));
            }
            if let Some((was, yaw, head, knee, before)) = last && i > 2 {
                for k in 0..2 {
                    let w = (knees[k] - knee[k]).length() / DT as f32;
                    if w > worst { worst = w; told.0 = format!("knee: seed {seed} t {t:.2} pace {:.2} {:?}", a.pace, l.feet[k]) }
                    if !before[k] || !down[k] { continue }
                    // Heel, toes or both carry the weight: one of them has to stay.
                    let gone = |d: Vec3| Vec3::new(d.x, 0., d.z).length();
                    let v = gone(sole[k].0 - was[k].0).min(gone(sole[k].1 - was[k].1));
                    if v > slide { slide = v; told.1 = format!("slide: seed {seed} t {t:.2} pace {:.2} phase {:.2} {:?}", a.pace, l.phase, l.feet[k]) }
                    slid += v as f64;
                    stance += 1;
                }
                spin = spin.max(turn(yaw, how.yaw).abs() / DT as f32);
                nod = nod.max((l.head - head).abs() / DT as f32);
            }
            last = Some((sole, how.yaw, l.head, knees, down));
        }
    }
    let mean = slid / stance as f64 / DT;
    println!("slide at most {:.1} mm a frame, {:.1} mm/s on average; sole {:.3} to {:.3} m; body {:.0} and head {:.0} degrees a second; knee {:.0} degrees, {back:.3} backwards, {worst:.1} m/s",
        slide * 1000., mean * 1000., low, high, spin.to_degrees(), nod.to_degrees(), bend.to_degrees());
    println!("{}\n{}", told.0, told.1);
    assert!(mean < 0.012, "{mean}");
    assert!(slide < 0.02 && low > -0.03 && high < 0.5);
    assert!(spin < 5.2 && nod < 4. && back < 0.09 && worst < 9.);
}

/// Nobody's canopy meets their own head, and the fist is round the shaft.
#[test]
fn umbrellas_clear_heads() {
    // In the fist of the simpler body and in that of a close one.
    for fine in [0., 1.] {
    let (mut nearest, mut off, mut shown, mut swing) = (9f32, 0f32, 0, 0f32);
    for seed in 0..300 {
        let mut a = someone(seed * 17);
        a.activity = Some(match a.look.habit {
            Habit::Bag => Activity { left: Hand { hold: Hold::Bag, weight: 1. }, ..Default::default() },
            Habit::Call => Activity { right: Hand { hold: Hold::Call, weight: 1. }, ..Default::default() },
            Habit::Pocket => Activity { right: Hand { hold: Hold::Pocket, weight: 1. }, left: Hand { hold: Hold::Pocket, weight: 1. }, ..Default::default() },
            _ => Activity::default(),
        });
        let mut lives = Lives::default();
        for i in 0..240 {
            let t = i as f64 * DT;
            if i > 0 { script(&mut a, t) }
            lives.begin(t);
            let how = lives.pose(&a, &Around { clock: t, rain: 1., taxi: None });
            let at = place(&how, &a);
            lives.carry(&a, &how, at, 5., fine, None);
            lives.part();
            if let Some(b) = lives.items.iter().find(|i| i.what == What::Bag) && i > 1 { swing = swing.max(b.at.transform_vector3(Vec3::Y).y.acos()) }
            let Some(u) = lives.items.iter().find(|i| i.what == What::Umbrella) else { continue };
            shown += 1;
            let crown = (at * how.bones[HEAD]).transform_point3(Vec3::new(0., 1.79, 0.02));
            let p = u.at.inverse().transform_point3(crown);
            // The cloth over that place, from the ribs of carried.wesl.
            let r = (p.x * p.x + p.z * p.z).sqrt();
            let cloth = 0.87 - 0.56 * (r / 0.53) * (1.5f32 - 0.25 * r / 0.53).cos();
            nearest = nearest.min(if r < 0.5 { cloth - p.y } else { -1. });
            let brow = (at * how.bones[HEAD]).transform_point3(Vec3::new(0., 1.64, -0.11));
            let q = u.at.inverse().transform_point3(brow);
            let o = 0.12 - (q.x * q.x + q.z * q.z).sqrt();
            off = off.max(o);
        }
    }
    println!("{shown} pictures of umbrellas, {nearest:.3} m over the head at least, shaft {:.3} m from the brow, bags swing {:.0} degrees", 0.12 - off, swing.to_degrees());
    assert!(shown > 20_000 && nearest > 0.02 && off < 0.08);
    }
    let _ = pose::BONES;
}

/// A full street costs the processor next to nothing.
#[test]
fn quick() {
    let mut all: Vec<_> = (0..176).map(|i| { let mut a = someone(i * 7); (a.x, a.z) = ((i % 13) as f64, (i / 13) as f64); a }).collect();
    let mut lives = Lives::default();
    let from = std::time::Instant::now();
    for i in 0..600 {
        let t = i as f64 * DT;
        lives.begin(t);
        for a in &mut all {
            script(a, t);
            let how = lives.pose(a, &Around { clock: t, rain: 1., taxi: Some(Vec3::ZERO) });
            lives.carry(a, &how, place(&how, a), 20., 0., None);
        }
        lives.part();
    }
    println!("{:.3} ms a frame for 176 people", from.elapsed().as_secs_f64() * 1000. / 600.);
}

/// The real street in the rain: canopies pass clear of each other, of everyone's
/// head and of the walls, and hands and feet stay calm whatever people decide.
#[test]
fn umbrellas_keep_apart() {
    use bevy::{ecs::system::RunSystemOnce, math::Vec3Swizzles, prelude::*};
    use zuta_sim::{car::types::VehicleState, people::People, town::Town as _};
    let mut world = World::new();
    world.insert_resource(crate::Args::default());
    world.run_system_once(crate::drive::load).unwrap();
    world.flush();
    let town = world.remove_resource::<crate::drive::Town>().unwrap();
    let cloth = |r: f32| 0.87 - 0.56 * (r / 0.53) * (1.5f32 - 0.25 * r / 0.53).cos();
    let seconds = std::env::var("ZS_SECONDS").ok().and_then(|v| v.parse().ok()).unwrap_or(30u64);
    let mut all = [0u64; 5];
    for (x, z) in [(792., 204.), (560., -20.), (400., -180.)] {
        let s = VehicleState { x, z, y: town.roads.land.at(x, z), ..default() };
        let mut people = People::new();
        (people.lively, people.rain) = (true, 1.);
        people.reset(&town.roads, &town.walls, &s, &[]);
        let mut lives = Lives::default();
        let (mut umbrellas, mut own, mut head, mut cross, mut friends, mut wall, mut deepest, mut shared) = (0u64, 0u64, 0u64, 0u64, 0u64, 0u64, 0f32, 0u64);
        let (mut fastest, mut quick, mut slide, mut slid) = (0f32, 0u64, 0f32, 0u64);
        let mut last: std::collections::HashMap<u64, ([Vec3; 2], [[Vec3; 2]; 2], [bool; 2])> = default();
        let (mut near, mut told) = (vec![], vec![]);
        for i in 0..seconds * 60 {
            let t = i as f64 * DT;
            people.update(DT, &town.roads, &town.walls, &s, &[], t, false, false);
            lives.begin(t);
            let mut heads = vec![];
            for a in people.figures().filter(|a| a.delivery.is_none()) {
                let how = lives.pose(a, &Around { clock: t, rain: 1., taxi: None });
                let at = place(&how, a);
                lives.carry(a, &how, at, 5., 0., Some(&town.walls));
                if a.fall.is_some() || a.dodge.is_some() { last.remove(&a.id); continue }
                let l = lives.of(a.id).unwrap();
                shared += l.under.is_some() as u64;
                heads.push((a.id, (at * how.bones[HEAD]).transform_point3(Vec3::new(0., 1.72, 0.)), a.party));
                let hands = [(L_BICEP, -1f32), (R_BICEP, 1.)].map(|(k, s)| (at * how.bones[k + 1]).transform_point3(Vec3::new(s * 0.2, 0.78, -0.06)));
                let feet = [(L_FOOT, -1f32), (R_FOOT, 1.)].map(|(k, s)| [0.07, -0.17].map(|z| (at * how.bones[k]).transform_point3(Vec3::new(s * 0.085, 0.005, z))));
                let down = [0, 1].map(|k| l.feet[k].air < 0.);
                if let Some((h, f, was)) = last.insert(a.id, (hands, feet, down)) && l.age > 0.12 {
                    for k in 0..2 {
                        let v = (hands[k] - h[k]).length() / DT as f32;
                        if v > fastest { told.push(format!("hand {v:.1} id {} t {t:.2} side {k} pace {:.2} raise {:.2} pass {:.2} off {:?}", a.id, a.pace, l.raise, l.pass, a.activity.map(|a| (a.right.hold, a.left.hold)))) }
                        fastest = fastest.max(v);
                        quick += (v > 6.) as u64;
                        if was[k] && down[k] {
                            let v = (feet[k][0] - f[k][0]).xz().length().min((feet[k][1] - f[k][1]).xz().length());
                            slide = slide.max(v);
                            slid += (v > 0.006) as u64;
                        }
                    }
                }
            }
            let list: Vec<_> = lives.items.iter().filter(|i| i.what == What::Umbrella && i.open > 0.9).copied().collect();
            for (n, o) in list.iter().enumerate() {
                umbrellas += 1;
                let back = o.at.inverse();
                for h in &heads {
                    let p = back.transform_point3(h.1);
                    let r = p.xz().length();
                    if r < 0.6 && p.y > cloth(r) - 0.07 && p.y < cloth(r) + 0.15 {
                        if h.0 == o.who { own += 1 } else { head += 1; if head % 50 == 1 { told.push(format!("head of {} in the umbrella of {} t {t:.2} r {r:.2} {:.2} {}", h.0, o.who, p.y - cloth(r), { let l = lives.of(o.who).unwrap(); format!("higher {:.2} guest {:?} out {} tilt {} side {} yaw {:.2} scale {:.2} {:.2} at {:?}", l.higher, l.guest, l.out, l.tilt, l.side, l.yaw, l.manner.scale, lives.of(h.0).unwrap().manner.scale, (h.1 - l.place).xz()) })) } }
                    }
                }
                for q in &list[n + 1..] {
                    if (o.at.translation - q.at.translation).xz().length() > 1.9 { continue }
                    // Points of one on both sides of the other.
                    let through = [(o, q), (q, o)].iter().any(|(o, q)| {
                        let (to, mut above, mut below) = (o.at.inverse() * q.at, 0, 0);
                        for ring in [0.25f32, 0.5, 0.75, 1.] { for k in 0..16 {
                            let (a, bend, l) = (k as f32 * 0.3927, 1.5 - 0.25 * ring, 0.56 * ring);
                            let p = to.transform_point3(Vec3::new(l * bend.sin() * a.sin(), 0.87 - l * bend.cos(), -l * bend.sin() * a.cos()));
                            let r = p.xz().length();
                            if r < 0.52 { if p.y > cloth(r) { above += 1 } else { below += 1 } }
                        } }
                        above > 0 && below > 0
                    });
                    if through {
                        cross += 1;
                        let party = |id| heads.iter().find(|h| h.0 == id).map_or(0, |h| h.2);
                        friends += (party(o.who) != 0 && party(o.who) == party(q.who)) as u64;
                        if cross % 60 == 1 { let l = |id| lives.of(id).map(|l| (l.higher, l.tilt)); told.push(format!("umbrellas {} {} t {t:.2} {:.2} apart, {:?} {:?}", o.who, q.who, (o.at.translation - q.at.translation).xz().length(), l(o.who), l(q.who))) }
                    }
                }
                if i % 10 == 0 {
                    let c = o.at.transform_point3(Vec3::new(0., 0.8, 0.));
                    near.clear();
                    town.walls.obstacles(c.x as f64, c.z as f64, 0.6, &mut near);
                    let deep = near.iter().filter(|w| (w.y as f32) < c.y && (w.y + w.height) as f32 > c.y)
                        .map(|w| 0.5 - super::life::gap(&w.shape, c.xz()).0).fold(0f32, f32::max);
                    if deep > 0.05 { wall += 10; if wall % 100 == 0 { let l = lives.of(o.who).unwrap(); told.push(format!("wall {deep:.2} id {} t {t:.2} tilt {:?} side {} at {c}", o.who, l.tilt, l.side)) } }
                    deepest = deepest.max(deep);
                }
            }
            lives.part();
        }
        println!("{x}, {z}: {umbrellas} pictures of umbrellas, {shared} of guests under one; through the holder's head {own}, another head {head}, each other {cross} (friends {friends}), walls {wall}, {deepest:.2} m at most; hands {fastest:.1} m/s, {quick} over 6; feet {slide:.3} m a frame, {slid} over 6 mm");
        if std::env::var("ZS_TELL").is_ok() { for t in told { println!("  {t}") } }
        for (a, b) in all.iter_mut().zip([umbrellas, own, head, cross, wall]) { *a += b }
    }
    let [umbrellas, own, head, cross, wall] = all;
    // Crowds are dense and arms end somewhere: a brush now and then is left.
    let share = |n: u64| n as f64 / umbrellas as f64;
    println!("of all umbrellas {:.2}% at a head, {:.2}% in another, {:.2}% in a wall", share(head) * 100., share(cross) * 100., share(wall) * 100.);
    assert!(umbrellas > 100_000 && own == 0 && share(head) < 0.02 && share(cross) < 0.01 && share(wall) < 0.01);
}

/// A blow sends the umbrella to the ground, where it stays until its owner is up.
#[test]
fn a_lost_umbrella() {
    use zuta_sim::tumble::Thrown;
    let mut a = (0..).map(|k| someone(k * 17)).find(|a| super::life::chance(a.look.seed as f32, 41.) < 0.3 && a.look.habit == Habit::None && !super::person::hooded(&a.look)).unwrap();
    a.pace = 1.2;
    let mut lives = Lives::default();
    let (mut last, mut lowest, mut lay, mut again) = (None::<Vec3>, 9f32, 0, false);
    for i in 0..900 {
        let t = i as f64 * DT;
        a.fall = (t > 1. && t < 5.).then(|| Thrown { age: t - 1., pitch: 1.45, flat: 1., ..Default::default() });
        if a.fall.is_none() { a.x += a.heading.sin() * a.pace * DT; a.z -= a.heading.cos() * a.pace * DT }
        lives.begin(t);
        let how = lives.pose(&a, &Around { clock: t, rain: 1., taxi: None });
        lives.carry(&a, &how, place(&how, &a), 5., 0., None);
        lives.part();
        let held = lives.items.iter().find(|i| i.what == What::Umbrella);
        let lost = lives.items.iter().find(|i| i.what == What::Lost);
        assert!(held.is_none() || lost.is_none(), "two at once at {t}");
        assert!(t > 1. && t < 8. || held.is_some(), "none at {t}");
        let Some(u) = held.or(lost) else { continue };
        let p = Vec3::from(u.at.translation);
        // It never leaps, not even as it leaves the hand.
        if let Some(l) = last && t < 5. { assert!(l.distance(p) < 0.1, "{} m at {t}", l.distance(p)) }
        last = Some(p);
        if lost.is_some() { lowest = lowest.min(p.y); lay += 1; assert!((p - Vec3::new(a.x as f32, 0., a.z as f32)).length() < 2.2) }
        again |= t > 5. && held.is_some();
    }
    println!("it lay {:.1} s, {lowest:.2} m over the ground, and is {} again", lay as f64 * DT, if again { "up" } else { "not up" });
    assert!(lay > 200 && (0.03..0.08).contains(&lowest) && again);
}

/// Rain starts on two friends six metres away: nobody walks bareheaded beside
/// an open umbrella for as long as they stay.
#[test]
fn friends_share() {
    for away in [6f32, 50.] {
        let (mut shared, mut bare, mut wet_hoods) = (0, 0, 0);
        for k in 0..800u32 {
            let mut pair = [0, 1].map(|i| { let mut a = someone(k * 34 + i * 17); a.party = 1; a.id = i as u64 + 1; a.pace = 1.1; a.x = i as f64 * 0.7; a });
            let mut lives = Lives::default();
            for i in 0..1500 {
                let t = i as f64 * DT;
                lives.begin(t);
                for a in &mut pair {
                    a.z -= a.pace * DT;
                    let how = lives.pose(a, &Around { clock: t, rain: (t > 2.) as u8 as f32, taxi: None });
                    lives.carry(a, &how, place(&how, a), away, 0., None);
                }
                lives.part();
            }
            let l = [1, 2].map(|id| lives.of(id).unwrap());
            shared += l.iter().any(|l| l.under.is_some()) as u32;
            wet_hoods += l.iter().any(|l| l.hood && l.under.is_some()) as u32;
            bare += (0..2).any(|i| l[i].open > 0.9 && l[1 - i].open < 0.1 && l[1 - i].under.is_none() && !l[1 - i].hood) as u32;
        }
        println!("{away} m off: of 800 pairs {shared} share, in {bare} one walks bareheaded beside an umbrella, {wet_hoods} have a hood up under one");
        assert!(shared > 400 && bare < 16 && wet_hoods == 0);
    }
}

/// A bag hangs beside leg and coat, and not in them.
#[test]
fn bags_beside_legs() {
    for (coat, least) in [(true, 0.186), (false, 0.150)] {
        let (mut deepest, mut sum, mut n, mut inside, mut lean) = (9f32, 0f64, 0, 0, 0f32);
        for a in (0..4000).map(|s| someone(s * 17)).filter(|a| a.look.habit == Habit::Bag && (a.look.colors[zuta_sim::look::Fabric::Drape as usize * 4 + 3] > 0.) == coat).take(40) {
            let mut a = Figure { activity: Some(Activity { left: Hand { hold: Hold::Bag, weight: 1. }, ..Default::default() }), ..a };
            let mut lives = Lives::default();
            for i in 0..840 {
                let t = i as f64 * DT;
                if i > 0 { script(&mut a, t) }
                lives.begin(t);
                let how = lives.pose(&a, &Around { clock: t, rain: 0., taxi: None });
                let at = place(&how, &a);
                lives.carry(&a, &how, at, 5., 1., None);
                lives.part();
                let b = lives.items.iter().find(|i| i.what == What::Bag).unwrap();
                // The inner edges of the bag, from the middle of the body, in its own size.
                for y in [-0.1, -0.392] {
                    let p = at.inverse().transform_point3(b.at.transform_point3(Vec3::new(0.054, y, 0.)));
                    deepest = deepest.min(-p.x - least);
                    sum += (-p.x - least) as f64;
                    n += 1;
                    inside += (-p.x < least - 0.01) as u32;
                }
                if i < 120 { lean = lean.max(b.at.transform_vector3(Vec3::Y).normalize().y.acos()) }
            }
        }
        println!("coat {coat}: the bag is {:.3} m from the cloth on average, {deepest:.3} at least, over 1 cm in it {:.1}% of the time, and leans {:.0} degrees at most in the first steps", sum / n as f64, inside as f64 * 100. / n as f64, lean.to_degrees());
        assert!((inside as f64) < 0.05 * n as f64);
    }
}
