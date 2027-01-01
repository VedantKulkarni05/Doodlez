/** Full static route/viewport sweep plus cold-load layout stability sampling. */
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { watchBrowserErrors } from "./browser-errors.mjs";

const env = globalThis.process.env;
const { chromium } = await import(pathToFileURL(env.PLAYWRIGHT_MODULE).href);
const base = env.DOODLEZ_WEB_URL ?? "http://127.0.0.1:3000/";
const evidence = env.DOODLEZ_QA_EVIDENCE;
const items = JSON.parse(readFileSync(new globalThis.URL("../src/lib/explorer-catalog.json", import.meta.url)));
const routes = ["", "stickers/", ...items.map(({ slug }) => `stickers/${slug}/`), "docs/",
  ...["installation", "usage", "customization", "interactions", "accessibility", "svg-png", "license"].map((slug) => `docs/${slug}/`)];
assert.equal(routes.length, 62, "The public route sweep must include all 62 routes");
const samples = ["", "stickers/", "stickers/coffee/", "docs/interactions/"];
const coldRoutes = env.DOODLEZ_SLOW_QA === "1" ? routes : samples;
const browser = await chromium.launch({ headless: true });
const errors = [];
const report = [];
const watch = (page) => {
  watchBrowserErrors(page, errors);
};

async function measurePage(page, route, width) {
  const response = await page.goto(new globalThis.URL(route, base).href, { waitUntil: "networkidle" });
  assert.equal(response.status(), 200, route);
  await page.evaluate(() => globalThis.document.fonts.ready);
  assert.equal(await page.getByRole("heading", { level: 1 }).count(), 1, route);
  assert.ok(await page.evaluate(() => globalThis.document.documentElement.scrollWidth <= globalThis.innerWidth + 1), `Overflow: ${route || "/"} at ${width}px`);
  assert.ok(await page.title(), route);
  const status = await page.evaluate(() => [...globalThis.document.images].filter((image) => image.checkVisibility() && image.complete).every((image) => image.naturalWidth > 0));
  assert.ok(status, `Broken visible loaded image: ${route}`);
}

try {
  // Every route at the requested responsive widths, alternating OS themes.
  for (const [index, width] of [320, 375, 768, 1024, 1440].entries()) {
    const colorScheme = index % 2 === 0 ? "dark" : "light";
    const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme, reducedMotion: "reduce" });
    const page = await context.newPage();
    watch(page);
    for (const route of routes) {
      await measurePage(page, route, width);
      assert.equal(await page.evaluate(() => globalThis.getComputedStyle(globalThis.document.documentElement).colorScheme), colorScheme);
    }
    await context.close();
    globalThis.console.log(`PASS ${routes.length} routes at ${width}px / ${colorScheme}`);
  }

  // Cold-cache, throttled loads at both widths. CLS is a session-window score,
  // not a field Core Web Vitals claim. Optional full slow sweep via env flag.
  for (const width of [375, 1440]) {
    for (const route of coldRoutes) {
      const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: width === 375 ? "light" : "dark", reducedMotion: "reduce" });
      const page = await context.newPage();
      watch(page);
      await page.addInitScript(() => {
        globalThis.__doodlezShifts = [];
        new globalThis.PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (!entry.hadRecentInput) globalThis.__doodlezShifts.push({
              t: entry.startTime, score: entry.value,
              sources: entry.sources.map(({ node }) => node?.id || node?.tagName || "unknown"),
            });
          }
        }).observe({ type: "layout-shift", buffered: true });
      });
      const cdp = await context.newCDPSession(page);
      await cdp.send("Network.enable");
      await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
      await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 562.5, downloadThroughput: 180000, uploadThroughput: 84375 });
      if (width === 390) await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      await measurePage(page, route, width);
      await page.waitForTimeout(1000);
      const shifts = await page.evaluate(() => globalThis.__doodlezShifts);
      let start = 0, previous = 0, sum = 0, cls = 0;
      for (const { t, score } of shifts) {
        if (t - previous >= 1000 || t - start > 5000) { start = t; sum = 0; }
        sum += score; previous = t; cls = Math.max(cls, sum);
      }
      report.push({ route: `/${route}`, width, cls, shifts });
      if (evidence) {
        writeFileSync(join(evidence, "layout-shifts.json"), JSON.stringify(report, null, 2));
        if (samples.includes(route)) await page.screenshot({ path: join(evidence, `layout-${route.replaceAll("/", "-") || "home"}-${width}.png`) });
      }
      assert.ok(cls <= 0.1, `Lab CLS ${cls.toFixed(3)} exceeds 0.1: /${route} at ${width}px`);
      await context.close();
    }
  }
  assert.deepEqual(errors, []);
  const context = await browser.newContext({ viewport: { width: 320, height: 800 } });
  const page = await context.newPage();
  const missing = await page.goto(new globalThis.URL("stickers/doodlez-unknown-asset/", base).href);
  assert.equal(missing.status(), 404);
  await page.getByRole("heading", { name: "Page not found" }).waitFor();
  await page.getByRole("link", { name: "Browse all stickers" }).click();
  await page.waitForURL("**/stickers/");
  assert.equal(await page.locator(".explorer-card").count(), 52);
  await page.goto(base, { waitUntil: "networkidle" });
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content", exact: true });
  assert.ok(await skip.evaluate((el) => el === globalThis.document.activeElement), "Skip link is first keyboard stop");
  await page.keyboard.press("Enter");
  assert.equal(await page.evaluate(() => globalThis.document.activeElement.id), "main-content");
  await context.close();
  globalThis.console.log(`PASS ${report.length} cold-load layout samples, static 404 and recovery navigation`);
} finally {
  await browser.close();
}
