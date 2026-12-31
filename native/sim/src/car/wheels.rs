use super::contacts::Contacts;
use super::drift::Drift;
use super::math::{atan2, clamp, cos, sign, sin, unit, vec3, Quat, Vec3};
use super::pose::DisplayPose;
use super::powertrain::{Powertrain, DT, FRONT_WEIGHT, GRAVITY, HALF_BASE, HALF_TRACK, MASS, RADIUS};
use super::righting::Righting;
use super::steering::{lock_for, steering_lock, Steering};
use super::types::{Chassis, DriveInput, Impact, Jolt, Setup, VehicleState};
use super::tyre::{Patch, Tyre};
use crate::{Ground, Pothole, Surface};

const ROAD_GRIP: f64 = 0.92;
fn grip_of(s: Surface) -> f64 {
    match s { Surface::Road => ROAD_GRIP, Surface::Paving => 0.82, Surface::Grass => 0.54, Surface::Water => 0.31 }
}
fn rolling_of(s: Surface) -> f64 {
    match s { Surface::Road => 0.014, Surface::Paving => 0.026, Surface::Grass => 0.087, Surface::Water => 0.26 }
}
const TRAVEL: f64 = 0.106;
const WEIGHT: f64 = MASS * GRAVITY;
/// Below this size, or slower than 25 km/h, a pothole only shakes the car.
pub const CRATER: f64 = 0.6;
const CRATER_SPEED: f64 = 7.0;

#[derive(Clone, Debug)]
struct Wheel {
    tyre: Tyre,
    condition: f64,
    contact: Vec3,
    forward: Vec3,
    right: Vec3,
    x: f64,
    z: f64,
    front: bool,
    load: f64,
    travel: f64,
    normal_force: f64,
    grip: f64,
    rolling: f64,
    speed: f64,
    lateral: f64,
    surface: Surface,
    pothole: Option<Pothole>,
    dip: f64,
    /// The hole this tyre is in and has already been jolted by.
    struck: Option<Pothole>,
}

impl Wheel {
    fn new(index: usize) -> Wheel {
        let front = index < 2;
        Wheel {
            tyre: Tyre::default(), condition: 1.0, contact: Vec3::ZERO, forward: Vec3::ZERO, right: Vec3::ZERO,
            x: if index % 2 == 0 { -HALF_TRACK } else { HALF_TRACK },
            z: if front { -HALF_BASE } else { HALF_BASE },
            front, load: WEIGHT * if front { FRONT_WEIGHT } else { 1.0 - FRONT_WEIGHT } * 0.5,
            travel: 0.0, normal_force: 0.0, grip: 0.0, rolling: 0.0, speed: 0.0, lateral: 0.0,
            surface: Surface::Road, pothole: None, dip: 0.0, struck: None,
        }
    }
}

/// Four independent sprung contact patches, all forces applied at road height.
#[derive(Clone, Debug)]
pub struct RunningGear {
    pub power: Powertrain,
    pub display: DisplayPose,
    pub righting: Righting,
    steering: Steering,
    drift: Drift,
    wheels: [Wheel; 4],
    forward: Vec3,
    right: Vec3,
    up: Vec3,
    normal: Vec3,
    centre: Vec3,
    position: Vec3,
    rotation: Quat,
    velocity: Vec3,
    omega: Vec3,
    setup: Setup,
    air_time: f64,
    height: f64,
    surface: Surface,
}

impl Default for RunningGear {
    fn default() -> Self {
        RunningGear {
            power: Powertrain::default(), display: DisplayPose::default(), righting: Righting::default(),
            steering: Steering::default(), drift: Drift::default(),
            wheels: [0, 1, 2, 3].map(Wheel::new), forward: Vec3::ZERO, right: Vec3::ZERO, up: Vec3::ZERO,
            normal: Vec3::ZERO, centre: Vec3::ZERO, position: Vec3::ZERO, rotation: Quat::IDENTITY,
            velocity: Vec3::ZERO, omega: Vec3::ZERO, setup: Setup::STOCK, air_time: 0.0, height: 0.0,
            surface: Surface::Road,
        }
    }
}

impl RunningGear {
    pub fn tune(&mut self, setup: &Setup) {
        self.setup = *setup;
        self.power.tune(setup);
        self.steering.gain = setup.steer;
    }

    /// Move the axles and the wheels on them.
    pub fn fit(&mut self, chassis: &Chassis) {
        let Chassis { half_base, half_track, .. } = *chassis;
        for (i, w) in self.wheels.iter_mut().enumerate() {
            w.x = if i % 2 == 0 { -half_track } else { half_track };
            w.z = if w.front { -half_base } else { half_base };
        }
        self.steering.base = 2.0 * half_base;
        self.righting.chassis = *chassis;
        self.steering.reach = lock_for(2.0 * half_base);
    }

    /// Query at each wheel, fitting a support plane across the two average axle
    /// heights. The plane steers gravity and grip. Individual deviations still
    /// reach the springs, so mounting a kerb with one tyre moves that corner.
    fn terrain(&mut self, ground: &dyn Ground, origin: Vec3) {
        let (position, rotation) = (self.position, self.rotation);
        self.up = Vec3::UP.rotate(rotation);
        self.right = vec3(1.0, 0.0, 0.0).rotate(rotation);
        self.forward = vec3(0.0, 0.0, -1.0).rotate(rotation);
        let ref_y = position.y + origin.y;
        let (mut min_y, mut max_y) = (f64::INFINITY, f64::NEG_INFINITY);
        let setup = &self.setup;
        for wheel in &mut self.wheels {
            let mut point = position.add_scaled(self.right, wheel.x).add_scaled(self.forward, -wheel.z);
            let sample = ground.ground(origin.x + point.x, origin.z + point.z, ref_y);
            point.y = sample.y - origin.y;
            wheel.contact = point;
            wheel.surface = sample.surface;
            wheel.pothole = sample.pothole;
            wheel.dip = sample.dip;
            wheel.condition = clamp(sample.grip, 0.05, 1.5);
            let base = grip_of(sample.surface);
            // Long suspension keeps the tyre pressed into cobbles and ruts.
            let hold = base + (ROAD_GRIP - base) * setup.rough;
            let lost = 1.0 - wheel.condition;
            wheel.grip = hold * (1.0 - if lost > 0.0 { f64::min(0.95, lost * setup.wet) } else { lost }) * setup.grip;
            wheel.rolling = rolling_of(sample.surface) * setup.rolling;
            min_y = f64::min(min_y, point.y);
            max_y = f64::max(max_y, point.y);
        }
        let mid = ground.ground(position.x + origin.x, position.z + origin.z, ref_y);
        self.height = mid.y - origin.y;
        self.surface = mid.surface;
        // At a bridge edge a single sample may snap to a deck metres *above*
        // the axle. Do not let that change the grade around the other tyres.
        if max_y - self.height > 0.6 {
            for w in &mut self.wheels {
                if w.contact.y > self.height + 0.6 && w.contact.y > position.y + 0.6 { w.contact.y = self.height }
            }
        }
        let [fl, fr, rl, rr] = [0, 1, 2, 3].map(|i| self.wheels[i].contact);
        let across = fr.add(rr).sub(fl).sub(rl);
        let back = rl.add(rr).sub(fl).sub(fr);
        self.normal = back.cross(across).normalize();
        // Four tyres can briefly span two decks, or the car can turn over. In
        // either case the tyre plane is a poor description of the road beneath it.
        if max_y - min_y > 1.0 || self.normal.y < 0.91 || self.up.y < 0.52 {
            let (x, z) = (position.x + origin.x, position.z + origin.z);
            let dx = ground.ground(x - 0.5, z, ref_y).y - ground.ground(x + 0.5, z, ref_y).y;
            let dz = ground.ground(x, z - 0.5, ref_y).y - ground.ground(x, z + 0.5, ref_y).y;
            self.normal = vec3(if dx.abs() < 0.36 { dx } else { 0.0 }, 1.0, if dz.abs() < 0.36 { dz } else { 0.0 }).normalize();
        }
    }

    #[allow(clippy::too_many_arguments)]
    pub fn reset(&mut self, state: &mut VehicleState, contacts: &mut Contacts, ground: &dyn Ground,
        x: f64, y: f64, z: f64, heading: f64, speed: f64) {
        self.power.reset(speed);
        self.display.reset();
        self.steering.reset();
        self.drift.reset();
        self.righting.reset();
        self.air_time = 0.0;
        self.position = Vec3::ZERO;
        self.rotation = Quat::from_axis_angle(Vec3::UP, -heading);
        self.terrain(ground, vec3(x, y, z));
        // Preserve the exact compass bearing even with a transverse road slope.
        let n = self.normal;
        self.forward.y = -(n.x * self.forward.x + n.z * self.forward.z) / n.y;
        self.forward = self.forward.normalize();
        self.right = self.forward.cross(n).normalize();
        self.rotation = Quat::from_basis(self.right, n, self.forward.negate());
        contacts.reset(x, y, z, self.rotation, speed);
        state.impacts.clear();
        state.travel = [0.0; 4];
        state.skids = [0.0; 4];
        state.roll = 0.0;
        state.slip = 0.0;
        state.grounded = self.height.abs() < TRAVEL;
        state.overturned = false;
        state.braking = false;
        state.brake = 0.0;
        state.longitudinal_g = 0.0;
        state.lateral_g = 0.0;
        state.wheel_speeds = [speed; 4];
        state.wheel_roll = [0.0; 4];
        state.slip_angles = [0.0; 4];
        state.slip_ratios = [0.0; 4];
        for (i, w) in self.wheels.iter_mut().enumerate() {
            w.travel = 0.0;
            w.tyre.reset(speed);
            state.wheel_load[i] = if state.grounded { w.load } else { 0.0 };
            state.wheel_surfaces[i] = w.surface;
            state.wheel_grip[i] = w.condition;
        }
        self.read(state, contacts);
    }

    pub fn step(&mut self, input: &DriveInput, state: &mut VehicleState, ground: &dyn Ground, contacts: &mut Contacts,
        nitro_seconds: f64) -> f64 {
        let origin = contacts.origin;
        self.position = contacts.translation();
        self.rotation = contacts.rotation().normalize();
        self.velocity = contacts.linvel();
        self.omega = contacts.angvel();
        self.terrain(ground, origin);
        // A streamed terrain correction or a different deck can place the whole
        // body underneath its new floor. Reseat it once instead of converting
        // metres of penetration into a spring impulse. Downward steps stay physical.
        if self.height - self.position.y > 0.32 {
            self.position.y = self.height;
            self.velocity.y = clamp(self.velocity.y, -0.6, 0.6);
            contacts.set_translation(self.position);
            contacts.set_linvel(self.velocity);
            self.air_time = 0.0;
        }
        let (position, rotation, velocity, omega) = (self.position, self.rotation, self.velocity, self.omega);
        let (forward, right) = (self.forward, self.right);
        self.display.capture(state, origin, position, rotation, self.steering.angle);
        contacts.support(position, self.height, self.normal);
        self.centre = contacts.centre.rotate(rotation).add(position);
        let speed = velocity.dot(forward);
        let side = velocity.dot(right);
        self.potholes(speed, state, contacts);
        self.drift.step(input, speed, side);
        self.steering.step(input, speed, side, -omega.dot(self.up), &self.drift);
        self.power.step(input, speed, side);
        contacts.reset_forces();
        state.grounded = false;
        state.braking = self.power.brake > 0.0 || input.handbrake;
        state.brake = self.power.brake;
        state.slip = 0.0;
        for i in 0..4 {
            self.suspension(i);
            state.travel[i] = self.wheels[i].travel;
        }

        // Left and right springs are coupled by the front anti-roll bar and the
        // rear transverse leaf spring. Lifted wheels cannot pull on the ground.
        for i in [0, 2] {
            let (left, right) = (self.wheels[i].normal_force, self.wheels[i + 1].normal_force);
            let anti_roll = (self.wheels[i].travel - self.wheels[i + 1].travel)
                * if i == 0 { 5500.0 } else { 2100.0 } * self.setup.anti_roll;
            if left > 0.0 && right > 0.0 {
                let transfer = clamp(anti_roll, -left, right);
                self.wheels[i].normal_force += transfer;
                self.wheels[i + 1].normal_force -= transfer;
            }
        }
        // A proportioning valve limits rear drum pressure as the weight
        // moves onto the front axle. The handbrake bypasses the valve.
        let brakes = self.setup.brakes;
        let pedal = self.power.brake;
        let front_brake = WEIGHT * 0.392 * pedal * brakes;
        let rear_brake = WEIGHT * f64::min(0.114 * pedal, 0.041 + 0.043 * pedal) * brakes;
        for (i, w) in self.wheels.iter_mut().enumerate() {
            state.wheel_load[i] = w.normal_force;
            state.wheel_surfaces[i] = w.surface;
            state.wheel_grip[i] = w.condition;
            let request = if w.front { front_brake } else { f64::min(rear_brake, w.normal_force * 0.62) };
            // Ease the brakes on over the last few centimetres of a stop.
            let park = if self.power.holding { w.normal_force * (0.02 + 0.42 * w.speed.abs()) } else { 0.0 };
            w.tyre.prepare(Patch {
                front: w.front, vx: w.speed, vy: w.lateral, grip: w.grip, load: w.normal_force, rest: w.load,
                resistance: w.rolling, brake: f64::max(request, park), lever: if w.front { 0.0 } else { self.drift.lever },
                digital: self.power.digital_brake,
            });
        }
        let planted = self.wheels[0].normal_force > 0.0 && self.wheels[1].normal_force > 0.0;
        let used = self.power.inject(input, speed, if planted { nitro_seconds } else { 0.0 });
        let [first, second, ..] = &mut self.wheels;
        let drive = self.power.drive(&mut first.tyre, &mut second.tyre);
        let (mut longitudinal, mut lateral) = (0.0, 0.0);
        state.roll = 0.0;
        for (i, w) in self.wheels.iter_mut().enumerate() {
            let t = &mut w.tyre;
            t.finish(if w.front { drive } else { 0.0 });
            state.wheel_speeds[i] = t.tread;
            state.wheel_roll[i] = t.spin;
            state.roll += t.spin * 0.25;
            state.slip_ratios[i] = t.slip_ratio;
            state.slip_angles[i] = t.slip_angle;
            state.skids[i] = t.skid;
            state.slip = f64::max(state.slip, t.skid);
            if w.normal_force <= 0.0 { continue }
            state.grounded = true;
            let hold = if self.power.holding { w.normal_force / self.normal.y } else { 0.0 };
            let force = w.forward.scale(t.fx + hold * w.forward.y).add_scaled(w.right, t.fy + hold * w.right.y);
            longitudinal += force.dot(forward);
            lateral += force.dot(right);
            contacts.add_force_at_point(force.add_scaled(self.normal, w.normal_force), w.contact);
        }
        // Air resistance of the upright hatchback. Double the area in a slide.
        let drag = 0.426 * self.setup.drag * velocity.length() + 0.46 * velocity.dot(right).abs();
        contacts.add_force(velocity.scale(-drag));
        // A wing presses the body down onto its springs, and they load the tyres.
        if self.setup.downforce != 0.0 && state.grounded {
            contacts.add_force(self.normal.scale(-self.setup.downforce * speed * speed));
        }
        // Springs, tyre ratings and maximum brake pressures stay unchanged
        // when carrying a fare. Acceleration follows the actual gross weight.
        state.longitudinal_g = (longitudinal - drag * speed) / (contacts.mass() * GRAVITY);
        state.lateral_g = (lateral - drag * side) / (contacts.mass() * GRAVITY);
        let righting = self.righting.step(contacts, self.centre, self.height, self.normal, self.up, right, forward);
        let before = state.impacts.len();
        contacts.advance(position, rotation, velocity, omega, &mut state.impacts);
        state.overturned = self.righting.overturned;
        if righting {
            // Being set back on its wheels is no crash, whatever it brushes on the way.
            for hit in &mut state.impacts[before..] { hit.energy = 0.0 }
            self.air_time = 0.0;
            return used;
        }
        let descent = -velocity.dot(self.normal);
        if self.air_time > 0.08 && descent > 3.5 && (state.grounded || contacts.linvel().y - velocity.y > 2.3) {
            // Hard tyre-first landings and roof contacts both have an impact sound.
            let mut corner = &self.wheels[0];
            for w in &self.wheels[1..] { if !(corner.travel > w.travel) { corner = w } }
            let (x, z) = if state.grounded { (corner.x, corner.z) } else { (0.0, 0.0) };
            let point = vec3(x, 0.0, z).rotate(rotation).add(position).add(origin);
            state.impacts.push(Impact {
                id: None, x: point.x, z: point.z, y: self.height + origin.y, local_x: x, local_z: z,
                speed: descent, energy: unit((descent - 3.0) / 18.0), impulse: contacts.mass() * descent,
                vx: 0.0, vz: 0.0, spin: 0.0, wheel: false,
            });
            self.air_time = 0.0;
        }
        self.air_time = if state.grounded { 0.0 } else { self.air_time + DT };
        used
    }

    /// The springs feel the hole itself. On top of that the far edge knocks the
    /// front wheel towards its own side, and a deep one taken fast bends it.
    fn potholes(&mut self, speed: f64, state: &mut VehicleState, contacts: &Contacts) {
        let pace = speed.abs();
        // Long suspension swallows part of the blow, as it does on cobbles.
        let soften = 1.0 - self.setup.rough;
        for w in &mut self.wheels {
            let Some(hole) = w.pothole else {
                w.struck = None;
                continue;
            };
            if w.struck == Some(hole) || w.dip < hole.depth * 0.35 || w.normal_force <= 0.0 { continue }
            w.struck = Some(hole);
            if w.front && pace > 1.5 { state.pothole = Some(Jolt { size: hole.size, side: sign(w.x) }) }
            if w.front {
                self.steering.kick(sign(w.x) * steering_lock(speed) * (0.1 + 0.2 * hole.size)
                    * unit((pace - 1.5) / 6.0) * soften);
            }
            // The rear tyre follows through the same hole. Count it once.
            if w.front != (speed > 0.0) || hole.size < CRATER || pace < CRATER_SPEED { continue }
            let origin = contacts.origin;
            let closing = pace * hole.depth / (0.42 * hole.long);
            state.impacts.push(Impact {
                id: None, wheel: true, x: w.contact.x + origin.x, y: w.contact.y + origin.y, z: w.contact.z + origin.z,
                local_x: w.x, local_z: w.z, speed: closing, impulse: w.load / GRAVITY * closing,
                energy: f64::min(0.06, 0.016 + 0.003 * (pace - CRATER_SPEED) * hole.size) * soften,
                vx: 0.0, vz: 0.0, spin: 0.0,
            });
        }
    }

    fn suspension(&mut self, index: usize) {
        let (normal, up, forward, right, position) = (self.normal, self.up, self.forward, self.right, self.position);
        let w = &mut self.wheels[index];
        let alignment = up.dot(normal);
        // Vertical displacement required to keep a round tyre tangent to the road.
        let rest_y = position.y + right.y * w.x - forward.y * w.z;
        let compression = ((w.contact.y - rest_y) * normal.y + RADIUS * (1.0 - alignment)) / f64::max(0.45, alignment);
        w.normal_force = 0.0; w.speed = 0.0; w.lateral = 0.0;
        // Radial tyre stiffness in series with the main spring and shock.
        // Solve the load balance implicitly over the fixed tick. A shallow
        // pothole unloads the patch before the whole hub follows it down.
        let tyre = 149000.0;
        let spring = (w.load / (TRAVEL - w.load / tyre)) * self.setup.spring;
        let rate = tyre + spring;
        let mismatch = tyre * compression - rate * w.travel;
        let base = if w.front { 2680.0 } else { 1770.0 } * if mismatch < 0.0 { 1.15 } else { 0.86 };
        // Fast bumps open the damper valves. At ordinary body speeds the
        // low-speed circuit still controls pitch, roll and rebound.
        let speed = (mismatch / (base + DT * rate)).abs();
        let damper = base / DT * (0.19 + 0.81 / (1.0 + 0.42 * speed * speed));
        let mut travel = w.travel + mismatch / (rate + damper);
        // A rising-rate stop shares the last 42 mm with the main spring.
        let over = travel - 0.064;
        if over > 0.0 {
            let rubber = 1.55e6 * f64::min(0.10, over);
            travel -= over * rubber / (rate + damper + rubber);
        }
        let load = w.load + tyre * (compression - travel);
        if load <= 0.0 || compression < -TRAVEL || compression > 0.7 || alignment < 0.48 {
            w.travel = f64::max(-TRAVEL, (damper * w.travel - w.load) / (spring + damper));
            return;
        }
        w.travel = clamp(travel, -TRAVEL, TRAVEL);
        w.normal_force = f64::min(load, w.load * 5.0);
        let velocity = w.contact.sub(self.centre).cross(self.omega).negate().add(self.velocity);
        // The inner front wheel turns a little more sharply than the outer one.
        let angle = self.steering.angle;
        let delta = if w.front { atan2(sin(angle), cos(angle) - w.x * sin(angle) / self.steering.base) } else { 0.0 };
        w.forward = forward.scale(cos(delta)).add_scaled(right, sin(delta));
        w.right = w.forward.cross(normal).normalize();
        w.forward = normal.cross(w.right);
        w.speed = velocity.dot(w.forward);
        w.lateral = velocity.dot(w.right);
    }

    pub fn read(&self, state: &mut VehicleState, contacts: &Contacts) {
        let origin = contacts.origin;
        let (p, v) = (contacts.translation(), contacts.linvel());
        state.x = origin.x + p.x;
        state.y = origin.y + p.y;
        state.z = origin.z + p.z;
        state.vx = v.x;
        state.vy = v.y;
        state.vz = v.z;
        let q = contacts.rotation().normalize();
        state.quaternion = q;
        let forward = vec3(0.0, 0.0, -1.0).rotate(q);
        state.speed = v.dot(forward);
        state.heading = atan2(forward.x, -forward.z);
        state.steer = self.steering.angle;
        state.engine_load = self.power.engine_load();
        state.boost = self.power.boost;
        state.side_speed = v.dot(vec3(1.0, 0.0, 0.0).rotate(q));
        state.yaw_rate = -contacts.angvel().dot(Vec3::UP.rotate(q));
        state.gear = self.power.gear;
        state.clutch = self.power.clutch;
        state.transmission = self.power.transmission;
        state.shifting = self.power.shifting();
        state.stalled = self.power.stalled;
        state.rpm = self.power.rpm;
        state.surface = self.surface;
    }
}
