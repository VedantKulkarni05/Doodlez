import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site-seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/ui/container";
import { StickerCustomizer } from "@/components/customizer/sticker-customizer";
import templates from "@/lib/customizer-templates.json";
import type { StickerTemplate } from "@/lib/customizer";
import { findSticker, stickerCatalog } from "@/lib/catalog";

type RouteProps = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export function generateStaticParams() {
  return stickerCatalog.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: RouteProps): Promise<Metadata> {
  const item = findSticker((await params).slug);
  return item ? pageMetadata(`${item.name} | Doodlez Bits`, item.description, `/stickers/${item.slug}/`) : { title: "Sticker not found | Doodlez Bits", robots: { index: false, follow: false } };
}

const stickerTemplates: Readonly<Record<string, StickerTemplate>> = templates;
export default async function StickerPage({ params }: RouteProps) {
  const item = findSticker((await params).slug);
  if (!item) notFound();
  return (
    <Container className="sticker-detail">
      <Link href="/stickers/" className="detail-back">← All stickers</Link>
      <h1 className="explorer-heading">{item.name}</h1>
      <p className="detail-description">{item.collection} · {item.description}</p>
      <StickerCustomizer item={item} template={stickerTemplates[item.slug]} />
    </Container>
  );
}
