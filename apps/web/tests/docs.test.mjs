import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import ts from "typescript";
import { DOC_TOPICS, docsHref, findDoc, DOC_EXAMPLES, DOC_PROPS, INSTALL_COMMANDS } from "../src/lib/docs.ts";

const here = path.dirname(fileURLToPath(import.meta.url));

test("documentation has seven static topic routes plus the index and unique accessible anchors", () => {
  assert.equal(DOC_TOPICS.length, 8);
  assert.equal(new Set(DOC_TOPICS.map(({ slug }) => slug)).size, 8);
  assert.equal(docsHref(""), "/docs/");
  for (const topic of DOC_TOPICS) {
    assert.equal(findDoc(topic.slug), topic);
    assert.equal(docsHref(topic.slug), topic.slug ? `/docs/${topic.slug}/` : "/docs/");
    assert.ok(topic.sections.length > 0);
    assert.equal(new Set(topic.sections.map(({ id }) => id)).size, topic.sections.length);
    for (const section of topic.sections) assert.match(section.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  }
  assert.equal(findDoc("does-not-exist"), undefined);
});

test("all nine advertised React and Next examples and the documented prop keys typecheck against the real built package", () => {
  const files = new Map(Object.entries(DOC_EXAMPLES).map(([name, text]) => [path.join(here, `docs-example-${name}.tsx`), text]));
  const documented = DOC_PROPS.flatMap(([name]) => name.split(" / "));
  assert.equal(new Set(documented).size, documented.length);
  files.set(path.join(here, "docs-prop-coverage.ts"), `import type { StickerProps } from "doodlez";
    const props: Record<keyof StickerProps, true> = ${JSON.stringify(Object.fromEntries(documented.map((name) => [name, true])))};
    export { props };`);
  const options = {
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler, jsx: ts.JsxEmit.ReactJSX,
    strict: true, noEmit: true, skipLibCheck: true, lib: ["lib.es2022.d.ts", "lib.dom.d.ts"],
  };
  const host = ts.createCompilerHost(options);
  const readSource = host.getSourceFile.bind(host);
  host.getSourceFile = (filename, ...args) => files.has(filename)
    ? ts.createSourceFile(filename, files.get(filename), options.target, true)
    : readSource(filename, ...args);
  const program = ts.createProgram([...files.keys()], options, host);
  const diagnostics = ts.getPreEmitDiagnostics(program);
  assert.deepEqual(diagnostics.map((d) => ts.flattenDiagnosticMessageText(d.messageText, "\n")), []);
  assert.equal(Object.keys(DOC_EXAMPLES).length, 9);
  assert.equal(documented.length, 16);
});

test("installation commands use the actual private package identifier and optional CSS entry", () => {
  const manifest = JSON.parse(readFileSync(path.join(here, "../../../packages/react/package.json"), "utf8"));
  assert.equal(manifest.private, true, "Update release copy when the package becomes public");
  assert.deepEqual(INSTALL_COMMANDS.map(({ command }) => command), [
    `npm install ${manifest.name}`, `pnpm add ${manifest.name}`, `yarn add ${manifest.name}`,
  ]);
  assert.ok(manifest.exports["./interactions"]);
  assert.ok(existsSync(path.join(here, "../../../packages/react", manifest.exports["./interactions.css"])));
});
