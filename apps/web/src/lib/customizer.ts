import type { StickerMetadata, Variant, ResolvedTheme } from "./sticker-catalog";

export interface StickerTemplate {
  hasInk: boolean;
  accentDefault: string | null;
  templates: Readonly<Partial<Record<"sticker" | "plain-light" | "plain-dark", string>>>;
}
export interface CustomizerSettings {
  variant: Variant;
  theme: ResolvedTheme;
  size: number;
  rotation: number;
  ink?: string;
  accent?: string;
}

export const MIN_SIZE = 24;
export const MAX_SIZE = 512;
export const PNG_SCALE = 2;
export const validColor = (value: string) => /^#[0-9a-fA-F]{6}$/.test(value);
/** Warn about intentionally overridden ink on plain previews; never alter user colors. */
export function weakInkContrast(color: string, theme: ResolvedTheme) {
  if (!validColor(color)) return false;
  const luminance = (hex: string) => {
    const rgb = [1, 3, 5].map((i) => {
      const channel = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  };
  const foreground = luminance(color), background = luminance(theme === "light" ? "#FAF9F6" : "#191919");
  return (Math.max(foreground, background) + .05) / (Math.min(foreground, background) + .05) < 3;
}
export function defaultInk(settings: Pick<CustomizerSettings, "theme" | "variant">) {
  return settings.variant === "plain" && settings.theme === "dark" ? "#FAF9F6" : "#191919";
}
export function initialSettings(item: StickerMetadata, theme: ResolvedTheme): CustomizerSettings {
  return { variant: item.defaultMode === "sticker" ? "sticker" : "plain", theme, size: 120, rotation: 0 };
}

export function normalizeSettings(item: StickerMetadata, template: StickerTemplate, input: CustomizerSettings): CustomizerSettings {
  const bounded = (value: number, min: number, max: number, fallback: number) =>
    Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : fallback;
  return {
    variant: item.modes.includes(input.variant) ? input.variant : initialSettings(item, "light").variant,
    theme: input.theme === "dark" ? "dark" : "light",
    size: bounded(input.size, MIN_SIZE, MAX_SIZE, 120),
    rotation: bounded(input.rotation, -180, 180, 0),
    ink: template.hasInk && input.ink && validColor(input.ink) ? input.ink : undefined,
    accent: template.accentDefault && input.accent && validColor(input.accent) ? input.accent : undefined,
  };
}

/** Rotate around the authored canvas center, expanding the transparent export so nothing clips. */
export function customSvg(item: StickerMetadata, template: StickerTemplate, input: CustomizerSettings) {
  const settings = normalizeSettings(item, template, input);
  const { variant, theme, size, rotation } = settings;
  const [x, y, w, h] = item.viewBox;
  const key = variant === "sticker" ? "sticker" : theme === "dark" ? "plain-dark" : "plain-light";
  const source = template.templates[key];
  if (!source) throw new Error("Missing sticker template");
  const body = source.replaceAll("{{ink}}", settings.ink ?? defaultInk(settings))
    .replaceAll("{{accent}}", settings.accent ?? template.accentDefault ?? "");
  const radians = rotation * Math.PI / 180;
  const clean = (value: number) => Math.abs(value) < 1e-10 ? 0 : value;
  const cos = clean(Math.abs(Math.cos(radians))), sin = clean(Math.abs(Math.sin(radians)));
  const rw = w * cos + h * sin, rh = w * sin + h * cos;
  const cx = x + w / 2, cy = y + h / 2;
  const scale = size / Math.max(w, h);
  const width = rw * scale, height = rh * scale;
  const viewBox = rotation ? [cx - rw / 2, cy - rh / 2, rw, rh] : item.viewBox;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox.join(" ")}" width="${width}" height="${height}">${rotation ? `<g transform="rotate(${rotation} ${cx} ${cy})">${body}</g>` : body}</svg>`;
  return { svg, width, height, pngWidth: Math.max(1, Math.ceil(width * PNG_SCALE)), pngHeight: Math.max(1, Math.ceil(height * PNG_SCALE)) };
}

export function customJsx(item: StickerMetadata, template: StickerTemplate, input: CustomizerSettings) {
  const settings = normalizeSettings(item, template, input);
  const props = [
    `size={${settings.size}}`, `variant="${settings.variant}"`, `theme="${settings.theme}"`,
    ...(settings.rotation ? [`rotate={${settings.rotation}}`] : []),
    ...(settings.ink ? [`ink="${settings.ink}"`] : []),
    ...(settings.accent ? [`accent="${settings.accent}"`] : []),
  ];
  return `import { ${item.component} } from "doodlez-bits";\n\n<${item.component} ${props.join(" ")} />`;
}
