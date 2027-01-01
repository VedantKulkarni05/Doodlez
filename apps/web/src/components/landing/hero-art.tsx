import { CelebratingStickman, CodingStickman, Coffee, CurvedArrow, PocketGhost, Rocket } from "doodlez-bits";

/** The Butter background is light in both site themes. Render its artwork accordingly. */
export function HeroArt() {
  return (
    <div className="hero-art" aria-hidden="true">
      <div className="hero-art-piece hero-art-coding"><CodingStickman size="100%" theme="light" variant="plain" /></div>
      <div className="hero-art-piece hero-art-rocket"><Rocket size="100%" theme="light" variant="sticker" /></div>
      <div className="hero-art-piece hero-art-coffee"><Coffee size="100%" theme="light" variant="sticker" /></div>
      <div className="hero-art-piece hero-art-ghost"><PocketGhost size="100%" theme="light" variant="sticker" /></div>
      <div className="hero-art-piece hero-art-arrow"><CurvedArrow size="100%" theme="light" variant="plain" /></div>
      <div className="hero-art-piece hero-art-celebrating"><CelebratingStickman size="100%" theme="light" variant="plain" /></div>
    </div>
  );
}
