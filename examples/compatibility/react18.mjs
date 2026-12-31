import assert from "node:assert/strict";
import {createElement, version} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {Coffee, CodingStickman, CurvedArrow, PocketGhost} from "doodlez";
import {InteractiveSticker} from "doodlez/interactions";
assert.equal(version, "18.3.1");
for (const Sticker of [Coffee,CodingStickman,CurvedArrow,PocketGhost]) {
  const html = renderToStaticMarkup(createElement(Sticker, {size:96, theme:"dark","aria-label":"Test sticker"}));
  assert.match(html, /^<svg /);
  assert.match(html, /role="img" aria-label="Test sticker"/);
}
assert.match(renderToStaticMarkup(createElement(CurvedArrow,{size:96})),/width="96" height="66"/);
assert.match(renderToStaticMarkup(createElement(InteractiveSticker,{effect:"pop"},createElement(Coffee))),/data-doodlez-effect="pop"/);
assert.ok(import.meta.resolve("doodlez/interactions.css").endsWith("/interactions/interactions.css"));
console.log("React",version,"packed static and motion imports, SSR and CSS export passed.");
