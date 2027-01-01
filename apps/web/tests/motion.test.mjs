import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import postcss from "postcss";

const css = postcss.parse(readFileSync(new globalThis.URL("../src/app/motion.css", import.meta.url), "utf8"));

test("website motion is explicit, brief, preference-gated and confined to transform", () => {
  let motions = 0;
  css.walkDecls((decl) => {
    if (!/^(transform|animation|transition)$/.test(decl.prop)) return;
    motions++;
    let node = decl.parent;
    const media = [];
    while (node) {
      if (node.type === "atrule" && node.name === "media") media.push(node.params);
      node = node.parent;
    }
    assert.ok(media.some((query) => query.includes("prefers-reduced-motion: no-preference")), decl.toString());
    if (decl.prop === "transition") assert.match(decl.value, /^transform\s/);
    if (decl.prop === "animation") assert.doesNotMatch(decl.value, /infinite/);
    if (decl.parent.selector?.includes(":hover")) {
      assert.ok(media.some((query) => query.includes("(hover: hover)") && query.includes("(pointer: fine)")));
      assert.match(decl.parent.selector, /\.sticker-image|\.hero-art-(?:piece|rocket|ghost):hover > svg/);
    }
  });
  assert.ok(motions >= 6);
  assert.doesNotMatch(css.toString(), /transition:\s*all|will-change|animation-iteration-count/);
});

test("hero placement and scroll reveals move decorative artwork only", () => {
  const delays = [];
  css.walkRules((rule) => {
    if (rule.selector.startsWith(".hero-art-")) {
      rule.walkDecls("animation-delay", (decl) => delays.push(Number.parseInt(decl.value, 10)));
    }
    rule.walkDecls("animation-timeline", (decl) => {
      assert.equal(decl.value, "view(block)");
      assert.deepEqual(rule.selectors, [".example-scene .theme-art", ".svg-sample .theme-art", ".closing-art > svg"]);
    });
  });
  assert.deepEqual(delays, [100, 250, 370, 460, 520, 560]);
  assert.ok(delays.at(-1) + 600 <= 1200, "Hero collage must finish in under 1.2 seconds");
});
