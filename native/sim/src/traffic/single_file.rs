//! Streets too narrow for two cars to pass: which end goes first. From
//! src/traffic/single-file.ts and the part of class Traffic that asks who is in there.
use super::course::Course;
use super::flow::Mind;
use crate::car::math::{cos, sin};
use crate::fleet::DIMENSIONS;
use crate::roads::{Road, RoadId, Roads, Travel};
use crate::tumble::delta;
use std::f64::consts::FRAC_PI_2;

// Class 1 streets accept turns even though traffic never spawns on them.
// Match choose_next here so a low-priority link cannot split a passage.
fn drivable(road: &Road) -> bool { road.idx != 0 }
// Several mapped two-lane streets are only 2–4 m wide in total. Even
// 4.8 m shared streets lose their passing clearance on bends.
// Short, nearly straight constrictions between wide approaches can
// carry both streams. Queuing here can spill into nearby crossings.
fn straight_pinch(g: &Roads, id: RoadId) -> bool {
    let road = &g.roads[id];
    if road.width < 4.7 || road.length >= 24. { return false }
    let heading = g.segs[road.segments[0]].angle;
    if road.segments.iter().any(|s| delta(g.segs[*s].angle, heading).abs() > 0.18) { return false }
    [road.points[0], road.points[road.points.len() - 1]].into_iter().all(|node| {
        let mut arms = g.nodes[node].links.iter().filter(|s| drivable(g.road(**s)));
        arms.clone().count() == 2 && arms.find(|s| g.segs[**s].road != id).is_some_and(|&next| {
            let r = g.road(next);
            !r.one && r.width >= 6. && cos(g.segs[next].angle - heading).abs() >= cos(0.18)
        })
    })
}
pub fn single_file(g: &Roads, id: RoadId) -> bool {
    let road = &g.roads[id];
    !road.one && road.width < 5. && !road.segments.is_empty() && !straight_pinch(g, id)
}

pub type FlowId = usize;
/// One direction through a passage of one or more streets.
struct Flow { opposite: FlowId, /** At the far end of the run. */ end: Travel, exits: Vec<FlowId> }
/// The original works these out street by street as they are needed, here it is all done at once.
pub struct Passages { flows: Vec<Flow>, /** Along the mapped way and against it. */ of: Vec<Option<[FlowId; 2]>> }
impl Passages {
    pub fn new(g: &Roads) -> Self {
        let mut p = Passages { flows: vec![], of: vec![None; g.roads.len()] };
        for id in 0..g.roads.len() { if p.of[id].is_none() && single_file(g, id) { p.connect(g, id) } }
        for k in 0..p.flows.len() { p.flows[k].exits = p.find_exits(g, k) }
        p
    }
    // At a map seam the next way can be digitised backwards. Join ends only
    // when there is no other drivable exit, ignoring footpaths.
    fn connect(&mut self, g: &Roads, road: RoadId) {
        let first = self.flows.len();
        self.of[road] = Some([first, first + 1]);
        for (dir, opposite) in [(first, first + 1), (first + 1, first)] {
            let (mut r, mut rev) = (road, dir != first);
            let end = loop {
                let segs = &g.roads[r].segments;
                let end = Travel { seg: if rev { segs[0] } else { segs[segs.len() - 1] }, rev };
                let node = g.to(end);
                let arms: Vec<_> = g.nodes[node].links.iter().copied().filter(|s| drivable(g.road(*s))).collect();
                if arms.len() != 2 { break end }
                let Some(next) = arms.into_iter().find(|s| g.segs[*s].road != r) else { break end };
                let to = g.segs[next].road;
                if !single_file(g, to) || self.of[to].is_some() { break end }
                r = to;
                rev = g.segs[next].b == node;
                self.of[r] = Some(if rev { [opposite, dir] } else { [dir, opposite] });
            };
            self.flows.push(Flow { opposite, end, exits: vec![] });
        }
    }
    // Where three narrow streets meet, the last free arm must remain
    // available as an exit. Otherwise all three queues face into the T.
    fn find_exits(&self, g: &Roads, dir: FlowId) -> Vec<FlowId> {
        let (prev, mut paths) = (self.flows[dir].end, vec![]);
        for e in g.outgoing(g.to(prev), false) {
            if e.seg == prev.seg || !drivable(g.road(e.seg)) || !g.permitted(prev, e.seg) || delta(g.angle(prev), g.angle(e)).abs() > 2.56 { continue }
            match self.flow(g.segs[e.seg].road, e.rev) {
                Some(next) if next != dir => paths.push(next),
                _ => return vec![],
            }
        }
        paths
    }
    /// Where a passage ends and where those that lead on from there end.
    pub fn ends(&self, dir: FlowId) -> (Travel, Vec<Travel>) { let f = &self.flows[dir]; (f.end, f.exits.iter().map(|e| self.flows[*e].end).collect()) }
    pub fn flow(&self, road: RoadId, rev: bool) -> Option<FlowId> { self.of[road].map(|f| f[rev as usize]) }
}

/// At a fork, keep the queue behind the point where returning traffic
/// has enough lateral clearance to pass the front bumper.
pub fn stop_gap(g: &Roads, approach: Travel) -> f64 {
    let mut gap = 6f64;
    if !g.road(approach.seg).one { return gap }
    for e in g.outgoing(g.to(approach), false) {
        let r = g.road(e.seg);
        if !r.one || !drivable(r) { continue }
        let turn = delta(g.angle(approach), g.angle(e)).abs();
        if turn > FRAC_PI_2 { gap = gap.max((2.8 / sin(turn)).min(24.)) }
    }
    gap
}

/// Everybody's routes, for a driver who comes to such a street.
#[derive(Clone, Copy)]
pub struct Crowd<'a> { pub minds: &'a [Mind], /** Whose course is asking, if it is one of them. That mind may have been relieved of it. */ pub me: Option<usize> }
#[derive(Clone, Copy)]
enum Asker<'a> { Nobody, /** Waits at the entrance. */ Waiting(&'a Course), /** Looks for a way out of a passage. */ Exit }
impl Crowd<'_> {
    // Consult live routes, including the approach to a narrow street and
    // the rear of a vehicle just leaving it. No locks to leak across a
    // restart, lane change or despawn.
    /// Whether to stay out of a direction. `own` is the course of `me`.
    pub fn oncoming(&self, g: &Roads, p: &Passages, road: RoadId, rev: bool, own: Option<&Course>) -> bool {
        let Some(dir) = p.flow(road, rev) else { return false };
        let asker = own.filter(|c| c.wait_ticks > 0).map_or(Asker::Nobody, Asker::Waiting);
        let own = own.filter(|_| self.me.is_some());
        self.occupied(g, p, dir, asker, own) || self.no_exit(g, p, dir, own)
    }
    fn no_exit(&self, g: &Roads, p: &Passages, dir: FlowId, own: Option<&Course>) -> bool {
        // Only committed routes can close an exit. Ignore requests here so
        // that a driver waiting outside the T can't block its last way out.
        let exits = &p.flows[dir].exits;
        !exits.is_empty() && exits.iter().all(|e| self.occupied(g, p, *e, Asker::Exit, own))
    }
    fn occupied(&self, g: &Roads, p: &Passages, dir: FlowId, asker: Asker, own: Option<&Course>) -> bool {
        let opposite = p.flows[dir].opposite;
        let (mut yield_turn, mut behind) = (false, false);
        let ticks = if let Asker::Waiting(w) = asker { w.wait_ticks } else { 0 };
        let others = self.minds.iter().enumerate().filter(|(i, _)| Some(*i) != self.me)
            .filter_map(|(_, m)| m.route.as_deref().or_else(|| m.resume.as_ref().map(|r| &*r.route)));
        for r in others.chain(own) {
            // Once a driver reaches the approach, stop extending the opposite
            // convoy. Older requests go first when both ends are waiting.
            if !matches!(asker, Asker::Exit) && r.waiting == Some(opposite) && r.wait_ticks > ticks { yield_turn = true }
            let rear = r.s - DIMENSIONS[r.vehicle].length * 0.5;
            let along = |t: Travel| p.flow(g.segs[t.seg].road, t.rev);
            for i in (1..r.line.len()).rev() {
                if r.line[i].d < rear { break }
                let way = along(r.line[i].path);
                if way == Some(opposite) { return true }
                // A route planned from further back may already include this
                // passage. The cars in front must drain with that convoy.
                if let Asker::Waiting(w) = asker && way == Some(dir) && i > r.current && r.line[i - 1].d - r.s > w.remaining()
                    && along(r.line[i - 1].path) != way { behind = true }
            }
        }
        yield_turn && !behind && !self.no_exit(g, p, opposite, own)
    }
}
