import { pageMetadata, SITE_TITLE, SITE_DESCRIPTION } from "@/lib/site-seo";
import { Hero } from "@/components/landing/hero";
import { FeaturedGallery } from "@/components/landing/featured-gallery";
import { UsageExamples } from "@/components/landing/usage-examples";
import { IntegrationGuide } from "@/components/landing/integration-guide";
import { findSticker } from "@/lib/catalog";
import featured from "@/lib/featured-catalog.json";

export const metadata = pageMetadata(SITE_TITLE, SITE_DESCRIPTION, "/");

export default function Home() {
  const emptyArt = findSticker("thinking");
  if (!emptyArt) throw new Error("Missing Thinking Stickman");
  return (
    <>
      <Hero />
      <FeaturedGallery items={featured} emptyArt={emptyArt} />
      <UsageExamples />
      <IntegrationGuide />
    </>
  );
}
