import type { Metadata, MetadataRoute } from "next";

export const SITE_NAME = "Doodlez Bits";
export const SITE_TITLE = "Doodlez Bits — SVG stickers for developers and designers";
export const SITE_DESCRIPTION = "Original customizable SVG stickers for developers, designers and creators.";
export const SOCIAL_IMAGE = "/brand/social-preview.png";

// Indexing is opt-in at build time. Never infer the canonical host from a preview URL.
export function siteOrigin(env: NodeJS.ProcessEnv = process.env): string | null {
  if (env.VERCEL_ENV && env.VERCEL_ENV !== "production") return null;
  if (env.DOODLEZ_INDEXABLE !== "1") return null;
  const value = env.DOODLEZ_SITE_URL;
  if (!value) throw new Error("DOODLEZ_SITE_URL is required when indexing is enabled");
  const url = new URL(value);
  if (url.protocol !== "https:" || url.username || url.password || url.port ||
      url.pathname !== "/" || url.search || url.hash || !url.hostname.includes(".") ||
      url.hostname.endsWith(".localhost") || /^[\d.]+$/.test(url.hostname) ||
      (value !== url.origin && value !== url.origin + "/")) {
    throw new Error("DOODLEZ_SITE_URL must be an HTTPS origin without a path, credentials, port or query");
  }
  return url.origin;
}

export function pageMetadata(title: string, description: string, path: string, origin = siteOrigin()): Metadata {
  if (!origin) return { title, description, robots: { index: false, follow: false } };
  const canonical = new URL(path, origin).href;
  const image = new URL(SOCIAL_IMAGE, origin).href;
  return {
    title, description, robots: { index: true, follow: true },
    alternates: { canonical },
    openGraph: {
      type: "website", siteName: SITE_NAME, title, description, url: canonical,
      images: [{ url: image, width: 1200, height: 630, alt: "Doodlez Bits logo and six original sticker illustrations" }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export function robotsPolicy(origin = siteOrigin()): MetadataRoute.Robots {
  // noindex meta is the indexing guard for preview pages; robots.txt is not access control.
  return origin
    ? { rules: { userAgent: "*", allow: "/" }, sitemap: new URL("/sitemap.xml", origin).href }
    : { rules: { userAgent: "*", disallow: "/" } };
}

export function sitemapEntries(paths: readonly string[], origin = siteOrigin()): MetadataRoute.Sitemap {
  // The unconfigured export has an empty, unadvertised sitemap, not placeholder URLs.
  return origin ? paths.map((path) => ({ url: new URL(path, origin).href })) : [];
}
