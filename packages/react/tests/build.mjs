// Compile into staging so renamed assets cannot survive in dist.
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, lstatSync, mkdtempSync, renameSync, rmSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../", import.meta.url));
const dist = join(root, "dist");
if (existsSync(dist) && (!lstatSync(dist).isDirectory() || lstatSync(dist).isSymbolicLink())) {
  throw new Error("dist must be a real directory");
}
const stage = mkdtempSync(join(root, "build-stage-"));
const output = join(stage, "output");
const backup = join(stage, "previous");
try {
  const tsc = fileURLToPath(new URL("../node_modules/typescript/bin/tsc", import.meta.url));
  const result = spawnSync(process.execPath, [tsc, "-p", "tsconfig.json", "--outDir", output], {cwd:root, stdio:"inherit"});
  if (result.status !== 0) throw new Error("TypeScript build failed");
  copyFileSync(join(root,"src/interactions/interactions.css"),join(output,"interactions/interactions.css"));
  if (existsSync(dist)) renameSync(dist,backup);
  try { renameSync(output,dist); }
  catch (error) { if (existsSync(backup)) renameSync(backup,dist); throw error; }
} finally {
  rmSync(stage,{recursive:true,force:true});
}
