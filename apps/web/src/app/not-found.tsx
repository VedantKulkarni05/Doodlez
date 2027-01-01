import Link from "next/link";
import { ThinkingStickman } from "doodlez-bits";
import { Container } from "@/components/ui/container";
import { ThemeArt } from "@/components/landing/theme-art";

export default function NotFound() {
  return (
    <Container className="not-found-page">
      <ThemeArt art={ThinkingStickman} size={150} />
      <h1 className="section-heading">Page not found</h1>
      <p>This page may have moved, or the sticker is not available.</p>
      <Link href="/stickers/" className="button button--primary">Browse all stickers</Link>
    </Container>
  );
}
