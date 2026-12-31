import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const temporary = process.argv[2];
const manifest = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
const catalog = JSON.parse(readFileSync(new URL("../src/generated/catalog.json", import.meta.url),"utf8"));
assert.equal(manifest.private, true, "Pilot must not be publishable");
const [packed] = JSON.parse(readFileSync(join(temporary, "pack.json"), "utf8"));
const paths = packed.files.map(({ path }) => path).sort();
const modules = ["index","shared/resolve","generated/index","interactions/index",
  ...catalog.map(a => "generated/"+a.component)];
const expected = ["package.json","dist/interactions/interactions.css",
  ...modules.flatMap(name => ["dist/"+name+".js","dist/"+name+".d.ts"])].sort();
assert.deepEqual(paths,expected);
const archivedPaths = readFileSync(join(temporary, "paths.txt"), "utf8").trim().split("\n").sort();
assert.deepEqual(archivedPaths, paths.map((path) => `package/${path}`));
console.log(`Packed private pilot: ${packed.size} bytes, ${paths.length} files; archive allowlist passed.`);
