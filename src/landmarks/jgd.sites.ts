import { site } from './runtime'

// The mall forecourt, fan of apartment blocks and stepped A Blok corner use
// independent draw distances. The original street footprints remain physical.
export const jgdSites: ReturnType<typeof site>[] = [
  site('jgd-delta', 'Delta City · Jurija Gagarina 16', -4321, 513, 307, [94659322]),
  site('jgd-jedro', 'Jedro · Jurija Gagarina 14', -4062, 574, 248, [830759241]),
  site(
    'jgd-belville',
    'Belville · Jurija Gagarina 14a–14nj',
    -4059,
    505,
    297,
    [
      94596483, 727606294, 590548794, 727606293, 590548793, 727606292, 727606291, 590548790, 727606290,
      590548787, 727606289, 590548786, 590548792, 590548791, 590548788, 590548789,
    ]
  ),
  site('jgd-iris', 'Belville · Jurija Gagarina 12a–12b', -3857, 591, 221, [94596480, 729175386]),
  site(
    'jgd-ablock',
    'A Blok · Jurija Gagarina 20–22',
    -4682,
    532,
    286,
    [
      689462048, 725465851, 725465852, 725465853, 725465854, 725465855, 725465856, 1112733761, 1112733758,
      1112733759, 1112733760,
    ]
  ),
]
