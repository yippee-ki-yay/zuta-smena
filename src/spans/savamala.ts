// The 16 m DEM blends the quays, bridge and hillside into one slope. Keep
// both branches of Karađorđeva on the lower terrace and give Brankova a
// separate landing. Used by the surface worker, wheel probes and all traffic.
function fade(t: number) {
  return t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t)
}

const landing = 86.65
export function eastHeight(x: number) {
  return landing + (92.1 - landing) * fade((-690 - x) / 179)
}

export function savamala(x: number, z: number, source: number) {
  const terrace =
    fade((x + 811) / 30) *
    fade((-632 - x) / 82) *
    fade((z + 649) / 65) *
    (1 - fade((x + 736) / 37) * fade((-579 - z) / 27)) *
    fade((-443 - z) / 83)
  const bed = 76.12 + 0.034 * (x + 775) - 0.008 * (z + 554)
  const base = source + (bed - source) * terrace
  // Both ends of the divided deck meet the surface at the same height.
  // The shoulder falls away behind a retaining wall, before Crnogorska.
  const side = Math.abs(z + 559 + 0.056 * (x + 690))
  const flare = fade((x + 689) / 65)
  const cap = fade((x + 709) / 17) * fade((-608 - x) / 75) * fade((15.8 + 47 * flare - side) / (3.4 + 36 * flare))
  const top = landing + 0.00065 * Math.max(0, x + 680) ** 2
  return base + (top - base) * cap
}
