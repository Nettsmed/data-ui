// Modellen bak paletten: hvordan grupper med treff blir rader man kan gå i med tastaturet. Rene funksjoner, ingen DOM.
// Rekkefølgen på gruppene er appens. Her er bare visningen av dem: tak per gruppe, «+ n flere» og markeringen.

export interface PalettRad {
  /** Stabil nøkkel i hele svaret («app:123»). */
  readonly id: string;
  readonly tittel: string;
  readonly undertekst?: string;
  /** Kort tekst helt til høyre (ARR, status, frist). Er ferdig formatert av den som har tallet; paletten regner og formaterer ingenting. */
  readonly merke?: string;
  /** Navnet på ikonet. Appen tegner det (`ikon` på `Palett`); pakken har ingen egne ikoner for rader. */
  readonly ikon?: string;
  /** Adressen raden åpner. En handling har «#» og utføres av appen i `onVelg`. */
  readonly href: string;
  /** Åpnes i ny fane. */
  readonly ekstern?: boolean;
  /** En linje som forklarer raden, f.eks. det tolkningen ikke brukte. Vises under undertittelen. */
  readonly merknad?: string;
  /** Tastene som gjør det samme utenfor paletten (`["S"]`, `["⌘", "."]`), for handlinger. Vises til høyre i stedet for merket. */
  readonly snarvei?: readonly string[];
  /** Raden velges også av ⌘/Ctrl + Enter, uansett hvilken rad som er markert («Ny oppgave: …»). Teksten står i foten («ny oppgave»). */
  readonly modEnter?: string;
  /** Valget skriver noe (oppretter eller endrer). Paletten flytter aldri markeringen til en slik rad av seg selv når raden brukeren sto på blir borte. */
  readonly skriver?: boolean;
}

/** Raden som ⌘/Ctrl + Enter velger, hvis en gruppe har en. Den første vinner. */
export function modEnterRad(grupper: readonly PalettGruppe[]): PalettRad | undefined {
  for (const g of grupper) for (const r of g.rader) if (r.modEnter !== undefined) return r;
  return undefined;
}

export interface PalettGruppe {
  readonly id: string;
  readonly tittel: string;
  readonly rader: readonly PalettRad[];
  /** Antall treff totalt når `rader` er kuttet før de kom hit. Vises som «Se alle 31» når `flereHref` også er satt. */
  readonly totalt?: number;
  readonly flereHref?: string;
  /** Alle radene vises, uten «+ n flere»: handlingene på oppgaven er en kort, fast liste som brukeren skal se hele. */
  readonly utenTak?: boolean;
}

/** Høyst så mange rader per gruppe før «+ n flere», når appen ikke sier noe annet (`tak`). Kappingen er synlig: en gruppe som stopper på fem ser komplett ut og er det ikke. */
export const PALETT_TAK = 5;

export type PalettElement =
  | { readonly art: "rad"; readonly gruppe: string; readonly rad: PalettRad }
  | { readonly art: "flere"; readonly gruppe: string; readonly antall: number }
  | { readonly art: "alle"; readonly gruppe: string; readonly href: string; readonly totalt: number };

/** Gruppene som en flat liste i visningsrekkefølge. `utvidet` er gruppene brukeren har bedt om å se alle rader i. */
export function flatListe(grupper: readonly PalettGruppe[], utvidet: ReadonlySet<string>, tak: number = PALETT_TAK): PalettElement[] {
  const ut: PalettElement[] = [];
  for (const g of grupper) {
    if (g.rader.length === 0) continue;
    const vis = utvidet.has(g.id) || g.utenTak === true ? g.rader : g.rader.slice(0, tak);
    for (const rad of vis) ut.push({ art: "rad", gruppe: g.id, rad });
    if (vis.length < g.rader.length) ut.push({ art: "flere", gruppe: g.id, antall: g.rader.length - vis.length });
    else if (g.flereHref !== undefined && g.totalt !== undefined && g.totalt > g.rader.length) ut.push({ art: "alle", gruppe: g.id, href: g.flereHref, totalt: g.totalt });
  }
  return ut;
}

/** Stabil nøkkel for et element i lista, så markeringen kan følge det når andre rader settes inn eller fjernes. */
export function elementNokkel(el: PalettElement): string {
  return el.art === "rad" ? `rad:${el.rad.id}` : `${el.art}:${el.gruppe}`;
}

/**
 * Indeksen som er markert, eller -1 for ingen. `valgt` er nøkkelen til elementet brukeren flyttet markeringen til, `null` når den ikke er flyttet.
 * Uten flytting: `startMarkert` velger nøkkelen (eller `null` for ingen), ellers første treff. Er elementet borte etter en flytting, markeres første
 * som ikke skriver noe, aldri en skrivende rad — med mindre appen ba om den via `startMarkert`.
 */
export function markertIndeks(
  elementer: readonly PalettElement[],
  valgt: string | null,
  startMarkert?: (elementer: readonly PalettElement[]) => string | null,
): number {
  if (elementer.length === 0) return -1;
  if (valgt === null) {
    if (startMarkert === undefined) return 0;
    const start = startMarkert(elementer);
    if (start === null) return -1;
    return elementer.findIndex((el) => elementNokkel(el) === start);
  }
  const funnet = elementer.findIndex((el) => elementNokkel(el) === valgt);
  return funnet !== -1 ? funnet : elementer.findIndex((el) => el.art !== "rad" || el.rad.skriver !== true);
}

/** Neste indeks med wrap, som Spotlight. Tom liste gir 0. */
export function flytt(indeks: number, steg: 1 | -1, antall: number): number {
  return antall === 0 ? 0 : (indeks + steg + antall) % antall;
}

/** Antall treff: radene appen ga, ikke «+ n flere»-radene (leses opp av skjermlesere, så det må være tallet brukeren spør om). */
export function antallTreff(grupper: readonly PalettGruppe[]): number {
  return grupper.reduce((sum, g) => sum + g.rader.length, 0);
}

/** Er dette snarveien ⌘K / Ctrl+K? Aldri med Alt eller Shift, så DevTools-akkordene (⌘⌥I, Ctrl+Shift+K) aldri svelges. */
export function erPalettSnarvei(ev: { readonly key: string; readonly metaKey: boolean; readonly ctrlKey: boolean; readonly altKey: boolean; readonly shiftKey: boolean }): boolean {
  if (ev.altKey || ev.shiftKey) return false;
  if (!ev.metaKey && !ev.ctrlKey) return false;
  return ev.key.toLowerCase() === "k";
}

/** Id-er som står på mer enn én rad. React og markeringen trenger at de er unike i hele svaret; bruk den i appens egen test. */
export function likeIder(grupper: readonly PalettGruppe[]): string[] {
  const sett = new Set<string>();
  const like = new Set<string>();
  for (const id of grupper.flatMap((g) => g.rader.map((r) => r.id))) (sett.has(id) ? like : sett).add(id);
  return [...like];
}
