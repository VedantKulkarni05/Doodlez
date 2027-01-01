/** Validate the actual Next static export, not a development server or mocked render. */
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";

const relative = (path) => new globalThis.URL(path, import.meta.url);
const manifest = JSON.parse(readFileSync(relative("../src/lib/explorer-catalog.json"), "utf8"));
const explorer = readFileSync(relative("../out/stickers/index.html"), "utf8");
const soundToggle = explorer.match(/<button\b[^>]*class="[^"]*\bexplorer-sound\b[^"]*"[^>]*>([\s\S]*?)<\/button>/);
assert.ok(soundToggle, "Hover sound toggle is present in the static export");
assert.match(soundToggle[0], /aria-pressed="true"/, "Sound is enabled by default");
assert.doesNotMatch(soundToggle[0], /aria-label=/, "Use the visible text as the accessible name");
assert.equal(soundToggle[1].replace(/<[^>]*>/g, "").trim(), "Hover sound");
const cards = [...explorer.matchAll(/<a\b[^>]*class="explorer-card"[^>]*>/g)];
assert.equal(cards.length, manifest.length, "Every catalog asset is present in static explorer markup");
const actualRoutes = readdirSync(relative("../out/stickers/"), { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && statSync(relative(`../out/stickers/${entry.name}/index.html`), { throwIfNoEntry: false })?.isFile())
  .map(({ name }) => name);
assert.deepEqual(new Set(actualRoutes), new Set(manifest.map(({ slug }) => slug)), "All and only catalog detail routes exported");
for (const item of manifest) {
  assert.ok(cards.some(([anchor]) => anchor.includes(`href="/stickers/${item.slug}/"`) || anchor.includes(`href="/stickers/${item.slug}"`)), item.slug);
  const html = readFileSync(relative(`../out/stickers/${item.slug}/index.html`), "utf8");
  assert.ok(html.includes(item.name), `Missing detail name: ${item.slug}`);
  assert.ok(html.includes(item.component), `Missing component metadata: ${item.slug}`);
  assert.match(html, /id="customize-heading"/, `Missing customizer: ${item.slug}`);
  assert.match(html, /id="export-heading"/, `Missing exports: ${item.slug}`);
  assert.match(html, /data:image\/svg\+xml;charset=utf-8,/, `Missing real preview: ${item.slug}`);
  for (const url of new Set(Object.values(item.preview))) {
    assert.deepEqual(readFileSync(relative(`../out${url}`)), readFileSync(relative(`../public${url}`)), `Export changed ${url}`);
  }
}
assert.match(readFileSync(relative("../out/404.html"), "utf8"), /Page not found/);
globalThis.console.log(`Static explorer export: ${manifest.length} cards, ${actualRoutes.length} detail pages, exact SVGs and 404 verified.`);
