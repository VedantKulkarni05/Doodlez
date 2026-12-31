import catalog from "./explorer-catalog.json";
import type { CatalogSticker } from "./sticker-catalog";

export const stickerCatalog: readonly CatalogSticker[] = catalog;
export function findSticker(slug: string) {
  return stickerCatalog.find((item) => item.slug === slug);
}
