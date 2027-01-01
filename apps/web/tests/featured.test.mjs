import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { defaultVariant, filterStickers, getVariant, jsxSnippet, COLLECTION_FILTERS, presetFile, selectFeatured } from "../src/lib/sticker-catalog.ts";

const readJson = (path) => JSON.parse(readFileSync(new globalThis.URL(path, import.meta.url), "utf8"));
const featured = readJson("../src/lib/featured-catalog.json");
const catalog = readJson("../../../packages/react/src/generated/catalog.json");

test("six curated stickers cover all six collections and match production metadata", () => {
  assert.equal(featured.length, 6);
  assert.deepEqual(new Set(featured.map((item) => item.collection)), new Set(COLLECTION_FILTERS.slice(1)));
  for (const item of featured) {
    const original = catalog.find((asset) => asset.slug === item.slug);
    for (const key of ["name", "component", "collection", "modes", "defaultMode", "viewBox", "description", "tags", "synonyms"]) {
      assert.deepEqual(item[key], original[key]);
    }
  }
});

test("search combines trimmed terms, synonyms and collection filters; punctuation is literal", () => {
  assert.equal(filterStickers(featured, "   ", "All").length, 6);
  assert.deepEqual(filterStickers(featured, "  CoFFee   MUG  ", "All").map((item) => item.slug), ["coffee"]);
  assert.deepEqual(filterStickers(featured, "coding", "Stickmen").map((item) => item.slug), ["coding"]);
  assert.equal(filterStickers(featured, "coffee", "Stickmen").length, 0);
  assert.equal(filterStickers(featured, ".*[", "All").length, 0);
  for (const collection of COLLECTION_FILTERS.slice(1)) assert.equal(filterStickers(featured, "", collection).length, 1);
});

test("selection stays on visible item or falls back deterministically", () => {
  assert.equal(selectFeatured(featured, "coffee").slug, "coffee");
  const filtered = filterStickers(featured, "", "Mascots");
  assert.equal(selectFeatured(filtered, "coffee").slug, "pocket-ghost");
  assert.equal(selectFeatured([], "coffee"), undefined);
});

test("every supported variant and theme downloads exact production SVG bytes and copies matching JSX", () => {
  let checked = 0;
  for (const item of featured) {
    const original = catalog.find((asset) => asset.slug === item.slug);
    assert.equal(defaultVariant(item), original.defaultMode);
    for (const theme of ["light", "dark"]) {
      for (const variant of ["plain", "sticker"]) {
        const effective = item.modes.includes(variant) ? variant : item.defaultMode;
        assert.equal(getVariant(item, variant), effective);
        const key = effective === "sticker" ? "sticker" : `plain-${theme}`;
        const file = presetFile(item, variant, theme);
        const copy = readFileSync(new globalThis.URL(`../public/featured/${file}`, import.meta.url));
        const expected = readFileSync(new globalThis.URL(`../../../packages/react/src/generated/${original.exports[key]}`, import.meta.url));
        assert.deepEqual(copy, expected);
        const snippet = jsxSnippet(item, variant, theme);
        assert.ok(snippet.includes(`import { ${item.component} } from "doodlez-bits";`));
        assert.ok(snippet.includes(`variant="${effective}" theme="${theme}"`));
        checked++;
      }
    }
  }
  assert.equal(checked, 24);
});
