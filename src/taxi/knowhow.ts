import knowhow from './knowhow.json'

/** What a driver can read up on. Riders bring these up, and Žika lends the books. */
export type Subject=keyof typeof knowhow
export const subjects=Object.keys(knowhow) as Subject[]
/** Added to the chance of a big tip each time the driver holds his own on a subject, and the most one ride can gain. */
export const rapportGain=.25
export const rapportMost=.5
