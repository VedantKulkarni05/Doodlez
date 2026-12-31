# Doodlez

**A little more personality for the web.**

Doodlez is an upcoming collection of original, customizable SVG stickers for developers, designers and creators. Think expressive stickmen, playful objects, little mascots and hand-drawn doodles that bring a human touch to digital projects.

Use them to illustrate a technical blog, annotate a portfolio, brighten a product landing page or add character to an empty state.

> **In development.** The initial four-sticker local package and generation engine are implemented for review. The public npm package and sticker explorer are not available yet.

## What's coming

- **Original illustrations** — a cohesive, hand-drawn visual style across six collections.
- **React and TypeScript** — individually importable components with typed customization props.
- **Lightweight SVGs** — scalable, crisp artwork designed for modern web projects.
- **Flexible styling** — adjustable size, rotation, theme and supported accent colors, with plain and sticker variants where available.
- **Optional motion** — subtle hover effects through a separate CSS-based integration.
- **Sticker explorer** — browse, search and customize illustrations, copy JSX, and download transparent SVG and PNG files.

## Collections

| Collection | What you'll find |
| --- | --- |
| Stickmen | Coding, thinking, celebrating and everyday expressive poses |
| Tech & Creative | Terminals, developer tools and design-inspired objects |
| Playful Objects | Coffee, plants and everyday objects with personality |
| Doodles & Symbols | Arrows, underlines, highlights and hand-drawn shapes |
| Mascots | Original little characters and friendly creatures |
| Flags & Badges | Expressive badges and planned flag illustrations |

## Developer experience

The following examples work with the local private four-sticker package. The API may change before the first release.

### Installation

The intended installation command, once the package is published under its proposed name, is:

```bash
npm install doodlez
```

### Add a little personality

```tsx
import { Coffee, CodingStickman, CurvedArrow } from "doodlez";

export function ProjectIntro() {
  return (
    <section>
      <Coffee size={120} variant="sticker" accent="#FFD65A" rotate={-8} />
      <CodingStickman size={160} aria-label="A stickman writing code" />
      <CurvedArrow size={88} />
    </section>
  );
}
```

Each illustration can be imported by name. The private four-asset package passed tree-shaking, React 18.3.1 and 19.3.1 server rendering and Next.js 16.5.3 Server Components. The candidate peer range is ^18.3.1 || ^19.3.1; full collection and release compatibility checks are still ahead.

### Bring stickers to life

```tsx
import { Coffee } from "doodlez";
import { InteractiveSticker } from "doodlez/interactions";
import "doodlez/interactions.css";

export function AnimatedCoffee() {
  return (
    <InteractiveSticker effect="pop">
      <Coffee size={120} />
    </InteractiveSticker>
  );
}
```

The optional motion interface is designed to keep static stickers lightweight and respect reduced-motion preferences. The four-asset pilot passed Chromium hydration, keyboard and motion tests including reduced-motion and touch emulation. Broader browser and release testing remains planned.

## Project progress

- [x] Illustration style and pilot collection
- [x] Brand identity and website design direction
- [x] SVG-to-React pipeline and export proof of concept
- [x] Local package foundation and build checks
- [ ] Production package and sticker collection
- [ ] Public sticker explorer and documentation
- [ ] Compatibility, accessibility and release checks
- [ ] First npm release

## Local development

The private pnpm workspace exports four pilot stickers. Use Node.js 22, pnpm 12.29.0 and Python 3 (standard-library generator; no Python package dependencies for core checks).

```bash
pnpm install --frozen-lockfile
pnpm run validate
pnpm run generate
pnpm run check
```

The check validates generated file freshness, SVG-engine regression tests, strict TypeScript, React server rendering and the local package contents. Canonical artwork is under assets/; generated TSX, catalog and SVG presets are derived under packages/react/src/generated/. Do not edit those derived files manually. No npm publication is performed.

## Contributing

Doodlez is being built with original artwork and a consistent design language. Public contributions will open once the asset guidelines and project tooling are ready.

See [CONTRIBUTING.md](CONTRIBUTING.md) for the proposed contribution workflow.

## License

Doodlez is intended to be open source. Licensing for the code and artwork will be finalized before the public release.
