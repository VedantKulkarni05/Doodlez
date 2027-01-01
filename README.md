# Doodlez Bits

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/media/readme-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="docs/media/readme-light.svg">
    <img alt="Doodlez Bits — coding stickman, headphones, coffee, curved arrow, pocket ghost and red flag" src="docs/media/readme-light.svg" width="1040">
  </picture>
</p>

**A little more personality for the web.**

Original, customizable SVG stickers for developers, designers and creators. Add a human touch to portfolios, technical blogs, product interfaces and empty states.

**52 illustrations · 6 collections · 284 generated SVG presets**

> **Release status.** The [`doodlez-bits@1.0.0`](https://www.npmjs.com/package/doodlez-bits) npm package is published. Explore the website at [doodlez-bits.vercel.app](https://doodlez-bits.vercel.app).

## What Doodlez Bits offers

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
| Flags & Badges | Expressive badges and pennants |

## Developer experience

The examples below target the published `doodlez-bits@1.0.0` package.

### Installation

Install v1.0.0 from npm:

```bash
npm install doodlez-bits
```

### Add a little personality

```tsx
import { Coffee, CodingStickman, CurvedArrow } from "doodlez-bits";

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
import { Coffee } from "doodlez-bits";
import { InteractiveSticker } from "doodlez-bits/interactions";
import "doodlez-bits/interactions.css";

export function AnimatedCoffee() {
  return (
    <InteractiveSticker effect="pop">
      <Coffee size={120} />
    </InteractiveSticker>
  );
}
```

For dark backgrounds, pass `theme="dark"` and, for a transparent unbacked illustration, `variant="plain"`. Selected outer outlines receive a subtle contrast edge while the original interior ink and details stay intact. The authored white sticker backing remains unchanged. Custom colors and arbitrary backgrounds need a visual check.

The optional motion interface is designed for decorative children only, keeps static stickers lightweight and respects reduced-motion preferences. The 52-asset package passed the representative Chromium consumer fixture: hydration, keyboard, responsive sizing, hover interruption, reduced motion and touch emulation. The website browser suite below covers static routes, search, customization, downloads, documentation, motion preferences and layout stability.

## Project progress

- [x] Illustration style and pilot collection
- [x] Brand identity and website design direction
- [x] SVG-to-React pipeline and export proof of concept
- [x] Local package foundation and build checks
- [x] 52-asset collection and React package
- [x] Landing page, sticker explorer, customizer and developer documentation
- [x] Website visual polish and browser QA
- [x] React 18/19, Next.js and Vite compatibility verification
- [x] Artwork provenance, license notices and v1.0.0 release preparation
- [x] Release-candidate security, accessibility and compatibility verification
- [x] Remote CI and final npm archive verification
- [x] First npm release

## Local development

The pnpm workspace exports 52 approved illustrations (284 standalone SVG presets generated locally). Use Node.js 22.23.2, npm 10.9.8, pnpm 12.29.0 and Python 3 (standard-library generator; no Python package dependencies for core checks).

```bash
pnpm install --frozen-lockfile
pnpm run validate
pnpm run generate
pnpm run check
```

Start the website from the repository root:

```bash
pnpm run web:dev
```

The website lives in `apps/web` and consumes the local `doodlez-bits` workspace package. For website typechecking, linting and unit tests, run `pnpm run web:check`. For a static production build, run `pnpm run web:build`; its output goes to `apps/web/out`. Preview the production export locally with `pnpm --filter @doodlez-bits/web preview`.

The homepage showcases six featured stickers. The full explorer at `/stickers/` includes all 52 production stickers, name/tag/use-case search, collection filters, shareable filter URLs and individual sticker customizers with supported variant/color controls, size, rotation, React/SVG copy, SVG downloads and transparent 2× PNG downloads. When canonical SVGs change, regenerate and build the package, then run `python -B scripts/build_web_featured.py`, `python -B scripts/build_web_catalog.py` and `node scripts/build_web_customizer.mjs`. Website checks reject stale derived metadata, templates and SVGs; the production web build also audits exported sticker routes, exact preview assets, all documentation pages, local links/resources, metadata and the not-found page.

The developer documentation lives at `/docs/` on the website. It includes installation and compatibility, React and Next.js usage, all shared props, optional interactions, accessibility, SVG/PNG downloads and the current licensing status. Its displayed React examples are typechecked against the built package.

The sticker explorer includes mouse-hover sound feedback using [Sonics](https://github.com/peetzweg/sonics) and Cuelume's Bloom preset. Sound is enabled initially and can be muted from the explorer; playback starts only once the browser permits audio after a user gesture. It uses a 50 ms hover dwell and a 60% playback multiplier, with a 175 ms minimum interval between sound onsets. Touch, keyboard focus and the published React package do not trigger it. See the distributed third-party notices for attribution.

The check validates generated file freshness, SVG-engine regression tests, strict TypeScript, React server rendering and the local package contents. Canonical artwork is under `assets/`; generated TSX, catalog and SVG presets are derived under `packages/react/src/generated/`. Do not edit those derived files manually. No npm publication is performed.

For packed consumer compatibility and browser checks (registry and Chromium access required):

```bash
bash examples/compatibility/run.sh --browser --vite
```

The compatibility run uses isolated consumer installs, not the workspace dependency graph.

For website browser QA after a fresh `pnpm run web:build`, reuse the evidence directory printed by the compatibility command above:

```bash
compat=/absolute/path/to/doodlez-compat-evidence
PLAYWRIGHT_MODULE="$compat/next/node_modules/playwright/index.mjs" \
PLAYWRIGHT_BROWSERS_PATH="$compat/browsers" \
pnpm run web:qa:browser
```

This starts a temporary local static preview and tests navigation, responsive layouts, search, customization, copying, downloads, documentation, motion preferences and layout stability. It does not install any additional dependencies.

For the optional automated accessibility sweep, supply the path to an already-installed axe-core browser script:

```bash
AXE_CORE_PATH=/absolute/path/to/axe-core/axe.min.js \
PLAYWRIGHT_MODULE="$compat/next/node_modules/playwright/index.mjs" \
PLAYWRIGHT_BROWSERS_PATH="$compat/browsers" \
pnpm run web:qa:browser accessibility
```

This checks all public routes at desktop width and all documentation routes plus representative pages at mobile width. Results are written to the isolated QA evidence directory. Automated checks are not a substitute for manual assistive-technology testing.



For artwork changes, also run the development-only contrast review (requires Pillow and `rsvg-convert`):

```bash
pnpm run review:contrast --sheets /tmp/doodlez-review
```

It checks dark preset perimeter contrast on two reference backgrounds and generates 48px/96px sheets for visual inspection. This is a screening heuristic, not an accessibility certification.

For static hosting, indexing configuration and production-host checks, see [Deployment](docs/DEPLOYMENT.md). CI validates pull requests and main without publishing or deploying.

### Website analytics and privacy

The hosted website uses Vercel Web Analytics for aggregate page, referrer, approximate-location and device/browser information without analytics cookies. Keep sensitive information out of search queries and URLs. Sticker customization, downloads and clipboard actions stay in your browser; your theme preference is stored locally. See the [Vercel Analytics privacy policy](https://vercel.com/docs/analytics/privacy-policy).

## Contributing

Doodlez Bits uses original artwork and a consistent design language.

See [CONTRIBUTING.md](CONTRIBUTING.md) for the proposed contribution workflow.

## License

Doodlez Bits uses the [MIT License](LICENSE) for its code and artwork to the extent that we hold rights to license them. This does not grant trademark rights or override third-party licenses. The owner has reviewed the provenance of all 52 current illustrations (21 Doodlez-originated and 31 Claude-assisted) and authorized MIT licensing to the extent of rights held. This is not independent legal certification. The `doodlez-bits@1.0.0` package is published on npm. See the [package changelog](packages/react/CHANGELOG.md).

### Typography

The Doodlez Bits website uses the following fonts under the SIL Open Font License 1.1. Their full copyright and license notices are retained with the website distribution, separately from Doodlez Bits's own license.

- [Bricolage Grotesque](https://github.com/ateliertriay/bricolage) — headings · [OFL notice](apps/web/public/licenses/BricolageGrotesque-OFL.txt)
- [Inter](https://github.com/rsms/inter) — body and UI · [OFL notice](apps/web/public/licenses/Inter-OFL.txt)
- [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono) — code · [OFL notice](apps/web/public/licenses/JetBrainsMono-OFL.txt)

See also the [website third-party notices](apps/web/public/licenses/Third-party-notices.txt).
