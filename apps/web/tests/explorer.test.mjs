import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import {
  collectionCounts, collectionId, EMPTY_FILTERS, explorerSearch, filterStickers, COLLECTION_FILTERS,
  MAX_QUERY_LENGTH, parseExplorerFilters,
} from "../src/lib/sticker-catalog.ts";

const json = (path) => JSON.parse(readFileSync(new globalThis.URL(path, import.meta.url), "utf8"));
const items = json("../src/lib/explorer-catalog.json");
const source = json("../../../packages/react/src/generated/catalog.json");

test("explorer is exactly the approved production catalog with unique stable slugs and real collection counts", () => {
  assert.equal(items.length, 52);
  assert.deepEqual(new Set(items.map(({ slug }) => slug)), new Set(source.map(({ slug }) => slug)));
  assert.equal(new Set(items.map(({ slug }) => slug)).size, items.length);
  assert.deepEqual(collectionCounts(items), {
    All: 52, Stickmen: 5, "Tech & Creative": 11, "Playful Objects": 21,
    "Doodles & Symbols": 6, Mascots: 2, "Flags & Badges": 7,
  });
  assert.deepEqual(items.slice(0, 12).map(({ slug }) => slug), [
    "coding", "coffee", "rocket", "pocket-ghost", "curved-arrow", "red-flag", "earth",
    "headphones", "daisy", "git-branch", "waving", "saturn",
  ]);
  assert.ok(items.every(({ slug }) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)));
});

test("all 104 default theme-preview requests match the actual production bytes and their metadata", () => {
  const catalogFiles = new Set();
  const sharedFiles = new Set();
  for (const item of items) {
    const asset = source.find(({ slug }) => slug === item.slug);
    for (const key of ["component", "name", "description", "collection", "tags", "synonyms", "useCases", "viewBox", "modes", "defaultMode", "recommendedDisplayPx"]) {
      assert.deepEqual(item[key], asset[key], `${item.slug}:${key}`);
    }
    for (const theme of ["light", "dark"]) {
      const preset = item.defaultMode === "sticker" ? "sticker" : `plain-${theme}`;
      const url = item.preview[theme];
      assert.match(url, /^\/(?:featured|catalog)\/[a-z0-9-]+\.svg$/);
      const expected = readFileSync(new globalThis.URL(`../../../packages/react/src/generated/${asset.exports[preset]}`, import.meta.url));
      const actual = readFileSync(new globalThis.URL(`../public${url}`, import.meta.url));
      assert.ok(actual.length > 0);
      assert.deepEqual(actual, expected);
      (url.startsWith("/catalog/") ? catalogFiles : sharedFiles).add(url.split("/").at(-1));
    }
  }
  assert.equal(catalogFiles.size, 50);
  assert.equal(sharedFiles.size, 8);
  assert.deepEqual(new Set(readdirSync(new globalThis.URL("../public/catalog/", import.meta.url))), catalogFiles);
});

test("search uses literal case-insensitive terms, synonyms, separators, accents and real intent", () => {
  assert.deepEqual(filterStickers(items, "  CÓFFEE  mug ", "All").map(({ slug }) => slug), ["coffee"]);
  assert.deepEqual(filterStickers(items, "git-branch", "Tech & Creative").map(({ slug }) => slug), ["git-branch"]);
  assert.deepEqual(filterStickers(items, "audio projects", "All").map(({ slug }) => slug), ["headphones"]);
  assert.ok(filterStickers(items, "technical blog", "All").some(({ slug }) => slug === "coding"));
  assert.equal(filterStickers(items, "coffee", "Stickmen").length, 0);
  assert.equal(filterStickers(items, "   ", "All").length, items.length);
  assert.equal(filterStickers(items, "[.*", "All").length, 0);
  for (const collection of COLLECTION_FILTERS) {
    assert.equal(filterStickers(items, "", collection).length, collectionCounts(items)[collection]);
  }
});

test("URL filters round-trip across every collection, preserve unrelated params, and handle malformed values", () => {
  assert.deepEqual(parseExplorerFilters(""), EMPTY_FILTERS);
  assert.deepEqual(parseExplorerFilters("?q=one%20two&collection=unknown"), { query: "one two", collection: "All" });
  assert.deepEqual(parseExplorerFilters("?collection=tech-creative&q=%3C%2F%3E"), { query: "</>", collection: "Tech & Creative" });
  assert.equal(parseExplorerFilters(`?q=${"x".repeat(500)}`).query.length, MAX_QUERY_LENGTH);
  assert.equal(new Set(COLLECTION_FILTERS.map(collectionId)).size, COLLECTION_FILTERS.length);
  for (const collection of COLLECTION_FILTERS) {
    const filters = { query: " café + bug & </> ", collection };
    const encoded = explorerSearch("?other=keep&q=old&collection=old", filters);
    assert.deepEqual(parseExplorerFilters(encoded), filters);
    assert.match(encoded, /other=keep/);
  }
  assert.equal(explorerSearch("?q=coffee&collection=stickmen&other=keep", EMPTY_FILTERS), "?other=keep");
  assert.equal(explorerSearch("?q=coffee&collection=stickmen", EMPTY_FILTERS), "");
});
