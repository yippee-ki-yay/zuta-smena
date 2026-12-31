use super::math::{clamp, exp, sign, unit};
use super::types::{DriveInput, Gear, Setup, Transmission};
use super::tyre::Tyre;
use std::f64::consts::PI;

pub const DT: f64 = 1.0 / 120.0;
/// 700 kg car plus 75 kg driver
pub const MASS: f64 = 775.0;
pub const RADIUS: f64 = 0.275;
pub const HALF_BASE: f64 = 1.075;
pub const HALF_TRACK: f64 = 0.66;
pub const GRAVITY: f64 = 9.81;
pub const FRONT_WEIGHT: f64 = 0.6;

// Zastava Yugo 45, FIA form A-5244 §§603, 605. The zeroth ratio is reverse.
// https://historicdb.fia.com/car/zastava-yugo-45
const FINAL: f64 = 64.0 / 17.0;
const FOUR: [f64; 5] = [52.0 / 14.0, 43.0 / 12.0, 38.0 / 17.0, 57.0 / 39.0, 61.0 / 59.0];
/// Gearboxes of the cars from Žika's yard, by the number of gears. A shorter
/// first and taller last gears, with smaller steps between them.
fn gearbox(gears: i32) -> Option<&'static [f64]> {
    Some(match gears {
        5 => &[3.7, 3.6, 2.12, 1.46, 1.1, 0.87],
        6 => &[3.7, 3.75, 2.3, 1.6, 1.21, 0.97, 0.79],
        7 => &[3.7, 3.9, 2.55, 1.82, 1.38, 1.09, 0.88, 0.72],
        8 => &[3.8, 4.2, 2.8, 2.02, 1.54, 1.23, 1.0, 0.82, 0.67],
        9 => &[3.9, 4.6, 3.1, 2.26, 1.73, 1.38, 1.13, 0.93, 0.77, 0.64],
        _ => return None,
    })
}
/// Aggregate drivetrain losses tuned against the stock car's acceleration.
const EFFICIENCY: [f64; 5] = [0.83, 0.855, 0.857, 0.866, 0.87];
fn efficiency(gear: usize) -> f64 { EFFICIENCY[gear.min(4)] }
const RPM_FACTOR: f64 = 30.0 / (PI * RADIUS);
const IDLE: f64 = 880.0;
const SHIFT_DURATION: f64 = 0.39;
/// Seconds a brake held to a stop keeps the car there before it selects reverse.
const REVERSE_PAUSE: f64 = 1.0;
/// Extra crank torque by gear. Keep the short first gear near the grip
/// limit and save the full shot for an overtake in the taller ratios.
/// Each stage is 30% above the first kit this taxi carried.
fn shot_nm(ratio: f64) -> f64 {
    if ratio > 3.0 * FINAL { 49.4 } else if ratio > 1.95 * FINAL { 88.4 } else { 104.0 }
}

// Approximation to a healthy 903 cc engine. Peak 62 Nm at 3000 rpm, 33 kW at 5600.
// The taxi's own engine is breathed on: a fifth more torque right across
// the curve brings 100 km/h up in about 17.5 s and adds 13 km/h on top.
const TUNE: f64 = 1.2;
const TORQUE: [(f64, f64); 11] = [
    (0.0, 0.0),
    (900.0, 39.0),
    (1700.0, 54.0),
    (2400.0, 59.2),
    (3000.0, 62.0),
    (4200.0, 60.3),
    (5000.0, 57.8),
    (5600.0, 56.3),
    (5800.0, 53.9),
    (6100.0, 49.0),
    (6300.0, 0.0),
];

fn engine_torque(rpm: f64) -> f64 {
    for i in 1..TORQUE.len() {
        let (hi, b) = TORQUE[i];
        if hi >= rpm {
            let (lo, a) = TORQUE[i - 1];
            return TUNE * (a + ((b - a) * (rpm - lo)) / (hi - lo));
        }
    }
    0.0
}

/// The driver shifts the gearbox, the Yugo's period four-speed or a newer one, and slips the clutch at launch.
#[derive(Clone, Debug)]
pub struct Powertrain {
    pub gear: Gear,
    pub transmission: Transmission,
    pub clutch: f64,
    pub stalled: bool,
    pub rpm: f64,
    pub boost: f64,
    pub brake: f64,
    pub digital_brake: bool,
    pub holding: bool,
    stalled_for: f64,
    setup: Setup,
    ratios: Vec<f64>,
    /// Anything but the Yugo's own four-speed.
    modern: bool,
    /// Acceleration, smoothed over the last quarter of a second, in m/s².
    gain: f64,
    last_speed: f64,
    /// How hard the driver has been pressing on of late, 0 to 1. It rises
    /// faster than it falls, so taps on a key do not send a modern box up and
    /// down between two gears.
    demand: f64,
    metering: f64,
    easing: f64,
    matching: f64,
    shift_left: f64,
    /// Seconds left before a held brake selects reverse. Letting the pedal go
    /// clears it, so a fresh press at a standstill reverses at once.
    reverse_wait: f64,
    accelerator: f64,
    throttle_target: f64,
    pedal: f64,
    valve_response: f64,
    slip_response: f64,
}

impl Default for Powertrain {
    fn default() -> Self {
        Powertrain {
            gear: 1, transmission: Transmission::Auto, clutch: 0.0, stalled: false, rpm: IDLE, boost: 0.0,
            brake: 0.0, digital_brake: false, holding: true, stalled_for: 0.0, setup: Setup::STOCK,
            ratios: FOUR.map(|g| g * FINAL).to_vec(), modern: false, gain: 0.0, last_speed: 0.0, demand: 0.0,
            metering: 1.0, easing: 1.0, matching: 0.0, shift_left: 0.0, reverse_wait: 0.0, accelerator: 0.0,
            throttle_target: 0.0, pedal: 0.0,
            valve_response: 1.0 - exp(-DT / 0.08),
            slip_response: 1.0 - exp(-DT / 0.04),
        }
    }
}

impl Powertrain {
    pub fn tune(&mut self, setup: &Setup) {
        self.setup = *setup;
        let fitted = gearbox(setup.gears);
        self.modern = fitted.is_some();
        self.ratios = fitted.unwrap_or(&FOUR).iter().map(|g| g * FINAL).collect();
        if self.gear > self.top() { self.gear = self.top() }
    }
    fn top(&self) -> Gear { self.ratios.len() as Gear - 1 }

    /// The gear to be in at this speed.
    fn speed_gear(&self, speed: f64) -> Gear {
        if speed < -0.1 { return -1 }
        if !self.modern { return if speed < 10.0 { 1 } else if speed < 16.0 { 2 } else if speed < 25.0 { 3 } else { 4 } }
        let mut gear = 1;
        while gear < self.top() && speed * self.revs(gear) > 4300.0 { gear += 1 }
        gear
    }
    /// Newtons at the wheels that full throttle gives in a forward gear.
    fn force(&self, gear: Gear, speed: f64) -> f64 {
        let rpm = f64::max(1200.0, speed * self.revs(gear));
        let g = gear as usize;
        (engine_torque(rpm) * self.setup.torque * self.ratios[g] * self.setup.gearing * efficiency(g)) / RADIUS
    }
    /// Whether the next gear still pulls the car along. Without this a close
    /// gearbox would hunt between two gears near its top speed.
    fn pulls(&self, speed: f64, gas: f64) -> bool {
        if !self.modern || gas < 0.6 { return true }
        let lost = self.force(self.gear, speed) - self.force(self.gear + 1, speed);
        lost * gas < self.gain * MASS
    }
    /// Revs for each metre a second in this gear.
    fn revs(&self, gear: Gear) -> f64 { RPM_FACTOR * self.ratios[gear.max(0) as usize] * self.setup.gearing }
    /// Seconds the driver needs for a gear change.
    fn shift_time(&self) -> f64 { SHIFT_DURATION * self.setup.shift }
    pub fn shifting(&self) -> bool { self.shift_left > 0.0 }
    pub fn engine_load(&self) -> f64 { self.accelerator }

    fn cut_nitro(&mut self) {
        self.boost = 0.0;
        self.metering = 1.0;
    }

    pub fn reset(&mut self, speed: f64) {
        self.cut_nitro();
        self.digital_brake = false;
        self.gear = if self.transmission == Transmission::Clutch && speed.abs() < 0.1 { 0 } else { self.speed_gear(speed) };
        self.clutch = 0.0;
        self.stalled = false;
        self.stalled_for = 0.0;
        self.rpm = clamp(speed.abs() * self.revs(self.gear), IDLE, 6300.0);
        self.pedal = 0.0; self.throttle_target = 0.0; self.brake = 0.0; self.matching = 0.0;
        self.shift_left = 0.0; self.accelerator = 0.0;
        self.reverse_wait = REVERSE_PAUSE;
        self.demand = 0.0; self.gain = 0.0;
        self.last_speed = speed.abs();
        self.holding = speed.abs() < 0.1;
    }

    pub fn mode(&mut self, next: Transmission, speed: f64) {
        self.cut_nitro();
        self.transmission = next;
        self.gear = if next == Transmission::Clutch && speed.abs() < 1.2 { 0 } else { self.speed_gear(speed) };
        self.stalled = false;
        self.stalled_for = 0.0;
        self.rpm = f64::max(self.rpm, IDLE);
        self.clutch = 0.0;
        self.matching = 0.0; self.shift_left = 0.0; self.accelerator = 0.0;
        self.pedal = 0.0; self.throttle_target = 0.0;
    }

    pub fn select(&mut self, target: Gear, speed: f64, pedal: f64) -> Result<(), String> {
        if self.transmission == Transmission::Auto { return Err("Switch to manual with G".into()) }
        if target == self.gear { return Ok(()) }
        if target > self.top() { return Err(format!("This gearbox has {} gears", self.top())) }
        if self.transmission == Transmission::Clutch && pedal < 0.65 && self.clutch < 0.65 {
            return Err("Hold Shift to use the clutch".into());
        }
        if (target < 0 && speed > 0.85) || (target > 0 && speed < -0.85) {
            return Err("Stop before reversing direction".into());
        }
        if target != 0 && speed.abs() * self.revs(target) > 6500.0 { return Err("Too fast for that gear".into()) }
        self.gear = target;
        self.cut_nitro();
        self.clutch = 1.0;
        let manual = self.transmission == Transmission::Manual;
        self.shift_left = if manual { self.shift_time() } else { 0.119 * self.setup.shift };
        self.matching = if manual && target != 0 { self.shift_time() + 0.32 } else { 0.0 };
        self.accelerator = 0.0;
        Ok(())
    }
    /// The engine dies for good. Only a reset or a restart brings it back.
    pub fn kill(&mut self) {
        self.cut_nitro();
        self.stalled = true;
    }
    /// The tank ran dry, or the ignition was cut. The engine stops where it is.
    pub fn cut(&mut self) {
        if self.stalled { return }
        self.stalled = true;
        self.stalled_for = 0.0;
        self.cut_nitro();
        self.rpm = 0.0; self.accelerator = 0.0;
    }
    pub fn restart(&mut self, pedal: f64) -> Result<(), String> {
        if !self.stalled { return Ok(()) }
        if self.gear != 0 && pedal < 0.65 && self.clutch < 0.65 { return Err("Depress clutch or select neutral".into()) }
        self.stalled = false;
        self.stalled_for = 0.0;
        self.rpm = 1040.0;
        self.shift_left = 0.19;
        Ok(())
    }

    /// Select a ratio before applying pedal pressure. Auto uses the same
    /// clutch, engine, brakes and open differential as the manual modes.
    pub fn step(&mut self, input: &DriveInput, speed: f64, lateral_speed: f64) {
        let v = speed.abs();
        let auto = self.transmission == Transmission::Auto;
        let assist = self.transmission != Transmission::Clutch;
        let mut gas = unit(input.throttle);
        let mut brake = unit(input.brake);
        self.shift_left = f64::max(0.0, self.shift_left - DT);
        if !self.shifting() && self.matching <= 0.0 {
            self.gain += ((v - self.last_speed) / DT - self.gain) * 0.033;
        }
        self.last_speed = v;
        // A trigger may rest slightly off zero.
        if brake < 0.05 { self.reverse_wait = 0.0 }
        else if !auto || input.brake_only || (speed > 0.35 && self.gear > 0) { self.reverse_wait = REVERSE_PAUSE }
        else if !input.handbrake { self.reverse_wait = f64::max(0.0, self.reverse_wait - DT) }
        if auto {
            if brake > 0.0 { gas = 0.0 }
            let reverse = brake >= 0.05 && self.reverse_wait <= 0.0 && !input.brake_only && !input.handbrake;
            if reverse && speed < 0.35 {
                if self.gear > 0 { self.change_direction(-1) }
                gas = brake;
                brake = 0.0;
            } else if gas > 0.0 && speed < -0.35 {
                brake = gas;
                gas = 0.0;
            } else if gas > 0.0 && self.gear < 0 { self.change_direction(1) }
            if !self.shifting() && self.gear > 0 {
                let geared = v * self.revs(self.gear);
                let modern = self.modern;
                self.demand += ((gas - self.demand) * DT) / if gas > self.demand { 0.4 } else { 1.6 };
                let ask = if modern { self.demand } else { gas };
                // With gears to spare, the revs stay low until the driver asks for
                // more, and lifting off changes up. The smaller steps leave room to
                // drop a gear sooner.
                let up = if modern { 2300.0 + 3480.0 * ask } else { 3400.0 + 2380.0 * ask };
                let kick = modern && self.gear > 1 && v * self.revs(self.gear - 1) < 1850.0 + 2900.0 * ask;
                if self.gear < self.top() && geared > up && (if modern { brake == 0.0 } else { gas > 0.1 })
                    && (geared > 6050.0 || self.pulls(v, gas)) {
                    self.gear += 1;
                    self.clutch = 1.0;
                    self.shift_left = self.shift_time();
                    self.matching = self.shift_left + 0.32;
                } else if self.gear > 1 && (geared < 1350.0 + 1300.0 * ask || kick) {
                    self.gear -= 1;
                    self.clutch = 1.0;
                    self.shift_left = self.shift_time() * 0.75;
                    self.matching = self.shift_left + 0.32;
                }
            }
        }
        // Take up master-cylinder slack before full brake pressure. A quick
        // key tap now lets the driver trim speed without instantly locking up.
        let lag = if brake > self.pedal { if input.digital_pedals { 0.066 } else { 0.033 } } else { 0.026 };
        self.pedal += (brake - self.pedal) * (1.0 - exp(-DT / lag));
        if brake == 0.0 && self.pedal < 0.001 { self.pedal = 0.0 }
        if brake > 0.0 { self.digital_brake = input.digital_pedals }
        self.brake = self.pedal;
        self.holding = ((gas == 0.0 && (brake > 0.0 || input.handbrake || assist)) || self.stalled)
            && v < (if self.holding { 0.32 } else { 0.095 })
            && lateral_speed.abs() < 0.33;
        // The assisted driver lifts on the way up and blips on the way
        // down. A clutch-mode driver chooses the revs with the accelerator.
        self.matching = f64::max(0.0, self.matching - DT);
        self.throttle_target = if self.stalled { 0.0 } else { gas };
        if self.matching > 0.0 {
            let rpm = v * self.revs(self.gear);
            let error = rpm - self.rpm;
            let blip = unit((error - 80.0) / 950.0) * 0.94;
            if self.shift_left > 0.09 { self.throttle_target = blip }
            else if rpm > IDLE && error < -180.0 { self.throttle_target = gas * unit((error + 640.0) / 460.0) }
            else if !self.shifting() { self.matching = 0.0 }
        }
        let response = if self.throttle_target > self.accelerator { if input.digital_pedals { 10.0 } else { 14.0 } } else { 26.0 };
        self.accelerator += (self.throttle_target - self.accelerator) * (1.0 - exp(-DT * response));
        if self.stalled || self.accelerator < 0.0001 { self.accelerator = 0.0 }
        let gate = if assist { unit(self.shift_left / (self.shift_time() * 0.55)) } else if self.shifting() { 1.0 } else { 0.0 };
        let pedal = f64::max(if auto { 0.0 } else { unit(input.clutch) }, gate);
        self.clutch += clamp(pedal - self.clutch, -DT * if assist { 6.0 } else { 2.25 }, DT * 17.0);
    }

    /// Meter the bottle in fixed ticks. Shifting, braking and coasting
    /// close the valve immediately. The same response on opening and closing
    /// keeps repeated short taps from delivering more than the metered dose.
    pub fn inject(&mut self, input: &DriveInput, speed: f64, seconds: f64) -> f64 {
        if self.boost == 0.0 && seconds <= 0.0 { return 0.0 }
        if self.stalled || self.rpm < 550.0 || self.shifting() || self.matching > 0.0 || self.gear <= 0 || self.holding
            || self.clutch > 0.1 || input.clutch > 0.1 || input.handbrake || input.brake > 0.0
            || self.brake > 0.05 || input.throttle < 0.1 || speed < -0.03 {
            self.cut_nitro();
            return 0.0;
        }
        let used = if self.rpm < 6700.0 { clamp(seconds, 0.0, DT) } else { 0.0 };
        self.boost += (used / DT - self.boost) * self.valve_response;
        if self.boost < 0.0001 { self.cut_nitro() }
        used
    }

    /// Both outputs of an open differential see the same torque. Their mean
    /// speed turns the input shaft. Solve for a clutch torque which matches
    /// crank and shaft at the end of this time step, within the torque the
    /// pressure plate can actually transmit. A spinning wheel can therefore
    /// flare the engine, and a locked one can stall it.
    pub fn drive(&mut self, left: &mut Tyre, right: &mut Tyre) -> f64 {
        let index = self.gear.max(0) as usize;
        let lever = sign(self.gear as f64) * self.ratios[index] * self.setup.gearing;
        let ratio = lever * RPM_FACTOR * 0.5;
        // Gearbox losses oppose the flow of power in either direction.
        let output = lever / (2.0 * RADIUS);
        let drive = output * efficiency(index);
        let coast = output / efficiency(index);
        let assist = self.transmission != Transmission::Clutch;
        let contact = if self.gear == 0 { 0.0 } else { 1.0 - self.clutch };
        let shaft = (left.tread + right.tread) * ratio;
        let gas = self.accelerator;
        let governor = clamp((IDLE + 67.0 - self.rpm) * 0.13, 0.0, 26.0);
        let pumping = (6.9 + 0.00148 * self.rpm) * (1.0 - gas);
        // While slipping away from rest, take up the slack with the idle
        // circuit. Low trigger pressure should be enough to creep into a bay.
        let launch = IDLE + gas * 1370.0;
        let starting = assist && shaft < launch && self.gear != 0 && gas > 0.001 && !self.holding;
        let reserve = if starting { unit((1800.0 - self.rpm) / 580.0) * unit(gas * 5.0) } else { 0.0 };
        // The shot goes through the same clutch, differential and tyres as
        // combustion torque. Ease it off if a front tyre spins or the engine
        // approaches its temporary rev ceiling.
        let mut shot = 0.0;
        if self.boost != 0.0 {
            let allowance = unit((0.17 - f64::max(left.slip_ratio, right.slip_ratio)) / 0.08);
            self.metering += (allowance - self.metering) * self.slip_response;
            shot = self.boost * shot_nm(self.ratios[index]) * gas * unit((6750.0 - self.rpm) / 600.0) * self.metering;
        }
        // Modern electronics trim the engine rather than let a front tyre spin.
        if self.setup.traction {
            let allowance = clamp((0.15 - f64::max(left.slip_ratio, right.slip_ratio)) / 0.09, 0.3, 1.0);
            self.easing += (allowance - self.easing) * self.slip_response;
        } else { self.easing = 1.0 }
        let engine = engine_torque(self.rpm) * self.setup.torque * self.easing * gas + shot + governor - pumping * (1.0 - reserve);
        let rpm_per_nm = (DT * 30.0) / (PI * 0.125);
        let free = if self.stalled { 0.0 } else { self.rpm + engine * rpm_per_nm };
        // The kit adds clamp load in proportion to the extra torque. The
        // clutch pedal and shift cut still disconnect the wheels completely.
        let mut capacity = (if self.stalled { 15.0 } else { 103.0 * f64::max(1.0, self.setup.torque) + shot }) * contact * contact;
        if self.matching > 0.0 { capacity = f64::min(capacity, 66.0) }
        if assist && shaft < launch {
            let bite = if self.throttle_target != 0.0 { 1.0 } else { unit(gas * 1.6) };
            capacity = if starting {
                f64::min(capacity, bite * f64::max(0.0, engine + (self.rpm - launch) * 0.018))
            } else { 0.0 };
        }
        let mut torque = 0.0;
        if capacity > 0.0 {
            let stalled = self.stalled;
            let mut residual = |t: f64| {
                let f = t * if t >= 0.0 { drive } else { coast };
                free - if stalled { 0.0 } else { t * rpm_per_nm } - (left.predict(f) + right.predict(f)) * ratio
            };
            let (mut a, mut b) = (-capacity, capacity);
            let mut ra = residual(a);
            if ra <= 0.0 { torque = a }
            else {
                let mut rb = residual(b);
                if rb >= 0.0 { torque = b }
                else {
                    // Bracket the monotone root, including the change in slope at
                    // brake lock and at tyre saturation. Halve a stale endpoint's
                    // weight to avoid sticking to the steep side of the curve.
                    let mut last = 0;
                    for _ in 0..12 {
                        torque = a + (b - a) * (ra / (ra - rb));
                        let r = residual(torque);
                        if r.abs() < 0.025 || b - a < 0.0005 { break }
                        if r > 0.0 {
                            a = torque;
                            ra = r;
                            if last > 0 { rb *= 0.5 }
                            last = 1;
                        } else {
                            b = torque;
                            rb = r;
                            if last < 0 { ra *= 0.5 }
                            last = -1;
                        }
                    }
                }
            }
        }
        if !self.stalled {
            self.rpm = clamp(free - torque * rpm_per_nm, if assist { IDLE } else { 0.0 }, 6800.0);
            self.stalled_for = if !assist && self.rpm < 425.0 { self.stalled_for + DT } else { 0.0 };
            if self.stalled_for > 0.057 {
                self.stalled = true;
                self.cut_nitro();
                self.rpm = 0.0; self.accelerator = 0.0;
            }
        }
        torque * if torque >= 0.0 { drive } else { coast }
    }

    fn change_direction(&mut self, gear: Gear) {
        self.gear = gear;
        self.matching = 0.0; self.shift_left = 0.0; self.accelerator = 0.0; self.pedal = 0.0;
    }
}
