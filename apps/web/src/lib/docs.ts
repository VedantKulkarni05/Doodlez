/** Static documentation routes and their section anchors. */
export const DOC_TOPICS = [
  { slug: "", title: "Getting started", description: "Add Doodlez Bits to a React project, or download a sticker for any website.", sections: [
    { id: "installation", title: "Installation" }, { id: "use-a-sticker", title: "Use a sticker" }, { id: "without-react", title: "Use without React" },
  ] },
  { slug: "installation", title: "Installation", description: "Set up the package and understand the supported environments.", sections: [
    { id: "package", title: "Install the package" }, { id: "compatibility", title: "Compatibility" }, { id: "local-development", title: "Local development" },
  ] },
  { slug: "usage", title: "Usage", description: "Import a sticker by name and render it like any React component.", sections: [
    { id: "react", title: "React" }, { id: "next-js", title: "Next.js" }, { id: "responsive", title: "Responsive sizing" },
  ] },
  { slug: "customization", title: "Customization", description: "Make a sticker yours without changing the original artwork.", sections: [
    { id: "variants", title: "Variants & colors" }, { id: "theme", title: "Light and dark backgrounds" }, { id: "props", title: "Prop reference" },
    { id: "sizing", title: "Size and rotation" },
  ] },
  { slug: "interactions", title: "Interactions", description: "Add optional, lightweight hover motion to decorative stickers.", sections: [
    { id: "setup", title: "Setup" }, { id: "effects", title: "Effects" }, { id: "motion-accessibility", title: "Motion and accessibility" },
  ] },
  { slug: "accessibility", title: "Accessibility", description: "Give meaningful images an accessible name and keep decorative art quiet.", sections: [
    { id: "decorative", title: "Decorative stickers" }, { id: "meaningful", title: "Meaningful stickers" }, { id: "semantics", title: "Accessible semantics" },
    { id: "contrast", title: "Contrast and motion" },
  ] },
  { slug: "svg-png", title: "SVG & PNG", description: "Use the same artwork in HTML, design tools, blogs and other frameworks.", sections: [
    { id: "export", title: "Export a sticker" }, { id: "formats", title: "Choose a format" }, { id: "html", title: "Use in HTML" }, { id: "dimensions", title: "Export dimensions" },
  ] },
  { slug: "license", title: "License", description: "Understand the current release and licensing status.", sections: [
    { id: "status", title: "Before the public release" }, { id: "contributing", title: "Contributing" },
    { id: "privacy", title: "Privacy & analytics" },
  ] },
] as const;

export type DocTopic = (typeof DOC_TOPICS)[number];
export type DocSlug = DocTopic["slug"];
export const docsHref = (slug: DocSlug) => slug ? `/docs/${slug}/` : "/docs/";
export const findDoc = (slug: string) => DOC_TOPICS.find((topic) => topic.slug === slug);

export const INSTALL_COMMANDS = [
  { manager: "npm", command: "npm install doodlez-bits" },
  { manager: "pnpm", command: "pnpm add doodlez-bits" },
  { manager: "yarn", command: "yarn add doodlez-bits" },
] as const;

/** Displayed code is also typechecked in docs.test.mjs against the built package. */
export const DOC_EXAMPLES = {
  starter: `import { Coffee } from "doodlez-bits";

export function App() {
  return <Coffee size={120} />;
}`,
  react: `import { Coffee, CodingStickman, CurvedArrow } from "doodlez-bits";

export function Intro() {
  return (
    <div>
      <CodingStickman size={160} theme="light" />
      <Coffee size={120} />
      <CurvedArrow size={88} theme="light" />
    </div>
  );
}`,
  next: `import { PocketGhost } from "doodlez-bits";

export default function Page() {
  return <PocketGhost size={144} />;
}`,
  responsive: `import { CurvedArrow } from "doodlez-bits";

export function ResponsiveArrow() {
  return (
    <CurvedArrow size="100%" style={{ maxWidth: 240 }} />
  );
}`,
  custom: `import { Coffee } from "doodlez-bits";

export function CustomCoffee() {
  return (
    <Coffee
      size={120}
      variant="sticker"
      theme="light"
      accent="#8AD6AE"
      ink="#191919"
      rotate={-8}
    />
  );
}`,
  dark: `import { CodingStickman } from "doodlez-bits";

export function DarkIllustration() {
  return <CodingStickman size={144} variant="plain" theme="dark" />;
}`,
  motion: `import { Coffee } from "doodlez-bits";
import { InteractiveSticker } from "doodlez-bits/interactions";
import "doodlez-bits/interactions.css";

export function AnimatedCoffee() {
  return (
    <InteractiveSticker effect="pop">
      <Coffee size={120} />
    </InteractiveSticker>
  );
}`,
  decorative: `import { Coffee } from "doodlez-bits";

export function BreakMessage() {
  return <p><Coffee size={64} /> Time for a break.</p>;
}`,
  meaningful: `import { ThinkingStickman } from "doodlez-bits";

export function Illustration() {
  return <ThinkingStickman size={120} theme="light" aria-label="A stickman thinking" />;
}`,
} as const;

export const THEME_CSS = `:root {
  --doodlez-ink: #191919;
  --doodlez-accent: #FFD65A;
}

.dark {
  --doodlez-ink: #FAF9F6;
  --doodlez-accent: #8AD6AE;
}`;

export const HTML_EXAMPLE = '<img src="/images/coffee.svg" alt="" width="120" height="120">';

export const DOC_PROPS = [
  ["size", "number | string", "Default 120. Numeric values set the longest edge; string values set a CSS width with auto height."],
  ["width / height", "number | string", "Explicit dimensions take priority over size. Supply just one to retain the natural aspect ratio."],
  ["variant", '"plain" | "sticker"', "Uses the asset default when omitted. A plain-only asset remains plain."],
  ["theme", '"light" | "dark"', "Explicit surface theme. Dark plain art receives the authored dark treatment."],
  ["ink", "string", "Six-digit hex override for the supported surface-ink role. Invalid values use the default."],
  ["accent", "string", "Six-digit hex override for supported accent roles. Does not recolor fixed artwork."],
  ["rotate", "number", "Finite degrees around the center. Default 0; does not expand the React layout box."],
  ["className", "string", "CSS classes applied to the root SVG."],
  ["style", "CSSProperties", "React inline styles; can override the generated sizing and rotation styles."],
  ["aria-label / aria-labelledby", "string", "Name meaningful artwork directly or reference a unique ID."],
  ["aria-describedby", "string", "Reference descriptive text when artwork is not hidden."],
  ["aria-hidden", 'boolean | "true" | "false"', "Defaults to true when there is no accessible name. Explicit true suppresses labels and role."],
  ["role", "React AriaRole", 'Defaults to "img" for named artwork, unless hidden. Can be explicitly supplied.'],
  ["focusable", 'boolean | "true" | "false"', "Defaults to false. Hidden artwork cannot be focusable."],
] as const;
