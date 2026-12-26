// Screenshots of the demo page at 1440 and 390 px (docs/screenshots/). Starts its own Vite server.
// Needs a Chromium for Playwright: `npx playwright install chromium`, or set CHROMIUM_PATH.
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { createServer } from "vite";

const root = fileURLToPath(new URL(".", import.meta.url));
const out = fileURLToPath(new URL("../docs/screenshots/", import.meta.url));
await mkdir(out, { recursive: true });

const server = await createServer({ root, server: { host: "127.0.0.1", port: 5173, strictPort: true } });
await server.listen();
// CHROMIUM_PATH: a preinstalled Chromium when Playwright's own download is missing (cloud sessions).
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    await page.goto("http://127.0.0.1:5173/", { waitUntil: "networkidle" });
    await page.waitForSelector(".zplot svg");
    await page.waitForSelector(".lplot-list svg");
    await page.screenshot({ path: `${out}demo-${width}.png`, fullPage: true });
    // ListChart alone, per theme (AR-1167).
    for (const theme of ["light", "dark"]) {
      await page.locator(`[data-theme="${theme}"] .list-demo`).screenshot({ path: `${out}listchart-${width}-${theme}.png` });
    }
    await page.close();
  }
} finally {
  await browser.close();
  await server.close();
}
