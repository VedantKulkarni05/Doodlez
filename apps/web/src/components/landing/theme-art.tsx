import type { ComponentType } from "react";
import type { StickerProps } from "doodlez-bits";

/** Static artwork respects the page theme without hydrating a React component. */
export function ThemeArt({ art: Art, size, variant = "plain", className = "" }: {
  art: ComponentType<StickerProps>; size: number; variant?: "plain" | "sticker"; className?: string;
}) {
  return (
    <span className={`theme-art ${className}`} aria-hidden="true">
      <span className="light-only"><Art size={size} variant={variant} theme="light" /></span>
      <span className="dark-only"><Art size={size} variant={variant} theme="dark" /></span>
    </span>
  );
}
