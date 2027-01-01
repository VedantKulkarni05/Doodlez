/** Motion, touch, reduced-motion and asynchronous feedback geometry. */
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { watchBrowserErrors } from "./browser-errors.mjs";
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

try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "no-preference", colorScheme: "light" });
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const page = await context.newPage();
  watchBrowserErrors(page, errors);
  await page.goto(base, { waitUntil: "networkidle" });
  await page.waitForFunction(() => globalThis.document.documentElement.classList.contains("lenis"));
  const lenisOptions = await page.evaluate(() => {
    const links = [...globalThis.document.querySelectorAll('a[href^="#"]')];
    return {
      scrollBehavior: globalThis.getComputedStyle(globalThis.document.documentElement).scrollBehavior,
      internalAnchorCount: links.length,
    };
  });
  assert.ok(lenisOptions.internalAnchorCount > 0, "The site should expose anchors for Lenis navigation");
  assert.notEqual(lenisOptions.scrollBehavior, "smooth", "Native CSS smooth scrolling must not run a second scroll engine");
  const heroPieces = page.locator(".hero-art-piece:visible");
  assert.equal(await heroPieces.count(), 6);
  const heroTimings = await heroPieces.evaluateAll((elements) => elements.map((element) => {
    const style = globalThis.getComputedStyle(element);
    return { name: style.animationName, delay: style.animationDelay, count: style.animationIterationCount };
  }));
  assert.ok(heroTimings.every(({ name, count }) => name === "hero-sticker-place" && count === "1"));
  assert.equal(new Set(heroTimings.map(({ delay }) => delay)).size, 6);
  await page.waitForFunction(() => [...globalThis.document.querySelectorAll(".hero-art-piece")].every((element) =>
    globalThis.getComputedStyle(element).transform === "none" && globalThis.getComputedStyle(element).opacity === "1"));
  const rocket = page.locator(".hero-art-rocket");
  const rocketArt = rocket.locator("svg");
  const rocketBox = await rocket.boundingBox();
  await rocket.hover();
  await page.waitForFunction(() => globalThis.getComputedStyle(globalThis.document.querySelector(".hero-art-rocket svg")).transform !== "none");
  boxEqual(rocketBox, await rocket.boundingBox());
  await page.mouse.move(0, 0);
  await page.waitForFunction(() => globalThis.getComputedStyle(globalThis.document.querySelector(".hero-art-rocket svg")).transform === "none");
  assert.equal(await transform(rocketArt), "none");
  const exampleArt = page.locator(".example-scene .theme-art").first();
  const revealTimeline = await exampleArt.evaluate((element) => globalThis.getComputedStyle(element).animationTimeline);
  if (await page.evaluate(() => globalThis.CSS.supports("animation-timeline", "view()"))) {
    assert.match(revealTimeline, /view/);
    assert.equal(await exampleArt.evaluate((element) => globalThis.getComputedStyle(element).animationName), "sticker-scroll-reveal");
    await exampleArt.scrollIntoViewIfNeeded();
    await page.waitForFunction(() => globalThis.getComputedStyle(globalThis.document.querySelector(".example-scene .theme-art")).opacity === "1");
    assert.equal(await page.locator(".example-grid").evaluate((element) => globalThis.getComputedStyle(element).animationName), "none");
    await page.evaluate(() => globalThis.scrollTo(0, 0));
    await page.waitForFunction(() => globalThis.scrollY <= 1);
  }
  await page.mouse.wheel(0, 900);
  const scrollEarly = await page.evaluate(() => globalThis.scrollY);
  await page.waitForTimeout(100);
  const scrollMiddle = await page.evaluate(() => globalThis.scrollY);
  await page.waitForTimeout(600);
  const scrollSettled = await page.evaluate(() => globalThis.scrollY);
  assert.ok(scrollMiddle > scrollEarly, "Wheel scrolling should advance smoothly");
  assert.ok(scrollSettled > scrollMiddle, "Lenis should continue toward the wheel target");
  await page.evaluate(() => globalThis.document.querySelector('header a[href="/stickers/"]').click());
  await page.waitForURL("**/stickers/");
  await page.waitForTimeout(100);
  assert.ok(await page.evaluate(() => globalThis.scrollY) <= 1, "Route navigation should reset scroll and stop wheel inertia");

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
  await page.getByRole("link", { name: "Featured stickers" }).click();
  await page.waitForURL("**/#stickers");
  await page.locator("#stickers").waitFor();
  await page.goto(new globalThis.URL("docs/installation/", base).href, { waitUntil: "networkidle" });
  await page.locator(".docs-toc a").filter({ hasText: "Install the package" }).first().click();
  await page.waitForURL("**/docs/installation/#package");
  await page.locator("#package").waitFor();

  const touch = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, colorScheme: "light" });
  const phone = await touch.newPage();
  watchBrowserErrors(phone, errors);
  await phone.goto(new globalThis.URL("stickers/", base).href, { waitUntil: "networkidle" });
  const phoneImage = phone.locator(".explorer-card").first().locator("img:visible");
  assert.equal(await phoneImage.evaluate((el) => globalThis.getComputedStyle(el).transitionDuration), "0s");
  assert.equal(await transform(phoneImage), "none");
  const touchInput = await touch.newCDPSession(phone);
  await touchInput.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 200, y: 700 }] });
  await touchInput.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 200, y: 520 }] });
  await touchInput.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 200, y: 320 }] });
  await touchInput.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await phone.waitForTimeout(100);
  assert.ok(await phone.evaluate(() => globalThis.scrollY > 0), "Native touch scrolling must remain available");
  await phone.emulateMedia({ reducedMotion: "reduce" });
  await phone.goto(base, { waitUntil: "networkidle" });
  assert.equal(await phone.locator(".hero-heading").evaluate((el) => globalThis.getComputedStyle(el).animationName), "none");
  assert.equal(await phone.locator(".hero-art-rocket").evaluate((el) => globalThis.getComputedStyle(el).animationName), "none");
  assert.equal(await phone.locator(".hero-art-rocket svg").evaluate((el) => globalThis.getComputedStyle(el).transitionDuration), "0s");
  assert.equal(await phone.locator(".example-scene .theme-art").first().evaluate((el) => globalThis.getComputedStyle(el).animationName), "none");
  assert.equal(await phone.locator(".closing-art svg").first().evaluate((el) => globalThis.getComputedStyle(el).animationName), "none");
  assert.deepEqual(errors, []);
  globalThis.console.log("PASS stationary hit areas, interruptible hover, reduced motion, touch gating, and stable copy/search controls");
} finally {
  await browser.close();
}
