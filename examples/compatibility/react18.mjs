import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createElement, version} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import * as stickers from "doodlez-bits";
const {Coffee, CurvedArrow} = stickers;
import {InteractiveSticker} from "doodlez-bits/interactions";
assert.equal(version, process.argv[2] ?? "18.3.1");
const catalog = JSON.parse(readFileSync(process.argv[3], "utf8"));
assert.deepEqual(Object.keys(stickers).sort(), catalog.map(a => a.component).sort());
for (const Sticker of Object.values(stickers)) {
  const html = renderToStaticMarkup(createElement(Sticker, {size:96, theme:"dark","aria-label":"Test sticker"}));
  assert.match(html, /^<svg /);
  assert.match(html, /role="img" aria-label="Test sticker"/);
}
assert.match(renderToStaticMarkup(createElement(CurvedArrow,{size:96})),/width="96" height="66"/);
assert.match(renderToStaticMarkup(createElement(InteractiveSticker,{effect:"pop"},createElement(Coffee))),/data-doodlez-effect="pop"/);
assert.ok(import.meta.resolve("doodlez-bits/interactions.css").endsWith("/interactions/interactions.css"));
console.log("React",version,"packed static and motion imports, SSR and CSS export passed.");
