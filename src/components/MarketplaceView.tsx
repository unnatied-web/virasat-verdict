"use client";

import { useMemo, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Landmark,
  MapPin,
  Scale,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import {
  calculateDistanceKm,
  getProximityLabel,
  getStateForCity,
} from "@/data/indianCities";
import { EDITORIAL_PILLARS } from "@/data/seedListings";
import { extractClosestK } from "@/lib/dsa/minHeap";
import { ArtifactTrie } from "@/lib/dsa/trie";
import { formatINR } from "@/lib/format";
import { ArtifactCategory, ArtifactListing } from "@/lib/types";
import { ArtifactFrame } from "./ArtifactFrame";
import { VaultListingCard } from "./VaultListingCard";

interface MarketplaceViewProps {
  listings: ArtifactListing[];
  activeCity: string;
  searchQuery: string;
  savedListingIds: string[];
  onClearSearch: () => void;
  onSelectListing: (listing: ArtifactListing) => void;
  onFlipListing: (listingId: string) => void;
  onToggleSave: (listingId: string) => void;
  onOpenSellerAtelier: () => void;
}

type GallerySortMode = "most_viewed" | "newest" | "nearest";

const ALL_CATEGORIES: Array<"ALL" | ArtifactCategory> = [
  "ALL",
  "Royal Jewellery",
  "Temple Bronzes",
  "Vintage Horology",
  "Heirloom Textiles",
  "Antique Coins",
  "Art & Curios",
  "Other",
];

function getItemSearchKeywords(item: ArtifactListing): string {
  const combined =
    `${item.title} ${item.category} ${item.customCategory || ""} ${item.material} ${item.summary}`.toLowerCase();
  const extra: string[] = [];

  if (
    item.category === "Royal Jewellery" ||
    /(ring|haar|necklace|jhumka|earring|bangle|bracelet|kundan|polki|gold|ruby)/i.test(
      combined
    )
  ) {
    extra.push("jewellery jewelry ornament ornaments");
  }
  if (/(ring|anguthi|signet)/i.test(combined)) {
    extra.push("ring rings");
  }
  if (/(haar|necklace|choker|pendant|chain)/i.test(combined)) {
    extra.push("necklace necklaces pendant haar");
  }
  if (/(jhumka|earring|stud|bali)/i.test(combined)) {
    extra.push("earring earrings jhumka jhumkas");
  }
  if (
    item.category === "Heirloom Textiles" ||
    /(saree|sari|silk|banarasi|shawl|weave|handloom)/i.test(combined)
  ) {
    extra.push("saree sarees sari textile textiles handloom cloth fabric");
  }
  if (
    item.category === "Antique Coins" ||
    /(coin|rupee|mohur|numismatic)/i.test(combined)
  ) {
    extra.push("coin coins currency silver numismatics");
  }
  if (
    item.category === "Vintage Horology" ||
    /(watch|horology|hmt|janata|clock)/i.test(combined)
  ) {
    extra.push("watch watches timepiece horology");
  }
  if (
    item.category === "Temple Bronzes" ||
    /(bronze|nataraja|idol|statue|sculpture|ganesh|shiva|stone|granite|marble|murti)/i.test(
      combined
    )
  ) {
    extra.push("bronze bronzes sculpture statue idol murti stone carving");
  }
  if (
    item.category === "Art & Curios" ||
    item.category === "Other" ||
    /(painting|canvas|lamp|vessel|dokra|bidri|art|wood|terracotta|brass|clay|stone)/i.test(
      combined
    )
  ) {
    extra.push(
      "art artwork painting paintings curio decor lamp vessel craft carving wood stone brass terracotta"
    );
  }

  return extra.join(" ");
}

function getListingViews(item: ArtifactListing): number {
  if (item.isSample) {
    return (item.insights?.impressions ?? 0) + (item.insights?.detailViews ?? 0);
  }
  return item.insights?.detailViews ?? 0;
}

function getCreatedTimestamp(iso: string): number {
  const ts = Date.parse(iso);
  return Number.isNaN(ts) ? 0 : ts;
}

export function MarketplaceView({
  listings,
  activeCity,
  searchQuery,
  savedListingIds,
  onClearSearch,
  onSelectListing,
  onFlipListing,
  onToggleSave,
  onOpenSellerAtelier,
}: MarketplaceViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<
    "ALL" | ArtifactCategory
  >("ALL");
  const [sortMode, setSortMode] = useState<GallerySortMode>("most_viewed");
  const [samplesToggleOverride, setSamplesToggleOverride] = useState<
    boolean | null
  >(null);

  const slideRef = useRef<HTMLDivElement>(null);
  const galleryRef = useRef<HTMLElement>(null);
  const flippedOnceRef = useRef<Set<string>>(new Set());

  const trie = useMemo(() => {
    const index = new ArtifactTrie();
    for (const item of listings) {
      const stateName = getStateForCity(item.city);
      const itemKeywords = getItemSearchKeywords(item);
      index.insert(
        `${item.title} ${item.category} ${item.customCategory || ""} ${item.city} ${stateName} ${item.material} ${item.era} ${item.sellerShopName || ""} ${itemKeywords}`,
        item.id
      );
    }
    return index;
  }, [listings]);

  const enrichedListings = useMemo(
    () =>
      listings.map((item) => ({
        item,
        distanceKm: calculateDistanceKm(activeCity, item.city),
        views: getListingViews(item),
        createdTs: getCreatedTimestamp(item.createdAt),
      })),
    [listings, activeCity]
  );

  // Nearby carousel prioritizes actual live listings first, backfilling with samples only if < 4 live items exist
  const closestFour = useMemo(() => {
    const live = enrichedListings.filter(({ item }) => !item.isSample);
    const samples = enrichedListings.filter(({ item }) => item.isSample);

    const closestLive = extractClosestK(
      live,
      4,
      (a, b) => a.distanceKm - b.distanceKm
    );
    if (closestLive.length >= 4) return closestLive;

    const closestSamples = extractClosestK(
      samples,
      4 - closestLive.length,
      (a, b) => a.distanceKm - b.distanceKm
    );
    return [...closestLive, ...closestSamples];
  }, [enrichedListings]);

  const { liveListings, sampleListings } = useMemo(() => {
    const tokens = searchQuery
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter(Boolean);

    let matchedIds: Set<string> | null = null;
    if (tokens.length > 0) {
      for (const token of tokens) {
        let tokenHits = trie.searchPrefix(token);
        if (
          (!tokenHits || tokenHits.size === 0) &&
          token.endsWith("s") &&
          token.length > 3
        ) {
          tokenHits = trie.searchPrefix(token.slice(0, -1));
        }

        if (!tokenHits || tokenHits.size === 0) {
          matchedIds = new Set<string>();
          break;
        }

        if (matchedIds === null) {
          matchedIds = new Set(tokenHits);
        } else {
          const nextSet = new Set<string>();
          for (const id of matchedIds) {
            if (tokenHits.has(id)) nextSet.add(id);
          }
          matchedIds = nextSet;
        }
      }
    }

    const filtered = enrichedListings.filter(({ item }) => {
      if (selectedCategory !== "ALL" && item.category !== selectedCategory) {
        return false;
      }
      if (matchedIds !== null && !matchedIds.has(item.id)) {
        return false;
      }
      return true;
    });

    const compareEntries = (
      a: (typeof enrichedListings)[number],
      b: (typeof enrichedListings)[number]
    ) => {
      if (sortMode === "most_viewed") {
        if (b.views !== a.views) return b.views - a.views;
        if (b.createdTs !== a.createdTs) return b.createdTs - a.createdTs;
        return a.distanceKm - b.distanceKm;
      }
      if (sortMode === "newest") {
        if (b.createdTs !== a.createdTs) return b.createdTs - a.createdTs;
        return b.views - a.views;
      }
      if (a.distanceKm !== b.distanceKm) return a.distanceKm - b.distanceKm;
      return b.views - a.views;
    };

    const live = filtered
      .filter(({ item }) => !item.isSample)
      .sort(compareEntries);
    const samples = filtered
      .filter(({ item }) => item.isSample)
      .sort(compareEntries);

    return { liveListings: live, sampleListings: samples };
  }, [enrichedListings, selectedCategory, searchQuery, sortMode, trie]);

  const totalFilteredCount = liveListings.length + sampleListings.length;
  // Auto-collapse showcase samples once 4+ live entries exist (user can always toggle)
  const showSamples =
    samplesToggleOverride !== null
      ? samplesToggleOverride
      : liveListings.length < 4;

  const scrollSlides = (direction: "left" | "right") => {
    if (!slideRef.current) return;
    const offset = direction === "left" ? -340 : 340;
    slideRef.current.scrollBy({ left: offset, behavior: "smooth" });
  };

  const jumpToCategory = (category: "ALL" | ArtifactCategory) => {
    setSelectedCategory(category);
    galleryRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const handleCardHover = (listingId: string) => {
    if (flippedOnceRef.current.has(listingId)) return;
    flippedOnceRef.current.add(listingId);
    onFlipListing(listingId);
  };

  return (
    <div className="bg-white">
      <section className="mx-auto max-w-3xl px-6 pb-12 pt-14 text-center">
        <p className="text-[10px] tracking-[0.32em] uppercase text-[#9C7A42]">
          AI-MODERATED INDIAN ART &amp; HERITAGE NETWORK
        </p>
        <h1 className="mt-4 font-serif text-3xl font-light italic leading-relaxed text-[#14110F] sm:text-4xl">
          &ldquo;Discover authentic Indian craft, verify provenance with dual
          independent AI agents, and connect directly with collectors across
          every state.&rdquo;
        </h1>
        <div className="mt-6 flex items-center justify-center gap-4">
          <span className="h-px w-12 bg-[#9C7A42]/40" />
          <span className="font-serif text-sm tracking-[0.25em] text-[#6B141E]">
            ✦
          </span>
          <span className="h-px w-12 bg-[#9C7A42]/40" />
        </div>
      </section>

      <section aria-label="Curated Heritage Pillars" className="w-full">
        <div className="mx-auto max-w-[1440px] px-6 pb-5 text-center">
          <h2 className="text-xs tracking-[0.34em] uppercase text-[#14110F]">
            CURATED THIS SEASON
          </h2>
          <p className="mt-1.5 font-serif text-sm italic text-[#7A7269]">
            Select a craft house to explore listings, AI craft insights, and
            seller connections.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          {EDITORIAL_PILLARS.map((pillar) => (
            <button
              key={pillar.category}
              type="button"
              onClick={() => jumpToCategory(pillar.category)}
              className="group relative cursor-pointer overflow-hidden text-left focus:outline-none"
            >
              <ArtifactFrame
                src={pillar.imageUrl}
                alt={pillar.category}
                category={pillar.eyebrow}
                aspectClass="aspect-[3/4]"
                darkTone
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#140B0A]/85 via-[#140B0A]/20 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-7 text-center text-white">
                <p className="text-[9px] tracking-[0.28em] uppercase text-[#DFC496]">
                  {pillar.eyebrow}
                </p>
                <p className="mt-1.5 text-sm font-medium tracking-[0.24em] uppercase">
                  {pillar.category}
                </p>
                <p className="mt-1 font-serif text-xs italic text-white/80">
                  {pillar.subtitle}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      <section className="border-y border-[#EFE9DF] bg-[#FAF7F2] py-16">
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-10 px-6 lg:grid-cols-12 lg:px-12">
          <div className="lg:col-span-4">
            <p className="text-[10px] tracking-[0.28em] uppercase text-[#7A7269]">
              MIN-HEAP PROXIMITY MATCH
            </p>
            <h2 className="mt-2 font-serif text-3xl font-normal tracking-[0.06em] text-[#14110F]">
              HEIRLOOMS NEAR{" "}
              <span className="italic text-[#6B141E]">{activeCity}</span>
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#7A7269]">
              Ranked in real time via Haversine distance across all Indian
              states and capitals—live collector listings always take priority
              so you can inspect pieces locally before dealing independently.
            </p>
            <div className="mt-7 flex items-center gap-4">
              <button
                type="button"
                onClick={() => jumpToCategory("ALL")}
                className="cursor-pointer border border-[#14110F] px-7 py-2.5 text-[11px] tracking-[0.22em] uppercase text-[#14110F] transition-colors hover:bg-[#14110F] hover:text-white"
              >
                Explore All
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => scrollSlides("left")}
                  aria-label="Previous nearby heirloom"
                  className="flex h-9 w-9 cursor-pointer items-center justify-center border border-[#D8CFC2] text-[#14110F] transition-colors hover:border-[#6B141E] hover:text-[#6B141E]"
                >
                  <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  onClick={() => scrollSlides("right")}
                  aria-label="Next nearby heirloom"
                  className="flex h-9 w-9 cursor-pointer items-center justify-center border border-[#D8CFC2] text-[#14110F] transition-colors hover:border-[#6B141E] hover:text-[#6B141E]"
                >
                  <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-8">
            <div
              ref={slideRef}
              className="flex gap-6 overflow-x-auto pb-2 no-scrollbar snap-x snap-mandatory"
            >
              {closestFour.map(({ item, distanceKm }) => (
                <article
                  key={item.id}
                  onClick={() => onSelectListing(item)}
                  className="group min-w-[260px] max-w-[280px] flex-shrink-0 cursor-pointer snap-start"
                >
                  <div className="relative">
                    <ArtifactFrame
                      src={item.imageUrl}
                      alt={item.title}
                      category={item.customCategory || item.category}
                      aspectClass="aspect-[4/5]"
                    />
                    {item.isSample ? (
                      <span className="absolute left-3 top-3 bg-[#14110F]/80 px-2 py-0.5 text-[8px] tracking-[0.2em] uppercase text-[#DFC496]">
                        SAMPLE
                      </span>
                    ) : (
                      <span className="absolute left-3 top-3 inline-flex items-center gap-1 bg-[#14110F]/90 px-2 py-0.5 text-[8px] tracking-[0.2em] uppercase text-white">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                        <span>LIVE</span>
                      </span>
                    )}
                  </div>
                  <div className="mt-3.5 flex items-center justify-between text-[10px] tracking-[0.18em] uppercase text-[#9C7A42]">
                    <span>{item.city}</span>
                    <span>{getProximityLabel(distanceKm)}</span>
                  </div>
                  <h3 className="mt-1 font-serif text-lg leading-snug text-[#14110F] group-hover:text-[#6B141E]">
                    {item.title}
                  </h3>
                  <div className="mt-1.5 flex items-center justify-between">
                    <span
                      className={`text-xs tracking-[0.12em] ${
                        item.isSample
                          ? "font-medium uppercase text-[#7A7269]"
                          : "font-medium text-[#14110F]"
                      }`}
                    >
                      {item.isSample
                        ? "SHOWCASE SAMPLE"
                        : formatINR(item.askingPriceINR)}
                    </span>
                    <span className="border-b border-[#14110F] pb-0.5 text-[10px] tracking-[0.2em] uppercase text-[#14110F]">
                      DISCOVER
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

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

      <section className="border-t border-[#EFE9DF] bg-[#FAF7F2] py-20">
        <div className="mx-auto max-w-[1440px] px-6 lg:px-12">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-[10px] tracking-[0.3em] uppercase text-[#9C7A42]">
              THE VIRASAT CHARTER
            </p>
            <h2 className="mt-2 font-script text-5xl leading-none text-[#6B141E]">
              Craft Intelligence
            </h2>
            <p className="mt-4 font-serif text-lg italic text-[#14110F]/85">
              VirasatVerdict connects collectors and artists with AI-moderated
              craft checks—while all negotiations, inspections, and deals happen
              freely outside the platform.
            </p>
          </div>

          <div className="mt-14 grid grid-cols-1 gap-8 md:grid-cols-3">
            <div className="border border-[#E6DDD0] bg-white p-8 text-center">
              <ShieldCheck
                className="mx-auto h-7 w-7 text-[#6B141E]"
                strokeWidth={1.3}
              />
              <p className="mt-4 text-[10px] tracking-[0.24em] uppercase text-[#9C7A42]">
                01 · AI GATEKEEPER &amp; AUDIT
              </p>
              <h3 className="mt-2 font-serif text-2xl text-[#14110F]">
                Dual Isolated AI Agents
              </h3>
              <p className="mt-3 text-xs leading-relaxed text-[#7A7269]">
                Our Seller Agent blocks mismatched or non-art uploads before
                publishing, while an independent Buyer Auditor with an O(1) LRU
                cache highlights questions to ask before meeting.
              </p>
            </div>

            <div className="border border-[#E6DDD0] bg-white p-8 text-center">
              <Landmark
                className="mx-auto h-7 w-7 text-[#6B141E]"
                strokeWidth={1.3}
              />
              <p className="mt-4 text-[10px] tracking-[0.24em] uppercase text-[#9C7A42]">
                02 · BIS, IGI &amp; ASI 1972
              </p>
              <h3 className="mt-2 font-serif text-2xl text-[#14110F]">
                Physical Lab Guidance
              </h3>
              <p className="mt-3 text-xs leading-relaxed text-[#7A7269]">
                Every precious metal, gemstone, or 100+ year heritage listing
                flags recommended independent BIS HUID, IGI/GIA, or ASI 1972
                verification steps before you pay anyone offline.
              </p>
            </div>

            <div className="border border-[#E6DDD0] bg-white p-8 text-center">
              <Scale
                className="mx-auto h-7 w-7 text-[#6B141E]"
                strokeWidth={1.3}
              />
              <p className="mt-4 text-[10px] tracking-[0.24em] uppercase text-[#9C7A42]">
                03 · DIRECT CONNECTIVITY
              </p>
              <h3 className="mt-2 font-serif text-2xl text-[#14110F]">
                Zero Middleman Fees
              </h3>
              <p className="mt-3 text-xs leading-relaxed text-[#7A7269]">
                Message sellers directly, review optional certificates and
                social links, and handle your own meetup or exhibition
                independently outside VirasatVerdict.
              </p>
            </div>
          </div>

          <div className="mt-12 text-center">
            <button
              type="button"
              onClick={onOpenSellerAtelier}
              className="cursor-pointer border border-[#14110F] bg-[#14110F] px-8 py-3.5 text-[10px] tracking-[0.24em] uppercase text-white transition-colors hover:border-[#6B141E] hover:bg-[#6B141E]"
            >
              LIST AN ARTWORK OR HEIRLOOM
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
