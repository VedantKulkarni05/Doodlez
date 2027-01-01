/** Assert the actual static docs routes, navigation, section anchors and notice files. */
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { DOC_TOPICS, DOC_EXAMPLES, docsHref } from "../src/lib/docs.ts";

const relative = (path) => new globalThis.URL(path, import.meta.url);
const root = relative("../out/docs/");
const hasLink = (html, href) => html.includes(`href="${href}"`) || html.includes(`href="${href.replace(/\/$/, "")}"`);
const dirNames = readdirSync(root, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && statSync(relative(`../out/docs/${entry.name}/index.html`), { throwIfNoEntry: false })?.isFile())
  .map(({ name }) => name);
assert.deepEqual(new Set(dirNames), new Set(DOC_TOPICS.filter(({ slug }) => slug).map(({ slug }) => slug)));

const snippets = new Set();
const unescape = (str) => str.replace(/&(?:amp|lt|gt|quot|#x27);/g, (entity) => ({"&amp;":"&", "&lt;":"<", "&gt;":">", "&quot;":'"', "&#x27;":"'"}[entity]));
for (const topic of DOC_TOPICS) {
  const html = readFileSync(relative(`../out${docsHref(topic.slug)}index.html`), "utf8");
  assert.match(html, /id="docs-title"/);
  assert.match(html, /<aside class="docs-sidebar" aria-label="Documentation sidebar">/);
  assert.match(html, /<aside class="docs-toc" aria-label="Page contents sidebar">/);
  for (const match of html.matchAll(/<pre><code>([\s\S]*?)<\/code><\/pre>/g)) snippets.add(unescape(match[1]));
  for (const other of DOC_TOPICS) assert.ok(hasLink(html, docsHref(other.slug)), `Missing topic link ${other.slug} from ${topic.slug}`);
  for (const { id } of topic.sections) {
    assert.ok(html.includes(`href="#${id}"`), `Missing section link ${topic.slug}#${id}`);
    assert.equal([...html.matchAll(new RegExp(`\\bid="${id}"`, "g"))].length, 1, `Section target ${topic.slug}#${id}`);
  }
  const selected = [...html.matchAll(/<a\b[^>]*aria-current="page"[^>]*>/g)];
  assert.equal(selected.length, 2, `Selected topic in desktop and mobile navigation: ${topic.slug}`);
  assert.ok(selected.every(([anchor]) => hasLink(anchor, docsHref(topic.slug))));
}
for (const [name, code] of Object.entries(DOC_EXAMPLES)) assert.ok(snippets.has(code), `Missing exact displayed example: ${name}`);
const interactions = readFileSync(relative("../out/docs/interactions/index.html"), "utf8");
const styles = [...interactions.matchAll(/<link\b[^>]*href="([^"]+\.css)"[^>]*>/g)].map(([, href]) => readFileSync(relative(`../out${href}`), "utf8"));
assert.ok(styles.some((css) => css.includes(".doodlez-motion") && css.includes("prefers-reduced-motion")), "The live interaction example includes the package stylesheet");
const home = readFileSync(relative("../out/index.html"), "utf8");
assert.doesNotMatch(home, /package not yet published|after release|npm release coming soon|release pending|Project in development/i);
for (const slug of ["", "installation", "usage", "svg-png", "license"]) {
  assert.ok(hasLink(home, docsHref(slug)), `Homepage missing documentation link: ${slug}`);
}
const quickstart = readFileSync(relative("../out/docs/index.html"), "utf8");
assert.match(quickstart, /npm install doodlez-bits/);
assert.match(quickstart, /Install Doodlez Bits from npm/);
assert.doesNotMatch(quickstart, /private release candidate|package not yet published/i);
assert.match(quickstart, /<svg\b[^>]*width="120"/);
const licensePage = readFileSync(relative("../out/docs/license/index.html"), "utf8");
const readme = readFileSync(relative("../../../README.md"), "utf8");
assert.match(licensePage, /MIT applies to Doodlez Bits code and artwork/);
assert.doesNotMatch(licensePage, /Privacy &amp; analytics|id="privacy"/);
assert.doesNotMatch(home, /footer-privacy|Vercel Web Analytics reports|https:\/\/vercel\.com\/docs\/analytics\/privacy-policy/);
assert.ok(readme.includes("https://vercel.com/docs/analytics/privacy-policy"), "Missing repository analytics disclosure");
assert.doesNotMatch(home, /GitHub \(private\)|>Analytics privacy</);
assert.doesNotMatch(licensePage, /private repository|repository is currently private|Public contributions are not open yet/i);
assert.doesNotMatch(home, /href="\/docs\/license\/#privacy"/);
assert.doesNotMatch(licensePage, /id="third-party"/);
for (const name of ["BricolageGrotesque-OFL.txt", "Inter-OFL.txt", "JetBrainsMono-OFL.txt"]) {
  assert.ok(!licensePage.includes(`/licenses/${name}`), `Font notices should not appear in the website docs: ${name}`);
  assert.ok(readme.includes(`apps/web/public/licenses/${name}`), `Missing README font credit: ${name}`);
  assert.deepEqual(readFileSync(relative(`../out/licenses/${name}`)), readFileSync(relative(`../public/licenses/${name}`)));
}
assert.ok(licensePage.includes('/licenses/Doodlez-Bits-MIT.txt'));
assert.deepEqual(readFileSync(relative("../out/licenses/Doodlez-Bits-MIT.txt")), readFileSync(relative("../../../LICENSE")));
const thirdParty = "Third-party-notices.txt";
assert.deepEqual(readFileSync(relative(`../out/licenses/${thirdParty}`)), readFileSync(relative(`../public/licenses/${thirdParty}`)));
globalThis.console.log(`Static documentation export: ${DOC_TOPICS.length} pages, all topic links, section anchors, selected route, install preview, README font credits and distributed notices verified.`);
