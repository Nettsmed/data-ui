// Rangeringen i ⌘K: rene funksjoner.
import { describe, expect, it } from "vitest";
import { avstandEn, norm, poeng, ranger, sokeord } from "../src/rangering";

describe("sokeord", () => {
  it("deler på mellomrom, små bokstaver, tomme ord forsvinner", () => {
    expect(sokeord("  Nordvik   FIKEN ")).toEqual(["nordvik", "fiken"]);
    expect(sokeord("")).toEqual([]);
  });
  it("norsk store/små bokstaver: Ø og Å", () => {
    expect(norm("ÅSEN Ørland")).toBe("åsen ørland");
  });
});

describe("poeng: trinn per ord, snitt over ordene", () => {
  const e = { tittel: "Nordvik Norge", undertekst: "nordvik.no", ord: "wordpress 923456789" };
  it("eksakt > prefiks > ordstart > delstreng > undertekst > søkeord", () => {
    const p = (q: string): number => poeng({ tittel: "Nordvik Norge", undertekst: "kontor.example", ord: "ekstra" }, q);
    expect(poeng({ tittel: "Nordvik" }, "nordvik")).toBeGreaterThan(p("nordvik"));
    expect(p("nordvik")).toBeGreaterThan(p("norge"));
    expect(p("norge")).toBeGreaterThan(p("ordvik"));
    expect(p("ordvik")).toBeGreaterThan(p("kontor"));
    expect(p("kontor")).toBeGreaterThan(p("ekstra"));
    expect(p("ekstra")).toBeGreaterThan(0);
  });
  it("hvert ord må treffe: et bomskudd forkaster elementet (AND)", () => {
    expect(poeng(e, "nordvik fiken")).toBe(-1);
    expect(poeng(e, "nordvik wordpress")).toBeGreaterThan(0);
  });
  it("rekkefølgen på ordene er likegyldig", () => {
    expect(poeng(e, "norge nordvik")).toBeGreaterThan(0);
    expect(poeng(e, "wordpress nordvik")).toBe(poeng(e, "nordvik wordpress"));
  });
  it("tomt søk passer alt med poeng 0", () => {
    expect(poeng(e, "")).toBe(0);
    expect(poeng(e, "   ")).toBe(0);
  });
  it("søkeord (orgnr) treffer, men bare som delstreng i det usynlige feltet", () => {
    expect(poeng(e, "923456789")).toBeGreaterThan(0);
  });
  it("ord etter punktum og bindestrek teller som ordstart", () => {
    expect(poeng({ tittel: "min-side.eksempel.no" }, "eksempel")).toBeGreaterThan(poeng({ tittel: "xeksempel.no" }, "eksempel"));
  });
});

describe("skrivefeil tolereres bare som siste utvei", () => {
  it("avstandEn: én innsetting, sletting eller erstatning", () => {
    expect(avstandEn("norda", "nordaa")).toBe(true);
    expect(avstandEn("norda", "nord")).toBe(true);
    expect(avstandEn("norda", "norga")).toBe(true);
    expect(avstandEn("norda", "noxxa")).toBe(false);
    expect(avstandEn("norda", "nordaxx")).toBe(false);
  });
  it("«fjordkirkn» finner Fjordkirken, men scorer under et eksakt treff", () => {
    const fuzzy = poeng({ tittel: "Fjordkirken" }, "fjordkirkn");
    expect(fuzzy).toBeGreaterThan(0);
    expect(fuzzy).toBeLessThan(poeng({ tittel: "Fjordkirken" }, "fjord"));
  });
  it("én skrivefeil i ett av flere ord finner raden likevel", () => {
    expect(poeng({ tittel: "Søknad om vårleir", undertekst: "Solvik" }, "solvik vårlier")).toBe(-1); // to bokstaver byttet er to feil
    expect(poeng({ tittel: "Søknad om vårleir", undertekst: "Solvik" }, "solvik vårleirr")).toBeGreaterThan(0);
  });
  it("under fire tegn gir ingen toleranse: «sla» treffer ikke «slo»", () => {
    expect(poeng({ tittel: "slo" }, "sla")).toBe(-1);
  });
  it("skrivefeil mot de usynlige søkeordene tolereres ikke", () => {
    expect(poeng({ tittel: "Kunde", ord: "wordpress" }, "wordpres")).toBeGreaterThan(0); // delstreng er ikke skrivefeil
    expect(poeng({ tittel: "Kunde", ord: "wordpress" }, "wordprexs")).toBe(-1);
  });
});

describe("ranger", () => {
  const rader = ["Zeta Kirke", "Alfa Kirke", "Kirke Alfa", "Annet"].map((tittel) => ({ tittel }));
  it("beste først, stabil ved likt poeng (kildens rekkefølge)", () => {
    expect(ranger(rader, "kirke", (r) => r).map((r) => r.tittel)).toEqual(["Kirke Alfa", "Zeta Kirke", "Alfa Kirke"]);
  });
  it("tomt søk gir alt i kildens rekkefølge", () => {
    expect(ranger(rader, "", (r) => r).map((r) => r.tittel)).toEqual(["Zeta Kirke", "Alfa Kirke", "Kirke Alfa", "Annet"]);
  });
  it("ingen treff gir tom liste", () => {
    expect(ranger(rader, "zzz", (r) => r)).toEqual([]);
  });
});
