// Rangeringen i ⌘K: rene funksjoner over tekstfeltene til et element. Ingen DOM, ingen React, så de virker også på tjeneren.
//   - hvert søkeord må treffe, i hvilken som helst rekkefølge, og et bomskudd forkaster elementet: «havbris drift» er to krav, ikke én delstreng;
//   - trinnene (eksakt > prefiks > ordstart > delstreng i tittel > undertekst > søkeord) gjelder per ord, og gjennomsnittet teller, ikke summen;
//   - skrivefeil tolereres bare som siste utvei: minst fire tegn, avstand én, bare mot hele ord i tittel og undertekst, og scorer under alle andre treff.

export interface Soketekst {
  /** Tittelen brukeren ser. Veier tyngst. */
  readonly tittel: string;
  /** Underteksten brukeren ser (domene, kunde). */
  readonly undertekst?: string;
  /** Usynlige søkeord (orgnr, teknologi, produkt). Svakere enn tittel og undertekst, og aldri med i skrivefeilvarianten. */
  readonly ord?: string;
}

export const norm = (s: string): string => s.normalize("NFC").toLocaleLowerCase("nb-NO");

/** Søkeordene: små bokstaver, delt på mellomrom. */
export const sokeord = (q: string): string[] => norm(q).split(/\s+/).filter((o) => o !== "");

/** Helord i en tekst (alt som ikke er bokstav eller tall skiller). Unicode-bevisst: `\b` regner æ, ø og å som ordgrense. */
const helord = (s: string): string[] => s.split(/[^\p{L}\p{N}]+/u).filter((o) => o !== "");

/** Sant hvis `a` kan bli `b` med én innsetting, sletting eller erstatning. */
export function avstandEn(a: string, b: string): boolean {
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > 1) return false;
  let i = 0;
  let j = 0;
  let avvik = 0;
  while (i < la && j < lb) {
    if (a.charAt(i) === b.charAt(j)) {
      i++;
      j++;
      continue;
    }
    if (++avvik > 1) return false;
    if (la > lb) i++;
    else if (lb > la) j++;
    else {
      i++;
      j++;
    }
  }
  return avvik + (la - i) + (lb - j) <= 1;
}

/** Færre tegn enn dette gir ingen skrivefeiltoleranse: «sla» skal ikke treffe «slo». */
export const FUZZY_MIN = 4;

interface Felt {
  readonly t: string;
  readonly s: string;
  readonly k: string;
}

function ordPoeng(f: Felt, o: string): number {
  if (f.t === o) return 100;
  if (f.t.startsWith(o)) return 80;
  if (f.t.includes(` ${o}`) || f.t.includes(`.${o}`) || f.t.includes(`-${o}`)) return 60;
  if (f.t.includes(o)) return 45;
  if (f.s.includes(o)) return 30;
  if (f.k.includes(o)) return 15;
  if (o.length >= FUZZY_MIN && [...helord(f.t), ...helord(f.s)].some((h) => avstandEn(o, h))) return 5;
  return -1;
}

/** Poengsum for et element mot et søk, eller -1 når minst ett ord ikke treffer. Tomt søk gir 0 (alt passer). */
export function poeng(e: Soketekst, q: string): number {
  const ord = sokeord(q);
  if (ord.length === 0) return 0;
  const f: Felt = { t: norm(e.tittel), s: norm(e.undertekst ?? ""), k: norm(e.ord ?? "") };
  let sum = 0;
  for (const o of ord) {
    const p = ordPoeng(f, o);
    if (p < 0) return -1;
    sum += p;
  }
  // Snitt, ikke sum: ellers slår to svake treff ett perfekt, bare fordi det ble spurt om to ord. Hele frasen sammenhengende i tittelen er likevel sterkere.
  let snitt = sum / ord.length;
  if (ord.length > 1 && f.t.includes(ord.join(" "))) snitt += 10;
  return snitt;
}

/** Elementene som treffer, best først. Like gode beholder opprinnelig rekkefølge (stabil), så en sortert kilde (navn) gir forutsigbare treff. */
export function ranger<T>(elementer: readonly T[], q: string, tekst: (e: T) => Soketekst): T[] {
  const treff: { e: T; p: number; i: number }[] = [];
  elementer.forEach((e, i) => {
    const p = poeng(tekst(e), q);
    if (p >= 0) treff.push({ e, p, i });
  });
  treff.sort((a, b) => b.p - a.p || a.i - b.i);
  return treff.map((x) => x.e);
}
