# Doodlez

**A little more personality for the web.**

Doodlez is an upcoming collection of original, customizable SVG stickers for developers, designers and creators. Think expressive stickmen, playful objects, little mascots and hand-drawn doodles that bring a human touch to digital projects.

Use them to illustrate a technical blog, annotate a portfolio, brighten a product landing page or add character to an empty state.

> **In development.** The local generation engine and 52 eligible illustrations are implemented for review. The public npm package and sticker explorer are not available yet.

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

The following examples work with the local private pilot package. The API may change before the first release.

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

Each illustration can be imported by name. The 52-asset candidate passed packed React 18.3.1 and 19.3.1 server rendering, TypeScript consumer declarations, Next.js 16.5.3 and Vite 8.4.1 production builds. The candidate peer range is ^18.3.1 || ^19.3.1; exact tested versions are recorded, not every version in the range.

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

For dark backgrounds, pass `theme="dark"` and, for a transparent unbacked illustration, `variant="plain"`. Selected outer outlines receive a subtle contrast edge while the original interior ink and details stay intact. The authored white sticker backing remains unchanged. Custom colors and arbitrary backgrounds need a visual check.

The optional motion interface is designed for decorative children only, keeps static stickers lightweight and respects reduced-motion preferences. The 52-asset package passed the representative Chromium consumer fixture: hydration, keyboard, responsive sizing, hover interruption, reduced motion and touch emulation. Broader browser and release testing remains planned.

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

The private pnpm workspace exports 52 eligible illustrations (284 standalone SVG presets generated locally). Use Node.js 22, pnpm 12.29.0 and Python 3 (standard-library generator; no Python package dependencies for core checks).

```bash
pnpm install --frozen-lockfile
pnpm run validate
pnpm run generate
pnpm run check
```

The check validates generated file freshness, SVG-engine regression tests, strict TypeScript, React server rendering and the local package contents. Canonical artwork is under assets/; generated TSX, catalog and SVG presets are derived under packages/react/src/generated/. Do not edit those derived files manually. No npm publication is performed.

For packed consumer compatibility and browser checks (registry and Chromium access required):

```bash
bash examples/compatibility/run.sh --browser --vite
```

This uses isolated consumer installs, not the workspace dependency graph.

For artwork changes, also run the development-only contrast review (requires Pillow and `rsvg-convert`):

```bash
pnpm run review:contrast --sheets /tmp/doodlez-review
```

It checks dark preset perimeter contrast on two reference backgrounds and generates 48px/96px sheets for visual inspection. This is a screening heuristic, not an accessibility certification.

## Contributing

Doodlez is being built with original artwork and a consistent design language. Public contributions will open once the asset guidelines and project tooling are ready.

See [CONTRIBUTING.md](CONTRIBUTING.md) for the proposed contribution workflow.

## License

Doodlez is intended to be open source. Licensing for the code and artwork will be finalized before the public release.
