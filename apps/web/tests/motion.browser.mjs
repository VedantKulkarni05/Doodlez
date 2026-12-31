/** Motion, touch, reduced-motion and asynchronous feedback geometry. */
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const env = globalThis.process.env;
const { chromium } = await import(pathToFileURL(env.PLAYWRIGHT_MODULE).href);
const base = env.DOODLEZ_WEB_URL ?? "http://127.0.0.1:3000/";
const browser = await chromium.launch({ headless: true });
const errors = [];
const boxEqual = (a, b) => {
  assert.ok(a && b);
  for (const key of ["x", "y", "width", "height"]) assert.ok(Math.abs(a[key] - b[key]) <= 1, `Unexpected layout shift: ${key}`);
};
const transform = (locator) => locator.evaluate((element) => globalThis.getComputedStyle(element).transform);
const watch = (page) => {
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
};

try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "no-preference", colorScheme: "light" });
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const page = await context.newPage();
  watch(page);
  for (const [route, cardSelector] of [["", ".featured-card"], ["stickers/", ".explorer-card"]]) {
    await page.goto(new globalThis.URL(route, base).href, { waitUntil: "networkidle" });
    const card = page.locator(cardSelector).first();
    await card.scrollIntoViewIfNeeded();
    const image = card.locator("img:visible");
    const before = await card.boundingBox();
    await card.hover();
    await page.waitForFunction((selector) => {
      const image = globalThis.document.querySelector(`${selector} img:not(.dark-only)`);
      return image && globalThis.getComputedStyle(image).transform !== "none";
    }, cardSelector);
    boxEqual(before, await card.boundingBox());
    await page.mouse.move(0, 0);
    await card.hover();
    await page.mouse.move(0, 0);
    await page.waitForFunction((selector) => globalThis.getComputedStyle(globalThis.document.querySelector(`${selector} img:not(.dark-only)`)).transform === "none", cardSelector);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await card.hover();
    assert.equal(await transform(image), "none");
    assert.equal(await image.evaluate((el) => globalThis.getComputedStyle(el).transitionDuration), "0s");
    await page.emulateMedia({ reducedMotion: "no-preference" });
  }
  await page.goto(base, { waitUntil: "networkidle" });
  const copy = page.getByRole("button", { name: "Copy JSX", exact: true });
  await copy.scrollIntoViewIfNeeded();
  const beforeCopy = await copy.boundingBox();
  await copy.click();
  const copied = page.getByRole("button", { name: "JSX copied", exact: true });
  await copied.waitFor();
  await page.mouse.move(0, 0);
  await page.waitForFunction(() => [...globalThis.document.querySelectorAll(".code-copy-button")].every((el) => globalThis.getComputedStyle(el).transform === "none"));
  boxEqual(beforeCopy, await copied.boundingBox());
  await page.goto(new globalThis.URL("stickers/", base).href, { waitUntil: "networkidle" });
  const search = page.getByRole("searchbox", { name: "Search all stickers" });
  const beforeSearch = await search.boundingBox();
  await search.fill("coffee");
  boxEqual(beforeSearch, await search.boundingBox());
  await page.getByRole("button", { name: "Clear sticker search" }).click();
  boxEqual(beforeSearch, await search.boundingBox());

  const touch = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, colorScheme: "light" });
  const phone = await touch.newPage();
  watch(phone);
  await phone.goto(new globalThis.URL("stickers/", base).href, { waitUntil: "networkidle" });
  const phoneImage = phone.locator(".explorer-card").first().locator("img:visible");
  assert.equal(await phoneImage.evaluate((el) => globalThis.getComputedStyle(el).transitionDuration), "0s");
  assert.equal(await transform(phoneImage), "none");
  await phone.emulateMedia({ reducedMotion: "reduce" });
  await phone.goto(base, { waitUntil: "networkidle" });
  assert.equal(await phone.locator(".hero-art-rocket").evaluate((el) => globalThis.getComputedStyle(el).animationName), "none");
  assert.deepEqual(errors, []);
  globalThis.console.log("PASS stationary hit areas, interruptible hover, reduced motion, touch gating, and stable copy/search controls");
} finally {
  await browser.close();
}
