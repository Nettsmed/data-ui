// Kontrakttesten som holder ⌘K felles, prøvd på en app som følger reglene og en som ikke gjør det.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { PALETT_TOKENS, egnePaletter, erEgenPalett, manglendeTokens, palettKontrakt } from "../kontrakt-test";

palettKontrakt({ ui: ["fixtures/ren", "src/index.ts"], css: ["fixtures/ren/app.css"] });

describe("en app som bryter reglene", () => {
  it("egen dialog og bibliotek blir funnet, med filnavn", () => {
    expect(egnePaletter({ ui: ["fixtures"] })).toEqual(["fixtures/egen/bibliotek.tsx", "fixtures/egen/dialog.tsx"]);
  });
  it("et unntak gjelder bare filen det nevner", () => {
    expect(egnePaletter({ ui: ["fixtures"], unntak: ["./fixtures/egen/dialog.tsx"] })).toEqual(["fixtures/egen/bibliotek.tsx"]);
  });
  it("variabler som bare er brukt eller kommentert, regnes som udefinert", () => {
    expect(manglendeTokens(["fixtures/egen/mangler.css"])).toEqual(PALETT_TOKENS.filter((t) => t !== "--ink-strong"));
  });
  it("mønsteret kjenner igjen pakkens egen dialog, så det ville funnet en kopi av den", () => {
    expect(erEgenPalett(readFileSync("src/Palett.tsx", "utf8"))).toBe(true);
  });
});
