import assert from "node:assert/strict";
import {SaxesParser} from "saxes";
import {optimize} from "svgo";
import {readFileSync,writeFileSync,readdirSync,mkdirSync} from "node:fs";
import {join} from "node:path";
const source=process.argv[2];
const parse=(input)=>{
  const parser=new SaxesParser({xmlns:true});
  parser.on("doctype",()=>{throw new Error("DOCTYPE forbidden");});
  parser.on("processinginstruction",()=>{throw new Error("PI forbidden");});
  parser.on("error",error=>{throw error;});
  parser.write(input).close();
};
assert.throws(()=>parse("<svg><path></svg>"));
assert.throws(()=>parse("<!DOCTYPE svg><svg/>"));
assert.throws(()=>parse('<?xml-stylesheet href="bad"?><svg/>'));
mkdirSync("optimized");
let before=0,after=0;
for(const name of readdirSync(source).filter(n=>n.endsWith(".svg")).sort()) {
  const input=readFileSync(join(source,name),"utf8");
  parse(input);
  const {data}=optimize(input,{multipass:true,plugins:["preset-default"]});
  parse(data);
  writeFileSync(join("optimized",name),data);
  before+=Buffer.byteLength(input);after+=Buffer.byteLength(data);
}
console.log(JSON.stringify({parser:"saxes",optimizer:"svgo preset-default multipass",before,after},null,2));
console.log("Parser comparison only; structural allowlist and geometry checks still required.");
