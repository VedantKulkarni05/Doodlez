// Shared static sticker API; no browser APIs, hooks or runtime React import.
import type { CSSProperties, SVGProps } from "react";

export type StickerProps = Pick<SVGProps<SVGSVGElement>,
  "width" | "height" | "className" | "style" | "role" | "aria-label" | "aria-labelledby" |
  "aria-describedby" | "aria-hidden" | "focusable"> & {
  size?: number | string;
  theme?: "light" | "dark";
  variant?: "plain" | "sticker";
  ink?: string;
  accent?: string;
  rotate?: number;
};

interface AssetConfig {
  width: number;
  height: number;
  sticker: boolean;
  accent: string | null;
}

function color(value: string | undefined): string | undefined {
  return typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value) ? value : undefined;
}
// Bound numeric dimensions to avoid overflow or accidental giant raster/layout requests.
const MAX_SIZE = 32768;
function dimension(value: number | string | undefined): number | string | undefined {
  if (typeof value === "number") return Number.isFinite(value) && value > 0 && value <= MAX_SIZE ? value : undefined;
  if (typeof value !== "string") return undefined;
  const input = value.trim();
  if (input === "auto") return input;
  // A small portable CSS length subset; complex expressions are consumer CSS via style/className.
  const match = /^(\d+(?:\.\d+)?|\.\d+)(px|%|em|rem|ex|ch|vw|vh|vmin|vmax|svw|svh|lvw|lvh|dvw|dvh|cm|mm|in|pt|pc)?$/i.exec(input);
  if (!match) return undefined;
  const amount = Number(match[1]);
  return Number.isFinite(amount) && amount > 0 && amount <= MAX_SIZE ? input : undefined;
}
// CSS accepts auto and modern viewport units that SVG length attributes do not.
function cssDimension(value: string): CSSProperties["width"] {
  return /^(?:\d+(?:\.\d+)?|\.\d+)$/.test(value) ? Number(value) : value;
}
function accessibleText(value: unknown): string | undefined {
  return typeof value === "string" ? value.trim() || undefined : undefined;
}

// JavaScript callers may bypass TypeScript's Booleanish restriction.
function booleanish(value: unknown): boolean | "true" | "false" | undefined {
  return value === true || value === false || value === "true" || value === "false" ? value : undefined;
}

export function resolveSticker(props: StickerProps, config: AssetConfig) {
  const mode = config.sticker && props.variant !== "plain" ? "sticker" : "plain";
  const size = dimension(props.size) ?? 120;
  const longest = Math.max(config.width, config.height);
  const explicitWidth = dimension(props.width);
  const explicitHeight = dimension(props.height);
  const width = explicitWidth ?? (explicitHeight !== undefined ? "auto" :
    typeof size === "number" ? size * (config.width / longest) : size);
  const height = explicitHeight ?? (explicitWidth !== undefined || typeof size === "string" ? "auto" :
    size * (config.height / longest));
  const label = accessibleText(props["aria-label"]);
  const labelledBy = accessibleText(props["aria-labelledby"]);
  const explicitHidden = booleanish(props["aria-hidden"]);
  const hidden = explicitHidden ?? !(label || labelledBy);
  const isHidden = hidden === true || hidden === "true";
  const style: CSSProperties = {
    aspectRatio: config.width + " / " + config.height,
    // String dimensions belong in CSS, not SVG length attributes.
    ...(typeof width === "string" ? {width: cssDimension(width)} : {}),
    ...(typeof height === "string" ? {height: cssDimension(height)} : {}),
    ...(typeof props.rotate === "number" && Number.isFinite(props.rotate) && props.rotate !== 0 ?
      {rotate: props.rotate + "deg", transformOrigin: "center"} : {}),
    ...props.style,
  };
  const darkPlain = mode === "plain" && props.theme === "dark";
  const inkDefault = darkPlain ? "#FAF9F6" : "#191919";
  const ink = color(props.ink) ?? (mode === "plain" && props.theme === undefined ?
    "var(--doodlez-ink, #191919)" : inkDefault);
  const accent = config.accent === null ? undefined : color(props.accent) ??
    (props.theme === undefined ? "var(--doodlez-accent, " + config.accent + ")" : config.accent);
  return {
    mode, ink, accent, darkPlain, surfaceBlue: darkPlain ? "#8BAEFF" : "#346BFF",
    svgProps: {
      width: typeof width === "number" ? width : undefined,
      height: typeof height === "number" ? height : undefined,
      style, className: props.className,
      role: isHidden ? undefined : props.role ?? (label || labelledBy ? "img" : undefined),
      "aria-label": isHidden ? undefined : label,
      "aria-labelledby": isHidden ? undefined : labelledBy,
      "aria-describedby": isHidden ? undefined : accessibleText(props["aria-describedby"]),
      "aria-hidden": hidden ? hidden : explicitHidden,
      focusable: isHidden ? false : booleanish(props.focusable) ?? false,
    },
  };
}
