import { Coffee, CurvedArrow } from "doodlez-bits";
import Link from "next/link";
import { Container } from "@/components/ui/container";
import { CopyCode } from "@/components/ui/copy-code";
import { ThemeArt } from "./theme-art";

const reactExample = 'import { Coffee } from "doodlez-bits";\n\nexport function App() {\n  return <Coffee size={120} />;\n}';

export function IntegrationGuide() {
  return (
    <section id="usage" className="landing-section integration-section" aria-labelledby="usage-heading">
      <Container>
        <h2 id="usage-heading" className="section-heading">Add Doodlez Bits to your project</h2>
        <p className="section-description">Use a React component or take the SVG into your own workflow.</p>
        <div className="integration-grid">
          <article className="integration-card" id="react-usage">
            <h3 className="section-heading">For React projects</h3>
            <p>Install the package, import a sticker, then render it.</p>
            <div className="integration-steps">
              <div><h4>Install</h4><CopyCode code="npm install doodlez-bits" name="install command" /></div>
              <div><h4>Import &amp; render</h4><CopyCode code={reactExample} name="React example" /></div>
            </div>
            <p className="caption">Installation preview · package not yet published.</p>
          </article>
          <article className="integration-card" id="svg-usage">
            <h3 className="section-heading">For any project</h3>
            <p>Pick a sticker, choose its variant, and export an SVG.</p>
            <div className="svg-sample">
              <ThemeArt art={Coffee} size={92} variant="sticker" className="svg-sample-coffee" />
              <div><code>coffee.svg</code><p className="caption">Scalable vector artwork</p></div>
              <ThemeArt art={CurvedArrow} size={95} className="svg-sample-arrow" />
            </div>
            <Link href="/stickers/" className="button button--primary">Browse stickers</Link>
            <p className="caption">Use in your site, design file or blog after release.</p>
          </article>
        </div>
      </Container>
    </section>
  );
}
