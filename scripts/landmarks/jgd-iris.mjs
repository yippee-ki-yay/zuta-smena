import { around } from './jgd-kit.mjs'
import { slab } from './jgd-belville.mjs'

export default function iris(m) {
  around(m, -3857, 591, () => slab(m, 94596480, 729175386, 1, 0x775898))
}
