import type { SVGProps } from "react";

// Development-only JSX compiler fixture. Not part of the sticker collection.
export function FoundationFixture(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 10 10" {...props}>
      <circle cx={5} cy={5} r={3} />
    </svg>
  );
}
