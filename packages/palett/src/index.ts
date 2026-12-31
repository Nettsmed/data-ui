// @nettsmed/palett: én ⌘K for alle appene. Vinduet, tastene, rangeringen og «Nylig».
export { Palett, PALETT_TELEFON_BREDDE, type PalettProps } from "./Palett";
export { usePalettSnarvei, useModifikator, useTelefon } from "./kroker";
export {
  PALETT_TAK, antallTreff, elementNokkel, erPalettSnarvei, flatListe, flytt, likeIder, markertIndeks, modEnterRad,
  type PalettElement, type PalettGruppe, type PalettRad,
} from "./modell";
export { NYLIG_GRUPPE_ID, NYLIG_TAK, lagNylig, leggFremst, nyligGruppe, type Nylig, type NyligPost } from "./nylig";
export { FUZZY_MIN, avstandEn, norm, poeng, ranger, sokeord, type Soketekst } from "./rangering";
export { TEKSTER, type PalettTekster } from "./tekster";
