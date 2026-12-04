// Screenshots of the demo page at 1440 and 390 px (docs/screenshots/). Starts its own Vite server.
// Needs a Chromium for Playwright: `npx playwright install chromium`.
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { createServer } from "vite";

const root = fileURLToPath(new URL(".", import.meta.url));
const out = fileURLToPath(new URL("../docs/screenshots/", import.meta.url));
await mkdir(out, { recursive: true });

const server = await createServer({ root, server: { host: "127.0.0.1", port: 5173, strictPort: true } });
await server.listen();
const browser = await chromium.launch();
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    await page.goto("http://127.0.0.1:5173/", { waitUntil: "networkidle" });
    await page.waitForSelector(".zplot svg");
    await page.screenshot({ path: `${out}demo-${width}.png`, fullPage: true });
    await page.close();
  }
} finally {
  await browser.close();
  await server.close();
}
