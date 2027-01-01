# Doodlez Bits

**A little more personality for the web.**

52 customizable SVG illustrations across six collections, delivered as named React components with TypeScript declarations. Optional decorative motion is available separately.

[Website](https://doodlez-bits.vercel.app) (currently access-protected) · [Source repository](https://github.com/VedantKulkarni05/Doodlez-Bits)

## Installation

```bash
npm install doodlez-bits
```

## Basic usage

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

Import only the illustrations you use. The package is ESM-only, has no bundled runtime dependencies, and requires React `^18.3.1 || ^19.3.1` as a peer. Static illustrations render without hooks and default to decorative accessibility semantics. Supply a meaningful `aria-label` when an illustration conveys information. Supported artwork varies by sticker; use `theme="dark"` for dark plain illustrations and `variant="sticker"` where available.

## Optional motion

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

Use the motion wrapper with decorative children only. It respects reduced-motion preferences and is not a button or other interactive control.

The 1.0.0 package was verified with React 18.3.1 and 19.3.1, Next.js 16.5.3 and Vite 8.4.1. CJS, other framework packages and a runtime catalog are not included.

## License and release status

[MIT](LICENSE) applies to Doodlez Bits code and artwork to the extent that Doodlez Bits holds rights to license them. It does not grant trademark rights or override third-party licenses. The owner confirmed provenance and authorized MIT licensing for all 52 illustrations to the extent of rights held. Website fonts are separate and are not distributed in this package.

See the [changelog](CHANGELOG.md) for the release scope. The source repository is [VedantKulkarni05/Doodlez-Bits](https://github.com/VedantKulkarni05/Doodlez-Bits); repository access may be restricted.
