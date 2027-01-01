"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { StickerArtwork } from "@/components/ui/sticker-artwork";
import { useHoverSound } from "./use-hover-sound";
import {
  type CatalogSticker, type ExplorerFilters, type CollectionFilter, collectionCounts,
  EMPTY_FILTERS, explorerSearch, filterStickers, COLLECTION_FILTERS, MAX_QUERY_LENGTH, parseExplorerFilters,
} from "@/lib/sticker-catalog";

const CHANGE_EVENT = "doodlez:explorer-filters";
function subscribe(callback: () => void) {
  window.addEventListener("popstate", callback);
  window.addEventListener(CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("popstate", callback);
    window.removeEventListener(CHANGE_EVENT, callback);
  };
}
const getSearch = () => window.location.search;
const getServerSearch = () => "";

// Next client navigation (e.g. the header link back to the same route) may
// update the URL without a popstate. Observe it without suspending the SSR grid.
function RouterLocationObserver() {
  const params = useSearchParams();
  const query = params.toString();
  useEffect(() => {
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, [query]);
  return null;
}

export function StickerExplorer({ items, emptyArt }: { items: readonly CatalogSticker[]; emptyArt: CatalogSticker }) {
  const searchRef = useRef<HTMLInputElement>(null);
  const hoverSound = useHoverSound();
  const search = useSyncExternalStore(subscribe, getSearch, getServerSearch);
  // Keep the controls usable if a browser policy denies history writes.
  const [local, setLocal] = useState<ExplorerFilters | null>(null);
  const filters = local ?? parseExplorerFilters(search);
  const counts = collectionCounts(items);
  const results = filterStickers(items, filters.query, filters.collection);
  useEffect(() => {
    const resetFallback = () => setLocal(null);
    window.addEventListener("popstate", resetFallback);
    return () => window.removeEventListener("popstate", resetFallback);
  }, []);

  function update(next: ExplorerFilters, push = false) {
    hoverSound.cancel();
    try {
      const nextSearch = explorerSearch(window.location.search, next);
      if (nextSearch !== window.location.search) {
        const url = window.location.pathname + nextSearch + window.location.hash;
        if (push) window.history.pushState(null, "", url);
        else window.history.replaceState(null, "", url);
      }
      setLocal(null);
      window.dispatchEvent(new Event(CHANGE_EVENT));
    } catch {
      setLocal(next);
    }
  }

  function chooseCollection(collection: CollectionFilter) {
    if (collection !== filters.collection) update({ ...filters, collection }, true);
  }

  function clear() {
    update(EMPTY_FILTERS, true);
    searchRef.current?.focus();
  }

  return (
    <>
      <Suspense fallback={null}><RouterLocationObserver /></Suspense>
      <div className="explorer-controls">
        <div className="explorer-search">
          <label htmlFor="explorer-search" className="sr-only">Search all stickers</label>
          <input ref={searchRef} id="explorer-search" type="search" value={filters.query}
            onChange={(event) => update({ ...filters, query: event.target.value })}
            placeholder="Search by name, tag or use case" autoComplete="off" maxLength={MAX_QUERY_LENGTH} />
          <Button variant="secondary" disabled={!filters.query} onClick={() => { update({ ...filters, query: "" }); searchRef.current?.focus(); }} aria-label="Clear sticker search">Clear</Button>
        </div>
        <div id="collections" className="explorer-collections">
          <div className="explorer-filter-buttons" role="group" aria-label="Filter by collection">
            {COLLECTION_FILTERS.map((collection) => (
              <Button key={collection} variant={collection === filters.collection ? "primary" : "secondary"}
                aria-pressed={collection === filters.collection} onClick={() => chooseCollection(collection)}>
                {collection} · {counts[collection]}
              </Button>
            ))}
          </div>
          <div className="explorer-filter-select">
            <label htmlFor="explorer-collection" className="sr-only">Sticker collection</label>
            <select id="explorer-collection" value={filters.collection}
              onChange={(event) => {
                const value = COLLECTION_FILTERS.find((collection) => collection === event.target.value);
                if (value) chooseCollection(value);
              }}>
              {COLLECTION_FILTERS.map((collection) => <option key={collection} value={collection}>{collection === "All" ? "All collections" : collection} · {counts[collection]}</option>)}
            </select>
          </div>
        </div>
      </div>
      <div className="explorer-results-bar">
        <p className="explorer-count" role="status">{results.length} {results.length === 1 ? "sticker" : "stickers"}</p>
        <Button variant="secondary" className="explorer-sound" aria-pressed={hoverSound.enabled} onClick={hoverSound.toggle}>
          Hover sound <span className="explorer-sound-indicator" aria-hidden="true" />
        </Button>
      </div>
      {results.length ? (
        <ul className="explorer-grid" aria-label="Matching stickers">
          {results.map((item) => (
            <li key={item.slug}>
              <Link href={`/stickers/${item.slug}/`} className="explorer-card" prefetch={false}
                onPointerEnter={hoverSound.enter} onPointerLeave={hoverSound.cancel}
                onPointerDown={hoverSound.cancel} onClick={hoverSound.cancel}>
                <span className="explorer-card-art" aria-hidden="true">
                  <StickerArtwork viewBox={item.viewBox} light={item.preview.light} dark={item.preview.dark} size={100} />
                </span>
                <span className="explorer-card-name">{item.name}</span>
                <span className="explorer-card-collection">{item.collection}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="explorer-empty">
          <div className="explorer-empty-art" aria-hidden="true">
            <StickerArtwork viewBox={emptyArt.viewBox} light={emptyArt.preview.light} dark={emptyArt.preview.dark} size={120} />
          </div>
          <h2 className="section-heading">No stickers found</h2>
          <p>Try a different search or clear your filters.</p>
          <Button onClick={clear}>Clear search and filters</Button>
        </div>
      )}
    </>
  );
}
