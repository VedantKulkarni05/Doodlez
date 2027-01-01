import Image from "next/image";
import Link from "next/link";
import { Container } from "@/components/ui/container";
import { ThemeSelect } from "@/components/ui/theme-select";
import { MobileNavigation } from "./mobile-navigation";
import { NavigationLinks } from "./navigation-links";

export function SiteHeader() {
  return (
    <header className="site-header">
      <Container className="header-inner">
        <Link href="/" className="brand-link" aria-label="Doodlez Bits home">
          <Image className="light-only" src="/brand/signature-ink.svg" width={140} height={45} alt="" unoptimized />
          <Image className="dark-only" src="/brand/signature-paper.svg" width={140} height={45} alt="" unoptimized />
        </Link>
        <nav aria-label="Main navigation" className="header-nav desktop-navigation">
          <NavigationLinks />
          <ThemeSelect />
          <Link className="button button--primary header-install" href="/docs/installation/">Install guide</Link>
        </nav>
        <div className="mobile-header-actions">
          <Link className="nav-link" href="/docs/installation/" aria-label="npm installation instructions">npm</Link>
          <MobileNavigation />
        </div>
      </Container>
    </header>
  );
}
