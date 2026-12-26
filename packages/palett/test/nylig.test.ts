import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { lagNylig, nyligGruppe } from "../src";
import type { NyligPost } from "../src";

const post = (id: string, ekstra: Partial<NyligPost> = {}): NyligPost => ({ type: "side", id, tittel: `Side ${id}`, href: `/${id}`, ...ekstra });
beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe("lagNylig", () => {
  it("sist åpnet står først, en post står bare én gang, og taket holdes", () => {
    const n = lagNylig({ nokkel: "a", tak: 3 });
    for (const id of ["1", "2", "3", "1", "4"]) n.registrer(post(id));
    expect(n.les().map((p) => p.id)).toEqual(["4", "1", "3"]);
  });
  it("samme id i en annen type er en annen post", () => {
    const n = lagNylig({ nokkel: "a" });
    n.registrer(post("1"));
    n.registrer(post("1", { type: "oppgave" }));
    expect(n.les()).toHaveLength(2);
  });
  it("hver nøkkel har sin liste, og tom() glemmer bare sin egen", () => {
    const [a, b] = [lagNylig({ nokkel: "a" }), lagNylig({ nokkel: "b" })];
    a.registrer(post("1"));
    b.registrer(post("2"));
    a.tom();
    expect(a.les()).toEqual([]);
    expect(b.les().map((p) => p.id)).toEqual(["2"]);
  });
  it("blokkert lagring: ingenting kastes, og lista er bare posten selv", () => {
    for (const m of ["getItem", "setItem", "removeItem"] as const) vi.spyOn(Storage.prototype, m).mockImplementation(() => { throw new Error("blokkert"); });
    const n = lagNylig({ nokkel: "a" });
    expect(n.les()).toEqual([]);
    expect(n.registrer(post("1")).map((p) => p.id)).toEqual(["1"]);
    expect(() => n.tom()).not.toThrow();
  });
  it.each(["{", "null", "{}", '[1,null,{"id":"x"}]'])("ødelagt lagring (%s) gir en tom liste", (raa) => {
    localStorage.setItem("a", raa);
    expect(lagNylig({ nokkel: "a" }).les()).toEqual([]);
  });
  it.each(["https://eksempel.no", "//eksempel.no", "/\\eksempel.no", "javascript:alert(1)", "side"])("adressen %s huskes ikke og leses ikke", (href) => {
    const n = lagNylig({ nokkel: "a" });
    expect(n.registrer(post("1", { href }))).toEqual([]);
    localStorage.setItem("a", JSON.stringify([post("1", { href })]));
    expect(n.les()).toEqual([]);
  });
});

describe("nyligGruppe", () => {
  it("vises bare før brukeren skriver", () => {
    expect(nyligGruppe([post("1")], "a")).toBeNull();
    expect(nyligGruppe([], "")).toBeNull();
    expect(nyligGruppe([post("1", { undertekst: "u" })], "")?.rader).toEqual([{ id: "nylig:side:1", tittel: "Side 1", undertekst: "u", href: "/1", ikon: "side" }]);
  });
});
