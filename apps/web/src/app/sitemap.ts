import { stickerCatalog } from "@/lib/catalog";
import { DOC_TOPICS, docsHref } from "@/lib/docs";
import { sitemapEntries } from "@/lib/site-seo";

export const dynamic = "force-static";
export default function sitemap() {
  return sitemapEntries([
    "/", "/stickers/",
    ...stickerCatalog.map(({ slug }) => `/stickers/${slug}/`),
    ...DOC_TOPICS.map(({ slug }) => docsHref(slug)),
  ]);
}
