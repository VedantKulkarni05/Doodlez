/** Run against a fresh static preview using the existing compatibility Playwright. */
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { watchBrowserErrors } from "./browser-errors.mjs";

const env = globalThis.process.env;
if (!env.PLAYWRIGHT_MODULE) throw new Error("Set PLAYWRIGHT_MODULE to Playwright's absolute index.mjs path.");
const { chromium } = await import(pathToFileURL(env.PLAYWRIGHT_MODULE).href);
const base = env.DOODLEZ_WEB_URL ?? "http://127.0.0.1:3000/";
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: "light" });
const page = await context.newPage();
const errors = [];
watchBrowserErrors(page, errors);
// Observe actual Web Audio oscillator starts (not a mock player or DOM flag).
await page.addInitScript(() => {
  globalThis.__hoverOscillators = [];
  globalThis.__hoverEntry = 0;
  globalThis.document.addEventListener("pointerover", (event) => {
    const card = event.target.closest?.(".explorer-card");
    if (card && !card.contains(event.relatedTarget)) globalThis.__hoverEntry = globalThis.performance.now();
  }, true);
  const start = globalThis.OscillatorNode.prototype.start;
  globalThis.OscillatorNode.prototype.start = function (...args) {
    globalThis.__hoverOscillators.push(globalThis.performance.now());
    return start.apply(this, args);
  };
});

try {
  await page.goto(new globalThis.URL("stickers/", base).href, { waitUntil: "networkidle" });
  await page.getByRole("heading", { name: "Explore stickers", exact: true }).waitFor();
  const cards = page.locator(".explorer-card");
  assert.equal(await cards.count(), 52);
  const sound = page.getByRole("button", { name: "Hover sound", exact: true });
  assert.equal((await sound.innerText()).trim(), "Hover sound", "The visible toggle label must match its stable accessible name");
  assert.equal(await sound.getAttribute("aria-pressed"), "true");
  await cards.first().hover();
  await page.waitForTimeout(150);
  assert.equal(await page.evaluate(() => globalThis.__hoverOscillators.length), 0, "Hover before user activation must stay silent");
  await page.getByRole("heading", { name: "Explore stickers", exact: true }).click();
  assert.equal(await sound.getAttribute("aria-pressed"), "true");
  assert.equal((await sound.innerText()).trim(), "Hover sound", "Audio activation must not change the toggle's label");
  const beforeSound = await page.evaluate(() => globalThis.__hoverOscillators.length);
  await cards.first().hover();
  await page.waitForFunction((count) => globalThis.__hoverOscillators.length > count, beforeSound);
  const played = await page.evaluate((count) => ({
    onset: globalThis.__hoverOscillators[count] - globalThis.__hoverEntry,
    count: globalThis.__hoverOscillators.length,
  }), beforeSound);
  assert.ok(played.onset >= 45, `Hover audio began too early: ${played.onset}ms`);
  await page.waitForTimeout(400);
  assert.equal(await page.evaluate(() => globalThis.__hoverOscillators.length), played.count, "A stationary pointer must not replay the sound");
  await sound.click();
  assert.equal(await sound.getAttribute("aria-pressed"), "false");
  await cards.nth(1).hover();
  await page.waitForTimeout(150);
  assert.equal(await page.evaluate(() => globalThis.__hoverOscillators.length), played.count, "Muted hover must stay silent");
  await sound.click();
  assert.equal(await sound.getAttribute("aria-pressed"), "true");
  await cards.nth(1).hover();
  await page.waitForFunction((count) => globalThis.__hoverOscillators.length > count, played.count);
  await sound.click();
  assert.equal(await sound.getAttribute("aria-pressed"), "false");
  const search = page.getByRole("searchbox", { name: "Search all stickers" });
  await search.fill("coffee mug");
  await page.waitForURL("**/stickers/?q=coffee+mug");
  assert.equal(await cards.count(), 1);
  assert.match(await cards.first().innerText(), /Coffee/);
  await page.reload({ waitUntil: "networkidle" });
  assert.equal(await search.inputValue(), "coffee mug");
  assert.equal(await cards.count(), 1);
  // Navigating to the same route from the header also clears URL filters.
  await page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Stickers", exact: true }).click();
  await page.waitForURL("**/stickers/");
  await page.getByText("52 stickers", { exact: true }).waitFor();
  assert.equal(await search.inputValue(), "");
  await search.fill("coffee");
  await page.getByRole("button", { name: "Clear sticker search" }).click();
  await page.getByRole("button", { name: "Stickmen · 5", exact: true }).click();
  await page.waitForURL("**/stickers/?collection=stickmen");
  assert.equal(await cards.count(), 5);
  await page.goBack();
  await page.waitForURL("**/stickers/");
  assert.equal(await cards.count(), 52);
  await page.goForward();
  assert.equal(await cards.count(), 5);
  await search.fill("spaceship banana");
  await page.getByRole("heading", { name: "No stickers found" }).waitFor();
  const empty = await page.locator(".explorer-empty").boundingBox();
  const container = await page.locator(".explorer-page").boundingBox();
  assert.ok(empty && container && Math.abs(empty.x + empty.width / 2 - container.x - container.width / 2) <= 2, "Empty state is horizontally centered");
  await page.getByRole("button", { name: "Clear search and filters" }).click();
  await page.waitForURL("**/stickers/");
  assert.equal(await cards.count(), 52);
  assert.equal(await search.evaluate((element) => element === globalThis.document.activeElement), true);
  await page.getByRole("link", { name: /^Coffee/ }).click();
  await page.waitForURL("**/stickers/coffee/");
  await page.getByRole("heading", { name: "Coffee", exact: true }).waitFor();
  await page.goBack();
  await page.getByRole("heading", { name: "Explore stickers" }).waitFor();

  const appearance = page.getByRole("combobox", { name: "Appearance", exact: true });
  await appearance.selectOption("dark");
  const coding = page.getByRole("link", { name: /^Coding stickman/ });
  assert.match(await coding.locator("img:visible").getAttribute("src"), /coding-plain-dark\.svg$/);
  await appearance.selectOption("light");
  assert.match(await coding.locator("img:visible").getAttribute("src"), /coding-plain-light\.svg$/);
  for (const width of [1440, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    assert.ok(await page.evaluate(() => globalThis.document.documentElement.scrollWidth <= globalThis.innerWidth + 1), `Overflow at ${width}px`);
  }
  const collection = page.getByRole("combobox", { name: "Sticker collection" });
  await collection.selectOption("Mascots");
  await page.waitForURL("**/stickers/?collection=mascots");
  assert.equal(await cards.count(), 2);
  await collection.selectOption("All");
  assert.equal(await cards.count(), 52);
  for (const image of await page.locator(".explorer-card img:visible").all()) {
    await image.scrollIntoViewIfNeeded();
    await image.evaluate((element) => element.decode());
    assert.ok(await image.evaluate((element) => element.naturalWidth > 0));
  }
  const touch = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  try {
    const phone = await touch.newPage();
    await phone.goto(new globalThis.URL("stickers/", base).href, { waitUntil: "networkidle" });
    assert.equal(await phone.getByRole("button", { name: "Hover sound", exact: true }).count(), 0, "Hover-only sound control must be hidden on touch devices");
  } finally {
    await touch.close();
  }
  assert.deepEqual(errors, []);
  globalThis.console.log("PASS 52 cards, URL search/filter/refresh/back, collection counts, detail route, keyboard focus, light/dark and responsive explorer");
} finally {
  await browser.close();
}
