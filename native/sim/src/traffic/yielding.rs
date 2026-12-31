//! Who gives way to whom: forecasts of every car along its own way, compared
//! in pairs. From src/yielding.ts; the gaps between boxes are in `crate::gap`.
use super::course::Course;
use super::flow::{Mind, Scene};
use crate::car::math::{cos, hypot, sin};
use crate::car::{shape::Cab, types::VehicleState};
use crate::fleet::{BICYCLE, DIMENSIONS, FleetCar, courier};
use crate::gap::{MovingShape, Pedestrian, separation};
use crate::roads::{RoadId, Roads};
use crate::tumble::{HIPS, Thrown};

/// Anything on the road, as the others see it.
#[derive(Clone, Copy, Debug, Default)]
pub struct Body {
    pub id: i64, pub x: f64, pub y: f64, pub z: f64, pub heading: f64, pub vx: f64, pub vz: f64, pub speed: f64,
    pub length: f64, pub width: f64, pub stuck: f64,
    /// Drives along a course of its own. The taxi, parked cars and wrecks do not.
    pub routed: bool,
    /// Stands at the kerb and nobody has run into it.
    pub parked: bool,
}
impl Body {
    pub fn car(a: &FleetCar, m: &Mind) -> Self {
        let d = &DIMENSIONS[a.kind];
        Body { id: a.id, x: a.x, y: a.y, z: a.z, heading: a.heading, vx: a.vx, vz: a.vz, speed: a.speed, length: d.length, width: d.width,
            stuck: a.stuck, routed: m.route.is_some(), parked: a.parked && !m.crashed }
    }
    /// The taxi with its 3.5 m, or 3.49 m where the original says so.
    pub fn taxi(s: &VehicleState, cab: &Cab, length: f64) -> Self {
        Body { id: crate::gap::TAXI, x: s.x, y: s.y, z: s.z, heading: s.heading, vx: s.vx, vz: s.vz, speed: s.speed,
            length: length + cab.longer, width: 1.56 + cab.wider, stuck: 0., routed: false, parked: false }
    }
    /// Someone on the ground, as the drivers behind see them.
    pub fn lying(r: &Thrown) -> Self {
        let d = &DIMENSIONS[BICYCLE];
        Body { id: -1, x: r.x, y: r.y - HIPS * cos(r.pitch), z: r.z, heading: r.heading, vx: r.vx, vz: r.vz, length: d.length, width: d.width,
            ..Body::default() }
    }
}

/// A box from above: middle, cosine and sine of its heading, half width and half length.
#[derive(Clone, Copy, Default)]
struct Print { x: f64, z: f64, c: f64, s: f64, w: f64, l: f64 }
const TIMES: [f64; 11] = [0., 0.14, 0.31, 0.51, 0.74, 1., 1.31, 1.66, 2.05, 2.47, 2.92];
fn footprint(x: f64, z: f64, dx: f64, dz: f64, w: f64, l: f64) -> Print {
    let d = (dx * dx + dz * dz).sqrt();
    let d = if d == 0. { 1. } else { d };
    Print { x, z, c: -dz / d, s: dx / d, w: w * 0.5, l: l * 0.5 }
}
fn overlap(p: &Print, q: &Print, pad: f64) -> bool {
    let (x, z) = (q.x - p.x, q.z - p.z);
    if x.abs() > p.l + q.l + 1. || z.abs() > p.l + q.l + 1. { return false }
    let (c, s) = ((p.c * q.c + p.s * q.s).abs(), (p.c * q.s - p.s * q.c).abs());
    (x * p.c + z * p.s).abs() < p.w + q.w * c + q.l * s + pad
        && (x * p.s - z * p.c).abs() < p.l + q.l * c + q.w * s + pad
        && (x * q.c + z * q.s).abs() < q.w + p.w * c + p.l * s + pad
        && (x * q.s - z * q.c).abs() < q.l + p.l * c + p.w * s + pad
}

/// Where a car will be at each of `TIMES`, and how fast it may go.
#[derive(Clone)]
struct Plan {
    actor: Body, place: [Print; TIMES.len()], inside: bool, goal: f64, rate: f64, limit: f64,
    /// From the middle to the axles.
    span: f64,
    /// Where it will be every metre further on, made when someone asks.
    sweep: Vec<Print>,
    /// It has to brake as hard as it can.
    urgent: bool,
}
fn pose(g: &Roads, course: &Course, d: f64, span: f64, w: f64, l: f64) -> Print {
    let (back, front, mid) = (course.target(g, d - span), course.target(g, d + span), course.target(g, d));
    footprint(mid.x * 0.52 + (back.x + front.x) * 0.24, mid.z * 0.52 + (back.z + front.z) * 0.24, front.x - back.x, front.z - back.z, w, l)
}
fn fill(plan: &mut Plan, g: &Roads, a: Body, rides: bool, mind: Option<&Mind>, goal: f64) {
    let course = mind.and_then(|m| m.route.as_deref());
    plan.actor = a;
    let (l, w) = (a.length, a.width);
    plan.inside = course.is_some_and(|c| g.road(c.line[c.current + 1].path.seg).bits & 8 != 0);
    plan.goal = goal;
    // Use a modest launch speed to arbitrate two vehicles waiting at the
    // same junction. Stationary obstacles and the player never move for us.
    let speed = if course.is_some() { a.speed.max(0.03).max(goal.min(2.45)) } else { a.speed };
    plan.rate = speed;
    let (dx, dz) = (sin(a.heading), -cos(a.heading));
    plan.span = if l > 7. { 3.7 } else if rides { 0.64 } else { 1.9 };
    plan.place[0] = footprint(a.x, a.z, dx, dz, w, l);
    for (p, &t) in plan.place.iter_mut().zip(&TIMES).skip(1) {
        let Some(course) = course else {
            // The same box further on.
            *p = footprint(a.x + t * a.vx, a.z + t * a.vz, dx, dz, w, l);
            continue;
        };
        *p = pose(g, course, t * speed, plan.span, w, l);
    }
}
fn speed_at(a: &Plan, time: f64) -> f64 {
    let d = a.rate * time - 0.71;
    if d < 0.4 { return 0. }
    (d * 0.9).min((6.6 * d).sqrt())
}
fn crosswalk(a: &mut Plan, person: &Pedestrian, (vx, vz): (f64, f64)) {
    let p = &a.place[0];
    let (x, z) = (person.x - p.x, person.z - p.z);
    if a.goal <= 0. || (person.y - a.actor.y).abs() > 2.4 || x * x + z * z > 46. * 46. || x * p.s - z * p.c < 0. { return }
    for i in 1..TIMES.len() {
        let (q, t) = (&a.place[i], TIMES[i]);
        let (dx, dz) = (person.x + vx * t - q.x, person.z + vz * t - q.z);
        // Include a little uncertainty in a pedestrian's pace. The front
        // margin covers the distance between consecutive forecast samples.
        if (dx * q.c + dz * q.s).abs() > q.w + 0.68 + 0.16 * t
            || (dx * q.s - dz * q.c).abs() > q.l + 0.85 + (t - TIMES[i - 1]) * a.rate * 0.5 { continue }
        let gap = a.rate * t - 2.3;
        a.goal = a.goal.min(if gap < 0.22 { 0. } else { (5.65 * gap).sqrt() });
        break;
    }
}
// A one-way residential street can cross both lanes of a collector.
// Its first conflict is well before the map node. Reserve enough room
// on the near side, and keep priority stable even as both slow down.
/// Whether `a`, on the side street, goes first. None where the rule says nothing.
fn cross_priority(g: &Roads, a: &mut Plan, b: &mut Plan, minor: Option<&Mind>, major: Option<&Mind>) -> Option<bool> {
    let (minor, major) = (minor?.route.as_deref()?, major?.route.as_deref()?);
    let on = |seg: usize| -> RoadId { g.segs[seg].road };
    let (sid, rid) = (on(minor.line[minor.current + 1].path.seg), on(major.line[major.current + 1].path.seg));
    let (street, road) = (&g.roads[sid], &g.roads[rid]);
    // At Zeleni venac the left turn crosses both southbound lanes.
    // Let the through queue clear before a second turn boxes it in.
    let venac = matches!(street.id, 37053189 | 1390862989) && road.id == 834023364;
    if !venac && (!street.one || street.lanes != 1 || street.idx != 2 || road.one || road.lanes != 2 || road.idx < 4) { return None }
    let beyond = if venac { 196715567 } else { road.id };
    // Elsewhere only straight-through vehicles at unsignalised crossroads.
    for i in minor.current.saturating_sub(1).max(1)..minor.line.len() - 1 {
        let p = &minor.line[i];
        let d = p.d - minor.s;
        if d > 24. { break }
        if d < -a.place[0].l - road.width * 0.5 { continue }
        let next = on(minor.line[i + 1].path.seg);
        if if venac { next != rid } else { on(p.path.seg) != sid || next != sid } { continue }
        let at = g.to(p.path);
        let node = &g.nodes[at];
        if node.links.len() != 4 || node.signal & 5 != 0 { continue }
        for j in major.current.saturating_sub(1).max(1)..major.line.len() - 1 {
            let q = &major.line[j];
            let dist = q.d - major.s - b.place[0].l - street.width * 0.5;
            if dist > 2.6 * b.actor.speed.max(2.45) { break }
            if dist < -2. * b.place[0].l - street.width { continue }
            let (ps, qs) = (&g.segs[p.path.seg], &g.segs[q.path.seg]);
            if g.to(q.path) != at || on(q.path.seg) != rid || g.road(major.line[j + 1].path.seg).id != beyond
                || (ps.dx * qs.dx + ps.dz * qs.dz).abs() > 0.4 { continue }
            // Measure to the near edge from the actual lane, before the
            // left turn’s smoothed vertex on the far side of the centreline.
            let stop = d - a.place[0].l - road.width * 0.5 - 0.8 - if venac { 2.5 } else { 0. };
            // When normal braking can no longer hold the side-street driver
            // behind the line, let that driver clear the junction first.
            if stop + 1.1 < a.actor.speed * a.actor.speed / 9.7 && dist > -0.3 {
                b.limit = b.limit.min((6.6 * (dist - 0.8).max(0.)).sqrt());
                return Some(true);
            }
            if stop > -1.1 { a.limit = a.limit.min((6.6 * stop.max(0.)).sqrt()) }
            return Some(false);
        }
    }
    None
}
// Matching arrival times misses a second conflict: a driver can stop
// across the other driver's turn. Compare the two sweeps independently
// of speed, and hold the yielding car outside the first shared space.
fn sweep(g: &Roads, plan: &mut Plan, course: &Course) {
    // One sample per metre. Only build these for nearby drivers at a
    // common junction, once per scan even if several others are waiting.
    if !plan.sweep.is_empty() { return }
    let p = plan.place[0];
    plan.sweep.push(p);
    plan.sweep.extend((1..=17).map(|i| pose(g, course, i as f64, plan.span, p.w * 2., p.l * 2.)));
}
fn shared_junction(g: &Roads, r: &Course, s: &Course) -> bool {
    // Include the last few vertices until a turning driver's tail clears.
    // Roundabouts already have their own merge and entry priorities.
    let round = |seg: usize| g.road(seg).bits & 8 != 0;
    for i in r.current.saturating_sub(2).max(1)..r.line.len() - 1 {
        let (p, next) = (&r.line[i], r.line[i + 1].path.seg);
        let d = p.d - r.s;
        if d > 23. { break }
        let node = g.to(p.path);
        if d < -7. || g.nodes[node].links.len() < 3 || round(next) { continue }
        for j in s.current.saturating_sub(2).max(1)..s.line.len() - 1 {
            let (q, other) = (&s.line[j], s.line[j + 1].path.seg);
            let e = q.d - s.s;
            if e > 23. { break }
            if e < -7. || g.to(q.path) != node || round(other) { continue }
            // Same-lane queues follow normally. Adjacent lanes can still
            // cross each other when they take different exits.
            if p.path.seg == q.path.seg && (p.lane == q.lane || next == other) { continue }
            return true;
        }
    }
    false
}
fn braking_distance(speed: f64) -> f64 { speed * (0.14 + speed / 9.7) }
/// Whether `a` goes first where the two ways cross. None if they do not.
fn crossing(g: &Roads, a: &mut Plan, b: &mut Plan, ma: Option<&Mind>, mb: Option<&Mind>) -> Option<bool> {
    let (r, s) = (ma?.route.as_deref()?, mb?.route.as_deref()?);
    if a.inside || b.inside || !shared_junction(g, r, s) { return None }
    sweep(g, a, r);
    sweep(g, b, s);
    let (mut da, mut db) = (f64::INFINITY, f64::INFINITY);
    for (i, u) in a.sweep.iter().enumerate() {
        if let Some(j) = b.sweep.iter().position(|v| overlap(u, v, 0.26)) { da = da.min(i as f64); db = db.min(j as f64) }
    }
    if da.is_infinite() || da == 0. && db == 0. { return None }
    // A driver stopped short of the crossing (e.g. a red light) does
    // not claim it. Once inside, let that driver finish the manoeuvre.
    if a.rate < 0.1 && da > 0. || b.rate < 0.1 && db > 0. { return None }
    let (x, y) = (a.actor, b.actor);
    let (left, right) = (da - braking_distance(x.speed), db - braking_distance(y.speed));
    let first = if da == 0. || db == 0. { da < db }
        // If neither can stop normally, compare the space left under hard
        // braking at 10 m/s². Otherwise favour the committed driver, then
        // distance to the conflict, with a stable tie-break for equal arrivals.
        else if left < 1.5 && right < 1.5 {
            let margin = da - x.speed * x.speed / 20. - (db - y.speed * y.speed / 20.);
            if margin == 0. { x.id < y.id } else { margin < 0. }
        } else if left < 1.5 || right < 1.5 { left < right }
        else if (da - db).abs() > 1. { da < db } else { x.id < y.id };
    let (wait, gap) = if first { (b, db) } else { (a, da) };
    wait.limit = wait.limit.min((6.6 * (gap - 1.5).max(0.)).sqrt());
    if gap <= braking_distance(wait.actor.speed) + 1.2 { wait.urgent = true }
    Some(first)
}
// Following distance alone can leave the next car parked across a
// junction. Wait on the near side until the queue on our exit moves.
fn keep_clear(g: &Roads, follower: &mut Plan, lead: &Plan, turning: bool, fm: Option<&Mind>, lm: Option<&Mind>) {
    if lead.actor.speed > 3.5 { return }
    let (Some(r), Some(s)) = (fm.and_then(|m| m.route.as_deref()), lm.and_then(|m| m.route.as_deref())) else { return };
    let (own, other) = (follower.place[0].l, lead.place[0].l);
    for i in r.current + 1..r.line.len() - 1 {
        let (p, exit) = (&r.line[i], &r.line[i + 1]);
        let d = p.d - r.s;
        if d > 24. { break }
        let at = g.to(p.path);
        let node = &g.nodes[at];
        if node.links.len() < 3 || (g.road(p.path.seg).bits | g.road(exit.path.seg).bits) & 8 != 0 { continue }
        if turning && !g.inside_junction(p.path.seg) && p.stop & 1 == 0 { continue }
        // On short one-way exits a slowing queue can still be rolling
        // when the follower reaches the stop line. Waiting for a complete
        // stop leaves the follower in the crossing for the whole next phase.
        // Check the junction and zebra even when they share one stop upstream.
        if lead.actor.speed > 0.5 && (node.signal & 1 == 0 || g.nodes[g.to(exit.path)].signal & 1 == 0 || !g.road(exit.path.seg).one || exit.d - p.d > 20.) { continue }
        for j in (1..=s.current).rev() {
            let (q, next) = (&s.line[j], &s.line[j + 1]);
            let past = s.s - q.d;
            if past > 16. { break }
            if g.to(q.path) != at || exit.path.seg != next.path.seg || exit.lane != next.lane { continue }
            let half = node.links.iter().filter(|l| **l != p.path.seg && **l != exit.path.seg && g.road(**l).idx >= 2)
                .fold(0f64, |h, l| h.max(g.road(*l).width * 0.5));
            // A turning car and a through car can share the same exit lane.
            // Wait at the approach light if we haven't crossed it yet.
            let mut gap = d - half - own - 0.6;
            for bar in r.line[r.current + 1..=i].iter().rev() {
                if bar.stop & 1 != 0 {
                    let before = bar.d - r.s - bar.clearance - own - 0.89;
                    if before > -1. { gap = gap.min(before) }
                    break;
                }
                if !g.inside_junction(bar.path.seg) { break }
            }
            if half != 0. && gap > -1. && past < half + other + 2. * own + 1.25 { follower.limit = follower.limit.min((6.6 * gap.max(0.)).sqrt()) }
            return;
        }
    }
}
fn constrain(g: &Roads, a: &mut Plan, b: &mut Plan, ma: Option<&Mind>, mb: Option<&Mind>) {
    let (ax, bx) = (a.actor, b.actor);
    if (ax.y - bx.y).abs() > 2.5 { return }
    let (dx, dz) = (bx.x - ax.x, bx.z - ax.z);
    let r = 12. + (a.rate.abs() + b.rate.abs()) * 2.95;
    if dx.abs() > r || dz.abs() > r { return }
    let (p, q) = (a.place[0], b.place[0]);
    let (front, other) = (dx * p.s - dz * p.c, dz * q.c - dx * q.s);
    if front < -0.75 && other < -0.75 { return }
    let parallel = p.s * q.s + p.c * q.c;
    let (reserved_a, reserved_b) = (!ax.routed, !bx.routed);
    if reserved_a && reserved_b { return }
    if !reserved_a && !reserved_b {
        if front > 4. { keep_clear(g, a, b, parallel <= 0.8, ma, mb) }
        if other > 4. { keep_clear(g, b, a, parallel <= 0.8, mb, ma) }
    }
    let mut priority = if parallel.abs() < 0.56 && !reserved_a && !reserved_b {
        cross_priority(g, a, b, ma, mb).or_else(|| cross_priority(g, b, a, mb, ma).map(|b_first| !b_first))
    } else { None };
    if priority.is_none() && !reserved_a && !reserved_b && dx.abs() < 30. && dz.abs() < 30. && front > -5. && other > -5. {
        priority = crossing(g, a, b, ma, mb);
    }
    let has_priority = priority.unwrap_or_else(|| reserved_a || !reserved_b && (
        if parallel > 0.75 { if (front - other).abs() > 1. { front < other } else { ax.id < bx.id } }
        else if other < 0. { false } else if front < 0. { true }
        else if a.inside != b.inside { a.inside }
        else if (ax.speed - bx.speed).abs() > 2.2 { ax.speed > bx.speed } else { ax.id < bx.id }));
    let (first, wait) = if has_priority { (a, b) } else { (b, a) };
    if wait.goal <= 0. || wait.rate < 0.1 { return }
    let lead = if has_priority { other } else { front };
    for i in 1..TIMES.len() {
        if !overlap(&wait.place[i], &first.place[i], 0.21 + TIMES[i] * 0.055) { continue }
        // The taxi has priority at a crossing, but braking in front of
        // a faster taxi catching us from behind only closes the gap faster.
        let (taxi, heading, pose) = (&first.actor, &first.place[0], &wait.place[i]);
        if taxi.id == crate::gap::TAXI && lead < -p.l - q.l && parallel > 0.85 && pose.s * heading.s + pose.c * heading.c > 0.85
            && taxi.vx * pose.s - taxi.vz * pose.c > wait.rate { return }
        let gap = TIMES[i - 1];
        let moving = if parallel > 0.56 { (first.actor.speed * parallel).max(0.) } else { 0. };
        let need = p.l + q.l + 1. + 0.28 * wait.rate;
        wait.goal = if parallel > 0.68 && lead < need {
            // Side-by-side at a taper. Matching the leader's speed would keep
            // us alongside until the lanes converge. Open a full car-length gap
            // before the predicted contact, then accelerate into the space.
            wait.goal.min((moving - (need - lead) / TIMES[i].max(0.76)).max(0.))
        } else { wait.goal.min((moving - 0.45).max(0.).max(speed_at(wait, gap))) };
        break;
    }
}

/// An entrant can judge the simulated traffic on its planned paths.
/// Give the player extra clearance while they have the right of way.
fn give_way(g: &Roads, entry: &mut Plan, mind: &Mind, q: &Plan) {
    let Some(r) = mind.route.as_deref() else { return };
    if entry.inside || entry.goal <= 0. { return }
    for i in r.current + 1..r.line.len() - 1 {
        let d = r.line[i].d - r.s;
        if d > 46. { break }
        let arc = g.road(r.line[i + 1].path.seg);
        if arc.bits & 8 == 0 { continue }
        let gap = d - entry.place[0].l - arc.width * 0.5;
        if !(-1.53..=24.).contains(&gap) { return }
        let merge = r.target(g, d - (arc.width * 0.18).min(3.5));
        if (q.actor.y - entry.actor.y).abs() < 2.7 {
            let (x, z, p) = (merge.x - q.actor.x, merge.z - q.actor.z, &q.place[0]);
            let (travel, relative) = (x * p.s - z * p.c, x * p.c + z * p.s);
            if travel < -0.73 || travel > p.l + (2.18 * q.rate).max(7.) { return }
            if relative.abs() > 5.16 + travel * 0.28 { return }
            // A stopped driver should have room to pull away. If waiting
            // on an unrelated parallel lane, don't hold up the entrance.
            if q.rate < 0.12 && relative.abs() > 4.1 { return }
            entry.goal = entry.goal.min((6.44 * (gap - 0.61).max(0.)).sqrt());
        }
        break;
    }
}

// At Trg republike both Kolarčeva lanes turn 107° onto the ring. A
// driver may fit beside a bus on approach and then pin its rear corner
// during the turn. Assign clearance before either driver enters the sweep.
fn kolarceva_merge(g: &Roads, cars: &[FleetCar], minds: &mut [Mind]) {
    // Car, lane and metres to the join.
    let (mut entering, mut circulating): (Vec<(usize, i64, f64)>, Vec<(usize, f64)>) = (vec![], vec![]);
    let half = |i: usize| DIMENSIONS[cars[i].kind].length * 0.5;
    for (k, car) in cars.iter().enumerate() {
        let Some(route) = minds[k].route.as_deref() else { continue };
        let (line, id) = (&route.line, |i: usize| g.road(route.line[i].path.seg).id);
        if !matches!(id(route.current + 1), 752824507 | 1463564507 | 1463564506) { continue }
        // Keep the join in view until the rear has cleared the short arcs.
        for i in route.current.saturating_sub(2)..line.len() - 1 {
            let q = &line[i];
            let d = q.d - route.s;
            if d > 32. { break }
            if q.path.rev || id(i + 1) != 1463564506 { continue }
            match id(i) {
                752824507 => entering.push((k, q.lane, d)),
                // Only circulating traffic that actually continues past the
                // entry gets priority. Cars exiting into Kolarčeva have split off.
                // A car just released by the previous exit can cover another
                // nine metres under acceleration during the three-second scan.
                1463564507 if d > -half(k) - 2.4 && d < half(k) + (car.speed * TIMES[10] + 9.).min(24.) => circulating.push((k, d)),
                _ => {}
            }
            break;
        }
    }
    if entering.is_empty() { return }
    let line = |i: usize, lane: i64| half(i) + if lane == 1 { 6.4 } else { 4.25 };
    let mut limit = |i: usize, v: f64| minds[i].target = minds[i].target.min((6.6 * v.max(0.)).sqrt());
    let mut occupied = false;
    let committed = entering.iter().any(|&(i, lane, d)| d - cars[i].speed * cars[i].speed / 9.7 <= line(i, lane) - 1.6 && d > -half(i) - 2.);
    // An entrant already over the give-way line cannot back out. A
    // circulating vehicle still upstream leaves the crossing clear until
    // the committed vehicle has straightened on the ring.
    for &(i, d) in &circulating {
        let stop = d - half(i) - 2.4;
        if committed && stop > -1.6 { limit(i, stop) } else { occupied = true }
    }
    for &(bus, lane, d) in &entering {
        if occupied {
            // The inner lane crosses the outer circulating lane before its
            // own merge point. Leave space for the rear corner of a passing bus.
            let stop = d - line(bus, lane);
            if stop > -1.6 { limit(bus, stop) }
        }
        if lane != 0 || cars[bus].kind != crate::fleet::BUS || !(-6. ..=13.).contains(&d) { continue }
        for &(car, left, remaining) in &entering {
            if left != 1 || remaining <= 0. { continue }
            // The bus starts swinging 4.5 m before the join and its tail
            // reaches 17 m back in the inside lane. Allow a control tick and
            // normal braking at 4.85 m/s² to decide who can still yield.
            let braking = cars[car].speed * (0.15 + cars[car].speed / 9.7);
            if d > 5.3 && remaining < 17.4 + braking { limit(bus, d - 7.7) } else { limit(car, remaining - 18.4) }
        }
    }
}

/// Compare poses along the upcoming curves, including the full vehicle
/// body as it turns. Conflict tests share a single decision per car pair.
#[derive(Default)]
pub struct Junctions { plans: Vec<Plan> }
impl Junctions {
    // In a tight merge both tangent projections can say "blocked" even
    // though one of the turning vehicles has room to straighten up. Check its
    // whole swept path at walking pace against the other drivers' forecasts.
    fn clear_to_move(&mut self, i: usize, s: &Scene, cars: &[FleetCar], minds: &mut [Mind]) {
        let (k, clock) = (i - 1, s.clock);
        let (a, goal) = (self.plans[i].actor, self.plans[i].goal);
        let Some(route) = minds[k].route.as_deref() else { return };
        if goal > 0.16 || a.stuck < 1. && minds[k].easing < clock { return }
        let speed = self.plans[i].limit.min(1.52).min(route.speed(s.roads, clock, &cars[k], minds[k].manner()));
        if speed < 1. { return }
        let rides = courier(cars[k].kind);
        fill(&mut self.plans[i], s.roads, a, rides, Some(&minds[k]), speed);
        let plan = &self.plans[i];
        let blocked = self.plans.iter().enumerate().any(|(j, b)| {
            let r = 14. + 3. * b.rate.abs();
            if i == j || (b.actor.y - a.y).abs() > 2.5 || (b.actor.x - a.x).abs() > r || (b.actor.z - a.z).abs() > r { return false }
            // A car that has been motionless for a few seconds in the box
            // cannot also be travelling at its predicted launch speed. Let
            // the first driver with a physically clear path commit to creeping
            // past it. Others see that commitment on this and subsequent scans.
            let stopped = b.actor.routed && b.actor.stuck > 2.1 && b.actor.speed < 0.1 && minds[j - 1].easing < clock;
            (1..TIMES.len()).any(|t| overlap(&plan.place[t], &b.place[if stopped { 0 } else { t }], 0.127))
        });
        if blocked { fill(&mut self.plans[i], s.roads, a, rides, Some(&minds[k]), goal) }
        else { minds[k].easing = clock + 0.48 }
    }
    /// Bring every `Mind::target` down to what the others leave room for.
    pub fn scan(&mut self, s: &Scene, cars: &[FleetCar], minds: &mut [Mind]) {
        let (g, n) = (s.roads, cars.len() + 1);
        let blank = Plan { actor: Body::default(), place: Default::default(), inside: false, goal: 0., rate: 0., limit: f64::INFINITY, span: 0., sweep: vec![], urgent: false };
        self.plans.resize(n, blank);
        for i in 0..n {
            let (before, rest) = self.plans.split_at_mut(i);
            let (p, mind) = (&mut rest[0], i.checked_sub(1).map(|k| &minds[k]));
            (p.limit, p.urgent) = (f64::INFINITY, false);
            p.sweep.clear();
            match mind {
                None => fill(p, g, Body::taxi(s.taxi, s.cab, 3.49), false, None, 0.),
                Some(m) => fill(p, g, Body::car(&cars[i - 1], m), courier(cars[i - 1].kind), mind, if m.route.is_some() { m.target } else { 0. }),
            }
            for (j, q) in before.iter_mut().enumerate() { constrain(g, q, p, j.checked_sub(1).map(|k| &minds[k]), mind) }
        }
        let radial = hypot(s.taxi.x - 498.74, s.taxi.z - 835.63);
        self.plans[0].inside = radial > 21.7 && radial < 38.72;
        for i in 1..n { self.clear_to_move(i, s, cars, minds) }
        let (taxi, others) = self.plans.split_at_mut(1);
        if taxi[0].inside { for (p, m) in others.iter_mut().zip(minds.iter()) { give_way(g, p, m, &taxi[0]) } }
        for p in s.people.iter().filter(|p| p.crossing) {
            let v = (sin(p.heading) * p.pace, -cos(p.heading) * p.pace);
            for q in others.iter_mut() { crosswalk(q, p, v) }
        }
        for (p, m) in others.iter().zip(minds.iter_mut()) { m.target = p.goal.min(p.limit); m.urgent = p.urgent }
        kolarceva_merge(g, cars, minds);
    }
}

// Emergency stop for a cut-in that happened between two planning ticks.
// Never pin a car in the path of an impact if it is moving out of contact.
/// Whether car `i`, which was at `old` before, has just come too close to someone.
pub fn closing(i: usize, old: &MovingShape, cars: &[FleetCar], taxi: &MovingShape) -> bool {
    let a = MovingShape::of(&cars[i]);
    let near = |x: f64, y: f64, z: f64| (x - a.x).abs() <= 13.6 && (z - a.z).abs() <= 13.6 && (a.y - y).abs() <= 2.4;
    let tight = |b: &MovingShape| {
        let gap = separation(&a, b);
        // At a zipper merge a leader's rear corner can swing slightly toward
        // the car behind. Keep a wider margin for the car still closing in.
        let ahead = (b.x - a.x) * (a.x - old.x) + (b.z - a.z) * (a.z - old.z);
        gap < (if ahead > 0. { 0.15 } else { 0.015 }) && gap < separation(old, b) - 0.00001
    };
    near(taxi.x, taxi.y, taxi.z) && tight(taxi)
        || cars.iter().enumerate().any(|(j, b)| j != i && near(b.x, b.y, b.z) && tight(&MovingShape::of(b)))
}
