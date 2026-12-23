import { courier } from '../traffic/kinds'
import type { VehicleState } from '../physics'
import type { Agent, TrafficReply } from '../traffic'

type Target = Pick<Agent, 'id' | 'x' | 'y' | 'z' | 'speed' | 'heading' | 'crashed' | 'parked'> & {type?:number}
type Cab = Pick<VehicleState, 'x' | 'y' | 'z' | 'heading' | 'speed' | 'boost' | 'impacts'>

/** A passenger tips for getting past a moving car cleanly. The taxi must
 * start behind it, draw alongside in the same direction and clear it.
 * Each target can pay once and only a completed ride banks the bonus. */
export class CleanPass {
  private paid = new Set<number>()
  private target?: Target
  private left = 0
  private alongside = false
  private delayed = 0
  get tips() { return 40 * this.paid.size }
  reset() {
    this.paid.clear()
    this.target = undefined
    this.delayed = 0
  }
  abort() {
    this.target = undefined
    this.delayed = 1.4
  }
  update(dt: number, s: Cab, cars: readonly Target[], reply?: TrafficReply) {
    if (this.paid.size >= 3) return 0
    if (s.impacts.some(i => i.energy > .003)) this.abort()
    this.delayed = Math.max(0, this.delayed - dt)
    if (this.delayed > 0 || (!this.target && !reply && !(s.boost > .08))) return 0
    const sin = Math.sin(s.heading), cos = Math.cos(s.heading)
    if (!this.target) {
      const signaled = reply && reply.kind !== 'retort'
      let nearest = signaled ? 48 : 24
      for (const a of cars) {
        if (signaled && a.id !== reply.id) continue
        if (courier(a.type ?? -1)) continue
        if (a.crashed || a.parked || this.paid.has(a.id) || a.speed < 1.4 || Math.abs(a.y - s.y) > 2) continue
        const x = a.x - s.x, z = a.z - s.z, d = x * sin - z * cos
        if (d < 3.5 || d > nearest || Math.abs(x * cos + z * sin) > 4.2 || Math.cos(s.heading - a.heading) < .85) continue
        this.target = a
        nearest = d
        this.left = 6
        this.alongside = false
      }
    }
    const a = this.target
    if (!a) return 0
    this.left -= dt
    const x = a.x - s.x, z = a.z - s.z
    const gap = x * sin - z * cos, side = Math.abs(x * cos + z * sin)
    if (this.left <= 0 || a.crashed || !cars.includes(a) || Math.abs(a.y-s.y)>2 || Math.cos(s.heading - a.heading) < .77 ||
      side > 6 || gap > 49 || gap < -10 || s.speed < -1) {
      this.target = undefined
      return 0
    }
    if (Math.abs(gap) < 2.6 && side >= 1.85 && side < 5.3 && s.speed > a.speed + 1 && s.speed > 6) this.alongside = true
    if (gap > -5) return 0
    this.target = undefined
    if (!this.alongside || s.speed < 5 || s.speed < a.speed || a.speed < .1) return 0
    this.paid.add(a.id)
    return 40
  }
}
