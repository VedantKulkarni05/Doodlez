// Derive browser-safe geometry from the actual compiled React components.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(new URL("../apps/web/package.json", import.meta.url));
const { createElement } = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const components = await import("../packages/react/dist/index.js");
const catalog = JSON.parse(readFileSync(new URL("../packages/react/src/generated/catalog.json", import.meta.url), "utf8"));
const output = new URL("../apps/web/src/lib/customizer-templates.json", import.meta.url);
const ink = "#010203";
const accent = "#040506";
function body(component, props) {
  const svg = renderToStaticMarkup(createElement(component, props));
  const match = /^<svg\b[^>]*>([\s\S]*)<\/svg>$/.exec(svg);
  assert.ok(match, "Expected an SVG root");
  return match[1];
}
function replacePaint(svg, color, replacement) {
  return svg.replaceAll(`fill="${color}"`, `fill="${replacement}"`).replaceAll(`stroke="${color}"`, `stroke="${replacement}"`);
}
const result = Object.fromEntries(catalog.map(item => {
  const component = components[item.component];
  assert.equal(typeof component, "function", item.component);
  const hasInk = item.colorRoles.includes("surface-ink");
  const hasAccent = item.colorRoles.includes("accent");
  const templates = {};
  for (const variant of item.modes) {
    for (const theme of ["light", "dark"]) {
      const props = { variant, theme, size: 120 };
      const original = body(component, props);
      assert.ok(!original.includes(ink) && !original.includes(accent), item.slug);
      const rendered = body(component, { ...props, ...(hasInk ? { ink } : {}), ...(hasAccent ? { accent } : {}) });
      const defaultInk = variant === "plain" && theme === "dark" ? "#FAF9F6" : "#191919";
      let template = rendered;
      if (hasInk) {
        assert.ok(rendered.includes(ink), `No ink role: ${item.slug}`);
        template = replacePaint(template, ink, "{{ink}}");
      }
      if (hasAccent) {
        assert.ok(rendered.includes(accent), `No accent role: ${item.slug}`);
        template = replacePaint(template, accent, "{{accent}}");
      }
      assert.ok(!template.includes(ink) && !template.includes(accent), item.slug);
      assert.equal(template.replaceAll("{{ink}}", defaultInk).replaceAll("{{accent}}", item.accentDefault ?? ""), original, `Default parity: ${item.slug} ${variant} ${theme}`);
      assert.ok(!/<(?:script|foreignObject|image|use)\b|\son\w+=|(?:href|style)=/i.test(template), `Unexpected template content: ${item.slug}`);
      const key = variant === "sticker" ? "sticker" : `plain-${theme}`;
      if (key in templates) assert.equal(templates[key], template, `Theme-independent sticker: ${item.slug}`);
      templates[key] = template;
    }
  }
  return [item.slug, { hasInk, accentDefault: hasAccent ? item.accentDefault : null, templates }];
}));
const data = JSON.stringify(result) + "\n";
if (process.argv.includes("--check")) {
  assert.equal(readFileSync(output, "utf8"), data, "Stale customizer templates; run node scripts/build_web_customizer.mjs");
} else {
  writeFileSync(output, data);
}
console.log(`Verified customizer geometry for ${catalog.length} assets.`);
