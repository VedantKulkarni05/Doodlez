import assert from "node:assert/strict";
import { test } from "node:test";
import { copyText } from "../src/lib/clipboard.ts";

test("copies the exact command through the native clipboard", async () => {
  let result;
  const clipboard = { async writeText(value) { result = value; } };
  assert.equal(await copyText("npm install doodlez", clipboard), true);
  assert.equal(result, "npm install doodlez");
});

test("does not report success for missing or denied clipboard", async () => {
  assert.equal(await copyText("npm install doodlez"), false);
  assert.equal(await copyText("npm install doodlez", { async writeText() { throw new Error("denied"); } }), false);
  assert.equal(await copyText("npm install doodlez", { writeText() { throw new Error("unavailable"); } }), false);
});
