import data from './streets.json'

// Way ids of the streets that differ from plain asphalt, compiled by
// scripts/city-things.py. The road file itself has no flag for them.
/** Cut granite cubes laid in courses. */
export const setts=new Set(data.setts)
/** Kaldrma, the round river stones of Kosančićev venac and its lanes. */
export const cobbles=new Set(data.cobbles)
/** Streets with trolleybus wires, from the lines running in late 2026. */
export const trolley=new Set(data.trolley)
export const isStone=(id:number)=>setts.has(id)||cobbles.has(id)
/** Novi Beograd and Zemun, west of this line, have furniture of their own. */
export const east=-1450
export const oldCity=(x:number)=>x>east
