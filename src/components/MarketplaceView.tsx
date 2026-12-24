"use client";

import { useMemo, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  Heart,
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

type GallerySortMode = "most_viewed" | "nearest";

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
  const impressions = item.insights?.impressions ?? 0;
  const detailViews = item.insights?.detailViews ?? 0;
  return impressions + detailViews;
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
      })),
    [listings, activeCity]
  );

  const closestFour = useMemo(
    () =>
      extractClosestK(
        enrichedListings,
        4,
        (a, b) => a.distanceKm - b.distanceKm
      ),
    [enrichedListings]
  );

  const filteredListings = useMemo(() => {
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

    return enrichedListings
      .filter(({ item }) => {
        if (selectedCategory !== "ALL" && item.category !== selectedCategory) {
          return false;
        }
        if (matchedIds !== null && !matchedIds.has(item.id)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortMode === "most_viewed") {
          if (b.views !== a.views) return b.views - a.views;
          return a.distanceKm - b.distanceKm;
        }
        return a.distanceKm - b.distanceKm;
      });
  }, [enrichedListings, selectedCategory, searchQuery, sortMode, trie]);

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
              states and capitals so you can inspect pieces locally at certified
              assay centres before dealing independently.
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
                  <ArtifactFrame
                    src={item.imageUrl}
                    alt={item.title}
                    category={item.customCategory || item.category}
                    aspectClass="aspect-[4/5]"
                  />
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
                          ? "font-medium uppercase text-[#6B141E]"
                          : "text-[#14110F]"
                      }`}
                    >
                      {item.isSample
                        ? "SAMPLE PRODUCT"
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
              HOVER ANY LOT TO FLIP ITS CURATOR NOTE ·{" "}
              {sortMode === "most_viewed"
                ? "RANKED BY MOST VIEWED ACROSS PLATFORM"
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
              — {filteredListings.length} lot(s) found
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

        {filteredListings.length === 0 ? (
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
          <div className="mt-12 grid grid-cols-1 gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
            {filteredListings.map(({ item, distanceKm, views }) => {
              const isSaved = savedListingIds.includes(item.id);
              const categoryLabel = item.customCategory || item.category;

              return (
                <article
                  key={item.id}
                  onMouseEnter={() => handleCardHover(item.id)}
                  onClick={() => onSelectListing(item)}
                  className="flex cursor-pointer flex-col text-center"
                >
                  <div className="flip-perspective flip-group relative aspect-[3/4] w-full">
                    <div className="flip-card-inner">
                      <div className="flip-face overflow-hidden">
                        <ArtifactFrame
                          src={item.imageUrl}
                          alt={item.title}
                          category={categoryLabel}
                          aspectClass="h-full w-full"
                          priorityZoom={false}
                        />
                        {item.isSample ? (
                          <span className="absolute left-3 top-3 bg-[#14110F]/85 px-2.5 py-1 text-[9px] tracking-[0.22em] uppercase text-[#DFC496]">
                            SAMPLE PRODUCT
                          </span>
                        ) : (
                          item.possibleAntiquityOver100Years && (
                            <span className="absolute left-3 top-3 bg-[#6B141E] px-2.5 py-1 text-[9px] tracking-[0.22em] uppercase text-white">
                              ASI 100+ YR
                            </span>
                          )
                        )}
                        {item.hasCertificate && (
                          <span className="absolute right-3 top-3 border border-[#9C7A42]/60 bg-white/90 px-2 py-0.5 text-[9px] tracking-[0.18em] uppercase text-[#14110F]">
                            CERTIFIED
                          </span>
                        )}
                        <span className="absolute bottom-3 left-3 flex items-center gap-1 bg-[#14110F]/70 px-2 py-1 text-[8px] tracking-[0.18em] uppercase text-white/95">
                          <Eye className="h-2.5 w-2.5" strokeWidth={1.5} />
                          <span>{views} VIEWS</span>
                        </span>
                        <span className="absolute bottom-3 right-3 bg-[#14110F]/65 px-2.5 py-1 text-[8px] tracking-[0.22em] uppercase text-white/90">
                          HOVER FOR NOTE
                        </span>
                      </div>

                      <div className="flip-face flip-face-back flex flex-col justify-between border border-[#9C7A42]/50 bg-[#FAF7F2] p-6 text-left">
                        <div>
                          <div className="flex items-center justify-between text-[9px] tracking-[0.22em] uppercase text-[#9C7A42]">
                            <span>{item.era}</span>
                            <span>{item.city}</span>
                          </div>
                          <h4 className="mt-2 font-serif text-xl leading-snug text-[#14110F]">
                            {item.title}
                          </h4>
                          <div className="my-3 h-px w-10 bg-[#6B141E]/40" />
                          <p className="font-serif text-sm italic leading-relaxed text-[#14110F]/90 line-clamp-4">
                            {item.summary}
                          </p>
                          <p className="mt-3 text-[11px] leading-relaxed text-[#7A7269] line-clamp-2">
                            <strong className="font-medium text-[#14110F]">
                              Craft:
                            </strong>{" "}
                            {item.material}
                          </p>
                          {item.isSample && (
                            <p className="mt-2 text-[9px] font-medium tracking-[0.18em] uppercase text-[#6B141E]">
                              GALLERY SHOWCASE · NOT FOR SALE
                            </p>
                          )}
                          {item.sellerShopName && !item.isSample && (
                            <p className="mt-2 text-[10px] tracking-[0.16em] uppercase text-[#6B141E]">
                              HOUSE: {item.sellerShopName}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center justify-between border-t border-[#E6DDD0] pt-4">
                          <span className="border-b border-[#6B141E] pb-0.5 text-[10px] tracking-[0.2em] uppercase text-[#6B141E]">
                            OPEN DOSSIER
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleSave(item.id);
                            }}
                            aria-label="Save heirloom"
                            className={`flex cursor-pointer items-center gap-1 border px-2.5 py-1 text-[9px] tracking-[0.18em] uppercase transition-colors ${
                              isSaved
                                ? "border-[#6B141E] bg-[#6B141E] text-white"
                                : "border-[#D8CFC2] bg-white text-[#14110F] hover:border-[#6B141E]"
                            }`}
                          >
                            <Heart
                              className="h-3 w-3"
                              fill={isSaved ? "currentColor" : "none"}
                              strokeWidth={1.5}
                            />
                            <span>{isSaved ? "SAVED" : "SAVE"}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  <p className="mt-4 text-[10px] tracking-[0.22em] uppercase text-[#7A7269]">
                    {categoryLabel} · {item.city}
                  </p>
                  <h3 className="mt-1.5 font-serif text-xl font-normal leading-snug text-[#14110F] transition-colors hover:text-[#6B141E]">
                    {item.title}
                  </h3>
                  <p
                    className={`mt-1 text-xs tracking-[0.14em] ${
                      item.isSample
                        ? "font-medium uppercase text-[#6B141E]"
                        : "text-[#14110F]"
                    }`}
                  >
                    {item.isSample
                      ? "SAMPLE PRODUCT"
                      : formatINR(item.askingPriceINR)}
                  </p>
                  <p className="mt-1 text-[10px] tracking-[0.18em] uppercase text-[#9C7A42]">
                    {getProximityLabel(distanceKm)}
                  </p>
                </article>
              );
            })}
          </div>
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
