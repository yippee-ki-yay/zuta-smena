//! The way to a fare: routes over the streets and what the driver is told on
//! the road. From src/navigation.ts.
use crate::car::math::{cos, hypot};
use crate::roads::{NodeId, Road, Roads, Snapped, Travel, XZ, buckets::FastMap, delta, inside, js::{clamp01, mix, round, sq}, on_map};
use std::{f64::consts::PI, sync::Arc};

#[derive(Clone, Debug, Default, PartialEq)]
pub struct Destination {
    pub title: String, pub detail: String,
    pub x: f64, pub z: f64,
    pub heading: Option<f64>,
    pub landmark: bool,
    /// The car has to stop at this very kerb, facing along the street.
    pub curb: bool,
}
#[derive(Clone, Copy, Debug)]
pub struct Position { pub x: f64, pub y: f64, pub z: f64, pub heading: f64 }
#[derive(Clone, Copy, Debug)]
pub struct Leg { pub travel: Travel, pub start: XZ, pub end: XZ, pub distance: f64, pub along: f64 }
#[derive(Clone, Debug)]
pub struct Route { pub destination: Destination, pub legs: Vec<Leg>, pub points: Vec<XZ>, pub distance: f64, pub start: Snapped, pub end: Snapped }

struct State { travel: Travel, prev: Option<usize>, node: NodeId, g: f64, f: f64 }
/// A heap of states, by number, that breaks ties like the original.
#[derive(Default)]
struct Queue(Vec<(f64, usize)>);
impl Queue {
    fn push(&mut self, s: (f64, usize)) {
        let a = &mut self.0;
        let mut i = a.len();
        a.push(s);
        while i > 0 && s.0 < a[(i - 1) >> 1].0 {
            a[i] = a[(i - 1) >> 1];
            i = (i - 1) >> 1;
        }
        a[i] = s;
    }
    fn pop(&mut self) -> Option<usize> {
        let a = &mut self.0;
        let tail = a.pop()?;
        let Some(&root) = a.first() else { return Some(tail.1) };
        let mut i = 0;
        while i * 2 + 1 < a.len() {
            let mut j = i * 2 + 1;
            if j + 1 < a.len() && a[j + 1].0 < a[j].0 { j += 1 }
            if tail.0 <= a[j].0 { break }
            a[i] = a[j];
            i = j;
        }
        a[i] = tail;
        Some(root.1)
    }
}

fn dist(a: XZ, b: XZ) -> f64 { hypot(a.x - b.x, a.z - b.z) }
fn factor(x: f64, z: f64, a: XZ, b: XZ) -> f64 {
    let (dx, dz) = (b.x - a.x, b.z - a.z);
    let l = dx * dx + dz * dz;
    clamp01(((x - a.x) * dx + (z - a.z) * dz) / if l != 0. { l } else { 1. })
}
fn snap(roads: &Roads, p: XZ, normal: bool, local: bool, position: Option<Position>) -> Option<Snapped> {
    [45., 145., 440., 960.].into_iter().find_map(|radius| {
        roads.snap(p.x, p.z, radius, position.map(|p| p.y), normal, position.map(|p| p.heading))
            .filter(|q| if local { inside(q.x, q.z, if position.is_some() { 1. } else { 20. }) } else { on_map(q.x, q.z, 7.) })
    })
}
fn cost(road: &Road) -> f64 {
    let limited = f64::min(if road.idx < 2 { 20. } else if road.idx < 4 { 37. } else if road.idx < 10 { 55. } else { 92. }, road.limit.max(10.));
    (if road.idx == 0 { 1.75 } else if road.idx < 4 { 1.11 } else { 1. }) * 92. / limited
}
fn turn_cost(roads: &Roads, a: Travel, b: Travel) -> f64 {
    let bend = delta(roads.angle(a), roads.angle(b));
    let turn = bend.abs();
    if turn > 2.75 { return 220. }
    if turn < 0.36 { return 0. }
    turn * (if bend < 0. { 47. } else { 24. }) + if roads.road(a.seg).name != roads.road(b.seg).name { 6. } else { 0. }
}
fn route_from(roads: &Roads, start: Snapped, end: Snapped, goal: &Destination, path: &[Travel]) -> Route {
    let (mut legs, mut points, mut along) = (vec![], vec![XZ { x: start.x, z: start.z }], 0.);
    for (i, &travel) in path.iter().enumerate() {
        let last = points[points.len() - 1];
        let next = if i == path.len() - 1 { XZ { x: end.x, z: end.z } } else { roads.pos(roads.to(travel)) };
        let distance = dist(last, next);
        if distance < 0.01 { continue }
        legs.push(Leg { travel, start: last, end: next, distance, along });
        points.push(next);
        along += distance;
    }
    Route { destination: goal.clone(), legs, points, distance: along, start, end }
}

struct Search<'a> {
    roads: &'a Roads, end: Snapped, local: bool,
    states: Vec<State>, queue: Queue,
    /// The least cost of driving into a segment forwards and backwards.
    score: [FastMap<f64>; 2],
    limit: f64,
}
impl Search<'_> {
    fn offer(&mut self, prev: Option<usize>, travel: Travel, g: f64) {
        let node = self.roads.to(travel);
        let n = &self.roads.nodes[node];
        if self.local && !n.zoned { return }
        let f = g + hypot(n.x - self.end.x, n.z - self.end.z);
        let scores = &mut self.score[travel.rev as usize];
        if scores.get(&(travel.seg as i64)).is_some_and(|&s| s <= g) || f >= self.limit { return }
        scores.insert(travel.seg as i64, g);
        self.queue.push((f, self.states.len()));
        self.states.push(State { travel, prev, node, g, f });
    }
}
/// A* with a part of a segment at either end. The way in belongs to the key, so
/// that a forbidden turn does not hide a legal way to the same junction.
fn find(roads: &Roads, start: Snapped, end: Snapped, goal: &Destination, heading: f64, local: bool) -> Option<Route> {
    let (from, to) = (&roads.segs[start.seg], &roads.segs[end.seg]);
    let road = roads.road(start.seg);
    let approach = |rev: bool| match goal.heading {
        Some(h) if goal.curb => cos(to.angle + if rev { PI } else { 0. } - h) > 0.25,
        _ => true,
    };
    let forward = cos(from.angle - heading) * (if start.t > end.t { -1. } else { 1. }) > -0.23;
    if start.seg == end.seg && approach(start.t > end.t) && (forward || !goal.curb) && (end.t >= start.t || !road.one) {
        return Some(route_from(roads, start, end, goal, &[Travel { seg: start.seg, rev: start.t > end.t }]));
    }
    let mut s = Search { roads, end, local, states: vec![], queue: Queue::default(), score: Default::default(), limit: f64::INFINITY };
    for rev in [false, true] {
        if rev && road.one { continue }
        let length = from.length * if rev { start.t } else { 1. - start.t };
        let reverse = cos(from.angle - heading) * (if rev { -1. } else { 1. }) < -0.23;
        // A Yugo cannot make a U-turn from the kerb on most two-way streets.
        // It stays possible for a car that faces a real dead end.
        s.offer(None, Travel { seg: start.seg, rev }, length * cost(road) + if !reverse { 0. } else if goal.curb { 250000. } else { 6000. });
    }
    let mut finish = None;
    while let Some(at) = s.queue.pop() {
        let State { travel: a, node, g, f, .. } = s.states[at];
        if f >= s.limit { break }
        if g > s.score[a.rev as usize][&(a.seg as i64)] { continue }
        let n = &roads.nodes[node];
        for &seg in &n.links {
            let (next, road) = (Travel { seg, rev: roads.segs[seg].b == node }, roads.road(seg));
            if next.rev && road.one || !roads.permitted(a, seg) || a.seg == seg { continue }
            if delta(roads.angle(a), roads.angle(next)).abs() > 2.65 && roads.road(a.seg).width.max(road.width) < 10.5 { continue }
            let signal = roads.vehicle_control(node, a.seg);
            let control = if signal & 1 != 0 { 31. } else if signal & 4 != 0 { 16. } else { 0. };
            let g = g + turn_cost(roads, a, next) + control;
            let length = roads.segs[seg].length;
            if seg == end.seg && approach(next.rev) {
                let total = g + length * (if next.rev { 1. - end.t } else { end.t }) * cost(road);
                if total < s.limit {
                    finish = Some((next, at));
                    s.limit = total;
                }
            } else {
                s.offer(Some(at), next, g + length * cost(road));
            }
        }
    }
    let (last, before) = finish?;
    let (mut line, mut p) = (vec![last], Some(before));
    while let Some(i) = p {
        line.push(s.states[i].travel);
        p = s.states[i].prev;
    }
    line.reverse();
    Some(route_from(roads, start, end, goal, &line))
}
pub fn route_between(roads: &Roads, car: Position, goal: &Destination) -> Option<Route> {
    if !on_map(goal.x, goal.z, 10.) { return None }
    // A trip within the taxi zone never cuts across the old map.
    let local = inside(car.x, car.z, 1.) && inside(goal.x, goal.z, 20.);
    let (here, there) = (XZ { x: car.x, z: car.z }, XZ { x: goal.x, z: goal.z });
    let start = snap(roads, here, false, local, Some(car))?;
    let end = if goal.curb { roads.snap(goal.x, goal.z, 24., None, true, goal.heading) } else { snap(roads, there, true, local, None) }?;
    find(roads, start, end, goal, car.heading, local).or_else(|| {
        if roads.road(start.seg).idx >= 2 { return None }
        find(roads, snap(roads, here, true, local, Some(car))?, end, goal, car.heading, local)
    })
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Direction { Left, Right, Straight, UTurn, Destination, SlightLeft, SlightRight, Circle }
#[derive(Clone, Debug)]
pub struct Maneuver { pub direction: Direction, pub distance: f64, pub remaining: f64, pub street: Arc<str> }
pub fn length_label(m: f64) -> String {
    if m >= 995. { return format!("{:.1} km", m / 1000.) }
    let step = if m > 180. { 10. } else { 5. };
    format!("{} m", (round(m / step) * step).max(0.))
}
#[derive(Clone, Debug, PartialEq)]
pub enum Notice { Arrived(String), Updated }

/// Follows the taxi along its route.
#[derive(Default)]
pub struct Navigation {
    pub route: Option<Route>, pub line: Vec<XZ>, pub step: Option<Maneuver>,
    /// How often the driver has left the suggested route.
    pub detours: u32,
    index: usize, since: f64, lost: f64, retry: f64,
}
impl Navigation {
    pub fn clear(&mut self) {
        (self.route, self.step) = (None, None);
        self.line.clear();
    }
    pub fn follow(&mut self, route: Route) {
        *self = Navigation { line: route.points.clone(), route: Some(route), detours: self.detours, ..Default::default() };
    }
    pub fn update(&mut self, roads: &Roads, dt: f64, p: Position) -> Option<Notice> {
        let route = self.route.as_ref()?;
        self.since += dt;
        self.retry -= dt;
        if self.step.is_some() && self.since < 0.12 { return None }
        let (legs, goal, here) = (&route.legs, &route.destination, XZ { x: p.x, z: p.z });
        let end = XZ { x: route.end.x, z: route.end.z };
        if legs.is_empty() || dist(here, end) < (if goal.curb { 6. } else { 15. }) && (p.y - route.end.y).abs() < 3.5 {
            let title = goal.title.clone();
            self.clear();
            return Some(Notice::Arrived(title));
        }
        let (mut nearest, mut best, mut along) = (f64::INFINITY, self.index, 0.);
        for i in self.index.saturating_sub(5)..legs.len().min(self.index + 25) {
            let a = &legs[i];
            let t = factor(p.x, p.z, a.start, a.end);
            let d = sq(p.x - mix(a.start.x, a.end.x, t)) + sq(p.z - mix(a.start.z, a.end.z, t));
            let measure = d + 2.3 * (1. - cos(roads.angle(a.travel) - p.heading)) + 0.05 * i.abs_diff(self.index) as f64;
            if measure < nearest { (nearest, best, along) = (measure, i, a.along + a.distance * t) }
        }
        self.lost = if nearest > 361. { self.lost + self.since } else { 0. };
        self.since = 0.;
        if self.lost > 0.86 && self.retry <= 0. {
            if let Some(route) = route_between(roads, p, goal) {
                self.follow(route);
                self.detours += 1;
                return Some(Notice::Updated);
            }
            self.retry = 5.;
        }
        self.index = best;
        self.line.clear();
        self.line.push(here);
        self.line.extend(route.points.iter().skip(best + 1));
        self.step = Some(maneuver(roads, route, best, along, nearest, p.heading));
        None
    }
}
fn maneuver(roads: &Roads, route: &Route, best: usize, along: f64, nearest: f64, heading: f64) -> Maneuver {
    let (legs, remaining) = (&route.legs, route.distance - along);
    let road = |i: usize| roads.road(legs[i].travel.seg);
    let named = |name: &Arc<str>, other: &str| if name.is_empty() { Arc::from(other) } else { name.clone() };
    let round_about = |i: usize| road(i).bits & 8 != 0;
    if delta(heading, roads.angle(legs[best].travel)).abs() > 2.35 && nearest < 220. && !round_about(best) {
        return Maneuver { direction: Direction::UTurn, street: named(&road(best).name, "Rejoin route"), distance: 0., remaining };
    }
    let mut first_round = None;
    for i in best + 1..legs.len() {
        if round_about(i) {
            first_round.get_or_insert(i);
            continue;
        }
        let (a, b) = (legs[i - 1].travel, legs[i].travel);
        let circle = first_round.is_some() || round_about(i - 1);
        let bend = delta(roads.angle(a), roads.angle(b));
        let deg = bend.abs() * 180. / PI;
        let name = &road(i).name;
        if !circle && (deg < 24. || deg < 46. && (roads.nodes[roads.to(a)].links.len() < 3 || *name == road(i - 1).name)) { continue }
        let mut street = name;
        for j in i + 1..legs.len() {
            if legs[j].along - legs[i].along >= 115. || !street.is_empty() { break }
            street = &road(j).name;
        }
        let direction = if circle { Direction::Circle } else if deg > 148. { Direction::UTurn }
            else if deg < 52. { if bend > 0. { Direction::SlightRight } else { Direction::SlightLeft } }
            else if bend > 0. { Direction::Right } else { Direction::Left };
        let next = legs[first_round.unwrap_or(i)].along;
        return Maneuver { direction, distance: (next - along).max(0.), street: named(street, &route.destination.title), remaining };
    }
    Maneuver { direction: Direction::Destination, street: Arc::from(&*route.destination.title), distance: remaining, remaining }
}
