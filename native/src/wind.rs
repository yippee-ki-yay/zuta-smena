//! The wind: one for trees, their shadows, washing, awnings, flowers in boxes and
//! a few loose leaves, and it blows the way the clouds go. `wind.wesl` has how
//! things move in it and `sway.wesl` moves them. Here is the clock, which stands
//! still with the game, and how hard it blows: a breeze when dry, more in rain.
//!
//! `ZS_WIND=20` starts the clock at so many seconds, `ZS_WIND=20,1` also sets the
//! strength from 0 to 1, and `ZS_WIND=20,1,0` holds that moment. `--without wind`
//! leaves it out.
use crate::{Args, city::{Blank, CityMaterial, Trees, Weight}, drive::Yugo, marks::Mark, material::Role, sky::{Eye, Mood, Quality}};
use bevy::{
    asset::RenderAssetUsages,
    camera::{primitives::{Aabb, MeshAabb}, visibility::{NoFrustumCulling, RenderLayers}},
    light::NotShadowCaster,
    mesh::{Indices, PrimitiveTopology},
    math::Vec3A,
    prelude::*,
    render::storage::ShaderBuffer,
};
use bytemuck::{Pod, Zeroable};

/// Seconds after which the clock starts again, see `wind.wesl`.
const ROUND: f64 = 512.;
/// Where it blows to, from the southeast as the košava does. The clouds of air.wesl go there.
const WAY: Vec2 = Vec2::new(-0.928_477, -0.371_391);
/// Loose leaves, and trees near enough to lose them.
const LEAVES: usize = 36;
const CROWNS: usize = 12;

/// Mirrors `Breeze` in `sway.wesl`.
#[derive(Clone, Copy, Pod, Zeroable, Debug, PartialEq)]
#[repr(C)]
struct Breeze {
    now: [f32; 4],
    before: [f32; 4],
    way: [f32; 4],
    taxi: [f32; 4],
    eye: [f32; 4],
    crowns: [[f32; 4]; 2 * CROWNS],
}

#[derive(Resource)]
pub struct Wind {
    /// Share of `ROUND` that has gone by.
    clock: f64,
    /// 0 a breeze, 1 the wind of a downpour. Below zero until the first frame.
    strength: f32,
    /// From `ZS_WIND`: strength and pace.
    fixed: (Option<f32>, f64),
    sent: Breeze,
    buffer: Handle<ShaderBuffer>,
    /// Numbers of the trees in `sent`.
    near: [Option<usize>; CROWNS],
    at: Vec3,
}
impl Default for Wind {
    fn default() -> Self {
        let asked: Vec<f64> = std::env::var("ZS_WIND").map(|v| v.split(',').filter_map(|v| v.parse().ok()).collect()).unwrap_or_default();
        Self {
            clock: (asked.first().copied().unwrap_or(0.) / ROUND).rem_euclid(1.),
            strength: -1.,
            fixed: (asked.get(1).map(|v| *v as f32), asked.get(2).copied().unwrap_or(1.)),
            sent: Breeze::zeroed(),
            buffer: default(),
            near: default(),
            at: Vec3::INFINITY,
        }
    }
}
impl Wind {
    /// Made once, for every material of the city.
    pub fn buffer(&self, buffers: &mut Assets<ShaderBuffer>) -> Handle<ShaderBuffer> {
        let _ = buffers.insert(&self.buffer, ShaderBuffer::from(vec![self.sent]));
        self.buffer.clone()
    }
}

pub fn plugin(app: &mut App) {
    app.init_resource::<Wind>()
        .add_systems(PreStartup, |mut wind: ResMut<Wind>, buffers: Res<Assets<ShaderBuffer>>| wind.buffer = buffers.reserve_handle())
        .add_systems(Startup, shed.after(crate::city::load))
        .add_systems(Update, blow.after(crate::fleet::ShowFleet).after(crate::drive::seat));
}

/// What always blows and what the gusts add, for a strength from 0 to 1.
fn force(strength: f32) -> [f32; 2] {
    [0.1 + 0.26 * strength, 0.38 + 0.44 * strength]
}

/// `wave` and `wind` of `wind.wesl`, for the test that compares them.
#[cfg(test)]
fn wave(x: f32) -> f32 {
    let f = (x.rem_euclid(1.) * 2. - 1.).abs();
    f * f * (6. - 4. * f) - 1.
}
#[cfg(test)]
pub fn wind(at: Vec2, t: f32, force: [f32; 2]) -> Vec2 {
    let (along, over) = (at.dot(WAY), at.dot(WAY.perp()));
    let bent = along + 9. * wave(over / 67. + t * 11.);
    let slow = wave(bent / 170. - t * 15.);
    let middle = wave(bent / 61. + over / 140. - t * 42.);
    let quick = wave(bent / 23. - over / 51. - t * 111.);
    let s = (0.4 + 0.36 * slow + 0.27 * middle + 0.13 * quick).clamp(0., 1.);
    let veer = 0.3 * wave(along / 90. + over / 40. - t * 19.);
    (WAY + WAY.perp() * veer) * (force[0] + force[1] * s * s * (3. - 2. * s))
}

#[allow(clippy::too_many_arguments)]
fn blow(
    time: Res<Time>, mood: Res<Mood>, args: Res<Args>, quality: Res<Quality>, trees: Option<Res<Trees>>,
    eye: Single<&Transform, With<Eye>>, taxi: Query<&Transform, (With<Yugo>, Without<Eye>)>,
    mut wind: ResMut<Wind>, mut buffers: ResMut<Assets<ShaderBuffer>>,
) {
    let w = &mut *wind;
    let still = args.without.split(',').any(|v| v == "wind");
    let goal = w.fixed.0.unwrap_or(mood.rain.clamp(0., 1.));
    let first = w.strength < 0.;
    // The weather turns in a moment, the wind gets up after it.
    w.strength = if first { goal } else { w.strength + (goal - w.strength) * (1. - (-time.delta_secs() / 5.).exp()) };
    // It hurries a little when it blows hard.
    w.clock = (w.clock + time.delta_secs_f64() * w.fixed.1 * (1. + 0.3 * w.strength as f64) / ROUND).fract();
    let [mean, gusts] = if still { [0.; 2] } else { force(w.strength) };
    let now = [w.clock as f32, mean, gusts, (*quality != Quality::Light && !still) as u8 as f32];
    let mut next = w.sent;
    next.before = if first { now } else { w.sent.now };
    next.now = now;
    next.eye = eye.translation.extend(0.).to_array();
    next.way = [WAY.x, WAY.y, if still { 0. } else { 0.4 + 0.6 * w.strength }, 0.];
    if let Ok(taxi) = taxi.single() {
        next.taxi = (taxi.translation + Vec3::Y * 0.8).extend(0.).to_array();
    }
    if let Some(trees) = trees && eye.translation.distance(w.at) > 4. {
        w.at = eye.translation;
        choose(&trees, w.at, &mut w.near);
        for (k, tree) in w.near.iter().enumerate() {
            let tree = tree.map(|n| &trees.0[n]);
            next.crowns[2 * k] = tree.map_or([0.; 4], |t| t.at.extend(t.height).to_array());
            next.crowns[2 * k + 1] = [tree.map_or(0., |t| t.width), 0., 0., 0.];
        }
    }
    if next != w.sent {
        w.sent = next;
        if let Some(mut buffer) = buffers.get_mut(&w.buffer) {
            buffer.clear();
            buffer.extend_from_slice(&[next]);
        }
    }
}

/// The nearest trees with leaves to lose. One keeps its place while it is near, or
/// its leaves would jump to another.
fn choose(trees: &Trees, at: Vec3, near: &mut [Option<usize>; CROWNS]) {
    let far = |n: usize| trees.0[n].at.distance(at);
    for place in near.iter_mut() {
        place.take_if(|n| far(*n) > 52.);
    }
    let mut close: Vec<usize> = (0..trees.0.len())
        // No needles, hedges or bushes.
        .filter(|n| !(5..=8).contains(&trees.0[*n].species) && trees.0[*n].height > 3. && far(*n) < 44. && !near.contains(&Some(*n)))
        .collect();
    close.sort_by(|a, b| far(*b).total_cmp(&far(*a)));
    for place in near.iter_mut().filter(|p| p.is_none()) {
        *place = close.pop();
    }
}

/// The loose leaves: two halves each, folded at the rib. `sway.wesl` has them fall.
fn shed(mut commands: Commands, args: Res<Args>, plain: Res<Blank>, mut city: ResMut<Assets<CityMaterial>>, mut meshes: ResMut<Assets<Mesh>>) {
    if args.without.split(',').any(|v| v == "wind") {
        return;
    }
    const TINTS: [[f32; 3]; 5] = [[0.16, 0.2, 0.04], [0.3, 0.23, 0.05], [0.1, 0.16, 0.03], [0.24, 0.13, 0.04], [0.2, 0.22, 0.06]];
    let (mut p, mut n, mut k, mut c) = (vec![], vec![], vec![], vec![]);
    for i in 0..LEAVES {
        let long = 0.034 + 0.016 * (i as f32 * 0.618).fract();
        for side in [1., -1.] {
            let half = [Vec3::new(-long, 0., 0.), Vec3::new(-0.2 * long, 0.35 * long, side * 0.62 * long), Vec3::new(long, 0.1 * long, 0.)];
            let face = (half[1] - half[0]).cross(half[2] - half[0]).normalize();
            for corner in half {
                p.push(corner.to_array());
                n.push((face * -side).to_array());
                k.push([i as f32, 0.]);
                let [r, g, b] = TINTS[i % TINTS.len()];
                c.push([r, g, b, 1.]);
            }
        }
    }
    let corners = p.len() as u32;
    let mesh = Mesh::new(PrimitiveTopology::TriangleList, RenderAssetUsages::RENDER_WORLD)
        .with_inserted_attribute(Mesh::ATTRIBUTE_UV_0, vec![[0f32; 2]; p.len()])
        .with_inserted_attribute(Mesh::ATTRIBUTE_POSITION, p)
        .with_inserted_attribute(Mesh::ATTRIBUTE_NORMAL, n)
        .with_inserted_attribute(Mesh::ATTRIBUTE_UV_1, k)
        .with_inserted_attribute(Mesh::ATTRIBUTE_COLOR, c)
        .with_inserted_indices(Indices::U32((0..corners).collect()));
    commands.spawn((
        Mesh3d(meshes.add(mesh)),
        MeshMaterial3d(city.add(CityMaterial { role: Role::Leaf, ..plain.0.clone() })),
        Transform::default(),
        Weight("leaf", LEAVES * 2),
        (NoFrustumCulling, NotShadowCaster),
        // Too small for the mirrors.
        RenderLayers::layer(crate::rearview::AHEAD),
    ));
}

/// The box of a mesh with room for how far the wind may take it, in its own units.
pub fn room(mesh: &Mesh, more: Vec3) -> Aabb {
    let mut all = mesh.get_aabb().unwrap_or_default();
    all.half_extents += Vec3A::from(more);
    all
}

/// What `hung` in `wind.wesl` needs to know of cloth, kept where walls have the
/// place of an edge: metres below the line, and the way it faces as a share of a
/// turn. Finds awnings and washing in a baked tile by their pictures: awnings repeat
/// theirs, washing has the line at 1 and the hem at 0.
pub fn hang(raw: &[u8], index: &[u32], marks: &mut [Mark]) {
    let f = |v: usize, o: usize| f32::from_le_bytes(raw[v * 28 + o..v * 28 + o + 4].try_into().unwrap());
    let point = |v: usize| Vec3::new(f(v, 0), f(v, 4), f(v, 8));
    let uv = |v: usize| Vec2::new(f(v, 20), f(v, 24));
    let way = |v: usize| Vec2::new(raw[v * 28 + 12] as i8 as f32, raw[v * 28 + 14] as i8 as f32);
    // Corner, height of the line, and the drop.
    let (mut cloth, mut sleeves): (Vec<(usize, f32, f32)>, Vec<usize>) = (vec![], vec![]);
    for t in index.chunks_exact(3) {
        let t = [0, 1, 2].map(|k| t[k] as usize);
        let kind = raw[t[0] * 28 + 15];
        if kind != 67 && kind != 68 { continue }
        let high = t.iter().map(|v| point(*v).y).fold(f32::MIN, f32::max);
        if kind == 68 || t.iter().any(|v| uv(*v).x > 1.5) {
            for v in t {
                let y = uv(v).y;
                let drop = if y < 0.01 { high - point(v).y } else if (y - 0.55).abs() < 0.01 { 10.06 } else { 0. };
                marks[v].at = [drop, turned(way(v))];
            }
            continue;
        }
        let whole = |x: f32| x.abs() < 1e-3 || (x - 1.).abs() < 1e-3;
        if t.iter().all(|v| whole(uv(*v).x) && whole(uv(*v).y)) {
            sleeves.extend(t);
            continue;
        }
        // Two corners above each other give the length of the whole piece.
        let pair = [(0, 1), (1, 2), (2, 0)].into_iter().map(|(a, b)| (t[a], t[b])).filter(|(a, b)| (uv(*a).x - uv(*b).x).abs() < 1e-4);
        let Some(long) = pair.map(|(a, b)| (point(a).y - point(b).y) / (uv(a).y - uv(b).y)).find(|v| v.is_finite()) else { continue };
        cloth.extend(t.map(|v| (v, point(v).y + (1. - uv(v).y) * long, (1. - uv(v).y) * long)));
    }
    let sewn: Vec<_> = sleeves.iter().filter_map(|v| {
        let near = cloth.iter().min_by(|a, b| point(a.0).distance_squared(point(*v)).total_cmp(&point(b.0).distance_squared(point(*v))))?;
        Some((*v, near.1, near.1 - point(*v).y))
    }).collect();
    cloth.extend(sewn);
    for &(v, line, drop) in &cloth {
        // Folds face all ways, a whole piece of washing one.
        let out = cloth.iter().filter(|o| point(o.0).xz().distance(point(v).xz()) < 0.9 && (o.1 - line).abs() < 0.3).map(|o| way(o.0)).sum();
        marks[v].at = [pegged(drop), turned(out)];
    }
}
/// What is pegged to the line stays there, pegs and all.
pub fn pegged(drop: f32) -> f32 {
    (drop - 0.07).clamp(0., 2.)
}
fn turned(out: Vec2) -> f32 {
    if out.length_squared() > 0. { (out.x.atan2(out.y) / std::f32::consts::TAU).rem_euclid(1.) } else { 0. }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Runs `line` of WGSL for every input after `wind.wesl`, on whatever graphics
    /// there are. `a` and `b` are the first two of the input, `given[id.x]` is all of it,
    /// and `o` takes the output. Without graphics there is None and the test has checked
    /// nothing, which is a failure where `ZS_GRAPHICS` is set.
    fn run<const N: usize>(line: &str, input: &[[Vec4; N]]) -> Option<Vec<[Vec4; 2]>> {
        use bevy::tasks::block_on;
        use wgpu::*;
        let code = format!(
            "{}\n@group(0) @binding(0) var<storage, read> given: array<array<vec4<f32>, {N}>>;\n\
            @group(0) @binding(1) var<storage, read_write> found: array<array<vec4<f32>, 2>>;\n\
            const WAY: vec2<f32> = vec2({:?}, {:?});\n\
            @compute @workgroup_size(64) fn main(@builtin(global_invocation_id) id: vec3<u32>) {{\n\
            if id.x >= arrayLength(&given) {{ return; }}\n\
            let a = given[id.x][0]; let b = given[id.x][1]; var o = array(vec4(0.0), vec4(0.0));\n{line}\nfound[id.x] = o; }}",
            include_str!("../assets/shaders/wind.wesl"), WAY.x, WAY.y
        );
        let instance = Instance::new(InstanceDescriptor::new_without_display_handle_from_env());
        let Ok(adapter) = block_on(instance.request_adapter(&RequestAdapterOptions::default())) else {
            assert!(std::env::var_os("ZS_GRAPHICS").is_none(), "no graphics to test the wind on");
            eprintln!("no graphics here, nothing tested");
            return None;
        };
        let (device, queue) = block_on(adapter.request_device(&DeviceDescriptor::default())).unwrap();
        let size = (input.len() * 32) as u64;
        let buffer = |size, usage| device.create_buffer(&BufferDescriptor { label: None, size, usage, mapped_at_creation: false });
        let given = buffer(size_of_val(input) as u64, BufferUsages::STORAGE | BufferUsages::COPY_DST);
        let found = buffer(size, BufferUsages::STORAGE | BufferUsages::COPY_SRC);
        let back = buffer(size, BufferUsages::MAP_READ | BufferUsages::COPY_DST);
        queue.write_buffer(&given, 0, bytemuck::cast_slice(input));
        let module = device.create_shader_module(ShaderModuleDescriptor { label: None, source: ShaderSource::Wgsl(code.into()) });
        let pipeline = device.create_compute_pipeline(&ComputePipelineDescriptor {
            label: None, layout: None, module: &module, entry_point: None, compilation_options: Default::default(), cache: None,
        });
        let group = device.create_bind_group(&BindGroupDescriptor {
            label: None,
            layout: &pipeline.get_bind_group_layout(0),
            entries: &[BindGroupEntry { binding: 0, resource: given.as_entire_binding() }, BindGroupEntry { binding: 1, resource: found.as_entire_binding() }],
        });
        let mut orders = device.create_command_encoder(&Default::default());
        {
            let mut pass = orders.begin_compute_pass(&Default::default());
            pass.set_pipeline(&pipeline);
            pass.set_bind_group(0, &group, &[]);
            pass.dispatch_workgroups((input.len() as u32).div_ceil(64), 1, 1);
        }
        orders.copy_buffer_to_buffer(&found, 0, &back, 0, size);
        queue.submit([orders.finish()]);
        back.map_async(MapMode::Read, .., |r| r.unwrap());
        device.poll(PollType::wait_indefinitely()).unwrap();
        let all = back.get_mapped_range(..).unwrap();
        Some(all.chunks_exact(32).map(|b| bytemuck::pod_read_unaligned(b)).collect())
    }

    /// Numbers from 0 to 1 that look like chance.
    fn luck(n: usize, k: usize) -> f32 {
        ((n as f64 * 0.618_033_988_7 + 0.17) * [1., 1.7, 2.9, 4.3, 7.1, 11.3, 13.7, 17.9][k]).fract() as f32
    }

    #[test]
    fn the_shader_and_this_file_have_the_same_wind() {
        let input: Vec<_> = (0..4000).map(|n| {
            let [mean, gusts] = force(luck(n, 3));
            [vec4(luck(n, 0) * 8000. - 4000., luck(n, 1) * 8000. - 4000., luck(n, 2), 0.), vec4(mean, gusts, 0., 0.)]
        }).collect();
        let Some(found) = run("o[0] = vec4(wind(a.xy, WAY, a.z, b.xy), 0.0, 0.0);", &input) else { return };
        for (i, o) in input.iter().zip(&found) {
            let own = wind(i[0].xy(), i[0].z, [i[1].x, i[1].y]);
            assert!(own.distance(o[0].xy()) < 2e-3, "{i:?}: {own} here, {} there", o[0].xy());
        }
    }

    #[test]
    fn gusts_travel_with_the_wind_rest_between_and_never_jump() {
        let step = |s: f32| (s as f64 / ROUND) as f32;
        let strong = |at: Vec2, t: f32| wind(at, t, force(0.)).dot(WAY);
        // The end of the clock is its beginning.
        for n in 0..500 {
            let at = vec2(luck(n, 0), luck(n, 1)) * 900.;
            assert!(wind(at, 0., force(1.)).distance(wind(at, 1., force(1.))) < 1e-3);
            let t = luck(n, 2);
            assert!(wind(at, t, force(1.)).distance(wind(at, t + step(1. / 60.), force(1.))) < 0.02);
            assert!(wind(at, t, force(1.)).distance(wind(at + Vec2::splat(0.1), t, force(1.))) < 0.03);
        }
        // What blows here now blew further up the wind a little earlier.
        let (mut same, mut all) = (0., 0.);
        for n in 0..3000 {
            let (at, t) = (vec2(luck(n, 0), luck(n, 1)) * 2000., luck(n, 2));
            let now = strong(at, t);
            same += (now - strong(at + WAY * 15., t + step(3.))).abs();
            all += (now - strong(at - WAY * 15., t + step(3.))).abs();
        }
        assert!(same * 2. < all, "{same} {all}");
        let days: Vec<f32> = (0..5000).map(|n| strong(vec2(790., 205.), n as f32 / 5000.)).collect();
        let share = |f: &dyn Fn(f32) -> bool| days.iter().filter(|v| f(**v)).count() as f32 / days.len() as f32;
        assert!(share(&|v| v < 0.16) > 0.2 && share(&|v| v > 0.36) > 0.1, "calm {} gusty {}", share(&|v| v < 0.16), share(&|v| v > 0.36));
        assert!(days.iter().all(|v| (0.09..0.5).contains(v)));
    }

    /// `a` is the point and the height of the tree, `b` the clock, strength, nature and the foot.
    const TREE: &str = "let plant = Plant(a.w, a.w * select(0.6, 0.33, b.z == 3.0), vec2(b.w, -b.w * 0.37), u32(b.z));\n\
        let f = vec2(0.1 + 0.26 * b.y, 0.38 + 0.44 * b.y);\n";

    #[test]
    fn stems_and_boughs_stand_keep_their_length_and_never_jump() {
        let mut input = vec![];
        for n in 0..3000 {
            let tall = 4. + 16. * luck(n, 3);
            let (s, c) = (luck(n, 4) * 6.283).sin_cos();
            // On the stem or out on a limb.
            let nature = n / 2 % 4;
            // Slender ones are a third as wide as tall, see the baked trees.
            let wide = tall * if nature == 3 { 0.33 } else { 0.6 };
            let r = wide * 0.55 * luck(n, 5) * (n % 3 != 0) as u8 as f32;
            let p = vec3(c * r, tall * luck(n, 6), s * r);
            input.push([p.extend(tall), vec4(luck(n, 2) * 0.999, (n % 2) as f32, nature as f32, 300. + 3000. * luck(n, 1))]);
        }
        let Some(found) = run(&format!("{TREE}\
            o[0] = vec4(sway(a.xyz, vec3(0.0), 0.0, 0.0, plant, WAY, b.x, f, 1.0).by, 0.0);\n\
            let next = sway(a.xyz + vec3(0.01, 0.05, 0.0), vec3(0.0), 0.0, 0.0, plant, WAY, b.x, f, 1.0).by;\n\
            let later = sway(a.xyz, vec3(0.0), 0.0, 0.0, plant, WAY, b.x + 1.3 / 60.0 / 512.0, f, 1.0).by;\n\
            o[1] = vec4(length(next - o[0].xyz + vec3(0.01, 0.05, 0.0)) / length(vec3(0.01, 0.05, 0.0)), distance(later, o[0].xyz), 0.0, 0.0);"), &input) else { return };
        let (mut most, mut stretched) = ([0f32; 4], 0);
        for (i, o) in input.iter().zip(&found) {
            let (p, tall, by) = (i[0].xyz(), i[0].w, o[0].xyz());
            assert!(by.is_finite() && o[1].is_finite());
            let kind = i[1].z as usize;
            if kind == 0 { let k = (i[1].y as usize) + 2 * (p.x == 0.) as usize; most[k] = most[k].max(by.length() / tall) }
            // The foot stays, and the stem near it all but stays.
            if p.y < 0.02 * tall { assert!(by.length() < 0.004 * tall, "{i:?} {by}") }
            // A bough gives a little where it bends, at the edge of a crown in the worst gusts.
            let stretch = (o[1].x - 1.).abs();
            assert!(stretch < 0.05, "stretched to {} at {i:?}", o[1].x);
            stretched += (stretch > 0.02) as usize;
            // Less than 3 cm a frame, two metres a second.
            assert!(o[1].y < 0.03, "{} in a frame at {i:?}", o[1].y);
        }
        assert!(stretched * 20 < found.len(), "{stretched} stretched by more than a fiftieth");
        println!("bark moves by at most, of the height of the tree: boughs {:.4} dry {:.4} in rain, stem {:.4} {:.4}", most[0], most[1], most[2], most[3]);
        // A breeze, and clearly more in rain. The stem gives less than the boughs.
        assert!(most[1] > 1.5 * most[0] && most[3] > 1.5 * most[2] && most[0] > 0.004 && most[1] < 0.06);
    }

    /// The trees as the game draws them, each spray by the corner that moves furthest.
    #[test]
    fn leaves_sway_like_boughs_in_wind_near_and_far() {
        // Species of the city, their height in the middle and of the tallest hundredth,
        // and width as the model is drawn next to height.
        const SIZES: [(usize, f32, f32, f32); 12] = [
            (0, 10.5, 18.6, 0.96), (1, 11.6, 18., 0.6), (3, 9.5, 14.6, 1.01), (5, 13.2, 19., 0.94), (6, 11.8, 16.8, 0.92), (8, 1.5, 2., 1.67),
            (9, 11.6, 18.9, 1.), (10, 9.3, 17.7, 0.91), (11, 7.1, 8., 0.93), (12, 9.5, 14., 0.94), (13, 11.6, 19.3, 0.99), (14, 6.3, 12.9, 0.99),
        ];
        const WINDOWS: usize = 6;
        let (mut input, mut whose) = (vec![], vec![]);
        for (species, lod, raw, index) in crate::city::all_trees() {
            let Some(size) = SIZES.iter().find(|s| s.0 == species).filter(|_| lod < 2) else { continue };
            let twigs = crate::grove::twigs(&raw, &index, species);
            let leaves: Vec<usize> = (0..twigs.len()).filter(|k| twigs[*k][3] != 0).collect();
            for n in 0..40 {
                let spray = leaves[(luck(n, 0) * 0.9999 * (leaves.len() / 4) as f32) as usize * 4];
                let arm = |k: usize| Vec3::from([0, 1, 2].map(|i| twigs[k][i] as f32 / 32767.)) * 0.7;
                let k = (spray..spray + 4).max_by(|a, b| arm(*a).length().total_cmp(&arm(*b).length())).unwrap();
                let at = Vec3::from([0, 4, 8].map(|o| f32::from_le_bytes(raw[k * 28 + o..][..4].try_into().unwrap())));
                for (big, tall) in [size.1, size.2].into_iter().enumerate() {
                    let wide = tall * size.3;
                    let grown = vec3(wide, tall, wide);
                    for rain in [0., 1.] {
                        // Close by, and at the 60 m where the plainer model takes over.
                        for leafy in if lod == 0 { [1., 0.5].as_slice() } else { &[0.5] } {
                            for window in 0..WINDOWS {
                                let code = twigs[k][3] as f32 / 32767.;
                                input.push([(at * grown).extend(tall), (arm(k) * grown).extend(code),
                                    vec4(wide, crate::grove::nature(species) as f32, 300. + 90. * n as f32, 170. * n as f32),
                                    vec4((window as f32 + luck(n, 1)) / WINDOWS as f32 * 0.99, rain, *leafy, 0.)]);
                                whose.push((species, lod, big, rain as usize, *leafy));
                            }
                        }
                    }
                }
            }
        }
        // Four seconds at 60 pictures a second.
        let Some(found) = run("let c = given[id.x][2]; let d = given[id.x][3];\n\
            let plant = Plant(a.w, c.x, c.zw, u32(c.y)); let f = vec2(0.1 + 0.26 * d.y, 0.38 + 0.44 * d.y);\n\
            let leaves = spray(b.w); let reach = leaves.y * max(a.w, c.x);\n\
            var low = vec3(1e9); var high = vec3(-1e9); var far = vec2(0.0); var last = vec3(0.0); var quick = 0.0; var path = 0.0;\n\
            for (var i = 0; i < 241; i++) {\n\
                let by = sway(a.xyz, b.xyz, leaves.x, reach, plant, WAY, d.x + f32(i) * (1.0 + 0.3 * d.y) / 60.0 / 512.0, f, d.z).by;\n\
                low = min(low, by); high = max(high, by); far = max(far, vec2(length(by.xz), abs(by.y)));\n\
                if i > 0 { quick = max(quick, distance(by, last)); path += distance(by, last); } last = by;\n\
            }\n\
            o[0] = vec4(distance(low, high), quick * 60.0, far); o[1] = vec4(path / 4.0, length(b.xyz), 0.0, 0.0);", &input) else { return };
        let room = crate::city::TREE_ROOM;
        for (i, o) in input.iter().zip(&found) {
            assert!(o[0].is_finite() && o[0].z < room.x * i[2].x && o[0].w < room.y * i[0].w, "out of its box: {i:?} {o:?}");
        }
        // The middle one and the 99th of a hundred.
        let of = |want: (usize, usize, usize, usize, f32), get: &dyn Fn(&[Vec4; 2]) -> f32| {
            let mut all: Vec<f32> = whose.iter().zip(&found).filter(|(w, _)| **w == want).map(|(_, o)| get(o)).collect();
            all.sort_by(f32::total_cmp);
            [all[all.len() / 2], all[all.len() * 99 / 100]]
        };
        println!("species, model, leaves, size, rain | arm m | way in 4 s cm, middle and worst | speed m/s, mean and peak | turns a second | from its place cm, worst");
        for (species, ..) in SIZES {
            for big in [0, 1] {
                for rain in [0, 1] {
                    let sum = |lod, leafy| {
                        let w = (species, lod, big, rain, leafy);
                        let (way, peak, mean, arm) = (of(w, &|o| o[0].x), of(w, &|o| o[0].y), of(w, &|o| o[1].x), of(w, &|o| o[1].y));
                        let pace = of(w, &|o| o[1].x / (2. * o[0].x));
                        let off = of(w, &|o| o[0].z);
                        println!("{species:2} {lod} {leafy:.1} {big} {rain} | {:.2} | {:3.0} {:3.0} | {:.2} {:.2} | {:.2} | {:3.0} {:3.0}",
                            arm[0], way[0] * 100., way[1] * 100., mean[0], peak[1], pace[0], off[0] * 100., off[1] * 100.);
                        (way, peak)
                    };
                    let (way, peak) = sum(0, 1.);
                    let (near, _) = sum(0, 0.5);
                    let (far, _) = sum(1, 0.5);
                    if big == 0 {
                        let most = if rain == 1 { 0.42 } else { 0.2 };
                        assert!(way[0] < most && peak[1] < [0.8, 2.][rain], "{species}: {way:?} {peak:?}");
                        // Nothing starts to flap where the plainer model takes over. The four
                        // centimetres are for bushes, whose small sprays hardly move.
                        assert!(far[0] < near[0] * 1.25 + 0.04 && far[1] < near[1] * 1.25 + 0.04, "{species}: {far:?} beyond 60 m, {near:?} before");
                    }
                }
            }
        }
    }

    #[test]
    fn leaves_stay_in_one_piece_and_on_their_twig() {
        let input: Vec<_> = (0..3000).map(|n| {
            let tall = 5. + 12. * luck(n, 3);
            let p = vec3(0.3 * luck(n, 4), 0.5 + 0.4 * luck(n, 5), 0.3 * luck(n, 6)) * tall;
            [p.extend(tall), vec4(luck(n, 2), (n % 2) as f32, [0., 1., 2., 3.][n / 2 % 4], 300. + 3000. * luck(n, 1))]
        }).collect();
        // Two corners of one spray and the twig itself: the distances among them stay.
        let Some(found) = run(&format!("{TREE}\
            let own = fract(a.x * 7.7) * 2.0 - 1.0; let far = a.w * 0.15;\n\
            let u = vec3(far, far * 0.3, 0.0); let v = vec3(-far * 0.5, far * 0.8, far * 0.4);\n\
            let m = sway(a.xyz, vec3(0.0), own, far, plant, WAY, b.x, f, 1.0).by;\n\
            let p = sway(a.xyz + u, u, own, far, plant, WAY, b.x, f, 1.0).by + u;\n\
            let q = sway(a.xyz + v, v, own, far, plant, WAY, b.x, f, 1.0).by + v;\n\
            o[0] = vec4(distance(p, m) / length(u), distance(q, m) / length(v), distance(p, q) / distance(u, v), acos(clamp(dot(p - m, u) / length(p - m) / length(u), -1.0, 1.0)));"), &input) else { return };
        let mut turned = [0f32; 2];
        for (i, o) in input.iter().zip(&found) {
            let o = o[0];
            assert!((o.xyz() - 1.).abs().max_element() < 0.02, "{i:?} {o}");
            turned[i[1].y as usize] = turned[i[1].y as usize].max(o.w);
        }
        println!("leaves turn by up to {:.2} dry and {:.2} in rain", turned[0], turned[1]);
        assert!(turned[0] > 0.05 && turned[1] > 1.4 * turned[0] && turned[1] < 0.6);
    }

    #[test]
    fn washing_swings_from_its_line_and_loose_leaves_come_down() {
        let input: Vec<_> = (0..3000).map(|n| {
            let a = luck(n, 0) * 6.283;
            [vec4(a.sin(), a.cos(), luck(n, 1) * 1.1, luck(n, 2)), vec4((n % 2) as f32, luck(n, 3) * 2000., luck(n, 4) * 2000., 0.)]
        }).collect();
        let Some(found) = run("let f = vec2(0.1 + 0.26 * b.x, 0.38 + 0.44 * b.x);\n\
            o[0] = hung(a.z, a.xy, b.yz, WAY, a.w, f); o[1] = vec4(hung(0.0, a.xy, b.yz, WAY, a.w, f).xyz, length(hung(-0.15, a.xy, b.yz, WAY, a.w, f).xyz));", &input) else { return };
        for (i, o) in input.iter().zip(&found) {
            let (drop, by) = (i[0].z, o[0].xyz());
            assert!(o[1].xyz().length() < 1e-6 && o[1].w < 0.07, "{o:?}");
            assert!(((by - Vec3::Y * drop).length() / drop.max(1e-3) - 1.).abs() < 0.02 || drop < 0.01, "{i:?} {o:?}");
            // Never into the house by more than a hand.
            assert!(by.x * i[0].x + by.z * i[0].y > -0.16);
        }
        // Lines at every angle to the wind, four seconds at a time: in rain the cloth on
        // a house that faces the wind has to move too, and not hang still at its limit.
        let lines: Vec<_> = (0..3000).map(|n| {
            let a = luck(n, 0) * 6.283;
            [vec4(a.sin(), a.cos(), 0.6, luck(n, 2) * 0.99), vec4((n % 2) as f32, luck(n, 3) * 2000., luck(n, 4) * 2000., 0.)]
        }).collect();
        let Some(swings) = run("let f = vec2(0.1 + 0.26 * b.x, 0.38 + 0.44 * b.x); var low = 9.0; var high = -9.0; var still = 0.0; var last = 9.0;\n\
            for (var i = 0; i < 241; i++) { let s = hung(a.z, a.xy, b.yz, WAY, a.w + f32(i) * (1.0 + 0.3 * b.x) / 60.0 / 512.0, f).w;\n\
            low = min(low, s); high = max(high, s); still += f32(abs(s - last) < 1e-5); last = s; }\n\
            o[0] = vec4(low, high, still / 240.0, dot(a.xy, WAY));", &lines) else { return };
        let swing = |rain: f32, toward: bool| {
            let mut all: Vec<f32> = lines.iter().zip(&swings).filter(|(i, o)| i[1].x == rain && if toward { o[0].w < -0.5 } else { o[0].w > 0.5 }).map(|(_, o)| (o[0].y - o[0].x).to_degrees()).collect();
            all.sort_by(f32::total_cmp);
            all[all.len() / 2]
        };
        println!("washing swings in 4 s by: facing the wind {:.1} dry {:.1} in rain, in the lee {:.1} {:.1}", swing(0., true), swing(1., true), swing(0., false), swing(1., false));
        println!("between {:.2} and {:.2}", swings.iter().map(|o| o[0].x).fold(9., f32::min), swings.iter().map(|o| o[0].y).fold(-9., f32::max));
        assert!(swing(1., true) > 1.7 * swing(0., true) && swing(1., true) > 0.6 * swing(1., false));
        assert!(swings.iter().all(|o| o[0].z < 0.1), "cloth stands still");
        let falls: Vec<_> = (0..3600).map(|n| [vec4((n / 100) as f32, (n / 100 % 8) as f32, (n % 100) as f32 / 100., 0.), Vec4::ZERO]).collect();
        let Some(found) = run("let l = adrift(a.x, a.y, a.z, 10.0, 6.0, WAY, vec2(0.2, 0.5)); o[0] = vec4(l.at, l.size);", &falls) else { return };
        for (i, pair) in found.windows(2).enumerate().filter(|(i, _)| i % 100 < 99) {
            let (a, b) = (pair[0][0], pair[1][0]);
            assert!(a.is_finite() && a.y < 8.6 && b.y <= a.y + 1e-4 && (a.w == 0. || a.y > 0.), "{i}: {a} {b}");
            assert!(a.xyz().distance(b.xyz()) < 0.6);
        }
        assert!(found.chunks(100).all(|f| f[0][0].w < 0.01 && f[99][0].w < 0.01 && f[50][0].w > 0.99));
    }

    #[test]
    fn baked_washing_and_awnings_find_their_line() {
        let corner = |p: [f32; 3], uv: [f32; 2], kind: u8| {
            let mut b: Vec<u8> = p.iter().flat_map(|v| v.to_le_bytes()).collect();
            b.extend([0, 0, 127, kind, 0, 0, 0, 255]);
            b.extend(uv.iter().flat_map(|v| v.to_le_bytes()));
            b
        };
        // A shirt 0.6 m long on a line 3 m up, the fringe of an awning, and a wall.
        let shirt = [([0.1, 2.4, 1.], [0.2, 0.]), ([0.1, 3., 1.], [0.2, 1.]), ([0.2, 3., 1.], [0.3, 1.]), ([0.2, 2.4, 1.], [0.3, 0.])];
        let sleeve = [([0.1, 2.7, 1.], [0., 0.]), ([0.1, 2.99, 1.], [0., 1.]), ([0., 2.9, 1.], [1., 1.]), ([0., 2.7, 1.], [1., 0.])];
        let fringe = [([0., 2., 1.], [0., 0.]), ([0., 2.1, 1.], [0., 0.18]), ([4., 2.1, 1.], [5., 0.18]), ([4., 2., 1.], [5., 0.])];
        let mut raw: Vec<u8> = [shirt, sleeve, fringe].iter().flatten().flat_map(|(p, uv)| corner(*p, *uv, 67)).collect();
        raw.extend(fringe.iter().flat_map(|(p, uv)| corner(*p, *uv, 0)));
        let index: Vec<u32> = (0..4).flat_map(|k| [0, 1, 2, 0, 2, 3].map(|i| k * 4 + i)).collect();
        let mut marks = vec![crate::marks::NONE; 16];
        hang(&raw, &index, &mut marks);
        let drops: Vec<f32> = marks.iter().map(|m| m.at[0]).collect();
        let want = [0.53, 0., 0., 0.53, 0.23, 0., 0.03, 0.23, 0.1, 0., 0., 0.1, 0.5, 0.5, 0.5, 0.5];
        assert!(drops.iter().zip(want).all(|(a, b)| (a - b).abs() < 1e-3), "{drops:?}");
        assert!(marks[..12].iter().all(|m| m.at[1] < 1e-3), "all face along z");
    }

    #[test]
    fn leaves_keep_to_their_tree_while_it_is_near() {
        let tree = |x: f32, species| crate::city::Tree { at: Vec3::X * x, height: 9., width: 6., species, turn: 0., hue: Vec3::ONE, lean: 0., to: 0. };
        let trees = Trees((0..40).map(|n| tree(n as f32 * 6., if n % 4 == 0 { 7 } else { 9 })).collect());
        let mut near = [None; CROWNS];
        choose(&trees, Vec3::ZERO, &mut near);
        let first = near;
        assert_eq!(near.iter().flatten().count(), 6);
        assert!(near.iter().flatten().all(|n| n % 4 != 0));
        choose(&trees, Vec3::X * 30., &mut near);
        for (a, b) in first.iter().zip(near) { assert!(a.is_none() || *a == b) }
        choose(&trees, Vec3::X * 500., &mut near);
        assert!(near.iter().all(Option::is_none));
    }
}
