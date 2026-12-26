// «Nylig»: det siste brukeren åpnet, vist før hen skriver. Lagres i nettleseren under en nøkkel appen velger. Lista er en bekvemmelighet, ikke data:
// hver lesing og skriving tåler blokkert lagring, og en rad gir ingen tilgang. Siden den åpner, må selv sjekke hva brukeren får se.
//
// Appen avgjør hva som huskes. Personnavn og annet som ikke skal ligge i en nettleser, registreres ikke. Bruk en nøkkel per bruker, og `tom()` ved utlogging.
import type { PalettGruppe, PalettRad } from "./modell";

export interface NyligPost {
  /** Hva slags post det er («oppgave», «side»). Blir også navnet på ikonet. */
  readonly type: string;
  /** Stabil nøkkel innen typen. */
  readonly id: string;
  readonly tittel: string;
  readonly undertekst?: string;
  /** En sti i appen («/oppgaver/12»). Andre adresser forkastes. */
  readonly href: string;
}

export interface Nylig {
  les: () => NyligPost[];
  /** Legger posten fremst og gir lista som nå gjelder (uten lagring: bare posten selv). */
  registrer: (post: NyligPost) => NyligPost[];
  /** Glemmer alt, f.eks. ved utlogging. */
  tom: () => void;
}

export const NYLIG_TAK = 5;
export const NYLIG_GRUPPE_ID = "nylig";

const tekst = (x: unknown): x is string => typeof x === "string" && x !== "";
/** Bare en sti på samme nettsted: «//vert» og «/\vert» leses av nettleseren som en annen vert. */
const egenSti = (x: unknown): x is string => tekst(x) && /^\/(?![/\\])/.test(x);

function gyldig(x: unknown): x is NyligPost {
  if (typeof x !== "object" || x === null) return false;
  const p = x as Record<string, unknown>;
  return tekst(p["type"]) && tekst(p["id"]) && tekst(p["tittel"]) && egenSti(p["href"]) && (p["undertekst"] === undefined || typeof p["undertekst"] === "string");
}

/** Posten fremst; en tidligere post med samme type og id fjernes, så den står bare én gang. */
export function leggFremst(liste: readonly NyligPost[], post: NyligPost, tak: number = NYLIG_TAK): NyligPost[] {
  return [post, ...liste.filter((p) => !(p.type === post.type && p.id === post.id))].slice(0, tak);
}

export function lagNylig({ nokkel, tak = NYLIG_TAK }: { nokkel: string; tak?: number }): Nylig {
  const les = (): NyligPost[] => {
    try {
      const data: unknown = JSON.parse(localStorage.getItem(nokkel) ?? "[]");
      return Array.isArray(data) ? data.filter(gyldig).slice(0, tak) : [];
    } catch {
      return [];
    }
  };
  return {
    les,
    registrer: (post) => {
      if (!gyldig(post)) return les();
      const ny = leggFremst(les(), post, tak);
      try {
        localStorage.setItem(nokkel, JSON.stringify(ny));
      } catch {
        // Blokkert eller full lagring: lista huskes ikke til neste gang.
      }
      return ny;
    },
    tom: () => {
      try {
        localStorage.removeItem(nokkel);
      } catch {
        // Ingen lagring, ingenting å glemme.
      }
    },
  };
}

/** Gruppen «Nylig», bare før brukeren skriver. Rekkefølgen er lagringens: sist åpnet øverst. */
export function nyligGruppe(poster: readonly NyligPost[], sporring: string, tittel = "Nylig"): PalettGruppe | null {
  if (sporring.trim() !== "" || poster.length === 0) return null;
  const rader = poster.map((p): PalettRad => ({
    id: `${NYLIG_GRUPPE_ID}:${p.type}:${p.id}`, tittel: p.tittel, href: p.href, ikon: p.type, ...(p.undertekst ? { undertekst: p.undertekst } : {}),
  }));
  return { id: NYLIG_GRUPPE_ID, tittel, rader, utenTak: true };
}
