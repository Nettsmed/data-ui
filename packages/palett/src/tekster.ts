/** Alt paletten sier selv. Appen kan bytte ut enkelttekster med `tekster`. */
export interface PalettTekster {
  /** Navnet på vinduet, og overskriften på mobil. */
  tittel: string;
  /** Navnet på feltet for skjermlesere. */
  feltnavn: string;
  plassholder: string;
  treffliste: string;
  lukk: string;
  /** Ingen treff, og ingenting skrevet. */
  tomtFelt: string;
  ingenTreff: (sporring: string) => string;
  laster: string;
  antall: (n: number) => string;
  flere: (n: number) => string;
  seAlle: (n: number) => string;
  hintNaviger: string;
  hintApne: string;
  hintNyFane: string;
  hintLukk: string;
}

export const TEKSTER: PalettTekster = {
  tittel: "Søk",
  feltnavn: "Søk i plattformen",
  plassholder: "Søk eller skriv en kommando …",
  treffliste: "Treff",
  lukk: "Lukk søk",
  tomtFelt: "Skriv for å søke.",
  ingenTreff: (q) => `Ingen treff på «${q}»`,
  laster: "Søker …",
  antall: (n) => (n === 1 ? "1 treff" : `${n} treff`),
  flere: (n) => `${n} flere`,
  seAlle: (n) => `Se alle ${n}`,
  hintNaviger: "naviger",
  hintApne: "åpne",
  hintNyFane: "ny fane",
  hintLukk: "lukk",
};
