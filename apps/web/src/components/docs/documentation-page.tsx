import type { ReactNode } from "react";
import Link from "next/link";
import { Container } from "@/components/ui/container";
import { DOC_TOPICS, docsHref, type DocTopic } from "@/lib/docs";

function TopicLinks({ current }: { current: DocTopic }) {
  return DOC_TOPICS.map((topic) => (
    <Link key={topic.slug} href={docsHref(topic.slug)} aria-current={topic.slug === current.slug ? "page" : undefined}>
      {topic.title}
    </Link>
  ));
}

export function DocumentationPage({ topic, children }: { topic: DocTopic; children: ReactNode }) {
  return (
    <Container className="docs-layout">
      <aside className="docs-sidebar" aria-label="Documentation sidebar">
        <h2>Documentation</h2>
        <nav aria-label="Documentation topics"><TopicLinks current={topic} /></nav>
      </aside>
      <details key={topic.slug} className="docs-mobile-nav">
        <summary>Documentation · {topic.title}</summary>
        <nav aria-label="Documentation topics"><TopicLinks current={topic} /></nav>
      </details>
      <article className="docs-content">
        <h1 id="docs-title" className="display-heading">{topic.title}</h1>
        <p className="docs-description">{topic.description}</p>
        {children}
      </article>
      <aside className="docs-toc" aria-label="Page contents sidebar">
        <nav aria-label="On this page">
          <h2>On this page</h2>
          {topic.sections.map((section) => <a key={section.id} href={`#${section.id}`}>{section.title}</a>)}
        </nav>
      </aside>
    </Container>
  );
}

export function DocSection({ topic, id, children }: { topic: DocTopic; id: string; children: ReactNode }) {
  const section = topic.sections.find((item) => item.id === id);
  if (!section) throw new Error(`Unknown documentation section: ${topic.slug}#${id}`);
  return (
    <section id={section.id} className="docs-section" aria-labelledby={`${section.id}-heading`}>
      <h2 id={`${section.id}-heading`} className="section-heading">{section.title}</h2>
      {children}
    </section>
  );
}
