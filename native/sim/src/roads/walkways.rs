use super::{Roads, SegId, Segment};
use super::brankova::is_overpass;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Span { Ada, Branko, Gazela, Pancevo, Pupin, Ostruz, Local }
pub fn family(roads: &Roads, s: SegId) -> Span {
    let road = roads.road(s);
    match &*road.name {
        "Most na Adi" => Span::Ada,
        "Brankov most" => Span::Branko,
        "Most Gazela" => Span::Gazela,
        "Pančevački most" => Span::Pancevo,
        "Pupinov most" => Span::Pupin,
        _ => match road.id {
            973137675 | 973137676 | 705363889 => Span::Branko,
            919864847 | 919864848 => Span::Pancevo,
            162252947 | 705814578 => Span::Ostruz,
            _ => Span::Local,
        },
    }
}
/// Width of the slab beside each edge of the carriageway, left and right: the
/// walkway on the right, and the reserve on the left of a one-way deck.
pub fn extents(roads: &Roads, s: SegId) -> [f64; 2] {
    let kind = family(roads, s);
    let right = match kind { Span::Branko => 3.35, Span::Ada => 3.03, Span::Pancevo => 1.89, Span::Pupin => 2.7, _ => 1.32 };
    // The two carriageways of Brankova lie .8 m apart, with a low kerb between.
    let inner = if is_overpass(roads.road(s).id) { 0.4 } else {
        match kind { Span::Local => 1.17, Span::Branko => 0.48, Span::Gazela => 1.8, Span::Pancevo => 1.32, _ => 1.65 }
    };
    [if roads.road(s).one { inner } else { right }, right]
}
/// Paving that wheels still find beside the lanes of a bridge.
pub const VERGE: f64 = 1.65;
/// The river bridges carry a walkway wider than that verge behind the parapet.
/// A car that gets onto it must stand on it, not drop into the structure.
pub(super) fn walkways(roads: &mut Roads) {
    for r in 0..roads.roads.len() {
        if roads.roads[r].tunnel { continue }
        for k in 0..roads.roads[r].segments.len() {
            let s = roads.roads[r].segments[k];
            if !roads.segs[s].elevated { continue }
            let [_, right] = extents(roads, s);
            if right > VERGE { roads.segs[s].walk = Some(right) }
        }
    }
}
/// Whether a point beyond the verge is still over the walkway on the right.
pub(super) fn on_walkway(s: &Segment, x: f64, z: f64, d: f64) -> bool {
    let Some(walk) = s.walk else { return false };
    if d > walk { return false }
    let (u, v) = (x - s.ax, z - s.az);
    let along = u * s.dx + v * s.dz;
    v * s.dx - u * s.dz > 0. && along > -0.4 && along < s.length + 0.4
}
