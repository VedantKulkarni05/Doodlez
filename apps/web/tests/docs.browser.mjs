/** Optional real-browser smoke against web:build output; reuse Phase 6 Playwright cache. */
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";

const env = globalThis.process.env;
if (!env.PLAYWRIGHT_MODULE) throw new Error("Set PLAYWRIGHT_MODULE to Playwright's absolute index.mjs path.");
const { chromium } = await import(pathToFileURL(env.PLAYWRIGHT_MODULE).href);
const base = env.DOODLEZ_WEB_URL ?? "http://127.0.0.1:3000/";
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: "light" });
const page = await context.newPage();
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });

const topics = [
  ["Getting started", ""], ["Installation", "installation"], ["Usage", "usage"],
  ["Customization", "customization"], ["Interactions", "interactions"],
  ["Accessibility", "accessibility"], ["SVG & PNG", "svg-png"], ["License", "license"],
];

try {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto(base, { waitUntil: "networkidle" });
  await page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Docs", exact: true }).click();
  await page.waitForURL("**/docs/");
  await page.getByRole("heading", { name: "Getting started", exact: true }).waitFor();
  const pm = page.getByRole("group", { name: "Package manager" });
  assert.equal(await pm.getByRole("button", { name: "npm", exact: true }).getAttribute("aria-pressed"), "true");
  for (const [manager, command] of [["pnpm", "pnpm add doodlez-bits"], ["yarn", "yarn add doodlez-bits"], ["npm", "npm install doodlez-bits"]]) {
    await pm.getByRole("button", { name: manager, exact: true }).click();
    assert.equal(await pm.getByRole("button", { name: manager, exact: true }).getAttribute("aria-pressed"), "true");
    assert.equal(await page.locator(".docs-install-panel pre").innerText(), command);
    await page.getByRole("button", { name: `Copy ${manager} install command`, exact: true }).click();
    await page.getByRole("button", { name: `${manager} install command copied`, exact: true }).waitFor();
    assert.equal(await page.evaluate(() => globalThis.navigator.clipboard.readText()), command);
  }
  for (const [name, slug] of topics) {
    await page.getByRole("navigation", { name: "Documentation topics" }).getByRole("link", { name, exact: true }).click();
    await page.waitForURL(slug ? `**/docs/${slug}/` : "**/docs/");
    await page.getByRole("heading", { name, exact: true, level: 1 }).waitFor();
    assert.equal(await page.getByRole("navigation", { name: "Documentation topics" }).getByRole("link", { name, exact: true }).getAttribute("aria-current"), "page");
    const sections = page.getByRole("navigation", { name: "On this page" }).getByRole("link");
    for (const section of await sections.all()) {
      const href = await section.getAttribute("href");
      assert.equal(await page.locator(href).count(), 1);
    }
    for (const width of [1440, 1024, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 900 });
      assert.equal(await page.getByRole("complementary", { name: "Documentation sidebar", exact: true }).count(), width > 760 ? 1 : 0);
      assert.equal(await page.getByRole("complementary", { name: "Page contents sidebar", exact: true }).count(), width > 1080 ? 1 : 0);
      assert.ok(await page.evaluate(() => globalThis.document.documentElement.scrollWidth <= globalThis.innerWidth + 1), `Overflow: ${name} at ${width}px`);
    }
    await page.setViewportSize({ width: 1440, height: 900 });
  }
  await page.goto(new globalThis.URL("docs/interactions/", base).href);
  const pop = page.locator(".docs-effect-grid [data-doodlez-effect=pop]");
  await pop.hover();
  await page.waitForFunction(() => globalThis.getComputedStyle(globalThis.document.querySelector(".docs-effect-grid [data-doodlez-effect=pop] > .doodlez-art")).transform !== "none");
  await page.emulateMedia({ reducedMotion: "reduce" });
  assert.equal(await pop.locator(".doodlez-art").evaluate((element) => globalThis.getComputedStyle(element).transform), "none");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator(".docs-mobile-nav summary").click();
  await page.getByRole("navigation", { name: "Documentation topics" }).getByRole("link", { name: "Getting started" }).click();
  await page.waitForURL("**/docs/");
  assert.equal(await page.locator(".docs-mobile-nav").getAttribute("open"), null);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.evaluate(() => Object.defineProperty(globalThis.navigator, "clipboard", { configurable: true, value: { writeText: () => Promise.reject(new Error("denied")) } }));
  await page.getByRole("button", { name: "Copy npm install command", exact: true }).click();
  await page.getByText("Clipboard unavailable. Select and copy the code manually.").waitFor();
  assert.equal(await page.locator(".docs-install-panel pre").innerText(), "npm install doodlez-bits");
  assert.deepEqual(errors, []);
  globalThis.console.log("PASS documentation topics, links, clipboard commands/fallback, responsive layout, motion preview and mobile disclosure");
} finally {
  await browser.close();
}
