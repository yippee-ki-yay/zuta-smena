//! The traffic lights of the city, all on one clock.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Phase { Green, Amber, Red }

/// What a light shows `t` seconds into the day to someone heading along `axis`.
pub fn light_phase(t: f64, axis: f64) -> Phase {
    let a = crate::car::math::cos(axis * 2. - 0.32) < 0.;
    let seconds = (t + if a { 16. } else { 0. }) % 32.;
    if seconds < 12.8 { Phase::Green } else if seconds < 15. { Phase::Amber } else { Phase::Red }
}

// ---- Which lights belong to one junction. From src/signals.ts. ----
use crate::car::math::{cos, hypot};
use crate::roads::{NodeId, Roads, SegId, Segment};
use std::{collections::{HashMap, HashSet}, f64::consts::FRAC_PI_2};

/// At an oblique junction both streets can fall in the same half of the cycle.
pub fn second_phase(bearing: f64) -> bool { cos(bearing * 2. - 0.32) < 0. }

#[derive(Default)]
pub struct Lights {
    /// Short links from a zebra with lights to the middle of the same junction.
    /// Cars have stopped at the zebra and may clear the junction after a turn.
    /// People still mind the light.
    inside: HashSet<SegId>,
    axes: HashMap<(NodeId, SegId), f64>,
}
impl Roads {
    pub fn inside_junction(&self, s: SegId) -> bool { self.lights.inside.contains(&s) }
    /// The flags of a node as they hold for vehicles that come along s.
    pub fn vehicle_control(&self, n: NodeId, s: SegId) -> i64 {
        let node = &self.nodes[n];
        if node.direction != 0 && node.direction != if self.segs[s].b == n { 1 } else { -1 } { return 0 }
        if self.inside_junction(s) { node.signal & !1 } else { node.signal }
    }
    /// The bearing that the light at n goes by for those who come along s.
    pub fn signal_axis(&self, n: NodeId, s: SegId, bearing: f64) -> f64 { *self.lights.axes.get(&(n, s)).unwrap_or(&bearing) }
}

struct Junctions<'a> { g: &'a Roads, lights: Lights }
impl Junctions<'_> {
    fn seg(&self, s: SegId) -> &Segment { &self.g.segs[s] }
    fn class(&self, s: SegId) -> i64 { self.g.road(s).idx }
    fn one(&self, s: SegId) -> bool { self.g.road(s).one }
    fn name(&self, s: SegId) -> &str { &self.g.road(s).name }
    fn signal(&self, n: NodeId) -> i64 { self.g.nodes[n].signal }
    fn direction(&self, n: NodeId) -> i64 { self.g.nodes[n].direction }
    fn links(&self, n: NodeId) -> &[SegId] { &self.g.nodes[n].links }
    fn streets(&self, n: NodeId) -> Vec<SegId> { self.links(n).iter().copied().filter(|&q| self.class(q) >= 2).collect() }
    fn other(&self, n: NodeId, s: SegId) -> NodeId { let s = self.seg(s); if s.a == n { s.b } else { s.a } }
    /// On a deck or in a roundabout.
    fn apart(&self, s: SegId) -> bool { self.seg(s).elevated || self.g.road(s).bits & 8 != 0 }
    fn axis(&self, n: NodeId, s: SegId) -> f64 { *self.lights.axes.get(&(n, s)).unwrap_or(&self.seg(s).angle) }
    fn along(&self, a: SegId, b: SegId) -> f64 { let (a, b) = (self.seg(a), self.seg(b)); a.dx * b.dx + a.dz * b.dz }

    /// A stop bar and a zebra may be mapped apart. Keeps such a pair together,
    /// without crossing a junction or following a street to the next lights.
    fn arm_signals(&self, mut n: NodeId, mut s: SegId) -> Vec<NodeId> {
        let (mut bars, mut reach, mut d) = (vec![], 30f64, self.seg(s).length);
        while d < reach {
            n = self.other(n, s);
            let links = self.streets(n);
            let [a, b] = links[..] else { break };
            let next = if a == s { b } else { a };
            if self.signal(n) & 1 != 0 {
                if bars.is_empty() { reach = reach.min(d + 14.) }
                bars.push(n);
            }
            s = next;
            d += self.seg(s).length;
        }
        bars
    }
    /// Segments may run backwards along a two-way street.
    fn through(&self, n: NodeId, s: SegId, next: SegId) -> bool {
        let aligned = (self.seg(s).b == n) == (self.seg(next).a == n);
        self.one(s) == self.one(next) && (aligned || !self.one(s)) && (if aligned { 1. } else { -1. }) * self.along(s, next) > 0.84
    }
    /// Back to the outer stop bar, over short pieces and a zebra mapped apart.
    /// Does not join two junctions through a shared light, change carriageways
    /// or override a light that has a direction.
    fn light_path(&self, mut n: NodeId, mut s: SegId, bars: &[NodeId], reach: f64, first: f64) -> Option<Vec<SegId>> {
        let last = *bars.last()?;
        if bars.iter().any(|&b| self.direction(b) != 0) { return None }
        let (mut path, mut distance) = (vec![], 0.);
        while n != last {
            distance += self.seg(s).length;
            if distance > reach || self.apart(s) { return None }
            path.push(s);
            n = self.other(n, s);
            let &[a, b] = self.links(n) else { return None };
            if n == bars[0] && distance > first { return None }
            let next = if a == s { b } else { a };
            if self.apart(next) || !self.through(n, s, next) { return None }
            s = next;
        }
        let far = self.other(n, s);
        (!self.lights.inside.contains(&s) && !(self.seg(s).length < 14. && self.signal(far) & 1 != 0)).then_some(path)
    }
    /// The stop line and the lights for people may also be apart on a street
    /// without a junction. A small bend between them (Karađorđeva) can put the
    /// second light on the other half of the cycle.
    fn pair_crossings(&mut self, n: NodeId) {
        for s in self.links(n).to_vec() {
            if self.seg(s).a != n || self.class(s) < 2 || self.seg(s).length >= 20. || self.lights.inside.contains(&s) { continue }
            let bars = self.arm_signals(n, s);
            let Some(&bar) = bars.first() else { continue };
            // A single stop bar on a two-way street between two close junctions
            // can belong to the one at the other end.
            let (p, q) = (self.g.pos(n), self.g.pos(bar));
            let near = hypot(p.x - q.x, p.z - q.z) <= 8.;
            let crowded = |b: NodeId| self.links(b).iter().any(|&q| self.seg(q).length < 14. && self.links(self.other(b, q)).len() > 2);
            if !near && !self.one(s) && bars.iter().any(|&b| self.signal(b) != self.signal(n)) && std::iter::once(&n).chain(&bars).any(|&b| crowded(b)) { continue }
            let links = self.links(n);
            let before = if links[0] == s { links[1] } else { links[0] };
            if self.apart(before) || self.lights.inside.contains(&before) || !self.through(n, before, s) { continue }
            // Two zebras on one stretch of pavement (Pariska) have a single stop
            // on either approach.
            let paired = self.signal(n) == 3 && bars.iter().all(|&b| self.signal(b) == 3);
            let reach = if paired { 20. } else { 14. };
            let Some(path) = self.light_path(n, s, &bars, reach, reach) else { continue };
            self.lights.inside.extend(path);
            let axis = self.axis(n, before);
            for &bar in std::iter::once(&n).chain(&bars) {
                for q in self.links(bar).to_vec() { self.lights.axes.insert((bar, q), axis); }
            }
        }
    }
    /// At a split crossing a zebra, a stop bar and the far half of the divider
    /// may each carry a light. Follows the lane that joins them, never a radius
    /// that can catch another turn or a frontage road.
    fn compact_crossing(&mut self, first: SegId) {
        let n = self.seg(first).a;
        if self.class(first) == 0 || self.direction(n) < 0 { return }
        let (mut path, mut s, mut d) = (vec![], first, self.seg(first).length);
        while d <= 17. {
            if self.apart(s) { return }
            path.push(s);
            let end = self.seg(s).b;
            if self.signal(end) & 1 != 0 {
                if self.direction(end) > 0 || (self.signal(n) | self.signal(end)) & 2 == 0 { return }
                if second_phase(self.axis(n, first)) != second_phase(self.axis(end, s)) { return }
                // The same one-way street on either side marks the median. Two
                // different junctions keep their own stops.
                let side = |node: NodeId, arm: SegId| -> Vec<SegId> {
                    self.links(node).iter().copied().filter(|&q| self.seg(q).road != self.seg(arm).road && self.class(q) >= 2 && self.along(q, arm).abs() < 0.8).collect()
                };
                let (a, b) = (side(n, first), side(end, s));
                if !a.is_empty() && !b.is_empty() && !a.iter().any(|&q| self.one(q) && !self.name(q).is_empty()
                    && b.iter().any(|&r| self.one(r) && self.name(q) == self.name(r) && self.along(q, r) < -0.85)) { return }
                self.lights.inside.extend(path);
                return;
            }
            let rest: Vec<_> = self.links(end).iter().copied().filter(|&q| q != s && self.class(q) >= 2).collect();
            let [next] = rest[..] else { return };
            if self.seg(next).a != end || !self.through(end, s, next) { return }
            s = next;
            d += self.seg(s).length;
        }
    }
    fn junction(&mut self, n: NodeId) {
        let arms = self.streets(n);
        let incoming: Vec<_> = arms.iter().copied().filter(|&s| !self.one(s) || self.seg(s).b == n).collect();
        if incoming.is_empty() || arms.len() < 3 || arms.iter().any(|&s| self.g.road(s).bits & 8 != 0) { return }
        let bars: HashMap<SegId, Vec<NodeId>> = arms.iter().map(|&s| (s, self.arm_signals(n, s))).collect();
        let zebra = |s: SegId| bars[&s].iter().any(|&b| self.signal(b) == 3);
        let lit = self.signal(n) & 1 != 0;
        let controlled = lit || incoming.len() >= 3 && incoming.iter().all(|s| !bars[s].is_empty());
        let all_paired = controlled && incoming.iter().all(|s| bars[s].len() >= 2);
        let mut paths: Vec<(SegId, Vec<SegId>)> = vec![];
        for &arm in &arms {
            // The outer zebra can be 25 m from the middle of a boulevard. It needs
            // its match across the junction before the reach grows past a turn.
            let wide = lit && arms.iter().any(|&q| q != arm && self.through(n, arm, q) && zebra(q));
            let (reach, first) = if wide { (29., 27.) } else { (24., if self.one(arm) { 24. } else { 18. }) };
            if let Some(path) = self.light_path(n, arm, &bars[&arm], reach, first) { paths.push((arm, path)) }
        }
        let mut inside: Vec<SegId> = vec![];
        for (arm, path) in &paths {
            let arm = *arm;
            // A divided boulevard may have no light in the middle. It needs bars
            // on the same carriageway on both sides of this one junction.
            let paired = !self.name(arm).is_empty() && arms.iter().any(|&other| {
                if !paths.iter().any(|p| p.0 == other) || self.name(arm) != self.name(other) { return false }
                // A two-way approach can go on as a one-way exit (Kneginje Zorke).
                if self.one(arm) != self.one(other) {
                    let (exit, entry) = if self.one(arm) { (arm, other) } else { (other, arm) };
                    let sign = if self.seg(entry).b == n { 1. } else { -1. };
                    return self.seg(exit).a == n && self.seg(exit).length + self.seg(entry).length < 17.
                        && sign * self.along(entry, exit) > 0.95 && zebra(arm) && zebra(other);
                }
                if !self.through(n, arm, other) { return false }
                let either = zebra(arm) || zebra(other);
                // Bars across one T junction, or the two zebras of a junction
                // with lights on its arms only.
                self.one(arm) && either || !self.one(arm) && (zebra(arm) && zebra(other) || self.signal(n) == 0 && either
                    && self.seg(arm).length + self.seg(other).length < 24. && second_phase(self.seg(arm).angle) == second_phase(self.seg(other).angle))
            });
            let centre = self.signal(n) == 3 && path.len() == 1 && self.seg(arm).length < 16.;
            if paired || centre || (lit || all_paired) && zebra(arm) { inside.extend(path) }
        }
        self.lights.inside.extend(inside);
        if !controlled && paths.is_empty() { return }
        let angle = |s: SegId| self.seg(s).angle;
        let same = incoming.iter().all(|&s| second_phase(angle(s)) == second_phase(angle(incoming[0])));
        // The approach furthest from the edge of its half keeps its schedule. The
        // street across takes the other half of the cycle.
        let weight = |s: SegId| cos(angle(s) * 2. - 0.32).abs();
        let main = incoming.iter().copied().reduce(|a, b| if weight(a) >= weight(b) { a } else { b }).unwrap();
        let across = |s: SegId| self.along(main, s).abs() < 0.66;
        let split = controlled && same && incoming.iter().any(|&s| across(s));
        let mut axes = vec![];
        for &arm in &arms {
            // Even a slight bend can put a stop bar on the other half from its
            // junction (the south approach on Takovska).
            if !split && !self.lights.inside.contains(&arm) { continue }
            // Both halves of a street keep to one phase. A link in the median can
            // have the same name, so the lane straight through comes first.
            let named = |s: &&SegId| !self.name(arm).is_empty() && self.name(**s) == self.name(arm);
            let approach = incoming.iter().find(|s| named(s) && (**s == arm || self.through(n, **s, arm)))
                .or_else(|| incoming.iter().find(|s| self.one(arm) && self.seg(arm).a == n && named(s))).copied().unwrap_or(arm);
            let axis = if split { angle(main) + if across(approach) { FRAC_PI_2 } else { 0. } } else { angle(approach) };
            axes.push(((n, arm), axis));
            for &bar in &bars[&arm] { axes.extend(self.streets(bar).into_iter().map(|s| ((bar, s), axis))) }
        }
        self.lights.axes.extend(axes);
    }
}
/// Once the streets are mapped and before any of them is split.
pub(crate) fn coordinate(g: &Roads) -> Lights {
    let mut j = Junctions { g, lights: Lights::default() };
    let (mut crossings, mut short) = (vec![], vec![]);
    for (n, node) in g.nodes.iter().enumerate() {
        if node.signal & 1 != 0 {
            if node.links.len() == 2 && node.direction == 0 { crossings.push(n) }
            short.extend(node.links.iter().copied().filter(|&s| g.segs[s].a == n && g.segs[s].length <= 17.));
        }
        if node.links.len() >= 3 && node.direction == 0 { j.junction(n) }
    }
    for n in crossings { j.pair_crossings(n) }
    for s in short { j.compact_crossing(s) }
    j.lights
}
