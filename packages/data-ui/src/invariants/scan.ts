// Scanners shared by `designInvariants` and this package's own tests. Every finding is a `Hit`; `show(hit)` reads
// «file:line: text» so a failing test names the spot. Test-only: runs under vitest in Node.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";

export type Hit = { file: string; line: number; text: string };
export type Line = { n: number; text: string };

export const show = (h: Hit) => `${h.file}:${h.line}: ${h.text.trim().slice(0, 120)}`;

/** The path as the repo writes it: relative to the working directory, with forward slashes. */
export const rel = (f: string) => relative(process.cwd(), resolve(f)).split("\\").join("/");

/** Every `.ts`/`.tsx` file under `path` (a directory or one file), sorted, as repo-relative paths. */
export function tsFiles(path: string): string[] {
  if (!existsSync(path)) return [];
  if (statSync(path).isFile()) return /\.tsx?$/.test(path) ? [rel(path)] : [];
  return readdirSync(path, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name)).flatMap((e) =>
    e.isDirectory() ? tsFiles(join(path, e.name)) : /\.tsx?$/.test(e.name) ? [rel(join(path, e.name))] : []);
}

/** One hit per configured path that does not exist: a typo must not read as «nothing to scan, all clear». */
export const missingPaths = (paths: string[]): Hit[] => paths.filter((p) => !existsSync(p))
  .map((p) => ({ file: rel(p), line: 0, text: `ui path does not exist: ${p}` }));

const blank = (s: string) => s.replace(/[^\n]/g, " ");

/** CSS with comments blanked and, optionally, custom-property declarations blanked (tokens are where values live). */
export function cssText(file: string, withoutTokens: boolean): string {
  const text = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, blank);
  // Only a declaration inside a block (after `{`, `;` or at a line start) is a custom property: `.a--b:hover` is not.
  return withoutTokens
    ? text.replace(/(^|[{;])(\s*)(--[\w-]+\s*:[^;{}]*)/gm, (_, a: string, b: string, d: string) => a + b + blank(d))
    : text;
}

/** Code lines of a file. Whole-line comments in TypeScript are prose and read as empty (line numbers are kept). */
export function lines(file: string, withoutTokens = false): Line[] {
  if (file.endsWith(".css")) return cssText(file, withoutTokens).split("\n").map((text, i) => ({ n: i + 1, text }));
  return readFileSync(file, "utf8").split("\n")
    .map((text, i) => ({ n: i + 1, text: /^\s*(\/\/|\/\*|\*)/.test(text) ? "" : text }));
}

/** Lines of `file` matching `re`. */
export function hits(file: string, re: RegExp, withoutTokens = false): Hit[] {
  return lines(file, withoutTokens).filter((l) => re.test(l.text)).map((l) => ({ file, line: l.n, text: l.text }));
}

/** Leaf CSS rules (`selector { body }`, also inside @media) with the line each declaration body starts on. */
export function cssRules(file: string): { selector: string; body: string; line: number }[] {
  const text = cssText(file, false);
  return [...text.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => {
    const bodyAt = m.index! + m[0].indexOf("{") + 1;
    return { selector: m[1]!.trim(), body: m[2] ?? "", line: text.slice(0, bodyAt).split("\n").length };
  });
}

// ---- colours ---------------------------------------------------------------------------------------------------

// A hex colour after `:`, `=`, a quote, `(` or a space, but not an anchor (`href="#add"`).
export const HEX = /(?<!href=["']?)(?<=[:=("'`\s,])#[0-9a-fA-F]{3,8}\b/;
export const FUNCTIONS = /\b(rgba?|hsla?|oklch|oklab|lab|lch|hwb)\(|gradient\(/;
const NAMES = "white|black|red|green|blue|gray|grey|orange|yellow|purple|pink|brown|cyan|magenta|navy|teal|silver";
// `color: red`, `background="red"`, `fill: "white"` ...
export const NAMED_PROP = new RegExp(
  `(color|background|border|fill|stroke|outline)[\\w-]*['"]?\\s*[:=]\\s*["'{]?\\s*["']?(${NAMES})\\b`, "i");
// Shorthand with a colour word in a quoted or declared value: `border: 1px solid red`, `boxShadow: "0 0 2px black"`.
export const NAMED_VALUE = new RegExp(
  `(color|background|border|fill|stroke|outline|shadow)[^\\n]*[\\s"'](${NAMES})\\b(?![-\\w(])`, "i");

export function literalOffenders(file: string, withoutTokens = false): Hit[] {
  const colour = [HEX, FUNCTIONS, NAMED_PROP, NAMED_VALUE];
  return lines(file, withoutTokens).filter((l) => colour.some((re) => re.test(l.text)))
    .map((l) => ({ file, line: l.n, text: l.text }));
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

/** `color-mix()` calls that mix anything but `transparent` and a token. `tokens` null: any `var(--token)` will do. */
export function colorMixOffenders(file: string, tokens: string[] | null, withoutTokens = false): Hit[] {
  const rows = lines(file, withoutTokens);
  const text = rows.map((l) => l.text).join("\n");
  return colorMixes(text).flatMap(({ n, args }) => {
    const bad = args.some((a) => {
      const colour = a.trim().replace(/\s+\d+(\.\d+)?%$/, "");
      const token = /^var\((--[\w-]+)\)$/.exec(colour)?.[1];
      return !(colour === "transparent" || (token && (tokens === null || tokens.includes(token))));
    });
    return bad ? [{ file, line: n, text: rows[n - 1]!.text }] : [];
  });
}

// ---- allow lists -----------------------------------------------------------------------------------------------

const globRe = (glob: string) => new RegExp(`^${glob.replace(/[.+^${}()|[\]\\]/g, "\\$&")
  .replace(/\*\*/g, "\0").replace(/\*/g, "[^/]*").replace(/\0/g, ".*")}$`);

/** An allow entry is a file glob (`src/components/Chart.tsx`, `src/legacy/**`) or `file:line`. */
export function allowed(h: Hit, entries: string[] = []): boolean {
  return entries.some((e) => {
    const at = /^(.*):(\d+)$/.exec(e);
    return at ? globRe(at[1]!).test(h.file) && Number(at[2]) === h.line : globRe(e).test(h.file);
  });
}
