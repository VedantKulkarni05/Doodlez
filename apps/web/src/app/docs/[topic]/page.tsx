import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site-seo";
import { notFound } from "next/navigation";
import { DocumentationPage } from "@/components/docs/documentation-page";
import { DocsContent } from "@/components/docs/docs-content";
import { DOC_TOPICS, docsHref, findDoc } from "@/lib/docs";

type RouteProps = { params: Promise<{ topic: string }> };

export const dynamicParams = false;
export function generateStaticParams() {
  return DOC_TOPICS.filter(({ slug }) => slug !== "").map(({ slug }) => ({ topic: slug }));
}

export async function generateMetadata({ params }: RouteProps): Promise<Metadata> {
  const topic = findDoc((await params).topic);
  return topic && topic.slug ? pageMetadata(`${topic.title} | Doodlez Bits`, topic.description, docsHref(topic.slug)) : { title: "Documentation not found | Doodlez Bits", robots: { index: false, follow: false } };
}

export default async function DocsTopicPage({ params }: RouteProps) {
  const topic = findDoc((await params).topic);
  if (!topic || !topic.slug) notFound();
  return <DocumentationPage topic={topic}><DocsContent topic={topic} /></DocumentationPage>;
}
