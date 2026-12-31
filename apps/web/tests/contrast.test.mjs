import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import postcss from "postcss";

const stylesheet = postcss.parse(readFileSync(new globalThis.URL("../src/app/globals.css", import.meta.url), "utf8"));
const light = {};
const dark = {};
stylesheet.walkRules((rule) => {
  const target = rule.selector === ":root" ? light : rule.selector === ":root[data-theme='dark']" ? dark : null;
  if (target) rule.walkDecls(/^--/, (decl) => { target[decl.prop] = decl.value; });
});

function luminance(hex) {
  assert.match(hex, /^#[0-9a-f]{6}$/i);
  const channels = hex.slice(1).match(/../g).map((value) => parseInt(value, 16) / 255);
  const [r, g, b] = channels.map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function ratio(a, b) {
  const values = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

test("both website palettes meet text and interactive control contrast thresholds", () => {
  for (const [name, palette] of [["light", light], ["dark", { ...light, ...dark }]]) {
    for (const surface of ["--canvas", "--surface"]) {
      for (const foreground of ["--ink", "--muted"]) {
        assert.ok(ratio(palette[foreground], palette[surface]) >= 4.5, `${name} ${foreground} on ${surface}`);
      }
      assert.ok(ratio(palette["--control-border"], palette[surface]) >= 3, `${name} control boundary on ${surface}`);
    }
    assert.ok(ratio(palette["--on-action"], palette["--action"]) >= 4.5, `${name} primary action text`);
  }
});
