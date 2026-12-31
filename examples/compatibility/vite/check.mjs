import assert from "node:assert/strict";
import {readFileSync,readdirSync} from "node:fs";
import {join} from "node:path";
import {gzipSync} from "node:zlib";
function bundle(folder) {
  const files=readdirSync(join(folder,"assets")).filter(x=>x.endsWith(".js"));
  const js=files.map(x=>readFileSync(join(folder,"assets",x),"utf8")).join("\n");
  return {js,bytes:Buffer.byteLength(js),gzipBytes:gzipSync(js).length};
}
const single=bundle("dist-single"),all=bundle("dist-all");
// Unique original Finish Flag geometry appears only in the complete catalog import.
const unused="M79 58 H209 V136 H79 Z";
assert.ok(all.js.includes(unused),"Complete bundle must include Finish Flag");
assert.ok(!single.js.includes(unused),"Unused Finish Flag leaked into single import");
assert.ok(!single.js.includes("doodlez-motion"),"Optional motion leaked into static import");
assert.ok(!single.js.includes("licenseStatus"),"Catalog leaked into static import");
assert.ok(single.bytes<all.bytes);
console.log(JSON.stringify({single:{bytes:single.bytes,gzipBytes:single.gzipBytes},all:{bytes:all.bytes,gzipBytes:all.gzipBytes}},null,2));
