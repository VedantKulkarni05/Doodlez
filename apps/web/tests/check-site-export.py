"""Inspect every actual exported route and local resource without browser dependencies."""
from collections import Counter
from html.parser import HTMLParser
import gzip
import json
import os
from pathlib import Path
import re
import struct
from xml.etree import ElementTree as ET
from urllib.parse import unquote, urljoin, urlsplit

WEB = Path(__file__).resolve().parents[1]
OUT = WEB / "out"
ORIGIN = "https://doodlez.invalid"


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__(convert_charrefs=True)
        self.path = path
        self.ids = Counter()
        self.tags = Counter()
        self.meta = {}
        self.properties = {}
        self.canonical = []
        self.links = []
        self.title = ""
        self.in_title = False
        self.lang = ""
        self.feed(path.read_text(encoding="utf-8"))
        self.close()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        self.tags[tag] += 1
        if "id" in attrs:
            self.ids[attrs["id"]] += 1
        if tag == "html":
            self.lang = attrs.get("lang")
        if tag == "title":
            self.in_title = True
        if tag == "meta" and "name" in attrs:
            self.meta[attrs["name"]] = attrs.get("content", "")
        if tag == "meta" and "property" in attrs:
            self.properties[attrs["property"]] = attrs.get("content", "")
        if tag == "link" and attrs.get("rel") == "canonical":
            self.canonical.append(attrs.get("href"))
        if tag == "img":
            assert "alt" in attrs, f"{self.path}: missing image alt"
            assert attrs.get("width") and attrs.get("height"), f"{self.path}: missing image dimensions"
        if tag in ("a", "link") and "href" in attrs:
            self.links.append((tag, attrs["href"]))
        if tag in ("img", "script", "source") and "src" in attrs:
            self.links.append((tag, attrs["src"]))

    def handle_endtag(self, tag):
        if tag == "title":
            self.in_title = False

    def handle_data(self, data):
        if self.in_title:
            self.title += data


def resolve(reference, base):
    url = urlsplit(urljoin(base, reference))
    if url.scheme != "https" or url.netloc != "doodlez.invalid":
        assert url.scheme not in ("javascript", "file"), f"Unexpected URL: {reference}"
        return None, None
    target = (OUT / unquote(url.path).lstrip("/")).resolve()
    assert target.is_relative_to(OUT.resolve()), f"Escaping output: {reference}"
    if target.is_dir():
        target = target / "index.html"
    assert target.is_file(), f"Missing local destination: {reference} from {base}"
    return target, unquote(url.fragment)


def main():
    catalog = json.loads((WEB / "src/lib/explorer-catalog.json").read_text())
    routes = {"index.html", "stickers/index.html", "docs/index.html"}
    routes |= {f"stickers/{item['slug']}/index.html" for item in catalog}
    routes |= {f"docs/{slug}/index.html" for slug in (
        "installation", "usage", "customization", "interactions", "accessibility", "svg-png", "license"
    )}
    internal = {"404.html", "404/index.html", "_not-found/index.html"}
    actual = {str(path.relative_to(OUT)) for path in OUT.rglob("*.html")}
    assert routes <= actual, f"Missing pages: {routes - actual}"
    assert actual <= routes | internal, f"Unexpected exported pages: {actual - routes - internal}"
    assert "404.html" in actual, "Missing static 404 fallback"
    pages = {(OUT / name).resolve(): Page(OUT / name) for name in sorted(actual)}
    indexable = os.environ.get("DOODLEZ_INDEXABLE") == "1" and os.environ.get("VERCEL_ENV", "production") in ("", "production")
    origin = os.environ["DOODLEZ_SITE_URL"].rstrip("/") if indexable else None
    expected_urls = {origin + "/" + name.removesuffix("index.html") for name in routes} if origin else set()
    robots = (OUT / "robots.txt").read_text()
    assert "User-Agent: *" in robots
    if origin:
        assert "Allow: /" in robots and f"Sitemap: {origin}/sitemap.xml" in robots
    else:
        assert "Disallow: /" in robots and "Sitemap:" not in robots
    sitemap = ET.parse(OUT / "sitemap.xml").getroot()
    locations = [element.text for element in sitemap.findall(".//{http://www.sitemaps.org/schemas/sitemap/0.9}loc")]
    assert len(locations) == len(expected_urls) and set(locations) == expected_urls, "Incorrect sitemap"
    social = (OUT / "brand/social-preview.png").read_bytes()
    assert social == (WEB / "public/brand/social-preview.png").read_bytes()
    assert social.startswith(b"\x89PNG\r\n\x1a\n") and struct.unpack(">II", social[16:24]) == (1200, 630)
    titles = set()
    local_links = 0
    css_files = set()
    for path, page in pages.items():
        relative = str(path.relative_to(OUT))
        base = ORIGIN + "/" + relative
        assert page.lang == "en", relative
        assert page.tags["main"] == page.tags["h1"] == page.tags["title"] == 1, relative
        assert page.ids["main-content"] == 1 and ("a", "#main-content") in page.links, relative
        assert all(count == 1 for count in page.ids.values()), f"{relative}: duplicate IDs"
        assert page.title.strip() and page.meta.get("description"), f"{relative}: missing metadata"
        assert page.meta.get("viewport"), f"{relative}: missing viewport"
        if relative in routes:
            assert "Doodlez Bits" in page.title, f"{relative}: stale brand metadata: {page.title}"
            assert page.title not in titles, f"Duplicate route title: {page.title}"
            titles.add(page.title)
        else:
            assert "Page not found" in path.read_text(encoding="utf-8"), relative
        directives = {part.strip() for part in page.meta.get("robots", "").split(",")}
        if origin and relative in routes:
            canonical = origin + "/" + relative.removesuffix("index.html")
            assert directives == {"index", "follow"}, (relative, directives)
            assert page.canonical == [canonical], (relative, page.canonical)
            assert page.properties.get("og:url") == canonical, relative
            assert page.properties.get("og:image") == origin + "/brand/social-preview.png", relative
            assert page.meta.get("twitter:card") == "summary_large_image", relative
            assert page.meta.get("twitter:image") == origin + "/brand/social-preview.png", relative
        else:
            assert "noindex" in directives, (relative, directives)
            assert not page.canonical and "og:url" not in page.properties, relative
            if relative in routes:
                assert "nofollow" in directives, relative
        for tag, reference in page.links:
            target, fragment = resolve(reference, base)
            if target is None:
                continue
            local_links += 1
            if tag == "a" and fragment and target in pages:
                assert pages[target].ids[fragment] == 1, f"{relative}: broken anchor {reference}"
            if target.suffix == ".css":
                css_files.add(target)

    # Guard against accidentally inspecting an export from before the motion pass.
    assert pages[(OUT / "index.html").resolve()].title == "Doodlez Bits — SVG stickers for developers and designers"
    assert 'class="stable-label"' in (OUT / "index.html").read_text()
    assert 'class="stable-label"' in (OUT / "stickers/coffee/index.html").read_text()
    emitted_css = "\n".join(css.read_text() for css in css_files)
    for animation in ("hero-lead-in", "hero-sticker-place", "hero-support-in", "sticker-scroll-reveal"):
        assert re.search(r"@keyframes\s+" + re.escape(animation) + r"\s*\{", emitted_css), (
            f"Website animation not emitted: {animation}"
        )
    # Check CSS resources (including local font files) using the emitted CSS paths.
    for css in css_files:
        base = ORIGIN + "/" + str(css.relative_to(OUT))
        for match in re.finditer(r"url\(\s*[\"']?([^\"')]+)[\"']?\s*\)", css.read_text()):
            reference = match.group(1).strip()
            if reference and not reference.startswith(("data:", "#")):
                resolve(reference, base)

    print(f"PASS SEO: {len(locations)} sitemap URLs, robots, canonical/social metadata, 1200×630 preview PNG")
    print(f"PASS {len(routes)} public routes + {len(actual - routes)} fallback exports; {local_links} local references, metadata, anchors, image dimensions and CSS resources")
    print("Per-route referenced JS/CSS: unique files, raw and gzip estimate (not browser transfer or CWV)")
    for name in ("index.html", "stickers/index.html", "stickers/coffee/index.html", "docs/index.html"):
        page = pages[(OUT / name).resolve()]
        targets = {resolve(reference, ORIGIN + "/" + name)[0] for _, reference in page.links}
        chunks = [target.read_bytes() for target in targets if target and target.suffix in (".js", ".css")]
        print(f"  {name}: {len(chunks)} files, {sum(map(len, chunks)):,} B raw, {sum(len(gzip.compress(chunk, mtime=0)) for chunk in chunks):,} B gzip")


if __name__ == "__main__":
    main()
