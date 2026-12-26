// Screenshots of every demo state at 1440 and 390 px (docs/screenshots/), and a few checks only a real browser can do.
// Needs a Chromium for Playwright: `npx playwright install chromium`, or set CHROMIUM_PATH.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { createServer } from "vite";

const root = fileURLToPath(new URL(".", import.meta.url));
const out = fileURLToPath(new URL("../docs/screenshots/", import.meta.url));
await mkdir(out, { recursive: true });
const server = await createServer({ root, server: { host: "127.0.0.1", port: 5174, strictPort: true } });
await server.listen();
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const url = "http://127.0.0.1:5174/";
const valgt = (page) => page.locator('[role="option"][aria-selected="true"]').textContent();
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 844 } });
    const feil = [];
    page.on("console", (m) => { if (["error", "warning"].includes(m.type())) feil.push(m.text()); });
    page.on("pageerror", (e) => feil.push(String(e)));
    for (const tema of ["nettsmed", "ltu"]) {
      for (const tilstand of ["tom", "treff", "laster", "feil", "ingen"]) {
        await page.goto(`${url}?tema=${tema}&tilstand=${tilstand}`, { waitUntil: "networkidle" });
        await page.waitForSelector("dialog.palett[open]");
        await page.waitForTimeout(200);
        await page.screenshot({ path: `${out}${tema}-${tilstand}-${width}.png` });
      }
    }
    await page.goto(`${url}?tema=mork&tilstand=treff`, { waitUntil: "networkidle" });
    await page.waitForTimeout(200);
    await page.screenshot({ path: `${out}mork-treff-${width}.png` });

    // Open with the keys, move, choose, and get the focus back.
    await page.goto(url, { waitUntil: "networkidle" });
    const knapp = page.getByRole("button", { name: "Søk", exact: true });
    await knapp.focus();
    await page.keyboard.press("Control+k");
    const felt = page.getByRole("combobox");
    assert(await felt.evaluate((e) => e === document.activeElement), "the field has focus");
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press("Tab");
      assert(await page.evaluate(() => document.activeElement === document.body || document.activeElement.closest("dialog") !== null), "Tab stays inside");
    }
    await felt.focus();
    const forste = await valgt(page);
    await page.keyboard.press("ArrowDown");
    assert.notEqual(await valgt(page), forste);
    await page.keyboard.press("Escape");
    assert.equal(await page.locator("dialog").count(), 0);
    assert(await knapp.evaluate((e) => e === document.activeElement), "focus is back on the button");
    // The panel and the last row are inside the screen, and nothing scrolls sideways.
    await knapp.click();
    await felt.fill("e");
    await page.keyboard.press("End");
    const boks = await page.locator('[role="option"][aria-selected="true"]').boundingBox();
    assert(boks.y >= 0 && boks.y + boks.height <= 844, "the marked row is visible");
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "no sideways scroll");
    if (width === 390) {
      const f = await page.locator(".palett-felt").boundingBox();
      assert(f.y > 700, "the field is at the foot on a phone");
      assert((await page.getByRole("button", { name: "Lukk søk" }).boundingBox()).width >= 44, "✕ is a full touch target");
    }
    await page.getByRole("option", { name: /Kunder/ }).click();
    assert.match(await page.locator("main [role=status]").textContent(), /Kunder/);
    assert.deepEqual(feil, []);
    await page.close();
  }
  console.log("screenshots written, browser checks passed");
} finally {
  await browser.close();
  await server.close();
}
