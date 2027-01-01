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
            lives.carry(&a, &how, at, 5., None);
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
            off = off.max(0.12 - (q.x * q.x + q.z * q.z).sqrt());
        }
    }
    println!("{shown} pictures of umbrellas, {nearest:.3} m over the head at least, shaft {:.3} m from the brow, bags swing {:.0} degrees", 0.12 - off, swing.to_degrees());
    assert!(shown > 20_000 && nearest > 0.02 && off < 0.08);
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
            lives.carry(a, &how, place(&how, a), 20., None);
        }
        lives.part();
    }
    println!("{:.3} ms a frame for 176 people", from.elapsed().as_secs_f64() * 1000. / 600.);
}
