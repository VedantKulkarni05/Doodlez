/** Owner-side browser test using existing compatibility Playwright and fresh static export. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const env = globalThis.process.env;
if (!env.PLAYWRIGHT_MODULE) throw new Error("Set PLAYWRIGHT_MODULE to Playwright's absolute index.mjs path.");
const { chromium } = await import(pathToFileURL(env.PLAYWRIGHT_MODULE).href);
const base = env.DOODLEZ_WEB_URL ?? "http://127.0.0.1:3000/";
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: "light", acceptDownloads: true });
const page = await context.newPage();
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });

try {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto(new globalThis.URL("stickers/coffee/", base).href, { waitUntil: "networkidle" });
  const preview = page.getByRole("img", { name: "Coffee preview" });
  const previewSvg = async () => decodeURIComponent((await preview.getAttribute("src")).split(",").slice(1).join(","));
  await preview.evaluate((image) => image.decode());
  await page.getByRole("button", { name: "Plain", exact: true }).click();
  await page.getByRole("group", { name: "Preview background" }).getByRole("button", { name: "Dark" }).click();
  const accent = page.getByRole("textbox", { name: "Accent", exact: true });
  await accent.fill("#123456");
  assert.match(await previewSvg(), /#123456/);
  await accent.fill("#abc");
  assert.equal(await accent.getAttribute("aria-invalid"), "true");
  assert.match(await previewSvg(), /#123456/);
  await accent.fill("#346BFF");
  const size = page.getByRole("slider", { name: /Size/ });
  await size.focus();
  await size.press("End");
  const angle = page.getByRole("slider", { name: /Rotation/ });
  await angle.focus();
  await angle.press("ArrowRight");
  assert.match(await previewSvg(), /rotate\(1 /);
  await page.getByRole("button", { name: "Copy React", exact: true }).click();
  await page.getByRole("button", { name: "React copied", exact: true }).waitFor();
  const jsx = await page.evaluate(() => globalThis.navigator.clipboard.readText());
  assert.match(jsx, /<Coffee size=\{512\} variant="plain" theme="dark" rotate=\{1\} accent="#346BFF" \/>/);
  await page.getByRole("button", { name: "Copy SVG", exact: true }).click();
  await page.getByRole("button", { name: "SVG copied", exact: true }).waitFor();
  assert.equal(await page.evaluate(() => globalThis.navigator.clipboard.readText()), await previewSvg());
  const svgDownload = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download SVG", exact: true }).click();
  assert.equal(readFileSync(await (await svgDownload).path(), "utf8"), await previewSvg());
  const pngDownload = page.waitForEvent("download");
  await page.getByRole("button", { name: "PNG · 2×", exact: true }).click();
  const png = readFileSync(await (await pngDownload).path());
  assert.equal(png.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
  const [, width, height] = /width="([^"]+)" height="([^"]+)"/.exec(await previewSvg());
  assert.equal(png.readUInt32BE(16), Math.ceil(Number(width) * 2));
  assert.equal(png.readUInt32BE(20), Math.ceil(Number(height) * 2));
  assert.equal(png[25], 6, "PNG uses RGBA");
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  assert.equal(await size.inputValue(), "120");
  assert.equal(await angle.inputValue(), "0");
  for (const width of [1440, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    assert.ok(await page.evaluate(() => globalThis.document.documentElement.scrollWidth <= globalThis.innerWidth + 1), `Overflow at ${width}px`);
  }
  await page.goto(new globalThis.URL("stickers/thinking/", base).href, { waitUntil: "networkidle" });
  assert.equal(await page.getByRole("button", { name: "Sticker", exact: true }).count(), 0);
  await page.getByRole("img", { name: "Thinking Stickman preview" }).evaluate((image) => image.decode());
  assert.deepEqual(errors, []);
  globalThis.console.log("PASS customizer colors, invalid input, variant, reset, keyboard, light/dark, exact SVG/JSX, PNG 2× and responsive layout");
} finally {
  await browser.close();
}
