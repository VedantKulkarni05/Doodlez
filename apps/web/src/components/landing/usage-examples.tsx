import { CodingStickman, CurvedArrow, Plant, PocketGhost, Terminal } from "doodlez-bits";
import { Container } from "@/components/ui/container";
import { ThemeArt } from "./theme-art";

export function UsageExamples() {
  return (
    <section id="examples" className="landing-section" aria-labelledby="examples-heading">
      <Container>
        <h2 id="examples-heading" className="section-heading">Made for the things you build</h2>
        <div className="example-grid">
          <figure className="example-card">
            <div className="example-scene portfolio-scene" aria-hidden="true">
              <div className="scene-header"><strong>My portfolio</strong><span>Work &nbsp; About</span></div>
              <div className="portfolio-copy">
                <p className="scene-title">I build things<br />for the web.</p>
                <span className="scene-action">View my work</span>
              </div>
              <ThemeArt art={CodingStickman} size={155} className="portfolio-coding" />
              <ThemeArt art={Plant} size={55} variant="sticker" className="portfolio-plant" />
            </div>
            <figcaption><h3>Portfolio</h3><p>A familiar introduction, with character.</p></figcaption>
          </figure>
          <figure className="example-card">
            <div className="example-scene blog-scene" aria-hidden="true">
              <p className="caption">Engineering notes</p>
              <p className="scene-title">How React components work</p>
              <div className="blog-diagram">
                <span className="diagram-chip">Props</span>
                <ThemeArt art={CurvedArrow} size={65} />
                <span className="diagram-chip diagram-component">Component</span>
                <ThemeArt art={Terminal} size={88} variant="sticker" className="blog-terminal" />
              </div>
            </div>
            <figcaption><h3>Technical blog</h3><p>Make technical concepts easier to follow.</p></figcaption>
          </figure>
          <figure className="example-card">
            <div className="example-scene empty-scene" aria-hidden="true">
              <div className="scene-header"><strong>Projects</strong></div>
              <div className="empty-scene-content">
                <ThemeArt art={PocketGhost} size={83} variant="sticker" />
                <strong>No projects yet</strong>
                <span className="empty-scene-description">Start with something small.</span>
                <span className="scene-action">New project</span>
              </div>
            </div>
            <figcaption><h3>Product empty state</h3><p>Make quiet moments feel less empty.</p></figcaption>
          </figure>
        </div>
      </Container>
    </section>
  );
}
