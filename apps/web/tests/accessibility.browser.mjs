/** Optional automated accessibility audit; supply a locally installed axe-core script. */
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const env = globalThis.process.env;
assert.ok(env.PLAYWRIGHT_MODULE && env.AXE_CORE_PATH, "Set PLAYWRIGHT_MODULE and AXE_CORE_PATH");
const { chromium } = await import(pathToFileURL(env.PLAYWRIGHT_MODULE).href);
const base = env.DOODLEZ_WEB_URL ?? "http://127.0.0.1:3000/";
const catalog = JSON.parse(readFileSync(new globalThis.URL("../src/lib/explorer-catalog.json", import.meta.url)));
const docs = ["docs/", ...["installation", "usage", "customization", "interactions", "accessibility", "svg-png", "license"].map((slug) => `docs/${slug}/`)];
const routes = ["", "stickers/", ...catalog.map(({ slug }) => `stickers/${slug}/`), ...docs];
const report = [];
const browser = await chromium.launch({ headless: true });

try {
  for (const [width, colorScheme, selected] of [
    [1440, "light", routes],
    [390, "dark", ["", "stickers/", "stickers/coffee/", ...docs]],
  ]) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme, reducedMotion: "reduce" });
    try {
      const page = await context.newPage();
      for (const route of selected) {
        const response = await page.goto(new globalThis.URL(route, base).href, { waitUntil: "networkidle" });
        assert.equal(response.status(), 200, route);
        await page.evaluate(() => globalThis.document.fonts.ready);
        await page.addScriptTag({ path: env.AXE_CORE_PATH });
        const result = await page.evaluate(async () => {
          const { violations, testEngine } = await globalThis.axe.run();
          return {
            version: testEngine.version,
            violations: violations.map(({ id, impact, nodes }) => ({
              id, impact, targets: nodes.map(({ target }) => target),
            })),
          };
        });
        report.push({ route: `/${route}`, width, colorScheme, ...result });
      }
    } finally {
      await context.close();
    }
  }
} finally {
  if (env.DOODLEZ_QA_EVIDENCE) writeFileSync(join(env.DOODLEZ_QA_EVIDENCE, "axe-results.json"), JSON.stringify(report, null, 2));
  await browser.close();
}
const failed = report.filter(({ violations }) => violations.length);
if (failed.length) globalThis.console.error(JSON.stringify(failed, null, 2));
assert.equal(failed.length, 0, "Automated accessibility violations found");
globalThis.console.log(`PASS ${report.length} axe scans (all public routes, mobile dark samples and all documentation routes)`);
