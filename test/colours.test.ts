// Colours exist only as tokens (ADR 0001 § Token contract): scans src/**/*.ts(x) AND styles/data-ui.css.
// Fails on hex, rgb()/hsl()/oklch(), gradients and named colours, and on color-mix() unless every colour argument is
// a contract var(--token) or `transparent`. The system colour `Canvas` is allowed (see the ADR). Failures read file:line.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const CONTRACT = [
  "--primary", "--ink-strong", "--ink", "--ink-muted", "--line", "--line-strong", "--series-current",
  "--series-prior-fill", "--series-prior-line", "--series-older", "--success", "--warning", "--chart-select",
];

// A hex colour after `:`, `=`, a quote, `(` or a space, but not an anchor (`href="#add"`).
const HEX = /(?<!href=["']?)(?<=[:=("'`\s,])#[0-9a-fA-F]{3,8}\b/;
const FUNCTIONS = /\b(rgba?|hsla?|oklch|oklab|lab|lch|hwb)\(|gradient\(/;
const NAMES = "white|black|red|green|blue|gray|grey|orange|yellow|purple|pink|brown|cyan|magenta|navy|teal|silver";
// `color: red`, `background="red"`, `fill: "white"` ...
const NAMED_PROP = new RegExp(
  `(color|background|border|fill|stroke|outline)[\\w-]*['"]?\\s*[:=]\\s*["'{]?\\s*["']?(${NAMES})\\b`, "i");
// Shorthand with a colour word in a quoted or declared value: `border: 1px solid red`, `boxShadow: "0 0 2px black"`.
const NAMED_VALUE = new RegExp(
  `(color|background|border|fill|stroke|outline|shadow)[^\\n]*[\\s"'](${NAMES})\\b(?![-\\w(])`, "i");

const tsFiles = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? tsFiles(join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [join(dir, e.name)] : []);
const SOURCES = [...tsFiles("src"), "styles/data-ui.css"];

/** The text with block comments blanked (line numbers kept), for CSS where the header documents the contract. */
const blankComments = (text: string) => text.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));

function lines(file: string): { n: number; text: string }[] {
  const raw = readFileSync(file, "utf8");
  if (file.endsWith(".css")) return blankComments(raw).split("\n").map((t, i) => ({ n: i + 1, text: t }));
  // TypeScript: whole-line comments are prose, not code («fill ... grey» in a doc comment is no colour).
  return raw.split("\n").map((t, i) => ({ n: i + 1, text: /^\s*(\/\/|\/\*|\*)/.test(t) ? "" : t }));
}

const at = (file: string, n: number, text: string) => `${file}:${n}: ${text.trim().slice(0, 120)}`;

export function literalOffenders(file: string): string[] {
  return lines(file).flatMap(({ n, text }) =>
    [HEX, FUNCTIONS, NAMED_PROP, NAMED_VALUE].some((re) => re.test(text)) ? [at(file, n, text)] : []);
}

/** Arguments of every `color-mix(...)` in `text`, with the line they start on. */
function colorMixes(text: string): { n: number; args: string[] }[] {
  const found: { n: number; args: string[] }[] = [];
  for (const m of text.matchAll(/color-mix\(/g)) {
    let depth = 1;
    let i = m.index! + m[0].length;
    const start = i;
    const args: string[] = [];
    let from = i;
    for (; i < text.length && depth > 0; i++) {
      if (text[i] === "(") depth++;
      else if (text[i] === ")") depth--;
      else if (text[i] === "," && depth === 1) { args.push(text.slice(from, i)); from = i + 1; }
    }
    args.push(text.slice(from, i - 1));
    found.push({ n: text.slice(0, start).split("\n").length, args: args.slice(1) }); // drop «in srgb»
  }
  return found;
}

export function colorMixOffenders(file: string): string[] {
  const text = lines(file).map((l) => l.text).join("\n");
  const row = (n: number) => at(file, n, text.split("\n")[n - 1]);
  return colorMixes(text).flatMap(({ n, args }) => {
    const bad = args.some((a) => {
      const colour = a.trim().replace(/\s+\d+(\.\d+)?%$/, "");
      const token = /^var\((--[\w-]+)\)$/.exec(colour)?.[1];
      return !(colour === "transparent" || (token && CONTRACT.includes(token)));
    });
    return bad ? [row(n)] : [];
  });
}

describe("colours exist only as tokens (src and styles)", () => {
  it("scans the TypeScript source and the stylesheet", () => {
    expect(SOURCES).toContain("styles/data-ui.css");
    expect(SOURCES.some((f) => f.endsWith("Chip.tsx"))).toBe(true);
  });

  it("no hex, rgb/hsl function, gradient or named colour", () => {
    expect(SOURCES.flatMap(literalOffenders)).toEqual([]);
  });

  it("color-mix() mixes only contract tokens and transparent", () => {
    expect(SOURCES.flatMap(colorMixOffenders)).toEqual([]);
  });

  it("the system colour Canvas is a stylesheet matter: never in TypeScript", () => {
    const offenders = tsFiles("src").flatMap((f) => lines(f).filter((l) => /\bCanvas\b/.test(l.text))
      .map((l) => at(f, l.n, l.text)));
    expect(offenders).toEqual([]);
  });
});

describe("the scanner catches what it must", () => {
  const run = (re: RegExp[], s: string) => re.some((r) => r.test(s));
  it("hex, named, functions and shorthand", () => {
    expect(run([HEX], 'style={{ color: "#ff0000" }}')).toBe(true);
    expect(run([NAMED_PROP], 'style={{ background: "red" }}')).toBe(true);
    expect(run([NAMED_VALUE], "border: 1px solid red;")).toBe(true);
    expect(run([FUNCTIONS], "color: rgba(0, 0, 0, .5)")).toBe(true);
    expect(run([FUNCTIONS], "background: linear-gradient(red, blue)")).toBe(true);
    expect(run([HEX, FUNCTIONS, NAMED_PROP, NAMED_VALUE], "border-top: 2px solid var(--series-prior-line);")).toBe(false);
  });
});
