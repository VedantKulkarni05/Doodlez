import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { Buffer } from "node:buffer";
import postcss from "postcss";
import tailwind from "@tailwindcss/postcss";

const from = fileURLToPath(new globalThis.URL("../src/app/globals.css", import.meta.url));
const web = fileURLToPath(new globalThis.URL("../", import.meta.url));
const root = fileURLToPath(new globalThis.URL("../../../", import.meta.url));
const css = readFileSync(from, "utf8");

test("Tailwind output is scoped to website source and independent of the workspace build base", async () => {
  const compile = async (base) => (await postcss([
    tailwind({ base, optimize: true }),
  ]).process(css, { from })).css;
  const appOutput = await compile(web);
  const rootOutput = await compile(root);
  assert.equal(appOutput, rootOutput);
  assert.match(appOutput, /\.sr-only\s*\{/);
  assert.match(appOutput, /\.site-container\s*\{/);
  // Headroom above the measured 36.7 kB direct compile; catch accidental scans of dependencies.
  assert.ok(Buffer.byteLength(appOutput) < 48 * 1024, "Website stylesheet exceeds the scoped CSS budget");
});
