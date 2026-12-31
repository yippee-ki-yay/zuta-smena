use super::math::{atan2, clamp, hypot, sign, unit, vec3, Quat, Vec3};
use super::powertrain::{DT, FRONT_WEIGHT, GRAVITY, HALF_BASE, MASS};
use super::types::{Chassis, Impact};
use crate::{Collider as Obstacle, Movable, Nearby, Shape};
use rapier3d::na::{Isometry3, Point3, Quaternion, Translation3, UnitQuaternion, Vector3};
use rapier3d::prelude::*;
use std::collections::HashMap;

const PLAYER_GROUP: InteractionGroups = InteractionGroups::new(Group::GROUP_1, Group::GROUP_2);
const CITY_GROUP: InteractionGroups = InteractionGroups::new(Group::GROUP_2, Group::GROUP_1);
const IMPACT_INTERVAL: f64 = 0.16;
const PANEL_HALF: f64 = 7.0;

/// Axle origin at road level, mass concentrated slightly towards the front axle.
pub const COM: Vec3 = vec3(0.0, 0.48, HALF_BASE * (1.0 - 2.0 * FRONT_WEIGHT));

// Rapier works in 32-bit floats, the game in 64.
fn to(v: Vec3) -> Vector3<f32> { Vector3::new(v.x as f32, v.y as f32, v.z as f32) }
fn from(v: &Vector3<f32>) -> Vec3 { vec3(v.x as f64, v.y as f64, v.z as f64) }
fn turn(q: Quat) -> UnitQuaternion<f32> {
    UnitQuaternion::from_quaternion(Quaternion::new(q.w as f32, q.x as f32, q.y as f32, q.z as f32))
}
/// A new collider takes its rotation as it comes, without the normalisation
/// that a later change of rotation goes through. The last bit of a wall's
/// direction shows in the impulses of a crash.
fn turn_as_is(q: Quat) -> UnitQuaternion<f32> {
    UnitQuaternion::new_unchecked(Quaternion::new(q.w as f32, q.x as f32, q.y as f32, q.z as f32))
}

#[derive(Clone, Copy, Debug, PartialEq)]
struct Wall { id: u64, y: f64, height: f64, x1: f64, z1: f64, x2: f64, z2: f64, thickness: Option<f64> }

impl Wall {
    fn of(c: &Obstacle) -> Option<Wall> {
        match c.shape {
            Shape::Wall { x1, z1, x2, z2, thickness } => Some(Wall { id: c.id, y: c.y, height: c.height, x1, z1, x2, z2, thickness }),
            _ => None,
        }
    }
}

#[derive(Clone, Debug)]
struct Barrier { wall: Wall, sections: Vec<Wall> }

/// A row of individual round cuboids can catch the car on an internal
/// end cap, and the solver can give two impulses to one bumper strike.
/// Weld only touching, collinear pieces of the same cross-section. Test
/// perpendicular distance at both ends, so gradual curves stay curved.
/// Folds b into a, or leaves a alone and returns false.
fn join_barrier(run: &mut Barrier, other: &Barrier) -> bool {
    let (a, b) = (run.wall, other.wall);
    if a.y != b.y || a.height != b.height || a.thickness.unwrap_or(0.12) != b.thickness.unwrap_or(0.12) { return false }
    let (dx, dz) = (a.x2 - a.x1, a.z2 - a.z1);
    let length2 = dx * dx + dz * dz;
    if length2 < 0.0001 { return false }
    let (x1, z1, x2, z2) = (b.x1 - a.x1, b.z1 - a.z1, b.x2 - a.x1, b.z2 - a.z1);
    // The dot and cross products are scaled by the wall's length.
    let tolerance = f64::sqrt(length2) * 0.0001; // 0.1 mm in map space
    if (x1 * dz - z1 * dx).abs() > tolerance || (x2 * dz - z2 * dx).abs() > tolerance { return false }
    let (u, v) = (x1 * dx + z1 * dz, x2 * dx + z2 * dz);
    if f64::max(u, v) < -tolerance || f64::min(u, v) > length2 + tolerance { return false }
    if run.sections.is_empty() { run.sections.push(a) }
    if other.sections.is_empty() { run.sections.push(b) } else { run.sections.extend_from_slice(&other.sections) }
    if f64::min(u, v) < 0.0 {
        run.wall.x1 = if u < v { b.x1 } else { b.x2 };
        run.wall.z1 = if u < v { b.z1 } else { b.z2 };
    }
    if f64::max(u, v) > length2 {
        run.wall.x2 = if u > v { b.x1 } else { b.x2 };
        run.wall.z2 = if u > v { b.z1 } else { b.z2 };
    }
    true
}

fn barriers(walls: &[Wall]) -> Vec<Barrier> {
    let mut runs: Vec<Barrier> = Vec::new();
    for wall in walls {
        let mut next = Barrier { wall: *wall, sections: Vec::new() };
        for i in (0..runs.len()).rev() {
            if join_barrier(&mut runs[i], &next) { next = runs.remove(i) }
        }
        runs.push(next);
    }
    runs
}

/// What a proxy in the solver was built from.
#[derive(Clone, Debug)]
enum Source { Wall(Barrier), Loose(Obstacle) }

impl Source {
    fn id(&self) -> u64 { match self { Source::Wall(w) => w.wall.id, Source::Loose(c) => c.id } }
    fn movable(&self) -> Option<&Movable> {
        match self {
            Source::Loose(Obstacle { shape: Shape::Pole { at, .. } | Shape::Box { at, .. }, .. }) => Some(at),
            _ => None,
        }
    }
    /// A merged shape still reports the original section under the impact.
    fn contact_id(&self, point: Vec3) -> u64 {
        let Source::Wall(run) = self else { return self.id() };
        let mut id = run.wall.id;
        let mut nearest = f64::INFINITY;
        for s in &run.sections {
            let (dx, dz) = (s.x2 - s.x1, s.z2 - s.z1);
            let (x, z) = (point.x - s.x1, point.z - s.z1);
            let length2 = dx * dx + dz * dz;
            let t = unit((x * dx + z * dz) / if length2 == 0.0 { 1.0 } else { length2 });
            let (ex, ez) = (x - t * dx, z - t * dz);
            let d = ex * ex + ez * ez;
            if d < nearest { nearest = d; id = s.id }
        }
        id
    }
    fn same_shape(&self, other: &Source) -> bool {
        match (self, other) {
            (Source::Wall(a), Source::Wall(b)) => {
                let (a, b) = (&a.wall, &b.wall);
                a.height == b.height && a.y == b.y && a.thickness == b.thickness
                    && a.x1 == b.x1 && a.x2 == b.x2 && a.z1 == b.z1 && a.z2 == b.z2
            }
            (Source::Loose(a), Source::Loose(b)) => {
                let (p, q) = (self.movable().unwrap(), other.movable().unwrap());
                let fixed = !heavy(p);
                if a.height != b.height || p.mass != q.mass || (fixed && (p.x != q.x || a.y != b.y || p.z != q.z)) { return false }
                match (&a.shape, &b.shape) {
                    (Shape::Pole { radius: r, .. }, Shape::Pole { radius: s, .. }) => r == s,
                    (Shape::Box { width: w, length: l, heading: h, .. }, Shape::Box { width: v, length: k, heading: g, .. }) =>
                        w == v && l == k && (!fixed || h == g),
                    _ => false,
                }
            }
            _ => false,
        }
    }
}

fn heavy(m: &Movable) -> bool { m.mass.is_some_and(|kg| kg != 0.0) }

#[derive(Clone, Copy, Debug)]
struct Panel { x: f64, y: f64, z: f64, dx: f64, dz: f64, length: f64, centre: f64 }

#[derive(Debug)]
struct Proxy {
    source: Source,
    shape: ColliderHandle,
    body: Option<RigidBodyHandle>,
    panel: Option<Panel>,
    seen: u64,
    /// Index of the report among the impacts of this step.
    reported: Option<usize>,
    vx: f64,
    vz: f64,
    spin: f64,
}

pub const YUGO_CHASSIS: Chassis = Chassis {
    half_base: HALF_BASE, half_track: 0.66, front: -1.763, back: 1.727, half: 0.77, belt: 0.8, roof: 1.39,
    roof_front: -0.27, roof_back: 1.08,
};

/// The parts of a RAPIER.World that the game uses.
struct World {
    gravity: Vector3<f32>,
    parameters: IntegrationParameters,
    islands: IslandManager,
    broad: BroadPhaseBvh,
    narrow: NarrowPhase,
    bodies: RigidBodySet,
    colliders: ColliderSet,
    joints: ImpulseJointSet,
    multibody: MultibodyJointSet,
    ccd: CCDSolver,
    pipeline: PhysicsPipeline,
}

impl World {
    fn step(&mut self) {
        self.pipeline.step(&self.gravity, &self.parameters, &mut self.islands, &mut self.broad, &mut self.narrow,
            &mut self.bodies, &mut self.colliders, &mut self.joints, &mut self.multibody, &mut self.ccd, &(), &());
    }
    fn insert(&mut self, collider: ColliderBuilder, body: Option<RigidBodyHandle>) -> ColliderHandle {
        match body {
            Some(body) => self.colliders.insert_with_parent(collider, body, &mut self.bodies),
            None => self.colliders.insert(collider),
        }
    }
    fn remove_collider(&mut self, shape: ColliderHandle) {
        self.colliders.remove(shape, &mut self.islands, &mut self.bodies, true);
    }
}

fn create_hull(com: Vec3, c: &Chassis) -> ColliderBuilder {
    // Rounded lower body and a narrower greenhouse, all in local model space.
    let mut vertices: Vec<Point3<f32>> = Vec::with_capacity(16);
    let mut push = |x: f64, y: f64, z: f64| vertices.push(Point3::new(x as f32, y as f32, z as f32));
    for s in [-1.0, 1.0] {
        for z in [c.front + 0.06, c.back - 0.06] {
            push(s * (c.half - 0.073), 0.22, z);
            push(s * (c.half - 0.07), 0.67, z);
        }
        push(s * (c.half - 0.06), c.belt, c.roof_front - 0.57);
        push(s * (c.half - 0.06), c.belt, f64::min(c.back - 0.167, c.roof_back + 0.48));
        push(s * (c.half - 0.185), c.roof - 0.06, c.roof_front);
        push(s * (c.half - 0.185), c.roof - 0.06, c.roof_back);
    }
    // Every car handles with the weight of the first one, spread over its own length and width.
    let (l, w) = (c.half_base / HALF_BASE, c.half_track / 0.66);
    let (long, wide) = (l * l, w * w);
    ColliderBuilder::round_convex_hull(&vertices, 0.06).expect("a car has a volume")
        .mass_properties(MassProperties::with_principal_inertia_frame(
            Point3::from(to(com)), MASS as f32, to(vec3(710.0 * long, 815.0 * long, 205.0 * wide)), turn(Quat::IDENTITY)))
        .friction(0.36).restitution(0.13).collision_groups(PLAYER_GROUP)
}

/// Rapier owns the chassis and a small, moving window of colliders. The AI
/// supplies initial car poses and velocities. During contact they become
/// finite-mass bodies free to translate and yaw, so an impact exchanges momentum.
pub struct Contacts {
    world: World,
    body: RigidBodyHandle,
    pub origin: Vec3,
    pub centre: Vec3,
    payload: f64,
    hull: ColliderHandle,
    com: Vec3,
    floor: ColliderHandle,
    /// In order of insertion, which fixes the order of removals and of moving panels.
    proxies: Vec<Proxy>,
    ids: HashMap<u64, usize>,
    walls: Vec<Wall>,
    runs: Vec<Barrier>,
    /// Use map IDs so rebuilding a shape while scraping it cannot deal
    /// another blow. Clear on a new drive, but retain across origin shifts.
    last_hit: HashMap<u64, Hit>,
    around: Vec<Obstacle>,
    speed: f64,
    frame: u64,
    clock: f64,
}

#[derive(Clone, Copy, Debug)]
struct Hit { time: f64, end: f64 }

impl Default for Contacts { fn default() -> Self { Contacts::new() } }

impl Contacts {
    pub fn new() -> Contacts {
        let parameters = IntegrationParameters {
            dt: DT as f32, max_ccd_substeps: 3, num_solver_iterations: 6, ..Default::default()
        };
        let mut world = World {
            gravity: Vector3::new(0.0, -GRAVITY as f32, 0.0), parameters, islands: IslandManager::new(),
            broad: BroadPhaseBvh::new(), narrow: NarrowPhase::new(), bodies: RigidBodySet::new(),
            colliders: ColliderSet::new(), joints: ImpulseJointSet::new(), multibody: MultibodyJointSet::new(),
            ccd: CCDSolver::new(), pipeline: PhysicsPipeline::new(),
        };
        let body = world.bodies.insert(RigidBodyBuilder::dynamic().can_sleep(false).ccd_enabled(true).angular_damping(0.14));
        let hull = world.insert(create_hull(COM, &YUGO_CHASSIS), Some(body));
        // Usually clear of the sprung body. Supports the sump, sills or roof
        // when the car bottoms out, rolls on its side or overturns.
        let floor = world.insert(ColliderBuilder::cuboid(3.0, 0.12, 3.0).friction(0.71).collision_groups(CITY_GROUP), None);
        Contacts {
            world, body, origin: Vec3::ZERO, centre: COM, payload: 0.0, hull, com: COM, floor,
            proxies: Vec::new(), ids: HashMap::new(), walls: Vec::new(), runs: Vec::new(),
            last_hit: HashMap::new(), around: Vec::new(), speed: 0.0, frame: 0, clock: 0.0,
        }
    }

    fn rigid(&self) -> &RigidBody { &self.world.bodies[self.body] }
    fn rigid_mut(&mut self) -> &mut RigidBody { &mut self.world.bodies[self.body] }

    pub fn translation(&self) -> Vec3 { from(self.rigid().translation()) }
    pub fn rotation(&self) -> Quat {
        let q = self.rigid().rotation();
        Quat { x: q.i as f64, y: q.j as f64, z: q.k as f64, w: q.w as f64 }
    }
    pub fn linvel(&self) -> Vec3 { from(self.rigid().linvel()) }
    pub fn angvel(&self) -> Vec3 { from(self.rigid().angvel()) }
    pub fn set_translation(&mut self, p: Vec3) { self.rigid_mut().set_translation(to(p), true) }
    pub fn set_linvel(&mut self, v: Vec3) { self.rigid_mut().set_linvel(to(v), true) }
    pub fn set_rotation(&mut self, q: Quat) { self.rigid_mut().set_rotation(turn(q), true) }
    pub fn set_angvel(&mut self, w: Vec3) { self.rigid_mut().set_angvel(to(w), true) }
    pub fn reset_forces(&mut self) {
        let body = self.rigid_mut();
        body.reset_forces(true);
        body.reset_torques(true);
    }
    pub fn add_force(&mut self, force: Vec3) { self.rigid_mut().add_force(to(force), true) }
    pub fn add_force_at_point(&mut self, force: Vec3, point: Vec3) {
        self.rigid_mut().add_force_at_point(to(force), Point3::from(to(point)), true)
    }

    /// Put another body on the car. Follow with a reset: it may be bigger than the gap it stands in.
    pub fn fit(&mut self, chassis: &Chassis) {
        self.world.remove_collider(self.hull);
        self.com = vec3(0.0, COM.y, chassis.half_base * (1.0 - 2.0 * FRONT_WEIGHT));
        self.hull = self.world.insert(create_hull(self.com, chassis), Some(self.body));
        let kg = self.payload;
        self.payload = -1.0;
        self.set_passenger(kg, 0.0);
    }

    pub fn mass(&self) -> f64 { MASS + self.payload }

    /// Only change the mass while the rider is transferring weight to or
    /// from the seat. Rapier combines the two inertia tensors about the new
    /// centre so applying a force to one wheel also changes the body roll.
    pub fn set_passenger(&mut self, kg: f64, offset: f64) {
        if self.payload == kg { return }
        self.payload = kg;
        // The base suspension is trimmed level with a driver. Treat the seated
        // pair as laterally balanced, retaining the seat spacing in yaw and
        // roll inertia. During entry the sill temporarily carries the weight.
        let seat = vec3(offset, 0.715, 0.052);
        let spacing = 0.347 * 0.347;
        let inertia = vec3(0.074 * kg, (0.04 + spacing) * kg, (0.066 + spacing) * kg);
        let World { bodies, colliders, .. } = &mut self.world;
        let body = &mut bodies[self.body];
        body.set_additional_mass_properties(MassProperties::with_principal_inertia_frame(
            Point3::from(to(seat)), kg as f32, to(inertia), turn(Quat::IDENTITY)), true);
        body.recompute_mass_properties_from_colliders(colliders);
        self.centre = if kg > 0.0 { from(&body.mass_properties().local_mprops.local_com.coords) } else { self.com };
    }

    pub fn reset(&mut self, x: f64, y: f64, z: f64, orientation: Quat, speed: f64) {
        self.clear();
        self.last_hit.clear();
        self.walls.clear();
        self.runs.clear();
        self.origin = vec3(x, y, z);
        let body = self.rigid_mut();
        body.set_translation(to(Vec3::ZERO), true);
        body.set_rotation(turn(orientation), true);
        body.set_linvel(to(vec3(0.0, 0.0, -speed).rotate(orientation)), true);
        body.set_angvel(to(Vec3::ZERO), true);
        body.reset_forces(true);
        body.reset_torques(true);
        let World { bodies, colliders, .. } = &mut self.world;
        bodies.propagate_modified_body_positions_to_colliders(colliders);
    }

    pub fn support(&mut self, position: Vec3, height: f64, normal: Vec3) {
        let orientation = Quat::from_unit_vectors(Vec3::UP, normal);
        let point = vec3(position.x, height, position.z).add_scaled(normal, -0.125);
        let floor = &mut self.world.colliders[self.floor];
        floor.set_rotation(turn(orientation));
        floor.set_translation(to(point));
    }

    pub fn sync(&mut self, nearby: &dyn Nearby, dt: f64) {
        let local = self.translation();
        // Rapier uses 32-bit floats. Keep centimetre-scale motion smooth even on
        // streets many kilometres from the original start point.
        if f64::max(f64::max(local.x.abs(), local.y.abs()), local.z.abs()) > 96.0 {
            self.clear();
            self.origin = self.origin.add(local);
            self.set_translation(Vec3::ZERO);
        }
        let (p, v) = (self.translation(), self.linvel());
        self.speed = hypot(v.x, v.z);
        self.frame += 1;
        let clock = self.clock;
        self.last_hit.retain(|_, hit| clock - hit.time <= IMPACT_INTERVAL);
        let (mut n, mut changed) = (0, false);
        let mut around = std::mem::take(&mut self.around);
        around.clear();
        nearby.nearby(self.origin.x + p.x, self.origin.z + p.z, 7.0 + dt * 80.0, &mut around);
        for c in around.drain(..) {
            if c.height <= 0.0 || !c.y.is_finite() { continue }
            if let Some(wall) = Wall::of(&c) {
                if self.walls.get(n) != Some(&wall) { changed = true }
                if n < self.walls.len() { self.walls[n] = wall } else { self.walls.push(wall) }
                n += 1;
                continue;
            }
            let (y, height) = (c.y, c.height);
            let source = Source::Loose(c);
            let at = source.movable().unwrap().clone();
            let heading = match &source { Source::Loose(Obstacle { shape: Shape::Box { heading, .. }, .. }) => -heading, _ => 0.0 };
            let i = self.activate(source);
            let origin = self.origin;
            let proxy = &mut self.proxies[i];
            if let Some(body) = proxy.body {
                proxy.vx = at.vx;
                proxy.vz = at.vz;
                proxy.spin = at.spin;
                let body = &mut self.world.bodies[body];
                body.set_translation(to(vec3(at.x - origin.x, y + height * 0.5 - origin.y, at.z - origin.z)), true);
                body.set_rotation(turn(Quat::from_axis_angle(Vec3::UP, heading)), true);
                body.set_linvel(to(vec3(at.vx, 0.0, at.vz)), true);
                body.set_angvel(to(vec3(0.0, -at.spin, 0.0)), true);
            }
        }
        self.around = around;
        // The city grid reuses immutable wall records. Only rebuild the runs
        // when the moving window actually crosses a cell boundary.
        if changed || self.walls.len() != n {
            self.walls.truncate(n);
            self.runs = barriers(&self.walls);
        }
        let runs = std::mem::take(&mut self.runs);
        for run in &runs { self.activate(Source::Wall(run.clone())); }
        self.runs = runs;
        for proxy in &self.proxies {
            if proxy.seen != self.frame { Self::release(&mut self.world, proxy) }
        }
        let frame = self.frame;
        self.proxies.retain(|proxy| proxy.seen == frame);
        self.index();
    }

    fn index(&mut self) {
        self.ids.clear();
        self.ids.extend(self.proxies.iter().enumerate().map(|(i, p)| (p.source.id(), i)));
    }

    fn activate(&mut self, c: Source) -> usize {
        let movable = self.movable(&c);
        let mut at = self.ids.get(&c.id()).copied();
        // Streaming changes the ends of runs. Bins tip over and become
        // shorter and wider while retaining their object IDs. A signpost is
        // only free to move once the car is fast enough to break it.
        if let Some(i) = at {
            let proxy = &self.proxies[i];
            if !proxy.source.same_shape(&c) || proxy.body.is_some() != movable {
                Self::release(&mut self.world, proxy);
                self.proxies.remove(i);
                self.index();
                at = None;
            }
        }
        let i = at.unwrap_or_else(|| self.insert(&c));
        let frame = self.frame;
        let proxy = &mut self.proxies[i];
        if matches!(c, Source::Wall(_)) { proxy.source = c }
        proxy.seen = frame;
        proxy.reported = None;
        i
    }

    fn movable(&self, c: &Source) -> bool {
        c.movable().is_some_and(|m| m.mass.is_some_and(|kg| kg > 0.0) && self.speed >= m.snap.unwrap_or(0.0))
    }

    fn insert(&mut self, c: &Source) -> usize {
        let origin = self.origin;
        let mut panel = None;
        let mut heading = 0.0;
        let (x, z, y, h);
        let mut desc;
        match c {
            Source::Wall(Barrier { wall: c, .. }) => {
                y = c.y;
                h = c.height * 0.5;
                x = (c.x1 + c.x2) * 0.5;
                z = (c.z1 + c.z2) * 0.5;
                let (dx, dz) = (c.x2 - c.x1, c.z2 - c.z1);
                heading = atan2(dz, dx);
                let half = f64::max(0.02, c.thickness.unwrap_or(0.12) * 0.5);
                let r = f64::min(half * 0.8, h * 0.5);
                let length = hypot(dx, dz);
                if length > 2.0 * PANEL_HALF {
                    panel = Some(Panel { x: c.x1 - origin.x, y: c.y + h - origin.y, z: c.z1 - origin.z,
                        dx: dx / length, dz: dz / length, length, centre: length * 0.5 });
                }
                desc = ColliderBuilder::round_cuboid((f64::min(PANEL_HALF, length * 0.5) + 0.001) as f32,
                    (h - r) as f32, (half - r) as f32, r as f32);
            }
            Source::Loose(c) => {
                y = c.y;
                h = c.height * 0.5;
                match &c.shape {
                    Shape::Pole { at, radius, .. } => {
                        x = at.x;
                        z = at.z;
                        desc = ColliderBuilder::cylinder(h as f32, f64::max(0.01, *radius) as f32);
                    }
                    Shape::Box { at, width, length, heading: turned } => {
                        x = at.x;
                        z = at.z;
                        heading = *turned;
                        let (w, l) = (f64::max(0.01, width * 0.5), f64::max(0.01, length * 0.5));
                        let r = f64::min(f64::min(f64::min(0.11, w * 0.4), l * 0.4), h * 0.4);
                        desc = ColliderBuilder::round_cuboid((w - r) as f32, (h - r) as f32, (l - r) as f32, r as f32);
                    }
                    Shape::Wall { .. } => unreachable!("walls come as barriers"),
                }
            }
        }
        let mut body = None;
        if self.movable(c) {
            body = Some(self.world.bodies.insert(RigidBodyBuilder::dynamic().can_sleep(false).gravity_scale(0.0)
                .enabled_translations(true, false, true).enabled_rotations(false, true, false)));
            desc = desc.mass(c.movable().unwrap().mass.unwrap() as f32);
        } else {
            desc = desc.position(Isometry3::from_parts(
                Translation3::from(to(vec3(x - origin.x, y + h - origin.y, z - origin.z))),
                turn_as_is(Quat::from_axis_angle(Vec3::UP, -heading))));
        }
        let (friction, bounce) = match c {
            Source::Wall(_) => (0.25, None),
            Source::Loose(_) => (0.46, c.movable().unwrap().bounce),
        };
        let shape = self.world.insert(desc.collision_groups(CITY_GROUP).friction(friction)
            .restitution(bounce.unwrap_or(if body.is_some() { 0.38 } else { 0.06 }) as f32), body);
        self.ids.insert(c.id(), self.proxies.len());
        self.proxies.push(Proxy { source: c.clone(), shape, body, panel, seen: self.frame, reported: None, vx: 0.0, vz: 0.0, spin: 0.0 });
        self.proxies.len() - 1
    }

    pub fn advance(&mut self, position: Vec3, rotation: Quat, velocity: Vec3, omega: Vec3, impacts: &mut Vec<Impact>) {
        self.clock += DT;
        // Very elongated cuboids can yield spurious solver points tens of
        // metres from the bumper. Keep a single continuous face around the
        // car, clamping to the original ends. Refresh only after 4 m travel,
        // with at least 3 m still to either artificial edge before each step.
        for proxy in &mut self.proxies {
            let Some(p) = &mut proxy.panel else { continue };
            let u = (position.x - p.x) * p.dx + (position.z - p.z) * p.dz;
            let centre = clamp(u, PANEL_HALF, p.length - PANEL_HALF);
            if (u - p.centre).abs() <= PANEL_HALF - 3.0 || centre == p.centre { continue }
            p.centre = centre;
            self.world.colliders[proxy.shape].set_translation(to(vec3(p.x + centre * p.dx, p.y, p.z + centre * p.dz)));
        }
        self.world.step();
        let mass = self.mass();
        let World { narrow, bodies, .. } = &mut self.world;
        for pair in narrow.contact_pairs_with(self.hull) {
            // The hull may be either half of the pair.
            let flipped = pair.collider1 != self.hull;
            let other = if flipped { pair.collider1 } else { pair.collider2 };
            let Some(proxy) = self.proxies.iter_mut().find(|p| p.shape == other) else { continue };
            let mut impulse = 0.0;
            let mut point = Vec3::ZERO;
            let mut normal = Vec3::ZERO;
            for m in &pair.manifolds {
                let solver = &m.data.solver_contacts;
                if solver.is_empty() { continue }
                let mut weight = 0.0;
                for contact in &m.points {
                    let j = contact.data.impulse as f64;
                    if j <= 0.0 { continue }
                    // Rapier keeps warm-start impulses on separating points even
                    // after they leave the solver. Their old impulse isn't a new hit.
                    if solver.len() < m.points.len() && solver.iter().all(|s| s.dist != contact.dist) { continue }
                    let local = if flipped { contact.local_p2 } else { contact.local_p1 };
                    point = point.add_scaled(from(&local.coords), j);
                    weight += j;
                }
                normal = normal.add_scaled(from(&m.data.normal), if flipped { -weight } else { weight });
                impulse += weight;
            }
            if impulse < 0.05 { continue }
            let (before_x, before_z, before_spin) = (proxy.vx, proxy.vz, proxy.spin);
            if let Some(body) = proxy.body {
                let body = &bodies[body];
                proxy.vx = body.linvel().x as f64;
                proxy.vz = body.linvel().z as f64;
                proxy.spin = -(body.angvel().y as f64);
            }
            let local = point.scale(1.0 / impulse);
            let mut arm = local.sub(self.centre).rotate(rotation).cross(omega).negate().add(velocity);
            let point = local.rotate(rotation).add(position).add(self.origin);
            let normal = normal.normalize();
            // Normal impulse includes the effective mass at an off-centre contact.
            // A glancing scrape, a knocked-down cone and a head-on hit therefore
            // produce very different damage even at the same speedometer reading.
            arm.x -= before_x;
            arm.z -= before_z;
            if let Some(body) = proxy.body && before_spin != 0.0 {
                let centre = from(bodies[body].translation());
                arm.x += before_spin * (point.z - self.origin.z - centre.z);
                arm.z -= before_spin * (point.x - self.origin.x - centre.x);
            }
            let speed = f64::max(0.0, arm.dot(normal));
            let id = proxy.source.contact_id(point);
            // A glancing wall strike can rotate the rear bumper into the
            // same barrier within the normal cooldown. Count the second end
            // once, without retriggering for the intervening side scrape.
            let previous = self.last_hit.get(&id);
            let end = if matches!(proxy.source, Source::Wall(_)) && local.z.abs() > 1.2 { sign(local.z) } else { 0.0 };
            let elapsed = previous.map_or(f64::INFINITY, |p| self.clock - p.time);
            let opposite = elapsed <= IMPACT_INTERVAL && elapsed > 0.04 && speed > 1.4
                && previous.is_some_and(|p| p.end == -end) && end != 0.0;
            let fresh = speed > 0.42 && (elapsed > IMPACT_INTERVAL || opposite);
            let energy = if fresh { unit((f64::sqrt(impulse * speed / mass) - 0.32) / 21.0) } else { 0.0 };
            // A second strike can occur within one long render frame. Only
            // fold ongoing pushes on movable objects into their velocity report.
            if energy <= 0.0 {
                if proxy.body.is_none() { continue }
                if let Some(i) = proxy.reported {
                    let hit = &mut impacts[i];
                    hit.impulse += impulse;
                    hit.vx = proxy.vx;
                    hit.vz = proxy.vz;
                    hit.spin = proxy.spin;
                    continue;
                }
            } else {
                // Give a solid hit a short horizontal kick away from the obstacle.
                // Keep scrapes, sustained pushes and damage on the solver response.
                // Moving objects already exchange momentum via restitution.
                if proxy.body.is_none() && speed > 4.0 {
                    let kick = f64::min(2.4 * mass, impulse * 0.14 * unit((speed - 4.0) / 6.0));
                    bodies[self.body].apply_impulse(to(vec3(normal.x, 0.0, normal.z).scale(-kick)), true);
                }
                let hit = Hit { time: self.clock, end: if opposite { 0.0 } else { end } };
                self.last_hit.insert(id, hit);
                if let Source::Wall(run) = &proxy.source {
                    for section in &run.sections { self.last_hit.insert(section.id, hit); }
                }
            }
            proxy.reported = Some(impacts.len());
            impacts.push(Impact {
                id: Some(id), x: point.x, y: point.y, z: point.z, local_x: local.x, local_z: local.z,
                speed, energy, impulse, vx: proxy.vx, vz: proxy.vz, spin: proxy.spin, wheel: false,
            });
        }
    }

    fn release(world: &mut World, proxy: &Proxy) {
        match proxy.body {
            Some(body) => {
                world.bodies.remove(body, &mut world.islands, &mut world.colliders, &mut world.joints, &mut world.multibody, true);
            }
            None => world.remove_collider(proxy.shape),
        }
    }

    fn clear(&mut self) {
        for proxy in &self.proxies { Self::release(&mut self.world, proxy) }
        self.proxies.clear();
        self.ids.clear();
    }
}
