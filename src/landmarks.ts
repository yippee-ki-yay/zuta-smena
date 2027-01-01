import { savaHillsSites } from './landmarks/sava-hills.sites'
import { oldTownSites } from './landmarks/old-town.sites'
import { west65Sites } from './landmarks/west65.sites'
import { noviEastSites } from './landmarks/novi-east.sites'
import { noviWestSites } from './landmarks/novi-west.sites'
import { noviCenterSites } from './landmarks/novi-center.sites'
import { vasinaSites } from './landmarks/vasina.sites'
import { dorstreetSites } from './landmarks/dorstreet.sites'
import { petarSites } from './landmarks/petar.sites'
import { drapsinSites } from './landmarks/drapsin.sites'
import { spojSites } from './landmarks/spoj.sites'
import { dusanSites } from './landmarks/dusan.sites'
import { kolarSites } from './landmarks/kolar.sites'
import { pressSites } from './landmarks/press.sites'
import { nusicSites } from './landmarks/nusic.sites'
import { francuskaSites } from './landmarks/francuska.sites'
import { pupinSites } from './landmarks/pupin.sites'
import { blok30Sites } from './landmarks/blok30.sites'
import { yubcSites } from './landmarks/yubc.sites'
import { kaplariSites } from './landmarks/kaplari.sites'
import { vracarSites } from './landmarks/vracar.sites'
import { kalenicSites } from './landmarks/kalenic.sites'
import { marakanaSites } from './landmarks/marakana.sites'
import { partizanSites } from './landmarks/partizan.sites'
import { sajamSites } from './landmarks/sajam.sites'
import { grobljeSites } from './landmarks/groblje.sites'
import { zeleniSites } from './landmarks/zeleni.sites'
import { tehnickiSites } from './landmarks/tehnicki.sites'
import { konakSites } from './landmarks/konak.sites'
import { pijaceSites } from './landmarks/pijace.sites'
import { tasmajdanSites } from './landmarks/tasmajdan.sites'
import { autokomandaSites } from './landmarks/autokomanda.sites'
import { dorcolSites } from './landmarks/dorcol.sites'
import { vozdovacSites } from './landmarks/vozdovac.sites'
import { medakovicSites } from './landmarks/medakovic.sites'
import { royalSites } from './landmarks/royal.sites'
import { airportSites } from './landmarks/airport.sites'
import { graySites } from './landmarks/gray.sites'
import { bulevarSites } from './landmarks/bulevar.sites'
import { eastSites } from './landmarks/terazije-east.sites'
import { savskiSites } from './landmarks/savski.sites'
import { noviSites } from './landmarks/novi.sites'
import { slavijaEastSites } from './landmarks/slavija-east.sites'
import { slavijaNwSites } from './landmarks/slavija-nw.sites'
import { slavijaNeSites } from './landmarks/slavija-ne.sites'
import { slavijaSwSites } from './landmarks/slavija-sw.sites'
import { hramSites } from './landmarks/hram.sites'
import { fortSites } from './landmarks/fort.sites'
import { nemanjinaSites } from './landmarks/nemanjina.sites'
import { maderaSites } from './landmarks/madera.sites'
import { waterfrontSites } from './landmarks/waterfront.sites'
import { skadarlijaSites } from './landmarks/skadarlija.sites'
import { banjicaSites } from './landmarks/banjica.sites'
import { rakovicaSites } from './landmarks/rakovica.sites'
import { istokSites } from './landmarks/istok.sites'
import { dedinjeSites } from './landmarks/dedinje.sites'
import { banovoSites } from './landmarks/banovo.sites'
import { jgdSites } from './landmarks/jgd.sites'
import { jgsSites } from './landmarks/jgs.sites'
import { jgwSites } from './landmarks/jgw.sites'
import { blokSites } from './landmarks/blok.sites'
import { zemunSites } from './landmarks/zemun.sites'
import { site, type Landmark } from './landmarks/runtime'
export type { Landmark } from './landmarks/runtime'

export const landmarks: Landmark[] = [
  ...oldTownSites,
  ...savaHillsSites,
  ...zemunSites,
  ...west65Sites,
  ...noviEastSites,
  ...noviWestSites,
  ...noviCenterSites,
  ...vasinaSites,
  ...dorstreetSites,
  ...petarSites,
  ...drapsinSites,
  ...spojSites,
  ...dusanSites,
  ...kolarSites,
  ...pressSites,
  ...nusicSites,
  ...francuskaSites,
  ...pupinSites,
  ...blok30Sites,
  ...yubcSites,
  ...kaplariSites,
  ...istokSites,
  ...rakovicaSites,
  ...banjicaSites,
  ...dedinjeSites,
  ...banovoSites,
  ...blokSites,
  ...jgdSites,
  ...jgsSites,
  ...jgwSites,
  ...vozdovacSites,
  ...medakovicSites,
  ...vracarSites,
  ...kalenicSites,
  ...marakanaSites,
  ...partizanSites,
  ...sajamSites,
  ...grobljeSites,
  ...zeleniSites,
  ...tehnickiSites,
  ...konakSites,
  ...pijaceSites,
  ...tasmajdanSites,
  ...autokomandaSites,
  ...dorcolSites,
  ...skadarlijaSites,
  ...waterfrontSites,
  ...maderaSites,
  ...nemanjinaSites,
  ...fortSites,
  ...hramSites,
  ...slavijaSwSites,
  ...slavijaNeSites,
  ...slavijaNwSites,
  ...slavijaEastSites,
  ...noviSites,
  ...savskiSites,
  ...eastSites,
  ...bulevarSites,
  ...royalSites,
  ...airportSites,
  ...graySites,
  // Entries are paired with a baked local mesh and original OSM way/negative relation ids.
  site("parliament", "Dom Narodne skupštine", 467.95, -187.21, 226, [-15463164,859211556,859211557,1230652916,1230652917,1230652918,1230652919,1232169866,1232206956]),
  site("posta", "Glavna pošta", 583.16, -71.66, 205, [-8889429]),
  site("sava", "Hram Svetog Save", 726.0, 1328.63, 295, [89808919,629585691,629587847,629587848,1150667352,1150667354,1150700475,1150700476]),
  site("marko", "Crkva Svetog Marka", 709.74, -53.54, 222, [113034470]),
  site("kula", "Kula Beograd", -1051.38, 505.74, 285, [670824807,933848543,933848544]),
  site("genex", "Zapadna kapija Beograda", -4352.79, -1145.65, 298, [108096435,236016370,722738378,809281974,809281975,809281976,809281977,809281978,809281979,809281980]),
  site("beogradjanka", "Beograđanka", 290.74, 312.75, 230, [31804563,1242262189]),
  site("usce1", "Kula Ušće 1", -1815.79, -704.54, 262, [27705962]),
  site("usce2", "Kula Ušće 2", -1723.12, -642.97, 262, [669787192]),
  site("moskva", "Hotel Moskva", 40.29, -321.12, 182, [-3973864]),
  site("terazije", "Terazijska česma", 40.7, -362.34, 96, [393255582]),
  site("slavija", "Fontana na Slaviji", 498.74, 835.63, 220, [551332158]),
  site("sahat", "Sahat kapija i kula", -737.05, -1460.39, 180, [518868353,967197274]),
  site("muzej", "Narodni muzej Srbije", -26.65, -752.9, 194, [23067279]),
  site("mihailo", "Spomenik knezu Mihailu", 6.26, -716.73, 131, [392952280]),
  site("pozoriste", "Narodno pozorište u Beogradu", 82.54, -781.47, 215, [39701812]),
  site("albanija", "Palata Albanija", -1.31, -574.29, 186, [169469883]),
  site("balkan", "Hotel Balkan", 2.87, -401.81, 161, [393501870]),
  site("igumanov", "Palata Igumanov", 156.74, -250.73, 172, [391994937]),
]
