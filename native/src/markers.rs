//! Where to stop and which way to go, on the road itself: the box at the kerb
//! with a pin above it, and arrows along the lane. From src/taxi/marker.ts.
use crate::{city::Weight, drive::{Taxi, Town}, ink::{INK, MINT, SUN, Sheet}, sky::Eye, work::Work};
use bevy::{asset::RenderAssetUsages, camera::visibility::{NoFrustumCulling, RenderLayers}, light::{NotShadowCaster, NotShadowReceiver}, mesh::PrimitiveTopology, prelude::*};
use std::f64::consts::PI;
use zuta_sim::{navigation::Route, roads::{Roads, closest_t, lane_offset}, taxi::TaxiStop};

#[derive(Clone, Copy, PartialEq, Debug)]
enum Kind { Pickup, Keys, Via, Drop }
#[derive(Resource)]
pub struct Marks {
    pin: Entity, border: Entity, fill: Entity, arrows: Entity,
    pins: [Handle<Image>; 4],
    goal: Option<(&'static str, Kind)>,
    anchor: Vec3,
    /// Metres left when the arrows were last laid.
    laid: Option<f64>,
}
fn pin(kind: Kind) -> Image {
    let edge = [255, 243, 210];
    let s = Sheet::default().disc(edge, 96., 78., 74.).polygon(edge, &[[43., 131.], [149., 131.], [96., 188.]])
        .disc(INK, 96., 78., 69.).polygon(INK, &[[47., 129.], [145., 129.], [96., 181.]])
        .disc(if kind == Kind::Drop { MINT } else { SUN }, 96., 78., 57.);
    match kind {
        Kind::Pickup => s.disc(INK, 96., 62., 17.).plate(INK, 65., 84., 62., 24., 11.),
        Kind::Keys => s.disc(INK, 109., 63., 25.).disc(SUN, 109., 63., 13.).stroke(INK, 11., &[[94., 78.], [67., 105.], [75., 113.]]).stroke(INK, 11., &[[79., 93.], [87., 101.]]),
        Kind::Via => s.stroke(INK, 12., &[[67., 78.], [123., 78.]]).stroke(INK, 12., &[[101., 56.], [123., 78.], [101., 100.]]),
        Kind::Drop => (0..12).filter(|k| (k / 3 + k % 3) % 2 == 0).fold(s.plate(INK, 71., 48., 8., 63., 0.), |s, k| s.plate(INK, 79. + (k / 3 * 11) as f32, 48. + (k % 3 * 11) as f32, 11., 11., 0.)),
    }.print(UVec2::splat(192), 1.)
}
fn flat(points: Vec<[f32; 3]>) -> Mesh {
    let n = points.len();
    Mesh::new(PrimitiveTopology::TriangleList, RenderAssetUsages::RENDER_WORLD)
        .with_inserted_attribute(Mesh::ATTRIBUTE_POSITION, points)
        .with_inserted_attribute(Mesh::ATTRIBUTE_NORMAL, vec![[0f32, 1., 0.]; n])
}
/// Paint that shines by itself. The scene is exposed for daylight, so its strength follows the light.
fn paint(alpha: f32) -> StandardMaterial {
    StandardMaterial { base_color: Color::srgba_u8(255, 189, 20, (alpha * 255.) as u8), unlit: true, alpha_mode: AlphaMode::Blend, cull_mode: None, depth_bias: 40., fog_enabled: false, ..default() }
}
pub fn setup(mut commands: Commands, mut meshes: ResMut<Assets<Mesh>>, mut looks: ResMut<Assets<StandardMaterial>>, mut images: ResMut<Assets<Image>>) {
    let mut decal = |mesh: Mesh, look: StandardMaterial| commands.spawn((
        Mesh3d(meshes.add(mesh)), MeshMaterial3d(looks.add(look)), Transform::default(), Visibility::Hidden, NoFrustumCulling, NotShadowCaster, NotShadowReceiver, Weight("markers", 0), RenderLayers::layer(crate::rearview::AHEAD),
    )).id();
    let nothing = || flat(vec![[0.; 3]; 3]);
    let (border, fill, arrows) = (decal(nothing(), paint(0.9)), decal(nothing(), paint(0.19)), decal(nothing(), paint(0.65)));
    let pins = [Kind::Pickup, Kind::Keys, Kind::Via, Kind::Drop].map(|k| images.add(pin(k)));
    let mut board = Rectangle::new(1., 1.).mesh().build();
    board.translate_by(Vec3::Y * 0.465);
    let pin = decal(board, StandardMaterial { base_color: Color::WHITE, base_color_texture: Some(pins[0].clone()), depth_bias: 0., ..paint(1.) });
    commands.insert_resource(Marks { pin, border, fill, arrows, pins, goal: None, anchor: Vec3::ZERO, laid: None });
}
fn tile(out: &mut Vec<[f32; 3]>, p: &impl Fn(f64, f64) -> [f32; 3], x: f64, y: f64, w: f64, h: f64) {
    for (u, v) in [(0., 0.), (w, 0.), (0., h), (w, 0.), (w, h), (0., h)] { out.push(p(x + u, y + v)) }
}
fn outline(roads: &Roads, t: &TaxiStop) -> [Vec<[f32; 3]>; 2] {
    let (sn, cs) = t.heading.sin_cos();
    let at = |lift: f64| move |u: f64, v: f64| {
        let (x, z) = (t.x + u * cs + v * sn, t.z + u * sn - v * cs);
        [x as f32, (roads.land.at(x, z) + lift) as f32, z as f32]
    };
    let (mut edge, mut floor) = (vec![], vec![]);
    for j in 0..8 { tile(&mut floor, &at(0.09), -1.68, -4.8 + j as f64 * 1.2, 3.36, 1.2) }
    for x in [-1.81, 1.68] {
        for j in 0..6 { tile(&mut edge, &at(0.117), x, -4.97 + j as f64 * 1.68, 0.13, 1.39) }
        for y in [-4.97, 4.78] { tile(&mut edge, &at(0.117), if x < 0. { -1.81 } else { 0.48 }, y, 1.33, 0.19) }
    }
    [edge, floor]
}
fn turns(roads: &Roads, route: &Route, remaining: f64) -> Vec<[f32; 3]> {
    let from = route.distance - remaining;
    let (mut out, mut next) = (vec![], 10. * ((from + 6.) / 10.).ceil());
    let last = (from + 66.).min(route.distance - 8.);
    for leg in &route.legs {
        if leg.along > from + 66. || next > route.distance - 8. { break }
        if leg.along + leg.distance < next { continue }
        let (seg, road) = (&roads.segs[leg.travel.seg], roads.road(leg.travel.seg));
        let (sn, cs) = (seg.angle + if leg.travel.rev { PI } else { 0. }).sin_cos();
        // Off the kerb at corners. Where there are several lanes the first is sometimes for buses.
        let offset = lane_offset(road, leg.travel.rev, if road.lanes > 3 { 1. } else { 0. });
        while next <= (leg.along + leg.distance).min(last) {
            let f = ((next - leg.along) / leg.distance).clamp(0., 1.);
            let (x, z) = (leg.start.x + (leg.end.x - leg.start.x) * f + offset * cs, leg.start.z + (leg.end.z - leg.start.z) * f + offset * sn);
            let mut point = |u: f64, v: f64| {
                let (a, b) = (x + u * cs + v * sn, z + u * sn - v * cs);
                let y = if seg.elevated { seg.ya + (seg.yb - seg.ya) * closest_t(seg, a, b) } else { roads.land.at(a, b) };
                out.push([a as f32, (y + 0.105) as f32, b as f32]);
            };
            for side in [-0.97, 0.97] { for (u, v) in [(0., 0.86), (side, -0.06), (0., 0.22), (side, -0.06), (side, -0.7), (0., 0.22)] { point(u, v) } }
            next += 10.;
        }
    }
    out
}
pub fn update(
    time: Res<Time>, town: Res<Town>, taxi: Res<Taxi>, work: Res<Work>, mut marks: ResMut<Marks>, eye: Single<&Transform, With<Eye>>,
    mut parts: Query<(&mut Transform, &mut Visibility, &Mesh3d, &MeshMaterial3d<StandardMaterial>), Without<Eye>>,
    mut meshes: ResMut<Assets<Mesh>>, mut looks: ResMut<Assets<StandardMaterial>>,
) {
    let (t, roads, s, marks) = (&work.shift, &town.roads, &taxi.state, &mut *marks);
    let target = t.target().filter(|_| !t.locked());
    let far = target.map_or(f64::INFINITY, |p| (s.x - p.x).hypot(s.z - p.z));
    let kind = if t.pickup() { Kind::Pickup } else if t.keys() { Kind::Keys } else if t.via().is_some() { Kind::Via } else { Kind::Drop };
    let close = far < 115. && t.approach_distance() < 127.;
    let mut show = |e: Entity, on: bool| if let Ok((_, mut v, ..)) = parts.get_mut(e) { v.set_if_neq(if on { Visibility::Visible } else { Visibility::Hidden }); };
    show(marks.pin, close);
    for e in [marks.border, marks.fill] { show(e, close && kind != Kind::Via) }
    show(marks.arrows, target.is_some() && t.rides.route.is_some());
    let color = |looks: &mut Assets<StandardMaterial>, parts: &Query<(&mut Transform, &mut Visibility, &Mesh3d, &MeshMaterial3d<StandardMaterial>), Without<Eye>>, e: Entity, c: Color| {
        if let Ok((.., look)) = parts.get(e) && let Some(mut m) = looks.get_mut(&look.0) { m.base_color = c }
    };
    if let Some(p) = target.filter(|_| close) {
        if marks.goal != Some((p.id, kind)) {
            marks.goal = Some((p.id, kind));
            for (e, points) in [marks.border, marks.fill].into_iter().zip(outline(roads, p)) {
                if let Ok((_, _, mesh, _)) = parts.get(e) && let Some(mut m) = meshes.get_mut(&mesh.0) { *m = flat(points) }
            }
            let kerb = matches!(kind, Kind::Pickup | Kind::Keys);
            let off = if kerb { 2.58 } else if kind == Kind::Drop { 1.99 } else { 0. };
            let (x, z) = (p.x + p.heading.cos() * off, p.z + p.heading.sin() * off);
            marks.anchor = Vec3::new(x as f32, roads.land.at(x, z) as f32 + if kerb { 2.18 } else { 1.62 }, z as f32);
            if let Ok((.., look)) = parts.get(marks.pin) && let Some(mut m) = looks.get_mut(&look.0) { m.base_color_texture = Some(marks.pins[kind as usize].clone()) }
        }
        let beat = (time.elapsed_secs() * 3.8).sin();
        let [r, g, b] = if kind == Kind::Drop { [86, 243, 175] } else { [255, 195, 38] };
        let tone = |a: f32| Color::srgba_u8(r, g, b, (a.clamp(0., 1.) * 255.) as u8);
        color(&mut looks, &parts, marks.fill, tone(0.195 + 0.055 * beat));
        color(&mut looks, &parts, marks.border, tone(0.845 + 0.15 * beat));
        let d = far as f32;
        color(&mut looks, &parts, marks.pin, Color::srgba(1., 1., 1., ((115. - d) / 18.).clamp(0., 1.) * ((d - 1.25) * 0.61).clamp(0., 1.)));
        if let Ok((mut place, ..)) = parts.get_mut(marks.pin) {
            place.translation = marks.anchor + Vec3::Y * beat * 0.08;
            place.rotation = eye.rotation;
            place.scale = Vec3::splat((d * 0.073).clamp(0.82, 3.8));
        }
    }
    let left = t.rides.route.as_ref().map(|r| t.rides.step.as_ref().map_or(r.distance, |s| s.remaining));
    if left.is_none() || marks.laid.zip(left).is_none_or(|(a, b)| (a - b).abs() >= 3.) {
        if marks.laid != left && let Some((route, left)) = t.rides.route.as_ref().zip(left) {
            let points = turns(roads, route, left);
            if let Ok((_, _, mesh, _)) = parts.get(marks.arrows) && let Some(mut m) = meshes.get_mut(&mesh.0) { *m = flat(if points.is_empty() { vec![[0.; 3]; 3] } else { points }) }
        }
        marks.laid = left;
    }
}
