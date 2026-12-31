use super::math::{atan, clamp, exp, hypot, sign, unit};
use super::powertrain::{DT, RADIUS};

// One steel rim and 13-inch road tyre. Store circumference speed (metres
// per second) so a wheel torque can be expressed as a force at the tread.
const INERTIA: f64 = 0.455; // kg m²
const STEP: f64 = (DT * RADIUS * RADIUS) / INERTIA;
fn ease(t: f64) -> f64 {
    let u = unit(t);
    u * u * (3.0 - 2.0 * u)
}

// A parabolic build-up to sliding, with longitudinal and lateral demand
// sharing one budget. The limit itself falls as the rubber starts sliding.
fn gain(u: f64) -> f64 { if u < 1.0 { 2.0 - u } else { 1.0 / u } }

#[derive(Clone, Debug, Default)]
pub struct Tyre {
    pub tread: f64,
    pub spin: f64,
    pub slip_ratio: f64,
    pub slip_angle: f64,
    pub skid: f64,
    pub fx: f64,
    pub fy: f64,
    cable: f64,
    vx: f64,
    lateral: f64,
    relax: f64,
    peak: f64,
    pressure: f64,
    reference: f64,
    scale: f64,
    sliding: f64,
    falloff: f64,
    reaction: f64,
    x: f64,
}

/// What the road and the pedals ask of one tyre during a tick.
#[derive(Clone, Copy, Debug)]
pub struct Patch {
    pub front: bool,
    pub vx: f64,
    pub vy: f64,
    pub grip: f64,
    pub load: f64,
    pub rest: f64,
    pub resistance: f64,
    pub brake: f64,
    /// Travel of the handbrake lever, 0 to 1.
    pub lever: f64,
    pub digital: bool,
}

impl Tyre {
    pub fn reset(&mut self, speed: f64) {
        self.cable = 0.0;
        self.tread = speed;
        self.spin = 0.0; self.lateral = 0.0; self.relax = 0.0; self.sliding = 0.0; self.skid = 0.0;
        self.slip_ratio = 0.0; self.slip_angle = 0.0; self.fx = 0.0; self.fy = 0.0;
    }

    pub fn prepare(&mut self, p: Patch) {
        let Patch { front, vx, vy, grip, load, rest, resistance, brake, lever, digital } = p;
        self.vx = vx;
        self.reference = f64::max(2.4, vx.abs());
        // Slip stiffness changes less than the peak force does in the rain.
        let mu = clamp(grip / 0.92, 0.26, 1.25);
        let stress = clamp(load / rest - 1.0, -1.0, 2.8);
        self.peak = load * grip * clamp(1.0 - 0.087 * stress, 0.74, 1.08);
        self.falloff = 0.145 + 0.055 * (1.0 - mu);
        self.peak *= 1.0 - self.sliding * self.falloff;
        let shape = (0.46 + 0.54 * mu) * (1.0 + 0.055 * stress);
        self.scale = self.reference * 0.128 * shape;
        // The casing takes a fraction of a revolution to take up cornering
        // force. Shorten the relaxation when parking to avoid steering chatter.
        let speed = hypot(vx, vy);
        let lag = exp((-DT * f64::max(5.0, speed)) / if front { 0.318 } else { 0.243 }) * ease((speed - 1.0) / 4.0);
        let side = if load > 0.0 { vy / self.reference } else { 0.0 };
        self.relax = side + (self.relax - side) * lag;
        self.slip_angle = atan(self.relax);
        self.lateral = -self.relax / (if front { 0.172 } else { 0.129 } * shape);
        self.pressure = brake;
        // Lever travel and cable tension take time to build at the drums.
        self.cable += clamp(lever - self.cable, -14.0 * DT, 7.0 * DT);
        if self.cable != 0.0 {
            self.pressure = f64::max(self.pressure, 2250.0 * self.cable * self.cable);
        } else if digital && brake > 0.0 && speed > 1.7 {
            // A binary pedal gets a driver easing off at the threshold. A
            // physical trigger still has the full range, including lock-up.
            let corner = f64::min(1.0, self.lateral.abs());
            let reserve = f64::sqrt(1.0 - if front { 0.55 } else { 0.81 } * corner * corner);
            self.pressure = f64::min(brake, self.peak * reserve * if front { 0.966 } else { 0.904 });
        }
        self.pressure += load * resistance * unit(vx.abs() * 4.0);
        // Reaction opposing a stationary wheel, used for a static brake hold.
        let stopped = -vx / self.scale;
        self.reaction = self.peak * stopped * gain(f64::sqrt(stopped * stopped + self.lateral * self.lateral));
    }

    /// Predict the end-of-step tread speed for a particular drive torque.
    /// The brake can stop the wheel but cannot wind it up in reverse. The
    /// rubber's high longitudinal stiffness needs an implicit solve at low
    /// speed. For a given lateral slip solve x + a*x*gain(hypot(x,y)) = b
    /// on the positive half-line. The curve is monotone with slope >= 1.
    /// Trial evaluations leave state intact until the differential converges.
    pub fn predict(&mut self, drive: f64) -> f64 {
        let free = self.tread + STEP * drive;
        let residual = free - STEP * self.reaction;
        let drag = STEP * self.pressure;
        if residual.abs() <= drag {
            self.x = -self.vx / self.scale;
            return 0.0;
        }
        let delta = (free - sign(residual) * drag - self.vx) / self.scale;
        let b = delta.abs();
        let a = (STEP * self.peak) / self.scale;
        let y2 = self.lateral * self.lateral;
        let mut x = f64::max(0.0, b - a);
        for _ in 0..7 {
            let u = f64::sqrt(x * x + y2);
            let slope = if u < 1.0 { 2.0 - u - (x * x) / f64::max(u, 1e-8) } else { y2 / (u * u * u) };
            let correction = (b - x * (1.0 + a * gain(u))) / (1.0 + a * slope);
            x += correction;
            if correction < 0.000002 { break }
        }
        self.x = sign(delta) * x;
        self.vx + self.x * self.scale
    }

    pub fn finish(&mut self, drive: f64) {
        let old = self.tread;
        self.tread = self.predict(drive);
        self.spin += (0.5 * (old + self.tread) * DT) / RADIUS;
        if self.peak == 0.0 {
            self.fx = 0.0; self.fy = 0.0; self.slip_angle = 0.0; self.slip_ratio = 0.0;
            self.skid = 0.0; self.sliding = 0.0; self.relax = 0.0;
            return;
        }
        let u = hypot(self.x, self.lateral);
        let force = self.peak * gain(u);
        self.fx = self.x * force;
        self.fy = self.lateral * force;
        self.slip_ratio = (self.tread - self.vx) / f64::max(self.reference, self.tread.abs());
        let beyond = f64::max(0.0, u - 1.0);
        let sliding = (beyond * beyond) / (2.5 + beyond * beyond);
        self.sliding += (sliding - self.sliding) * if sliding > self.sliding { 0.43 } else { 0.26 };
        let rub = hypot(self.tread - self.vx, self.relax * self.reference);
        let level = ease((u - 0.56) / 1.25) * ease((rub - 0.19) / 0.94);
        self.skid += (level - self.skid) * if level > self.skid { 0.36 } else { 0.16 };
    }
}
