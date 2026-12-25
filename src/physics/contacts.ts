import RAPIER from '@dimforge/rapier3d-compat'
import { Quaternion, Vector3 } from 'three'
import { clamp, DT, FRONT_WEIGHT, GRAVITY, HALF_BASE, MASS } from './powertrain'
import type { Chassis, Collider, Impact, Nearby, ObjectId } from './types'

const UP = new Vector3(0, 1, 0)
const ZERO = new Vector3()
const PLAYER_GROUP = 0x0001_0002
const CITY_GROUP = 0x0002_0001
const IMPACT_INTERVAL = 0.16
const PANEL_HALF = 7

// Axle origin at road level, mass concentrated slightly towards the front axle.
export const COM = new Vector3(0, 0.48, HALF_BASE * (1 - 2 * FRONT_WEIGHT))
const IDENTITY = new Quaternion()

type Wall = Extract<Collider, { kind: 'wall' }>
type Barrier = Wall & { sections?: Wall[] }
type Obstacle = Barrier | Exclude<Collider, Wall>

// A row of individual round cuboids can catch the car on an internal
// end cap, and the solver can give two impulses to one bumper strike.
// Weld only touching, collinear pieces of the same cross-section. Test
// perpendicular distance at both ends, so gradual curves stay curved.
function joinBarrier(a: Barrier, b: Barrier): Barrier | undefined {
  if (a.y !== b.y || a.height !== b.height || (a.thickness ?? 0.12) !== (b.thickness ?? 0.12)) return
  const dx = a.x2 - a.x1, dz = a.z2 - a.z1
  const length2 = dx * dx + dz * dz
  if (length2 < 0.0001) return
  const x1 = b.x1 - a.x1, z1 = b.z1 - a.z1, x2 = b.x2 - a.x1, z2 = b.z2 - a.z1
  // The dot and cross products are scaled by the wall's length.
  const tolerance = Math.sqrt(length2) * 0.0001 // 0.1 mm in map space
  if (Math.abs(x1 * dz - z1 * dx) > tolerance || Math.abs(x2 * dz - z2 * dx) > tolerance) return
  const u = x1 * dx + z1 * dz, v = x2 * dx + z2 * dz
  if (Math.max(u, v) < -tolerance || Math.min(u, v) > length2 + tolerance) return
  const sections = a.sections ?? [a]
  if (b.sections) sections.push(...b.sections)
  else sections.push(b)
  const run = a.sections ? a : { ...a, sections }
  if (Math.min(u, v) < 0) {
    run.x1 = u < v ? b.x1 : b.x2
    run.z1 = u < v ? b.z1 : b.z2
  }
  if (Math.max(u, v) > length2) {
    run.x2 = u > v ? b.x1 : b.x2
    run.z2 = u > v ? b.z1 : b.z2
  }
  return run
}

function barriers(walls: Wall[]) {
  const runs: Barrier[] = []
  for (let next of walls) {
    for (let i = runs.length - 1; i >= 0; i--) {
      const joined = joinBarrier(runs[i], next)
      if (!joined) continue
      runs.splice(i, 1)
      next = joined
    }
    runs.push(next)
  }
  return runs
}

// A merged shape still reports the original section under the impact.
function contactId(c: Obstacle, point: Vector3) {
  if (c.kind !== 'wall' || !c.sections) return c.id
  let id = c.id, nearest = Infinity
  for (const s of c.sections) {
    const dx = s.x2 - s.x1, dz = s.z2 - s.z1
    const x = point.x - s.x1, z = point.z - s.z1
    const t = clamp((x * dx + z * dz) / (dx * dx + dz * dz || 1))
    const d = (x - t * dx) ** 2 + (z - t * dz) ** 2
    if (d < nearest) { nearest = d; id = s.id }
  }
  return id
}

function sameShape(a: Obstacle, b: Obstacle) {
  if (a === b) return true
  if (a.height !== b.height) return false
  if (a.kind === 'wall' || b.kind === 'wall') {
    return a.kind === 'wall' && b.kind === 'wall' && a.y === b.y && a.thickness === b.thickness &&
      a.x1 === b.x1 && a.x2 === b.x2 && a.z1 === b.z1 && a.z2 === b.z2
  }
  if (a.mass !== b.mass || (!a.mass && (a.x !== b.x || a.y !== b.y || a.z !== b.z))) return false
  if (a.kind === 'pole') return b.kind === 'pole' && a.radius === b.radius
  return b.kind === 'box' && a.width === b.width && a.length === b.length && (!!a.mass || a.heading === b.heading)
}

interface Panel {
  x: number
  y: number
  z: number
  dx: number
  dz: number
  length: number
  centre: number
}

interface Proxy {
  source: Obstacle
  shape: RAPIER.Collider
  body?: RAPIER.RigidBody
  seen: number
  reported?: Impact
  vx: number
  vz: number
  spin: number
}

export const yugoChassis: Readonly<Chassis> = {
  halfBase: HALF_BASE, halfTrack: 0.66, front: -1.763, back: 1.727, half: 0.77, belt: 0.8, roof: 1.39, roofFront: -0.27, roofBack: 1.08,
}

function createHull(world: RAPIER.World, body: RAPIER.RigidBody, com: Vector3, c: Readonly<Chassis>) {
  // Rounded lower body and a narrower greenhouse, all in local model space.
  const vertices: number[] = []
  for (const s of [-1, 1]) {
    for (const z of [c.front + 0.06, c.back - 0.06]) {
      vertices.push(s * (c.half - 0.073), 0.22, z, s * (c.half - 0.07), 0.67, z)
    }
    vertices.push(s * (c.half - 0.06), c.belt, c.roofFront - 0.57, s * (c.half - 0.06), c.belt, Math.min(c.back - 0.167, c.roofBack + 0.48))
    vertices.push(s * (c.half - 0.185), c.roof - 0.06, c.roofFront, s * (c.half - 0.185), c.roof - 0.06, c.roofBack)
  }
  // Every car handles with the weight of the first one, spread over its own length and width.
  const long = (c.halfBase / HALF_BASE) ** 2, wide = (c.halfTrack / 0.66) ** 2
  const shape = RAPIER.ColliderDesc.roundConvexHull(new Float32Array(vertices), 0.06)!
    .setMassProperties(MASS, com, { x: 710 * long, y: 815 * long, z: 205 * wide }, new Quaternion())
    .setFriction(0.36).setRestitution(0.13).setCollisionGroups(PLAYER_GROUP)
  return world.createCollider(shape, body)
}

/**
 * Rapier owns the chassis and a small, moving window of colliders. The AI
 * supplies initial car poses and velocities. During contact they become
 * finite-mass bodies free to translate and yaw, so an impact exchanges momentum.
 */
export class Contacts {
  readonly world = new RAPIER.World({ x: 0, y: -GRAVITY, z: 0 })
  readonly body: RAPIER.RigidBody
  readonly origin = new Vector3()
  readonly centre = COM.clone()
  private payload = 0
  private readonly inertia = new Vector3()
  private readonly seat = new Vector3()
  private hull: RAPIER.Collider
  private readonly com = COM.clone()
  private readonly floor: RAPIER.Collider
  private readonly proxies = new Map<ObjectId, Proxy>()
  private readonly handles = new Map<number, Proxy>()
  private readonly walls: Wall[] = []
  private runs: Barrier[] = []
  // Use map IDs so rebuilding a shape while scraping it cannot deal
  // another blow. Clear on a new drive, but retain across origin shifts.
  private readonly lastHit = new Map<ObjectId, { time: number, end: number }>()
  private readonly panels = new Map<RAPIER.Collider, Panel>()
  private readonly point = new Vector3()
  private readonly orientation = new Quaternion()
  private readonly arm = new Vector3()
  private readonly normal = new Vector3()
  private speed = 0
  private frame = 0
  private clock = 0

  constructor() {
    this.world.timestep = DT
    this.world.maxCcdSubsteps = 3
    this.world.numSolverIterations = 6
    this.body = this.world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic().setCanSleep(false).setCcdEnabled(true).setAngularDamping(0.14),
    )
    this.hull = createHull(this.world, this.body, this.com, yugoChassis)
    // Usually clear of the sprung body. Supports the sump, sills or roof
    // when the car bottoms out, rolls on its side or overturns.
    this.floor = this.world.createCollider(
      RAPIER.ColliderDesc.cuboid(3, 0.12, 3).setFriction(0.71).setCollisionGroups(CITY_GROUP),
    )
  }

  /** Put another body on the car. Follow with a reset: it may be bigger than the gap it stands in. */
  fit(chassis: Readonly<Chassis>) {
    this.world.removeCollider(this.hull, true)
    this.com.set(0, COM.y, chassis.halfBase * (1 - 2 * FRONT_WEIGHT))
    this.hull = createHull(this.world, this.body, this.com, chassis)
    const kg = this.payload
    this.payload = -1
    this.setPassenger(kg, 0)
  }

  get mass() {
    return MASS + this.payload
  }

  /** Only change the mass while the rider is transferring weight to or
   * from the seat. Rapier combines the two inertia tensors about the new
   * centre so applying a force to one wheel also changes the body roll. */
  setPassenger(kg: number, offset: number) {
    if (this.payload === kg) return
    this.payload = kg
    // The base suspension is trimmed level with a driver. Treat the seated
    // pair as laterally balanced, retaining the seat spacing in yaw and
    // roll inertia. During entry the sill temporarily carries the weight.
    this.seat.set(offset, .715, .052)
    const spacing = .347 * .347
    this.inertia.set(.074 * kg, (.04 + spacing) * kg, (.066 + spacing) * kg)
    this.body.setAdditionalMassProperties(kg, this.seat, this.inertia, IDENTITY, true)
    this.body.recomputeMassPropertiesFromColliders()
    if (kg > 0) this.centre.copy(this.body.localCom())
    else this.centre.copy(this.com)
  }

  reset(x: number, y: number, z: number, orientation: Quaternion, speed: number) {
    this.clear()
    this.lastHit.clear()
    this.walls.length = 0
    this.runs.length = 0
    this.origin.set(x, y, z)
    this.body.setTranslation(ZERO, true)
    this.body.setRotation(orientation, true)
    this.body.setLinvel(this.point.set(0, 0, -speed).applyQuaternion(orientation), true)
    this.body.setAngvel(ZERO, true)
    this.body.resetForces(true)
    this.body.resetTorques(true)
    this.world.propagateModifiedBodyPositionsToColliders()
  }

  support(position: Vector3, height: number, normal: Vector3) {
    this.orientation.setFromUnitVectors(UP, normal)
    this.point.set(position.x, height, position.z).addScaledVector(normal, -0.125)
    this.floor.setRotation(this.orientation)
    this.floor.setTranslation(this.point)
  }

  sync(nearby: Nearby, dt: number) {
    const local = this.body.translation()
    // Rapier uses 32-bit floats. Keep centimetre-scale motion smooth even on
    // streets many kilometres from the original start point.
    if (Math.max(Math.abs(local.x), Math.abs(local.y), Math.abs(local.z)) > 96) {
      this.clear()
      this.origin.add(local)
      this.body.setTranslation(ZERO, true)
    }
    const p = this.body.translation(), v = this.body.linvel()
    this.speed = Math.hypot(v.x, v.z)
    this.frame++
    for (const [id, hit] of this.lastHit) if (this.clock - hit.time > IMPACT_INTERVAL) this.lastHit.delete(id)
    let n = 0, changed = false
    for (const c of nearby(this.origin.x + p.x, this.origin.z + p.z, 7 + dt * 80)) {
      if (c.height <= 0 || !Number.isFinite(c.y)) continue
      if (c.kind === 'wall') {
        if (this.walls[n] !== c) changed = true
        this.walls[n++] = c
        continue
      }
      const proxy = this.activate(c)
      if (proxy.body) {
        const { x, y, z } = this.origin
        this.point.set(c.x - x, c.y + c.height * 0.5 - y, c.z - z)
        proxy.body.setTranslation(this.point, true)
        proxy.body.setRotation(this.orientation.setFromAxisAngle(UP, c.kind === 'box' ? -c.heading : 0), true)
        proxy.vx = c.vx ?? 0
        proxy.vz = c.vz ?? 0
        proxy.spin = c.spin ?? 0
        proxy.body.setLinvel(this.point.set(proxy.vx, 0, proxy.vz), true)
        proxy.body.setAngvel(this.point.set(0, -proxy.spin, 0), true)
      }
    }
    // The city grid reuses immutable wall records. Only rebuild the runs
    // when the moving window actually crosses a cell boundary.
    if (changed || this.walls.length !== n) {
      this.walls.length = n
      this.runs = barriers(this.walls)
    }
    for (const wall of this.runs) this.activate(wall)
    for (const proxy of this.proxies.values()) {
      if (proxy.seen !== this.frame) this.remove(proxy)
    }
  }

  private activate(c: Obstacle) {
    let proxy = this.proxies.get(c.id)
    // Streaming changes the ends of runs. Bins tip over and become
    // shorter and wider while retaining their object IDs. A signpost is
    // only free to move once the car is fast enough to break it.
    if (proxy && (!sameShape(proxy.source, c) || !!proxy.body !== this.movable(c))) {
      this.remove(proxy)
      proxy = undefined
    }
    proxy ??= this.insert(c)
    if (c.kind === 'wall') proxy.source = c
    proxy.seen = this.frame
    proxy.reported = undefined
    return proxy
  }

  private movable(c: Obstacle) {
    return c.kind !== 'wall' && !!c.mass && c.mass > 0 && this.speed >= (c.snap ?? 0)
  }

  private insert(c: Obstacle) {
    let desc: RAPIER.ColliderDesc, panel: Panel | undefined
    let heading = 0
    let x: number, z: number
    const h = c.height * 0.5
    if (c.kind === 'wall') {
      x = (c.x1 + c.x2) * 0.5
      z = (c.z1 + c.z2) * 0.5
      const dx = c.x2 - c.x1, dz = c.z2 - c.z1
      heading = Math.atan2(dz, dx)
      const half = Math.max(0.02, (c.thickness ?? 0.12) * 0.5)
      const r = Math.min(half * 0.8, h * 0.5)
      const length = Math.hypot(dx, dz)
      if (length > 2 * PANEL_HALF) {
        panel = { x: c.x1 - this.origin.x, y: c.y + h - this.origin.y, z: c.z1 - this.origin.z,
          dx: dx / length, dz: dz / length, length, centre: length * 0.5 }
      }
      desc = RAPIER.ColliderDesc.roundCuboid(Math.min(PANEL_HALF, length * 0.5) + 0.001, h - r, half - r, r)
    } else {
      x = c.x
      z = c.z
      if (c.kind === 'pole') {
        desc = RAPIER.ColliderDesc.cylinder(h, Math.max(0.01, c.radius))
      } else {
        heading = c.heading
        const w = Math.max(0.01, c.width * 0.5), l = Math.max(0.01, c.length * 0.5)
        const r = Math.min(0.11, w * 0.4, l * 0.4, h * 0.4)
        desc = RAPIER.ColliderDesc.roundCuboid(w - r, h - r, l - r, r)
      }
    }
    let body: RAPIER.RigidBody | undefined
    if (c.kind !== 'wall' && c.mass && this.movable(c)) {
      body = this.world.createRigidBody(
        RAPIER.RigidBodyDesc.dynamic().setCanSleep(false).setGravityScale(0)
          .enabledTranslations(true, false, true).enabledRotations(false, true, false),
      )
      desc.setMass(c.mass)
    } else {
      desc.setTranslation(x - this.origin.x, c.y + h - this.origin.y, z - this.origin.z)
      desc.setRotation(this.orientation.setFromAxisAngle(UP, -heading))
    }
    const shape = this.world.createCollider(desc.setCollisionGroups(CITY_GROUP)
      .setFriction(c.kind === 'wall' ? 0.25 : 0.46).setRestitution((c.kind === 'wall' ? undefined : c.bounce) ?? (body ? 0.38 : 0.06)), body)
    if (panel) this.panels.set(shape, panel)
    const proxy: Proxy = {
      source: c.kind === 'wall' ? c : { ...c }, shape, body, seen: this.frame, vx: 0, vz: 0, spin: 0,
    }
    this.proxies.set(c.id, proxy)
    this.handles.set(shape.handle, proxy)
    return proxy
  }

  advance(position: Vector3, rotation: Quaternion, velocity: Vector3, omega: Vector3, impacts: Impact[]) {
    this.clock += DT
    // Very elongated cuboids can yield spurious solver points tens of
    // metres from the bumper. Keep a single continuous face around the
    // car, clamping to the original ends. Refresh only after 4 m travel,
    // with at least 3 m still to either artificial edge before each step.
    for (const [shape, p] of this.panels) {
      const u = (position.x - p.x) * p.dx + (position.z - p.z) * p.dz
      const centre = clamp(u, PANEL_HALF, p.length - PANEL_HALF)
      if (Math.abs(u - p.centre) <= PANEL_HALF - 3 || centre === p.centre) continue
      p.centre = centre
      shape.setTranslation(this.point.set(p.x + centre * p.dx, p.y, p.z + centre * p.dz))
    }
    this.world.step()
    this.world.contactPairsWith(this.hull, other => {
      const proxy = this.handles.get(other.handle)
      if (!proxy) return
      let impulse = 0
      this.point.set(0, 0, 0)
      this.normal.set(0, 0, 0)
      this.world.contactPair(this.hull, other, (m, flipped) => {
        const count = m.numContacts(), solved = m.numSolverContacts()
        if (!solved) return
        let weight = 0
        for (let i = 0; i < count; i++) {
          const j = m.contactImpulse(i)
          if (j <= 0) continue
          // Rapier keeps warm-start impulses on separating points even
          // after they leave the solver. Their old impulse isn't a new hit.
          if (solved < count) {
            const d = m.contactDist(i)
            let k = 0
            while (k < solved && m.solverContactDist(k) !== d) k++
            if (k === solved) continue
          }
          const local = flipped ? m.localContactPoint2(i) : m.localContactPoint1(i)
          if (local) {
            this.point.addScaledVector(this.arm.copy(local), j)
            weight += j
          }
        }
        this.normal.addScaledVector(this.arm.copy(m.normal()), flipped ? -weight : weight)
        impulse += weight
      })
      if (impulse < 0.05) return
      const beforeX = proxy.vx, beforeZ = proxy.vz, beforeSpin = proxy.spin
      if (proxy.body) {
        const v = proxy.body.linvel()
        proxy.vx = v.x
        proxy.vz = v.z
        proxy.spin = -proxy.body.angvel().y
      }
      const local = this.point.multiplyScalar(1 / impulse)
      const localX = local.x, localZ = local.z
      this.arm.copy(local).sub(this.centre).applyQuaternion(rotation).cross(omega).negate().add(velocity)
      this.point.applyQuaternion(rotation).add(position).add(this.origin)
      this.normal.normalize()
      // Normal impulse includes the effective mass at an off-centre contact.
      // A glancing scrape, a knocked-down cone and a head-on hit therefore
      // produce very different damage even at the same speedometer reading.
      this.arm.x -= beforeX
      this.arm.z -= beforeZ
      if (proxy.body && beforeSpin) {
        const centre = proxy.body.translation()
        this.arm.x += beforeSpin * (this.point.z - this.origin.z - centre.z)
        this.arm.z -= beforeSpin * (this.point.x - this.origin.x - centre.x)
      }
      const speed = Math.max(0, this.arm.dot(this.normal))
      const id = contactId(proxy.source, this.point)
      // A glancing wall strike can rotate the rear bumper into the
      // same barrier within the normal cooldown. Count the second end
      // once, without retriggering for the intervening side scrape.
      const previous = this.lastHit.get(id)
      const end = proxy.source.kind === 'wall' && Math.abs(localZ) > 1.2 ? Math.sign(localZ) : 0
      const elapsed = previous ? this.clock - previous.time : Infinity
      const opposite = elapsed <= IMPACT_INTERVAL && elapsed > 0.04 && speed > 1.4 && previous?.end === -end && end !== 0
      const fresh = speed > 0.42 && (elapsed > IMPACT_INTERVAL || opposite)
      const energy = fresh ? clamp((Math.sqrt(impulse * speed / this.mass) - 0.32) / 21) : 0
      // A second strike can occur within one long render frame. Only
      // fold ongoing pushes on movable objects into their velocity report.
      if (energy <= 0) {
        if (!proxy.body) return
        if (proxy.reported) {
          const hit = proxy.reported
          hit.impulse += impulse
          hit.vx = proxy.vx
          hit.vz = proxy.vz
          hit.spin = proxy.spin
          return
        }
      } else {
        // Give a solid hit a short horizontal kick away from the obstacle.
        // Keep scrapes, sustained pushes and damage on the solver response.
        // Moving objects already exchange momentum via restitution.
        if (!proxy.body && speed > 4) {
          const kick = Math.min(2.4 * this.mass, impulse * 0.14 * clamp((speed - 4) / 6))
          this.body.applyImpulse(this.arm.set(this.normal.x, 0, this.normal.z).multiplyScalar(-kick), true)
        }
        const hit = { time: this.clock, end: opposite ? 0 : end }
        this.lastHit.set(id, hit)
        if (proxy.source.kind === 'wall' && proxy.source.sections) {
          for (const section of proxy.source.sections) this.lastHit.set(section.id, hit)
        }
      }
      proxy.reported = {
        id, x: this.point.x, y: this.point.y, z: this.point.z, localX, localZ,
        speed, energy, impulse, vx: proxy.vx, vz: proxy.vz, spin: proxy.spin,
      }
      impacts.push(proxy.reported)
    })
  }

  private remove(proxy: Proxy) {
    this.panels.delete(proxy.shape)
    this.handles.delete(proxy.shape.handle)
    this.proxies.delete(proxy.source.id)
    if (proxy.body) this.world.removeRigidBody(proxy.body)
    else this.world.removeCollider(proxy.shape, true)
  }

  private clear() {
    for (const proxy of this.proxies.values()) this.remove(proxy)
  }

  dispose() {
    this.world.free()
  }
}
