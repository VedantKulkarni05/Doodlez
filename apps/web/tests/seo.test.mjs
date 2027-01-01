import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { URL } from "node:url";
import { siteOrigin, pageMetadata, robotsPolicy, sitemapEntries, SOCIAL_IMAGE } from "../src/lib/site-seo.ts";
import { DOC_TOPICS, docsHref } from "../src/lib/docs.ts";

const origin = "https://example.invalid";
const enabled = { DOODLEZ_INDEXABLE: "1", DOODLEZ_SITE_URL: origin };
const catalog = JSON.parse(readFileSync(new URL("../src/lib/explorer-catalog.json", import.meta.url)));
const paths = ["/", "/stickers/", ...catalog.map(({ slug }) => `/stickers/${slug}/`), ...DOC_TOPICS.map(({ slug }) => docsHref(slug))];

test("indexing is opt-in and previews never infer a canonical host", () => {
  assert.equal(siteOrigin({}), null);
  assert.equal(siteOrigin({ DOODLEZ_SITE_URL: origin }), null);
  assert.equal(siteOrigin({ ...enabled, VERCEL_ENV: "preview" }), null);
  assert.equal(siteOrigin({ ...enabled, VERCEL_ENV: "production" }), origin);
  assert.equal(siteOrigin({ ...enabled, DOODLEZ_SITE_URL: origin + "/" }), origin);
  assert.throws(() => siteOrigin({ DOODLEZ_INDEXABLE: "1" }));
  for (const url of ["http://example.invalid", origin + "/path", origin + "?x=1", origin + "#x", "https://user@example.invalid", "https://localhost", "https://127.0.0.1", "https://example.invalid:444", "https://example.invalid:443", origin + "/a/..", " " + origin]) {
    assert.throws(() => siteOrigin({ ...enabled, DOODLEZ_SITE_URL: url }), url);
  }
});

test("preview metadata has no canonical or social URL and sitemap is empty", () => {
  assert.deepEqual(pageMetadata("Title", "Description", "/", null), {
    title: "Title", description: "Description", robots: { index: false, follow: false },
  });
  assert.deepEqual(robotsPolicy(null), { rules: { userAgent: "*", disallow: "/" } });
  assert.deepEqual(sitemapEntries(paths, null), []);
});

test("indexable metadata and sitemap use the exact configured origin", () => {
  assert.equal(paths.length, 62);
  assert.equal(new Set(paths).size, paths.length);
  const entries = sitemapEntries(paths, origin);
  assert.deepEqual(entries.map(({ url }) => url), paths.map(path => origin + path));
  for (const path of paths) {
    const metadata = pageMetadata("Title", "Description", path, origin);
    assert.equal(metadata.alternates.canonical, origin + path);
    assert.equal(metadata.openGraph.url, origin + path);
    assert.equal(metadata.openGraph.images[0].url, origin + SOCIAL_IMAGE);
    assert.deepEqual(metadata.twitter.images, [origin + SOCIAL_IMAGE]);
    assert.deepEqual(metadata.robots, { index: true, follow: true });
  }
  assert.deepEqual(robotsPolicy(origin), {
    rules: { userAgent: "*", allow: "/" }, sitemap: origin + "/sitemap.xml",
  });
});

test("branded social image is a 1200 by 630 PNG", () => {
  const img = readFileSync(new URL("../public" + SOCIAL_IMAGE, import.meta.url));
  assert.equal(img.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
  assert.equal(img.readUInt32BE(16), 1200);
  assert.equal(img.readUInt32BE(20), 630);
});
