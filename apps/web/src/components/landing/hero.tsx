import { Container } from "@/components/ui/container";
import Link from "next/link";
import { CopyCommand } from "@/components/ui/copy-command";
import { HeroArt } from "./hero-art";

export function Hero() {
  return (
    <section className="landing-hero" aria-labelledby="hero-heading">
      <Container className="hero-layout">
        <div className="hero-copy">
          <h1 id="hero-heading" className="hero-heading">
            A little more <span>personality.</span>
          </h1>
          <p className="hero-description">Original SVG stickers for your websites, portfolios and technical writing.</p>
          <div id="install" className="hero-install" tabIndex={-1}>
            <div className="hero-actions">
              <Link href="/stickers/" className="button button--primary hero-browse">Browse stickers</Link>
              <CopyCommand command="npm install doodlez-bits" />
            </div>
            <p id="hero-availability" className="hero-availability">
              Published on npm as doodlez-bits@1.0.0.
            </p>
          </div>
        </div>
        <HeroArt />
      </Container>
    </section>
  );
}
