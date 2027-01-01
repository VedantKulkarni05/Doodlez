import { pageMetadata } from "@/lib/site-seo";
import { Container } from "@/components/ui/container";
import { StickerExplorer } from "@/components/explorer/sticker-explorer";
import { findSticker, stickerCatalog } from "@/lib/catalog";

export const metadata = pageMetadata("Explore stickers | Doodlez Bits",
  "Browse original Doodlez Bits stickers by collection, name, tag or use case.", "/stickers/");

export default function StickersPage() {
  // The illustrated empty state is part of the design and must remain in the catalog.
  const thinking = findSticker("thinking");
  if (!thinking) throw new Error("Missing thinking sticker for explorer empty state");
  return (
    <Container className="explorer-page">
      <h1 className="explorer-heading">Explore stickers</h1>
      <p className="explorer-description">Find the right little detail for your next project.</p>
      <StickerExplorer items={stickerCatalog} emptyArt={thinking} />
    </Container>
  );
}
