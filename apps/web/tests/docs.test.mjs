import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, realpathSync } from "node:fs";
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

test("documentation complementary landmarks have distinct accessible names", () => {
  const filename = path.join(here, "../src/components/docs/documentation-page.tsx");
  const source = ts.createSourceFile(filename, readFileSync(filename, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const names = [];
  const visit = (node) => {
    if (ts.isJsxOpeningElement(node) && node.tagName.getText(source) === "aside") {
      const label = node.attributes.properties.find((prop) => ts.isJsxAttribute(prop) && prop.name.getText(source) === "aria-label");
      assert.ok(label && label.initializer && ts.isStringLiteral(label.initializer), "Complementary landmark must have a name");
      names.push(label.initializer.text.trim());
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  assert.deepEqual(names, ["Documentation sidebar", "Page contents sidebar"]);
  assert.equal(new Set(names).size, names.length);
});

test("all nine advertised React and Next examples and the documented prop keys typecheck against the real built package", () => {
  const files = new Map(Object.entries(DOC_EXAMPLES).map(([name, text]) => [path.join(here, `docs-example-${name}.tsx`), text]));
  const documented = DOC_PROPS.flatMap(([name]) => name.split(" / "));
  assert.equal(new Set(documented).size, documented.length);
  files.set(path.join(here, "docs-prop-coverage.ts"), `import type { StickerProps } from "doodlez-bits";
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

test("installation commands use the public package identifier and optional CSS entry", () => {
  const manifest = JSON.parse(readFileSync(path.join(here, "../../../packages/react/package.json"), "utf8"));
  const workspaceManifest = JSON.parse(readFileSync(path.join(here, "../../../package.json"), "utf8"));
  const webManifest = JSON.parse(readFileSync(path.join(here, "../package.json"), "utf8"));
  assert.equal(manifest.private, undefined, "The publishable React package must not be private");
  assert.equal(workspaceManifest.private, true, "The workspace root must remain private");
  assert.equal(webManifest.private, true, "The website package must remain private");
  assert.equal(webManifest.dependencies.lenis, "1.3.32", "Lenis must remain scoped to the website package");
  assert.equal(webManifest.dependencies.sonics, "0.3.0", "Sonics must remain scoped to the website package");
  assert.ok(!manifest.dependencies?.sonics && !workspaceManifest.dependencies?.sonics);
  assert.deepEqual(INSTALL_COMMANDS.map(({ command }) => command), [
    `npm install ${manifest.name}`, `pnpm add ${manifest.name}`, `yarn add ${manifest.name}`,
  ]);
  assert.ok(manifest.exports["./interactions"]);
  assert.ok(existsSync(path.join(here, "../../../packages/react", manifest.exports["./interactions.css"])));
});


test("website font credits are documented in the README and complete notices remain distributable", () => {
  const readme = readFileSync(path.join(here, "../../../README.md"), "utf8");
  const content = readFileSync(path.join(here, "../src/components/docs/docs-content.tsx"), "utf8");
  const footer = readFileSync(path.join(here, "../src/components/layout/site-footer.tsx"), "utf8");
  assert.deepEqual(findDoc("license").sections.map(({ id }) => id), ["status", "contributing"]);
  assert.doesNotMatch(content, /Privacy & analytics|id="privacy"|vercel\.com\/docs\/analytics\/privacy-policy/);
  assert.doesNotMatch(footer, /footer-privacy|Vercel Web Analytics|analytics\/privacy-policy/);
  assert.match(readme, /Vercel Web Analytics/);
  assert.match(readme, /without analytics cookies/);
  assert.ok(readme.includes("https://vercel.com/docs/analytics/privacy-policy"));
  assert.doesNotMatch(footer, /GitHub \(private\)|>Analytics privacy</);
  assert.doesNotMatch(content, /private repository|repository is currently private|Public contributions are not open yet/i);
  for (const name of ["BricolageGrotesque-OFL.txt", "Inter-OFL.txt", "JetBrainsMono-OFL.txt"]) {
    assert.ok(readme.includes(`apps/web/public/licenses/${name}`));
    assert.ok(!content.includes(`/licenses/${name}`));
    const notice = readFileSync(path.join(here, "../public/licenses", name), "utf8");
    assert.match(notice, /Copyright/i);
    assert.match(notice, /SIL OPEN FONT LICENSE/i);
  }
  assert.deepEqual(readFileSync(path.join(here, "../public/licenses/Doodlez-Bits-MIT.txt")), readFileSync(path.join(here, "../../../LICENSE")));
  assert.ok(content.includes('/licenses/Doodlez-Bits-MIT.txt'));
  const notices = readFileSync(path.join(here, "../public/licenses/Third-party-notices.txt"), "utf8");
  const analyticsLicense = readFileSync(path.join(here, "../node_modules/@vercel/analytics/LICENSE"), "utf8").trim();
  const lenisLicense = readFileSync(path.join(here, "../node_modules/lenis/LICENSE"), "utf8").trim();
  const sonicsLicense = readFileSync(path.join(here, "../node_modules/sonics/LICENSE"), "utf8").trim();
  assert.match(notices, /@vercel\/analytics 2\.0\.1/);
  assert.ok(notices.includes(analyticsLicense), "Missing complete Vercel Analytics notice");
  assert.match(notices, /Lenis 1\.3\.32/);
  assert.ok(notices.includes(lenisLicense), "Missing complete Lenis notice");
  assert.match(notices, /Sonics 0\.3\.0/);
  assert.ok(notices.includes(sonicsLicense), "Missing complete Sonics notice");
  assert.ok(notices.includes(sonicsLicense.replace("2026 Philip Poloczek", "2026 Daniel Belyi")), "Missing Cuelume notice");
  assert.ok(notices.includes(sonicsLicense.replace("2026 Philip Poloczek", "2025 Lochie Axon")), "Missing web-haptics notice");
  const nextPackageDir = realpathSync(path.join(here, "../node_modules/next"));
  const swcLicense = readFileSync(path.join(nextPackageDir, "../@swc/helpers/LICENSE"), "utf8").trim();
  assert.ok(notices.includes(swcLicense), "Missing complete SWC helpers notice");
  assert.match(notices, /core-js 3\.38\.1 \(Next\.js legacy browser polyfill\)/);
  assert.match(notices, /Copyright \(c\) 2014-2024 Denis Pushkarev/);
  for (const source of ["next/license.md", "react/LICENSE", "react-dom/LICENSE", "next/dist/compiled/react/LICENSE", "next/dist/compiled/react-dom/LICENSE", "next/dist/compiled/react-server-dom-turbopack/LICENSE", "next/dist/compiled/scheduler/LICENSE", "next/dist/compiled/process/LICENSE", "tailwindcss/LICENSE"]) {
    assert.ok(notices.includes(readFileSync(path.join(here, "../node_modules", source), "utf8").trim()), `Missing complete notice: ${source}`);
  }
});
