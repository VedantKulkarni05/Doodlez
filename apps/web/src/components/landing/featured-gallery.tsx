"use client";

import Link from "next/link";
import { StickerArtwork } from "@/components/ui/sticker-artwork";
import { useRef, useState, useSyncExternalStore } from "react";
import { Container } from "@/components/ui/container";
import { Button } from "@/components/ui/button";
import { CopyCode } from "@/components/ui/copy-code";
import {
  defaultVariant, filterStickers, getVariant, jsxSnippet, COLLECTION_FILTERS, presetFile, selectFeatured,
  type CatalogSticker, type CollectionFilter, type FeaturedSticker, type Variant,
} from "@/lib/sticker-catalog";
import { getResolvedTheme, getServerResolvedTheme, subscribeResolvedTheme } from "@/lib/theme";

const shortLabels: Partial<Record<CollectionFilter, string>> = {
  "Playful Objects": "Objects", "Doodles & Symbols": "Doodles", "Flags & Badges": "Flags",
};

function StickerImage({ item, variant, size }: { item: FeaturedSticker; variant: Variant; size: number }) {
  return <StickerArtwork viewBox={item.viewBox} size={size}
    light={`/featured/${presetFile(item, variant, "light")}`}
    dark={`/featured/${presetFile(item, variant, "dark")}`} />;
}

function SelectedSticker({ item }: { item: FeaturedSticker }) {
  const [requested, setRequested] = useState<Variant>(() => defaultVariant(item));
  const variant = getVariant(item, requested);
  const theme = useSyncExternalStore(subscribeResolvedTheme, getResolvedTheme, getServerResolvedTheme);
  const lightFile = presetFile(item, variant, "light");
  const darkFile = presetFile(item, variant, "dark");
  const snippet = jsxSnippet(item, variant, theme);
  return (
    <div className="selected-sticker">
      <div className="selected-preview" aria-hidden="true"><StickerImage item={item} variant={variant} size={158} /></div>
      <div className="selected-details">
        <h3 className="section-heading">{item.name}</h3>
        <p className="caption">{item.collection}</p>
        <fieldset className="variant-field">
          <legend>Variant</legend>
          <div className="variant-options">
            {(["sticker", "plain"] as const).filter((mode) => item.modes.includes(mode)).map((mode) => (
              <Button key={mode} variant={variant === mode ? "primary" : "secondary"} aria-pressed={variant === mode} onClick={() => setRequested(mode)}>
                {mode === "sticker" ? "Sticker" : "Plain"}
              </Button>
            ))}
          </div>
        </fieldset>
        <p className="selected-description">{item.description}</p>
      </div>
      <div className="selected-exports">
        <h3 className="section-heading">Take this sticker</h3>
        <p>Choose your variant, then take the matching format.</p>
        <div className="export-actions">
          <CopyCode key={snippet} code={snippet} name="JSX" label="Copy JSX" showCode={false} />
          <div className="download-links">
            <div className={lightFile === darkFile ? undefined : "light-only"}>
              <a className="button button--primary" href={`/featured/${lightFile}`} download={lightFile}>Download SVG</a>
            </div>
            {lightFile !== darkFile && <div className="dark-only">
              <a className="button button--primary" href={`/featured/${darkFile}`} download={darkFile}>Download SVG</a>
            </div>}
          </div>
        </div>
        <p className="caption">Preview · public release and license review pending.</p>
      </div>
    </div>
  );
}

export function FeaturedGallery({ items, emptyArt }: { items: readonly FeaturedSticker[]; emptyArt: CatalogSticker }) {
  const search = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [collection, setCollection] = useState<CollectionFilter>("All");
  const [selected, setSelected] = useState("coffee");
  const results = filterStickers(items, query, collection);
  const active = selectFeatured(results, selected);

  return (
    <section id="stickers" className="landing-section" aria-labelledby="stickers-heading">
      <Container>
        <div className="gallery-heading">
          <h2 id="stickers-heading" className="section-heading">Explore the stickers</h2>
          <div className="gallery-search">
            <label className="sr-only" htmlFor="featured-search">Search featured stickers</label>
            <input ref={search} id="featured-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search stickers" autoComplete="off" />
          </div>
        </div>
        <div id="collections" className="collection-filters" role="group" aria-label="Filter featured stickers by collection">
          {COLLECTION_FILTERS.map((filter) => (
            <button key={filter} type="button" className="collection-filter" aria-pressed={filter === collection} onClick={() => setCollection(filter)} aria-label={filter}>
              <span className={shortLabels[filter] ? "filter-full" : undefined}>{filter}</span>
              {shortLabels[filter] && <span className="filter-short" aria-hidden="true">{shortLabels[filter]}</span>}
            </button>
          ))}
        </div>
        <p className="gallery-count caption" role="status">{results.length} of {items.length} featured stickers</p>
        {active ? (
          <>
            <div className="featured-grid">
              {results.map((item) => (
                <button key={item.slug} className="featured-card" type="button" aria-pressed={item.slug === active.slug} onClick={() => setSelected(item.slug)}>
                  <span className="featured-art" aria-hidden="true"><StickerImage item={item} variant={defaultVariant(item)} size={120} /></span>
                  <span className="featured-name">{item.name}</span>
                  <span className="caption">{item.collection}</span>
                </button>
              ))}
            </div>
            <SelectedSticker key={active.slug} item={active} />
            <div className="featured-more"><Link href="/stickers/" className="button button--secondary">View all stickers</Link></div>
          </>
        ) : (
          <div className="gallery-empty">
            <div className="explorer-empty-art" aria-hidden="true"><StickerArtwork viewBox={emptyArt.viewBox} size={120} light={emptyArt.preview.light} dark={emptyArt.preview.dark} /></div>
            <h3 className="section-heading">No matching stickers</h3>
            <p>Try another search or collection.</p>
            <Button variant="secondary" onClick={() => { setQuery(""); setCollection("All"); setSelected("coffee"); search.current?.focus(); }}>Clear filters</Button>
          </div>
        )}
      </Container>
    </section>
  );
}
