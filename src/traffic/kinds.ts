/** Indices in the generated fleet asset. Two-wheelers share the traffic
 * simulation, but keep a separate rider, speed limit and routing policy. */
export const BICYCLE=15
export const SCOOTER=16
export const courier=(type:number)=>type===BICYCLE||type===SCOOTER

