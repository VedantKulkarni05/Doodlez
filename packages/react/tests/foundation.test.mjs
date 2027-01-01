import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { FoundationFixture } from "../build/fixtures/foundation.js";

test("package root resolves the ESM entry", async () => {
  const entry = await import("doodlez-bits");
  assert.equal(entry, await import("../dist/index.js"));
});

test("unexported build paths are inaccessible", async () => {
  await assert.rejects(
    import("doodlez-bits/dist/index.js"),
    { code: "ERR_PACKAGE_PATH_NOT_EXPORTED" },
  );
});

test("strict TSX compiles and React renders SVG on the server", () => {
  const markup = renderToStaticMarkup(
    createElement(FoundationFixture, { role: "img", "aria-label": "Test fixture" }),
  );
  assert.match(markup, /<svg viewBox="0 0 10 10" role="img" aria-label="Test fixture">/);
  assert.match(markup, /<circle cx="5" cy="5" r="3"><\/circle>/);
});
