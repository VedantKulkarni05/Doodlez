import type { Metadata } from "next";
import { DocumentationPage } from "@/components/docs/documentation-page";
import { DocsContent } from "@/components/docs/docs-content";
import { DOC_TOPICS } from "@/lib/docs";

const topic = DOC_TOPICS[0];
export const metadata: Metadata = { title: "Getting started | Doodlez", description: topic.description };

export default function DocsPage() {
  return <DocumentationPage topic={topic}><DocsContent topic={topic} /></DocumentationPage>;
}
