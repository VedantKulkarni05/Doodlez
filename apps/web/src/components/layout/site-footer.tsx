import { CelebratingStickman, PocketGhost } from "doodlez-bits";
import Image from "next/image";
import Link from "next/link";
import { Container } from "@/components/ui/container";

const repo = "https://github.com/VedantKulkarni05/Doodlez-Bits";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <Container>
        <div className="closing-invitation">
          <h2>Make your next project<br className="closing-break" /> a little more playful.</h2>
          <Link href="/stickers/" className="button closing-button">Explore stickers</Link>
          <div className="closing-art" aria-hidden="true">
            <CelebratingStickman size={124} theme="light" variant="plain" />
            <PocketGhost size={118} theme="light" variant="sticker" className="closing-ghost" />
          </div>
        </div>
        <div className="footer-grid">
          <div className="footer-brand">
            <Link href="/" aria-label="Doodlez Bits home">
              <Image src="/brand/signature-paper.svg" alt="" width={180} height={58} unoptimized />
            </Link>
            <p>Original SVG stickers for the web.</p>
          </div>
          <nav aria-label="Explore Doodlez Bits" className="footer-links">
            <h3>Explore</h3>
            <Link href="/stickers/">All stickers</Link>
            <Link href="/#stickers">Featured stickers</Link>
            <Link href="/stickers/#collections">Collections</Link>
            <Link href="/#examples">Usage examples</Link>
          </nav>
          <nav aria-label="Developer resources" className="footer-links">
            <h3>Developers</h3>
            <Link href="/docs/installation/">Installation</Link>
            <Link href="/docs/usage/">React usage</Link>
            <Link href="/docs/svg-png/">SVG downloads</Link>
            <Link href="/docs/">Documentation</Link>
          </nav>
          <nav aria-label="Project resources" className="footer-links">
            <h3>Project</h3>
            <a href={repo}>GitHub (private)</a>
            <a href={`${repo}/blob/main/CONTRIBUTING.md`}>Contributing</a>
            <Link href="/docs/license/">License</Link>
            <Link href="/docs/license/#privacy">Privacy &amp; analytics</Link>
          </nav>
        </div>
        <p className="footer-status">Doodlez Bits · Project in development</p>
      </Container>
    </footer>
  );
}
