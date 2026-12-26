"use client";

import { ChevronDown, ChevronUp, Clock, MapPin, TrendingUp } from "lucide-react";
import { VaultListingCard } from "../VaultListingCard";
import { ALL_CATEGORIES } from "./marketplaceHelpers";
import type { MarketplaceViewProps } from "./marketplaceHelpers";
import type { MarketplaceData } from "./useMarketplaceData";

interface MarketplaceGallerySectionProps {
  data: MarketplaceData;
  props: MarketplaceViewProps;
}

export function MarketplaceGallerySection({ data, props }: MarketplaceGallerySectionProps) {
  const { selectedCategory, setSelectedCategory, sortMode, setSortMode, setSamplesToggleOverride, liveListings, sampleListings, galleryRef, totalFilteredCount, showSamples, handleCardHover } = data;
  const { activeCity, searchQuery, savedListingIds, onClearSearch, onSelectListing, onToggleSave, onOpenSellerAtelier } = props;

  return (
      <section
        id="private-vault"
        ref={galleryRef}
        className="mx-auto max-w-[1440px] scroll-mt-24 px-6 py-20 lg:px-12"
      >
        <div className="flex flex-col items-center justify-between gap-6 border-b border-[#EFE9DF] pb-8 lg:flex-row">
          <div>
            <p className="font-script text-4xl leading-none text-[#6B141E]">
              Private Vault
            </p>
            <p className="mt-1 text-[11px] tracking-[0.24em] uppercase text-[#7A7269]">
              LIVE COLLECTOR ENTRIES FIRST ·{" "}
              {sortMode === "most_viewed"
                ? "RANKED BY MOST VIEWS (NEWEST TIEBREAKER)"
                : sortMode === "newest"
                  ? "SORTED BY NEWEST ENTRIES FIRST"
                  : `SORTED NEAREST TO ${activeCity}`}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <div className="inline-flex border border-[#D8CFC2] bg-[#FAF7F2] p-0.5">
              <button
                type="button"
                onClick={() => setSortMode("most_viewed")}
                className={`flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-[9px] tracking-[0.2em] uppercase transition-colors ${
                  sortMode === "most_viewed"
                    ? "bg-[#6B141E] text-white"
                    : "text-[#7A7269] hover:text-[#14110F]"
                }`}
              >
                <TrendingUp className="h-3 w-3" strokeWidth={1.5} />
                <span>MOST VIEWED</span>
              </button>
              <button
                type="button"
                onClick={() => setSortMode("newest")}
                className={`flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-[9px] tracking-[0.2em] uppercase transition-colors ${
                  sortMode === "newest"
                    ? "bg-[#14110F] text-white"
                    : "text-[#7A7269] hover:text-[#14110F]"
                }`}
              >
                <Clock className="h-3 w-3" strokeWidth={1.5} />
                <span>NEWEST</span>
              </button>
              <button
                type="button"
                onClick={() => setSortMode("nearest")}
                className={`flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-[9px] tracking-[0.2em] uppercase transition-colors ${
                  sortMode === "nearest"
                    ? "bg-[#14110F] text-white"
                    : "text-[#7A7269] hover:text-[#14110F]"
                }`}
              >
                <MapPin className="h-3 w-3" strokeWidth={1.5} />
                <span>NEAREST</span>
              </button>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
          {ALL_CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`cursor-pointer pb-1 text-[10px] tracking-[0.2em] uppercase transition-colors ${
                  active
                    ? "border-b border-[#6B141E] font-medium text-[#6B141E]"
                    : "text-[#7A7269] hover:text-[#14110F]"
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {searchQuery && (
          <div className="mt-6 flex items-center justify-between bg-[#FAF7F2] px-5 py-3 text-xs">
            <span className="tracking-wide text-[#14110F]">
              Trie search for{" "}
              <strong className="font-medium text-[#6B141E]">
                &ldquo;{searchQuery}&rdquo;
              </strong>{" "}
              — {liveListings.length} live{" "}
              {liveListings.length === 1 ? "entry" : "entries"} ·{" "}
              {sampleListings.length} showcase{" "}
              {sampleListings.length === 1 ? "sample" : "samples"}
            </span>
            <button
              type="button"
              onClick={onClearSearch}
              className="cursor-pointer text-[10px] tracking-[0.2em] uppercase text-[#6B141E] underline underline-offset-4"
            >
              RESET FILTER
            </button>
          </div>
        )}

        {totalFilteredCount === 0 ? (
          <div className="py-20 text-center">
            <p className="font-serif text-2xl italic text-[#14110F]">
              No pieces match this search in the live gallery right now.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("ALL");
                onClearSearch();
              }}
              className="mt-5 cursor-pointer border border-[#14110F] px-6 py-2 text-[10px] tracking-[0.22em] uppercase text-[#14110F] hover:bg-[#14110F] hover:text-white"
            >
              VIEW COMPLETE VAULT
            </button>
          </div>
        ) : (
          <>
            {/* TIER 1: ACTUAL LIVE SELLER ENTRIES (ALWAYS PRIORITIZED FIRST) */}
            <div className="mt-12">
              <div className="mb-8 flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE9DF] pb-4">
                <div className="flex items-center gap-2.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  <h3 className="text-xs font-medium tracking-[0.26em] uppercase text-[#14110F]">
                    LIVE COLLECTOR ENTRIES
                  </h3>
                  <span className="border border-[#D8CFC2] bg-[#FAF7F2] px-2.5 py-0.5 text-[10px] tracking-[0.18em] uppercase text-[#6B141E]">
                    {liveListings.length} ACTIVE
                  </span>
                </div>
                <p className="text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
                  VERIFIED SELLER SUBMISSIONS · PRIORITIZED OVER SAMPLES
                </p>
              </div>

              {liveListings.length > 0 ? (
                <div className="grid grid-cols-1 gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
                  {liveListings.map(({ item, distanceKm, views }) => (
                    <VaultListingCard
                      key={item.id}
                      item={item}
                      distanceKm={distanceKm}
                      views={views}
                      isSaved={savedListingIds.includes(item.id)}
                      onHover={handleCardHover}
                      onSelect={onSelectListing}
                      onToggleSave={onToggleSave}
                    />
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-between gap-4 border border-dashed border-[#D8CFC2] bg-[#FAF7F2] px-6 py-8 text-center sm:flex-row sm:text-left">
                  <div>
                    <p className="font-serif text-xl text-[#14110F]">
                      No live collector entries in{" "}
                      {selectedCategory === "ALL"
                        ? "this view"
                        : selectedCategory}{" "}
                      yet.
                    </p>
                    <p className="mt-1 text-xs text-[#7A7269]">
                      Every real seller upload appears right here at the top of
                      the vault, ranked by most views.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenSellerAtelier}
                    className="cursor-pointer whitespace-nowrap border border-[#6B141E] bg-[#6B141E] px-5 py-2.5 text-[10px] tracking-[0.22em] uppercase text-white transition-colors hover:bg-[#14110F] hover:border-[#14110F]"
                  >
                    PUBLISH FIRST ENTRY
                  </button>
                </div>
              )}
            </div>

            {/* TIER 2: CURATED SHOWCASE SAMPLES (CLEARLY SEPARATED BELOW) */}
            {sampleListings.length > 0 && (
              <div className="mt-20 border-t border-[#EFE9DF] pt-12">
                <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h3 className="text-xs font-medium tracking-[0.26em] uppercase text-[#7A7269]">
                        CURATED SHOWCASE SAMPLES
                      </h3>
                      <span className="border border-[#E6DDD0] bg-[#FAF7F2] px-2.5 py-0.5 text-[10px] tracking-[0.18em] uppercase text-[#7A7269]">
                        {sampleListings.length} REFERENCE
                      </span>
                    </div>
                    <p className="mt-1 font-serif text-sm italic text-[#7A7269]">
                      Editorial demonstration pieces illustrating AI appraisal
                      dossiers — not live items for sale.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSamplesToggleOverride(!showSamples)}
                    className="inline-flex cursor-pointer items-center gap-1.5 border border-[#D8CFC2] px-4 py-2 text-[10px] tracking-[0.2em] uppercase text-[#14110F] transition-colors hover:border-[#6B141E] hover:text-[#6B141E]"
                  >
                    <span>
                      {showSamples ? "HIDE SAMPLES" : "SHOW SAMPLES"}
                    </span>
                    {showSamples ? (
                      <ChevronUp className="h-3.5 w-3.5" strokeWidth={1.5} />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" strokeWidth={1.5} />
                    )}
                  </button>
                </div>

                {showSamples && (
                  <div className="grid grid-cols-1 gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
                    {sampleListings.map(({ item, distanceKm, views }) => (
                      <VaultListingCard
                        key={item.id}
                        item={item}
                        distanceKm={distanceKm}
                        views={views}
                        isSaved={savedListingIds.includes(item.id)}
                        onHover={handleCardHover}
                        onSelect={onSelectListing}
                        onToggleSave={onToggleSave}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </section>
  );
}
