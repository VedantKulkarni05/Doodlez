import Link from "next/link";

export function NavigationLinks() {
  return (
    <>
      <Link className="nav-link" href="/stickers/">Stickers</Link>
      <Link className="nav-link" href="/docs/">Docs</Link>
      <Link className="nav-link" href="/docs/installation/" aria-label="npm installation instructions">npm</Link>
      <a className="nav-link" href="https://github.com/VedantKulkarni05/Doodlez-Bits">GitHub</a>
    </>
  );
}
