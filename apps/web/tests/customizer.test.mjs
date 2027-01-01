import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import * as components from "doodlez-bits";
import { customSvg, customJsx, initialSettings, normalizeSettings, MAX_SIZE, weakInkContrast } from "../src/lib/customizer.ts";

const json = (path) => JSON.parse(readFileSync(new globalThis.URL(path, import.meta.url), "utf8"));
const catalog = json("../../../packages/react/src/generated/catalog.json");
const templates = json("../src/lib/customizer-templates.json");
const body = (markup) => /^<svg\b[^>]*>([\s\S]*)<\/svg>$/.exec(markup)[1];

test("every available theme and variant matches React geometry with default and custom role colors", () => {
  assert.equal(Object.keys(templates).length, catalog.length);
  let pairs = 0;
  for (const item of catalog) {
    const template = templates[item.slug];
    assert.equal(template.hasInk, item.colorRoles.includes("surface-ink"));
    assert.equal(template.accentDefault, item.accentDefault);
    for (const variant of item.modes) {
      for (const theme of ["light", "dark"]) {
        for (const colors of [{}, { ink: "#123456", accent: "#ABCDEF" }]) {
          const settings = { ...initialSettings(item, theme), variant, size: 192, ...colors };
          const actual = customSvg(item, template, settings);
          const react = renderToStaticMarkup(createElement(components[item.component], { ...settings, ...colors }));
          assert.equal(body(actual.svg), body(react), item.slug);
          assert.match(actual.svg, /xmlns="http:\/\/www.w3.org\/2000\/svg"/);
          assert.ok(!actual.svg.includes("{{"));
          assert.equal(Math.max(actual.width, actual.height), 192);
          assert.equal(actual.pngWidth, Math.ceil(actual.width * 2));
          assert.equal(actual.pngHeight, Math.ceil(actual.height * 2));
          pairs++;
        }
      }
    }
  }
  assert.ok(pairs > 300);
});

test("rotation expands authored canvas, keeps center and bounds and exports at twice the dimensions", () => {
  for (const item of catalog) {
    const template = templates[item.slug];
    const settings = initialSettings(item, "light");
    const normal = customSvg(item, template, settings);
    const quarter = customSvg(item, template, { ...settings, rotation: 90 });
    assert.equal(quarter.width, normal.height);
    assert.equal(quarter.height, normal.width);
    const diagonal = customSvg(item, template, { ...settings, size: MAX_SIZE, rotation: 45 });
    assert.ok(diagonal.pngWidth <= Math.ceil(MAX_SIZE * Math.SQRT2 * 2));
    assert.ok(diagonal.pngHeight <= Math.ceil(MAX_SIZE * Math.SQRT2 * 2));
    assert.match(diagonal.svg, /<g transform="rotate\(45 /);
    const [x, y, w, h] = /viewBox="([^"]+)"/.exec(diagonal.svg)[1].split(" ").map(Number);
    const [sx, sy, sw, sh] = item.viewBox;
    assert.ok(Math.abs(x+w/2-(sx+sw/2)) < 1e-8);
    assert.ok(Math.abs(y+h/2-(sy+sh/2)) < 1e-8);
  }
});

test("settings reject unsafe colors, unsupported variants and out-of-range dimensions", () => {
  const item = catalog.find((asset) => asset.modes.length === 1);
  const template = templates[item.slug];
  const input = { variant: "invalid", theme: "unknown", size: Infinity, rotation: 500, ink: '"><script>', accent: "#abc" };
  const actual = normalizeSettings(item, template, input);
  assert.equal(actual.variant, item.defaultMode);
  assert.equal(actual.theme, "light");
  assert.equal(actual.size, 120);
  assert.equal(actual.rotation, 180);
  assert.equal(actual.ink, undefined);
  assert.equal(actual.accent, undefined);
  assert.doesNotMatch(customSvg(item, template, input).svg, /script/);
});

test("JSX uses supported public props and excludes unsupported color overrides", () => {
  for (const item of catalog) {
    const template = templates[item.slug];
    const settings = { ...initialSettings(item, "dark"), size: 150, rotation: -30, ink: "#123456", accent: "#ABCDEF" };
    const code = customJsx(item, template, settings);
    assert.ok(code.includes(`import { ${item.component} } from "doodlez-bits";`));
    assert.ok(code.includes('size={150}') && code.includes('rotate={-30}') && code.includes('theme="dark"'));
    assert.equal(code.includes('ink="#123456"'), template.hasInk);
    assert.equal(code.includes('accent="#ABCDEF"'), !!template.accentDefault);
  }
});

test("plain ink contrast detects dark-on-dark or light-on-light overrides without changing the color", () => {
  assert.equal(weakInkContrast("#191919", "dark"), true);
  assert.equal(weakInkContrast("#FAF9F6", "light"), true);
  assert.equal(weakInkContrast("#FAF9F6", "dark"), false);
  assert.equal(weakInkContrast("#191919", "light"), false);
});
