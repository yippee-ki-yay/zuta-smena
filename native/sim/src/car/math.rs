//! JavaScript's Math and the few parts of three.js that the car uses, with
//! the same order of operations, so that both versions of the game round the
//! same way. The transcendental functions come from the libm crate, which
//! descends from the same fdlibm as V8's.

pub fn exp(x: f64) -> f64 { libm::exp(x) }
pub fn sin(x: f64) -> f64 { libm::sin(x) }
pub fn cos(x: f64) -> f64 { libm::cos(x) }
pub fn acos(x: f64) -> f64 { libm::acos(x) }
pub fn atan(x: f64) -> f64 { libm::atan(x) }
pub fn atan2(y: f64, x: f64) -> f64 { libm::atan2(y, x) }
pub fn pow(x: f64, y: f64) -> f64 { libm::pow(x, y) }

/// Math.hypot as V8 computes it: scaled by the largest, with a Kahan sum.
pub fn hypot(a: f64, b: f64) -> f64 { hypot_of([a, b]) }
pub fn hypot3(a: f64, b: f64, c: f64) -> f64 { hypot_of([a, b, c]) }
fn hypot_of<const N: usize>(list: [f64; N]) -> f64 {
    let list = list.map(f64::abs);
    let max = list.into_iter().fold(0.0, |max, v| if v > max { v } else { max });
    if max == 0.0 { return 0.0 }
    let (mut sum, mut compensation) = (0.0, 0.0);
    for v in list {
        let n = v / max;
        let summand = n * n - compensation;
        let preliminary = sum + summand;
        compensation = (preliminary - sum) - summand;
        sum = preliminary;
    }
    f64::sqrt(sum) * max
}

/// Math.sign: zero for zero, unlike f64::signum.
pub fn sign(x: f64) -> f64 { if x > 0.0 { 1.0 } else if x < 0.0 { -1.0 } else { x } }

/// Math.min(hi, Math.max(lo, x)), also when lo lies above hi.
pub fn clamp(x: f64, lo: f64, hi: f64) -> f64 {
    let a = if x <= lo { lo } else { x };
    if a > hi { hi } else { a }
}
pub fn unit(x: f64) -> f64 { clamp(x, 0.0, 1.0) }

#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Vec3 { pub x: f64, pub y: f64, pub z: f64 }

pub const fn vec3(x: f64, y: f64, z: f64) -> Vec3 { Vec3 { x, y, z } }

impl Vec3 {
    pub const ZERO: Vec3 = vec3(0.0, 0.0, 0.0);
    pub const UP: Vec3 = vec3(0.0, 1.0, 0.0);
    #[must_use] pub fn add(self, v: Vec3) -> Vec3 { vec3(self.x + v.x, self.y + v.y, self.z + v.z) }
    #[must_use] pub fn sub(self, v: Vec3) -> Vec3 { vec3(self.x - v.x, self.y - v.y, self.z - v.z) }
    #[must_use] pub fn scale(self, s: f64) -> Vec3 { vec3(self.x * s, self.y * s, self.z * s) }
    #[must_use] pub fn add_scaled(self, v: Vec3, s: f64) -> Vec3 {
        vec3(self.x + v.x * s, self.y + v.y * s, self.z + v.z * s)
    }
    #[must_use] pub fn negate(self) -> Vec3 { vec3(-self.x, -self.y, -self.z) }
    pub fn dot(self, v: Vec3) -> f64 { self.x * v.x + self.y * v.y + self.z * v.z }
    #[must_use] pub fn cross(self, b: Vec3) -> Vec3 {
        let a = self;
        vec3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x)
    }
    pub fn length(self) -> f64 { f64::sqrt(self.x * self.x + self.y * self.y + self.z * self.z) }
    #[must_use] pub fn normalize(self) -> Vec3 {
        let l = self.length();
        self.scale(1.0 / if l == 0.0 { 1.0 } else { l })
    }
    /// The rotation is assumed to have unit length.
    #[must_use] pub fn rotate(self, q: Quat) -> Vec3 {
        let Vec3 { x: vx, y: vy, z: vz } = self;
        let tx = 2.0 * (q.y * vz - q.z * vy);
        let ty = 2.0 * (q.z * vx - q.x * vz);
        let tz = 2.0 * (q.x * vy - q.y * vx);
        vec3(
            vx + q.w * tx + q.y * tz - q.z * ty,
            vy + q.w * ty + q.z * tx - q.x * tz,
            vz + q.w * tz + q.x * ty - q.y * tx,
        )
    }
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Quat { pub x: f64, pub y: f64, pub z: f64, pub w: f64 }

impl Default for Quat { fn default() -> Self { Quat::IDENTITY } }

impl Quat {
    pub const IDENTITY: Quat = Quat { x: 0.0, y: 0.0, z: 0.0, w: 1.0 };

    #[must_use] pub fn normalize(self) -> Quat {
        let l = f64::sqrt(self.x * self.x + self.y * self.y + self.z * self.z + self.w * self.w);
        if l == 0.0 { return Quat::IDENTITY }
        let l = 1.0 / l;
        Quat { x: self.x * l, y: self.y * l, z: self.z * l, w: self.w * l }
    }

    pub fn from_axis_angle(axis: Vec3, angle: f64) -> Quat {
        let half = angle / 2.0;
        let s = sin(half);
        Quat { x: axis.x * s, y: axis.y * s, z: axis.z * s, w: cos(half) }
    }

    /// The columns of a pure rotation matrix.
    pub fn from_basis(x: Vec3, y: Vec3, z: Vec3) -> Quat {
        let (m11, m12, m13) = (x.x, y.x, z.x);
        let (m21, m22, m23) = (x.y, y.y, z.y);
        let (m31, m32, m33) = (x.z, y.z, z.z);
        let trace = m11 + m22 + m33;
        if trace > 0.0 {
            let s = 0.5 / f64::sqrt(trace + 1.0);
            Quat { w: 0.25 / s, x: (m32 - m23) * s, y: (m13 - m31) * s, z: (m21 - m12) * s }
        } else if m11 > m22 && m11 > m33 {
            let s = 2.0 * f64::sqrt(1.0 + m11 - m22 - m33);
            Quat { w: (m32 - m23) / s, x: 0.25 * s, y: (m12 + m21) / s, z: (m13 + m31) / s }
        } else if m22 > m33 {
            let s = 2.0 * f64::sqrt(1.0 + m22 - m11 - m33);
            Quat { w: (m13 - m31) / s, x: (m12 + m21) / s, y: 0.25 * s, z: (m23 + m32) / s }
        } else {
            let s = 2.0 * f64::sqrt(1.0 + m33 - m11 - m22);
            Quat { w: (m21 - m12) / s, x: (m13 + m31) / s, y: (m23 + m32) / s, z: 0.25 * s }
        }
    }

    pub fn from_unit_vectors(from: Vec3, to: Vec3) -> Quat {
        let r = from.dot(to) + 1.0;
        let q = if r < 1e-8 {
            if from.x.abs() > from.z.abs() { Quat { x: -from.y, y: from.x, z: 0.0, w: 0.0 } }
            else { Quat { x: 0.0, y: -from.z, z: from.y, w: 0.0 } }
        } else {
            let c = from.cross(to);
            Quat { x: c.x, y: c.y, z: c.z, w: r }
        };
        q.normalize()
    }

    pub fn slerp(a: Quat, b: Quat, t: f64) -> Quat {
        if t == 0.0 { return a }
        if t == 1.0 { return b }
        let mut cos_half = a.w * b.w + a.x * b.x + a.y * b.y + a.z * b.z;
        let c = if cos_half < 0.0 {
            cos_half = -cos_half;
            Quat { x: -b.x, y: -b.y, z: -b.z, w: -b.w }
        } else { b };
        if cos_half >= 1.0 { return a }
        let sqr_sin = 1.0 - cos_half * cos_half;
        if sqr_sin <= f64::EPSILON {
            let s = 1.0 - t;
            return Quat { x: s * a.x + t * c.x, y: s * a.y + t * c.y, z: s * a.z + t * c.z, w: s * a.w + t * c.w }.normalize();
        }
        let sin_half = f64::sqrt(sqr_sin);
        let half = atan2(sin_half, cos_half);
        let ra = sin((1.0 - t) * half) / sin_half;
        let rb = sin(t * half) / sin_half;
        Quat { x: a.x * ra + c.x * rb, y: a.y * ra + c.y * rb, z: a.z * ra + c.z * rb, w: a.w * ra + c.w * rb }
    }
}
