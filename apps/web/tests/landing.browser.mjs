/**
 * Optional browser smoke test against a freshly built static preview.
 * Use the Playwright installation from examples/compatibility/run.sh --browser.
 * No browser dependencies are added to the website.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { watchBrowserErrors } from "./browser-errors.mjs";

const env = globalThis.process.env;
if (!env.PLAYWRIGHT_MODULE) throw new Error("Set PLAYWRIGHT_MODULE to the absolute path of Playwright's index.mjs.");
const { chromium } = await import(pathToFileURL(env.PLAYWRIGHT_MODULE).href);
const url = env.DOODLEZ_WEB_URL ?? "http://127.0.0.1:3000/";
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: "light", acceptDownloads: true });
const page = await context.newPage();
const errors = [];
watchBrowserErrors(page, errors);

async function checkAppearanceSpacing(appearance) {
  const style = await appearance.evaluate((element) => {
    const select = globalThis.getComputedStyle(element);
    const chevron = globalThis.getComputedStyle(element.parentElement, "::after");
    return { appearance: select.appearance, padding: select.paddingRight, inset: chevron.insetInlineEnd, pointerEvents: chevron.pointerEvents };
  });
  assert.deepEqual(style, { appearance: "none", padding: "34px", inset: "14px", pointerEvents: "none" });
}

try {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto(url, { waitUntil: "networkidle" });
  await page.getByRole("heading", { name: "Explore the stickers" }).waitFor();
  await page.getByRole("heading", { name: "Made for the things you build" }).waitFor();
  await page.getByRole("heading", { name: "Add Doodlez Bits to your project" }).waitFor();
  assert.equal(await page.locator(".footer-privacy").count(), 0);
  assert.equal(await page.locator('footer a[href*="analytics/privacy-policy"]').count(), 0);
  assert.equal(await page.locator(".featured-card").count(), 6);
  await page.getByRole("button", { name: "Stickmen", exact: true }).click();
  assert.equal(await page.locator(".featured-card").count(), 1);
  assert.equal(await page.getByRole("button", { name: "Sticker", exact: true }).count(), 0);
  await page.getByRole("button", { name: "All", exact: true }).click();
  const search = page.getByRole("searchbox", { name: "Search featured stickers" });
  await search.fill("coffee mug");
  assert.equal(await page.locator(".featured-card").count(), 1);
  await search.fill("NOT_A_STICKER");
  await page.getByRole("heading", { name: "No matching stickers" }).waitFor();
  const emptyImage = page.locator(".gallery-empty img:visible");
  assert.match(await emptyImage.getAttribute("src"), /thinking-plain-(light|dark)\.svg$/);
  await emptyImage.evaluate((element) => element.decode());
  await page.getByRole("button", { name: "Clear filters" }).click();
  assert.equal(await page.locator(".featured-card").count(), 6);
  await page.getByRole("button", { name: "Plain", exact: true }).click();
  const appearance = page.getByRole("combobox", { name: "Appearance", exact: true });
  await checkAppearanceSpacing(appearance);
  await page.emulateMedia({ forcedColors: "active" });
  assert.equal(await appearance.evaluate((element) => globalThis.getComputedStyle(element).appearance), "auto");
  assert.equal(await appearance.evaluate((element) => globalThis.getComputedStyle(element.parentElement, "::after").display), "none");
  await page.emulateMedia({ forcedColors: "none" });
  await appearance.selectOption("dark");
  const download = page.getByRole("link", { name: "Download SVG", exact: true });
  assert.equal(await download.getAttribute("href"), "/featured/coffee-plain-dark.svg");
  await page.getByRole("button", { name: "Copy JSX", exact: true }).click();
  await page.getByRole("button", { name: "JSX copied", exact: true }).waitFor();
  const clipboard = await page.evaluate(() => globalThis.navigator.clipboard.readText());
  assert.match(clipboard, /<Coffee size=\{120\} variant="plain" theme="dark" \/>/);
  const pendingDownload = page.waitForEvent("download");
  await download.click();
  const file = await pendingDownload;
  assert.equal(file.suggestedFilename(), "coffee-plain-dark.svg");
  assert.deepEqual(readFileSync(await file.path()), readFileSync(new globalThis.URL("../public/featured/coffee-plain-dark.svg", import.meta.url)));
  await appearance.selectOption("system");
  await page.emulateMedia({ colorScheme: "light" });
  assert.equal(await download.getAttribute("href"), "/featured/coffee-plain-light.svg");
  await page.emulateMedia({ colorScheme: "dark" });
  assert.equal(await download.getAttribute("href"), "/featured/coffee-plain-dark.svg");

  for (const width of [1440, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    assert.ok(await page.evaluate(() => globalThis.document.documentElement.scrollWidth <= globalThis.innerWidth + 1), `Horizontal overflow at ${width}px`);
    for (const image of await page.locator("img:visible").all()) {
      await image.scrollIntoViewIfNeeded();
      await image.evaluate((element) => element.decode());
      assert.ok(await image.evaluate((element) => element.naturalWidth > 0), "Visible image failed to load");
    }
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByText("Menu", { exact: true }).click();
  await page.getByRole("navigation", { name: "Mobile navigation" }).waitFor();
  await checkAppearanceSpacing(appearance);
  await appearance.selectOption("light");
  assert.equal(await appearance.inputValue(), "light");
  await appearance.selectOption("system");
  await page.keyboard.press("Escape");
  assert.equal(await page.locator(".mobile-navigation").getAttribute("open"), null);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "Sticker", exact: true }).click();
  assert.equal(await download.getAttribute("href"), "/featured/coffee-sticker.svg");
  // Simulate a denied clipboard after checking the native success path.
  await page.evaluate(() => Object.defineProperty(globalThis.navigator, "clipboard", {
    configurable: true,
    value: { writeText: () => Promise.reject(new Error("denied")) },
  }));
  await page.getByRole("button", { name: "Copy JSX", exact: true }).click();
  await page.getByText("Clipboard unavailable. Select and copy the code manually.").waitFor();
  assert.match(await page.locator(".manual-code").innerText(), /<Coffee size=\{120\} variant="sticker" theme="dark" \/>/);
  assert.ok(await page.evaluate(() => globalThis.document.documentElement.scrollWidth <= globalThis.innerWidth + 1), "Manual fallback overflow");
  assert.deepEqual(errors, []);
  globalThis.console.log("PASS landing sections, search/filter/empty state, theme, clipboard, exact download, responsive widths, images and mobile disclosure");
} finally {
  await browser.close();
}
