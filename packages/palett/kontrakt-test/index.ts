// `@nettsmed/palett/kontrakt-test`: reglene som holder ⌘K felles, som vitest-tester i hver app.
//
//   // test/palett-kontrakt.test.ts
//   import { palettKontrakt } from "@nettsmed/palett/kontrakt-test";
//   palettKontrakt({ ui: ["app", "components"], css: ["app/globals.css"] });
//
// Bare for tester, i Node. Stiene er relative til mappen testene kjøres fra.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/** Variablene `palett.css` leser uten reserveverdi. Appen må definere hver av dem. */
export const PALETT_TOKENS = [
  "--ink-strong", "--ink-muted", "--line", "--line-strong", "--primary", "--warning", "--danger", "--palett-flate", "--palett-overlay",
] as const;

export interface PalettKontraktOppsett {
  /** Mapper (eller filer) med appens .ts og .tsx. */
  ui: readonly string[];
  /** Stilarkene som definerer variablene. */
  css: readonly string[];
  /** Filer som får ha en egen søkedialog, med grunn i en kommentar der den står. Skal helst være tom. */
  unntak?: readonly string[];
}

const filer = (sti: string): string[] =>
  statSync(sti).isFile()
    ? [sti]
    : readdirSync(sti, { withFileTypes: true }).flatMap((e) =>
        e.name === "node_modules" || e.name.startsWith(".next") ? [] : e.isDirectory() ? filer(join(sti, e.name)) : /(?<!\.(test|spec))\.tsx?$/.test(e.name) ? [join(sti, e.name)] : []);

const utenKommentarer = (s: string): string => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

/** Variabler appen ikke har definert. */
export function manglendeTokens(css: readonly string[]): string[] {
  const alt = css.map((f) => utenKommentarer(readFileSync(f, "utf8"))).join("\n");
  return PALETT_TOKENS.filter((t) => !new RegExp(`(^|[{;\\s])${t}\\s*:`).test(alt));
}

/** Er dette en søkedialog? Et felt som styrer en trefliste, inne i en dialog, eller et bibliotek som lager en. `[role=…]` er en CSS-velger, ikke et felt. */
export function erEgenPalett(kode: string): boolean {
  const s = utenKommentarer(kode);
  if (/from\s+["'](cmdk|kbar)["']/.test(s)) return true;
  const felt = /(?<!\[)role=\{?["']combobox["']|(?<!\[)aria-autocomplete=/.test(s);
  const liste = /(?<!\[)role=\{?["']listbox["']/.test(s);
  const dialog = /<dialog[\s>]|(?<!\[)role=\{?["']dialog["']|aria-modal=|<\w*Dialog\w*[.\s>]/.test(s);
  return felt && liste && dialog;
}

/** Filene i appen som tegner en egen ⌘K. */
export function egnePaletter({ ui, unntak = [] }: Pick<PalettKontraktOppsett, "ui" | "unntak">): string[] {
  const norm = (f: string): string => f.split("\\").join("/").replace(/^\.\//, "");
  const tillatt = new Set(unntak.map(norm));
  return [...new Set(ui.flatMap(filer).map(norm))].filter((f) => !tillatt.has(f) && erEgenPalett(readFileSync(f, "utf8"))).sort();
}

export function palettKontrakt(oppsett: PalettKontraktOppsett): void {
  describe("felles ⌘K (@nettsmed/palett)", () => {
    it("stiene i oppsettet finnes", () => {
      expect([...oppsett.ui, ...oppsett.css, ...(oppsett.unntak ?? [])].filter((s) => !existsSync(s))).toEqual([]);
    });
    it("appen definerer alle variablene palett.css leser", () => {
      expect(manglendeTokens(oppsett.css)).toEqual([]);
    });
    it("ingen egen ⌘K: det som mangler, legges til i @nettsmed/palett", () => {
      expect(egnePaletter(oppsett)).toEqual([]);
    });
  });
}
