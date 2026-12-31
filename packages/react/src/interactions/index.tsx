// Optional, decorative CSS-only integration. No events, hooks or client runtime.
import type { ReactNode } from "react";
export type StickerEffect = "none" | "wobble" | "pop";
export interface InteractiveStickerProps {
  effect?: StickerEffect;
  children: ReactNode;
  className?: string;
}
export function InteractiveSticker({effect = "none", children, className}: InteractiveStickerProps) {
  return <span className={className ? "doodlez-motion " + className : "doodlez-motion"}
    data-doodlez-effect={effect}><span className="doodlez-art">{children}</span></span>;
}
