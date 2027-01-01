import Link from "next/link";
import { Coffee, CodingStickman, CurvedArrow, PocketGhost, ThinkingStickman } from "doodlez-bits";
import { InteractiveSticker } from "doodlez-bits/interactions";
import { DOC_EXAMPLES, DOC_PROPS, HTML_EXAMPLE, THEME_CSS, type DocTopic } from "@/lib/docs";
import { DocSection } from "./documentation-page";
import { CodeExample } from "./code-example";
import { InstallCommand } from "./install-command";

const Browse = () => <Link className="button button--primary docs-browse" href="/stickers/">Browse stickers</Link>;

export function DocsContent({ topic }: { topic: DocTopic }) {
  const Section = ({ id, children }: { id: string; children: React.ReactNode }) =>
    <DocSection topic={topic} id={id}>{children}</DocSection>;

  switch (topic.slug) {
    case "":
      return <>
        <Section id="installation">
          <p>Install the package when it is published. Doodlez Bits is currently a private release candidate.</p>
          <InstallCommand />
          <Link className="docs-text-link" href="/docs/installation/">Compatibility and local setup</Link>
        </Section>
        <Section id="use-a-sticker">
          <p>Import a named component and set its size.</p>
          <CodeExample code={DOC_EXAMPLES.starter} name="React example"><span className="docs-starter-preview"><Coffee size={120} /></span></CodeExample>
          <Link className="docs-text-link" href="/docs/usage/">More React examples</Link>
        </Section>
        <Section id="without-react">
          <p>Download a standalone SVG or transparent PNG from the sticker explorer.</p>
          <Browse />
        </Section>
      </>;
    case "installation":
      return <>
        <Section id="package">
          <p>The package is not published yet. These are the install commands planned for the first public npm release under the name <code>doodlez-bits</code>.</p>
          <InstallCommand />
        </Section>
        <Section id="compatibility">
          <p>The private package ships named ESM React components with TypeScript declarations. React is a peer dependency, not bundled with the artwork.</p>
          <dl className="docs-facts">
            <div><dt>React peer range</dt><dd><code>^18.3.1 || ^19.3.1</code></dd></div>
            <div><dt>Verified React versions</dt><dd>18.3.1 and 19.3.1</dd></div>
            <div><dt>Verified Next.js</dt><dd>16.5.3 (production static export)</dd></div>
            <div><dt>Verified Vite</dt><dd>8.4.1 (production build)</dd></div>
          </dl>
          <p>These tests cover particular versions, not every version in the peer range. The static components require no animation library or stylesheet. Motion CSS is opt-in.</p>
        </Section>
        <Section id="local-development">
          <p>For contributors with access to the private repository, run these commands from the repository root using the pinned pnpm version and tested Node.js 22.23.2.</p>
          <CodeExample code={"pnpm install --frozen-lockfile\npnpm run build\npnpm run web:dev"} name="local setup commands" />
          <p>The web app uses <code>doodlez-bits</code> as a local workspace dependency. Follow the root README for package checks and artwork generation.</p>
          <Link className="docs-text-link" href="/docs/usage/">Use your first sticker</Link>
        </Section>
      </>;
    case "usage":
      return <>
        <Section id="react">
          <p>Import only the components you use from <code>doodlez-bits</code>. Each renders its own SVG; no provider, runtime catalog or global CSS is required.</p>
          <CodeExample code={DOC_EXAMPLES.react} name="React usage" previewTheme="light">
            <CodingStickman size={160} theme="light" /><Coffee size={120} /><CurvedArrow size={88} theme="light" />
          </CodeExample>
          <p>Find the exact component name and a ready-to-copy import in each <Link href="/stickers/">sticker detail page</Link>.</p>
        </Section>
        <Section id="next-js">
          <p>Static illustrations work in Next.js Server Components. They do not need a <code>&quot;use client&quot;</code> directive just to render an SVG.</p>
          <CodeExample code={DOC_EXAMPLES.next} name="Next.js example"><PocketGhost size={144} /></CodeExample>
          <p>Keep any interactive application state in your own Client Component.</p>
        </Section>
        <Section id="responsive">
          <p>Use a CSS length for responsive width. The natural aspect ratio is preserved unless you explicitly override both dimensions.</p>
          <CodeExample code={DOC_EXAMPLES.responsive} name="responsive sizing example" />
          <Link className="docs-text-link" href="/docs/customization/">See all customization props</Link>
        </Section>
      </>;
    case "customization":
      return <>
        <Section id="variants">
          <p>Plain art has no authored white sticker backing. Sticker mode adds it when supported. Each asset defines its own variant and color roles; unsupported options fall back to the authored artwork.</p>
          <CodeExample code={DOC_EXAMPLES.custom} name="customization example">
            <Coffee size={120} variant="sticker" theme="light" accent="#8AD6AE" ink="#191919" rotate={-8} />
          </CodeExample>
          <p>Use six-digit hex values for <code>ink</code> and <code>accent</code>. Not all colors are customizable: for example, the Curved Arrow has no accent override. The customizer only exposes supported controls.</p>
          <Link className="docs-text-link" href="/stickers/coffee/">Try the Coffee customizer</Link>
        </Section>
        <Section id="theme">
          <p>When placing plain artwork on a dark background, set <code>theme=&quot;dark&quot;</code> explicitly. This switches its surface ink and, where authored, dark-specific geometry and details. Sticker mode retains its authored backing.</p>
          <CodeExample code={DOC_EXAMPLES.dark} name="dark theme example" previewTheme="dark">
            <CodingStickman size={144} variant="plain" theme="dark" />
          </CodeExample>
          <p>With no explicit theme, use CSS variables for supported colors. Explicit valid hex props win over theme defaults and variables. CSS variables alone do not activate dark-specific geometry.</p>
          <CodeExample code={THEME_CSS} name="CSS theme example" />
        </Section>
        <Section id="props">
          <p>All static stickers share the exported <code>StickerProps</code> TypeScript type. Every prop is optional.</p>
          <dl className="docs-props">
            {DOC_PROPS.map(([prop, type, description]) => (
              <div key={prop}>
                <dt><code>{prop}</code><span>{type}</span></dt>
                <dd>{description}</dd>
              </div>
            ))}
          </dl>
        </Section>
        <Section id="sizing">
          <p>Numbers and supported CSS lengths must be positive, up to 32768 in magnitude; <code>auto</code> is also supported. Invalid dimensions fall back to the normal sizing rules. Use <code>style</code> for complex CSS expressions such as <code>calc()</code>.</p>
          <p>Rotation changes the SVG visually, not the surrounding React layout. Reserve extra space to avoid clipping. Website SVG and PNG downloads expand their transparent canvas around rotated art.</p>
        </Section>
      </>;
    case "interactions":
      return <>
        <Section id="setup">
          <p>Import the optional wrapper and its stylesheet separately. The wrapper uses CSS only and needs no client directive by itself.</p>
          <CodeExample code={DOC_EXAMPLES.motion} name="interaction example">
            <InteractiveSticker effect="pop"><Coffee size={120} /></InteractiveSticker>
          </CodeExample>
        </Section>
        <Section id="effects">
          <p>Hover over each example with a mouse or trackpad to preview the supported effects.</p>
          <div className="docs-effect-grid">
            <div><InteractiveSticker effect="none"><Coffee size={108} /></InteractiveSticker><code>none</code><p>No motion (default).</p></div>
            <div><InteractiveSticker effect="wobble"><Coffee size={108} /></InteractiveSticker><code>wobble</code><p>2px lift and 3° lean.</p></div>
            <div><InteractiveSticker effect="pop"><Coffee size={108} /></InteractiveSticker><code>pop</code><p>2px lift and 1.04× scale.</p></div>
          </div>
          <p><code>InteractiveSticker</code> accepts <code>effect</code>, <code>className</code> and <code>children</code>. The stationary outer wrapper keeps the hover target stable while its inner decorative art moves.</p>
        </Section>
        <Section id="motion-accessibility">
          <p>These effects run only on fine-pointer, hover-capable devices that do not request reduced motion. No essential information should depend on hover. The wrapper adds no button role or tab stop: use a real button or link for actions, and wrap only decorative artwork.</p>
          <Link className="docs-text-link" href="/docs/accessibility/">Accessibility guidance</Link>
        </Section>
      </>;
    case "accessibility":
      return <>
        <Section id="decorative">
          <p>Stickers are hidden from assistive technology by default when no accessible name is provided. This is appropriate for art beside equivalent text.</p>
          <CodeExample code={DOC_EXAMPLES.decorative} name="decorative example">
            <Coffee size={64} /><span>Time for a break.</span>
          </CodeExample>
        </Section>
        <Section id="meaningful">
          <p>If the illustration communicates information on its own, supply a concise <code>aria-label</code>. The component then exposes an image role.</p>
          <CodeExample code={DOC_EXAMPLES.meaningful} name="accessible image example" previewTheme="light">
            <ThinkingStickman size={120} theme="light" aria-label="A stickman thinking" />
          </CodeExample>
        </Section>
        <Section id="semantics">
          <ul>
            <li>Use <code>aria-labelledby</code> to refer to nearby text with a unique ID. Optional <code>aria-describedby</code> adds context.</li>
            <li><code>aria-hidden=&quot;true&quot;</code> or <code>aria-hidden={"{true}"}</code> takes precedence over labels and suppresses focusability and role.</li>
            <li><code>aria-hidden={"{false}"}</code> exposes the artwork; provide a name when it is meaningful.</li>
            <li>Stickers are illustrations, not functional icons or controls. Use native buttons and links for actions with meaningful labels.</li>
          </ul>
        </Section>
        <Section id="contrast">
          <p>Always check art on the real background, especially after changing colors. Use the explicit dark theme for plain illustrations on dark backgrounds. Custom colors may reduce contrast and are not automatically corrected.</p>
          <p>Optional hover motion respects reduced motion and must not reveal essential content. Make equivalent text available to all users.</p>
        </Section>
      </>;
    case "svg-png":
      return <>
        <Section id="export">
          <ol>
            <li>Open a sticker in the explorer.</li>
            <li>Choose the supported variant, theme, size, rotation and colors.</li>
            <li>Copy SVG markup, download SVG, or download a transparent PNG at 2× resolution.</li>
          </ol>
          <Browse />
          <p>Copy React gives you JSX using the package, not a dependency-free React component. SVG and PNG are standalone files.</p>
        </Section>
        <Section id="formats">
          <dl className="docs-facts">
            <div><dt>SVG</dt><dd>Vector artwork. Scales without losing detail. Use in websites or vector editors.</dd></div>
            <div><dt>PNG</dt><dd>Raster artwork at 2× the chosen output dimensions, rounded up to whole pixels. Use when SVG is unsupported.</dd></div>
          </dl>
          <p>Both exports have a transparent canvas. An authored white sticker backing, if selected, is part of the artwork. Preview backgrounds are not exported. Raw SVG presets are not part of the npm entry points.</p>
        </Section>
        <Section id="html">
          <p>Save the downloaded file in your own project's public image directory. For a 120px unrotated Coffee, the canvas is 120 × 120px.</p>
          <CodeExample code={HTML_EXAMPLE} name="HTML image example" />
          <p>Use an empty <code>alt</code> for decoration, or descriptive alternative text when the illustration carries meaning. For non-square or rotated artwork, use the exported dimensions rather than stretching it.</p>
        </Section>
        <Section id="dimensions">
          <p>Website size is the authored canvas's longest edge (24–512px) before rotation. The preview may appear smaller to fit its panel. SVG export expands its view box to fit rotated art; PNG uses twice that final width and height, rounded up.</p>
          <p>Downloads and clipboard actions run locally in your browser. If copying is denied, select the available markup manually. If PNG creation fails, retry or download SVG instead.</p>
        </Section>
      </>;
    case "license":
      return <>
        <Section id="status">
          <p>Doodlez Bits is intended to be open source, but the npm package is private and unpublished. MIT is the selected license for Doodlez Bits code and artwork that we have permission to license. The owner has confirmed the provenance of the 52 current illustrations and authorized MIT licensing to the extent of rights held. Public release checks are pending.</p>
          <p>The MIT license applies only to rights Doodlez Bits holds. It does not grant trademark rights or override third-party licenses. Keep the copyright and license notice when redistributing covered materials.</p>
          <a className="docs-text-link" href="/licenses/Doodlez-Bits-MIT.txt">Read the MIT license</a>
        </Section>
        <Section id="contributing">
          <p>The repository is currently private. Contributors with authorized access can review the contribution guidelines. Public contributions and publication are not open yet.</p>
          <a className="docs-text-link" href="https://github.com/VedantKulkarni05/Doodlez-Bits/blob/main/CONTRIBUTING.md">Contribution guidelines (private repository)</a>
        </Section>
        <Section id="privacy">
          <p>This website uses Vercel Web Analytics to understand visits and page usage. Vercel provides aggregate statistics about pages, referrers, approximate location, and device and browser information, without analytics cookies. Do not include personal or sensitive information in search queries or URLs.</p>
          <p>Sticker customization, downloads and clipboard actions run locally in your browser. The website saves your theme preference locally.</p>
          <a className="docs-text-link" href="https://vercel.com/docs/analytics/privacy-policy">How Vercel Web Analytics handles data</a>
        </Section>
      </>;
  }
}
