import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement as h } from "react";
import { renderToStaticMarkup as render } from "react-dom/server";
import * as stickers from "doodlez-bits";
import { InteractiveSticker } from "doodlez-bits/interactions";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { join } from "node:path";

const {Coffee, CodingStickman, CurvedArrow, PocketGhost} = stickers;
const draw = (Component, props = {}) => render(h(Component, props));
test("static named exports only", () => {
  const catalog = JSON.parse(readFileSync(new URL("../src/generated/catalog.json", import.meta.url), "utf8"));
  assert.deepEqual(Object.keys(stickers).sort(), catalog.map(a => a.component).sort());
});
test("all assets render SVG with natural canvas", () => {
  for (const Component of Object.values(stickers)) assert.match(draw(Component), /^<svg /);
  assert.match(draw(CurvedArrow, {size:96}), /viewBox="0 0 256 176".*width="96" height="66"/);
});
test("numeric, responsive, explicit dimensions and rotation", () => {
  assert.match(draw(Coffee, {size:"100%"}), /style="[^"]*width:100%;height:auto/);
  assert.match(draw(CurvedArrow, {width:200}), /width="200"[^>]*height:auto/);
  assert.match(draw(CurvedArrow, {height:90}), /height="90"[^>]*width:auto/);
  assert.match(draw(Coffee, {width:200,height:100}), /width="200" height="100"/);
  assert.match(draw(Coffee, {rotate:-8,className:"hero",style:{opacity:0.8}}), /rotate:-8deg.*opacity:0.8.*class="hero"/);
});
test("plain, sticker, dark and explicit role colors", () => {
  const plain = draw(Coffee,{variant:"plain",theme:"dark",accent:"#B8A1FF",ink:"#123456"});
  assert.match(plain, /#123456/); assert.match(plain, /#B8A1FF/);
  assert.doesNotMatch(plain, /#FFFFFF/); assert.match(plain, /#191919/);
  const sticker = draw(Coffee,{theme:"dark"});
  assert.match(sticker, /#FFFFFF/); assert.match(sticker, /#191919/);
  assert.equal(draw(CurvedArrow,{theme:"dark",variant:"sticker",accent:"#B8A1FF"}),draw(CurvedArrow,{theme:"dark",variant:"plain"}));
  assert.match(draw(Coffee), /var\(--doodlez-accent, #FFD65A\)/);
  assert.match(draw(CurvedArrow), /var\(--doodlez-ink, #191919\)/);
});
test("accessibility precedence and decorative default", () => {
  assert.match(draw(Coffee), /aria-hidden="true" focusable="false"/);
  assert.match(draw(Coffee,{"aria-label":" Coffee mug "}), /role="img" aria-label="Coffee mug"/);
  assert.match(draw(Coffee,{"aria-labelledby":"description"}), /role="img" aria-labelledby="description"/);
  assert.doesNotMatch(draw(Coffee,{"aria-label":"Coffee","aria-hidden":true}), /aria-label=|role="img"/);
  assert.match(draw(Coffee,{"aria-hidden":false}), /aria-hidden="false"/);
});
test("repeated instances do not emit IDs or event attributes", () => {
  const repeated = render(h("div",null, ...Array.from({length:12},(_,i)=>h(Coffee,{key:i,theme:"light"}))));
  assert.equal((repeated.match(/<svg /g)||[]).length,12);
  assert.doesNotMatch(repeated,/\sid=|\sdata-(?:fill|stroke)-role|\sonload=/);
  assert.doesNotMatch(draw(Coffee,{viewBox:"0 0 1 1",dangerouslySetInnerHTML:{__html:"bad"}}),/viewBox="0 0 1 1"|bad/);
});
test("invalid values fall back to authored sizes and colors", () => {
  assert.match(draw(Coffee,{size:NaN,ink:"url(https://example.org/a)",accent:"red",theme:"light"}), /width="120" height="120"/);
  assert.doesNotMatch(draw(Coffee,{ink:"url(https://example.org/a)",theme:"light"}),/url\(/);
});
test("separate decorative motion wrapper, no fake button semantics", () => {
  const html = render(h(InteractiveSticker,{effect:"wobble"},h(Coffee,{rotate:-8})));
  assert.match(html,/^<span class="doodlez-motion" data-doodlez-effect="wobble"><span class="doodlez-art"><svg/);
  assert.doesNotMatch(html,/tabindex=|role="button"/);
  assert.match(html,/rotate:-8deg/);
});
test("render every catalog preset and optionally emit actual SSR SVGs", () => {
  const catalog = JSON.parse(readFileSync(new URL("../src/generated/catalog.json", import.meta.url), "utf8"));
  const out = process.env.SSR_OUTPUT;
  if (out) mkdirSync(out,{recursive:true});
  for (const record of catalog) {
    for (const [variant, path] of Object.entries(record.exports)) {
      const theme = variant.endsWith("dark") ? "dark" : "light";
      const mode = variant.endsWith("sticker") ? "sticker" : "plain";
      const html = draw(stickers[record.component],{size:Math.max(...record.viewBox.slice(2)),theme,variant:mode,
        ...(variant.startsWith("accent") ? {accent:record.accentTest} : {})});
      assert.match(html,/^<svg /);
      assert.match(html,/aria-hidden="true" focusable="false"/);
      assert.doesNotMatch(html,/\sid=|\son[a-z]+=/);
      assert.doesNotMatch(html,/data-(?:fill|stroke)-role|var\(--doodlez/);
      if(out) writeFileSync(join(out,path.split("/").at(-1)),html);
    }
  }
});
test("malformed size and JS label input are handled safely", () => {
  for (const size of ["banana","-10px","0",0,Infinity,Number.MAX_VALUE,"999999999px"]) {
    assert.match(draw(Coffee,{size}), /width="120" height="120"/);
  }
  assert.match(draw(CurvedArrow,{size:"12rem"}), /style="[^"]*width:12rem;height:auto/);
  assert.match(draw(Coffee,{"aria-label":123}), /aria-hidden="true"/);
  assert.match(draw(Coffee,{focusable:true}), /focusable="false"/);
});
test("malformed Booleanish ARIA inputs retain safe decorative and named defaults", () => {
  for (const value of ["invalid", 1, {}, []]) {
    assert.match(draw(Coffee,{"aria-hidden":value,focusable:value}), /aria-hidden="true" focusable="false"/);
    const named=draw(Coffee,{"aria-label":"Coffee","aria-hidden":value,focusable:value,"aria-describedby":42});
    assert.match(named,/role="img" aria-label="Coffee" focusable="false"/);
    assert.doesNotMatch(named,/aria-hidden=|aria-describedby=/);
  }
  assert.match(draw(Coffee,{"aria-hidden":"false",focusable:"true","aria-describedby":" hint "}), /aria-describedby="hint" aria-hidden="false" focusable="true"/);
  const label="  लांब वर्णन — Aleksandra Wiśniewska-Kowalczyk & <coffee>  ";
  assert.match(draw(Coffee,{"aria-label":label}), /aria-label="लांब वर्णन — Aleksandra Wiśniewska-Kowalczyk &amp; &lt;coffee&gt;"/);
});
test("CSS motion stylesheet is opt-in and respects media preferences", () => {
  const css = readFileSync(new URL("../dist/interactions/interactions.css",import.meta.url),"utf8");
  assert.match(css,/hover: hover.*pointer: fine.*prefers-reduced-motion: no-preference/);
  assert.match(css,/prefers-reduced-motion: reduce/);
  assert.match(css,/transition: transform 200ms ease/);
  assert.doesNotMatch(css,/transition: all/);
});

test("CSS dimensions never produce invalid SVG length attributes", () => {
  for (const props of [{size:"100%"},{size:"auto"},{size:"12rem"},{width:"30vw",height:"5dvh"},{width:200},{height:90}]) {
    const html=draw(CurvedArrow,props);
    assert.doesNotMatch(html,/\s(?:width|height)="(?:auto|[^"]*(?:rem|vw|vh|%))"/);
  }
  assert.match(draw(CurvedArrow,{size:"96"}),/style="[^"]*width:96px;height:auto/);
  assert.match(draw(CurvedArrow,{width:"100%",style:{width:80}}),/style="[^"]*width:80px;height:auto/);
});

test("all assets support accessible naming and their declared default mode", () => {
  const catalog = JSON.parse(readFileSync(new URL("../src/generated/catalog.json", import.meta.url), "utf8"));
  for (const record of catalog) {
    const Component = stickers[record.component];
    assert.equal(draw(Component), draw(Component, {variant:record.defaultMode}));
    assert.match(draw(Component, {"aria-label":"Illustration"}), /role="img" aria-label="Illustration"/);
    assert.match(draw(Component, {theme:"dark"}), /^<svg /);
    if (!record.modes.includes("sticker")) {
      assert.equal(draw(Component,{variant:"sticker"}),draw(Component,{variant:"plain"}));
    }
    if (!record.colorRoles.includes("accent")) {
      assert.equal(draw(Component,{accent:"#123456"}),draw(Component));
    }
  }
});

test("dark contrast edges are isolated from light, backed, and implicit-theme artwork", () => {
  for (const Component of [Coffee, CodingStickman, stickers.VectorPen, stickers.Rocket]) {
    const dark = draw(Component, {theme:"dark",variant:"plain"});
    assert.match(dark, /stroke="#9B9B9B"/);
    assert.match(dark, /#191919/);
    for (const props of [{theme:"light",variant:"plain"}, {variant:"plain"}]) {
      assert.doesNotMatch(draw(Component,props), /#9B9B9B/);
    }
  }
  assert.doesNotMatch(draw(Coffee,{theme:"dark",variant:"sticker"}), /#9B9B9B/);
  assert.match(draw(stickers.ThinkingStickman,{theme:"dark"}), /#8BAEFF/);
  assert.match(draw(stickers.ThinkingStickman,{theme:"light"}), /#346BFF/);
  assert.doesNotMatch(draw(CurvedArrow,{theme:"dark"}), /#9B9B9B/);
});
