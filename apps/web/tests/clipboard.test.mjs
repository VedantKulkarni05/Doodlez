import assert from "node:assert/strict";
import { test } from "node:test";
import { copyText } from "../src/lib/clipboard.ts";

test("copies the exact command through the native clipboard", async () => {
  let result;
  const clipboard = { async writeText(value) { result = value; } };
  assert.equal(await copyText("npm install doodlez-bits", clipboard), true);
  assert.equal(result, "npm install doodlez-bits");
});

test("does not report success for missing or denied clipboard", async () => {
  assert.equal(await copyText("npm install doodlez-bits"), false);
  assert.equal(await copyText("npm install doodlez-bits", { async writeText() { throw new Error("denied"); } }), false);
  assert.equal(await copyText("npm install doodlez-bits", { writeText() { throw new Error("unavailable"); } }), false);
});
