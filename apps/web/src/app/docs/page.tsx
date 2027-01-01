import { pageMetadata } from "@/lib/site-seo";
import { DocumentationPage } from "@/components/docs/documentation-page";
import { DocsContent } from "@/components/docs/docs-content";
import { DOC_TOPICS } from "@/lib/docs";

const topic = DOC_TOPICS[0];
export const metadata = pageMetadata("Getting started | Doodlez Bits", topic.description, "/docs/");

export default function DocsPage() {
  return <DocumentationPage topic={topic}><DocsContent topic={topic} /></DocumentationPage>;
}
