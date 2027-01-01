export type Variant = "plain" | "sticker";
export type ResolvedTheme = "light" | "dark";

export interface StickerMetadata {
  slug: string;
  component: string;
  name: string;
  collection: string;
  tags: string[];
  synonyms: string[];
  description: string;
  viewBox: number[];
  modes: string[];
  defaultMode: string;
}

export interface FeaturedSticker extends StickerMetadata {
  exports: Partial<Record<"plain-light" | "plain-dark" | "sticker", string>>;
}

export interface CatalogSticker extends StickerMetadata {
  useCases: string[];
  recommendedDisplayPx: number;
  preview: Record<ResolvedTheme, string>;
}

export const COLLECTION_FILTERS = [
  "All", "Stickmen", "Tech & Creative", "Playful Objects",
  "Doodles & Symbols", "Mascots", "Flags & Badges",
] as const;
export type CollectionFilter = typeof COLLECTION_FILTERS[number];

/** Text-only matching, including authored tags and intent. No regular-expression interpretation of user input. */
function normalizeSearch(value: string) {
  return value.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/[-_]/g, " ");
}

export function filterStickers<T extends StickerMetadata & { useCases?: string[] }>(items: readonly T[], query: string, collection: CollectionFilter) {
  const terms = normalizeSearch(query).trim().split(/\s+/).filter(Boolean);
  return items.filter((item) => {
    if (collection !== "All" && item.collection !== collection) return false;
    const text = normalizeSearch([item.name, item.slug, item.component, item.collection, item.description, ...item.tags, ...item.synonyms, ...(item.useCases ?? [])].join(" "));
    return terms.every((term) => text.includes(term));
  });
}

export function selectFeatured(items: readonly FeaturedSticker[], slug: string) {
  return items.find((item) => item.slug === slug) ?? items[0];
}

export function defaultVariant(item: StickerMetadata): Variant {
  return item.defaultMode === "sticker" && item.modes.includes("sticker") ? "sticker" : "plain";
}

export function getVariant(item: FeaturedSticker, requested: Variant): Variant {
  return item.modes.includes(requested) ? requested : defaultVariant(item);
}

export function presetFile(item: FeaturedSticker, variant: Variant, theme: ResolvedTheme): string {
  const key = getVariant(item, variant) === "sticker" ? "sticker" : theme === "dark" ? "plain-dark" : "plain-light";
  const file = item.exports[key];
  if (!file) throw new Error(`Missing generated preset for ${item.slug}: ${key}`);
  return file;
}

export function jsxSnippet(item: FeaturedSticker, variant: Variant, theme: ResolvedTheme): string {
  return `import { ${item.component} } from "doodlez-bits";\n\n<${item.component} size={120} variant="${getVariant(item, variant)}" theme="${theme}" />`;
}


export const MAX_QUERY_LENGTH = 160;
export interface ExplorerFilters { query: string; collection: CollectionFilter }
export const EMPTY_FILTERS: ExplorerFilters = { query: "", collection: "All" };

export function collectionId(collection: CollectionFilter): string {
  return collection.toLowerCase().replace(/ & /g, "-").replace(/ /g, "-");
}

export function parseExplorerFilters(search: string): ExplorerFilters {
  const params = new URLSearchParams(search);
  const collection = COLLECTION_FILTERS.find((value) => collectionId(value) === params.get("collection")) ?? "All";
  return { query: (params.get("q") ?? "").slice(0, MAX_QUERY_LENGTH), collection };
}

export function explorerSearch(search: string, filters: ExplorerFilters): string {
  const params = new URLSearchParams(search);
  if (filters.query) params.set("q", filters.query.slice(0, MAX_QUERY_LENGTH));
  else params.delete("q");
  if (filters.collection === "All") params.delete("collection");
  else params.set("collection", collectionId(filters.collection));
  const query = params.toString();
  return query ? `?${query}` : "";
}

export function collectionCounts(items: readonly StickerMetadata[]): Record<CollectionFilter, number> {
  return Object.fromEntries(COLLECTION_FILTERS.map((collection) => [
    collection, collection === "All" ? items.length : items.filter((item) => item.collection === collection).length,
  ])) as Record<CollectionFilter, number>;
}
