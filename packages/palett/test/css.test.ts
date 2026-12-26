// Stilarket: bare variabler, og nøyaktig de kontrakten lover.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PALETT_TOKENS } from "../kontrakt-test";

const css = readFileSync("styles/palett.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

describe("palett.css", () => {
  it("leser hver påkrevd variabel, og ingen andre uten reserveverdi", () => {
    const uten = new Set([...css.matchAll(/var\((--[\w-]+)\)/g)].map((m) => m[1]!));
    expect([...uten].sort()).toEqual([...PALETT_TOKENS].sort());
  });
  it("definerer ingen variabler og har ingen farger, gradienter eller versaler", () => {
    expect(css).not.toMatch(/(^|[{;])\s*--[\w-]+\s*:/m);
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b|\b(rgba?|hsla?|oklch)\(|gradient\(|text-transform/i);
  });
  it("hver regel gjelder bare paletten", () => {
    for (const m of css.matchAll(/^([.\w:[][^{@]*)\{/gm)) expect(m[1]).toContain(".palett");
  });
  it("hver klasse komponenten bruker, finnes i stilarket", () => {
    const kode = readFileSync("src/Palett.tsx", "utf8");
    const klasser = new Set([...kode.matchAll(/className="([^"]+)"/g)].flatMap((m) => m[1]!.split(" ")));
    expect([...klasser].filter((k) => !new RegExp(`\\.${k}(?![\\w-])`).test(css))).toEqual(["palett-tekst"].filter((k) => !css.includes(`.${k}`)));
  });
});
